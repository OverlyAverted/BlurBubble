import {
  buildRfc9402CompactFrame,
  buildRfc9402ExtendedAdFrame,
  bytesToHexSpaced,
  computeCrc16Modbus,
  decodeRfc9402HexFrame,
  type DecodedRfc9402Frame,
  type PrivacyOpcode,
} from './rfc9402WireProtocol';
import type { PrivacyLevel } from '../types';

export interface BbConformanceVector {
  id: string;
  description: string;
  frameFormat: 'BB_BLE_V1_COMPACT_12B_0xFE69' | 'BB_BLE_V1_EXTENDED_28B_0xFD70' | 'INVALID';
  hex: string;
  expectValid: boolean;
  expectedPrivacyLevel?: PrivacyLevel;
  expectedPrivacyOpcode?: PrivacyOpcode;
  expectedEmergencyOverride?: boolean;
  expectedChildProtectionTag?: boolean;
  expectedChecksumHex?: string;
  expectedChecksumValid?: boolean;
  expectedFailureReason?: string;
}

export interface BbConformanceSuiteDocument {
  schemaVersion: '1.0.0';
  protocolId: 'BB-BLE-v1';
  legacyInternalAlias: 'RFC-9402 (internal draft label — not an IETF RFC)';
  license: 'Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge';
  checksumAlgorithm: 'CRC-16/MODBUS (poly=0xA001, init=0xFFFF, little-endian)';
  vectors: BbConformanceVector[];
}

export interface BbConformanceCheckResult {
  vector: BbConformanceVector;
  passed: boolean;
  decoded: DecodedRfc9402Frame;
  mismatchDetails?: string;
}

export interface BbConformanceRunSummary {
  total: number;
  passed: number;
  failed: number;
  allPassed: boolean;
  results: BbConformanceCheckResult[];
}

function buildCompactVector(
  id: string,
  description: string,
  privacyLevel: PrivacyLevel,
  privacyOpcode: PrivacyOpcode,
  emergencyOverride: boolean,
  childProtectionTag: boolean,
  tokenBytes: number[]
): BbConformanceVector {
  const bytes = buildRfc9402CompactFrame({
    privacyLevel,
    emergencyOverride,
    childProtectionTag,
    tokenBytes: new Uint8Array(tokenBytes),
  });
  const crc = computeCrc16Modbus(bytes.slice(0, 10));
  return {
    id,
    description,
    frameFormat: 'BB_BLE_V1_COMPACT_12B_0xFE69',
    hex: bytesToHexSpaced(bytes),
    expectValid: true,
    expectedPrivacyLevel: privacyLevel,
    expectedPrivacyOpcode: privacyOpcode,
    expectedEmergencyOverride: emergencyOverride,
    expectedChildProtectionTag: childProtectionTag,
    expectedChecksumHex: `0x${crc.toString(16).padStart(4, '0').toUpperCase()}`,
    expectedChecksumValid: true,
  };
}

/**
 * Generates deterministic byte-exact conformance vectors for BB-BLE-v1
 * (12-byte compact 0xFE69 and 28-byte extended AD 0xFD70 / 0x04BB frames).
 */
