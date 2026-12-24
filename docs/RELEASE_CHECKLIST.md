# BlurBubble v2.6.0 — Release Checklist & Store Submission Kit

Phased release tracker for shipping the **free GPLv3 consumer Web PWA** first, followed by **staged Google Play & Apple App Store releases** and **paid commercial OEM licensing pilots**.

> **Rollout Pace**: Recommended default **6-week phased rollout** with explicit Go/No-Go gates between phases.

---

## 1. Phase Gate Tracker

### Phase 0 — Pre-Flight Hardening (Week 1)
- [x] Standardize version to `v2.6.0` across `package.json` and `src/lib/appVersion.ts`
- [x] Consolidate to single `package-lock.json` lockfile (removed `bun.lock`) and standardize CI on `npm ci`
- [x] Rewrite `README.md` to reflect real v2.6.0 features, dual GPLv3/OEM licensing, and honest BLE/C2PA scope boundaries
- [x] Publish `CHANGELOG.md` summarizing v2.6.0 and v2.5.0
- [x] Update `public/privacy.html` to cover voice redaction, batch ZIP processing, and Share Sheet cache cleanup
- [x] Enrich `index.html` OpenGraph/Twitter image metadata and `WebApplication` JSON-LD (`softwareVersion`, `license`, `isAccessibleForFree`)
- [x] Generate widescreen social launch banners (`/public/og-banner-dark.jpg` wired into `index.html` and `/public/og-banner-light.jpg` press-kit variant)
- [x] Implement dynamic `APP_URL` SEO injection (`canonical`, `og:url`, `og:image`, `twitter:image`, `/robots.txt`, `/sitemap.xml`) with local relative fallback and zero-dep gzip serving (`server/lib/seoMeta.ts`)
- [x] Modularize all 11 oversized components (`>1,000` lines) into focused sub-components/hooks with zero `as any` casts
- [x] Add automated version/manifest sync check to `.github/workflows/ci.yml`
- [x] **Chromium E2E Suite Verified**: Installed Playwright Chromium (`161.0.8219.4`) and ran `npm run test:e2e` — **8/8 passed** in 13.1s (`e2e/blurbubble.spec.ts`)
- [ ] **External**: Set `APP_URL` environment variable on production host once final DNS domain is bound (`docs/STORE_SIGNING_AND_CREDENTIALS.md`)
- [ ] **External**: Decide whether commercial OEM pricing shows indicative tiers or stays "Request Quote" only
- [ ] **External**: Optionally configure `RESEND_API_KEY` + `OUTREACH_FROM_EMAIL` (and `GOOGLE_MAPS_PLATFORM_KEY` if live maps tiles are desired at launch); otherwise keep local download fallback copy honest

### Phase 1 — Closed Beta & OEM Preview (Week 2)
- [ ] Recruit 25–50 privacy-community beta testers (Chrome/Edge Desktop, Chrome Android, Safari iOS)
- [ ] Verify offline airplane-mode reload after first visit on both Android and iOS
- [ ] Verify Android OS Share Sheet intake (`POST /share-target` → temporary CacheStorage cleared immediately)
- [ ] Verify Demo Photo → Batch ZIP → `Keep Visible` selective blur → Voice Redaction → EXIF-stripped C2PA export on real mobile devices
- [ ] Send OEM Technical Preview packet (live PWA link, `docs/TECHNICAL_WHITE_PAPER.md`, `production_assets/sdk/`, `BB-BLE-v1` conformance vectors — only include legal/IP drafts under NDA after counsel review) to 5–10 target teams
- [ ] Tag `v2.6.0-rc1` after fixing any P0/P1 device bugs

### Phase 2 — Public Web PWA Launch (Week 3)
- [ ] Verify `/api/health` returns `200 OK` on production host
- [ ] Verify `/models/vision/wasm/vision_wasm_internal.wasm` returns `Content-Type: application/wasm`
- [ ] Verify `/manifest.webmanifest` and `/sw-share-target.js` return `200 OK`
- [ ] Verify zero outbound third-party tracking/analytics requests in browser Network tab
- [ ] Tag and publish GitHub Release `v2.6.0` using `CHANGELOG.md`
- [ ] Publish staggered privacy-community launch notes (include 45s screen capture showing offline redaction + batch ZIP + voice masking + C2PA verification)
- [ ] Publish smart-glasses OEM reference brief & commercial licensing inquiry path

