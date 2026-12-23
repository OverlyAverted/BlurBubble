export type SdkLanguageId = 'c99' | 'swift' | 'kotlin' | 'rust';

export interface SdkDecoderArtifact {
  id: SdkLanguageId;
  label: string;
  filename: string;
  target: string;
  notes: string;
  code: string;
}

export interface ThreatModelEntry {
  id: string;
  category: 'anti_abuse' | 'spoofing' | 'privacy' | 'legal' | 'performance';
  threat: string;
  oemConcern: string;
  mitigation: string;
  status: 'in_spec' | 'requires_ca' | 'engineering_target';
}

export const OPEN_PROTOCOL_META = {
  protocolId: 'BB-BLE-v1',
  status: 'Open Draft Specification (v1.0.0-draft)',
  legacyNote:
    'Previously referenced internally as "RFC-9402". It is NOT an IETF RFC and should always be pitched externally as the open draft BB-BLE-v1 specification.',
  license: 'Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge',
  compactUuid: '0xFE69',
  extendedUuid: '0xFD70',
  companyId: '0x04BB',
  checksum: 'CRC-16/MODBUS (poly 0xA001, init 0xFFFF, little-endian)',
} as const;

export const OPEN_SPEC_MARKDOWN = `# BB-BLE-v1 — Open Privacy Opt-Out Signal Specification (Draft v1.0.0)

> **Standards Disclosure:** \`BB-BLE-v1\` is an independent open draft specification published by BlurBubble. It was previously referenced internally as "RFC-9402" for prototyping; it is **not** an IETF Request for Comments.

## License & Patent Pledge
Released under **Apache-2.0 WITH a Royalty-Free (RAND-Zero) Non-Assertion Pledge** for any conforming transmitter or receiver implementing the \`BB-BLE-v1\` wire format. Commercial monetization applies strictly to enterprise venue management dashboards, compliance SaaS, certification programs, and branded hardware—never to decoding or honoring the open BLE opt-out signal.

---

## 1. Compact Bystander Frame (12 Bytes — Service UUID \`0xFE69\`)

| Byte Offset | Field | Description |
| :--- | :--- | :--- |
| \`0\` | \`version\` | Must equal \`0x01\`. Decoders MUST reject unknown versions even if CRC matches. |
| \`1\` | \`flags\` | Bit 0: Emergency Override · Bit 1: Child Protection Tag · Bits 2..4: Privacy Opcode (\`0x00\`–\`0x05\`) · Bits 5..7: Reserved (\`0\`). |
| \`2..9\` | \`ephemeral_token\` | 64-bit rotating HMAC-SHA256 slice (300 s default; 90 s child-tag epoch). Never static. |
| \`10..11\` | \`crc16\` | Little-endian CRC-16/MODBUS (polynomial \`0xA001\`, init \`0xFFFF\`) over bytes \`0..9\`. |

### Privacy Opcodes (Bits 2..4 of \`flags\`)
- \`0x00\` — \`none\` (explicit opt-in)
- \`0x01\` — \`strict_blur\` (recommended aesthetic default: natural bokeh / soft Gaussian)
- \`0x02\` — \`pixelate\`
- \`0x03\` — \`emoji\` / avatar replacement
- \`0x04\` — \`black_bar\`
- \`0x05\` — \`magic_removal\` (background silhouette inpainting)

---

## 2. Extended Hardware AD Frame (28 Bytes — Service UUID \`0xFD70\` / Company ID \`0x04BB\`)

\`[02 01 06] [03 03 70 FD] [13 FF BB 04] [10] [16-byte rotating token]\`

Decoders verify \`len == 28\`, \`bytes[5..6] == 0x70 0xFD\`, and \`bytes[9..10] == 0xBB 0x04\`.

---

## 3. Anti-Abuse & Legal Boundary Rules (Mandatory for Conforming Receivers)

1. **RSSI Proximity Gate:** Pocket BLE beacons represent *individual* opt-out requests only. Receivers SHOULD enforce a configurable RSSI floor (default \`>= -70 dBm\`, ~2–8 m depending on enclosure) so a distant transmitter cannot suppress a whole stadium.
2. **Venue-Wide Authority Separation:** Room- or building-wide "No-Record Safe Zones" MUST NOT rely on an unauthenticated pocket BLE frame; they require a signed venue credential (OpenID4VP / CA-backed cert) or physical NFC doorway tap-in.
3. **Legal & Safety Exemptions:** \`BB-BLE-v1\` NEVER acts as a hard camera kill-switch. Dashcams, emergency safety recording, regulated security cameras, and law-enforcement body-worn devices may retain legally required evidence in encrypted/escrowed storage where mandated by law.
4. **Advisory Child-Tag Handling:** The \`child_protection\` bit is an advisory hint to favor stricter default redaction—never a substitute for age/identity verification in legal compliance workflows.
5. **No Persistent Tracking:** Receivers MUST discard \`ephemeral_token\` values after short-window deduplication (<= 300 s) and MUST NOT log tokens alongside GPS or identity data.

---

## 4. Engineering Target Budgets (To Be Verified in Hardware Labs)
- **BLE Scan Strategy:** Piggyback on existing passive BLE advertising windows (no dedicated continuous high-power scan loop).
- **Redaction Frame Latency Target:** \`< 2.0 ms/frame\` on modern mobile NPU/ISP when applying soft bokeh/blur to active tracks.
- **Wearable Battery Delta Target:** \`< 2%/hr\` incremental draw on smart-glasses form factors.
- *Note: Values above are design targets for pilot OEM partners, not certified lab measurements.*

---

## 5. Conformance Verification
Run the deterministic 10-vector suite in \`conformance-vectors.json\` inside CI. A decoder is \`BB-BLE-v1\` compatible when it passes 10/10 vectors (opcodes \`0x00\`–\`0x05\`, flag bitfields, CRC tamper rejection, bad version rejection, truncated input safety, and 28B AD frame parsing).
`;

