import { ScheduleSlot } from '../types';

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export interface ScheduleEvaluationMatch {
  slot: ScheduleSlot;
  slotKey: string;
}

function parseMinutes(hhmm: string): number | null {
  const parts = hhmm.trim().split(':');
  if (parts.length !== 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

/**
 * Evaluates active ScheduleSlots against the provided local Date.
 * Supports same-day ranges (e.g. 09:00..17:00) and overnight ranges (e.g. 22:00..06:00).
 */
export function evaluateActiveScheduleSlot(
  slots: ScheduleSlot[] | undefined,
  smartSchedulingEnabled: boolean | undefined,
  now: Date = new Date()
): ScheduleEvaluationMatch | null {
  if (!smartSchedulingEnabled || !Array.isArray(slots) || slots.length === 0) {
    return null;
  }

  const dayIndex = now.getDay();
  const todayLabel = WEEKDAY_NAMES[dayIndex];
  const prevDayLabel = WEEKDAY_NAMES[(dayIndex + 6) % 7];
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const dateStamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  for (const slot of slots) {
    if (!slot || !slot.isActive || !Array.isArray(slot.days)) continue;
    const startMins = parseMinutes(slot.startTime);
    const endMins = parseMinutes(slot.endTime);
    if (startMins === null || endMins === null) continue;

    let matches = false;
    if (startMins <= endMins) {
      matches = slot.days.includes(todayLabel) && currentMins >= startMins && currentMins <= endMins;
    } else {
      // Overnight schedule (e.g., 22:00 -> 06:00)
      const afterStartToday = slot.days.includes(todayLabel) && currentMins >= startMins;
      const beforeEndFromYesterday = slot.days.includes(prevDayLabel) && currentMins <= endMins;
      matches = afterStartToday || beforeEndFromYesterday;
    }

    if (matches) {
      return {
        slot,
        slotKey: `${slot.id}:${dateStamp}:${slot.broadcastEnabled ? '1' : '0'}`,
      };
    }
  }

  return null;
}
