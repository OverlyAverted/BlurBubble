# 🛡️ BlurBubble (Stop Recording Me) - Master Prompt & Evolution Log

Welcome to the **BlurBubble Master Registry**. This document holds the continuous historical record of master prompts, product visions, architectural milestones, and core specifications that define the evolution of the **BlurBubble Universal Privacy-Protection and Opt-Out Signal Manager**.

---

## 🌌 1. The BlurBubble Vision

**BlurBubble** is built on a single, uncompromising premise: **individual visual and biometric privacy is a fundamental civil liberty**. 

In an era of ubiquitous AI scanning, smart spectacles, municipal CCTV grids, and autonomous drones, citizens are continuously recorded, indexed, and analyzed without explicit or real-time consent. BlurBubble addresses this power asymmetry by providing an interactive local dashboard for simulated **RFC-9402 Localized Opt-Out Boundary Standard** beacon hardware.

### Core Ecosystem Pillars:
1. **Dynamic Local Transmitters**: Simulated wearable RF/BLE beacons broadcasting cryptographically-signed privacy preferences.
2. **Selective Censorship Protocol**: Translating beacon signatures into real-time visual redactions (Gaussian Blur, Pixelate, Emoji-mask, Generative Inpainting) applied at the camera level.
3. **ZKP Biometric Vault**: Storing locally hashed facial signatures that compliant cameras can match and obscure without exposing raw biometric data to cloud servers.
4. **Audit and Verification Ledger**: Real-time logging of compliance handshakes, intercepted surveillance sweeps, and audio fingerprint watermarks.

---

## 📜 2. Evolution Registry (Prompts & Milestones Log)

This registry catalogs the developmental history of the BlurBubble codebase, preserving the exact prompts, feature parameters, and code implementations across key architectural epochs.

### 📍 Milestone 1: The Core Signal Shield & Interactive HUD
* **Focus**: Bootstrapping the initial dashboard interface and real-time simulators.
* **Core Capabilities Added**:
  * **Interactive Signal Shield Simulator**: Adjusting RF power, frequency modulation (ISM-band), and effective radius (1m–50m) with full circular field visualization.
  * **Glasses Feed Overlay**: Simulating real-time spectator eyewear with dynamic bounding boxes and face detection overlays. Supports multiple active censorship modes (Pixelate, Emoji, Magic Removal).
  * **Active Handshake Audit Log**: Real-time ticker showing active handshakes, signal deflections, and localized BLE beacon collisions.
  * **Cyberpunk Tactical Slate Theme**: Deep off-whites, dark slate backgrounds (`slate-950`), custom double borders, and emerald glows.

### 📍 Milestone 2: Audio Watermark & Fingerprint Crawler
* **Focus**: Extending the spatial signal protections into the sonic spectrum to prevent unauthorized voice recording.
* **Core Capabilities Added**:
  * **Acoustic Watermark Crawlers**: Decentralized indexers parsing Spotify, Apple Podcasts, and SoundCloud tracks.
  * **Decentralized Integrations**: Expanded platform crawler integrations with **Public Audio Database Indexer** and **Global Streaming Audio Indexer**.
  * **Real-Time Scan & Flagging**: Crawler simulations that discover unconsented vocal recordings, dispatch automated scrambling/takedown requests, log events to the central audit timeline, and trigger system alerts.

### 📍 Milestone 3: OS-Style Alert Customizer & Vibration API
* **Focus**: Implementing physical haptic notification feedback for mobile and badge companion hardware.
* **Core Capabilities Added**:
  * **Haptic Vibration Customizer**: Dedicated OS-style window letting users define custom vibration sequences (e.g., Long-Short-Long pulses for critical battery events).
  * **Browser Vibration API Integration**: Direct interfacing with `navigator.vibrate` to emit physical buzz patterns.
  * **Live Waveform Sequence Visualizer**: Interactive dynamic progress bar mapping vibration and pause duration blocks (even/odd sequence indexes).
  * **Interactive Buzz Canvas**: A Framer Motion-animated simulated smartphone that vibrates and pulsates in synchronization with the haptic sequence.
  * **Persistent Storage**: Save/load functionality connected to browser `localStorage` and a library of tactical presets (SOS urgent beacon, rhythmic heartbeat, double fast tap).

### 📍 Milestone 4: Wearable Hardware, Compliance OS Integrations & Acoustic Shields
* **Focus**: Delivering physical reference specifications, PCB schematics, manufacturing data, regulatory certifications, native system-level camera hooks, and active acoustic/optical shields.
* **Core Capabilities Added**:
  * **Physical 4-Layer PCB Design & BOM (`pcb_design_and_bom.md`)**: Full electrical schematics, matched 50-Ohm ceramic antenna microstrips, 360nA ultra-low-current LDO configurations, CR2032 battery optimization states (12+ month calculations), Bill of Materials with supplier part numbers, and mechanical TPU/ABS injection-molded casings.
  * **Regulatory Radio Certification Manual (`fcc_ce_certifications.md`)**: Compliance strategies covering FCC Part 15 Subpart C and CE RED EN 300 328 standards. Formulates RF isolation shielding-cans, multi-via microstrip fences, harmonic suppressing ferrite filters, and body-worn SAR general exposure exclusions saving substantial testing costs.
  * **Android Camera HALv3 C++ Binder Hook (`android_camera_hal3_hook.cpp`)**: A native system-level C++ module that intercepts raw YUV/NV12 frame buffers inside the Android camera service, applying downsampled face pixelation before the frames reach user-space. This prevents bypass across all camera apps.
  * **Active Ultrasonic Speech Privacy Jammer (`ultrasonic_speech_jammer.c`)**: Highly optimized C microcontroller firmware utilizing high-frequency PWM timers to drive piezoelectric transducer arrays at 24kHz - 25.5kHz with frequency sweeps and AM white noise envelopes to silent-jam recording devices.
  * **Smart Glass Liquid Crystal Lens Shutter (`liquid_crystal_shutter.ino`)**: Arduino microcontroller sketch that listens to active NIR structured lasers (such as LIDAR or FaceID vcsel grids) and toggles ±12V AC square-wave lens shutters to blind the rolling camera sensors.

### 📍 Milestone 5: No Data About Me - Universal Surveillance Intercept Grid & Dataset Exclusions
* **Focus**: Extending localized boundary shields to universal physical devices (smartphones, municipal CCTV, smart home IoT, drones) and establishing proactive defense against web crawler scrapers, AI training datasets, and background search brokers.
* **Core Capabilities Added**:
  * **Universal Surveillance Intercept Grid**: Advanced on/off toggles for smartphone cameras, municipal CCTV systems, smart home IoT doorbells (Nest/Ring), and aerial drone camera shields.
  * **AI Dataset Exclusion Hub**: Standardized crawler refusal headers targeting OpenAI (GPTBot), Google (Google-Extended), Anthropic (Claude crawler), and Common Crawl (CCBot).
  * **Automated Data Broker Sweep**: Cryptographically signed BIPA/CCPA deletion requests sent automatically to popular people search websites and background check services.
  * **Consolidated Shield Outcomes**: Integrated all 13 active shields into the Interactive Face Lookup Simulator's logic, dynamically rendering protective handshakes and generating real-time audit logs upon mock scans.

### 📍 Milestone 6: Syntactic Compilation and Depth Calibration Alignment
* **Focus**: Securing 100% linter and TypeScript compiler compliance for the advanced 3D perspective-warping face mesh, depth calibration controls, and nested state wrappers.
* **Core Capabilities Verified**:
  * **Syntactic Bracket Alignment**: Resolved syntax constraints around nested IIFEs within the GlassesHUD visual simulation core.
  * **Depth Heatmap Synchronization**: Validated the `showDepthHeatmap` state variables, connecting dynamic color-ramp generators with interactive canvas overlay matrices.
  * **Complete Build Validation**: Verified 100% build success across the thirty-three thousand (33,000+) line v1 codebase prior to subsequent modularization and dead-code pruning.

---

## 🛠️ 3. Current Live Architecture

The application is structured as an interactive React single-page application optimized for rapid local simulation, zero-latency feedback, and precise tactical styling:

* **Entrypoint**: `/src/main.tsx` bootstrapping `/src/App.tsx`.
* **State Management**: Client-side state engines with local persistence (`localStorage`) representing hardware state and active beacon profiles.
* **Styling & Motion**: Tailwind CSS v4 paired with custom Framer Motion (`motion/react`) visual sequences representing physical device operations.
* **Core Sub-Windows**:
  * **Signal Shield Gauge**: Calibrates transmitter frequencies and signal power limits.
  * **Biometric Face Vault**: Encrypts and matches face templates locally.
  * **Glasses HUD Feed**: Renders live camera overlays showing automated blurring.
  * **Haptic Alert Customizer**: Fine-tunes mobile and wearable vibration alerts.
  * **Compliance Ledger**: Aggregates BLE handshakes, beacon registration indexes, and security alerts.

---

## 🎯 4. The Unified Master Prompt (Project Directive)

*Below is the consolidated, continuous master prompt that future AI Coding Agents must read to maintain, expand, and scale BlurBubble.*

```text
================================================================================
          BLURBUBBLE CONTINUOUS DEVELOPMENT DIRECTIVE (MASTER PROMPT)
================================================================================

You are the Lead Privacy Systems Engineer for BlurBubble. Your objective is to 
expand, refine, and maintain the BlurBubble Privacy & Opt-Out Signal Manager.

CORE STYLING & BRAND IDENTITY MANDATES:
1. Color Palette: Slate Cyberpunk/Tactical. Dark slate backgrounds (#020617 / slate-950),
   dark borders (#0f172a / slate-900), and sharp high-contrast emerald green highlights 
   (#34d399 / emerald-400) to signify active, safe, encrypted status.
2. Typography: Inter (Sans) for primary interfaces; JetBrains Mono / Fira Code (Mono) 
   for coordinates, telemetry lines, timestamps, port numbers, and compliance statistics.
3. Component Style: Double borders, glowing container drop-shadows, and elegant nested 
   collapsible menus. Do not clutter outer headers or footers with tech-larping noise. 
   Keep all secondary customizer tabs cleanly nested within collapsible option boxes.
4. Icons: Exclusively utilize lucide-react. Do not write raw SVGs.
5. Animation: Framer Motion (motion/react) is required for all transitions, alert ripples,
   simulated device vibrations, and sub-window state toggles to represent high-tech hardware.

CORE SIMULATION STATE RULES:
1. No Backend Dependencies: Keep state local, robust, and interactive.
2. Local Storage Persistence: Settings such as vibration patterns, registered beacons, 
   active shield power, and biometric face hashes must persist via localStorage.
3. Real-Time Telemetry: Ensure active tickers, crawlers, and trackers push alerts 
   directly to the central audit ledger (logs) to preserve visual responsiveness.
4. Active Safeguards: When triggers occur (e.g., unauthorized scanning, critical battery,
   voice matches, custom overrides), dispatch corresponding vibration pulses and 
   browser notifications to alert the user.

TASK PROTOCOLS:
1. Read AGENTS.md, GEMINI.md, and MASTER_PROMPT_LOG.md before editing code.
2. Ensure 100% compilation and linter compliance by running 'compile_applet' 
   and 'lint_applet' iteratively.
3. Keep layout boundaries intact. Never break the cohesive tactical-slate grid.
================================================================================
```

---

## 🎙️ Milestone: Web Speech API Voice Command Engine

- **Voice Triggers Implemented**:
  - `BlurBubble emergency`: Engages maximum lockdown, peak RF broadcast power (+12dBm), strict blur censorship, and immediate emergency notification.
  - `BlurBubble silence`: Instantly mutes all alert chimes, stops vibration haptics, dismisses active alert toasts, cancels active speech synthesis utterances, and logs the audio silence action to the audit ledger.
- **Engine Architecture**:
  - Web Speech API `SpeechRecognition` integration with continuous interim parsing, automatic restart on speech pauses, and graceful permission/browser fallback.
  - Tactical Voice Command HUD Modal & background floating status pill when listening with live waveform visualizer and speech transcript box.
  - One-tap interactive simulation test buttons for both `BlurBubble emergency` and `BlurBubble silence` to enable immediate functional verification on any hardware or browser.
  - Quick action trigger button in top navigation bar and nested customization toggle in "Choose What Boxes to Show" options.

---

## ⚡ Milestone: Battery Status Widget Historical Power Consumption Area Chart (Recharts)

- **Feature Implementation**:
  - Added Recharts `AreaChart` to the **Connected Beacons & Tags Battery Monitor** widget (`#battery-status-overview-card`).
  - Displays historical RF/BLE power dissipation telemetry (mW) across the active fleet of BLE beacons over the last 6 hours (`-6h`, `-5h`, `-4h`, `-3h`, `-2h`, `-1h`, `Now`).
  - **Dynamic Telemetry & Physics Model**:
    - Reflects transmission radius (`rangeMeters`), active broadcast state, hardware profile (smart tags, keyfobs, smartphones), emergency RF saturation boost (+12dBm), and dynamic throttling from the Intelligent Battery Optimization Engine.
  - **Interactive Features**:
    - **Aggregate Draw** vs. **Per-Beacon Breakdown** toggle with distinct tactical cyber color fills (Emerald, Cyan, Violet, Amber, Pink).
    - Summary telemetry cards: Current Draw (mW), 6h Peak Draw (mW), 6h Average Draw (mW), and Total Integrated Energy Expended (mWh).
    - Dark tactical cyber tooltip with monospace timestamps, active range, broadcast status, and detailed per-tag power dissipation.

---

## 📶 Milestone: Real-Time Signal Strength (RSSI) D3 Gauge in Battery Status Widget

- **Feature Implementation**:
  - Embedded a real-time D3-based Signal Strength (RSSI) Gauge in the **Connected Beacons & Tags Battery Monitor** widget (`#beacon-rssi-signal-gauge-card`).
  - Visualizes real-time carrier signal quality (dBm) of the active BLE beacon across a multi-tier color arc:
    - **Critical / Fringe** (-105 to -90 dBm): Rose / Crimson (`#ef4444`)
    - **Weak / Degraded** (-90 to -80 dBm): Orange / Coral (`#f97316`)
    - **Fair / Acceptable** (-80 to -70 dBm): Amber / Yellow (`#eab308`)
    - **Good / Robust** (-70 to -55 dBm): Cyan / Sky Blue (`#06b6d4`)
    - **Excellent / Optimal** (-55 to -25 dBm): Neon Emerald (`#10b981`)
  - **D3 Architectural Design**:
    - Sweeping 270° tactical circular arc gauge built with `d3.arc()` and `d3.scaleLinear()`.
    - Dynamic multi-stop gradient arc fill with tactical glow filters (`feGaussianBlur`).
    - Calibrated major tick marks (-100 to -30 dBm) and minor sub-ticks with matching tier color highlights.
    - Precision animated needle pointer and multi-ring bezel with active LED jewel core.
    - Real-time D3 historical sparkline graph rendering the last 30 seconds of rolling RSSI telemetry samples.
  - **Interactive Controls & RF Diagnostics**:
    - Beacon Selector dropdown to inspect any registered wearable beacon or smart tag.
    - Real-time RF jitter drift polling toggle (`POLLING` / `PAUSED`).
    - Interactive RF Calibration slider & instant quick-test presets (`Critical -96`, `Fair -78`, `Good -65`, `Optimal -42`).
    - Live Link Margin (dB above -95 dBm floor), estimated Packet Delivery Ratio (PDR %), RF Distance estimate (m) via inverse log-distance path loss, and BLE advertising channel telemetry.

---

## 🛡️ Milestone: Simple Citizen Mode, 1-Click Lifestyle Profiles & Cryptographic Privacy Passport