export const PATENT_PLEDGE_MARKDOWN = `# BB-BLE-v1 Royalty-Free (RAND-Zero) Patent Non-Assertion Pledge

**Effective Date:** Draft v1.0.0  
**Scope:** The \`BB-BLE-v1\` open wire protocol (12-byte Compact \`0xFE69\` frame, 28-byte Extended AD \`0xFD70\`/\`0x04BB\` frame, CRC-16/MODBUS framing, and conforming decoder logic).

## Commitment
BlurBubble irrevocably pledges not to assert any Essential Patent Claims it owns or controls against any person, organization, or OEM strictly for implementing, manufacturing, distributing, or using a **Conforming Implementation** of the \`BB-BLE-v1\` open wire protocol under Apache-2.0.

## Key Terms
1. **Royalty-Free (RAND-Zero):** Zero license fees, zero per-device royalties, zero revenue share for decoding or broadcasting \`BB-BLE-v1\`.
2. **No Lock-In:** Implementations do not require BlurBubble accounts, cloud servers, telemetry reporting, or proprietary SDK binaries.
3. **Defensive Suspension Only:** This pledge may be suspended solely against a party that first initiates a patent infringement lawsuit alleging that a Conforming Implementation infringes its patents.
4. **Outside Scope (Commercial Products):** BlurBubble's commercial venue compliance dashboards, managed certificate infrastructure, brand trademarks ("BlurBubble Verified"), and turnkey hardware kits remain separately licensed.

*Disclaimer: This draft template should receive final counsel review before formal corporate execution.*
`;

