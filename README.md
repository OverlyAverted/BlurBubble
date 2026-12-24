# BlurBubble (Stop Recording Me) — v2.6.0

**Everyday street privacy shield for app-controlled `BB-BLE-v1` opt-out tags, two-device camera-receiver blur testing, honest upload discovery & takedowns, and on-device media redaction.**

BlurBubble helps everyday people broadcast a rotating privacy opt-out signal (`BB-BLE-v1`, formerly labeled `RFC-9402` internally — not an IETF RFC) from their phone or a pocket BLE tag so compatible smart glasses and cameras can blur them in real time, while giving users local-first tools to check public uploads, draft takedown requests, and choose where their data lives.

> **Plain-English Snapshot:**
> - **What it is:** A free, privacy-first app that lets you blur faces and voices on your own device, carry a rotating digital "don't film me" Bluetooth signal (`BB-BLE-v1`), check public upload links, and draft takedown requests.
> - **Where it stands today:** All core tools work **100% locally** right now—offline photo/video/voice redaction, cryptographic Privacy Passports & C2PA manifests, an open TX/RX/Spatial SDK + ESP32-C3/nRF52840 firmware, a 30-second two-device demo kit & serial-to-CSV converter, public URL checks + optional self-hosted SearXNG search, encrypted `.bbvault.json` backups, and optional self-hosted ciphertext-only sync.
> - **Future prospects (needs partners & hardware):** Automatic blurring on locked third-party smart glasses (requires makers like Meta/Apple/Google to adopt `BB-BLE-v1`), centimeter-level crowd matching via **BLE 6.0 Channel Sounding** (Nordic nRF54L15 / Zephyr) or **UWB**, commercial CA trust-list enrollment, automated walled-garden social scanning, and FCC/CE-certified pocket tag manufacturing.

---

## Table of Contents