- **Feature Implementation & Ergonomics**:
  - **Simple Citizen Mode (`<SimpleCitizenShield />`)**:
    - Created an ultra-clean, minimalist interface designed specifically for everyday citizens, families, and non-technical users.
    - Zero jargon with friendly terminology: Clear status display ("Shield Armed: 100% Offline Protection" vs "Shield Paused: Broadcast Muted").
    - Big tactile master button with instant visual ring animations, auditory chime feedback, and haptic motor pulses.
    - 4 intuitive camouflage styles: Strict Face Blur (standard), Magic Invisibility (AI fill), Pixelate Block (classic), and Allow Friends (whitelist).
    - Clear distance selection pills: Personal (5m), Room (12m), Street (25m), Max (50m) plus smooth continuous slider.
    - Protected Family & Belongings strip with 1-click active/standby toggles for all paired items.
    - Instant 1-click Emergency Ghost Cloak panic button for maximum lockdown.
  - **1-Click Privacy Lifestyle Profiles**:
    - 🚇 **Transit Commute**: 6m range, strict face blur, acoustic watermarking on, haptics high.
    - ☕ **Public Cafe & Work**: 10m range, background magic removal, silent alerts.
    - 🚶 **Street & Park Walk**: 20m range, smart drone & glasses alert, balanced battery.
    - 👻 **Ghost Stealth Cloak**: 40m range, full ultrasonic mic saturation, zero retention, rotating IDs.
    - 🏠 **Home Safe Zone**: 3m range, minimum power, alerts muted.
- **Cryptographically Signed Privacy Passport (`<PrivacyPassportModal />`)**:
  - Web Crypto ECDSA P-256 digital signature engine (`signCompliancePayload`, `verifyCompliancePayload`).
  - Generates verifiable RFC-9402 Citizen Compliance Certificate with public key fingerprint, timestamp, and legal clauses (GDPR Art. 5/17/21, CCPA, EU AI Act 2026).
  - Real-time SubtleCrypto verification badge confirming authentic digital signature.
  - Print-ready layout (`window.print()`) and downloadable JSON passport file for venues, schools, or security personnel.
- **Global Fast Navigation & Keyboard Control**:
  - Instant hotkeys: `Ctrl+K` search, `S` for shield toggle, `M` for mute/unmute, `1-4` for tab switching, `Esc` to dismiss.
  - Integrated with interface mode dropdown and global command palette.

---

## 🔧 Milestone 7: Architecture Hardening, Real Crypto Verification, PWA Compliance & Backend Migration

- **Cryptographic Integrity & State Fixes**:
  - Fixed `PrivacyPassportModal` signature re-verification to verify the retained `{ publicKey, signedPayload }` artifact using Web Crypto `ECDSA P-256` (`verifyCompliancePayload`) instead of throwaway keypairs, removing hardcoded fallback hex fingerprints and surfacing genuine valid/invalid status.
  - Mounted a single canonical `<PrivacyPassportModal />` in `App.tsx` wired to Simple Mode, Tactical Pro Mode, and Global Search (`Ctrl+K`), fixed stale shortcut listener closures with `latestKeyHandlerRef`, synced `alertsMuted` and `activePreset: 'custom'` behavior in `SimpleCitizenShield`, and eliminated redundant inline `localStorage` writes.
- **Tailwind CSS v4 & Theme Accuracy**:
  - Configured `@custom-variant dark` and `--color-slate-750` in `src/index.css`, replaced blanket `.theme-visibility *` border overrides with semantic color-preserving rules for light mode, and replaced all undefined Tailwind palette utilities (`-450`, `-855`, `border-slate-85`) across UI components.
- **Progressive Web App (PWA) Compliance**:
  - Installed `vite-plugin-pwa`, added `/public/icon.svg` and generated raster PNG icons (`192x192`, `512x512`, maskable `512x512`, and `apple-touch-icon.png`), configured `/public/manifest.webmanifest` and Workbox precaching (`NetworkOnly` for `/api/*`), wired `registerSW` in `src/main.tsx` and `usePWAInstall` in `AppStoreLaunchModal.tsx`.
- **Performance Optimization & Code Splitting**:
  - Isolated 1Hz intervals into `React.memo` components (`LiveStatusClock`, `ShieldUptimeTimer`), memoized `searchItems` in `App.tsx`, extracted beacon configuration constants to `src/data/privacyBeaconConfig.ts`, and converted 11 secondary modals/views, `PrivacyBeacon` (Tactical Pro Mode), `SimpleCitizenShield`'s `PrivacyPassportModal`, heavy `GlassesHUD`/`TechSpecs` sub-panels (`AudioLab`, `GpuShaderCore`, `PrivacyThreatMap`, `AiVisionCensorship`, `TechOutreachHub`), and `jsPDF` exports to lazy/dynamic imports.
  - Compressed the application emblem to WebP (`5.5 KB` vs `395 KB`), removed dead D3 imports and leftover temp directories, switched `server.ts` to dynamic Vite dev middleware imports, and patched critical/high dependency advisories.
- **Backend AI Hardening (`server.ts`)**:
  - Upgraded `@google/genai` integration to `gemini-4-hydrogen`, enforced fail-closed `503` behavior when `GEMINI_API_KEY` is missing, added per-IP `/api` rate limiting (`30 req / 60s`), input/image validation, `safeParseJson()` (`502` on malformed output), honest `QUEUED_SIMULATION` metadata, and structured error propagation across all AI components and `TechOutreachHub`.

---

## 🚀 Milestone 8: Scannable QR Passport & Offline Verifier, AES-GCM Vault, Live Sensors, Auto-Rules & Test Suite

- **Verifiable QR Privacy Passport & Offline Checker (`PrivacyPassportModal.tsx`, `privacyCrypto.ts`)**:
  - Replaced static placeholder icon with a real scannable QR code (`qrcode`) encoding the canonical signed RFC-9402 payload, SPKI ECDSA P-256 public key, and signature.
  - Added canonical `signedPayload` export in Passport JSON plus an independent **"Verify Any Passport"** tab allowing anyone to upload or paste an exported JSON/QR envelope and verify its ECDSA P-256 signature offline via `importPublicKeyFromSpki()` & `verifySignedPassportEnvelope()`.
- **Encrypted Profile Portability & 100% Offline PWA Assets (`EncryptedBackupPanel.tsx`, `offlineAvatars.ts`)**:
  - Added PBKDF2-SHA256 (100k iterations) + AES-256-GCM encrypted backup export and schema-validated restore (`backupSchema.ts`) in Simple Citizen Mode.
  - Replaced all external Unsplash portrait URLs with self-contained inline SVG vector portraits (`offlineAvatars.ts`) and sanitized legacy saved profiles on hydration.
- **Real Browser Sensor Integrations**:
  - Added opt-in **1.2s Live Microphone FFT** spectrum sampling (`getUserMedia` + Web Audio `AnalyserNode`) to `AiAcousticClassifier.tsx`, live GlassesHUD camera frame capture (`onCaptureLiveFrame`) to `AiVisionCensorship.tsx`, and opt-in **Web Bluetooth physical beacon pairing** (`navigator.bluetooth.requestDevice`) to `SimpleCitizenShield.tsx`.
- **Smart Auto-Rules, Onboarding & Accessibility**:
  - Added a dismissible **10-Second Quick Privacy Setup** wizard in `SimpleCitizenShield.tsx`.
  - Connected the reactive 30-second smart `scheduleSlots` evaluator (`scheduleRules.ts`) in `App.tsx` with boundary locking to preserve manual overrides, and wrapped UI animations in `<MotionConfig reducedMotion="user">`.
- **Modularization & Automated Testing**:
  - Extracted `PrivacyBeacon.tsx`'s inline Recharts Signal History chart into lazy-loaded `SignalHistoryAreaChart.tsx`.
  - Added native TypeScript unit tests (`tests/privacyCrypto.test.ts`, `tests/scheduleRules.test.ts`) wired to `npm test`.

---

## 🛡️ Milestone 9: Real-World Integrity, Redacted Media Export, Continuous GPS, GATT & Web Serial Hardware

- **Persistent Identity & Cryptographically Signed Audits (`src/lib/identityKeyStore.ts`, `PrivacyPassportModal.tsx`, `PrivacyBeacon.tsx`)**:
  - Created an IndexedDB-backed ECDSA P-256 key store (`blurbubble_crypto_keystore`) so `citizenId` persists across sessions alongside an explicit keypair rotation button and an automatic keypair fallback for headless environments.
  - Replaced placeholder audit hashes in log and telemetry JSON exports with genuine ECDSA P-256 `signStructuredAuditDocument()` envelopes verifiable by `verifySignedPassportEnvelope()`.
  - Added live camera QR scanning (`jsqr` + `getUserMedia`) in the **"Verify Any Passport"** tab of `PrivacyPassportModal.tsx` with clean stream teardown on decode, tab change, or close.
