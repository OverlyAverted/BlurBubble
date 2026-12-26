import { decodeRfc9402HexFrame, type DecodedRfc9402Frame } from './rfc9402WireProtocol';

export type SignalCategory =
  | 'bb_ble_v1'
  | 'tracker'
  | 'glasses_cue'
  | 'ai_wearable'
  | 'generic_ble'
  | 'wifi_ap';

export type SignalConfidence = 'verified' | 'possible_cue' | 'generic';

export type SignalTransport =
  | 'web_bluetooth'
  | 'usb_serial'
  | 'capacitor_ble'
  | 'capacitor_wifi';

export type ProximityZone = 'immediate' | 'near' | 'far' | 'unknown';

export interface RawNearbySignalInput {
  id: string;
  transport: SignalTransport;
  localName?: string | null;
  rssiDbm?: number | null;
  serviceUuids?: string[];
  manufacturerCompanyIds?: number[];
  manufacturerDataHexById?: Record<string, string>;
  serviceDataHexByUuid?: Record<string, string>;
  ssid?: string | null;
  bssid?: string | null;
  wifiSecurity?: string | null;
  ageSeconds?: number | null;
  timestamp?: string;
}

export interface ClassifiedNearbySignal {
  id: string;
  fingerprint: string;
  transport: SignalTransport;
  category: SignalCategory;
  confidence: SignalConfidence;
  label: string;
  detailLabel: string;
  matchedIdentifier: string;
  reason: string;
  caveat: string | null;
  rssiDbm: number | null;
  zone: ProximityZone;
  timestamp: string;
  ageSeconds: number | null;
  wifiSecurity: string | null;
  bbDecoded: DecodedRfc9402Frame | null;
}

const TRACKER_SERVICE_UUIDS: Record<string, { label: string; detail: string; note: string }> = {
  FCB2: {
    label: 'Unwanted Tracker (DULT)',
    detail: 'IETF DULT Cross-Platform Alert',
    note: 'Matches Bluetooth SIG service UUID 0xFCB2 used for cross-platform unwanted-tracking detection.',
  },
  FEED: {
    label: 'Possible Tile Tracker',
    detail: 'Tile Service 0xFEED',
    note: 'Matches Bluetooth SIG service UUID 0xFEED advertised by Tile item locators.',
  },
  FEEC: {
    label: 'Possible Tile Tracker',
    detail: 'Tile Companion 0xFEEC',
    note: 'Matches Bluetooth SIG service UUID 0xFEEC advertised by Tile hardware.',
  },
  FD5A: {
    label: 'Possible Samsung SmartTag',
    detail: 'Samsung SmartTag 0xFD5A',
    note: 'Matches Bluetooth SIG service UUID 0xFD5A assigned to Samsung SmartTag discovery.',
  },
};

const GLASSES_COMPANY_IDS: Record<number, string> = {
  0x01ab: 'Meta Platforms (0x01AB)',
  0x058e: 'Meta Platforms Technologies (0x058E)',
  0x0d53: 'Luxottica Group (0x0D53)',
  0x03c2: 'Snap Inc. (0x03C2)',
};

const AI_WEARABLE_NAME_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\b(plaud|note\s*pin)\b/i, label: 'Possible Plaud AI Recorder' },
  { pattern: /\b(limitless|pendant)\b/i, label: 'Possible Limitless / AI Pendant' },
  { pattern: /\b(omi|friend[-_\s]?dev|bee[-_\s]?pioneer|compass\s*ai)\b/i, label: 'Possible AI Ambient Wearable' },
  { pattern: /\b(humane|ai\s*pin|rabbit\s*r1)\b/i, label: 'Possible AI Pin / Handheld' },
  { pattern: /\b(brilliant\s*labs|monocle|even\s*g1)\b/i, label: 'Possible AI Smart Eyewear' },
];

const WIFI_CAMERA_OR_HOTSPOT_PATTERNS: Array<{ pattern: RegExp; label: string; note: string }> = [
  { pattern: /^DIRECT-[A-Z0-9]{2}/i, label: 'Wi-Fi Direct Peer Hotspot', note: 'Direct device-to-device hotspot often used by cameras, glasses, TVs, or file transfer.' },
  { pattern: /\b(ray[- ]?ban|meta[- ]?view|oakley[- ]?meta)\b/i, label: 'Possible Smart-Glasses Wi-Fi AP', note: 'SSID name resembles smart-glasses media transfer hotspot. Names can be spoofed.' },
  { pattern: /\b(gopro|gp\d{4}|dji|osmo|insta360|action[- ]?cam)\b/i, label: 'Possible Action Camera AP', note: 'SSID name matches common action-camera transfer networks.' },
  { pattern: /\b(ipc|ipcam|wyze|ring|arlo|eufy|reolink|hikvision|dahua|blink)\b/i, label: 'Possible Wi-Fi Camera AP', note: 'SSID name matches common security/Wi-Fi camera setup networks.' },
  { pattern: /\b(iphone|androidap|pixel|galaxy)\b/i, label: 'Mobile Phone Hotspot', note: 'Personal tethering hotspot broadcast by a nearby phone.' },
];

