import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FOLLOW_ALERT_SETTINGS,
  evaluateFollowAlerts,
  isWithinQuietHours,
} from '../src/lib/followAlertEngine';
import type { NearbySightingRecord } from '../src/lib/nearbySightingLedger';
import {
  resolveEffectiveVisionBackend,
  buildVisionBackendSummary,
} from '../src/lib/visionBackendState';
import {
  computeJobProgress,
  formatEtaSeconds,
  runCancelableFrameJob,
} from '../src/lib/videoRedactionJob';
import {
  analyzeRssiByEnvironment,
  buildFirmwareCalibrationSnippet,
} from '../src/lib/fieldTestAnalyzer';
import { createFieldTestRun } from '../src/lib/hardwareFieldTest';
import {
  buildTakedownFollowUpIcs,
  compareDHashSets,
  computeFollowUpDueDate,
  getFollowUpDaysForJurisdiction,
} from '../src/lib/takedownCalendar';
import { buildTakedownNotice, type TakedownCase } from '../src/lib/uploadDiscovery';

test('followAlertEngine handles overnight quiet hours, cooldowns, and safe exclusions', () => {
  const quietSettings = {
    ...DEFAULT_FOLLOW_ALERT_SETTINGS,
    enabled: true,
    quietHoursEnabled: true,
    quietStartHour: 22,
    quietEndHour: 7,
  };
  assert.equal(isWithinQuietHours(new Date('2026-12-24T23:30:00'), quietSettings), true);
  assert.equal(isWithinQuietHours(new Date('2026-12-24T06:15:00'), quietSettings), true);
  assert.equal(isWithinQuietHours(new Date('2026-12-24T14:00:00'), quietSettings), false);

  const trackerRec: NearbySightingRecord = {
    fingerprint: 'trk-1',
    category: 'tracker',
    confidence: 'possible_cue',
    label: 'Tile Tag',
    matchedIdentifier: '0xFEED',
    firstSeenAt: '2026-12-24T10:00:00.000Z',
    lastSeenAt: '2026-12-24T10:15:00.000Z',
    sightingCount: 6,
    distinctBuckets: [1, 2, 3],
    peakRssiDbm: -60,
    lastRssiDbm: -63,
    isMarkedSafe: false,
    userNote: '',
  };
  const safeRec: NearbySightingRecord = { ...trackerRec, fingerprint: 'trk-safe', isMarkedSafe: true };
  const bbRec: NearbySightingRecord = { ...trackerRec, fingerprint: 'bb-1', category: 'bb_ble_v1' };

  const activeSettings = { ...DEFAULT_FOLLOW_ALERT_SETTINGS, enabled: true, cooldownMinutes: 20 };
  const nowMs = Date.parse('2026-12-24T12:00:00.000Z');
  const due = evaluateFollowAlerts([trackerRec, safeRec, bbRec], activeSettings, {}, nowMs);
  assert.equal(due.length, 1);
  assert.equal(due[0].fingerprint, 'trk-1');

  // Cooldown suppresses duplicate alert within 20 min
  const suppressed = evaluateFollowAlerts(
    [trackerRec],
    activeSettings,
    { 'trk-1': nowMs - 5 * 60 * 1000 },
    nowMs
  );
  assert.equal(suppressed.length, 0);
});

test('visionBackendState falls back honestly and videoRedactionJob supports AbortController cancellation', async () => {
  const noProbe = resolveEffectiveVisionBackend('onnx_webgpu_optin', null);
  assert.equal(noProbe.effectiveBackend, 'mediapipe_wasm');
  assert.ok(noProbe.autoFallbackReason);

  const summary = buildVisionBackendSummary({
    requestedBackend: 'onnx_webgpu_optin',
    effectiveBackend: 'mediapipe_wasm',
    lastProbeAt: null,
    lastAvgInferenceMs: null,
    autoFallbackReason: noProbe.autoFallbackReason,
  });
  assert.match(summary, /MediaPipe WASM active/);

  const prog = computeJobProgress(5, 10, 2000, 'running');
  assert.equal(prog.percent, 50);
  assert.equal(prog.measuredFps, 2.5);
  assert.equal(formatEtaSeconds(prog.etaSeconds), '2s left');

  const ac = new AbortController();
  let seenFrames = 0;
  const result = await runCancelableFrameJob({
    totalFrames: 10,
    signal: ac.signal,
    onFrame: (idx) => {
      seenFrames += 1;
      if (idx === 2) ac.abort();
    },
  });
  assert.equal(seenFrames, 3);
  assert.equal(result.status, 'cancelled');
  assert.equal(result.processedFrames, 3);
});

