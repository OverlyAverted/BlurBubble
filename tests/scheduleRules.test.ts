import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateActiveScheduleSlot } from '../src/lib/scheduleRules.ts';
import type { ScheduleSlot } from '../src/types.ts';

const SAMPLE_SLOTS: ScheduleSlot[] = [
  {
    id: 'work-slot',
    label: 'Work (Low Threat)',
    startTime: '09:00',
    endTime: '17:00',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    broadcastEnabled: false,
    icon: 'briefcase',
    isActive: true,
  },
  {
    id: 'night-slot',
    label: 'Night Watch',
    startTime: '22:00',
    endTime: '06:00',
    days: ['Fri', 'Sat'],
    broadcastEnabled: true,
    icon: 'shield',
    isActive: true,
  },
];

test('evaluateActiveScheduleSlot matches weekday schedule window', () => {
  // Monday 10:30 local
  const monMorning = new Date(2026, 11, 7, 10, 30, 0);
  const res = evaluateActiveScheduleSlot(SAMPLE_SLOTS, true, monMorning);
  assert.ok(res);
  assert.equal(res.slot.id, 'work-slot');
  assert.equal(res.slot.broadcastEnabled, false);
  assert.match(res.slotKey, /^work-slot:2026-12-07:0$/);
});

test('evaluateActiveScheduleSlot returns null when disabled or outside hours', () => {
  const monMorning = new Date(2026, 11, 7, 10, 30, 0);
  assert.equal(evaluateActiveScheduleSlot(SAMPLE_SLOTS, false, monMorning), null);

  const monEvening = new Date(2026, 11, 7, 20, 0, 0);
  assert.equal(evaluateActiveScheduleSlot(SAMPLE_SLOTS, true, monEvening), null);
});

test('evaluateActiveScheduleSlot handles overnight wraparound across midnight', () => {
  // Friday 23:30 (matches Friday 22:00..06:00)
  const friLate = new Date(2026, 11, 4, 23, 30, 0);
  const lateMatch = evaluateActiveScheduleSlot(SAMPLE_SLOTS, true, friLate);
  assert.ok(lateMatch);
  assert.equal(lateMatch.slot.id, 'night-slot');

  // Sunday 03:15 (previous day was Saturday, matches Sat 22:00..06:00)
  const sunEarly = new Date(2026, 11, 6, 3, 15, 0);
  const earlyMatch = evaluateActiveScheduleSlot(SAMPLE_SLOTS, true, sunEarly);
  assert.ok(earlyMatch);
  assert.equal(earlyMatch.slot.id, 'night-slot');
  assert.equal(earlyMatch.slot.broadcastEnabled, true);
});