- **Hardened App Lock (`src/lib/appLockCrypto.ts`, `App.tsx`, `PrivacyBeacon.tsx`, `types.ts`)**:
  - Removed the auto-unlocking simulated TouchID bypass, `virtual_ecc_` mock passkey auto-enrollment, and hardcoded default `'1234'` bypass PIN.
  - Implemented 100,000-iteration salted PBKDF2-SHA256 PIN hashing (`PBKDF2-SHA256$<salt>$<hash>`) with constant-time byte verification and real WebAuthn `allowCredentials` assertions.
- **Practical Daily Utility (`src/lib/redactedMediaExport.ts`, `GlassesHUD.tsx`, `App.tsx`, `GoogleMapsPrivacyRadar.tsx`)**:
  - Added canvas-composited, EXIF-stripped redacted PNG snapshot export (`canvas.toBlob`) and MediaRecorder WebM/MP4 video export (`canvas.captureStream(30)`) in `GlassesHUD.tsx` baking active censorship filters directly into output pixels.
  - Added continuous `navigator.geolocation.watchPosition()` background geofence monitoring in `App.tsx` with throttled persistence, automatic privacy escalation on perimeter entry, and Haversine nearest-zone distance badges in `GoogleMapsPrivacyRadar.tsx`.
- **Hardware & Backend Hardening (`esp32BeaconFirmware.ts`, `WebSerialProvisioner.tsx`, `PrivacyBeacon.tsx`, `server.ts`, `.env.example`)**:
  - Upgraded Web Bluetooth pairing (`startRealBleScan` / `runHandshakeSequence`) with `optionalServices` (`battery_service`, `device_information`, `0xFD70`, `0xFE69`), real characteristic reads, and `gattserverdisconnected` tracking.
  - Built an offline ESP32/nRF52 Arduino RFC-9402 beacon sketch and USB **Web Serial** provisioner (`WebSerialProvisioner.tsx`) writing beacon configurations over `115200` baud.
  - Added iframe-safe `helmet` security headers, `trust proxy`, `GET /api/health`, and optional live transactional email dispatch via `RESEND_API_KEY` + `OUTREACH_FROM_EMAIL` in `server.ts`.
  - Expanded test coverage with `tests/appLockCrypto.test.ts` and `tests/hardwareProvisioning.test.ts`.

---

## ✅ Milestone 10: Comprehensive Codebase Audit, Optimization, Alert Removal & Honest Capability Ledger

- **Surplus & Alert Cleanup**:
  - Replaced remaining `window.alert()` calls with non-blocking UI feedback and real outputs across `/src/components/PrivacyBeacon.tsx` (inline legal notice copy feedback), `/src/components/AudioLab.tsx` (inline scrambler sync status), and `/src/components/TechSpecs.tsx` (downloadable `.txt` signed SLA certificate export).
  - Updated `/src/App.tsx` Help Center FAQ copy to accurately document the hardened salted PBKDF2-SHA256 user-set Lock PIN and real WebAuthn passkeys (removing outdated references to `'1234'` and simulated Touch ID), and wired `clearIdentityKeyStore()` from `/src/lib/identityKeyStore.ts` into Factory Reset so IndexedDB identity keys purge cleanly alongside `localStorage`.
  - Removed duplicate lockfile `bun.lock` (`npm` / `package-lock.json` is the canonical toolchain).
- **UI & Server Integration Polish**:
  - Moved the **Floating Redacted Media Export Bar** (`Save Photo (No EXIF)` & `Record Redacted Video`) in `/src/components/GlassesHUD.tsx` to the shared viewport layer so one-tap EXIF-stripped photo & video capture works identically in both **Virtual NPU Emulator** and **Live Webcam** modes.
  - Wired `/src/components/TechOutreachHub.tsx` to `GET /api/health` on mount so operators see real server readiness (`Gemini AI: Connected/Missing`, `Email: Resend Live API / Local Queue Mode`) and genuine distinction between `SENT_RESEND` vs. `QUEUED_SIMULATION`.
- **Bundle Splitting & Caching Optimization**:
  - Added `build.rollupOptions.output.manualChunks` in `/vite.config.ts` (`vendor-react`, `vendor-motion`, `vendor-icons`, `vendor-charts`, `vendor-maps`) so core entry bundles stay lean and independently cacheable under Workbox PWA precaching.

---

## 🏢 Milestone 11: Public & Commercial Safe-Zone Launch Kit (`VenueComplianceStudio`)

- **Practical Public (B2C) & Venue (B2B) Deployment Studio (`/src/components/VenueComplianceStudio.tsx`, `/src/lib/venueCompliance.ts`)**:
  - Built a dedicated, lazy-loaded launch studio accessible from **Tech, Hardware & Guides → Safe Zone & Commercial Kit**, **Simple Citizen Mode** (`Safe Zone Kit` button), **OS Home Launcher**, and **`Ctrl+K` Global Search**.
  - Added **5 real-world sector deployment templates** grounded in `USE_CASES.md` and `COMPLIANCE.md`: *Public, Creator & Family Safe Card*, *School & Youth Safeguarding Gate*, *Design Studio & R&D Cleanroom*, *Clinic, Therapy & Patient Lounge*, and *Café, Gallery & Hospitality Venue*.
  - Added live **BLE Anchor Coverage & Dual-License Cost Calculator** comparing GNU GPLv3 Self-Hosted + `$49.99` Pebble beacons against the `$1,500` 10-Anchor Facility Pack + `$199/mo` Commercial OEM/Venue license using a 65% indoor attenuation link-budget margin.
  - Wired **one-click Live Shield Activation** (`Apply Zone to Active Shield`) updating `citizenState` (`privacyLevel`, `rangeMeters`, acoustic options, `activeGeofenceZoneName`, audit log entry) alongside instant **Preview Live Blur HUD** testing.
  - Built **ECDSA P-256 Signed Doorway Placard & Exports**: signs every venue config via `signStructuredAuditDocument()` (`RFC-9402-VENUE-SAFE-ZONE`), renders a scannable QR code compatible offline with `<PrivacyPassportModal />` (**Verify Any Passport**), renders a `1200×1600` printable PNG poster via offscreen `<canvas>`, prints cleanly via `window.print()`, and exports `.blurbubble-zone.json`, guest/staff `*-privacy-notice.md`, and shareable public/B2B pitch summaries.
  - Verified all logic and ECDSA round-trips in `/tests/venueCompliance.test.ts`.

---

## 🔐 Milestone 12: RFC-9402 Binary Protocol Workbench, W3C Decentralized Consent Passes, ZKM Enclave & ECDSA OEM SLAs

- **RFC-9402 Binary Wire Protocol Engine & Protocol/Silicon Workbench (`/src/lib/rfc9402WireProtocol.ts`, `/src/components/ProtocolSiliconLab.tsx`, `/src/components/TechSpecs.tsx`)**:
  - Built bit-accurate TypeScript wire encoders matching `/production_assets/firmware/nrf52840_beacon.cpp` and `draft-stuart-blurbubble-opt-out-03.txt`: **12-byte Compact Service Frame (`0xFE69`)**, **28-byte Extended Hardware AD Frame (`0xFD70` / Manufacturer ID `0x04BB`)**, live HMAC-SHA256 epoch token derivation (**300s Citizen** vs **90s Child-Tag HOTT** rotation + `BlurBubble_OptOut_*` Wi-Fi SSID), and bitwise **CRC-16/MODBUS (`0xA001`)** verification.
  - Added an interactive **Hex Frame Decoder & Tamper Verifier** plus one-click C-header byte array copy (`const uint8_t ...[]`) and direct sync into active `citizenState` privacy modes.
  - Built an interactive **nRF52840 / ESP32-C3 Silicon & Battery Link-Budget Calculator** (`CR2032 220mAh` vs `Pebble LiPo 150mAh`) computing duty-cycle μA draw, estimated longevity (hours/days/months), adaptive TX power (`-12 dBm` to `+10 dBm`), and 2.4 GHz boundary RSSI checked against the `-70 dBm` RFC draft compliance floor.