export function buildBbConformanceVectors(): BbConformanceVector[] {
  const vecStrictBlur = buildCompactVector(
    'BB-V1-01-COMPACT-STRICT-BLUR',
    'Valid 12B compact frame: strict_blur (opcode 0x01), no emergency/child flags',
    'strict_blur',
    0x01,
    false,
    false,
    [0xaa, 0xbb, 0xcc, 0xdd, 0x11, 0x22, 0x33, 0x44]
  );

  const vecNone = buildCompactVector(
    'BB-V1-02-COMPACT-OPT-IN',
    'Valid 12B compact frame: none / explicit opt-in (opcode 0x00)',
    'none',
    0x00,
    false,
    false,
    [0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08]
  );

  const vecPixelateEmergency = buildCompactVector(
    'BB-V1-03-COMPACT-PIXELATE-EMERG',
    'Valid 12B compact frame: pixelate (opcode 0x02) with emergency override bit set',
    'pixelate',
    0x02,
    true,
    false,
    [0xde, 0xad, 0xbe, 0xef, 0xca, 0xfe, 0xba, 0xbe]
  );

  const vecEmojiChild = buildCompactVector(
    'BB-V1-04-COMPACT-EMOJI-CHILD',
    'Valid 12B compact frame: emoji (opcode 0x03) with child protection flag set',
    'emoji',
    0x03,
    false,
    true,
    [0x12, 0x34, 0x56, 0x78, 0x9a, 0xbc, 0xde, 0xf0]
  );

  const vecBlackBarBoth = buildCompactVector(
    'BB-V1-05-COMPACT-BLACKBAR-FLAGS',
    'Valid 12B compact frame: black_bar (opcode 0x04) with emergency + child flags set',
    'black_bar',
    0x04,
    true,
    true,
    [0xfe, 0xdc, 0xba, 0x98, 0x76, 0x54, 0x32, 0x10]
  );

  const vecMagicRemoval = buildCompactVector(
    'BB-V1-06-COMPACT-MAGIC-REMOVAL',
    'Valid 12B compact frame: magic_removal (opcode 0x05)',
    'magic_removal',
    0x05,
    false,
    false,
    [0x55, 0x66, 0x77, 0x88, 0x99, 0xaa, 0xbb, 0xcc]
  );

  // Tampered single bit inside token byte 3 -> must fail CRC-16/MODBUS
  const baseForTamper = buildRfc9402CompactFrame({
    privacyLevel: 'strict_blur',
    emergencyOverride: false,
    childProtectionTag: false,
    tokenBytes: new Uint8Array([0xaa, 0xbb, 0xcc, 0xdd, 0x11, 0x22, 0x33, 0x44]),
  });
  const tampered = new Uint8Array(baseForTamper);
  tampered[3] ^= 0x80;
  const tamperedExpectedCrc = computeCrc16Modbus(tampered.slice(0, 10));

  const vecTampered: BbConformanceVector = {
    id: 'BB-V1-07-REJECT-CRC-TAMPER',
    description: 'Single-bit flip in ephemeral token byte 3 must fail CRC-16/MODBUS validation',
    frameFormat: 'BB_BLE_V1_COMPACT_12B_0xFE69',
    hex: bytesToHexSpaced(tampered),
    expectValid: false,
    expectedChecksumValid: false,
    expectedChecksumHex: `0x${tamperedExpectedCrc.toString(16).padStart(4, '0').toUpperCase()}`,
    expectedFailureReason: 'CRC-16/MODBUS mismatch',
  };

  // Unsupported version byte 0x02 with otherwise valid CRC -> must be rejected
  const badVersion = new Uint8Array(baseForTamper);
  badVersion[0] = 0x02;
  const badVersionCrc = computeCrc16Modbus(badVersion.slice(0, 10));
  badVersion[10] = badVersionCrc & 0xff;
  badVersion[11] = (badVersionCrc >> 8) & 0xff;

  const vecBadVersion: BbConformanceVector = {
    id: 'BB-V1-08-REJECT-BAD-VERSION',
    description: 'Unsupported version byte 0x02 (even with valid CRC) must be rejected',
    frameFormat: 'BB_BLE_V1_COMPACT_12B_0xFE69',
    hex: bytesToHexSpaced(badVersion),
    expectValid: false,
    expectedChecksumValid: true,
    expectedFailureReason: 'Unsupported version byte',
  };

  // Truncated frame -> must be rejected cleanly
  const vecTruncated: BbConformanceVector = {
    id: 'BB-V1-09-REJECT-TRUNCATED',
    description: 'Truncated 6-byte payload must be rejected without crashing',
    frameFormat: 'INVALID',
    hex: '01 04 AA BB CC DD',
    expectValid: false,
    expectedFailureReason: 'Unrecognized frame length',
  };

  // Valid 28-byte Extended Hardware AD Frame (0xFD70 / 0x04BB)
  const extendedBytes = buildRfc9402ExtendedAdFrame(
    new Uint8Array([
      0x10, 0x20, 0x30, 0x40, 0x50, 0x60, 0x70, 0x80,
      0x90, 0xa0, 0xb0, 0xc0, 0xd0, 0xe0, 0xf0, 0x01,
    ])
  );

  const vecExtended: BbConformanceVector = {
    id: 'BB-V1-10-EXTENDED-28B-AD',
    description: 'Valid 28B extended hardware AD frame (UUID 0xFD70 / Company ID 0x04BB)',
    frameFormat: 'BB_BLE_V1_EXTENDED_28B_0xFD70',
    hex: bytesToHexSpaced(extendedBytes),
    expectValid: true,
  };

  return [
    vecStrictBlur,
    vecNone,
    vecPixelateEmergency,
    vecEmojiChild,
    vecBlackBarBoth,
    vecMagicRemoval,
    vecTampered,
    vecBadVersion,
    vecTruncated,
    vecExtended,
  ];
}

