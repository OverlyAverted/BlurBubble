import { decodeRfc9402HexFrame, opcodeToPrivacyLevel, type DecodedRfc9402Frame } from './rfc9402WireProtocol';
import type { PrivacyLevel } from '../types';

export interface SpatialFaceBox {
  xCenterNorm: number; // 0..1 horizontal center
  widthNorm: number;   // 0..1 normalized width
}

export interface SpatialBeaconSignal {
  privacyOpcode: number;
  childProtectionTag?: boolean;
  bearingDeg?: number | null;
  distanceMeters?: number | null;
  rssiDbm: number;
}

export interface SpatialMatcherConfig {
  cameraHfovDeg: number;
  angleToleranceDeg: number;
  maxRangeMeters: number;
  minRssiDbm: number;
}

export type SpatialMatchReason = 'none' | 'bearing_direct' | 'bearing_ambiguous' | 'omni_fallback';

export interface SpatialFaceDecision {
  shouldRedact: boolean;
  privacyOpcode: number;
  privacyLevel: PrivacyLevel;
  childProtectionTag: boolean;
  reason: SpatialMatchReason;
  angularErrorDeg: number | null;
}

export const DEFAULT_SPATIAL_CONFIG: SpatialMatcherConfig = {
  cameraHfovDeg: 78,
  angleToleranceDeg: 12,
  maxRangeMeters: 8,
  minRssiDbm: -70,
};

function opcodeRank(opcode: number, childTag: boolean): number {
  if (opcode === 0x00 && !childTag) return 0;
  if (childTag && opcode === 0x00) return 2;
  return opcode + 1 + (childTag ? 1 : 0);
}

export function xNormToBearingDeg(xNorm: number, hfovDeg: number): number {
  const clamped = Math.max(0, Math.min(1, xNorm));
  return (clamped - 0.5) * hfovDeg;
}

/**
 * TypeScript parity implementation of production_assets/sdk/bb_ble_v1_spatial.h.
 * Uses fail-closed matching so missing or ambiguous angles never leak an opted-out wearer.
 */
export function matchFacesToBeacons(
  faces: SpatialFaceBox[],
  beacons: SpatialBeaconSignal[],
  config: Partial<SpatialMatcherConfig> = {}
): SpatialFaceDecision[] {
  const cfg: SpatialMatcherConfig = { ...DEFAULT_SPATIAL_CONFIG, ...config };
  const hfov = cfg.cameraHfovDeg > 1 ? cfg.cameraHfovDeg : 78;
  const tolerance = Math.max(0, cfg.angleToleranceDeg);
  const halfFov = hfov * 0.5;

  const decisions: SpatialFaceDecision[] = faces.map(() => ({
    shouldRedact: false,
    privacyOpcode: 0,
    privacyLevel: 'none',
    childProtectionTag: false,
    reason: 'none',
    angularErrorDeg: null,
  }));

  if (faces.length === 0 || beacons.length === 0) return decisions;

  for (const beacon of beacons) {
    const childTag = Boolean(beacon.childProtectionTag);
    const rank = opcodeRank(beacon.privacyOpcode, childTag);
    if (rank === 0) continue;
    if (beacon.rssiDbm < cfg.minRssiDbm) continue;
    if (typeof beacon.distanceMeters === 'number' && beacon.distanceMeters > cfg.maxRangeMeters) {
      continue;
    }

    const effectiveOp = beacon.privacyOpcode === 0x00 ? 0x01 : beacon.privacyOpcode;

    if (typeof beacon.bearingDeg !== 'number' || !Number.isFinite(beacon.bearingDeg)) {
      for (let i = 0; i < faces.length; i++) {
        const curRank = opcodeRank(decisions[i].privacyOpcode, decisions[i].childProtectionTag);
        if (!decisions[i].shouldRedact || rank > curRank) {
          decisions[i].shouldRedact = true;
          decisions[i].privacyOpcode = effectiveOp;
          decisions[i].privacyLevel = opcodeToPrivacyLevel(effectiveOp);
          decisions[i].childProtectionTag = decisions[i].childProtectionTag || childTag;
          if (decisions[i].reason === 'none') {
            decisions[i].reason = 'omni_fallback';
          }
        }
      }
      continue;
    }

    if (Math.abs(beacon.bearingDeg) > halfFov + tolerance) continue;

    const matchingIndices: number[] = [];
    for (let i = 0; i < faces.length; i++) {
      const faceBearing = xNormToBearingDeg(faces[i].xCenterNorm, hfov);
      const faceHalfDeg = faces[i].widthNorm * 0.5 * hfov;
      if (Math.abs(faceBearing - beacon.bearingDeg) <= tolerance + faceHalfDeg) {
        matchingIndices.push(i);
      }
    }
    if (matchingIndices.length === 0) continue;

    const reason: SpatialMatchReason =
      matchingIndices.length === 1 ? 'bearing_direct' : 'bearing_ambiguous';

    for (const i of matchingIndices) {
      const faceBearing = xNormToBearingDeg(faces[i].xCenterNorm, hfov);
      const err = Number(Math.abs(faceBearing - beacon.bearingDeg).toFixed(2));
      const curRank = opcodeRank(decisions[i].privacyOpcode, decisions[i].childProtectionTag);
      if (!decisions[i].shouldRedact || rank > curRank) {
        decisions[i].shouldRedact = true;
        decisions[i].privacyOpcode = effectiveOp;
        decisions[i].privacyLevel = opcodeToPrivacyLevel(effectiveOp);
        decisions[i].childProtectionTag = decisions[i].childProtectionTag || childTag;
        decisions[i].reason = reason;
        decisions[i].angularErrorDeg = err;
      }
    }
  }

  return decisions;
}