- **Zero-Knowledge 128-Landmark Biometric Commitment Enclave (`/src/lib/biometricCommitment.ts`, `/src/components/ProtocolSiliconLab.tsx`)**:
  - Implemented Patent Claim 6 local-only biometric commitment generation: scale-invariant L2 normalization of 128-dimension facial landmark vectors hashed via **10,000-iteration PBKDF2-SHA256** (`BB_ZKM_PBKDF2_V1`) with rotatable 16-byte BLE matching tags—never storing or transmitting raw facial pixels.
- **W3C Decentralized Consent Passes (`did:blur` Verifiable Credentials) (`/src/lib/w3cConsentDid.ts`, `/src/components/VenueComplianceStudio.tsx`, `/src/components/PrivacyPassportModal.tsx`)**:
  - Added Step 5 in `VenueComplianceStudio.tsx` to issue time-bounded, role-scoped ECDSA P-256 W3C Verifiable Credentials (`W3C-DID-CONSENT-VC`) with QR sharing and downloadable `.blurbubble-consent-vc.json` passes for whitelisted family photographers, school staff, caregivers, and accredited media.
  - Upgraded `PrivacyPassportModal.tsx` (**Verify Any Passport**) with live expiration enforcement (`CONSENT ACTIVE` / `EXPIRED` / `REJECTED`), issuer/subject `did:blur:...` inspection, and `RFC-9402-OEM-SLA` recognition.
- **Genuine ECDSA P-256 Enterprise OEM Compliance SLAs (`/src/components/TechSpecs.tsx`)**:
  - Upgraded **BigTech Portal → Compliance SLA Contract Signer** (`portalSubTab === 'sla_contract'`) from a random serial generator into real `signStructuredAuditDocument()` ECDSA P-256 envelopes (`RFC-9402-OEM-SLA`), exporting both verifiable `.blurbubble-sla.json` contracts and `.txt` certificates with audit timeline logging.
- **Verification**: Added `/tests/rfc9402WireProtocol.test.ts` and `/tests/w3cConsentAndZkm.test.ts`.

---

## 📱 Milestone 13: Capacitor Native BLE Shell, Live UART/GATT Verifier, Modular Lens & Commercial Pilot Funnel

- **Capacitor Native Shell & Dual-Platform BLE Bridge (`/capacitor.config.ts`, `/src/lib/nativeBleBridge.ts`)**:
  - Added typed Capacitor configuration (`appId: 'com.blurbubble.shield'`, `webDir: 'dist'`) aligned with iOS `BlurBubbleBleBridge.swift` (`CoreBluetooth`) and Android `BlurBubbleBleModule.kt` (`BluetoothLeAdvertiser`) for `0xFE69` / `0xFD70` (`0x04BB`) peripheral broadcasting.
  - Built runtime-aware native bridge detection (`detectMobileBleRuntime`, `startNativeBleBroadcast`, `stopNativeBleBroadcast`) plus live Web Bluetooth GATT peripheral probing (`probeNearbyBleRfc9402Device`) that reads standard Battery/Device Info characteristics and decodes `0xFE69` / `0xFD70` wire payloads in real time.
- **Live USB UART Stream Verifier & Pilot Firmware Presets (`/src/lib/rfc9402WireProtocol.ts`, `/src/components/WebSerialProvisioner.tsx`, `/src/components/ProtocolSiliconLab.tsx`)**:
  - Upgraded Web Serial provisioning with quick pilot node role presets, 4-second live UART RX telemetry capture (`BB_PING`), noisy-line hex extraction (`extractRfc9402HexFromSerialLine`), and instant CRC-16/MODBUS frame verification.
  - Added an interactive **Hardware Firmware Vector Self-Test** (`runDeterministicHardwareVectorSelfTest`) and **Mobile Capacitor + Live GATT Probe** card inside `ProtocolSiliconLab.tsx`.
- **Modularized TechSpecs & Buyer Journey Lens (`/src/components/TechSpecs.tsx`, `/src/components/techspecs/*`)**:
  - Split the monolithic 5,794-line `TechSpecs.tsx` into 7 focused lazy-loaded tab modules (`TimelineSpecsTab`, `DeveloperCodeTab`, `InvestorPitchTab`, `HardwareRfAudioTab`, `OemComplianceTab`, `BigTechPortalTab`, `CryptoVaultTab`) with clean inline `<canvas>` edge telemetry and a top-level **Journey Lens Switcher** (`All Views`, `Venues & Business`, `Protocol & Silicon`, `OEM & Investor`).
- **Commercial Anchor Pilot & Hardware Batch RFQ Funnel (`/src/components/VenueComplianceStudio.tsx`, `/src/lib/venueCompliance.ts`, `/server.ts`)**:
  - Added Step 6 in `VenueComplianceStudio.tsx` connected to `POST /api/venue/pilot-request` in `server.ts`, validating organization contacts, dispatching live quote confirmations via Resend when credentials exist, or returning downloadable `.rfq.md` and `.rfq.json` deployment packets locally with one-click navigation into the Silicon Bench.
- **Automated Hardware & Security Lifecycle Verification (`/tests/hardwareTestVectors.test.ts`, `/tests/appSecurityLifecycle.test.ts`)**:
  - Added dedicated test coverage for CRC-16/RFC-9402 firmware parity vectors, noisy UART frame extraction, Capacitor bridge fallback/native routing, PBKDF2-SHA256 PIN lock verification, AES-256-GCM backup recovery, and signed Safe-Zone + RFQ lifecycles.

---

## 🌐 Milestone 14: Public Distribution Pack, Deep-Link QR Verifier, Capacitor Plugins & PlatformIO Kit

- **URL Deep-Link QR Verification (`/src/lib/qrDeepLink.ts`, `/src/components/PrivacyPassportModal.tsx`, `/src/components/VenueComplianceStudio.tsx`, `/src/App.tsx`)**:
  - Upgraded Citizen Passports, Safe-Zone Doorway Placards, and W3C Consent Pass QRs to encode clickable `?verify=...` deep-link URLs readable by native phone cameras, automatically opening the offline ECDSA P-256 verifier on load while retaining backwards compatibility with raw JSON QR scans.
- **Public Legal Routes, Social SEO & PWA Shortcuts (`/index.html`, `/public/privacy.html`, `/public/robots.txt`, `/public/manifest.webmanifest`, `/src/components/PublicLegalModal.tsx`)**:
  - Added full OpenGraph/Twitter social share metadata, Schema.org `WebApplication` JSON-LD, standalone `/privacy.html` & `robots.txt` assets for app store submissions, PWA shortcuts (`?tab=safe_zone`, `/privacy.html`), and an in-app Privacy Policy & Terms modal (`#privacy` / `#terms`) alongside a native OS **Share App Link** button.
- **Capacitor Drop-In Native Plugins & OS Permissions (`/production_assets/mobile/capacitor/*`, `/package.json`)**:
  - Authored `BlurBubbleBleCapacitorPlugin.swift` (`CAPPlugin` / `CoreBluetooth`) and `BlurBubbleBleCapacitorPlugin.kt` (`@CapacitorPlugin` / `BluetoothLeAdvertiser`) matched to JS bridge names, plus Apple `Info.plist.fragment.xml`, `AndroidManifest.permissions.xml`, and `cap:sync`/`cap:ios`/`cap:android` npm scripts.
- **Live Readiness Check & Multi-Board PlatformIO Config (`/src/components/AppStoreLaunchModal.tsx`, `/src/data/esp32BeaconFirmware.ts`, `/src/components/WebSerialProvisioner.tsx`, `/server.ts`)**:
  - Extended `/api/health` (`mapsConfigured`, `appUrlConfigured`) and wired a live pre-flight launch readiness grid + Web Share button into `AppStoreLaunchModal.tsx`.
  - Added downloadable `platformio.ini` targeting `esp32c3`, `esp32dev`, and `nrf52840_dk`, removed duplicate `bun.lock`, and verified all paths with `/tests/publicDistribution.test.ts`.

---

## ⚡ Milestone 15: UX Streamlining, Motion-Tracking Face/Body Redaction, Viewport Hardening & Bundle Optimization