1. [What Ships Real Today (v2.6.0)](#-what-ships-real-today-v260)
2. [Technical Honesty & Scope Boundaries](#-technical-honesty--scope-boundaries)
3. [Who It Serves](#-who-it-serves)
4. [Dual Licensing (Free GPLv3 PWA + Commercial OEM)](#-dual-licensing-free-gplv3-pwa--commercial-oem)
5. [Architecture & Tech Stack](#-architecture--tech-stack)
6. [Developer Setup & Verification](#-developer-setup--verification)
7. [Security, Privacy & Release Docs](#-security-privacy--release-docs)

---

## What Ships Real Today (v2.6.0)

Everything below executes **100% locally in your browser or native wrapper** with no database and no outbound media uploads:

- **On-Device Photo & Live Camera Redaction**: Offline **MediaPipe BlazeFace WASM** face/body tracking (`liveVisionTracker.ts`) bundled locally under `public/models/vision/` (no CDN ML fetches), with Pixelate, Blur, Emoji, Black Bar, and background-inpaint masking modes.
- **WebGPU, OffscreenCanvas & WebCodecs Video Export**: Worker-backed zero-jank video redaction pipeline with WebGPU acceleration (automatic Canvas2D fallback) and hardware-accelerated **MP4 / WebM** export via `mp4-muxer` and `webm-muxer`.
- **Batch Photo Queue & Selective Face Whitelist**: Process multiple photos in one queue, pin opt-in **Keep Visible** (`Subject A/B/C`) slots locally in `localStorage`, and download EXIF-stripped assets inside a single **pure-TypeScript CRC-32 ZIP archive** (`zipExporter.ts`).
- **On-Device Voice Redaction**: Real-time Web Audio voice masking (`pitch_shift` formant shifting by default, `vocoder`, `mute`, or `original`) with live RMS metering (`audioAnonymizer.ts`).
- **Cryptographic Provenance & Verifiable Passports**:
  - Real **Web Crypto ECDSA P-256** identity keypairs stored in IndexedDB (`identityKeyStore.ts`) with manual rotation and offline QR passport verification (`?verify=...` deep links via `jsqr`).
  - **C2PA-format ES256 provenance manifests** embedded into exported PNG and MP4 files alongside EXIF stripping.
  - **W3C `did:blur` Consent Passes** and hardened **App Lock** (WebAuthn assertions + 100k-iteration salted PBKDF2-SHA256 PIN).
- **Live Peer Beacon Testing & Hardware Bridges**:
  - Real **WebRTC / WebSocket** live beacon signaling between two devices (`/ws/beacon-signal`) alongside opt-in Web Bluetooth GATT inspection and **USB Web Serial** ESP32/nRF52 `BB-BLE-v1` firmware provisioning.
  - Ready-to-wrap **Capacitor** configuration (`capacitor.config.ts`) with native **iOS Swift** and **Android Kotlin** TX+RX BLE plugins (`0xFE69` / `0xFD70` / `0x04BB`).
  - **Open `BB-BLE-v1` Reference SDK** (`production_assets/sdk/`): Zero-allocation C99, Swift, Kotlin, and Rust decoders, stateful receiver engines (`-70 dBm` gate, 10s TTL, opcode arbitration), AoA/UWB spatial face-to-beacon matcher, conformance runner, fuzz/benchmark harness, and CMake/SwiftPM/Gradle packaging.
  - **Two-Device Demo Kit & Serial Log Converter**: Unedited 30-second shot list (`production_assets/firmware/DEMO_30S_SHOTLIST.md`) and zero-dependency UART-to-CSV converter (`scripts/serial_to_field_test_csv.mjs`) feeding real CRC-verified captures straight into the Field-Test Logger.
- **User-Controlled Storage, Discovery & Dual AI**:
  - **Encrypted Backup & Optional Self-Hosted Sync**: Local-only default, AES-256-GCM `.bbvault.json` portable backups, and optional HTTPS ciphertext-only sync (`WebDAV` / `PocketBase` / REST JSON) with memory-only bearer tokens.
  - **Honest Upload Discovery**: SSRF-hardened public URL metadata checker, optional self-hosted **SearXNG** open meta-search relay (no API key needed), local 64-bit dHash frame matcher, and GDPR/UK/BIPA/platform takedown drafts.
  - **Dual AI Mode**: Offline **MediaPipe BlazeFace WASM** default + honest WebGPU/ONNX Runtime capability probe, plus optional server-side **Gemini** copilot strictly gated behind `GEMINI_API_KEY`.
- **Installable Mobile PWA & OS Share Sheet**: Offline Workbox service worker, install button & offline status banner, and Android/Chromium **Web Share Target** (`POST /share-target`) accepting shared photos into temporary CacheStorage with immediate cleanup after intake.
- **Dual-Mode Interface**: Minimal **Citizen Shield** landing experience with lifestyle presets and a **Tactical Pro / Simulator Lab** workspace for RF propagation modeling, Safe-Zone doorway QR placards, and `BB-BLE-v1` wire-packet inspection.

---

## Technical Honesty & Scope Boundaries

Privacy advocates and hardware engineers expect exact boundaries—not inflated marketing claims:

| Capability | Ships Real Today | Scope / External Dependency |
| :--- | :--- | :--- |
| **Photo, Video & Voice Redaction** | Real on-device WASM/WebGPU/WebCodecs/Web Audio processing; zero uploads | Hardware encode speed varies by device and browser (Safari vs. Chromium) |
| **C2PA Provenance Manifests** | Real embedded ES256 manifests signed by local on-device keys verifying integrity & redaction history | **Self-signed local keys** — CA-backed C2PA trust-list enrollment is part of the commercial OEM tier |
| **BLE Beacon Advertising (`0xFE69`)** | Native iOS Swift & Android Kotlin Capacitor plugins implement peripheral advertising | Web browsers cannot advertise raw BLE peripheral packets; web users test live handshakes over **WebRTC** or flash ESP32/nRF52 hardware over **USB Web Serial** |
| **Safe-Zone Maps & Outreach Relay** | Full local download/JSON export, doorway QR placard canvas, and local audit ledger | Optional SMTP outreach emails (`RESEND_API_KEY`), live Google Maps tiles (`GOOGLE_MAPS_PLATFORM_KEY`), and server-side AI analysis (`GEMINI_API_KEY`) require server env vars and degrade cleanly when omitted |
| **Social / Crawler Monitors** | Interactive RF/platform compliance **simulators** under `Simulator Lab` | Does **not** scrape third-party social networks or emit radio-frequency jams outside your device |

---

## Who It Serves

- **Citizens & Families**: Zero-install free PWA to redact faces, kids, screens, and voices from photos and clips before sharing—works offline on planes, protests, schools, and transit.
- **Privacy Communities & Researchers**: Auditable GPLv3 codebase with zero cookies, zero tracking pixels, zero databases, reproducible `npm ci` builds, and verifiable local Web Crypto artifacts.
- **Smart-Glasses OEMs, Action-Cam & Venue Teams**: Reference `BB-BLE-v1` beacon specification, TX+RX SDK (`production_assets/sdk/`), Capacitor BLE bridge, doorway QR compliance placards, and dual-licensing path for proprietary hardware integration.

---

## Dual Licensing (Free GPLv3 App + Commercial OEM + Open Wire Spec)

BlurBubble cleanly separates the **application license** from the **open wire protocol**:

1. **Open Wire Protocol (`BB-BLE-v1`) — Apache-2.0 WITH RAND-Zero Patent Pledge**: Any hardware maker, smart-glasses OEM, or developer may freely implement, decode, and broadcast `BB-BLE-v1` frames (`0xFE69` / `0xFD70`) royalty-free without lock-in. See [production_assets/sdk/OPEN_SPEC_BB_BLE_V1.md](./production_assets/sdk/OPEN_SPEC_BB_BLE_V1.md) and [production_assets/sdk/PATENT_PLEDGE.md](./production_assets/sdk/PATENT_PLEDGE.md).
2. **Free Consumer Application — GNU GPLv3**: The BlurBubble consumer web/PWA codebase is free and open source under the **GNU General Public License v3.0** (see [docs/LICENSE.md](./docs/LICENSE.md)).
3. **Paid Commercial / OEM Compliance License**: Organizations embedding BlurBubble's closed-source SDK dashboards, venue compliance studio, or certified enterprise services can license a separate **Commercial Compliance License** with optional SLA and CA-backed C2PA trust-list support.

Licensing & commercial pilot inquiries: **Paul Stuart** — [overly.averted@icloud.com](mailto:overly.averted@icloud.com)

---

## Architecture & Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Framer Motion (`motion/react`), `lucide-react`, lazy-loaded tabs/modals, and isolated 1Hz telemetry timers (`LiveStatusClock`, `ShieldUptimeTimer`).
- **On-Device Media & Crypto**: MediaPipe Tasks Vision (local WASM), WebGPU/OffscreenCanvas, `mp4-muxer` & `webm-muxer`, Web Audio API, Web Crypto (`SubtleCrypto` ECDSA P-256 & PBKDF2/AES-256-GCM), `qrcode`, `jsqr`, and pure-TS CRC-32 ZIP archiving.
- **PWA & Native Wrapper**: `vite-plugin-pwa` (Workbox `autoUpdate`, `sw-share-target.js`), `/manifest.webmanifest` with `share_target`, and Capacitor iOS/Android scaffolds (`capacitor.config.ts`, `production_assets/capacitor/`).
- **Optional Server Proxy**: Express (`server.ts` → `server/app.ts`) hardened with `helmet` (nonce-capable CSP when `STANDALONE_CSP=true`, `Permissions-Policy`, Safari-safe `application/wasm` MIME headers), sliding-window IP rate limiter, WebSocket beacon signaling relay (`/ws/beacon-signal`), `/api/health`, and server-only AI/outreach/venue routes.
- **No Secrets, No Database**: All user keys, logs, whitelists, and settings remain in browser `localStorage` and IndexedDB. Optional runtime keys live exclusively in server-side env vars (see `.env.example`).

---

## Developer Setup & Verification

> **Single-lockfile CI standard**: Use `npm ci` (matching `.github/workflows/ci.yml`). Keep `package-lock.json` updated when changing dependencies.

```bash
git clone https://github.com/your-username/blurbubble.git
cd blurbubble

# Install exact locked dependencies
npm ci

# Start local full-stack dev server (port 3000)
npm run dev

# Strict TypeScript check
npm run lint

# Automated unit, crypto, wire-protocol, discovery API, sync, trust-list & SSR tests (22 suites / 111 tests)
npm test

# BB-BLE-v1 OEM conformance vectors (10/10) & fuzz/throughput benchmark
node production_assets/sdk/verify_conformance.mjs
node production_assets/sdk/bench_and_fuzz.mjs

# Production client & server build
npm run build

# Browser end-to-end suite (requires Playwright Chromium binary)
npx playwright install --with-deps chromium
npm run test:e2e
```

---

## Security, Privacy & Release Docs

- **[LICENSE](./LICENSE)**, **[CONTRIBUTING.md](./CONTRIBUTING.md)**, and **[SECURITY.md](./SECURITY.md)** — Dual-licensing summary, contributor workflow, and private vulnerability reporting policy.
- **[CHANGELOG.md](./CHANGELOG.md)** — Release history (`v2.6.0` and `v2.5.0`).
- **[docs/RELEASE_CHECKLIST.md](./docs/RELEASE_CHECKLIST.md)** & **[docs/PUBLIC_REPO_CHECKLIST.md](./docs/PUBLIC_REPO_CHECKLIST.md)** — Rollout gates, store privacy labels, and public-GitHub pre-flight checklist.
- **[public/privacy.html](./public/privacy.html)** — Zero-PII privacy policy and App Store / Google Play Data Safety attestation.
- **[docs/LICENSE.md](./docs/LICENSE.md)** — Full GNU GPLv3 license text.
- **[production_assets/sdk/](./production_assets/sdk/)** & **[production_assets/capacitor/README.md](./production_assets/capacitor/README.md)** — `BB-BLE-v1` TX/RX/Spatial reference SDK and Capacitor BLE wrapper setup.
- **[docs/hardware/](./docs/hardware/)** (`pcb_design_and_bom.md`, `fcc_ce_certifications.md`, `RANGING_BLE6_CS_AND_UWB.md`), **[production_assets/firmware/DEMO_30S_SHOTLIST.md](./production_assets/firmware/DEMO_30S_SHOTLIST.md)**, **[docs/HARDWARE_ROADMAP.md](./docs/HARDWARE_ROADMAP.md)**, **[docs/COMPLIANCE.md](./docs/COMPLIANCE.md)**, **[docs/TECHNICAL_WHITE_PAPER.md](./docs/TECHNICAL_WHITE_PAPER.md)**, **[docs/FREQUENTLY_ASKED_QUESTIONS.md](./docs/FREQUENTLY_ASKED_QUESTIONS.md)**, and **[docs/ROADMAP_AND_BLINDSPOTS.md](./docs/ROADMAP_AND_BLINDSPOTS.md)**.

**Security disclosures**: See [SECURITY.md](./SECURITY.md) or email [overly.averted@icloud.com](mailto:overly.averted@icloud.com) (48-hour acknowledgement target).