export function normalizeUuid16(uuid: string): string {
  const cleaned = uuid.toUpperCase().replace(/^0X/, '').replace(/[^0-9A-F]/g, '');
  if (cleaned.length === 4) return cleaned;
  // Standard Bluetooth SIG base UUID: 0000XXXX-0000-1000-8000-00805F9B34FB
  if (cleaned.length === 32 && cleaned.startsWith('0000') && cleaned.endsWith('00001000800000805F9B34FB')) {
    return cleaned.slice(4, 8);
  }
  return cleaned.slice(0, 8);
}

export function formatCompanyIdHex(companyId: number): string {
  return `0x${(companyId & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`;
}

export function estimateProximityZone(rssiDbm: number | null | undefined): ProximityZone {
  if (typeof rssiDbm !== 'number' || !Number.isFinite(rssiDbm)) return 'unknown';
  if (rssiDbm >= -58) return 'immediate';
  if (rssiDbm >= -75) return 'near';
  return 'far';
}

export function computeEphemeralFingerprint(input: {
  category: SignalCategory;
  matchedIdentifier: string;
  rawId: string;
}): string {
  // Lightweight FNV-1a 32-bit salted hash for local-only repeat-sighting grouping
  const source = `${input.category}|${input.matchedIdentifier}|${input.rawId}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fp-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

function firstByteHex(hex: string | undefined): number | null {
  if (!hex) return null;
  const cleaned = hex.replace(/[^0-9a-fA-F]/g, '');
  if (cleaned.length < 2) return null;
  const val = parseInt(cleaned.slice(0, 2), 16);
  return Number.isFinite(val) ? val : null;
}

export function classifyNearbySignal(input: RawNearbySignalInput): ClassifiedNearbySignal {
  const timestamp = input.timestamp || new Date().toISOString();
  const rssiDbm =
    typeof input.rssiDbm === 'number' && Number.isFinite(input.rssiDbm)
      ? Math.round(input.rssiDbm)
      : null;
  const zone = estimateProximityZone(rssiDbm);

  // 1. Android Wi-Fi network classification
  if (input.transport === 'capacitor_wifi') {
    const ssid = (input.ssid || '').trim() || '(Hidden Network)';
    const matched = WIFI_CAMERA_OR_HOTSPOT_PATTERNS.find((entry) => entry.pattern.test(ssid));
    const identifier = input.bssid ? `bssid:${input.bssid.slice(0, 17)}` : `ssid:${ssid}`;
    const category: SignalCategory = 'wifi_ap';
    const confidence: SignalConfidence = matched ? 'possible_cue' : 'generic';
    return {
      id: input.id,
      fingerprint: computeEphemeralFingerprint({ category, matchedIdentifier: identifier, rawId: input.id }),
      transport: input.transport,
      category,
      confidence,
      label: matched ? matched.label : 'Nearby Wi-Fi Network',
      detailLabel: ssid,
      matchedIdentifier: input.wifiSecurity ? `${ssid} (${input.wifiSecurity})` : ssid,
      reason: matched
        ? matched.note
        : 'Standard nearby Wi-Fi access point reported by Android WifiManager.',
      caveat:
        'Wi-Fi SSID names can be renamed freely. Android throttles foreground scans to 4 per 2 minutes.',
      rssiDbm,
      zone,
      timestamp,
      ageSeconds: typeof input.ageSeconds === 'number' ? input.ageSeconds : null,
      wifiSecurity: input.wifiSecurity ?? null,
      bbDecoded: null,
    };
  }

  const normalizedUuids = (input.serviceUuids || []).map(normalizeUuid16);
  const serviceDataNormalized: Record<string, string> = {};
  for (const [key, value] of Object.entries(input.serviceDataHexByUuid || {})) {
    serviceDataNormalized[normalizeUuid16(key)] = value;
  }
  const companyIds = new Set<number>(input.manufacturerCompanyIds || []);
  for (const key of Object.keys(input.manufacturerDataHexById || {})) {
    const parsed = key.startsWith('0x') || key.startsWith('0X') ? parseInt(key, 16) : parseInt(key, 10);
    if (Number.isFinite(parsed)) companyIds.add(parsed);
  }

  // 2. BlurBubble BB-BLE-v1 opt-out beacon (0xFE69 compact or 0xFD70 extended)
  const bbPayload = serviceDataNormalized.FE69 || serviceDataNormalized.FD70;
  if (bbPayload) {
    const decoded = decodeRfc9402HexFrame(bbPayload);
    if (decoded.valid) {
      const matchedId = decoded.ephemeralTokenHex ? `BB:${decoded.ephemeralTokenHex.slice(0, 8)}` : '0xFE69';
      return {
        id: input.id,
        fingerprint: computeEphemeralFingerprint({ category: 'bb_ble_v1', matchedIdentifier: matchedId, rawId: input.id }),
        transport: input.transport,
        category: 'bb_ble_v1',
        confidence: 'verified',
        label: decoded.childProtectionTag
          ? 'BB-BLE-v1 Child Opt-Out Tag'
          : 'BB-BLE-v1 Opt-Out Signal',
        detailLabel: input.localName?.trim() || `${decoded.privacyLevel ?? 'strict_blur'}`,
        matchedIdentifier: matchedId,
        reason: `Valid ${decoded.frameFormat} packet verified with CRC-16 (${decoded.checksumHex}).`,
        caveat: null,
        rssiDbm,
        zone,
        timestamp,
        ageSeconds: null,
        wifiSecurity: null,
        bbDecoded: decoded,
      };
    }
  }
  if (normalizedUuids.includes('FE69') || normalizedUuids.includes('FD70')) {
    const matchedId = normalizedUuids.includes('FE69') ? '0xFE69' : '0xFD70';
    return {
      id: input.id,
      fingerprint: computeEphemeralFingerprint({ category: 'bb_ble_v1', matchedIdentifier: matchedId, rawId: input.id }),
      transport: input.transport,
      category: 'bb_ble_v1',
      confidence: 'possible_cue',
      label: 'BB-BLE-v1 Service Advertised',
      detailLabel: input.localName?.trim() || `UUID ${matchedId}`,
      matchedIdentifier: matchedId,
      reason: `Advertises BlurBubble opt-out service UUID ${matchedId}; full 12-byte payload not yet read.`,
      caveat: 'Connect via GATT or use native RX/USB Serial to confirm CRC-16 frame integrity.',
      rssiDbm,
      zone,
      timestamp,
      ageSeconds: null,
      wifiSecurity: null,
      bbDecoded: null,
    };
  }

  // 3. Unwanted trackers (DULT, Tile, SmartTag, Google FMDN, Apple Find My 0x004C/0x12)
  for (const uuid of normalizedUuids) {
    const tracker = TRACKER_SERVICE_UUIDS[uuid];
    if (tracker) {
      const matchedId = `0x${uuid}`;
      return {
        id: input.id,
        fingerprint: computeEphemeralFingerprint({ category: 'tracker', matchedIdentifier: matchedId, rawId: input.id }),
        transport: input.transport,
        category: 'tracker',
        confidence: 'possible_cue',
        label: tracker.label,
        detailLabel: input.localName?.trim() || tracker.detail,
        matchedIdentifier: matchedId,
        reason: tracker.note,
        caveat: 'Nearby trackers often belong to passersby; watch Repeat Sightings before assuming it is following you.',
        rssiDbm,
        zone,
        timestamp,
        ageSeconds: null,
        wifiSecurity: null,
        bbDecoded: null,
      };
    }
  }

  const feaaByte = firstByteHex(serviceDataNormalized.FEAA);
  if (serviceDataNormalized.FEAA && (feaaByte === 0x40 || feaaByte === 0x41)) {
    const modeLabel = feaaByte === 0x41 ? 'unwanted-tracking mode (0x41)' : 'normal mode (0x40)';
    return {
      id: input.id,
      fingerprint: computeEphemeralFingerprint({ category: 'tracker', matchedIdentifier: '0xFEAA', rawId: input.id }),
      transport: input.transport,
      category: 'tracker',
      confidence: 'possible_cue',
      label: 'Possible Google FMDN Tracker',
      detailLabel: input.localName?.trim() || `FMDN ${modeLabel}`,
      matchedIdentifier: `0xFEAA/${feaaByte === 0x41 ? '0x41' : '0x40'}`,
      reason: `Matches Google Find My Device Network frame header under service UUID 0xFEAA (${modeLabel}).`,
      caveat: 'Android Find My Device trackers rotate ephemeral IDs to deter tracking; use Repeat Sightings across 10+ minutes.',
      rssiDbm,
      zone,
      timestamp,
      ageSeconds: null,
      wifiSecurity: null,
      bbDecoded: null,
    };
  }

  const appleHex =
    input.manufacturerDataHexById?.['0x004C'] ??
    input.manufacturerDataHexById?.['76'] ??
    input.manufacturerDataHexById?.['004C'];
  const appleType = firstByteHex(appleHex);
  if (companyIds.has(0x004c) && appleType === 0x12) {
    return {
      id: input.id,
      fingerprint: computeEphemeralFingerprint({ category: 'tracker', matchedIdentifier: '0x004C/0x12', rawId: input.id }),
      transport: input.transport,
      category: 'tracker',
      confidence: 'possible_cue',
      label: 'Possible Apple Find My Tracker',
      detailLabel: input.localName?.trim() || 'Offline-Finding Payload (0x12)',
      matchedIdentifier: '0x004C / 0x12',
      reason: 'Matches Apple Company ID 0x004C with offline-finding payload type 0x12 (AirTag or Find My accessory).',
      caveat: 'Could be an AirTag, AirPods case, or Find My item belonging to someone nearby. Use Repeat Sightings for context.',
      rssiDbm,
      zone,
      timestamp,
      ageSeconds: null,
      wifiSecurity: null,
      bbDecoded: null,
    };
  }

  // 4. Possible Smart Glasses cues (Meta / Luxottica / Snap ecosystem IDs — honest false-positive note!)
  const matchedGlassesCompany = Array.from(companyIds).find((id) => id in GLASSES_COMPANY_IDS);
  const hasMetaUuid = normalizedUuids.includes('FD5F');
  if (matchedGlassesCompany !== undefined || hasMetaUuid) {
    const matchedLabel =
      matchedGlassesCompany !== undefined
        ? GLASSES_COMPANY_IDS[matchedGlassesCompany]
        : 'Meta Ecosystem Service (0xFD5F)';
    const matchedId =
      matchedGlassesCompany !== undefined ? formatCompanyIdHex(matchedGlassesCompany) : '0xFD5F';
    const isSnap = matchedGlassesCompany === 0x03c2;
    return {
      id: input.id,
      fingerprint: computeEphemeralFingerprint({ category: 'glasses_cue', matchedIdentifier: matchedId, rawId: input.id }),
      transport: input.transport,
      category: 'glasses_cue',
      confidence: 'possible_cue',
      label: isSnap ? 'Possible Snap Device / Spectacles' : 'Possible Meta/Luxottica Device',
      detailLabel: input.localName?.trim() || matchedLabel,
      matchedIdentifier: matchedId,
      reason: `Advertises ${matchedLabel}, used across ${isSnap ? 'Snap Spectacles' : 'Meta/Ray-Ban smart glasses'} and related wearables.`,
      caveat: 'Important: A Company ID alone cannot confirm active recording or distinguish glasses from VR headsets or other accessories.',
      rssiDbm,
      zone,
      timestamp,
      ageSeconds: null,
      wifiSecurity: null,
      bbDecoded: null,
    };
  }

  // 4b. Possible AI Wearable / Continuous Mic Pendant heuristic (name-only cue)
  const rawName = (input.localName || '').trim();
  const matchedAiWearable = rawName
    ? AI_WEARABLE_NAME_PATTERNS.find((entry) => entry.pattern.test(rawName))
    : undefined;
  if (matchedAiWearable) {
    return {
      id: input.id,
      fingerprint: computeEphemeralFingerprint({ category: 'ai_wearable', matchedIdentifier: rawName.slice(0, 24), rawId: input.id }),
      transport: input.transport,
      category: 'ai_wearable',
      confidence: 'possible_cue',
      label: matchedAiWearable.label,
      detailLabel: rawName,
      matchedIdentifier: 'Name cue',
      reason: `Broadcast name "${rawName}" matches known AI pendant, recorder pin, or smart-eyewear naming patterns.`,
      caveat: 'Device names can be spoofed or shared by unrelated products, and cannot confirm whether a microphone or camera is actively recording.',
      rssiDbm,
      zone,
      timestamp,
      ageSeconds: null,
      wifiSecurity: null,
      bbDecoded: null,
    };
  }

  // 5. Generic nearby BLE device (phones, headphones, watches, beacons)
  const firstCompany = Array.from(companyIds)[0];
  const matchedId =
    firstCompany !== undefined
      ? formatCompanyIdHex(firstCompany)
      : normalizedUuids[0]
        ? `0x${normalizedUuids[0]}`
        : 'BLE';
  return {
    id: input.id,
    fingerprint: computeEphemeralFingerprint({ category: 'generic_ble', matchedIdentifier: matchedId, rawId: input.id }),
    transport: input.transport,
    category: 'generic_ble',
    confidence: 'generic',
    label: input.localName?.trim() || 'Generic Bluetooth LE Device',
    detailLabel: firstCompany !== undefined ? `Manufacturer ${formatCompanyIdHex(firstCompany)}` : 'Standard BLE Advertisement',
    matchedIdentifier: matchedId,
    reason: 'No opt-out, tracker, or smart-glasses signature matched. Modern phones randomize Bluetooth addresses frequently.',
    caveat: 'Generic BLE devices are shown for transparency only; MAC randomization prevents identifying specific phones.',
    rssiDbm,
    zone,
    timestamp,
    ageSeconds: null,
    wifiSecurity: null,
    bbDecoded: null,
  };
}