export function buildBbConformanceSuiteDocument(): BbConformanceSuiteDocument {
  return {
    schemaVersion: '1.0.0',
    protocolId: 'BB-BLE-v1',
    legacyInternalAlias: 'RFC-9402 (internal draft label — not an IETF RFC)',
    license: 'Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge',
    checksumAlgorithm: 'CRC-16/MODBUS (poly=0xA001, init=0xFFFF, little-endian)',
    vectors: buildBbConformanceVectors(),
  };
}

export function runBbConformanceSuite(
  vectors: BbConformanceVector[] = buildBbConformanceVectors()
): BbConformanceRunSummary {
  const results: BbConformanceCheckResult[] = vectors.map((vector) => {
    const decoded = decodeRfc9402HexFrame(vector.hex);
    const mismatches: string[] = [];

    if (decoded.valid !== vector.expectValid) {
      mismatches.push(`valid=${String(decoded.valid)} (expected ${String(vector.expectValid)})`);
    }
    if (
      vector.expectedPrivacyOpcode !== undefined &&
      decoded.privacyOpcode !== vector.expectedPrivacyOpcode
    ) {
      mismatches.push(
        `opcode=${String(decoded.privacyOpcode)} (expected ${String(vector.expectedPrivacyOpcode)})`
      );
    }
    if (
      vector.expectedPrivacyLevel !== undefined &&
      decoded.privacyLevel !== vector.expectedPrivacyLevel
    ) {
      mismatches.push(
        `privacyLevel=${String(decoded.privacyLevel)} (expected ${vector.expectedPrivacyLevel})`
      );
    }
    if (
      vector.expectedEmergencyOverride !== undefined &&
      decoded.emergencyOverride !== vector.expectedEmergencyOverride
    ) {
      mismatches.push(
        `emergency=${String(decoded.emergencyOverride)} (expected ${String(vector.expectedEmergencyOverride)})`
      );
    }
    if (
      vector.expectedChildProtectionTag !== undefined &&
      decoded.childProtectionTag !== vector.expectedChildProtectionTag
    ) {
      mismatches.push(
        `childTag=${String(decoded.childProtectionTag)} (expected ${String(vector.expectedChildProtectionTag)})`
      );
    }
    if (
      vector.expectedChecksumValid !== undefined &&
      decoded.checksumValid !== vector.expectedChecksumValid
    ) {
      mismatches.push(
        `checksumValid=${String(decoded.checksumValid)} (expected ${String(vector.expectedChecksumValid)})`
      );
    }
    if (
      vector.expectedChecksumHex !== undefined &&
      decoded.expectedChecksumHex !== vector.expectedChecksumHex
    ) {
      mismatches.push(
        `expectedCrc=${String(decoded.expectedChecksumHex)} (expected ${vector.expectedChecksumHex})`
      );
    }

    return {
      vector,
      passed: mismatches.length === 0,
      decoded,
      mismatchDetails: mismatches.length > 0 ? mismatches.join('; ') : undefined,
    };
  });

  const passed = results.filter((r) => r.passed).length;
  return {
    total: results.length,
    passed,
    failed: results.length - passed,
    allPassed: passed === results.length,
    results,
  };
}
