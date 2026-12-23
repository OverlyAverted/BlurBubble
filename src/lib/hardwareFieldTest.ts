export interface HardwareFieldTestRun {
  id: string;
  recordedAt: string;
  broadcasterDevice: 'esp32_c3' | 'nrf52840' | 'ios_phone' | 'android_phone' | 'browser_channel';
  receiverDevice: string;
  environment: 'outdoor_street' | 'indoor_venue' | 'lab_bench';
  distanceMeters: number;
  rssiDbm: number;
  detectionRatePercent: number;
  falsePositivePercent: number;
  blurLatencyMs: number;
  batteryPercent: number | null;
  crcVerified: boolean;
  notes: string;
}

export interface HardwareFieldTestSummary {
  totalRuns: number;
  verifiedRuns: number;
  avgRssiDbm: number | null;
  avgDetectionRatePercent: number | null;
  avgFalsePositivePercent: number | null;
  avgBlurLatencyMs: number | null;
  maxDistanceMeetingGateMeters: number | null;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function createFieldTestRun(
  input: Omit<HardwareFieldTestRun, 'id' | 'recordedAt'>
): HardwareFieldTestRun {
  return {
    id: `ft-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    recordedAt: new Date().toISOString(),
    broadcasterDevice: input.broadcasterDevice,
    receiverDevice: input.receiverDevice.trim().slice(0, 80) || 'Unnamed Receiver',
    environment: input.environment,
    distanceMeters: Number(clampNumber(input.distanceMeters, 0.1, 200).toFixed(1)),
    rssiDbm: Math.round(clampNumber(input.rssiDbm, -120, 10)),
    detectionRatePercent: Number(clampNumber(input.detectionRatePercent, 0, 100).toFixed(1)),
    falsePositivePercent: Number(clampNumber(input.falsePositivePercent, 0, 100).toFixed(1)),
    blurLatencyMs: Number(clampNumber(input.blurLatencyMs, 0, 5000).toFixed(1)),
    batteryPercent:
      input.batteryPercent === null
        ? null
        : Math.round(clampNumber(input.batteryPercent, 0, 100)),
    crcVerified: Boolean(input.crcVerified),
    notes: input.notes.trim().slice(0, 240),
  };
}

export function summarizeFieldTestRuns(runs: HardwareFieldTestRun[]): HardwareFieldTestSummary {
  if (runs.length === 0) {
    return {
      totalRuns: 0,
      verifiedRuns: 0,
      avgRssiDbm: null,
      avgDetectionRatePercent: null,
      avgFalsePositivePercent: null,
      avgBlurLatencyMs: null,
      maxDistanceMeetingGateMeters: null,
    };
  }

  const avg = (values: number[]) =>
    Number((values.reduce((acc, n) => acc + n, 0) / values.length).toFixed(1));

  const gatedRuns = runs.filter((r) => r.rssiDbm >= -70 && r.crcVerified);
  return {
    totalRuns: runs.length,
    verifiedRuns: runs.filter((r) => r.crcVerified).length,
    avgRssiDbm: avg(runs.map((r) => r.rssiDbm)),
    avgDetectionRatePercent: avg(runs.map((r) => r.detectionRatePercent)),
    avgFalsePositivePercent: avg(runs.map((r) => r.falsePositivePercent)),
    avgBlurLatencyMs: avg(runs.map((r) => r.blurLatencyMs)),
    maxDistanceMeetingGateMeters:
      gatedRuns.length > 0 ? Math.max(...gatedRuns.map((r) => r.distanceMeters)) : null,
  };
}

function escapeCsvCell(value: string | number | boolean | null): string {
  const raw = value === null ? '' : String(value);
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function exportFieldTestRunsAsCsv(runs: HardwareFieldTestRun[]): string {
  const header = [
    'id',
    'recordedAt',
    'broadcasterDevice',
    'receiverDevice',
    'environment',
    'distanceMeters',
    'rssiDbm',
    'detectionRatePercent',
    'falsePositivePercent',
    'blurLatencyMs',
    'batteryPercent',
    'crcVerified',
    'notes',
  ].join(',');

  const lines = runs.map((r) =>
    [
      r.id,
      r.recordedAt,
      r.broadcasterDevice,
      r.receiverDevice,
      r.environment,
      r.distanceMeters,
      r.rssiDbm,
      r.detectionRatePercent,
      r.falsePositivePercent,
      r.blurLatencyMs,
      r.batteryPercent,
      r.crcVerified,
      r.notes,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [header, ...lines].join('\n');
}
