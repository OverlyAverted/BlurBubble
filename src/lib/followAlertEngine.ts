import { isRepeatedFollowAlert, type NearbySightingRecord } from './nearbySightingLedger';

export type FollowAlertPermissionState = 'granted' | 'denied' | 'default' | 'unsupported' | 'native';

export interface FollowAlertSettings {
  enabled: boolean;
  minDistinctBuckets: number; // default 3 (>= ~10-15 min span)
  cooldownMinutes: number; // default 20
  quietHoursEnabled: boolean;
  quietStartHour: number; // 0..23
  quietEndHour: number; // 0..23
}

export const DEFAULT_FOLLOW_ALERT_SETTINGS: FollowAlertSettings = {
  enabled: false,
  minDistinctBuckets: 3,
  cooldownMinutes: 20,
  quietHoursEnabled: false,
  quietStartHour: 22,
  quietEndHour: 7,
};

export interface PendingFollowAlert {
  fingerprint: string;
  title: string;
  body: string;
  bucketCount: number;
  lastRssiDbm: number | null;
}

interface CapacitorLocalNotificationsLike {
  schedule?: (options: {
    notifications: Array<{ id: number; title: string; body: string; extra?: Record<string, string> }>;
  }) => Promise<unknown>;
  requestPermissions?: () => Promise<{ display?: string }>;
  checkPermissions?: () => Promise<{ display?: string }>;
}

function getNativeLocalNotifications(): CapacitorLocalNotificationsLike | null {
  const g = globalThis as unknown as {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      Plugins?: { LocalNotifications?: CapacitorLocalNotificationsLike };
    };
  };
  if (g?.Capacitor?.isNativePlatform?.() && g.Capacitor.Plugins?.LocalNotifications) {
    return g.Capacitor.Plugins.LocalNotifications;
  }
  return null;
}

export function isWithinQuietHours(date: Date, settings: FollowAlertSettings): boolean {
  if (!settings.quietHoursEnabled) return false;
  const hour = date.getHours();
  const start = Math.max(0, Math.min(23, Math.floor(settings.quietStartHour)));
  const end = Math.max(0, Math.min(23, Math.floor(settings.quietEndHour)));
  if (start === end) return false;
  if (start < end) {
    return hour >= start && hour < end;
  }
  // Overnight window (e.g., 22:00 -> 07:00)
  return hour >= start || hour < end;
}

export function getNotificationPermissionState(): FollowAlertPermissionState {
  if (getNativeLocalNotifications()) return 'native';
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestFollowAlertPermission(): Promise<FollowAlertPermissionState> {
  const native = getNativeLocalNotifications();
  if (native?.requestPermissions) {
    try {
      const res = await native.requestPermissions();
      return res?.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

/**
 * Pure evaluator returning follow-tracker alerts eligible to notify right now,
 * respecting safe flags, category exclusions, quiet hours, bucket thresholds, and cooldowns.
 */
export function evaluateFollowAlerts(
  sightings: NearbySightingRecord[],
  settings: FollowAlertSettings,
  lastAlertedMsByFp: Record<string, number>,
  nowMs = Date.now()
): PendingFollowAlert[] {
  if (!settings.enabled) return [];
  if (isWithinQuietHours(new Date(nowMs), settings)) return [];

  const minBuckets = Math.max(2, Math.min(12, Math.floor(settings.minDistinctBuckets)));
  const cooldownMs = Math.max(5, Math.min(240, settings.cooldownMinutes)) * 60 * 1000;

  const alerts: PendingFollowAlert[] = [];
  for (const rec of sightings) {
    if (rec.isMarkedSafe) continue;
    if (rec.category === 'bb_ble_v1' || rec.category === 'generic_ble') continue;
    // Reuse baseline follow rules for default threshold, or honor custom threshold cleanly
    const meetsThreshold =
      minBuckets === 3 ? isRepeatedFollowAlert(rec) : rec.distinctBuckets.length >= minBuckets;
    if (!meetsThreshold) continue;

    const lastSent = lastAlertedMsByFp[rec.fingerprint] ?? 0;
    if (nowMs - lastSent < cooldownMs) continue;

    const rssiText = rec.lastRssiDbm !== null ? `${rec.lastRssiDbm} dBm` : 'range unknown';
    alerts.push({
      fingerprint: rec.fingerprint,
      title: `Repeated nearby signal: ${rec.label}`,
      body: `Seen across ${rec.distinctBuckets.length} separate 5-min windows (${rssiText}). Open Local Devices Finder to review or mark safe.`,
      bucketCount: rec.distinctBuckets.length,
      lastRssiDbm: rec.lastRssiDbm,
    });
  }
  return alerts;
}

export async function dispatchLocalFollowNotification(
  alert: PendingFollowAlert
): Promise<{ sent: boolean; channel: 'native' | 'browser' | 'none'; reason?: string }> {
  const native = getNativeLocalNotifications();
  if (native?.schedule) {
    try {
      const id = Math.abs(
        alert.fingerprint.split('').reduce((acc, ch) => ((acc << 5) - acc + ch.charCodeAt(0)) | 0, 0)
      ) % 2_000_000;
      await native.schedule({
        notifications: [
          {
            id,
            title: alert.title,
            body: alert.body,
            extra: { fingerprint: alert.fingerprint },
          },
        ],
      });
      return { sent: true, channel: 'native' };
    } catch (err) {
      return {
        sent: false,
        channel: 'none',
        reason: err instanceof Error ? err.message : 'Native notification scheduling failed.',
      };
    }
  }

  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return { sent: false, channel: 'none', reason: 'Notifications are unavailable in this runtime.' };
  }
  if (Notification.permission !== 'granted') {
    return { sent: false, channel: 'none', reason: 'Notification permission has not been granted.' };
  }
  try {
    new Notification(alert.title, {
      body: alert.body,
      tag: `bb-follow-${alert.fingerprint}`,
    });
    return { sent: true, channel: 'browser' };
  } catch (err) {
    return {
      sent: false,
      channel: 'none',
      reason: err instanceof Error ? err.message : 'Browser blocked local notification.',
    };
  }
}
