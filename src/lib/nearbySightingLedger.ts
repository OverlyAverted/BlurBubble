import type { ClassifiedNearbySignal, SignalCategory, SignalConfidence } from './nearbySignalClassifier';

export const SIGHTING_BUCKET_MS = 5 * 60 * 1000; // 5-minute time buckets
export const SIGHTING_RETENTION_MS = 24 * 60 * 60 * 1000; // Auto-prune after 24h
export const SIGHTING_MAX_RECORDS = 200;

export interface NearbySightingRecord {
  fingerprint: string;
  category: SignalCategory;
  confidence: SignalConfidence;
  label: string;
  matchedIdentifier: string;
  firstSeenAt: string;
  lastSeenAt: string;
  sightingCount: number;
  distinctBuckets: number[];
  peakRssiDbm: number | null;
  lastRssiDbm: number | null;
  isMarkedSafe: boolean;
  userNote: string;
}

export function getTimeBucket(epochMs: number): number {
  return Math.floor(epochMs / SIGHTING_BUCKET_MS);
}

export function pruneSightingRecords(
  records: NearbySightingRecord[],
  nowMs = Date.now(),
  retentionMs = SIGHTING_RETENTION_MS
): NearbySightingRecord[] {
  const cutoff = nowMs - retentionMs;
  const fresh = records.filter((rec) => {
    const lastMs = Date.parse(rec.lastSeenAt);
    return Number.isFinite(lastMs) && lastMs >= cutoff;
  });
  return fresh
    .sort((a, b) => Date.parse(b.lastSeenAt) - Date.parse(a.lastSeenAt))
    .slice(0, SIGHTING_MAX_RECORDS);
}

/**
 * Records a classified observation into the local-only sighting ledger.
 * Uses 5-minute distinct buckets so burst packets don't falsely trigger follow warnings.
 */
export function recordSighting(
  records: NearbySightingRecord[],
  signal: ClassifiedNearbySignal,
  nowMs = Date.now()
): NearbySightingRecord[] {
  const bucket = getTimeBucket(nowMs);
  const nowIso = new Date(nowMs).toISOString();
  const pruned = pruneSightingRecords(records, nowMs);

  const idx = pruned.findIndex((item) => item.fingerprint === signal.fingerprint);
  if (idx === -1) {
    const nextRecord: NearbySightingRecord = {
      fingerprint: signal.fingerprint,
      category: signal.category,
      confidence: signal.confidence,
      label: signal.label,
      matchedIdentifier: signal.matchedIdentifier,
      firstSeenAt: nowIso,
      lastSeenAt: nowIso,
      sightingCount: 1,
      distinctBuckets: [bucket],
      peakRssiDbm: signal.rssiDbm,
      lastRssiDbm: signal.rssiDbm,
      isMarkedSafe: false,
      userNote: '',
    };
    return [nextRecord, ...pruned].slice(0, SIGHTING_MAX_RECORDS);
  }

  const existing = pruned[idx];
  const nextBuckets = existing.distinctBuckets.includes(bucket)
    ? existing.distinctBuckets
    : [...existing.distinctBuckets, bucket].slice(-48);
  const nextPeak =
    signal.rssiDbm === null
      ? existing.peakRssiDbm
      : existing.peakRssiDbm === null
        ? signal.rssiDbm
        : Math.max(existing.peakRssiDbm, signal.rssiDbm);

  const updated: NearbySightingRecord = {
    ...existing,
    label: signal.label,
    confidence: signal.confidence,
    matchedIdentifier: signal.matchedIdentifier,
    lastSeenAt: nowIso,
    sightingCount: existing.sightingCount + 1,
    distinctBuckets: nextBuckets,
    peakRssiDbm: nextPeak,
    lastRssiDbm: signal.rssiDbm ?? existing.lastRssiDbm,
  };

  const rest = pruned.filter((_, i) => i !== idx);
  return [updated, ...rest].slice(0, SIGHTING_MAX_RECORDS);
}

export function setSightingSafeFlag(
  records: NearbySightingRecord[],
  fingerprint: string,
  isSafe: boolean
): NearbySightingRecord[] {
  return records.map((rec) =>
    rec.fingerprint === fingerprint ? { ...rec, isMarkedSafe: isSafe } : rec
  );
}

export function updateSightingNote(
  records: NearbySightingRecord[],
  fingerprint: string,
  note: string
): NearbySightingRecord[] {
  const clean = note.trim().slice(0, 120);
  return records.map((rec) =>
    rec.fingerprint === fingerprint ? { ...rec, userNote: clean } : rec
  );
}

export function isRepeatedFollowAlert(record: NearbySightingRecord): boolean {
  if (record.isMarkedSafe) return false;
  if (record.category === 'bb_ble_v1' || record.category === 'generic_ble') return false;
  // 3+ distinct 5-minute buckets (>= ~10-15 min span)
  return record.distinctBuckets.length >= 3;
}

export function getRepeatedSightings(records: NearbySightingRecord[]): NearbySightingRecord[] {
  return records
    .filter((rec) => rec.distinctBuckets.length >= 2)
    .sort((a, b) => {
      const aAlert = isRepeatedFollowAlert(a) ? 1 : 0;
      const bAlert = isRepeatedFollowAlert(b) ? 1 : 0;
      if (bAlert !== aAlert) return bAlert - aAlert;
      if (b.distinctBuckets.length !== a.distinctBuckets.length) {
        return b.distinctBuckets.length - a.distinctBuckets.length;
      }
      return Date.parse(b.lastSeenAt) - Date.parse(a.lastSeenAt);
    });
}

function escapeCsv(val: string | number | boolean | null): string {
  const s = val === null ? '' : String(val);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function exportSightingsAsCsv(records: NearbySightingRecord[]): string {
  const header = [
    'fingerprint',
    'category',
    'confidence',
    'label',
    'matchedIdentifier',
    'firstSeenAt',
    'lastSeenAt',
    'sightingCount',
    'distinct5MinBuckets',
    'peakRssiDbm',
    'lastRssiDbm',
    'isMarkedSafe',
    'userNote',
  ].join(',');

  const lines = records.map((r) =>
    [
      r.fingerprint,
      r.category,
      r.confidence,
      r.label,
      r.matchedIdentifier,
      r.firstSeenAt,
      r.lastSeenAt,
      r.sightingCount,
      r.distinctBuckets.length,
      r.peakRssiDbm,
      r.lastRssiDbm,
      r.isMarkedSafe,
      r.userNote,
    ]
      .map(escapeCsv)
      .join(',')
  );

  return [header, ...lines].join('\n');
}
