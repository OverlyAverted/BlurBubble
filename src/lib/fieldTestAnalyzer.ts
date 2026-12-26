import { createFieldTestRun, type HardwareFieldTestRun } from './hardwareFieldTest';

export interface RssiThresholdPoint {
  thresholdDbm: number;
  acceptedRuns: number;
  truePositives: number;
  falsePositives: number;
  precisionPercent: number;
  recallPercent: number;
  f1Score: number;
}

export interface RssiSweepAnalysis {
  recommendedThresholdDbm: number;
  bestPoint: RssiThresholdPoint;
  points: RssiThresholdPoint[];
  totalValidSamples: number;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

const VALID_BROADCASTERS = new Set<HardwareFieldTestRun['broadcasterDevice']>([
  'esp32_c3',
  'nrf52840',
  'ios_phone',
  'android_phone',
  'browser_channel',
]);

const VALID_ENVS = new Set<HardwareFieldTestRun['environment']>([
  'outdoor_street',
  'indoor_venue',
  'lab_bench',
]);

function normalizeBroadcaster(val: unknown): HardwareFieldTestRun['broadcasterDevice'] {
  const s = String(val ?? '').trim();
  return VALID_BROADCASTERS.has(s as HardwareFieldTestRun['broadcasterDevice'])
    ? (s as HardwareFieldTestRun['broadcasterDevice'])
    : 'esp32_c3';
}

function normalizeEnv(val: unknown): HardwareFieldTestRun['environment'] {
  const s = String(val ?? '').trim();
  return VALID_ENVS.has(s as HardwareFieldTestRun['environment'])
    ? (s as HardwareFieldTestRun['environment'])
    : 'outdoor_street';
}

function parseBoolean(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  const s = String(val ?? '').trim().toLowerCase();
  return s === 'true' || s === '1' || s === 'yes';
}

/**
 * Parses exported BlurBubble CSV or JSON field-test logs strictly into validated HardwareFieldTestRun objects.
 * Never fabricates missing runs.
 */
export function parseFieldTestImportText(rawText: string): {
  runs: HardwareFieldTestRun[];
  errors: string[];
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { runs: [], errors: ['Import file is empty.'] };
  }

  const runs: HardwareFieldTestRun[] = [];
  const errors: string[] = [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const list = Array.isArray(parsed) ? parsed : [parsed];
      list.slice(0, 200).forEach((item, idx) => {
        if (!item || typeof item !== 'object') {
          errors.push(`JSON item ${idx + 1} is not an object.`);
          return;
        }
        const row = item as Record<string, unknown>;
        const rssi = Number(row.rssiDbm);
        if (!Number.isFinite(rssi)) {
          errors.push(`JSON item ${idx + 1} missing numeric rssiDbm.`);
          return;
        }
        runs.push(
          createFieldTestRun({
            broadcasterDevice: normalizeBroadcaster(row.broadcasterDevice),
            receiverDevice: String(row.receiverDevice ?? 'Imported Receiver'),
            environment: normalizeEnv(row.environment),
            distanceMeters: Number(row.distanceMeters ?? 3),
            rssiDbm: rssi,
            detectionRatePercent: Number(row.detectionRatePercent ?? 0),
            falsePositivePercent: Number(row.falsePositivePercent ?? 0),
            blurLatencyMs: Number(row.blurLatencyMs ?? 0),
            batteryPercent:
              row.batteryPercent === null || row.batteryPercent === undefined || row.batteryPercent === ''
                ? null
                : Number(row.batteryPercent),
            crcVerified: parseBoolean(row.crcVerified),
            notes: String(row.notes ?? ''),
          })
        );
      });
      return { runs, errors };
    } catch {
      return { runs: [], errors: ['Invalid JSON syntax in imported field-test file.'] };
    }
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { runs: [], errors: ['CSV must include a header row and at least one data row.'] };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const col = (name: string) => headers.indexOf(name.toLowerCase());
  const rssiIdx = col('rssiDbm');
  if (rssiIdx === -1) {
    return { runs: [], errors: ['CSV missing required rssiDbm column.'] };
  }