test('fieldTestAnalyzer splits RSSI calibration by environment and formats firmware #define', () => {
  const runs = [
    createFieldTestRun({
      broadcasterDevice: 'esp32_c3',
      receiverDevice: 'Phone A',
      environment: 'outdoor_street',
      distanceMeters: 2,
      rssiDbm: -58,
      detectionRatePercent: 100,
      falsePositivePercent: 0,
      blurLatencyMs: 15,
      batteryPercent: 95,
      crcVerified: true,
      notes: '',
    }),
    createFieldTestRun({
      broadcasterDevice: 'esp32_c3',
      receiverDevice: 'Phone A',
      environment: 'outdoor_street',
      distanceMeters: 12,
      rssiDbm: -84,
      detectionRatePercent: 0,
      falsePositivePercent: 0,
      blurLatencyMs: 0,
      batteryPercent: 95,
      crcVerified: true,
      notes: '',
    }),
    createFieldTestRun({
      broadcasterDevice: 'nrf52840',
      receiverDevice: 'Phone B',
      environment: 'indoor_venue',
      distanceMeters: 4,
      rssiDbm: -64,
      detectionRatePercent: 98,
      falsePositivePercent: 0,
      blurLatencyMs: 18,
      batteryPercent: 90,
      crcVerified: true,
      notes: '',
    }),
  ];

  const byEnv = analyzeRssiByEnvironment(runs, 6);
  const outdoor = byEnv.find((e) => e.environment === 'outdoor_street')!;
  const indoor = byEnv.find((e) => e.environment === 'indoor_venue')!;
  const bench = byEnv.find((e) => e.environment === 'lab_bench')!;

  assert.equal(outdoor.runCount, 2);
  assert.equal(outdoor.analysis?.bestPoint.f1Score, 1);
  assert.equal(indoor.runCount, 1);
  assert.equal(bench.runCount, 0);
  assert.equal(bench.analysis, null);

  const snippet = buildFirmwareCalibrationSnippet({
    thresholdDbm: -68,
    environment: 'outdoor_street',
    sampleCount: 2,
    f1Score: 1,
  });
  assert.match(snippet, /#define BB_RSSI_PROXIMITY_GATE_DBM \(-68\)/);
});

test('takedownCalendar computes jurisdiction due dates, exports RFC 5545 .ics, and compares multi-frame hashes', () => {
  assert.equal(getFollowUpDaysForJurisdiction('gdpr_eu'), 30);
  assert.equal(getFollowUpDaysForJurisdiction('bipa_us'), 14);
  assert.equal(getFollowUpDaysForJurisdiction('platform_privacy'), 7);

  const sentAt = '2026-12-01T12:00:00.000Z';
  const due = computeFollowUpDueDate(sentAt, 'bipa_us');
  assert.equal(due, '2026-12-15T12:00:00.000Z');

  const tdCase: TakedownCase = {
    id: 'td-123',
    targetUrl: 'https://example.org/video/1',
    platformLabel: 'Example, Host; Inc',
    jurisdiction: 'gdpr_eu',
    status: 'sent',
    reason: 'Filmed without consent',
    noticeText: buildTakedownNotice({
      targetUrl: 'https://example.org/video/1',
      platformLabel: 'Example, Host; Inc',
      jurisdiction: 'gdpr_eu',
      requesterName: 'Alex',
      reason: 'Filmed without consent',
    }),
    createdAt: sentAt,
    sentAt,
    followUpDueAt: computeFollowUpDueDate(sentAt, 'gdpr_eu'),
  };

  const ics = buildTakedownFollowUpIcs(tdCase);
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('BEGIN:VEVENT'));
  assert.ok(ics.includes('BEGIN:VALARM'));
  assert.ok(ics.includes('Example\\, Host\\; Inc'));
  assert.ok(ics.includes('END:VCALENDAR'));

  const multi = compareDHashSets(
    ['0000000000000000', 'FFFFFFFFFFFFFFFF'],
    ['1111111111111111', '0000000000000001']
  );
  assert.ok(multi);
  assert.equal(multi.comparedPairs, 4);
  assert.equal(multi.bestDistance, 1);
  assert.equal(multi.bestRefIndex, 0);
  assert.equal(multi.bestCandIndex, 1);
  assert.equal(multi.classification.level, 'exact_or_near');
});
