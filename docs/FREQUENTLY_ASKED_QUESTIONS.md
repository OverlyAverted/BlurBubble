# BlurBubble Frequently Asked Questions (FAQ)

Plain-English answers about how BlurBubble protects everyday privacy on the street, what works right now, and what depends on camera makers adopting the open **`BB-BLE-v1`** signal draft.

---

## Privacy & Core Vision

### 1. Does the BlurBubble app or tag track my physical location?
**No. Your location never leaves your device.**  
BlurBubble never collects, logs, or transmits your coordinates to external servers. Profiles, settings, and field-test logs stay locally in browser storage (`localStorage` and IndexedDB), with optional passphrase-encrypted `.bbvault.json` backup files you control. If you turn on optional GPS Geofencing (`watchPosition`), coordinates are checked strictly on-device in memory.

### 2. Can strangers or stalkers track me using my BlurBubble signal?
**The protocol is designed to prevent passive tracking.**  
The `BB-BLE-v1` wire protocol (formerly called `RFC-9402` internally — not an IETF RFC) derives rotating HMAC-SHA256 ephemeral tokens (**every 300 seconds** for standard profiles and **every 90 seconds** for child/school HOTT tags). To an outside observer, each epoch looks like a new anonymous identifier.

### 3. How does BlurBubble protect people and children at schools or venues?
**Through opt-out beacons — once cameras adopt the signal.**  
A pocket BLE tag (ESP32-C3, nRF52840, or a paired phone) or a doorway Safe-Zone beacon broadcasts `BB-BLE-v1` opt-out packets. **Today**, compliant blurring works inside BlurBubble's own redactor, two-device receiver test, and reference OEM SDK. **Long-term**, automatic real-time blurring on visitors' third-party smart glasses or phones requires those manufacturers to adopt `BB-BLE-v1` in their camera pipelines.

### 4. Will BlurBubble stop someone from filming the scenery or other people?
**No. BlurBubble is selective, never a camera kill-switch.**  
The `BB-BLE-v1` protocol never jams or disables cameras. Other people, crowds, and public scenes remain clear unless another wearer also opts out. When AoA/UWB bearing is unavailable (plain BLE RSSI only), the reference spatial matcher defaults to fail-closed blurring for nearby faces so an opted-out person isn't leaked by mistake.

### 5. What if someone films with a camera that ignores the opt-out signal?
**Upload Discovery helps you check public URLs and draft takedowns — with honest limits.**  
No browser app can automatically scrape walled-garden social apps (Instagram, TikTok, private feeds) without platform APIs or legal access. Today, BlurBubble provides:
- An SSRF-hardened public URL metadata/header inspector (`/api/discovery/inspect-url`).
- Local 64-bit perceptual hash (`dHash`) frame comparison for checking candidate images.
- Ready-to-send GDPR / UK GDPR / BIPA / platform takedown notice drafts.
- *(Simulated monitors under Simulator Lab show how automated platform-side crawlers could work in the future.)*

---

## Battery, Hardware & Speculation Boundaries

### 6. Do I have to buy special BlurBubble hardware?
**No.** You can test right away with the free web app (two browser tabs or your phone camera), flash a low-cost **ESP32-C3** or **nRF52840** maker board via USB Web Serial (`production_assets/firmware/`), or wrap the Capacitor native TX+RX BLE plugins (`production_assets/capacitor/`). Commercial retail enclosures and FCC/CE certified pocket tags are future roadmap items — not yet manufactured.

### 7. Are battery life and blur-latency figures certified lab measurements?
**No — treat them as engineering targets until measured in the field.**  
BLE tags broadcasting small 12-byte `0xFE69` packets every ~850 ms are *designed* to last months on a coin cell, and ISP-level blurring on smart glasses is *targeted* for sub-frame overhead. Actual numbers depend on silicon, TX power, antenna, and camera pipeline. Use the in-app **Hardware Field-Test Benchmark Logger** to record real measurements. *(In software micro-benchmarks, the C99 decoder itself runs at ~50 ns/frame with 0% false accepts across 10,000 fuzz cases.)*

### 8. What about Wi-Fi, acoustic, ultrasonic, or optical IR beacons?
The core open standard is **`BB-BLE-v1` (Bluetooth Low Energy, `0xFE69` compact 12B / `0xFD70` extended 28B)**. Two early non-BLE hardware concepts (`liquid_crystal_shutter.ino`, `ultrasonic_speech_jammer.c`) are kept strictly separated under `production_assets/experimental/` as speculative research sketches — they are **not** part of the consumer street-shield app and may be restricted by local law.

---

## Open Source & Licensing

### 9. What is real today vs. future roadmap?
- **Real today:** Offline MediaPipe face/body redaction, WebCodecs MP4/WebM export, voice masking, batch ZIP export, ECDSA P-256 passports, local ES256 C2PA PNG/MP4 manifests, `.bbvault.json` encrypted backups, `BB-BLE-v1` TX+RX+Spatial SDK (C99/Swift/Kotlin/Rust), ESP32-C3/nRF52840 firmware, URL inspection + takedown drafts, and pilot self-signed trust-list APIs.
- **Future / needs partners:** Adoption by Apple/Meta/Google/Snap camera makers, real AoA/UWB crowd binding on glasses silicon, commercial CA root enrollment for C2PA & OpenID4VP, certified PCB manufacturing, and signed App Store / Play Store releases.

### 10. Can I use, modify, or build on this project?
**Yes — under clear dual licensing (see root [LICENSE](../LICENSE)):**
- **`BB-BLE-v1` Open Protocol & SDK (`production_assets/sdk/`):** **Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge** — free for any commercial or open-source hardware/camera maker to implement.
- **Consumer Web/PWA App (`src/`, `server/`, `public/`):** **GNU GPLv3** (`docs/LICENSE.md`).
- **Commercial OEM Dashboards / Enterprise SLAs:** Separate Commercial License — contact **Paul Stuart** (`overly.averted@icloud.com`).