export const C99_DECODER_CODE = `/**
 * bb_ble_v1_decoder.h — Zero-allocation C99 reference decoder for BB-BLE-v1.
 * License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.
 * Wire parity verified against conformance-vectors.json (10/10 vectors).
 */
#ifndef BB_BLE_V1_DECODER_H
#define BB_BLE_V1_DECODER_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <string.h>

typedef enum {
    BB_FORMAT_UNKNOWN = 0,
    BB_FORMAT_COMPACT_12B_FE69 = 1,
    BB_FORMAT_EXTENDED_28B_FD70 = 2
} bb_frame_format_t;

typedef struct {
    bool valid;
    bb_frame_format_t format;
    uint8_t version;
    bool emergency_override;
    bool child_protection_tag;
    uint8_t privacy_opcode;       /* 0x00..0x05 */
    uint8_t token[16];            /* 8 bytes used for compact, 16 for extended */
    uint8_t token_len;
    uint16_t crc_received;
    uint16_t crc_expected;
    bool crc_valid;
} bb_ble_v1_frame_t;

static inline uint16_t bb_crc16_modbus(const uint8_t *data, size_t len) {
    uint16_t crc = 0xFFFFu;
    for (size_t i = 0; i < len; ++i) {
        crc ^= (uint16_t)data[i];
        for (uint8_t bit = 0; bit < 8; ++bit) {
            if ((crc & 0x0001u) != 0u) {
                crc = (uint16_t)((crc >> 1) ^ 0xA001u);
            } else {
                crc = (uint16_t)(crc >> 1);
            }
        }
    }
    return crc;
}

static inline bb_ble_v1_frame_t bb_ble_v1_decode(const uint8_t *bytes, size_t len) {
    bb_ble_v1_frame_t out;
    memset(&out, 0, sizeof(out));

    if (bytes == NULL) {
        return out;
    }

    if (len == 12u) {
        out.format = BB_FORMAT_COMPACT_12B_FE69;
        out.version = bytes[0];
        uint8_t flags = bytes[1];
        out.emergency_override = (flags & 0x01u) != 0u;
        out.child_protection_tag = (flags & 0x02u) != 0u;
        out.privacy_opcode = (uint8_t)((flags >> 2) & 0x07u);
        memcpy(out.token, bytes + 2, 8u);
        out.token_len = 8u;
        out.crc_received = (uint16_t)((uint16_t)bytes[10] | ((uint16_t)bytes[11] << 8));
        out.crc_expected = bb_crc16_modbus(bytes, 10u);
        out.crc_valid = (out.crc_received == out.crc_expected);
        out.valid = (out.version == 0x01u) && out.crc_valid;
        return out;
    }

    if (len == 28u &&
        bytes[5] == 0x70u && bytes[6] == 0xFDu &&
        bytes[9] == 0xBBu && bytes[10] == 0x04u) {
        out.format = BB_FORMAT_EXTENDED_28B_FD70;
        memcpy(out.token, bytes + 12, 16u);
        out.token_len = 16u;
        out.valid = true;
        return out;
    }

    return out;
}

#endif /* BB_BLE_V1_DECODER_H */
`;

