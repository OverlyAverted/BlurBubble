export interface NfcDoorwayPayload {
  schema: 'blurbubble-nfc-v1';
  url: string;
  presetId: string;
  venueName: string;
  rangeMeters: number;
  privacyLevel: string;
}

export interface RangingComparison {
  distanceMeters: number;
  environment: 'open_line' | 'indoor_office' | 'dense_crowd';
  bleErrorMeters: number;
  uwbErrorMeters: number;
  precisionGainFactor: number;
  recommendation: string;
}

export interface MatterBeaconManifest {
  schema: 'blurbubble-matter-esp32c6-v1';
  generatedAt: string;
  venueName: string;
  transport: 'BLE_5_3_plus_Thread_Matter_1_3';
  serviceUuids: { compact: string; extended: string; manufacturerId: string };
  txRangeMeters: number;
  otaSigning: 'ECDSA-P256-detached';
  batteryProfile: 'CR2477_1000mAh_or_USB_C_5V';
  estimatedMonthsBattery: number;
}

export interface GlassesSdkContract {
  schema: 'blurbubble-glasses-sdk-v1';
  protocol: 'BB-BLE-v1 (Open Draft, non-IETF)';
  supportedTargets: string[];
  requiredPermissions: string[];
  optOutActions: Record<string, string>;
  handshakeWindowMs: number;
}

interface NdefRecordLike {
  recordType: string;
  data?: DataView;
}

interface NdefReadingEventLike {
  message: { records: NdefRecordLike[] };
}

interface NdefReaderLike {
  scan(): Promise<void>;
  write(message: { records: Array<{ recordType: string; data: string }> }): Promise<void>;
  onreading: ((event: NdefReadingEventLike) => void) | null;
  onreadingerror: (() => void) | null;
}

export function isWebNfcSupported(): boolean {
  return typeof window !== 'undefined' && 'NDEFReader' in window;
}

export function buildNfcDoorwayPayload(params: {
  origin?: string;
  presetId: string;
  venueName: string;
  rangeMeters: number;
  privacyLevel: string;
}): NfcDoorwayPayload {
  const safeOrigin = (() => {
    const raw = (params.origin || 'https://blurbubble.local').trim();
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.origin : 'https://blurbubble.local';
    } catch {
      return 'https://blurbubble.local';
    }
  })();

  const qs = new URLSearchParams({
    tab: 'safe_zone',
    preset: params.presetId.slice(0, 48),
    range: String(Math.max(1, Math.min(200, Math.round(params.rangeMeters)))),
  });

  return {
    schema: 'blurbubble-nfc-v1',
    url: `${safeOrigin}/?${qs.toString()}`,
    presetId: params.presetId.slice(0, 48),
    venueName: params.venueName.trim().slice(0, 80) || 'Safe-Zone Venue',
    rangeMeters: Math.max(1, Math.min(200, Math.round(params.rangeMeters))),
    privacyLevel: params.privacyLevel,
  };
}

export function parseNfcDoorwayUrl(rawUrl: string): { presetId: string | null; rangeMeters: number | null } | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const presetId = parsed.searchParams.get('preset');
    const rangeRaw = parsed.searchParams.get('range');
    const rangeNum = rangeRaw ? Number(rangeRaw) : null;
    const rangeMeters =
      rangeNum !== null && Number.isFinite(rangeNum) && rangeNum >= 1 && rangeNum <= 200
        ? Math.round(rangeNum)
        : null;
    return { presetId, rangeMeters };
  } catch {
    return null;
  }
}

export async function writeNfcDoorwayTag(payload: NfcDoorwayPayload): Promise<{ ok: boolean; message: string }> {
  if (!isWebNfcSupported()) {
    return {
      ok: false,
      message: 'Web NFC is available on Android Chrome over HTTPS. Copy the NDEF URL below to flash with any NFC app.',
    };
  }
  try {
    const NdefCtor = (window as unknown as { NDEFReader: new () => NdefReaderLike }).NDEFReader;
    const writer = new NdefCtor();
    await writer.write({
      records: [{ recordType: 'url', data: payload.url }],
    });
    return { ok: true, message: `Wrote Safe-Zone doorway tag (${payload.url}) to NFC sticker.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'NFC write cancelled or permission denied.',
    };
  }
}

export function compareRangingAccuracy(
  distanceMeters: number,
  environment: RangingComparison['environment']
): RangingComparison {
  const d = Math.max(1, Math.min(100, distanceMeters));
  const bleFactor = environment === 'open_line' ? 0.22 : environment === 'indoor_office' ? 0.38 : 0.52;
  const uwbBase = environment === 'open_line' ? 0.1 : environment === 'indoor_office' ? 0.18 : 0.28;
  const bleErrorMeters = Number(Math.max(0.8, d * bleFactor).toFixed(2));
  const uwbErrorMeters = Number(Math.min(0.85, uwbBase + d * 0.008).toFixed(2));
  const precisionGainFactor = Number((bleErrorMeters / Math.max(0.05, uwbErrorMeters)).toFixed(1));
  const recommendation =
    environment === 'open_line'
      ? 'BLE 5.3 RSSI works well for broad entry boundaries; UWB locks doorway thresholds.'
      : 'Pair UWB (Apple Nearby Interaction / Android UWB) with BLE to prevent false triggers through walls.';

  return { distanceMeters: d, environment, bleErrorMeters, uwbErrorMeters, precisionGainFactor, recommendation };
}

export function buildMatterEsp32C6Manifest(params: {
  venueName: string;
  txRangeMeters: number;
}): MatterBeaconManifest {
  const txRangeMeters = Math.max(3, Math.min(150, Math.round(params.txRangeMeters)));
  const estimatedMonthsBattery = txRangeMeters <= 12 ? 18 : txRangeMeters <= 30 ? 11 : 6;
  return {
    schema: 'blurbubble-matter-esp32c6-v1',
    generatedAt: new Date().toISOString(),
    venueName: params.venueName.trim().slice(0, 80) || 'Safe-Zone Venue',
    transport: 'BLE_5_3_plus_Thread_Matter_1_3',
    serviceUuids: {
      compact: '0xFE69',
      extended: '0xFD70',
      manufacturerId: '0x04BB',
    },
    txRangeMeters,
    otaSigning: 'ECDSA-P256-detached',
    batteryProfile: 'CR2477_1000mAh_or_USB_C_5V',
    estimatedMonthsBattery,
  };
}

export function buildGlassesSdkContract(): GlassesSdkContract {
  return {
    schema: 'blurbubble-glasses-sdk-v1',
    protocol: 'BB-BLE-v1 (Open Draft, non-IETF)',
    supportedTargets: ['Android XR', 'Ray-Ban Meta Partner Bridge', 'Snap Spectacles', 'Brilliant Labs Frame'],
    requiredPermissions: ['BLUETOOTH_SCAN', 'CAMERA_OPTICAL_PRE_ENCODE_MASK'],
    optOutActions: {
      strict_blur: 'GAUSSIAN_FACE_BODY_BLUR_PRE_ENCODE',
      pixelate: 'MOSAIC_CELL_16PX_PRE_ENCODE',
      magic_removal: 'EDGE_AWARE_BACKGROUND_INPAINT',
      audio_mute: 'ZERO_PCM_MIC_GATE',
    },
    handshakeWindowMs: 150,
  };
}