- **Streamlined Citizen Dashboard, Closeable Widgets & `Simulator Lab` Grouping (`/src/App.tsx`, `/src/components/SimpleCitizenShield.tsx`, `/src/components/app/AppNavigationHeader.tsx`)**:
  - Grouped engineering and RF/hardware simulation tabs behind a unified **Simulator Lab** toggle in the navigation header so everyday citizen workflows stay clean and accessible.
  - Added dismissible/collapsible dashboard widget controls (`SimpleCitizenShield.tsx`) and consolidated legacy `AiAcousticClassifier` / `PrivacyThreatMap` / `AiVisionCensorship` experiments into cohesive modules (`AudioLab`, `GlassesHeatmapTab`, `PhotoPrivacyRedactor`).
- **Real-Time Motion-Tracking Photo & Camera Face/Body Redaction (`/src/lib/liveVisionTracker.ts`, `/src/components/glasses/PhotoPrivacyRedactor.tsx`, `/src/components/glasses/GlassesWebcamTab.tsx`)**:
  - Upgraded on-device optical privacy protection so blur/redaction targets actively follow moving faces and full bodies across both uploaded photos and live webcam feeds, combining optical centroid tracking, Chromium `FaceDetector`, and full-body silhouette fallback without external model weights.
  - Fixed React state update timing inside `GlassesHUD.tsx` to eliminate cross-component `setState` during render.
- **Desktop & Mobile Viewport Clamping (`/src/components/app/AppNavigationHeader.tsx`, `/src/components/RadarSweepOverlay.tsx`, `/src/components/app/StatusBarTelemetryHud.tsx`, `/src/components/SimpleCitizenShield.tsx`, `/src/components/TechSpecs.tsx`, `/src/components/app/QuickActionsAndToasts.tsx`)**:
  - Clamped and aligned all desktop header dropdowns, HUD popovers, and quick-action panels cleanly inside viewport boundaries so menus never clip off PC or narrow screens.
- **Code Splitting, Dead-Code Pruning & Documentation Sync (`/vite.config.ts`, `/src/components/PrivacyBeacon.tsx`, `/src/components/GlassesHUD.tsx`, `/package.json`, `/*.md`)**:
  - Replaced object-map Rollup `manualChunks` in `/vite.config.ts` with path-based chunk splitting (`vendor-react`, `vendor-motion`, `vendor-icons`, `vendor-charts`, `vendor-maps`, `vendor-qr`) and synced `manifest.shortcuts` into `VitePWA`.
  - Converted 8 secondary `PrivacyBeacon` tabs/modals, 3 secondary `GlassesHUD` simulator tabs, `EncryptedBackupPanel`, and `RadarSweepOverlay` to `React.lazy()` + `<Suspense>`, and pruned unused exports (`BEACON_FEATURE_GROUPS`, `triggerHaptic`).
  - Synchronized version metadata (`2.4.0` / `v2.4`), compliance UUID references, FAQ disclosures, and roadmap documentation across `package.json`, `i18n.tsx`, `HelpCenterModal.tsx`, `README.md`, `AGENTS.md`, `COMPLIANCE.md`, `FREQUENTLY_ASKED_QUESTIONS.md`, and `LEARNING_PROJECT.md`.

---

## 📋 5. Chronological Feature Usage & Verification Matrix

| Step Order | Capability & Location | Practical How-To-Use |
| :--- | :--- | :--- |
| **1** | **Simple Citizen Shield & 1-Click Profiles** (`/src/components/SimpleCitizenShield.tsx`) | Open the app in **Simple Citizen Mode** to arm/pause protection with one button, pick lifestyle presets (`Transit`, `Cafe`, `Street`, `Ghost`, `Home`), toggle family tags, or complete the dismissible 10s quickstart wizard. |
| **2** | **Persistent ECDSA P-256 Keystore & QR Privacy Passport** (`/src/lib/identityKeyStore.ts`, `/src/components/PrivacyPassportModal.tsx`) | Open **Privacy Passport** (from Simple Mode, Tactical Mode, or `Ctrl+K`), export a verifiable JSON/QR opt-out pass, rotate your ECDSA keypair anytime, or switch to **Verify Any Passport** to scan a QR pass with your camera or paste JSON offline. |
| **3** | **PBKDF2 Lock PIN & WebAuthn Passkeys** (`/src/lib/appLockCrypto.ts`, `/src/App.tsx`, `/src/components/PrivacyBeacon.tsx`) | In Tactical Pro Mode security settings, enroll your device passkey (Touch ID / Face ID / Windows Hello) or define your personal Lock PIN (hashed via 100k-iteration PBKDF2-SHA256). Use **Factory Reset** to wipe all keys, hashes, and rules cleanly. |
| **4** | **Encrypted State Portability** (`/src/components/EncryptedBackupPanel.tsx`, `/src/lib/backupSchema.ts`) | Export an AES-256-GCM password-protected backup of your BlurBubble profile and restore it cleanly across browsers without any cloud account. |
| **5** | **Optical Redaction HUD & Zero-EXIF Photo/Video Export** (`/src/components/GlassesHUD.tsx`, `/src/lib/redactedMediaExport.ts`) | Switch to **Smart Glasses HUD**, test real webcam or Virtual NPU mode with Blur / Pixelate / Emoji / Magic Removal / Black Bar filters, and click **Save Photo (No EXIF)** or **Record Redacted Video** to export pixels with camera metadata stripped. |
| **6** | **Live Audio FFT Sampler & Acoustic Deflector** (`/src/components/AudioLab.tsx`) | Run a live 1.2s microphone spectrum check, calibrate voice-scrambling profiles, or adjust ultrasonic sweep controls. |
| **7** | **Continuous Geofence Auto-Shield** (`/src/App.tsx`, `/src/utils/geofence.ts`, `/src/components/GoogleMapsPrivacyRadar.tsx`) | Enable GPS geofencing on the Privacy Radar tab to automatically escalate privacy strictness when entering defined perimeters via `watchPosition()` + Haversine checks. |
| **8** | **Real Web Bluetooth GATT + Web Serial ESP32 Provisioning** (`/src/components/PrivacyBeacon.tsx`, `/src/components/WebSerialProvisioner.tsx`, `/src/data/esp32BeaconFirmware.ts`) | Pair nearby BLE peripherals (`navigator.bluetooth`), read standard Battery/Device Info characteristics, or flash RFC-9402 beacon configuration directly over USB to an ESP32/nRF52 microcontroller at `115200` baud. |
| **9** | **Signed Audit Exports & Server Outreach API** (`/src/components/PrivacyBeacon.tsx`, `/src/components/TechOutreachHub.tsx`, `/server.ts`) | Export detection & telemetry logs wrapped in verifiable ECDSA P-256 envelopes, or draft Gemini outreach pitches & dispatch live emails when `GEMINI_API_KEY` and `RESEND_API_KEY` + `OUTREACH_FROM_EMAIL` are configured. |
| **10** | **Safe-Zone & Commercial Launch Kit** (`/src/components/VenueComplianceStudio.tsx`, `/src/lib/venueCompliance.ts`) | Open **Safe Zone Kit** from Simple Mode or Tech Specs, pick a public or commercial sector template, estimate anchor coverage & pricing, apply it live to your shield, and download signed doorway PNG posters, `.blurbubble-zone.json` verifier configs, or Markdown guest privacy notices. |
| **11** | **RFC-9402 Binary Protocol & Silicon Workbench** (`/src/components/ProtocolSiliconLab.tsx`, `/src/lib/rfc9402WireProtocol.ts`) | Open **Tech, Hardware & Guides → Crypto Vault**, inspect/forge live `0xFE69` (12B) & `0xFD70` (28B) hex packets with CRC-16/MODBUS checksum validation, decode pasted beacon hex frames, or model `nRF52840`/`CR2032` battery life & `-70 dBm` range margins. |
| **12** | **ZKM 128-Landmark Biometric Enclave** (`/src/lib/biometricCommitment.ts`, `/src/components/ProtocolSiliconLab.tsx`) | Inside **Protocol & Silicon Workbench**, generate a normalized 128-dimension facial landmark vector hashed via 10,000-iteration PBKDF2-SHA256 (`BB_ZKM_PBKDF2_V1`) to bind rotatable 16-byte BLE privacy tags without leaving pixel data on disk. |
| **13** | **W3C `did:blur` Consent Passes & ECDSA OEM SLAs** (`/src/lib/w3cConsentDid.ts`, `/src/components/VenueComplianceStudio.tsx`, `/src/components/techspecs/BigTechPortalTab.tsx`) | In **Safe Zone Kit** Step 5, issue time-limited ECDSA-signed W3C Consent QR/JSON passes for authorized photographers; in **BigTech Portal → SLA Contract**, seal verifiable `.blurbubble-sla.json` compliance contracts and verify both offline in **Privacy Passport → Verify Any Passport**. |
| **14** | **Capacitor Native Shell & Live BLE GATT Scanner** (`/capacitor.config.ts`, `/src/lib/nativeBleBridge.ts`, `/src/components/ProtocolSiliconLab.tsx`) | Inspect native iOS/Android peripheral broadcast readiness, scan nearby BLE beacons via Web Bluetooth GATT to read battery/info and live `0xFE69`/`0xFD70` frames, or copy Capacitor sync steps for iOS/Android builds. |
| **15** | **USB Serial Pilot Presets, Live UART Verifier & Journey Lens** (`/src/components/WebSerialProvisioner.tsx`, `/src/components/TechSpecs.tsx`) | Provision citizen/venue/entrance ESP32 beacons over USB with 4s live UART RX hex decoding and CRC verification, and filter Technical Specs views via the top **Journey Lens Switcher** (`Venues & Business`, `Protocol & Silicon`, `OEM & Investor`). |
| **16** | **Commercial Hardware Pilot & Batch RFQ Funnel** (`/src/components/VenueComplianceStudio.tsx`, `/server.ts`) | Complete **Safe Zone Kit → Step 6**, validate organization quote details against `/api/venue/pilot-request`, and email or download signed `.rfq.md` / `.rfq.json` anchor deployment packages. |
| **17** | **Public Deep-Link QR Verification (`?verify=...`)** (`/src/lib/qrDeepLink.ts`, `/src/components/PrivacyPassportModal.tsx`, `/src/App.tsx`) | Scan any Citizen Passport, Doorway Placard, or W3C Consent Pass QR code with a native phone camera (or click **Copy Verify Link**) to open BlurBubble directly into offline ECDSA signature verification. |
| **18** | **Public Legal Routes, Live Launch Audit & Web Share** (`/public/privacy.html`, `/src/components/PublicLegalModal.tsx`, `/src/components/AppStoreLaunchModal.tsx`) | Open footer links (`#privacy`, `#terms`, `/privacy.html`) or the **Launch & PWA Readiness** modal to verify live HTTPS, API key status, install PWA shortcuts, or share the public link. |
| **19** | **Capacitor Native Plugins & Multi-Board PlatformIO Kit** (`/production_assets/mobile/capacitor/*`, `/src/components/WebSerialProvisioner.tsx`) | Drop ready-made Swift/Kotlin BLE plugins plus `Info.plist`/`AndroidManifest` permissions into `cap:ios`/`cap:android`, or download `platformio.ini` to flash ESP32-C3 / nRF52840 beacons directly. |
| **20** | **Motion-Tracking Photo/Camera Redactor & Simulator Lab Toggle** (`/src/lib/liveVisionTracker.ts`, `/src/components/glasses/PhotoPrivacyRedactor.tsx`, `/src/components/app/AppNavigationHeader.tsx`) | Upload photos or stream live camera video with face & full-body blur tracking that follows movement across frames, and toggle engineering RF tabs cleanly via **Simulator Lab**. |