export const SWIFT_DECODER_CODE = `// BbBleV1Decoder.swift — Foundation-only zero-dependency decoder for BB-BLE-v1.
// License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.

import Foundation

public enum BbBleV1PrivacyLevel: UInt8, Sendable {
    case none = 0x00
    case strictBlur = 0x01
    case pixelate = 0x02
    case emoji = 0x03
    case blackBar = 0x04
    case magicRemoval = 0x05
}

public enum BbBleV1Format: String, Sendable {
    case compact12BFE69 = "BB_BLE_V1_COMPACT_12B_0xFE69"
    case extended28BFD70 = "BB_BLE_V1_EXTENDED_28B_0xFD70"
    case unknown = "UNKNOWN"
}

public struct BbBleV1Frame: Sendable {
    public let valid: Bool
    public let format: BbBleV1Format
    public let version: UInt8?
    public let emergencyOverride: Bool
    public let childProtectionTag: Bool
    public let privacyOpcode: UInt8?
    public let privacyLevel: BbBleV1PrivacyLevel?
    public let ephemeralToken: Data
    public let crcValid: Bool?
}

public enum BbBleV1Decoder {
    public static func crc16Modbus(_ bytes: ArraySlice<UInt8>) -> UInt16 {
        var crc: UInt16 = 0xFFFF
        for byte in bytes {
            crc ^= UInt16(byte)
            for _ in 0..<8 {
                if (crc & 0x0001) != 0 {
                    crc = (crc >> 1) ^ 0xA001
                } else {
                    crc >>= 1
                }
            }
        }
        return crc
    }

    public static func decode(_ data: Data) -> BbBleV1Frame {
        let b = [UInt8](data)
        if b.count == 12 {
            let version = b[0]
            let flags = b[1]
            let opcode = (flags >> 2) & 0x07
            let receivedCrc = UInt16(b[10]) | (UInt16(b[11]) << 8)
            let expectedCrc = crc16Modbus(b[0..<10])
            let crcOk = receivedCrc == expectedCrc
            return BbBleV1Frame(
                valid: version == 0x01 && crcOk,
                format: .compact12BFE69,
                version: version,
                emergencyOverride: (flags & 0x01) != 0,
                childProtectionTag: (flags & 0x02) != 0,
                privacyOpcode: opcode,
                privacyLevel: BbBleV1PrivacyLevel(rawValue: opcode) ?? .strictBlur,
                ephemeralToken: Data(b[2..<10]),
                crcValid: crcOk
            )
        }
        if b.count == 28 && b[5] == 0x70 && b[6] == 0xFD && b[9] == 0xBB && b[10] == 0x04 {
            return BbBleV1Frame(
                valid: true,
                format: .extended28BFD70,
                version: nil,
                emergencyOverride: false,
                childProtectionTag: false,
                privacyOpcode: nil,
                privacyLevel: nil,
                ephemeralToken: Data(b[12..<28]),
                crcValid: nil
            )
        }
        return BbBleV1Frame(
            valid: false,
            format: .unknown,
            version: nil,
            emergencyOverride: false,
            childProtectionTag: false,
            privacyOpcode: nil,
            privacyLevel: nil,
            ephemeralToken: Data(),
            crcValid: nil
        )
    }
}
`;

export const KOTLIN_DECODER_CODE = `// BbBleV1Decoder.kt — Zero-dependency JVM/Android reference decoder for BB-BLE-v1.
// License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.

package io.blurbubble.protocol

enum class BbBleV1Format { UNKNOWN, COMPACT_12B_FE69, EXTENDED_28B_FD70 }

data class BbBleV1Frame(
    val valid: Boolean,
    val format: BbBleV1Format,
    val version: Int? = null,
    val emergencyOverride: Boolean = false,
    val childProtectionTag: Boolean = false,
    val privacyOpcode: Int? = null,
    val ephemeralToken: ByteArray = ByteArray(0),
    val crcValid: Boolean? = null
)

object BbBleV1Decoder {
    fun crc16Modbus(bytes: ByteArray, length: Int = bytes.size): Int {
        var crc = 0xFFFF
        for (i in 0 until length) {
            crc = crc xor (bytes[i].toInt() and 0xFF)
            repeat(8) {
                crc = if ((crc and 0x0001) != 0) (crc ushr 1) xor 0xA001 else crc ushr 1
            }
        }
        return crc and 0xFFFF
    }

    fun decode(bytes: ByteArray): BbBleV1Frame {
        if (bytes.size == 12) {
            val version = bytes[0].toInt() and 0xFF
            val flags = bytes[1].toInt() and 0xFF
            val receivedCrc = (bytes[10].toInt() and 0xFF) or ((bytes[11].toInt() and 0xFF) shl 8)
            val expectedCrc = crc16Modbus(bytes, 10)
            val crcOk = receivedCrc == expectedCrc
            return BbBleV1Frame(
                valid = version == 0x01 && crcOk,
                format = BbBleV1Format.COMPACT_12B_FE69,
                version = version,
                emergencyOverride = (flags and 0x01) != 0,
                childProtectionTag = (flags and 0x02) != 0,
                privacyOpcode = (flags ushr 2) and 0x07,
                ephemeralToken = bytes.copyOfRange(2, 10),
                crcValid = crcOk
            )
        }
        if (bytes.size == 28 &&
            (bytes[5].toInt() and 0xFF) == 0x70 &&
            (bytes[6].toInt() and 0xFF) == 0xFD &&
            (bytes[9].toInt() and 0xFF) == 0xBB &&
            (bytes[10].toInt() and 0xFF) == 0x04
        ) {
            return BbBleV1Frame(
                valid = true,
                format = BbBleV1Format.EXTENDED_28B_FD70,
                ephemeralToken = bytes.copyOfRange(12, 28)
            )
        }
        return BbBleV1Frame(valid = false, format = BbBleV1Format.UNKNOWN)
    }
}
`;

