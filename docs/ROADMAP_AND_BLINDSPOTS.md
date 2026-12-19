# BlurBubble — Implementation Plan, Environment Limits, Tech Scan & Blind Spots

This document tracks the 5-gap execution pass, what was applied directly in the repository, what genuinely cannot be executed inside this browser/container sandbox, relevant modern technologies evaluated, and blind spots uncovered during the audit.

---

## 1. Status of the 5 Gaps

| # | Gap | Applied Now (In Repo) | Blocked by Environment / Requires External Step |
|---|-----|-----------------------|-------------------------------------------------|
| 1 | **Automated browser E2E & CI** | Added `.github/workflows/ci.yml` running `npm ci`, `npm run lint`, `npm test`, `npm run build`, Playwright Chromium install, and `npm run test:e2e`. Existing `e2e/blurbubble.spec.ts` and `playwright.config.ts` are wired on port `3000`. | Chromium is not installed in this Linux container, so `npm run test:e2e` could not execute locally here. Run `npx playwright install chromium && npm run test:e2e` in CI or locally. |
| 2 | **Server-side persistence & accounts** | Added typed `PersistenceAdapter<T>` contract and quota-safe `readLocalJson` / `writeLocalJson` helpers in `src/lib/persistenceAdapter.ts` so UI stays decoupled from storage backends. | Cloud Run container disks are ephemeral. Durable multi-user/cross-device RFQs, tickets, and audit sync require provisioning a hosted database (Firebase Firestore or Cloud SQL PostgreSQL) and optional auth — intentionally deferred so the app remains zero-account, local-first by default. |
| 3 | **External service keys & native mobile builds** | Production health endpoint (`/api/health`) reports safe boolean flags only; server fails closed (`503`) or simulates cleanly when keys are absent. Added `public/sitemap.xml`, updated `public/robots.txt`, and documented native bridge sources in `production_assets/mobile/`. | Setting live `GEMINI_API_KEY`, `RESEND_API_KEY`, `OUTREACH_FROM_EMAIL`, and `GOOGLE_MAPS_PLATFORM_KEY` must happen in deployment Secrets. Generating `ios/` and `android/` Capacitor projects requires Xcode/macOS and Android Studio (`npm run cap:sync && npx cap add ios && npx cap add android`). True background BLE peripheral advertising requires native builds or flashed ESP32/nRF52840 hardware. |
| 4 | **Multi-language coverage & universal offline face detection** | Synced `document.documentElement.lang` dynamically in `src/lib/i18n.tsx` (accessibility fix) and expanded `useI18n()` into main chrome (`AppNavigationHeader`, `ControlAndMetricsBars`, `ComplianceAudit`, `LazySearchOverlay`). | Full sentence-level translation of all Pro/Venue/Tech copy (thousands of strings) needs a dedicated localization pass + native reviewer. Bundling an offline WASM/WebGPU face-detection model (e.g., MediaPipe BlazeFace or ONNX TinyFace) adds ~2–8 MB to PWA precache and should be opt-in lazy download rather than blocking initial load. |
| 5 | **Production CSP & strict type safety** | **Enabled TypeScript `"strict": true`** across the entire codebase and fixed all 20 real nullability/type bugs (`WebSerialProvisioner` nullable reader/writer, unguarded optional `autoKeyRotationInterval`, optional callback guards, and strict alert/sound unions). Enabled tailored production **Content-Security-Policy**, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` in `server/app.ts`. | `frame-ancestors` and `script-src 'unsafe-inline'` are intentionally left compatible with preview iframes and Vite/Maps bootstrapping; for a standalone production domain, tighten `script-src` with per-request nonces and set `frame-ancestors 'self'`. |

---

## 2. Blind Spots We Had Been Missing

1. **Non-strict TypeScript (`strict: false`):** Until this pass, `tsconfig.json` had no `strict` flag — hiding 20 real nullable/callback bugs across `WebSerialProvisioner`, `App.tsx`, `ControlAndMetricsBars`, `GoogleMapsPrivacyRadar`, `PrivacyBeacon`, `SimpleCitizenShield`, and `GpuShaderCore`. Now fixed with `"strict": true`.
2. **External font tracking leak in `src/index.css`:** An old `@import url('https://fonts.googleapis.com/...')` leaked visitor IPs to Google on load and broke true offline startup. Now removed and enforced by an automated regression test.
3. **HTML `lang` attribute never updated:** Switching languages to French or German didn't update `<html lang="...">`, breaking screen reader pronunciation. Now synced automatically.
4. **Dual lockfiles at repo root:** Both `bun.lock` and `package-lock.json` exist. Pick a single package manager in your standalone git repo so CI and local installs never drift.
5. **Relative `og:image` in `index.html`:** Social crawlers (Reddit, X, Discord) often require an absolute `https://...` URL for `og:image`, `twitter:image`, and `<link rel="canonical">`. Set these once your canonical production domain is finalized.
6. **Hard-coded `"unsafe-inline"` in CSP:** Compatible with Maps and single-file React/Tailwind builds today, but a standalone deployment should move to nonce-based CSP headers.
7. **Browser hardware ceiling:** Web Bluetooth in browsers acts primarily as a **central** (scanner/connector), not a background **peripheral** broadcaster. Make sure marketing copy consistently distinguishes real USB Serial provisioning / ESP32 firmware / native mobile bridges from browser RF simulation.
8. **Silent localStorage quota loss:** Safari private mode and full browser storage quotas can silently drop writes. Use `readLocalJson` / `writeLocalJson` (`src/lib/persistenceAdapter.ts`) when adding new persisted state.
9. **Oversized UI modules remaining (>1,250 lines):** `BeaconSignalTab.tsx`, `PrivacyBeacon.tsx`, `BeaconScrubTab.tsx`, `GoogleMapsPrivacyRadar.tsx`, `SimpleCitizenShield.tsx`, and `App.tsx` can still be split incrementally as features grow.
10. **Remaining `as any` casts:** ~30 legacy `as any` casts remain across `src/components/beacon/*` and `src/components/glasses/*` (down from earlier iterations) — replace progressively with exported union types.

