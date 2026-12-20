# BlurBubble v2.4 — Launch Readiness, Blind Spots & External Steps

This document reflects the current verified state of **BlurBubble v2.4.0** after the launch-readiness, cleanup, strict typing, and CI hardening passes.

---

## 1. Completed In Repository

| Area | Current Verified Status |
|------|-------------------------|
| **Strict TypeScript** | `"strict": true` and `"noUnusedLocals": true` enabled across `src/`, `server/`, and `e2e/`. **`0` `as any` casts** remain in `src/` and `server/`. |
| **Dependency & Bundle Cleanup** | Removed single-use `d3` / `@types/d3` by replacing `BeaconRssiGauge` with pure declarative SVG. Regenerated `package-lock.json` (`npm ci --dry-run` passes cleanly). |
| **Security & Validation** | Server-side Gemini proxy (`/api/gemini/*`), Helmet headers with optional per-request nonce mode (`STANDALONE_CSP=true`), sliding-window IP rate limiter, Zod v4 runtime schemas for API routes and JSON backups, safe URL sanitizer (`safeUrl.ts`), and zero `window.alert`/`window.open` usage. |
| **On-Device Privacy & Crypto** | Real ECDSA P-256 Privacy Passports (IndexedDB persistent key store), W3C Consent verifiable credentials, OPFS encrypted media vault (`OpfsVaultPanel`), WebAuthn Passkeys (`passkeyAuth.ts`), and offline face/body redaction with EXIF-stripped export. |
| **UX & Dual Theme** | Root `<html class="dark">` + semantic `:root`/`.dark` CSS tokens synced with `citizenState.theme`, cleaned header brand metadata, dismissible **Quick Start** checklist surfacing the 3 core citizen actions in one click, and shared `/api/health` capability hook (`useServerCapabilities`). |
| **Code Organization** | Non-core documentation organized into `docs/` (4 core docs remain at root). Oversized `BeaconSignalTab`, `BeaconScrubTab`, and `PrivacyBeacon` modules split into focused sub-components. |
| **Tests & GitHub CI** | 13 unit/API/SSR test files (`63/63` passing on the latest verified run), `.github/workflows/ci.yml` verifying `npm ci`, strict `tsc --noEmit`, `npm test`, `npm run build`, and Playwright E2E flows (`e2e/blurbubble.spec.ts`), plus weekly `.github/dependabot.yml`. |

---

## 2. Optional External Steps (Outside Sandbox Scope)

| Item | Why External | How to Enable |
|------|--------------|---------------|
| **Live Email Dispatch** | Requires Resend API credentials (`emailConfigured: false` by default). | Set `RESEND_API_KEY` and `OUTREACH_FROM_EMAIL` in deployment secrets. Without them, `/api/outreach/send-presentation` operates safely in simulated queue mode. |
| **Live Google Maps Radar** | Requires Google Maps Platform API key (`mapsConfigured: false` by default). | Set `GOOGLE_MAPS_PLATFORM_KEY` in deployment secrets. Without it, Maps Radar degrades cleanly to fallback mode. |
| **Production Domain & Strict CSP** | Social crawlers (Discord, X, Reddit) require absolute `https://` URLs for SEO preview tags. | Update `<link rel="canonical">`, `og:image`, and `twitter:image` in `index.html` to your final domain and set `STANDALONE_CSP=true` in production. |
| **Native iOS / Android Builds** | Packaging Capacitor projects requires Xcode/macOS and Android Studio. | Run `npm run cap:sync && npx cap add ios && npx cap add android` locally. Background BLE peripheral advertising requires native builds or flashed ESP32/nRF52840 hardware. |
| **Cloud Sync & Accounts (Optional)** | Intentionally deferred so BlurBubble stays zero-account and local-first by default. | Implement a remote adapter against `PersistenceAdapter<T>` (e.g., Firestore or PostgreSQL) if cross-device sync is requested later. |
| **Full Multi-Language Review** | Core navigation chrome supports EN/FR/DE and syncs `<html lang>`. | Have a native reviewer audit remaining long-form Pro/Venue/Legal copy before international marketing launch. |

---

## 3. Remaining Incremental Polish Backlog

1. **Further module splitting**: Large views still over 1,000 lines (`GoogleMapsPrivacyRadar.tsx`, `SimpleCitizenShield.tsx`, `BigTechPortalTab.tsx`, `BeaconOverviewTab.tsx`, `OemComplianceTab.tsx`, `AudioLab.tsx`, `PhotoPrivacyRedactor.tsx`, `GlassesHUD.tsx`, `ComplianceAudit.tsx`, `PrivacyPassportModal.tsx`, `BeaconSettingsTab.tsx`, `BeaconFacesTab.tsx`) can be split incrementally as features evolve.
2. **Legacy `.theme-visibility` overrides**: Root semantic `:root`/`.dark` tokens are now live; deep simulator tabs can progressively migrate off legacy `.theme-visibility` rules to native `dark:*` pairs.
3. **Browser E2E in CI**: Chromium isn't pre-installed inside this preview container, so GitHub Actions runs the full Playwright suite on push.
