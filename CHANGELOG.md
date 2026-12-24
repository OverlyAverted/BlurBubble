# Changelog

All notable changes to **BlurBubble (Stop Recording Me)** are documented here. The project follows [Semantic Versioning](https://semver.org/).

## [2.6.0] — 2026-12-21

Flagship local-first release unifying consumer photo/video/voice redaction, batch exports, PWA Share Sheet intake, and Capacitor native BLE scaffolds—while aggressively pruning mock-only simulator clutter.

### Added
- **Batch Photo Queue & Pure-TS ZIP Exporter**: Process multiple images offline, deduplicate filenames safely, strip EXIF metadata, embed C2PA-format provenance manifests, and download a CRC-32 verified STORE-mode ZIP archive (`src/lib/zipExporter.ts`, `BatchPhotoQueueStrip.tsx`, `useBatchPhotoQueue.ts`).
- **Multi-Person Tracking & Opt-In Face Whitelist**: Persistent `Subject A/B/C` tracking IDs across motion and short dropouts with local `localStorage` opt-in whitelist matching and selective **Keep Visible** controls (`src/lib/multiPersonWhitelist.ts`, `SubjectWhitelistBar.tsx`).
- **On-Device Voice Redaction**: Real-time Web Audio voice anonymization supporting formant `pitch_shift` (default), `vocoder`, `mute`, and `original` monitoring with RMS level metering (`src/lib/audioAnonymizer.ts`, `AudioAnonymizerControls.tsx`).
- **Installable Mobile PWA & OS Share Sheet**: `PWAInstallButton` in header, `OfflineIndicator` banner, Workbox `importScripts` integration for `public/sw-share-target.js`, and Web Share Target (`POST /share-target`) with immediate CacheStorage cleanup after intake.
- **Capacitor Native Wrapper Scaffolds**: `capacitor.config.ts` (`appId: com.blurbubble.shield`) plus ready-to-drop iOS Swift and Android Kotlin `BlurBubbleBleBridge` **TX+RX** plugins (`BB-BLE-v1`, UUIDs `0xFE69` / `0xFD70` / `0x04BB`, CRC-16, `-70 dBm` gate, 10s TTL).
- **Open `BB-BLE-v1` Reference SDK & Public-Launch Suite**: Zero-allocation C99/Swift/Kotlin/Rust decoders, C99/Swift/Kotlin receiver state machines, AoA/UWB spatial face-to-beacon matcher (`spatial-vectors.json`), live RX → Redactor bridge, SSRF-hardened URL discovery + takedown drafts, encrypted `.bbvault.json` local backup, pilot ES256 trust-list API (`/.well-known/blurbubble-trust-list.json`), fuzz/throughput benchmarks (`~50 ns/frame` C99), CMake/SwiftPM/Gradle packaging, CSV/JSON field-test analyzer, and root `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, and issue/PR templates.
- **Release Readiness Docs**: Updated `README.md` with honest Vision vs. Reality boundaries and dual licensing (Apache-2.0+RAND-Zero for `BB-BLE-v1`, GPLv3 for consumer PWA, Commercial for OEM), plus `docs/RELEASE_CHECKLIST.md` and `docs/PUBLIC_REPO_CHECKLIST.md`.

### Changed
- **Single-Source Versioning**: Standardized `package.json` and `src/lib/appVersion.ts` to `2.6.0` (`v2.6.0` / `v2.6`), added manual Rollup vendor chunks for muxers and MediaPipe, and consolidated to a single `package-lock.json` lockfile (removed `bun.lock`).
- **Social Launch Banners**: Added 16:9 dark preview banner (`/public/og-banner-dark.jpg`, wired into `index.html`) and light press-kit variant (`/public/og-banner-light.jpg`).
- **Dynamic `APP_URL` SEO & Gzip Compression**: Added zero-dependency `server/lib/seoMeta.ts` to inject absolute `canonical`, `og:url`, `og:image`, and `twitter:image` tags when `APP_URL` is configured (relative fallback locally), serve `/robots.txt` and `/sitemap.xml` dynamically, and gzip-stream built `.js/.css/.svg/.json/.webmanifest/.wasm/.tflite` assets (`>1 KB`) with immutable caching for `.wasm`/`.tflite`.
- **Full Component Modularization**: Split all 11 oversized UI modules (`>1,000` lines — `PhotoPrivacyRedactor`, `GoogleMapsPrivacyRadar`, `App.tsx`, `SimpleCitizenShield`, `BeaconOverviewTab`, `PrivacyPassportModal`, `OemComplianceTab`, `AudioLab`, `BeaconSettingsTab`, `BeaconFacesTab`, and `BeaconConnectivityAndLockTabs`) into focused sub-components and hooks while preserving DOM IDs, props, exports, and local storage schemas.
- **Type Safety**: Removed remaining `as any` casts across refactored modules, `src/lib/webgpuRedactor.ts`, and `src/hooks/useLiveBeaconPeer.ts` in favor of explicit TypeScript interfaces.
- **CI Release Guard**: Added version/manifest alignment verification to `.github/workflows/ci.yml` alongside `npm ci`, type check, unit/API/SSR tests, production build, and Playwright E2E.

### Removed
- Deleted `bun.lock` to standardize exclusively on `package-lock.json` / `npm ci`.
- Deleted 12 mock-only/orphaned simulator modules and legacy Apple Maps radar stub to pare BlurBubble down to a lean, credible consumer + OEM core.

---

## [2.5.0] — Prior Milestone

Edge-tech upgrade introducing offline on-device vision, hardware-accelerated media pipelines, cryptographic provenance, and live peer beacon testing.

### Added
- Offline **MediaPipe BlazeFace WASM** vision tracking bundled locally under `public/models/vision/`.
- **WebGPU** compute/shader redaction engine with automatic Canvas2D fallback plus **OffscreenCanvas** worker offloading.
- **WebCodecs** hardware-accelerated MP4/WebM export using `mp4-muxer` and `webm-muxer`.
- Self-signed **C2PA-format ES256 provenance** embedding for exported PNG/MP4 media alongside EXIF stripping.
- Real **WebRTC / WebSocket** live peer beacon handshake testing (`/ws/beacon-signal`).
- Expanded unit, crypto, wire-protocol, API, and SSR test coverage plus Playwright end-to-end specs.