export interface ActiveReceiverBeaconEntry {
  tokenKey: string;
  privacyOpcode: number;
  privacyLevel: PrivacyLevel;
  childProtectionTag: boolean;
  emergencyOverride: boolean;
  rssiDbm: number;
  bearingDeg: number | null;
  distanceMeters: number | null;
  lastSeenMs: number;
}

/**
 * Stateful browser/TS counterpart of bb_ble_v1_receiver.h.
 * Enforces CRC-16 validation, -70 dBm RSSI gate, 10s TTL expiry, dedup (max 32),
 * and strictest-opcode arbitration for the live RX -> redaction bridge.
 */
export class BbReceiverEngine {
  private readonly entries = new Map<string, ActiveReceiverBeaconEntry>();
  constructor(
    public minRssiDbm = -70,
    public ttlMs = 10_000,
    public maxEntries = 32
  ) {}

  purgeExpired(nowMs: number): void {
    for (const [key, entry] of this.entries.entries()) {
      if (nowMs - entry.lastSeenMs > this.ttlMs) {
        this.entries.delete(key);
      }
    }
  }

  ingestHex(
    hex: string,
    rssiDbm: number,
    nowMs = Date.now(),
    spatial?: { bearingDeg?: number | null; distanceMeters?: number | null }
  ): { accepted: boolean; reason?: string; decoded: DecodedRfc9402Frame } {
    this.purgeExpired(nowMs);
    const decoded = decodeRfc9402HexFrame(hex);
    if (rssiDbm < this.minRssiDbm) {
      return { accepted: false, reason: `Ignored below ${this.minRssiDbm} dBm gate`, decoded };
    }
    if (!decoded.valid) {
      return { accepted: false, reason: decoded.reason || 'Invalid BB-BLE-v1 frame', decoded };
    }

    const tokenKey = decoded.ephemeralTokenHex || hex.replace(/\s+/g, '').toUpperCase();
    const opcode =
      decoded.frameFormat === 'RFC9402_EXTENDED_28B_0xFD70'
        ? 0x01
        : (decoded.privacyOpcode ?? 0x01);

    if (!this.entries.has(tokenKey) && this.entries.size >= this.maxEntries) {
      let oldestKey: string | null = null;
      let oldestMs = Number.POSITIVE_INFINITY;
      for (const [k, v] of this.entries.entries()) {
        if (v.lastSeenMs < oldestMs) {
          oldestMs = v.lastSeenMs;
          oldestKey = k;
        }
      }
      if (oldestKey) this.entries.delete(oldestKey);
    }

    this.entries.set(tokenKey, {
      tokenKey,
      privacyOpcode: opcode,
      privacyLevel: opcodeToPrivacyLevel(opcode),
      childProtectionTag: Boolean(decoded.childProtectionTag),
      emergencyOverride: Boolean(decoded.emergencyOverride),
      rssiDbm,
      bearingDeg: typeof spatial?.bearingDeg === 'number' ? spatial.bearingDeg : null,
      distanceMeters: typeof spatial?.distanceMeters === 'number' ? spatial.distanceMeters : null,
      lastSeenMs: nowMs,
    });
    return { accepted: true, decoded };
  }

  getActiveEntries(nowMs = Date.now()): ActiveReceiverBeaconEntry[] {
    this.purgeExpired(nowMs);
    return Array.from(this.entries.values());
  }

  getDirective(nowMs = Date.now()): {
    activeCount: number;
    shouldRedact: boolean;
    privacyOpcode: number;
    privacyLevel: PrivacyLevel;
    childAdvisory: boolean;
  } {
    const active = this.getActiveEntries(nowMs);
    let count = 0;
    let bestRank = 0;
    let bestOpcode = 0;
    let childAdvisory = false;

    for (const entry of active) {
      const rank = opcodeRank(entry.privacyOpcode, entry.childProtectionTag);
      if (rank === 0) continue;
      count += 1;
      if (entry.childProtectionTag) childAdvisory = true;
      if (rank > bestRank) {
        bestRank = rank;
        bestOpcode = entry.privacyOpcode === 0 ? 1 : entry.privacyOpcode;
      }
    }

    return {
      activeCount: count,
      shouldRedact: count > 0,
      privacyOpcode: bestOpcode,
      privacyLevel: opcodeToPrivacyLevel(bestOpcode),
      childAdvisory,
    };
  }

  clear(): void {
    this.entries.clear();
  }
}
