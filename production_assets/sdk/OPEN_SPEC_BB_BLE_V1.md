# BB-BLE-v1 — Open Privacy Opt-Out Signal Specification (Draft v1.0.0)

> **Standards Disclosure:** `BB-BLE-v1` is an independent open draft specification published by BlurBubble. It was previously referenced internally as "RFC-9402" for prototyping; it is **not** an IETF Request for Comments.

## License & Patent Pledge
Released under **Apache-2.0 WITH a Royalty-Free (RAND-Zero) Non-Assertion Pledge** for any conforming transmitter or receiver implementing the `BB-BLE-v1` wire format. Commercial monetization applies strictly to enterprise venue management dashboards, compliance SaaS, certification programs, and branded hardware—never to decoding or honoring the open BLE opt-out signal.

---

## 1. Compact Bystander Frame (12 Bytes — Service UUID `0xFE69`)

| Byte Offset | Field | Description |
| :--- | :--- | :--- |
| `0` | `version` | Must equal `0x01`. Decoders MUST reject unknown versions even if CRC matches. |
| `1` | `flags` | Bit 0: Emergency Override · Bit 1: Child Protection Tag · Bits 2..4: Privacy Opcode (`0x00`–`0x05`) · Bits 5..7: Reserved (`0`). |
| `2..9` | `ephemeral_token` | 64-bit rotating HMAC-SHA256 slice (300 s default; 90 s child-tag epoch). Never static. |
| `10..11` | `crc16` | Little-endian CRC-16/MODBUS (polynomial `0xA001`, init `0xFFFF`) over bytes `0..9`. |

### Privacy Opcodes (Bits 2..4 of `flags`)
- `0x00` — `none` (explicit opt-in)
- `0x01` — `strict_blur` (recommended aesthetic default: natural bokeh / soft Gaussian)
- `0x02` — `pixelate`
- `0x03` — `emoji` / avatar replacement
- `0x04` — `black_bar`
- `0x05` — `magic_removal` (background silhouette inpainting)

---

## 2. Extended Hardware AD Frame (28 Bytes — Service UUID `0xFD70` / Company ID `0x04BB`)

`[02 01 06] [03 03 70 FD] [13 FF BB 04] [10] [16-byte rotating token]`

Decoders verify `len == 28`, `bytes[5..6] == 0x70 0xFD`, and `bytes[9..10] == 0xBB 0x04`.

---

## 3. Anti-Abuse & Legal Boundary Rules (Mandatory for Conforming Receivers)

1. **RSSI Proximity Gate:** Pocket BLE beacons represent *individual* opt-out requests only. Receivers SHOULD enforce a configurable RSSI floor (default `>= -70 dBm`, ~2–8 m depending on enclosure) so a distant transmitter cannot suppress a whole stadium.
2. **Venue-Wide Authority Separation:** Room- or building-wide "No-Record Safe Zones" MUST NOT rely on an unauthenticated pocket BLE frame; they require a signed venue credential (OpenID4VP / CA-backed cert) or physical NFC doorway tap-in.
3. **Legal & Safety Exemptions:** `BB-BLE-v1` NEVER acts as a hard camera kill-switch. Dashcams, emergency safety recording, regulated security cameras, and law-enforcement body-worn devices may retain legally required evidence in encrypted/escrowed storage where mandated by law.
4. **Advisory Child-Tag Handling:** The `child_protection` bit is an advisory hint to favor stricter default redaction—never a substitute for age/identity verification in legal compliance workflows.
5. **No Persistent Tracking:** Receivers MUST discard `ephemeral_token` values after short-window deduplication (<= 300 s) and MUST NOT log tokens alongside GPS or identity data.

---

## 4. Engineering Target Budgets (To Be Verified in Hardware Labs)
- **BLE Scan Strategy:** Piggyback on existing passive BLE advertising windows (no dedicated continuous high-power scan loop).
- **Redaction Frame Latency Target:** `< 2.0 ms/frame` on modern mobile NPU/ISP when applying soft bokeh/blur to active tracks.
- **Wearable Battery Delta Target:** `< 2%/hr` incremental draw on smart-glasses form factors.
- *Note: Values above are design targets for pilot OEM partners, not certified lab measurements.*

---

## 5. Conformance Verification
Run the deterministic 10-vector suite in `conformance-vectors.json` inside CI. A decoder is `BB-BLE-v1` compatible when it passes 10/10 vectors (opcodes `0x00`–`0x05`, flag bitfields, CRC tamper rejection, bad version rejection, truncated input safety, and 28B AD frame parsing).