### Phase 3 — Native Store Packaging & Internal Testing (Weeks 4–5)
- [ ] **Requires macOS + Xcode (iOS)** and **Android Studio (Android)**
- [ ] Install `@capacitor/core @capacitor/cli @capacitor/ios @capacitor/android`
- [ ] Run `npm run build && npx cap add ios && npx cap add android && npx cap sync`
- [ ] Drop native `BlurBubbleBleCapacitorPlugin.swift` and `BlurBubbleBleCapacitorPlugin.kt` from `production_assets/capacitor/` and add plist/manifest permission strings
- [ ] Verify real physical BLE peripheral advertising (`0xFE69` / `0xFD70` / `0x04BB`) between two devices
- [ ] Submit Android build to Google Play **Internal Testing → Closed Testing**
- [ ] Submit iOS build to Apple **TestFlight**

### Phase 4 — Staged Store Rollout & OEM Conversion (Week 6+)
- [ ] Roll out Google Play & App Store builds progressively: **10% → 50% → 100%** (5–7 days)
- [ ] Hold rollout immediately if crash-free sessions dip below **99.5%** or permission regressions appear
- [ ] Follow up with OEM preview teams for 30–90 day paid pilot scopes (firmware SDK, CA-backed C2PA trust-list enrollment, compliance SLA)
- [ ] Ship `v2.6.1` stabilization patch within 14 days if needed

---

## 2. Copy-Ready Store Submission Metadata

### Short Title / Subtitle
- **App Name**: `BlurBubble — Privacy Shield`
- **Subtitle (iOS, max 30 chars)**: `Offline Face & Voice Redactor`
- **Short Description (Play, max 80 chars)**: `Zero-upload offline face blur, voice masking, batch ZIP & BB-BLE-v1 BLE shield.`

### Store Description (Consumer + OEM Honest Copy)
> Protect bystanders, children, and sensitive spaces before you share. BlurBubble runs 100% locally on your device—with zero accounts, zero cloud uploads, and zero tracking.
>
> • On-Device Face & Body Redaction: Offline WASM face tracking with Pixelate, Blur, Emoji, Black Bar, and background-inpaint modes.
> • Batch Photo Queue & Selective Keep-Visible: Redact multiple images at once, keep opted-in subjects visible locally, and export EXIF-stripped photos as a CRC-32 verified ZIP archive.
> • On-Device Voice Redaction: Formant pitch-shifting, vocoder, and mute modes processed locally via Web Audio.
> • Verifiable Privacy Passports & C2PA Manifests: Local ECDSA P-256 QR passports and self-signed ES256 provenance metadata verifying edits.
> • BB-BLE-v1 BLE Opt-Out Bridge: Companion native BLE TX+RX plugin (0xFE69 / 0xFD70) and live peer testing tools for smart-glasses evaluators and privacy venues.
>
> Built under GNU GPLv3 for individuals; commercial/OEM licensing available for proprietary hardware integration.

### App Privacy / Data Safety Declarations
- **Apple App Privacy Label**: `Data Not Collected` (no account, no analytics SDK, no ad identifiers, all keys stored locally on device).
- **Google Play Data Safety**:
  - Data collected: **None**
  - Data shared with third parties: **None**
  - Encrypted in transit: Optional user-triggered HTTPS endpoints only (core app works 100% offline).
  - Deletion mechanism: Built-in **Factory Reset** clears all local keys, preferences, and whitelists immediately.

### App Store / Play Store Reviewer Notes
> BlurBubble works 100% offline with no login or account required.
> 1. To test photo redaction without granting camera access, open the Camera / Redactor tab and tap **Demo Photo** to run offline face detection, selective "Keep Visible" toggling, and EXIF-stripped PNG/ZIP export.
> 2. Camera, microphone, location, and Bluetooth permissions are requested only when the user explicitly activates live redaction, voice masking, geofenced Safe Zones, or BLE beacon advertising.
> 3. No captured frames, audio buffers, or cryptographic private keys leave the device.
> 4. Optional "Simulator Lab" views clearly label simulated RF/network visualizers for educational and hardware-evaluation purposes.

---

## 3. Rollback & Incident Response

| Incident | Immediate Mitigation | Recovery |
| :--- | :--- | :--- |
| **Broken Web PWA build** | Redeploy previous immutable tag (`dist/` + `server.cjs`). Service worker (`autoUpdate`) refreshes clients on next navigation. | Verify `/api/health`, publish brief release note if hard cache reload is needed, patch forward. |
| **Live WebSocket signaling fault** | Disable optional `/ws/beacon-signal` relay at proxy/server level. | 100% of on-device redaction, ZIP export, C2PA signing, and local shield tools keep working offline. |
| **Mobile store crash or permission bug** | Halt staged rollout immediately (10% or 50%) in Play Console / App Store Connect. | Direct affected users to the web PWA temporarily; submit expedited `v2.6.1` fix. |
| **Security or privacy vulnerability** | Acknowledge receipt within 48 hours via `overly.averted@icloud.com`. | Patch privately, verify with regression tests, ship advisory & updated release tag. |