---

## 🚧 6. Suggestions Not Implemented Yet / Restricted Future Roadmap (With Reasons)

These capabilities were analyzed during engineering reviews and **intentionally withheld or kept as architectural reference artifacts** because web browser sandboxes, OS permissions, hardware physics, or external API dependencies prevent safe or genuine pure-browser execution today. Each item is ready for future native/hardware phases:

1. **Direct Browser BLE GATT Peripheral Advertising (Acting as a Physical Beacon Directly from a Web Tab)**
   * **Why Not Implemented in Browser**: Web Bluetooth (`navigator.bluetooth`) supports *Central/Scanner/GATT Client* roles only—browsers do not expose a Peripheral/Advertising API to broadcast custom BLE manufacturer/service frames (`0xFD70` / `0xFE69`) from a web page.
   * **Current Workaround & Future Path**: Solved today for desktop Chromium users via `/src/components/WebSerialProvisioner.tsx` + Arduino firmware (`/src/data/esp32BeaconFirmware.ts`) flashing real ESP32/nRF52 hardware over USB. Full phone-native advertising requires wrapping the app in **Capacitor / React Native** using iOS `CoreBluetooth` (`CBPeripheralManager`) and Android `BluetoothLeAdvertiser`.

2. **Background OS-Level Continuous BLE Scanning & Raw Hardware MAC Inspection**
   * **Why Not Implemented in Browser**: Browsers randomize/hide device Bluetooth MAC addresses for anti-fingerprinting privacy and suspend background JavaScript timers/scans when tabs lose focus or screens lock.
   * **Future Path**: Implement as a native iOS/Android foreground service in a Capacitor/Native shell with explicit OS Bluetooth background permissions (`NSBluetoothAlwaysUsageDescription`, `BLUETOOTH_SCAN`).

3. **System-Wide Camera ISP / OS Frame Interception Before Third-Party Apps Save Photos**
   * **Why Not Implemented in Browser**: A web app can only process its own `getUserMedia` camera stream—it has no permission or kernel access to intercept frames captured by another user's phone, smart glasses, or native OS camera pipeline.
   * **Current Reference & Future Path**: Architectural C++ Binder hook preserved in `/src/hardware_reference/android_camera_hal3_hook.cpp` and `/production_assets/` for future OEM/AOSP firmware partnerships and smart-glasses SDK agreements.

4. **Physical Ultrasonic Jamming Above 22 kHz & NIR / Liquid Crystal Glasses Shutter Control**
   * **Why Not Implemented in Browser**: Consumer laptop/phone speakers physically roll off around 20–22 kHz and cannot emit true 24–25.5 kHz high-SPL ultrasonic interference; browsers also lack hardware GPIO to drive ±12V LCD shutters or IR photodetectors.
   * **Current Reference & Future Path**: Embedded microcontroller implementations preserved in `/src/hardware_reference/ultrasonic_speech_jammer.c` and `/src/hardware_reference/liquid_crystal_shutter.ino` for dedicated wearable pocket/eyewear PCBs (`/src/hardware_reference/pcb_design_and_bom.md`).

5. **Web NFC (`NDEFReader`) Tap-to-Share Privacy Passes**
   * **Why Not Implemented Yet**: Web NFC is currently unsupported on iOS Safari, Firefox, and all desktop browsers (Android Chrome only), creating broken experiences for most users.
   * **Future Path**: Can be added later as an Android Chrome progressive-enhancement card beside QR Passport sharing or via native CoreNFC / Android `NfcAdapter`.

6. **Automated Live Takedown Submissions to Third-Party Social & Data Broker Platforms**
   * **Why Not Implemented Yet**: Platforms (YouTube, Instagram, TikTok, Spotify, background search brokers) do not offer unauthenticated public APIs for automated takedown filings; doing so requires verified OAuth partnerships, domain reputation, and formal legal portal integrations.
   * **Current Workaround & Future Path**: Today, BlurBubble drafts GDPR Art. 17 / CCPA notices, lets users copy demand summaries safely, and routes optional partnership pitches through `/server.ts` + Resend when credentials are configured.

7. **Cross-Device Encrypted Vault Sync & Shared Multi-User Accounts**
   * **Why Not Implemented Yet**: Intentionally kept 100% offline/local-first (`localStorage` + IndexedDB Web Crypto) per `/AGENTS.md` architecture rules to uphold strict zero-server PII guarantees.
   * **Future Path**: Can be added cleanly as end-to-end encrypted backup sync using Firebase Auth + Firestore if cloud sync or multi-device profiles are explicitly requested.

8. **Self-Hosted Offline Neural Face Mesh (TensorFlow.js / MediaPipe WASM Weights)**
   * **Why Not Implemented Directly in Precache Bundle**: Bundling multi-megabyte neural model weights inside Vite assets would push the PWA Workbox precache beyond the `5 MiB` mobile-friendly offline shell ceiling.
   * **Current Workaround & Future Path**: Uses browser-native Chromium `FaceDetector` + offline Integral-Image HSL/Haar tracker with zero external weight bloat; optional self-hosted on-demand WASM caching can be added if users opt into a heavyweight offline AI model pack.

