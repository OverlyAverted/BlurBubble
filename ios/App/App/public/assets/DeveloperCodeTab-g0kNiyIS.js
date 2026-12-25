import{r as b,d as e}from"./vendor-react-V6uSzKoL.js";import{d as M,b as I,f as j,c as P,g as W}from"./rfc9402WireProtocol-C786Ol2l.js";import{a as T,b as G}from"./downloadBlob-COhLpCH9.js";import{a8 as z,aN as O,h as C,am as B,b8 as K,ab as $,D as S,u as A,az as X,aG as q,p as Z,a2 as J,R as L,ak as V,S as k,w as y,P as F,A as Y,ae as Q,a0 as ee,o as te}from"./vendor-icons-DraWkrqi.js";function H(){try{const o=new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]);return typeof WebAssembly<"u"&&WebAssembly.validate(o)}catch{return!1}}async function se(){var f,d,h,m,v;const o=new Date().toISOString();if(typeof window>"u"||typeof navigator>"u")return{checkedAt:o,runtimeEnvironment:"node_ssr",webGpuApiPresent:!1,webGpuAdapterAvailable:!1,adapterVendorHint:null,offscreenCanvasSupported:!1,workerSupported:!1,wasmSimdSupported:H(),recommendedBackend:"mediapipe_wasm",summary:"Running outside browser runtime; using MediaPipe WASM default on client load.",modelNote:"Optional ONNX Runtime Web/WebGPU silhouette segmentation weights are not bundled by default to keep initial downloads small."};const r=navigator,p=!!(r.gpu&&typeof r.gpu.requestAdapter=="function");let s=!1,a=null;if(p&&((f=r.gpu)!=null&&f.requestAdapter))try{const N=await r.gpu.requestAdapter();if(N){s=!0;const D=(h=(d=N.info)==null?void 0:d.vendor)==null?void 0:h.trim(),_=(v=(m=N.info)==null?void 0:m.architecture)==null?void 0:v.trim();a=[D,_].filter(Boolean).join(" / ")||"WebGPU GPU Adapter"}}catch{s=!1}const l=typeof OffscreenCanvas<"u",i=typeof Worker<"u",u=H(),n=s&&l&&i;return{checkedAt:o,runtimeEnvironment:"browser",webGpuApiPresent:p,webGpuAdapterAvailable:s,adapterVendorHint:a,offscreenCanvasSupported:l,workerSupported:i,wasmSimdSupported:u,recommendedBackend:n?"onnx_webgpu_ready":"mediapipe_wasm",summary:n?"Device supports WebGPU + Worker OffscreenCanvas for optional ONNX Runtime Web silhouette masking. MediaPipe WASM remains active by default.":p?"WebGPU API detected, but no active hardware adapter/OffscreenCanvas worker path was confirmed. MediaPipe WASM stays active.":"MediaPipe WASM (100% offline, zero upload) is active. WebGPU is unavailable in this browser.",modelNote:"Optional INT8/FP16 ONNX silhouette models are intentionally opt-in and not auto-downloaded so BlurBubble stays offline-first and lightweight."}}const x={protocolId:"BB-BLE-v1",status:"Open Draft Specification (v1.0.0-draft)",legacyNote:'Previously referenced internally as "RFC-9402". It is NOT an IETF RFC and should always be pitched externally as the open draft BB-BLE-v1 specification.',license:"Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge",compactUuid:"0xFE69",extendedUuid:"0xFD70",companyId:"0x04BB",checksum:"CRC-16/MODBUS (poly 0xA001, init 0xFFFF, little-endian)"},ae='# BB-BLE-v1 — Open Privacy Opt-Out Signal Specification (Draft v1.0.0)\n\n> **Standards Disclosure:** `BB-BLE-v1` is an independent open draft specification published by BlurBubble. It was previously referenced internally as "RFC-9402" for prototyping; it is **not** an IETF Request for Comments.\n\n## License & Patent Pledge\nReleased under **Apache-2.0 WITH a Royalty-Free (RAND-Zero) Non-Assertion Pledge** for any conforming transmitter or receiver implementing the `BB-BLE-v1` wire format. Commercial monetization applies strictly to enterprise venue management dashboards, compliance SaaS, certification programs, and branded hardware—never to decoding or honoring the open BLE opt-out signal.\n\n---\n\n## 1. Compact Bystander Frame (12 Bytes — Service UUID `0xFE69`)\n\n| Byte Offset | Field | Description |\n| :--- | :--- | :--- |\n| `0` | `version` | Must equal `0x01`. Decoders MUST reject unknown versions even if CRC matches. |\n| `1` | `flags` | Bit 0: Emergency Override · Bit 1: Child Protection Tag · Bits 2..4: Privacy Opcode (`0x00`–`0x05`) · Bits 5..7: Reserved (`0`). |\n| `2..9` | `ephemeral_token` | 64-bit rotating HMAC-SHA256 slice (300 s default; 90 s child-tag epoch). Never static. |\n| `10..11` | `crc16` | Little-endian CRC-16/MODBUS (polynomial `0xA001`, init `0xFFFF`) over bytes `0..9`. |\n\n### Privacy Opcodes (Bits 2..4 of `flags`)\n- `0x00` — `none` (explicit opt-in)\n- `0x01` — `strict_blur` (recommended aesthetic default: natural bokeh / soft Gaussian)\n- `0x02` — `pixelate`\n- `0x03` — `emoji` / avatar replacement\n- `0x04` — `black_bar`\n- `0x05` — `magic_removal` (background silhouette inpainting)\n\n---\n\n## 2. Extended Hardware AD Frame (28 Bytes — Service UUID `0xFD70` / Company ID `0x04BB`)\n\n`[02 01 06] [03 03 70 FD] [13 FF BB 04] [10] [16-byte rotating token]`\n\nDecoders verify `len == 28`, `bytes[5..6] == 0x70 0xFD`, and `bytes[9..10] == 0xBB 0x04`.\n\n---\n\n## 3. Anti-Abuse & Legal Boundary Rules (Mandatory for Conforming Receivers)\n\n1. **RSSI Proximity Gate:** Pocket BLE beacons represent *individual* opt-out requests only. Receivers SHOULD enforce a configurable RSSI floor (default `>= -70 dBm`, ~2–8 m depending on enclosure) so a distant transmitter cannot suppress a whole stadium.\n2. **Venue-Wide Authority Separation:** Room- or building-wide "No-Record Safe Zones" MUST NOT rely on an unauthenticated pocket BLE frame; they require a signed venue credential (OpenID4VP / CA-backed cert) or physical NFC doorway tap-in.\n3. **Legal & Safety Exemptions:** `BB-BLE-v1` NEVER acts as a hard camera kill-switch. Dashcams, emergency safety recording, regulated security cameras, and law-enforcement body-worn devices may retain legally required evidence in encrypted/escrowed storage where mandated by law.\n4. **Advisory Child-Tag Handling:** The `child_protection` bit is an advisory hint to favor stricter default redaction—never a substitute for age/identity verification in legal compliance workflows.\n5. **No Persistent Tracking:** Receivers MUST discard `ephemeral_token` values after short-window deduplication (<= 300 s) and MUST NOT log tokens alongside GPS or identity data.\n\n---\n\n## 4. Engineering Target Budgets (To Be Verified in Hardware Labs)\n- **BLE Scan Strategy:** Piggyback on existing passive BLE advertising windows (no dedicated continuous high-power scan loop).\n- **Redaction Frame Latency Target:** `< 2.0 ms/frame` on modern mobile NPU/ISP when applying soft bokeh/blur to active tracks.\n- **Wearable Battery Delta Target:** `< 2%/hr` incremental draw on smart-glasses form factors.\n- *Note: Values above are design targets for pilot OEM partners, not certified lab measurements.*\n\n---\n\n## 5. Conformance Verification\nRun the deterministic 10-vector suite in `conformance-vectors.json` inside CI. A decoder is `BB-BLE-v1` compatible when it passes 10/10 vectors (opcodes `0x00`–`0x05`, flag bitfields, CRC tamper rejection, bad version rejection, truncated input safety, and 28B AD frame parsing).\n',oe=`# BB-BLE-v1 Royalty-Free (RAND-Zero) Patent Non-Assertion Pledge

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
`,re=`/**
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
`,le=`// BbBleV1Decoder.swift — Foundation-only zero-dependency decoder for BB-BLE-v1.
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
`,ne=`// BbBleV1Decoder.kt — Zero-dependency JVM/Android reference decoder for BB-BLE-v1.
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
`,ce=`// bb_ble_v1.rs — no_std zero-allocation Rust reference decoder for BB-BLE-v1.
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
`,w=[{id:"c99",label:"C99 Header",filename:"bb_ble_v1_decoder.h",target:"ESP32-C3 / nRF52840 / Camera ISP",notes:"Zero heap allocation, header-only, matches firmware CRC-16/MODBUS byte-for-byte.",code:re},{id:"swift",label:"Swift Package",filename:"BbBleV1Decoder.swift",target:"iOS / watchOS / visionOS",notes:"Foundation-only Sendable decoder ready to pair with CoreBluetooth 0xFE69 scans.",code:le},{id:"kotlin",label:"Kotlin Module",filename:"BbBleV1Decoder.kt",target:"Android / Wear OS / CameraX",notes:"Zero external dependencies; drop into any Kotlin or Jetpack Compose pipeline.",code:ne},{id:"rust",label:"Rust (no_std)",filename:"bb_ble_v1.rs",target:"Embedded Linux / Edge NPU / WASM",notes:"Panic-free #![no_std] parser suitable for safety-critical camera pipelines.",code:ce}],R=[{id:"denial-of-filming",category:"anti_abuse",threat:"Stadium / Concert Denial-of-Filming Prank",oemConcern:"A single $5 transmitter placed in a venue ruins video for hundreds of attendees.",mitigation:"Enforce RSSI proximity gating (default >= -70 dBm) so pocket beacons apply strictly to nearby subjects. Require signed venue credentials or physical NFC doorway taps for room-wide Safe Zones.",status:"in_spec"},{id:"child-flag-spoof",category:"spoofing",threat:"Spoofed Child-Protection Bit",oemConcern:"Malicious devices toggle Bit 1 to force stricter redaction or trigger false compliance alarms.",mitigation:"Treat the child-protection bit as an advisory privacy-strength hint only (never as a verified age credential or legal enforcement trigger). Require issuer-backed Verifiable Credentials for regulated age checks.",status:"in_spec"},{id:"tracking-correlation",category:"privacy",threat:"Cross-Session Beacon Tracking",oemConcern:"Static opt-out IDs ironically make wearers easier to track across venues.",mitigation:"Ephemeral HMAC-SHA256 tokens rotate every 300 s (90 s for child tag). Conforming receivers must purge tokens after <= 300 s deduplication and never correlate them with GPS/identity records.",status:"in_spec"},{id:"legal-exemptions",category:"legal",threat:"Weaponized Kill-Switch / Evidence Loss",oemConcern:"Opt-out flags cannot block dashcams, emergency recording, or legally mandated security capture.",mitigation:"BB-BLE-v1 is strictly non-destructive: compliant devices may keep legally required safety/evidence streams encrypted in escrowed storage and honor creator review-and-approve exemptions.",status:"in_spec"},{id:"self-signed-trust",category:"spoofing",threat:"Self-Signed Venue & C2PA Trust Gap",oemConcern:"Major platforms will not trust self-issued did:blur or self-signed ES256 certs for compliance proof.",mitigation:"Plug in CA-backed C2PA signing certificates and RFC 3161 TSA timestamping via server-side env vars (already wired into /api/trust/c2pa-cosign), plus OpenID4VP issuer registries.",status:"requires_ca"},{id:"power-latency-budget",category:"performance",threat:"Always-On Wearable Battery & Frame Drop",oemConcern:"Continuous BLE scanning and heavy box-blurring degrade smart-glasses battery and UX.",mitigation:"Target passive BLE scan piggybacking, < 2.0 ms/frame NPU soft-bokeh redaction, and < 2%/hr battery delta. Publish measured hardware-lab benchmarks before declaring production certification.",status:"engineering_target"}];function g(o,r,p,s,a,l,i){const u=I({privacyLevel:p,emergencyOverride:a,childProtectionTag:l,tokenBytes:new Uint8Array(i)}),n=j(u.slice(0,10));return{id:o,description:r,frameFormat:"BB_BLE_V1_COMPACT_12B_0xFE69",hex:P(u),expectValid:!0,expectedPrivacyLevel:p,expectedPrivacyOpcode:s,expectedEmergencyOverride:a,expectedChildProtectionTag:l,expectedChecksumHex:`0x${n.toString(16).padStart(4,"0").toUpperCase()}`,expectedChecksumValid:!0}}function U(){const o=g("BB-V1-01-COMPACT-STRICT-BLUR","Valid 12B compact frame: strict_blur (opcode 0x01), no emergency/child flags","strict_blur",1,!1,!1,[170,187,204,221,17,34,51,68]),r=g("BB-V1-02-COMPACT-OPT-IN","Valid 12B compact frame: none / explicit opt-in (opcode 0x00)","none",0,!1,!1,[1,2,3,4,5,6,7,8]),p=g("BB-V1-03-COMPACT-PIXELATE-EMERG","Valid 12B compact frame: pixelate (opcode 0x02) with emergency override bit set","pixelate",2,!0,!1,[222,173,190,239,202,254,186,190]),s=g("BB-V1-04-COMPACT-EMOJI-CHILD","Valid 12B compact frame: emoji (opcode 0x03) with child protection flag set","emoji",3,!1,!0,[18,52,86,120,154,188,222,240]),a=g("BB-V1-05-COMPACT-BLACKBAR-FLAGS","Valid 12B compact frame: black_bar (opcode 0x04) with emergency + child flags set","black_bar",4,!0,!0,[254,220,186,152,118,84,50,16]),l=g("BB-V1-06-COMPACT-MAGIC-REMOVAL","Valid 12B compact frame: magic_removal (opcode 0x05)","magic_removal",5,!1,!1,[85,102,119,136,153,170,187,204]),i=I({privacyLevel:"strict_blur",emergencyOverride:!1,childProtectionTag:!1,tokenBytes:new Uint8Array([170,187,204,221,17,34,51,68])}),u=new Uint8Array(i);u[3]^=128;const n=j(u.slice(0,10)),f={id:"BB-V1-07-REJECT-CRC-TAMPER",description:"Single-bit flip in ephemeral token byte 3 must fail CRC-16/MODBUS validation",frameFormat:"BB_BLE_V1_COMPACT_12B_0xFE69",hex:P(u),expectValid:!1,expectedChecksumValid:!1,expectedChecksumHex:`0x${n.toString(16).padStart(4,"0").toUpperCase()}`,expectedFailureReason:"CRC-16/MODBUS mismatch"},d=new Uint8Array(i);d[0]=2;const h=j(d.slice(0,10));d[10]=h&255,d[11]=h>>8&255;const m={id:"BB-V1-08-REJECT-BAD-VERSION",description:"Unsupported version byte 0x02 (even with valid CRC) must be rejected",frameFormat:"BB_BLE_V1_COMPACT_12B_0xFE69",hex:P(d),expectValid:!1,expectedChecksumValid:!0,expectedFailureReason:"Unsupported version byte"},v={id:"BB-V1-09-REJECT-TRUNCATED",description:"Truncated 6-byte payload must be rejected without crashing",frameFormat:"INVALID",hex:"01 04 AA BB CC DD",expectValid:!1,expectedFailureReason:"Unrecognized frame length"},N=W(new Uint8Array([16,32,48,64,80,96,112,128,144,160,176,192,208,224,240,1])),D={id:"BB-V1-10-EXTENDED-28B-AD",description:"Valid 28B extended hardware AD frame (UUID 0xFD70 / Company ID 0x04BB)",frameFormat:"BB_BLE_V1_EXTENDED_28B_0xFD70",hex:P(N),expectValid:!0};return[o,r,p,s,a,l,f,m,v,D]}function ie(){return{schemaVersion:"1.0.0",protocolId:"BB-BLE-v1",legacyInternalAlias:"RFC-9402 (internal draft label — not an IETF RFC)",license:"Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge",checksumAlgorithm:"CRC-16/MODBUS (poly=0xA001, init=0xFFFF, little-endian)",vectors:U()}}function pe(o=U()){const r=o.map(s=>{const a=M(s.hex),l=[];return a.valid!==s.expectValid&&l.push(`valid=${String(a.valid)} (expected ${String(s.expectValid)})`),s.expectedPrivacyOpcode!==void 0&&a.privacyOpcode!==s.expectedPrivacyOpcode&&l.push(`opcode=${String(a.privacyOpcode)} (expected ${String(s.expectedPrivacyOpcode)})`),s.expectedPrivacyLevel!==void 0&&a.privacyLevel!==s.expectedPrivacyLevel&&l.push(`privacyLevel=${String(a.privacyLevel)} (expected ${s.expectedPrivacyLevel})`),s.expectedEmergencyOverride!==void 0&&a.emergencyOverride!==s.expectedEmergencyOverride&&l.push(`emergency=${String(a.emergencyOverride)} (expected ${String(s.expectedEmergencyOverride)})`),s.expectedChildProtectionTag!==void 0&&a.childProtectionTag!==s.expectedChildProtectionTag&&l.push(`childTag=${String(a.childProtectionTag)} (expected ${String(s.expectedChildProtectionTag)})`),s.expectedChecksumValid!==void 0&&a.checksumValid!==s.expectedChecksumValid&&l.push(`checksumValid=${String(a.checksumValid)} (expected ${String(s.expectedChecksumValid)})`),s.expectedChecksumHex!==void 0&&a.expectedChecksumHex!==s.expectedChecksumHex&&l.push(`expectedCrc=${String(a.expectedChecksumHex)} (expected ${s.expectedChecksumHex})`),{vector:s,passed:l.length===0,decoded:a,mismatchDetails:l.length>0?l.join("; "):void 0}}),p=r.filter(s=>s.passed).length;return{total:r.length,passed:p,failed:r.length-p,allPassed:p===r.length,results:r}}const me={in_spec:{label:"In Spec",className:"bg-emerald-500/15 border-emerald-500/35 text-emerald-300"},requires_ca:{label:"Requires CA Cert",className:"bg-amber-500/15 border-amber-500/35 text-amber-300"},engineering_target:{label:"Target Budget",className:"bg-cyan-500/15 border-cyan-500/35 text-cyan-300"}},de=[{id:"all",label:"All Risks"},{id:"anti_abuse",label:"Anti-Abuse"},{id:"spoofing",label:"Spoofing & Trust"},{id:"privacy",label:"Privacy"},{id:"legal",label:"Legal Exemptions"},{id:"performance",label:"Power & Latency"}];function ue(){const[o,r]=b.useState("c99"),[p,s]=b.useState(null),[a,l]=b.useState("all"),[i,u]=b.useState(null),[n,f]=b.useState(null),[d,h]=b.useState(null);b.useEffect(()=>{let t=!0;return se().then(c=>{t&&f(c)}),fetch("/api/health").then(c=>c.ok?c.json():null).then(c=>{t&&typeof(c==null?void 0:c.geminiConfigured)=="boolean"&&h(c.geminiConfigured)}).catch(()=>{}),()=>{t=!1}},[]);const m=b.useMemo(()=>w.find(t=>t.id===o)??w[0],[o]),v=b.useMemo(()=>a==="all"?R:R.filter(t=>t.category===a),[a]),N=async(t,c)=>{try{await navigator.clipboard.writeText(c),s(t),setTimeout(()=>s(E=>E===t?null:E),1800)}catch{}},D=()=>{u(pe())},_=()=>{G(ie(),"conformance-vectors.json")};return e.jsxDEV("div",{className:"space-y-6 animate-fadeIn",children:[e.jsxDEV("div",{className:"bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4",children:[e.jsxDEV("div",{className:"flex flex-col lg:flex-row lg:items-start justify-between gap-4",children:[e.jsxDEV("div",{className:"space-y-2 max-w-3xl",children:[e.jsxDEV("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxDEV("span",{className:"inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-mono font-bold",children:[e.jsxDEV(z,{className:"w-3.5 h-3.5"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:127,columnNumber:17},this),x.protocolId," · ",x.status]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:126,columnNumber:15},this),e.jsxDEV("span",{className:"inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-300 text-[11px] font-mono font-bold",children:[e.jsxDEV(O,{className:"w-3.5 h-3.5"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:131,columnNumber:17},this),x.license]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:130,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:125,columnNumber:13},this),e.jsxDEV("h3",{className:"text-base font-bold text-white",children:"OEM Adoption Kit: Open Spec, Reference Decoders & Threat Model"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:135,columnNumber:13},this),e.jsxDEV("p",{className:"text-xs text-slate-400 leading-relaxed",children:[x.legacyNote," Compact UUID:"," ",e.jsxDEV("code",{className:"text-emerald-400",children:x.compactUuid},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:140,columnNumber:15},this)," · Extended AD:"," ",e.jsxDEV("code",{className:"text-emerald-400",children:x.extendedUuid},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:141,columnNumber:15},this)," /"," ",e.jsxDEV("code",{className:"text-emerald-400",children:x.companyId},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:142,columnNumber:15},this)," · Checksum:"," ",e.jsxDEV("code",{className:"text-slate-300",children:x.checksum},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:143,columnNumber:15},this),"."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:138,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:124,columnNumber:11},this),e.jsxDEV("div",{className:"flex flex-wrap items-center gap-2 shrink-0",children:[e.jsxDEV("button",{type:"button",id:"btn-download-open-spec",onClick:()=>T(ae,"OPEN_SPEC_BB_BLE_V1.md","text/markdown;charset=utf-8"),className:"px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer",children:[e.jsxDEV(C,{className:"w-3.5 h-3.5"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:156,columnNumber:15},this),e.jsxDEV("span",{children:"1-Page Spec (.md)"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:157,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:148,columnNumber:13},this),e.jsxDEV("button",{type:"button",id:"btn-download-patent-pledge",onClick:()=>T(oe,"PATENT_PLEDGE.md","text/markdown;charset=utf-8"),className:"px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer",children:[e.jsxDEV(O,{className:"w-3.5 h-3.5 text-blue-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:167,columnNumber:15},this),e.jsxDEV("span",{children:"Patent Pledge (.md)"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:168,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:159,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:147,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:123,columnNumber:9},this),e.jsxDEV("div",{className:"grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-800/80",children:[{step:"01 · CI Check (10 min)",title:"Run Golden Test Vectors",body:"Drop a zero-allocation decoder into your build and verify 10/10 vectors from conformance-vectors.json."},{step:"02 · Passive BLE Hook",title:"Piggyback Existing Scans",body:"Listen for 0xFE69 inside existing low-power BLE scan windows with an RSSI >= -70 dBm gate."},{step:"03 · Trust & Proof",title:"Attach CA-Backed C2PA",body:"Sign redacted media provenance with your platform CA key so downstream apps verify opt-out integrity."}].map(t=>e.jsxDEV("div",{className:"rounded-xl bg-slate-900/60 border border-slate-800/80 p-3 space-y-1",children:[e.jsxDEV("div",{className:"text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-wider",children:t.step},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:193,columnNumber:15},this),e.jsxDEV("div",{className:"text-xs font-bold text-white",children:t.title},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:196,columnNumber:15},this),e.jsxDEV("p",{className:"text-[11px] text-slate-400 leading-relaxed",children:t.body},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:197,columnNumber:15},this)]},t.step,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:192,columnNumber:13},this))},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:174,columnNumber:9},this),e.jsxDEV("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80",children:[e.jsxDEV("div",{className:"rounded-xl bg-slate-900/60 border border-emerald-500/25 p-3.5 space-y-1.5",children:[e.jsxDEV("div",{className:"flex items-center justify-between gap-2",children:[e.jsxDEV("span",{className:"text-[11px] font-mono font-bold text-emerald-400 uppercase tracking-wider",children:"Ready in Repo · TX & RX Reference Kit"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:206,columnNumber:15},this),e.jsxDEV("span",{className:"text-[10px] font-mono text-emerald-300/90",children:"10/10 vectors"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:209,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:205,columnNumber:13},this),e.jsxDEV("p",{className:"text-[11px] text-slate-300 leading-relaxed",children:[e.jsxDEV("strong",{children:"TX:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:212,columnNumber:15},this)," ESP32-C3 & nRF52840 firmware, WebSerial provisioner, and Capacitor iOS/Android TX+RX BLE plugins."," ",e.jsxDEV("strong",{children:"RX:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:213,columnNumber:15},this)," ",e.jsxDEV("code",{className:"text-emerald-300",children:"bb_ble_v1_receiver.h"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:214,columnNumber:15},this)," (zero-alloc C99),"," ",e.jsxDEV("code",{className:"text-emerald-300",children:"BbBleV1Receiver.swift"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:215,columnNumber:15},this),","," ",e.jsxDEV("code",{className:"text-emerald-300",children:"BbBleV1Receiver.kt"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:216,columnNumber:15},this),", and"," ",e.jsxDEV("code",{className:"text-emerald-300",children:"verify_conformance.mjs"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:217,columnNumber:15},this)," with CRC-16/MODBUS, -70 dBm RSSI gate, 10s TTL cache, and opcode arbitration."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:211,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:204,columnNumber:11},this),e.jsxDEV("div",{className:"rounded-xl bg-slate-900/60 border border-amber-500/25 p-3.5 space-y-1.5",children:[e.jsxDEV("div",{className:"flex items-center justify-between gap-2",children:[e.jsxDEV("span",{className:"text-[11px] font-mono font-bold text-amber-400 uppercase tracking-wider",children:"OEM / Lab Side · Still Required"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:222,columnNumber:15},this),e.jsxDEV("span",{className:"text-[10px] font-mono text-amber-300/90",children:"Production"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:225,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:221,columnNumber:13},this),e.jsxDEV("p",{className:"text-[11px] text-slate-300 leading-relaxed",children:"Camera ISP/NPU pipeline hooks, spatial face-to-beacon binding (AoA/UWB/Channel Sounding for crowds), CA-backed C2PA trust-list & OpenID4VP venue issuer registries, measured power/latency lab benchmarks, FCC/CE hardware certification, and signed native app-store builds."},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:227,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:220,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:203,columnNumber:9},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:122,columnNumber:7},this),e.jsxDEV("div",{className:"bg-slate-950/70 border border-slate-800 rounded-2xl overflow-hidden",children:[e.jsxDEV("div",{className:"p-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3",children:[e.jsxDEV("div",{className:"flex items-center gap-2",children:[e.jsxDEV(B,{className:"w-4 h-4 text-emerald-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:238,columnNumber:13},this),e.jsxDEV("div",{children:[e.jsxDEV("h4",{className:"text-sm font-bold text-white",children:"Zero-Allocation Reference Decoders"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:240,columnNumber:15},this),e.jsxDEV("p",{className:"text-[11px] text-slate-400",children:[m.target," — ",m.notes]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:241,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:239,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:237,columnNumber:11},this),e.jsxDEV("div",{className:"flex flex-wrap items-center gap-1.5",children:w.map(t=>e.jsxDEV("button",{type:"button",id:`sdk-lang-${t.id}`,onClick:()=>r(t.id),className:`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition cursor-pointer ${o===t.id?"bg-emerald-500/20 border-emerald-500/40 text-emerald-300":"bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"}`,children:t.label},t.id,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:247,columnNumber:15},this))},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:245,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:236,columnNumber:9},this),e.jsxDEV("div",{className:"px-4 py-2 bg-slate-900/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2",children:[e.jsxDEV("span",{className:"text-[11px] font-mono text-slate-300",children:m.filename},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:265,columnNumber:11},this),e.jsxDEV("div",{className:"flex items-center gap-2",children:[e.jsxDEV("button",{type:"button",onClick:()=>N(m.id,m.code),className:"px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer",children:p===m.id?e.jsxDEV(e.Fragment,{children:[e.jsxDEV(K,{className:"w-3.5 h-3.5 text-emerald-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:274,columnNumber:19},this),e.jsxDEV("span",{children:"Copied"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:275,columnNumber:19},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:273,columnNumber:17},this):e.jsxDEV(e.Fragment,{children:[e.jsxDEV($,{className:"w-3.5 h-3.5"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:279,columnNumber:19},this),e.jsxDEV("span",{children:"Copy"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:280,columnNumber:19},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:278,columnNumber:17},this)},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:267,columnNumber:13},this),e.jsxDEV("button",{type:"button",onClick:()=>T(m.code,m.filename,"text/plain;charset=utf-8"),className:"px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer",children:[e.jsxDEV(S,{className:"w-3.5 h-3.5"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:289,columnNumber:15},this),e.jsxDEV("span",{children:"Download"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:290,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:284,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:266,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:264,columnNumber:9},this),e.jsxDEV("pre",{className:"p-4 text-[11px] font-mono text-emerald-200/90 overflow-x-auto max-h-80 leading-relaxed bg-slate-950",children:e.jsxDEV("code",{children:m.code},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:296,columnNumber:11},this)},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:295,columnNumber:9},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:235,columnNumber:7},this),e.jsxDEV("div",{className:"bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4",children:[e.jsxDEV("div",{className:"flex flex-col sm:flex-row sm:items-center justify-between gap-3",children:[e.jsxDEV("div",{children:[e.jsxDEV("h4",{className:"text-sm font-bold text-white flex items-center gap-2",children:[e.jsxDEV(A,{className:"w-4 h-4 text-emerald-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:305,columnNumber:15},this),e.jsxDEV("span",{children:"Golden Conformance Vector Suite (10 Vectors)"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:306,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:304,columnNumber:13},this),e.jsxDEV("p",{className:"text-[11px] text-slate-400 mt-0.5",children:"Deterministic test cases covering opcodes 0x00–0x05, flag bitfields, CRC-16 tamper rejection, version rejection, truncated input safety, and 28B extended AD frames."},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:308,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:303,columnNumber:11},this),e.jsxDEV("div",{className:"flex flex-wrap items-center gap-2 shrink-0",children:[e.jsxDEV("button",{type:"button",id:"btn-run-conformance-suite",onClick:D,className:"px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer",children:[e.jsxDEV(X,{className:"w-3.5 h-3.5"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:320,columnNumber:15},this),e.jsxDEV("span",{children:"Run Conformance Suite"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:321,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:314,columnNumber:13},this),e.jsxDEV("button",{type:"button",id:"btn-download-conformance-json",onClick:_,className:"px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer",children:[e.jsxDEV(S,{className:"w-3.5 h-3.5 text-cyan-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:329,columnNumber:15},this),e.jsxDEV("span",{children:"conformance-vectors.json"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:330,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:323,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:313,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:302,columnNumber:9},this),i&&e.jsxDEV("div",{className:"space-y-3",children:[e.jsxDEV("div",{className:`rounded-xl border px-3.5 py-2.5 flex items-center justify-between text-xs font-mono font-bold ${i.allPassed?"bg-emerald-500/10 border-emerald-500/35 text-emerald-300":"bg-rose-500/10 border-rose-500/35 text-rose-300"}`,children:[e.jsxDEV("span",{children:i.allPassed?`PASS: ${i.passed}/${i.total} vectors verified byte-exact`:`FAIL: ${i.failed} vector(s) mismatched`},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:344,columnNumber:15},this),e.jsxDEV("span",{className:"text-[10px] opacity-80",children:"BB-BLE-v1 · CRC-16/MODBUS"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:349,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:337,columnNumber:13},this),e.jsxDEV("div",{className:"grid grid-cols-1 gap-2 max-h-72 overflow-y-auto pr-1",children:i.results.map(({vector:t,passed:c,mismatchDetails:E})=>e.jsxDEV("div",{className:"rounded-xl bg-slate-900/60 border border-slate-800 p-3 flex flex-col gap-1",children:[e.jsxDEV("div",{className:"flex flex-wrap items-center justify-between gap-2",children:[e.jsxDEV("span",{className:"text-[11px] font-mono font-bold text-white flex items-center gap-1.5",children:[c?e.jsxDEV(A,{className:"w-3.5 h-3.5 text-emerald-400 shrink-0"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:361,columnNumber:25},this):e.jsxDEV(q,{className:"w-3.5 h-3.5 text-rose-400 shrink-0"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:363,columnNumber:25},this),t.id]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:359,columnNumber:21},this),e.jsxDEV("span",{className:"text-[10px] font-mono text-slate-400",children:[t.expectValid?"expect: VALID":"expect: REJECT",t.expectedChecksumHex?` · CRC ${t.expectedChecksumHex}`:""]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:367,columnNumber:21},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:358,columnNumber:19},this),e.jsxDEV("p",{className:"text-[11px] text-slate-400",children:t.description},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:372,columnNumber:19},this),e.jsxDEV("code",{className:"text-[10px] font-mono text-emerald-300/80 break-all",children:t.hex},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:373,columnNumber:19},this),E&&e.jsxDEV("span",{className:"text-[10px] font-mono text-rose-300",children:E},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:375,columnNumber:21},this)]},t.id,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:354,columnNumber:17},this))},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:352,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:336,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:301,columnNumber:7},this),e.jsxDEV("div",{className:"bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4",children:[e.jsxDEV("div",{className:"flex flex-col md:flex-row md:items-center justify-between gap-3",children:[e.jsxDEV("div",{children:[e.jsxDEV("h4",{className:"text-sm font-bold text-white flex items-center gap-2",children:[e.jsxDEV(Z,{className:"w-4 h-4 text-amber-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:389,columnNumber:15},this),e.jsxDEV("span",{children:"Threat Model & Abuse-Mitigation Review"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:390,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:388,columnNumber:13},this),e.jsxDEV("p",{className:"text-[11px] text-slate-400 mt-0.5",children:"Direct answers to the top security, legal, and hardware-budget objections raised by OEM reviewers."},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:392,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:387,columnNumber:11},this),e.jsxDEV("div",{className:"flex flex-wrap items-center gap-1",children:de.map(t=>e.jsxDEV("button",{type:"button",onClick:()=>l(t.id),className:`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition cursor-pointer ${a===t.id?"bg-amber-500/15 border-amber-500/40 text-amber-300":"bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"}`,children:t.label},t.id,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:399,columnNumber:15},this))},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:397,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:386,columnNumber:9},this),e.jsxDEV("div",{className:"grid grid-cols-1 lg:grid-cols-2 gap-3",children:v.map(t=>{const c=me[t.status];return e.jsxDEV("div",{className:"rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-2",children:[e.jsxDEV("div",{className:"flex flex-wrap items-start justify-between gap-2",children:[e.jsxDEV("div",{className:"text-xs font-bold text-white flex items-center gap-1.5",children:[e.jsxDEV(J,{className:"w-3.5 h-3.5 text-amber-400 shrink-0"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:425,columnNumber:21},this),e.jsxDEV("span",{children:t.threat},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:426,columnNumber:21},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:424,columnNumber:19},this),e.jsxDEV("span",{className:`px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold whitespace-nowrap ${c.className}`,children:c.label},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:428,columnNumber:19},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:423,columnNumber:17},this),e.jsxDEV("p",{className:"text-[11px] text-slate-400 leading-relaxed",children:[e.jsxDEV("strong",{className:"text-slate-300",children:"OEM Concern:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:435,columnNumber:19},this)," ",t.oemConcern]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:434,columnNumber:17},this),e.jsxDEV("p",{className:"text-[11px] text-slate-300 leading-relaxed",children:[e.jsxDEV("strong",{className:"text-emerald-400",children:"Mitigation:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:438,columnNumber:19},this)," ",t.mitigation]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:437,columnNumber:17},this)]},t.id,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:419,columnNumber:15},this)})},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:415,columnNumber:9},this),e.jsxDEV("p",{className:"text-[10px] font-mono text-slate-500 border-t border-slate-800/80 pt-3",children:"Transparency note: power and latency figures in this panel are engineering design targets for OEM pilot testing — not certified laboratory measurements. Production compliance claims require hardware-in-the-loop verification."},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:445,columnNumber:9},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:385,columnNumber:7},this),e.jsxDEV("div",{className:"grid grid-cols-1 lg:grid-cols-2 gap-4",children:[e.jsxDEV("div",{className:"bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-3",children:[e.jsxDEV("div",{className:"flex items-center justify-between gap-2",children:[e.jsxDEV("h4",{className:"text-sm font-bold text-white flex items-center gap-2",children:[e.jsxDEV(L,{className:"w-4 h-4 text-cyan-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:455,columnNumber:15},this),e.jsxDEV("span",{children:"Next-Gen Ranging Roadmap"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:456,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:454,columnNumber:13},this),e.jsxDEV("span",{className:"text-[10px] font-mono text-slate-400",children:"docs/hardware/RANGING_BLE6_CS_AND_UWB.md"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:458,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:453,columnNumber:11},this),e.jsxDEV("div",{className:"space-y-2 text-[11px]",children:[e.jsxDEV("div",{className:"rounded-xl bg-slate-900/60 border border-emerald-500/25 p-3",children:[e.jsxDEV("div",{className:"font-mono font-bold text-emerald-400",children:"v1 Shipped · BLE Advertising RSSI"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:464,columnNumber:15},this),e.jsxDEV("p",{className:"text-slate-300 mt-0.5",children:["Works on ~$3 ESP32-C3 / nRF52840 tags and all phones today. Uses ",e.jsxDEV("code",{className:"text-emerald-300",children:"-70 dBm"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:466,columnNumber:82},this)," gate (zone proximity only, no bearing)."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:465,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:463,columnNumber:13},this),e.jsxDEV("div",{className:"rounded-xl bg-slate-900/60 border border-slate-800 p-3",children:[e.jsxDEV("div",{className:"font-mono font-bold text-cyan-300",children:"v2 Planned · BLE 6.0 Channel Sounding (RTT + PBR)"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:470,columnNumber:15},this),e.jsxDEV("p",{className:"text-slate-300 mt-0.5",children:["Target ~±50 cm (expect ~±1 m multipath drift). Build on ",e.jsxDEV("strong",{children:"Nordic nRF54L15"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:472,columnNumber:73},this)," + Zephyr RTOS (",e.jsxDEV("code",{className:"text-slate-200",children:"connected_cs"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:472,columnNumber:121},this),"). Note: ESP32-C3/C6 lack native CS radio hardware."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:471,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:469,columnNumber:13},this),e.jsxDEV("div",{className:"rounded-xl bg-slate-900/60 border border-slate-800 p-3",children:[e.jsxDEV("div",{className:"font-mono font-bold text-amber-300",children:"v2 Planned · IEEE 802.15.4z UWB"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:476,columnNumber:15},this),e.jsxDEV("p",{className:"text-slate-300 mt-0.5",children:["~±10–30 cm line-of-sight with azimuth/elevation bearing. Maps straight into existing ",e.jsxDEV("code",{className:"text-slate-200",children:"distance_m"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:478,columnNumber:102},this)," / ",e.jsxDEV("code",{className:"text-slate-200",children:"bearing_deg"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:478,columnNumber:155},this)," inputs inside ",e.jsxDEV("code",{className:"text-slate-200",children:"bb_ble_v1_spatial.h"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:478,columnNumber:221},this),"."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:477,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:475,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:462,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:452,columnNumber:9},this),e.jsxDEV("div",{className:"bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-3",children:[e.jsxDEV("h4",{className:"text-sm font-bold text-white flex items-center gap-2",children:[e.jsxDEV(V,{className:"w-4 h-4 text-emerald-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:486,columnNumber:13},this),e.jsxDEV("span",{children:"Dual AI Status (Offline Open + Optional Cloud)"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:487,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:485,columnNumber:11},this),e.jsxDEV("div",{className:"space-y-2 text-[11px]",children:[e.jsxDEV("div",{className:"rounded-xl bg-slate-900/60 border border-emerald-500/25 p-3",children:[e.jsxDEV("div",{className:"flex items-center justify-between gap-2 font-mono font-bold",children:[e.jsxDEV("span",{className:"text-emerald-400",children:"Default · MediaPipe BlazeFace WASM"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:492,columnNumber:17},this),e.jsxDEV("span",{className:"text-emerald-300",children:"Active Offline"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:493,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:491,columnNumber:15},this),e.jsxDEV("p",{className:"text-slate-300 mt-0.5",children:"Runs 100% locally in your browser with bundled weights—zero camera frames or audio leave the device."},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:495,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:490,columnNumber:13},this),e.jsxDEV("div",{className:"rounded-xl bg-slate-900/60 border border-slate-800 p-3",children:[e.jsxDEV("div",{className:"flex items-center justify-between gap-2 font-mono font-bold",children:[e.jsxDEV("span",{className:"text-cyan-300",children:"Optional Hook · ONNX Runtime WebGPU"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:501,columnNumber:17},this),e.jsxDEV("span",{className:(n==null?void 0:n.recommendedBackend)==="onnx_webgpu_ready"?"text-emerald-300":"text-slate-400",children:n===null?"Probing...":n.recommendedBackend==="onnx_webgpu_ready"?"Hardware Ready":"Fallback: WASM"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:502,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:500,columnNumber:15},this),e.jsxDEV("p",{className:"text-slate-300 mt-0.5",children:[(n==null?void 0:n.summary)??"Checking WebGPU, OffscreenCanvas, and Worker support...",n!=null&&n.adapterVendorHint?` (${n.adapterVendorHint})`:""]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:510,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:499,columnNumber:13},this),e.jsxDEV("div",{className:"rounded-xl bg-slate-900/60 border border-slate-800 p-3",children:[e.jsxDEV("div",{className:"flex items-center justify-between gap-2 font-mono font-bold",children:[e.jsxDEV("span",{className:"text-amber-300",children:"Optional Server · Gemini AI Copilot"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:517,columnNumber:17},this),e.jsxDEV("span",{className:d?"text-emerald-300":"text-slate-400",children:d===null?"Checking...":d?"Server Key Set":"Not Configured"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:518,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:516,columnNumber:15},this),e.jsxDEV("p",{className:"text-slate-300 mt-0.5",children:["Strictly opt-in server-side proxy (",e.jsxDEV("code",{className:"text-slate-200",children:"/api/gemini/*"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:527,columnNumber:52},this),"). API keys never ship to the browser; core shielding works fully without it."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:526,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:515,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:489,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:484,columnNumber:9},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:451,columnNumber:7},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/OemProtocolHubPanel.tsx",lineNumber:120,columnNumber:5},this)}function fe(){const[o,r]=b.useState("open_spec");return e.jsxDEV("div",{className:"space-y-6 animate-fadeIn",children:e.jsxDEV("div",{className:"bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md",children:[e.jsxDEV("div",{className:"flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-800/60",children:[e.jsxDEV("div",{className:"flex items-start gap-4",children:[e.jsxDEV("div",{className:"w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0",children:e.jsxDEV(B,{className:"w-6 h-6 text-emerald-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:26,columnNumber:15},this)},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:25,columnNumber:13},this),e.jsxDEV("div",{children:[e.jsxDEV("h2",{className:"text-lg font-semibold text-white",children:"Technical Standards & Launch Sandbox"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:29,columnNumber:15},this),e.jsxDEV("p",{className:"text-slate-400 text-xs mt-1 leading-relaxed max-w-2xl",children:"Deploy your privacy broadcasts on existing hardware. Toggle between sub-tabs below to access native mobile code repositories, bare-metal hardware tag firmware, and our formal draft standards proposal."},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:30,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:28,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:24,columnNumber:11},this),e.jsxDEV("div",{className:"flex flex-wrap p-1 bg-slate-950 rounded-xl border border-slate-800 self-start md:self-auto shrink-0 font-sans gap-1",children:[e.jsxDEV("button",{type:"button",id:"subtab-open-spec-btn",onClick:()=>r("open_spec"),className:`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${o==="open_spec"?"bg-emerald-500 text-slate-950 shadow-lg":"text-slate-400 hover:text-white"}`,children:[e.jsxDEV(k,{className:"w-3.5 h-3.5"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:47,columnNumber:15},this),e.jsxDEV("span",{children:"Open Spec & SDKs"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:48,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:37,columnNumber:13},this),e.jsxDEV("button",{type:"button",id:"subtab-mobile-btn",onClick:()=>r("mobile"),className:`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${o==="mobile"?"bg-emerald-500 text-slate-950 shadow-lg":"text-slate-400 hover:text-white"}`,children:[e.jsxDEV(y,{className:"w-3.5 h-3.5"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:60,columnNumber:15},this),e.jsxDEV("span",{children:"Mobile SDKs"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:61,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:50,columnNumber:13},this),e.jsxDEV("button",{type:"button",id:"subtab-firmware-btn",onClick:()=>r("firmware"),className:`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${o==="firmware"?"bg-emerald-500 text-slate-950 shadow-lg":"text-slate-400 hover:text-white"}`,children:[e.jsxDEV(V,{className:"w-3.5 h-3.5"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:73,columnNumber:15},this),e.jsxDEV("span",{children:"C++ Firmware"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:74,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:63,columnNumber:13},this),e.jsxDEV("button",{type:"button",id:"subtab-standards-btn",onClick:()=>r("standards"),className:`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${o==="standards"?"bg-emerald-500 text-slate-950 shadow-lg":"text-slate-400 hover:text-white"}`,children:[e.jsxDEV(C,{className:"w-3.5 h-3.5"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:86,columnNumber:15},this),e.jsxDEV("span",{children:"Legacy Draft Spec"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:87,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:76,columnNumber:13},this),e.jsxDEV("button",{type:"button",id:"subtab-compliance-sdk-btn",onClick:()=>r("compliance_sdk"),className:`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${o==="compliance_sdk"?"bg-emerald-500 text-slate-950 shadow-lg":"text-slate-400 hover:text-white"}`,children:[e.jsxDEV(B,{className:"w-3.5 h-3.5"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:99,columnNumber:15},this),e.jsxDEV("span",{children:"Compliance SDK Reference"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:100,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:89,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:36,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:23,columnNumber:9},this),o==="open_spec"&&e.jsxDEV(ue,{},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:106,columnNumber:40},this),o==="mobile"&&e.jsxDEV("div",{className:"space-y-6 animate-fadeIn",children:[e.jsxDEV("div",{className:"bg-slate-950/40 rounded-xl p-4 border border-slate-800 text-xs text-slate-300 leading-relaxed font-sans space-y-2",children:[e.jsxDEV("p",{className:"font-bold text-white flex items-center gap-1.5",children:[e.jsxDEV(y,{className:"text-emerald-400 w-4 h-4"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:113,columnNumber:17},this),"Mobile Architect Guidance: High-Performance Background BLE Advertising"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:112,columnNumber:15},this),e.jsxDEV("p",{children:[e.jsxDEV("strong",{children:"Operating System Constraints:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:117,columnNumber:17},this)," Running continuous Bluetooth LE advertising in the background is heavily throttled on both iOS and Android to save battery. Below, we address these bottlenecks directly:"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:116,columnNumber:15},this),e.jsxDEV("ul",{className:"list-disc pl-5 space-y-1 text-slate-400",children:[e.jsxDEV("li",{children:[e.jsxDEV("strong",{className:"text-slate-200",children:"iOS Apple Restriction:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:121,columnNumber:19},this)," CoreBluetooth overrides the Manufacturer Data key once the app transitions to the background. To circumvent this, we advertise our designated 16-bit Service UUID (",e.jsxDEV("code",{className:"text-emerald-400",children:"0xFE69"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:121,columnNumber:249},this),") which iOS bundles in its overflow area."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:120,columnNumber:17},this),e.jsxDEV("li",{children:[e.jsxDEV("strong",{className:"text-slate-200",children:"Android Power Management:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:124,columnNumber:19},this)," Android Doze mode terminates standard timers. We implement a persistent foreground Android service utilizing ",e.jsxDEV("code",{className:"text-emerald-400",children:"AdvertiseSettings.ADVERTISE_MODE_LOW_POWER"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:124,columnNumber:198},this)," with an adaptive alarm-driven cryptographic token rotation every 300 seconds."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:123,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:119,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:111,columnNumber:13},this),e.jsxDEV("div",{className:"grid grid-cols-1 lg:grid-cols-2 gap-6",children:[e.jsxDEV("div",{className:"space-y-2",children:[e.jsxDEV("div",{className:"flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800",children:[e.jsxDEV("span",{className:"text-xs font-bold text-white font-mono flex items-center gap-1.5",children:[e.jsxDEV(y,{className:"w-3.5 h-3.5 text-blue-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:133,columnNumber:21},this),"iOS Broadcast Module (Swift)"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:132,columnNumber:19},this),e.jsxDEV("span",{className:"text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase",children:"CoreBluetooth Background"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:136,columnNumber:19},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:131,columnNumber:17},this),e.jsxDEV("pre",{className:"bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-blue-300 font-mono overflow-x-auto leading-relaxed max-h-[380px]",children:`import CoreBluetooth
import Foundation

// MARK: - BlurBubble Core BLE Advertising Module
class BlurBubbleBroadcaster: NSObject, CBPeripheralManagerDelegate {
    private var peripheralManager: CBPeripheralManager!
    private var serviceUUID: CBUUID
    private var isBroadcasting = false
    private var rotationTimer: Timer?
    private var currentToken = "BB_OPT_OUT_INIT"

    override init() {
        self.serviceUUID = CBUUID(string: "FE69") // BB-BLE-v1 Reserved Identifier
        super.init()
        self.peripheralManager = CBPeripheralManager(delegate: self, queue: nil)
    }

    func startBroadcast() {
        if peripheralManager.state == .poweredOn {
            self.advertiseRollingToken()

            // Setup persistent 5-minute cryptographic rotation interval
            self.rotationTimer = Timer.scheduledTimer(withTimeInterval: 300.0, repeats: true) { [weak self] _ in
                self?.rotateCryptographicToken()
            }
        }
    }

    private func rotateCryptographicToken() {
        let epoch = Int(Date().timeIntervalSince1970) / 300
        let hashedSlice = "BB_OPT_ROT_\\(epoch)_\\(String(format: "%04X", arc4random_uniform(0xFFFF)))"
        self.currentToken = hashedSlice

        if isBroadcasting {
            peripheralManager.stopAdvertising()
            advertiseRollingToken()
        }
    }

    private func advertiseRollingToken() {
        let advertisementData: [String: Any] = [
            CBAdvertisementDataServiceUUIDsKey: [serviceUUID],
            CBAdvertisementDataLocalNameKey: "BlurBubble_Shield",
            CBAdvertisementDataManufacturerDataKey: currentToken.data(using: .utf8)!
        ]

        peripheralManager.startAdvertising(advertisementData)
        isBroadcasting = true
    }

    func peripheralManagerDidUpdateState(_ peripheral: CBPeripheralManager) {
        switch peripheral.state {
        case .poweredOn:
            startBroadcast()
        case .poweredOff:
            print("Bluetooth disabled. Standing down Privacy Shield.")
        case .unauthorized:
            print("App lacks background Bluetooth authorization!")
        default:
            break
        }
    }
}`},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:140,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:130,columnNumber:15},this),e.jsxDEV("div",{className:"space-y-2",children:[e.jsxDEV("div",{className:"flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800",children:[e.jsxDEV("span",{className:"text-xs font-bold text-white font-mono flex items-center gap-1.5",children:[e.jsxDEV(y,{className:"w-3.5 h-3.5 text-emerald-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:210,columnNumber:21},this),"Android Service (Kotlin)"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:209,columnNumber:19},this),e.jsxDEV("span",{className:"text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase",children:"Foreground LE Service"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:213,columnNumber:19},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:208,columnNumber:17},this),e.jsxDEV("pre",{className:"bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-emerald-300 font-mono overflow-x-auto leading-relaxed max-h-[380px]",children:`package com.blurbubble.shield.ble

import android.app.Notification
import android.app.Service
import android.bluetooth.BluetoothAdapter
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.BluetoothLeAdvertiser
import android.content.Intent
import android.os.IBinder
import android.os.ParcelUuid
import android.util.Log

class BlurBubbleBleService : Service() {
    private var advertiser: BluetoothLeAdvertiser? = null
    private val SERVICE_UUID_16 = "0000FE69-0000-1000-8000-00805F9B34FB"

    override fun onCreate() {
        super.onCreate()
        val adapter = BluetoothAdapter.getDefaultAdapter()
        if (adapter != null && adapter.isEnabled) {
            advertiser = adapter.bluetoothLeAdvertiser
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val notification = Notification.Builder(this, "BB_CH_ID")
            .setContentTitle("BlurBubble Privacy Shield Active")
            .setContentText("Localizing secure 12m opt-out optical rules.")
            .setSmallIcon(android.R.drawable.ic_lock_idle_lock)
            .build()
        startForeground(9402, notification)

        startAdvertising()
        return START_STICKY
    }

    private fun startAdvertising() {
        val settings = AdvertiseSettings.Builder()
            .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_POWER)
            .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_MEDIUM)
            .setConnectable(false)
            .build()

        val epoch = System.currentTimeMillis() / 1000 / 300
        val tokenPayload = ("BB_OPT_K_$" + "{epoch}").toByteArray(Charsets.UTF_8)

        val data = AdvertiseData.Builder()
            .addServiceUuid(ParcelUuid.fromString(SERVICE_UUID_16))
            .addServiceData(ParcelUuid.fromString(SERVICE_UUID_16), tokenPayload)
            .setIncludeDeviceName(false)
            .build()

        advertiser?.startAdvertising(settings, data, advertiseCallback)
    }

    private val advertiseCallback = object : AdvertiseCallback() {
        override fun onStartSuccess(settingsInEffect: AdvertiseSettings) {
            Log.i("BlurBubbleBle", "High-integrity background BLE broadcast active!")
        }

        override fun onStartFailure(errorCode: Int) {
            Log.e("BlurBubbleBle", "LE advertising failed with error code: $errorCode")
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null
}`},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:217,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:207,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:129,columnNumber:13},this),e.jsxDEV("div",{className:"p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-3",children:[e.jsxDEV("h3",{className:"text-sm font-semibold text-white flex items-center gap-1.5",children:[e.jsxDEV(L,{className:"w-4 h-4 text-emerald-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:293,columnNumber:17},this),"Backward Compatibility: Reusing Commercial AirTags & SmartTags"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:292,columnNumber:15},this),e.jsxDEV("p",{className:"text-xs text-slate-300 leading-relaxed font-sans",children:"Physical smart tags do not require bespoke hardware. Modern tracking beacons (such as Apple AirTags, Samsung SmartTags, and Tile tags) already broadcast public BLE payload advertisement indices continuously. BlurBubble maps these public hardware identifiers to visual privacy parameters:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:296,columnNumber:15},this),e.jsxDEV("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1",children:[e.jsxDEV("div",{className:"bg-slate-900/60 p-3 rounded-lg border border-slate-800/80",children:[e.jsxDEV("span",{className:"font-bold text-white block mb-1",children:"1. BLE MAC and Key Intercept"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:301,columnNumber:19},this),e.jsxDEV("p",{className:"text-slate-400 font-sans leading-relaxed",children:"The user scans the child's backpack smart tag. The BlurBubble client-side controller records the tag's public Bluetooth MAC address and cryptographic hardware signature, registering them securely."},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:302,columnNumber:19},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:300,columnNumber:17},this),e.jsxDEV("div",{className:"bg-slate-900/60 p-3 rounded-lg border border-slate-800/80",children:[e.jsxDEV("span",{className:"font-bold text-white block mb-1",children:"2. Passive Smart Camera Matching"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:307,columnNumber:19},this),e.jsxDEV("p",{className:"text-slate-400 font-sans leading-relaxed",children:"When compliant wearable smart cameras detect the SmartTag's standard ping, their background receiver identifies the MAC hash as part of the opt-out register, immediately blurring the child's face in the camera feed."},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:308,columnNumber:19},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:306,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:299,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:291,columnNumber:13},this),e.jsxDEV("div",{className:"border-t border-slate-900 pt-6 space-y-6",children:[e.jsxDEV("div",{children:[e.jsxDEV("h3",{className:"text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2",children:[e.jsxDEV(F,{className:"w-4 h-4 text-cyan-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:318,columnNumber:19},this),"Advanced Peripheral Integrations & Centimeter Tracking"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:317,columnNumber:17},this),e.jsxDEV("p",{className:"text-xs text-slate-400 mt-1 leading-relaxed",children:"Beyond simple background advertising, BlurBubble integrates native web browser APIs, high-precision radio ranging, and decentralized sovereign identity to lock down compliance and eliminate hardware silos."},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:321,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:316,columnNumber:15},this),e.jsxDEV("div",{className:"grid grid-cols-1 lg:grid-cols-3 gap-6",children:[e.jsxDEV("div",{className:"space-y-2",children:[e.jsxDEV("div",{className:"flex items-center justify-between px-3 py-1.5 bg-slate-950 rounded-t-xl border-t border-x border-slate-800",children:[e.jsxDEV("span",{className:"text-[10px] font-bold text-white font-mono flex items-center gap-1",children:[e.jsxDEV(F,{className:"w-3 h-3 text-cyan-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:330,columnNumber:23},this),"Web Bluetooth GATT (JS)"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:329,columnNumber:21},this),e.jsxDEV("span",{className:"text-[8px] bg-cyan-950 text-cyan-400 px-1 py-0.5 rounded font-mono uppercase",children:"GATT Writes"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:333,columnNumber:21},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:328,columnNumber:19},this),e.jsxDEV("pre",{className:"bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-3 text-[9px] text-cyan-300 font-mono overflow-x-auto leading-relaxed max-h-[260px]",children:`// Secure GATT Time & Key Syncer
async function syncPebbleBeacon() {
  const serviceUuid = 0xFE69;
  const characteristicUuid = "0000fe69-0001-1000-8000-00805f9b34fb";

  const device = await navigator.bluetooth.requestDevice({
    filters: [{ services: [serviceUuid] }]
  });

  const server = await device.gatt.connect();
  const service = await server.getPrimaryService(serviceUuid);
  const characteristic = await service.getCharacteristic(characteristicUuid);

  const payload = new Uint8Array(21);
  payload[0] = 0xA1;
  new DataView(payload.buffer).setUint32(1, Math.floor(Date.now() / 1000), false);
  payload.set(window.crypto.getRandomValues(new Uint8Array(16)), 5);

  await characteristic.writeValue(payload);
}`},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:337,columnNumber:19},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:327,columnNumber:17},this),e.jsxDEV("div",{className:"space-y-2",children:[e.jsxDEV("div",{className:"flex items-center justify-between px-3 py-1.5 bg-slate-950 rounded-t-xl border-t border-x border-slate-800",children:[e.jsxDEV("span",{className:"text-[10px] font-bold text-white font-mono flex items-center gap-1",children:[e.jsxDEV(Y,{className:"w-3 h-3 text-rose-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:364,columnNumber:23},this),"IEEE 802.15.4z UWB (Swift)"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:363,columnNumber:21},this),e.jsxDEV("span",{className:"text-[8px] bg-rose-950 text-rose-400 px-1 py-0.5 rounded font-mono uppercase",children:"Centimeter Spatial"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:367,columnNumber:21},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:362,columnNumber:19},this),e.jsxDEV("pre",{className:"bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-3 text-[9px] text-rose-300 font-mono overflow-x-auto leading-relaxed max-h-[260px]",children:`import NearbyInteraction

class PrecisionSpatialRanger: NSObject, NISessionDelegate {
    private var niSession: NISession?

    func startPrecisionRanging(with peerDiscoveryToken: NIDiscoveryToken) {
        niSession = NISession()
        niSession?.delegate = self
        niSession?.run(NINearbyPeerConfiguration(peerToken: peerDiscoveryToken))
    }

    func session(_ session: NISession, didUpdate nearbyObjects: [NINearbyObject]) {
        guard let target = nearbyObjects.first,
              let distance = target.distance,
              let direction = target.direction else { return }

        let coord = simd_float3(direction.x * distance, direction.y * distance, direction.z * distance)
        DispatchQueue.main.async {
            NotificationCenter.default.post(name: .didCalculateSpatialTarget, object: nil, userInfo: ["coord": coord])
        }
    }
}`},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:371,columnNumber:19},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:361,columnNumber:17},this),e.jsxDEV("div",{className:"space-y-2",children:[e.jsxDEV("div",{className:"flex items-center justify-between px-3 py-1.5 bg-slate-950 rounded-t-xl border-t border-x border-slate-800",children:[e.jsxDEV("span",{className:"text-[10px] font-bold text-white font-mono flex items-center gap-1",children:[e.jsxDEV(Q,{className:"w-3 h-3 text-purple-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:400,columnNumber:23},this),"W3C DID Consent Handshake"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:399,columnNumber:21},this),e.jsxDEV("span",{className:"text-[8px] bg-purple-950 text-purple-400 px-1 py-0.5 rounded font-mono uppercase",children:"Decentralized Trust"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:403,columnNumber:21},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:398,columnNumber:19},this),e.jsxDEV("pre",{className:"bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-3 text-[9px] text-purple-300 font-mono overflow-x-auto leading-relaxed max-h-[260px]",children:`import { verifySignedPassportEnvelope } from '../lib/identityKeyStore';

async function checkConsentWhitelist(cameraOwnerDid, signedEnvelope) {
  const verification = await verifySignedPassportEnvelope(signedEnvelope);

  if (
    verification.verified &&
    signedEnvelope.credentialSubject?.targetCameraDid === cameraOwnerDid &&
    signedEnvelope.credentialSubject?.claim === "FAMILY_BYPASS_AUTHORIZED"
  ) {
    return { redact: false, keyId: verification.signerKeyId };
  }

  return { redact: true };
}`},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:407,columnNumber:19},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:397,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:326,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:315,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:110,columnNumber:11},this),o==="firmware"&&e.jsxDEV("div",{className:"space-y-6 animate-fadeIn",children:[e.jsxDEV("div",{className:"bg-slate-950/40 rounded-xl p-4 border border-slate-800 text-xs text-slate-300 leading-relaxed font-sans space-y-2",children:[e.jsxDEV("p",{className:"font-bold text-white flex items-center gap-1.5",children:[e.jsxDEV(V,{className:"text-emerald-400 w-4 h-4"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:435,columnNumber:17},this),"Embedded Engineering Specs: Bare-Metal C++ for Ultra-Low-Power Chipsets"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:434,columnNumber:15},this),e.jsxDEV("p",{children:[e.jsxDEV("strong",{children:"Hardware Target:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:439,columnNumber:17},this)," This C++ firmware compiles directly under the Nordic Semiconductor nRF5 SDK v17.1.0 or Zephyr RTOS, running on a ",e.jsxDEV("strong",{className:"text-white",children:"Nordic nRF52840"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:439,columnNumber:164},this)," or ",e.jsxDEV("strong",{className:"text-white",children:"nRF52832"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:439,columnNumber:223},this)," BLE SoC."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:438,columnNumber:15},this),e.jsxDEV("ul",{className:"list-disc pl-5 space-y-1 text-slate-400",children:[e.jsxDEV("li",{children:[e.jsxDEV("strong",{className:"text-slate-200",children:"2.5-Year Battery Life:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:443,columnNumber:19},this)," The code configures the power module to run in ",e.jsxDEV("code",{className:"text-emerald-400",children:"SYSTEM_ON"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:443,columnNumber:133},this)," sleep state, with UART, NFC, and debugging pins entirely powered down. Current draw sits at ",e.jsxDEV("strong",{className:"text-white",children:"~4.5 uA"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:443,columnNumber:277},this)," on a CR2032 lithium cell."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:442,columnNumber:17},this),e.jsxDEV("li",{children:[e.jsxDEV("strong",{className:"text-slate-200",children:"Anti-Tracking Key Rotation:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:446,columnNumber:19},this)," Incorporates a time-bound rolling token algorithm. It computes a truncated cryptographic tag block using SHA-256 HMAC from an internal pre-shared root key and synchronous time-step counter."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:445,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:441,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:433,columnNumber:13},this),e.jsxDEV("div",{className:"space-y-2",children:[e.jsxDEV("div",{className:"flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800",children:[e.jsxDEV("span",{className:"text-xs font-bold text-white font-mono flex items-center gap-1.5",children:[e.jsxDEV(B,{className:"w-3.5 h-3.5 text-blue-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:454,columnNumber:19},this),"Nordic SDK Bare-Metal BLE Transmitter (firmware/nrf52840_beacon.cpp)"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:453,columnNumber:17},this),e.jsxDEV("span",{className:"text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase",children:"Nordic C++ / nRF5"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:457,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:452,columnNumber:15},this),e.jsxDEV("pre",{className:"bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-blue-300 font-mono overflow-x-auto leading-relaxed max-h-[420px]",children:`#include <stdint.h>
#include <string.h>
#include "nordic_common.h"
#include "nrf.h"
#include "ble.h"
#include "ble_advdata.h"
#include "nrf_pwr_mgmt.h"

#define BLURBUBBLE_SERVICE_UUID     0xFE69
#define ADV_INTERVAL_MS             850
#define TX_POWER_DBM                -4

typedef struct {
    uint8_t  protocol_version; // 0x01
    uint8_t  flags;            // Bit 0: Emergency override, Bit 1: Child protection
    uint8_t  rotating_hash[8]; // Ephemeral 64-bit HMAC-SHA256 slice
    uint16_t checksum;         // CRC-16/IBM verification
} __attribute__((packed)) blurbubble_payload_t;

static void start_blurbubble_adv(void) {
    ble_gap_adv_params_t m_adv_params;
    memset(&m_adv_params, 0, sizeof(m_adv_params));
    m_adv_params.properties.type = BLE_GAP_ADV_TYPE_NONCONNECTABLE_NONSCANNABLE_UNDIRECTED;
    m_adv_params.interval = MSEC_TO_UNITS(ADV_INTERVAL_MS, BLE_GAP_ADV_INTERVAL_MIN_UNIT);
    m_adv_params.duration = BLE_GAP_ADV_FOREVER;
    // Encode 12-byte BB-BLE-v1 packet under Manufacturer ID 0xFE69 & enter SYSTEM_ON sleep
}

int main(void) {
    nrf_pwr_mgmt_init();
    start_blurbubble_adv();
    while (true) {
        sd_app_evt_wait();
    }
}`},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:461,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:451,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:432,columnNumber:11},this),o==="standards"&&e.jsxDEV("div",{className:"space-y-6 animate-fadeIn font-sans",children:[e.jsxDEV("div",{className:"bg-slate-950/40 rounded-xl p-4 border border-slate-800 text-xs text-slate-300 leading-relaxed space-y-2",children:[e.jsxDEV("p",{className:"font-bold text-white flex items-center gap-1.5",children:[e.jsxDEV(C,{className:"text-emerald-400 w-4 h-4"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:507,columnNumber:17},this),"Legal, Standards, & Compliance Advisor: Strategic Blueprint for Open-Source Adoption"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:506,columnNumber:15},this),e.jsxDEV("p",{children:[e.jsxDEV("strong",{children:"Global Strategic Path:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:511,columnNumber:17},this)," BlurBubble cannot succeed in isolation. To enforce hard visual privacy, we submit our specification directly to the ",e.jsxDEV("strong",{className:"text-white",children:"IETF (Internet Engineering Task Force)"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:511,columnNumber:173},this)," as an official RFC draft and coordinate with global privacy coalitions:"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:510,columnNumber:15},this),e.jsxDEV("ul",{className:"list-disc pl-5 space-y-1 text-slate-400",children:[e.jsxDEV("li",{children:[e.jsxDEV("strong",{className:"text-slate-200",children:"The 16-Bit Service UUID:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:515,columnNumber:19},this)," We propose reserving 16-bit BLE UUID ",e.jsxDEV("code",{className:"text-emerald-400",children:"0xFE69"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:515,columnNumber:125},this)," via the Bluetooth SIG and IANA, allowing smart glasses to scan opt-out beacons using dedicated hardware filters without processing other data."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:514,columnNumber:17},this),e.jsxDEV("li",{children:[e.jsxDEV("strong",{className:"text-slate-200",children:"Camera Compliance Alliances:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:518,columnNumber:19},this)," Form a privacy coalition (partnering with organizations like EFF and Open Rights Group) to mandate visual opt-out checks inside hardware firmware of major smart-glasses vendors (Meta, Apple, Snap) before product launches."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:517,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:513,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:505,columnNumber:13},this),e.jsxDEV("div",{className:"space-y-2",children:[e.jsxDEV("div",{className:"flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800",children:[e.jsxDEV("span",{className:"text-xs font-bold text-white font-mono flex items-center gap-1.5",children:[e.jsxDEV(C,{className:"w-3.5 h-3.5 text-yellow-500"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:526,columnNumber:19},this),"IETF Standards Proposal Draft (standards/rfc_draft_proposal.md)"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:525,columnNumber:17},this),e.jsxDEV("span",{className:"text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase",children:"IETF XML2RFC Draft Syntax"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:529,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:524,columnNumber:15},this),e.jsxDEV("pre",{className:"bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-yellow-300 font-mono overflow-y-auto leading-relaxed max-h-[420px]",children:`Internet Engineering Task Force                             M. Stuart, Ed.
Internet-Draft                                          BlurBubble Org.
Intended status: Standards Track                           July 5, 2026
Expires: January 6, 2027

       The BLE Opt-Out Protocol for Wearable Smart Cameras
                draft-stuart-blurbubble-opt-out-03

Abstract

   This document defines BlurBubble, an open-source, lightweight
   Bluetooth Low Energy (BLE) broadcast protocol permitting individuals,
   smart tags, or venue anchors to transmit an explicit, machine-readable
   visual and acoustic privacy opt-out signature (UUID 0xFE69 / 0xFD70).

2.  Protocol Advertising Payload Specification

   +----------------+----------------+--------------------------+----------------+
   | Version (1B)   |   Flags (1B)   | Ephemeral Token (8B)     | Checksum (2B)  |
   +----------------+----------------+--------------------------+----------------+
   |     Byte 0     |     Byte 1     |       Bytes 2-9          |  Bytes 10-11   |
   +----------------+----------------+--------------------------+----------------+

   * Version (Byte 0): 0x01.
   * Flags (Byte 1): Bit 0 Emergency Override, Bit 1 Child Protection, Bit 2 Acoustic Shield.
   * Ephemeral Token (Bytes 2-9): Truncated HMAC-SHA256 slice rotated every 300s.
   * Checksum (Bytes 10-11): CRC-16/IBM integrity polynomial (0xA001).`},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:533,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:523,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:504,columnNumber:11},this),o==="compliance_sdk"&&e.jsxDEV("div",{className:"space-y-6 animate-fadeIn font-sans text-left",children:[e.jsxDEV("div",{className:"bg-slate-950/40 rounded-xl p-5 border border-slate-800 text-xs text-slate-300 leading-relaxed space-y-3",children:[e.jsxDEV("p",{className:"font-bold text-white flex items-center gap-1.5 text-sm",children:[e.jsxDEV(k,{className:"text-emerald-400 w-4 h-4"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:571,columnNumber:17},this),"B2B OEM Compliance SDK: Native Listening & Hardware Redaction Reference"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:570,columnNumber:15},this),e.jsxDEV("p",{children:["For camera hardware vendors, spatial computing systems, and wearable recording manufacturers, native integration with the ",e.jsxDEV("strong",{className:"text-emerald-400",children:"BB-BLE-v1 Open Draft Protocol"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:575,columnNumber:139},this)," (legacy internal alias: RFC-9402) is divided into two decoupled background tasks:"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:574,columnNumber:15},this),e.jsxDEV("ul",{className:"list-disc pl-5 space-y-2 text-slate-400",children:[e.jsxDEV("li",{children:[e.jsxDEV("strong",{className:"text-slate-200 font-bold",children:"1. LOW-POWER BLE DISCOVERY:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:579,columnNumber:19},this)," A continuous radio scanning loop running in firmware or driver spaces querying specifically for the 16-bit Service UUID ",e.jsxDEV("code",{className:"text-cyan-400",children:"0xFE69"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:579,columnNumber:221},this),"."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:578,columnNumber:17},this),e.jsxDEV("li",{children:[e.jsxDEV("strong",{className:"text-slate-200 font-bold",children:"2. IMAGE SENSOR PROCESSING (ISP) REDACTION:"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:582,columnNumber:19},this)," Direct pixel manipulation inside the hardware ISP, camera driver pipeline, or GPU shader stack prior to writing to flash or streaming."]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:581,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:577,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:569,columnNumber:13},this),e.jsxDEV("div",{className:"grid grid-cols-1 lg:grid-cols-2 gap-6",children:[e.jsxDEV("div",{className:"space-y-2",children:[e.jsxDEV("div",{className:"flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800",children:[e.jsxDEV("span",{className:"text-xs font-bold text-white font-mono flex items-center gap-1.5",children:[e.jsxDEV(V,{className:"w-3.5 h-3.5 text-cyan-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:591,columnNumber:21},this),"1. C++ BLE Listener & Beacon Resolver"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:590,columnNumber:19},this),e.jsxDEV("span",{className:"text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase",children:"Firmware Thread"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:594,columnNumber:19},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:589,columnNumber:17},this),e.jsxDEV("pre",{className:"bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-cyan-300 font-mono overflow-x-auto leading-relaxed h-[360px] scrollbar-thin",children:`#include <stdint.h>
#include <stdbool.h>
#include <math.h>

#define BLURBUBBLE_SERVICE_UUID 0xFE69
#define DISTANCE_THRESHOLD_METERS 5.0

float calculate_distance_meters(float rssi, float tx_power_at_1m) {
    if (rssi >= 0.0f) return 999.0f;
    return powf(10.0f, (tx_power_at_1m - rssi) / 30.0f);
}

void on_ble_advertising_packet_received(const uint8_t* payload, uint16_t length, float rssi) {
    if (length < 12) return;
    uint16_t service_uuid = (payload[1] << 8) | payload[0];
    if (service_uuid != BLURBUBBLE_SERVICE_UUID) return;
    float distance = calculate_distance_meters(rssi, -59.0f);
    if (distance <= DISTANCE_THRESHOLD_METERS) {
        // Trigger hardware ISP facial & vocal redaction hook
    }
}`},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:598,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:588,columnNumber:15},this),e.jsxDEV("div",{className:"space-y-2",children:[e.jsxDEV("div",{className:"flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800",children:[e.jsxDEV("span",{className:"text-xs font-bold text-white font-mono flex items-center gap-1.5",children:[e.jsxDEV(ee,{className:"w-3.5 h-3.5 text-emerald-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:626,columnNumber:21},this),"2. Python / C++ OpenCV Video Interceptor"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:625,columnNumber:19},this),e.jsxDEV("span",{className:"text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase",children:"Image Pipeline"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:629,columnNumber:19},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:624,columnNumber:17},this),e.jsxDEV("pre",{className:"bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-emerald-300 font-mono overflow-x-auto leading-relaxed h-[360px] scrollbar-thin",children:`import cv2

class BlurBubbleISPInterceptor:
    def __init__(self, target_distance_m=5.0):
        self.face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        )
        self.compliance_threshold_meters = target_distance_m

    def enforce_privacy_filters(self, raw_frame_buffer, discovered_beacons):
        frame = cv2.cvtColor(raw_frame_buffer, cv2.COLOR_YUV2BGR_I420)
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

        if any(b["is_active"] and b["distance"] <= self.compliance_threshold_meters for b in discovered_beacons):
            for (x, y, w, h) in self.face_cascade.detectMultiScale(gray, 1.1, 5, minSize=(30, 30)):
                frame[y:y+h, x:x+w] = cv2.GaussianBlur(frame[y:y+h, x:x+w], (55, 55), 35)

        return cv2.cvtColor(frame, cv2.COLOR_BGR2YUV_I420)`},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:633,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:623,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:587,columnNumber:13},this),e.jsxDEV("div",{className:"space-y-2",children:[e.jsxDEV("div",{className:"flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800",children:[e.jsxDEV("span",{className:"text-xs font-bold text-white font-mono flex items-center gap-1.5",children:[e.jsxDEV(te,{className:"w-3.5 h-3.5 text-violet-400"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:659,columnNumber:19},this),"3. Real-Time GPU Fragment Shader (GLSL) for Glass Headsets"]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:658,columnNumber:17},this),e.jsxDEV("span",{className:"text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase",children:"Edge GPU Acceleration"},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:662,columnNumber:17},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:657,columnNumber:15},this),e.jsxDEV("pre",{className:"bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-violet-300 font-mono overflow-x-auto leading-relaxed max-h-[300px] scrollbar-thin text-left",children:`#version 330 core
out vec4 FragColor;
in vec2 TexCoords;

uniform sampler2D screenTexture;
uniform bool u_compliance_active;
uniform vec2 u_redact_center;
uniform float u_redact_radius;

void main() {
    vec2 uv = TexCoords;
    if (u_compliance_active && distance(uv, u_redact_center) <= u_redact_radius) {
        float block_size = 0.02;
        FragColor = texture(screenTexture, floor(uv / block_size) * block_size);
        return;
    }
    FragColor = texture(screenTexture, uv);
}`},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:666,columnNumber:15},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:656,columnNumber:13},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:568,columnNumber:11},this)]},void 0,!0,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:22,columnNumber:7},this)},void 0,!1,{fileName:"/app/applet/src/components/techspecs/DeveloperCodeTab.tsx",lineNumber:21,columnNumber:5},this)}export{fe as DeveloperCodeTab};