export const RUST_DECODER_CODE = `// bb_ble_v1.rs — no_std zero-allocation Rust reference decoder for BB-BLE-v1.
// License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.

#![no_std]

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FrameFormat {
    Compact12BFE69,
    Extended28BFD70,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct DecodedFrame {
    pub valid: bool,
    pub format: FrameFormat,
    pub version: Option<u8>,
    pub emergency_override: bool,
    pub child_protection_tag: bool,
    pub privacy_opcode: Option<u8>,
    pub token: [u8; 16],
    pub token_len: usize,
    pub crc_valid: Option<bool>,
}

pub fn crc16_modbus(bytes: &[u8]) -> u16 {
    let mut crc: u16 = 0xFFFF;
    for &b in bytes {
        crc ^= b as u16;
        for _ in 0..8 {
            if (crc & 0x0001) != 0 {
                crc = (crc >> 1) ^ 0xA001;
            } else {
                crc >>= 1;
            }
        }
    }
    crc
}

pub fn decode(bytes: &[u8]) -> Option<DecodedFrame> {
    if bytes.len() == 12 {
        let version = bytes[0];
        let flags = bytes[1];
        let rx_crc = (bytes[10] as u16) | ((bytes[11] as u16) << 8);
        let expected_crc = crc16_modbus(&bytes[..10]);
        let crc_ok = rx_crc == expected_crc;
        let mut token = [0u8; 16];
        token[..8].copy_from_slice(&bytes[2..10]);
        return Some(DecodedFrame {
            valid: version == 0x01 && crc_ok,
            format: FrameFormat::Compact12BFE69,
            version: Some(version),
            emergency_override: (flags & 0x01) != 0,
            child_protection_tag: (flags & 0x02) != 0,
            privacy_opcode: Some((flags >> 2) & 0x07),
            token,
            token_len: 8,
            crc_valid: Some(crc_ok),
        });
    }
    if bytes.len() == 28
        && bytes[5] == 0x70
        && bytes[6] == 0xFD
        && bytes[9] == 0xBB
        && bytes[10] == 0x04
    {
        let mut token = [0u8; 16];
        token.copy_from_slice(&bytes[12..28]);
        return Some(DecodedFrame {
            valid: true,
            format: FrameFormat::Extended28BFD70,
            version: None,
            emergency_override: false,
            child_protection_tag: false,
            privacy_opcode: None,
            token,
            token_len: 16,
            crc_valid: None,
        });
    }
    None
}
`;