9. **Live Email Dispatch & Map Tiles Out-of-the-Box Without Deployment Secrets**
   * **Why Conditional on Secrets**: Resend email delivery (`RESEND_API_KEY` + `OUTREACH_FROM_EMAIL`) and interactive Google Maps tiles (`GOOGLE_MAPS_PLATFORM_KEY`) require runtime credentials to prevent unauthorized abuse; `/api/health` surfaces their live status transparently so simulated queues never masquerade as live emails.

---

## 🧩 Milestone 16: Modular Server Architecture, Entry-Bundle Diet, UI Hook Extraction & End-to-End Test Matrix

- **Modular Express Backend (`/server/*`, `/server.ts`)**:
  - Decomposed the monolithic `server.ts` into a 30-line dev/prod bootstrapper backed by `/server/app.ts` (`createApiApp`), `/server/lib/serverHelpers.ts`, `/server/middleware/rateLimiter.ts`, and four dedicated route modules (`geminiRoutes.ts`, `outreachRoutes.ts`, `automationRoutes.ts`, `venueRoutes.ts`), preserving all endpoints, `helmet` headers, `trust proxy`, `Retry-After` `429` limits, and `503` fail-closed key guards.
- **First-Paint Entry Bundle Shrinkage (`/src/App.tsx`, `/src/hooks/useAppAutomation.ts`, `/src/components/app/*`)**:
  - Extracted background geofencing, ECDSA key rotation, Wi-Fi SSID automation, and reactive schedule evaluation into `/src/hooks/useAppAutomation.ts`, deferred `NDAGatekeeper`, `SecurityAndStatusModals`, `LazySearchOverlay`, `VoiceCommandController`, and StatusBar popovers (`ShieldContextMenuPopover`, `ShieldTelemetryTooltipPopover`) behind `React.lazy()`, and split light-weight `/src/data/appViewGroups.ts` from `appNavigation.tsx`.
  - Reduced initial entry chunk `index-*.js` from `421.56 kB` (`79.75 kB` gzip) down to `310.17 kB` (`61.62 kB` gzip) — over **26%** lighter at first paint.
- **Oversized UI Module Decomposition**:
  - **Safe-Zone Studio (`/src/components/VenueComplianceStudio.tsx`)**: Extracted `/src/lib/venuePlacardCanvas.ts`, `/src/components/venue/VenueW3CConsentPanel.tsx`, and `/src/components/venue/VenuePilotRfqPanel.tsx`.
  - **Optical Redactor & Glasses HUD (`/src/components/GlassesHUD.tsx`, `/src/components/glasses/GlassesWebcamTab.tsx`)**: Extracted `/src/hooks/useGlassesScannerAndQr.ts`, `/src/hooks/useRedactedMediaRecorder.ts`, and `/src/components/glasses/GlassesWebcamInspector.tsx`.
- **Full-Stack & Browser Testing (`/tests/serverApi.test.ts`, `/tests/uiComponents.test.ts`, `/playwright.config.ts`, `/e2e/blurbubble.spec.ts`)**:
  - Added live HTTP integration tests against `createApiApp()` (`/api/health` non-leakage, JSON 404, pilot RFQ clamping/validation, outreach validation, Gemini `413`/`503` guards, and `429 Retry-After` rate limiting), expanded SSR accessibility/component assertions to **50 / 50** passing unit/API/UI tests across 12 suites, removed leftover runtime `console.log` calls in `vocalScramblerAudio.ts`, and added Playwright E2E coverage (`npm run test:e2e`).

---

## 🧭 7. Original Vision Adherence & Codebase Health Audit

Verified across `/src/`, `/server/`, `/server.ts`, `/tests/`, `/e2e/`, and `/public/`:
* **Identity & Aesthetic**: Strictly preserves the `slate-950` / `emerald-400` tactical slate design system, `lucide-react` icon exclusivity, and Framer Motion (`motion/react`) responsiveness wrapped in `<MotionConfig reducedMotion="user">`.
* **Bundle, Dependency & Offline Optimization**: Workbox initial PWA precache stays under `4 MiB`, initial entry bundle sits at `~310 kB` (`~61.6 kB` gzip), heavy lazy chunks (`jspdf`, `html2canvas`, `purify`, `vendor-charts`, `vendor-maps`) load strictly on demand, and optical tracking runs 100% on-device with zero external CDN ML weights.
* **Modular Architecture**: Decomposed oversized backend routes (`/server/routes/*`) and oversized UI containers (`VenueComplianceStudio`, `GlassesHUD`, `GlassesWebcamTab`, `StatusBarTelemetryHud`, `App.tsx`) into focused hooks and sub-components.
* **Architecture Purity & Verification**: Zero orphaned `.ts`/`.tsx` modules inside `/src/`, zero `window.alert`/`window.open` popups, zero runtime debug `console.log` statements inside `src/`, zero hardcoded Lock PINs or mock passkey auto-unlocks, zero unrequested server-side databases, and **50 / 50** passing unit, HTTP API integration, and SSR UI tests across 12 `/tests/*.test.ts` suites (`npm test`) plus Playwright E2E specs (`npm run test:e2e`).

---

## 🚀 Milestone 17: v2.6.0 Modularization, `BB-BLE-v1` Open Protocol Kit, Street Mission Tools & Author Alignment (`Paul Stuart`)

- **Core Mission & Author Reconciliation**: Confirmed **Paul Stuart** as canonical author across standard drafts (`draft-stuart-blurbubble-opt-out-03.txt` marked superseded/non-IETF), cross-linked dual app licensing (**GNU GPLv3 / Commercial OEM**) with the open wire protocol (**Apache-2.0 WITH RAND-Zero Patent Pledge**), and aligned `README.md`, `package.json`, and `docs/ROADMAP_AND_BLINDSPOTS.md` to `v2.6.0`.
- **OEM Protocol Hub & Reference SDKs (`production_assets/sdk/*`, `OemProtocolHubPanel.tsx`, `bbConformanceSuite.ts`)**: Shipped honest `BB-BLE-v1` 1-page open spec, RAND-Zero patent pledge, zero-allocation **C99 / Swift / Kotlin / Rust** decoders, live 10-vector conformance test harness (`conformance-vectors.json`), and filterable Threat Model & Abuse-Mitigation matrix.
- **Hardware PoC Push (`esp32_c3_beacon.ino`, `TWO_DEVICE_POC_GUIDE.md`, `hardwareFieldTest.ts`, `HardwareReceiverBenchPanel.tsx`)**: Added ready-to-flash ESP32-C3 SuperMini BLE beacon firmware with `BB_TX_HEX=` serial verification, consolidated Capacitor plugins into `production_assets/capacitor/`, added live two-tab/serial **Two-Device Receiver Mode** enforcing the `-70 dBm` gate, and added a real **Field-Test Benchmark Logger** with CSV/JSON export.
- **Honest Upload Discovery & Takedowns (`server/routes/discoveryRoutes.ts`, `uploadDiscovery.ts`, `UploadDiscoveryPanel.tsx`)**: Added SSRF-hardened `/api/discovery/*` public URL metadata checks (explicitly flagging walled-garden platforms to use official reporting forms), local 64-bit dHash perceptual frame matching, and GDPR/UK/BIPA/platform takedown drafting & status tracking.
- **User-Chosen Storage & Encrypted Backups (`encryptedBackup.ts`, `StorageChoicePanel.tsx`)**: Added 3-mode storage preference (Local Default / **AES-256-GCM + PBKDF2 150k** `.bbvault.json` portable backup & restore / Opt-In Cloud Readiness Matrix) wired cleanly into **Street Shield Mission Tools** inside `SimpleCitizenShield.tsx`.
- **Redundancy Purge & Google Maps Live Integration**: Removed orphaned `GpuShaderCore.tsx`, superseded static `public/robots.txt` & `public/sitemap.xml` (replaced by dynamic `APP_URL`-aware Express routes), and enabled live Google Maps Platform radar & safe-zone routing (`VITE_GOOGLE_MAPS_API_KEY`). Every `src/` and `server/` module sits under `1,000` lines with `0` `as any` casts.