---

## 3. Relevant Modern Tech Scan (What Could Be Applied Next)

| Technology | Why It Fits BlurBubble | Priority |
|------------|------------------------|----------|
| **MediaPipe Tasks Vision / ONNX Runtime Web (WebGPU/WASM)** | Replaces reliance on Chrome-only `FaceDetector` API with true cross-browser offline face/body detection across Safari, Firefox, and mobile. Load lazily on user click to keep initial bundle lean. | **High** |
| **Origin Private File System (OPFS)** | Ideal for storing encrypted local redacted video exports and large audit archives without hitting `localStorage`'s ~5 MB ceiling. | **High** |
| **Zod (runtime request/backup schema validation)** | Replace manual `clampText`/`clampNumber` boilerplate across `/server/routes/*` and backup JSON imports with single-source typed schemas. | **Medium** |
| **WebAuthn Passkeys (resident keys)** | Upgrade `AppLock` beyond simple PIN/simulated biometrics using real hardware-backed passkey verification where supported. | **Medium** |
| **WebCodecs API + OffscreenCanvas** | Faster, lower-battery real-time frame redaction on laptops and modern Android devices compared to main-thread `Canvas2D`. | **Medium** |
| **Playwright Visual Regression Snapshots** | Catch CSS/High-Visibility light-theme breakage automatically in CI alongside functional E2E checks. | **Medium** |
| **Firebase Firestore or Cloud SQL (PostgreSQL)** | Optional opt-in server persistence for Venue RFQs, pilot tracking, and cross-device sync (implementing `PersistenceAdapter<T>`). | **Optional** |
| **Renovate / Dependabot + OSV / `npm audit`** | Automated vulnerability & dependency PRs in GitHub so `helmet`, `express`, `vite`, and `jspdf` stay patched. | **High (in GitHub)** |