export const SDK_DECODER_ARTIFACTS: SdkDecoderArtifact[] = [
  {
    id: 'c99',
    label: 'C99 Header',
    filename: 'bb_ble_v1_decoder.h',
    target: 'ESP32-C3 / nRF52840 / Camera ISP',
    notes: 'Zero heap allocation, header-only, matches firmware CRC-16/MODBUS byte-for-byte.',
    code: C99_DECODER_CODE,
  },
  {
    id: 'swift',
    label: 'Swift Package',
    filename: 'BbBleV1Decoder.swift',
    target: 'iOS / watchOS / visionOS',
    notes: 'Foundation-only Sendable decoder ready to pair with CoreBluetooth 0xFE69 scans.',
    code: SWIFT_DECODER_CODE,
  },
  {
    id: 'kotlin',
    label: 'Kotlin Module',
    filename: 'BbBleV1Decoder.kt',
    target: 'Android / Wear OS / CameraX',
    notes: 'Zero external dependencies; drop into any Kotlin or Jetpack Compose pipeline.',
    code: KOTLIN_DECODER_CODE,
  },
  {
    id: 'rust',
    label: 'Rust (no_std)',
    filename: 'bb_ble_v1.rs',
    target: 'Embedded Linux / Edge NPU / WASM',
    notes: 'Panic-free #![no_std] parser suitable for safety-critical camera pipelines.',
    code: RUST_DECODER_CODE,
  },
];

export const THREAT_MODEL_MATRIX: ThreatModelEntry[] = [
  {
    id: 'denial-of-filming',
    category: 'anti_abuse',
    threat: 'Stadium / Concert Denial-of-Filming Prank',
    oemConcern: 'A single $5 transmitter placed in a venue ruins video for hundreds of attendees.',
    mitigation:
      'Enforce RSSI proximity gating (default >= -70 dBm) so pocket beacons apply strictly to nearby subjects. Require signed venue credentials or physical NFC doorway taps for room-wide Safe Zones.',
    status: 'in_spec',
  },
  {
    id: 'child-flag-spoof',
    category: 'spoofing',
    threat: 'Spoofed Child-Protection Bit',
    oemConcern: 'Malicious devices toggle Bit 1 to force stricter redaction or trigger false compliance alarms.',
    mitigation:
      'Treat the child-protection bit as an advisory privacy-strength hint only (never as a verified age credential or legal enforcement trigger). Require issuer-backed Verifiable Credentials for regulated age checks.',
    status: 'in_spec',
  },
  {
    id: 'tracking-correlation',
    category: 'privacy',
    threat: 'Cross-Session Beacon Tracking',
    oemConcern: 'Static opt-out IDs ironically make wearers easier to track across venues.',
    mitigation:
      'Ephemeral HMAC-SHA256 tokens rotate every 300 s (90 s for child tag). Conforming receivers must purge tokens after <= 300 s deduplication and never correlate them with GPS/identity records.',
    status: 'in_spec',
  },
  {
    id: 'legal-exemptions',
    category: 'legal',
    threat: 'Weaponized Kill-Switch / Evidence Loss',
    oemConcern: 'Opt-out flags cannot block dashcams, emergency recording, or legally mandated security capture.',
    mitigation:
      'BB-BLE-v1 is strictly non-destructive: compliant devices may keep legally required safety/evidence streams encrypted in escrowed storage and honor creator review-and-approve exemptions.',
    status: 'in_spec',
  },
  {
    id: 'self-signed-trust',
    category: 'spoofing',
    threat: 'Self-Signed Venue & C2PA Trust Gap',
    oemConcern: 'Major platforms will not trust self-issued did:blur or self-signed ES256 certs for compliance proof.',
    mitigation:
      'Plug in CA-backed C2PA signing certificates and RFC 3161 TSA timestamping via server-side env vars (already wired into /api/trust/c2pa-cosign), plus OpenID4VP issuer registries.',
    status: 'requires_ca',
  },
  {
    id: 'power-latency-budget',
    category: 'performance',
    threat: 'Always-On Wearable Battery & Frame Drop',
    oemConcern: 'Continuous BLE scanning and heavy box-blurring degrade smart-glasses battery and UX.',
    mitigation:
      'Target passive BLE scan piggybacking, < 2.0 ms/frame NPU soft-bokeh redaction, and < 2%/hr battery delta. Publish measured hardware-lab benchmarks before declaring production certification.',
    status: 'engineering_target',
  },
];