  for (let i = 1; i < Math.min(lines.length, 201); i++) {
    const cells = splitCsvLine(lines[i]);
    const rssi = Number(cells[rssiIdx]);
    if (!Number.isFinite(rssi)) {
      errors.push(`Row ${i + 1}: invalid rssiDbm.`);
      continue;
    }
    const get = (name: string, fallback = '') => {
      const idx = col(name);
      return idx >= 0 ? (cells[idx] ?? fallback) : fallback;
    };
    const batteryRaw = get('batteryPercent', '');
    runs.push(
      createFieldTestRun({
        broadcasterDevice: normalizeBroadcaster(get('broadcasterDevice', 'esp32_c3')),
        receiverDevice: get('receiverDevice', 'Imported Receiver'),
        environment: normalizeEnv(get('environment', 'outdoor_street')),
        distanceMeters: Number(get('distanceMeters', '3')),
        rssiDbm: rssi,
        detectionRatePercent: Number(get('detectionRatePercent', '0')),
        falsePositivePercent: Number(get('falsePositivePercent', '0')),
        blurLatencyMs: Number(get('blurLatencyMs', '0')),
        batteryPercent: batteryRaw === '' ? null : Number(batteryRaw),
        crcVerified: parseBoolean(get('crcVerified', 'false')),
        notes: get('notes', ''),
      })
    );
  }

  return { runs, errors };
}

/**
 * Evaluates RSSI proximity thresholds from -85 dBm to -50 dBm (step 5) using real captured runs.
 * Treats a run as a desired target when distance <= 6m AND crcVerified === true.
 */
export function analyzeRssiThresholds(
  runs: HardwareFieldTestRun[],
  targetDistanceMeters = 6
): RssiSweepAnalysis | null {
  if (runs.length === 0) return null;

  const actualPositives = runs.filter((r) => r.crcVerified && r.distanceMeters <= targetDistanceMeters).length;
  const points: RssiThresholdPoint[] = [];

  for (let t = -85; t <= -50; t += 5) {
    const accepted = runs.filter((r) => r.crcVerified && r.rssiDbm >= t);
    const tp = accepted.filter((r) => r.distanceMeters <= targetDistanceMeters).length;
    const fp = accepted.length - tp;
    const precision = accepted.length > 0 ? tp / accepted.length : 0;
    const recall = actualPositives > 0 ? tp / actualPositives : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    points.push({
      thresholdDbm: t,
      acceptedRuns: accepted.length,
      truePositives: tp,
      falsePositives: fp,
      precisionPercent: Number((precision * 100).toFixed(1)),
      recallPercent: Number((recall * 100).toFixed(1)),
      f1Score: Number(f1.toFixed(3)),
    });
  }

  // Pick highest F1; prefer closer to -70 dBm on ties
  const bestPoint = [...points].sort((a, b) => {
    if (b.f1Score !== a.f1Score) return b.f1Score - a.f1Score;
    return Math.abs(a.thresholdDbm - -70) - Math.abs(b.thresholdDbm - -70);
  })[0];

  return {
    recommendedThresholdDbm: bestPoint.thresholdDbm,
    bestPoint,
    points,
    totalValidSamples: runs.filter((r) => r.crcVerified).length,
  };
}

export const CALIBRATED_RX_GATE_STORAGE_KEY = 'bb_calibrated_rx_gate_dbm_v1';

export interface EnvironmentRssiSummary {
  environment: HardwareFieldTestRun['environment'];
  runCount: number;
  analysis: RssiSweepAnalysis | null;
}

export function analyzeRssiByEnvironment(
  runs: HardwareFieldTestRun[],
  targetDistanceMeters = 6
): EnvironmentRssiSummary[] {
  const envs: HardwareFieldTestRun['environment'][] = ['outdoor_street', 'indoor_venue', 'lab_bench'];
  return envs.map((env) => {
    const subset = runs.filter((r) => r.environment === env);
    return {
      environment: env,
      runCount: subset.length,
      analysis: analyzeRssiThresholds(subset, targetDistanceMeters),
    };
  });
}

export function buildFirmwareCalibrationSnippet(params: {
  thresholdDbm: number;
  environment: string;
  sampleCount: number;
  f1Score: number;
}): string {
  const clamped = Math.max(-95, Math.min(-35, Math.round(params.thresholdDbm)));
  const dateStr = new Date().toISOString().slice(0, 10);
  return [
    `// BlurBubble BB-BLE-v1 calibrated proximity gate (${dateStr})`,
    `// Environment: ${params.environment} | Valid samples: ${params.sampleCount} | F1: ${params.f1Score.toFixed(3)}`,
    `#define BB_RSSI_PROXIMITY_GATE_DBM (${clamped})`,
  ].join('\n');
}

