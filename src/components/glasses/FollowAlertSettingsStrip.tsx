import { useState } from 'react';
import { Bell, BellOff, Check, Moon } from 'lucide-react';
import {
  dispatchLocalFollowNotification,
  getNotificationPermissionState,
  requestFollowAlertPermission,
  type FollowAlertSettings,
} from '../../lib/followAlertEngine';

export interface FollowAlertSettingsStripProps {
  settings: FollowAlertSettings;
  onChange: (next: FollowAlertSettings) => void;
  onFeedback?: (msg: string) => void;
}

export function FollowAlertSettingsStrip({
  settings,
  onChange,
  onFeedback,
}: FollowAlertSettingsStripProps) {
  const [expanded, setExpanded] = useState(false);
  const [perm, setPerm] = useState(() => getNotificationPermissionState());
  const [testing, setTesting] = useState(false);

  const handleToggleEnabled = async () => {
    if (settings.enabled) {
      onChange({ ...settings, enabled: false });
      onFeedback?.('Local follow-tracker notifications paused.');
      return;
    }
    const current = getNotificationPermissionState();
    if (current === 'default') {
      const next = await requestFollowAlertPermission();
      setPerm(next);
      if (next !== 'granted' && next !== 'native') {
        onFeedback?.('Notification permission denied. Alerts remain inline in the Sightings Log.');
        return;
      }
    } else {
      setPerm(current);
    }
    onChange({ ...settings, enabled: true });
    onFeedback?.('Local follow-tracker notifications enabled (zero cloud push).');
  };

  const handleRequestPermission = async () => {
    const next = await requestFollowAlertPermission();
    setPerm(next);
    onFeedback?.(
      next === 'granted' || next === 'native'
        ? 'Notification permission ready.'
        : 'Browser/OS blocked notifications — open device settings to allow.'
    );
  };

  const handleTestNotification = async () => {
    setTesting(true);
    const res = await dispatchLocalFollowNotification({
      fingerprint: 'bb-test-alert',
      title: 'BlurBubble alert test',
      body: 'Local follow-tracker notifications are working on this device.',
      bucketCount: settings.minDistinctBuckets,
      lastRssiDbm: -64,
    });
    setTesting(false);
    onFeedback?.(
      res.sent
        ? `Sent test notification via ${res.channel} bridge.`
        : res.reason || 'Unable to send notification in this browser.'
    );
  };

  const permLabel =
    perm === 'native'
      ? 'Native bridge'
      : perm === 'granted'
        ? 'Allowed'
        : perm === 'denied'
          ? 'Blocked'
          : perm === 'unsupported'
            ? 'Unsupported'
            : 'Not asked';

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {settings.enabled ? (
            <Bell className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <BellOff className="w-4 h-4 text-slate-400 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white">Local follow-tracker alerts</div>
            <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-1.5 tabular-nums">
              <span>{permLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{settings.minDistinctBuckets} windows</span>
              <span aria-hidden="true">·</span>
              <span>{settings.cooldownMinutes}m cooldown</span>
              {settings.quietHoursEnabled && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Quiet {settings.quietStartHour}:00–{settings.quietEndHour}:00
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            id="btn-toggle-follow-alerts"
            onClick={() => void handleToggleEnabled()}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
              settings.enabled
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-slate-800 text-white border border-slate-700 hover:bg-slate-700'
            }`}
          >
            {settings.enabled ? 'Alerts On' : 'Enable Alerts'}
          </button>
          <button
            type="button"
            id="btn-expand-follow-alert-settings"
            onClick={() => setExpanded((prev) => !prev)}
            className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-slate-950 border border-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {expanded ? 'Hide' : 'Tune'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1 text-slate-300">
            <span>Min 5-min windows ({settings.minDistinctBuckets})</span>
            <input
              type="range"
              min={2}
              max={6}
              value={settings.minDistinctBuckets}
              onChange={(e) =>
                onChange({ ...settings, minDistinctBuckets: Number(e.target.value) })
              }
              className="w-full accent-emerald-400"
            />
          </label>

          <label className="space-y-1 text-slate-300">
            <span>Cooldown ({settings.cooldownMinutes} min)</span>
            <input
              type="range"
              min={10}
              max={60}
              step={5}
              value={settings.cooldownMinutes}
              onChange={(e) =>
                onChange({ ...settings, cooldownMinutes: Number(e.target.value) })
              }
              className="w-full accent-emerald-400"
            />
          </label>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() =>
                onChange({ ...settings, quietHoursEnabled: !settings.quietHoursEnabled })
              }
              className={`min-h-[40px] w-full px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 cursor-pointer ${
                settings.quietHoursEnabled
                  ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 bg-slate-950 text-slate-300'
              }`}
            >
              <Moon className="w-3.5 h-3.5 shrink-0" />
              <span>Quiet hours {settings.quietHoursEnabled ? 'on' : 'off'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {perm === 'default' && (
              <button
                type="button"
                onClick={() => void handleRequestPermission()}
                className="min-h-[40px] flex-1 px-3 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs font-medium cursor-pointer"
              >
                Allow
              </button>
            )}
            <button
              type="button"
              disabled={testing || (perm !== 'granted' && perm !== 'native')}
              onClick={() => void handleTestNotification()}
              className="min-h-[40px] flex-1 px-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 disabled:opacity-40 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{testing ? 'Sending...' : 'Test Alert'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
