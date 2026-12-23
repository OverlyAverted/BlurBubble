# BlurBubble v2.6.0 — Launch Readiness, Blind Spots & External Steps

This document reflects the verified state of **BlurBubble v2.6.0** (Author: **Paul Stuart**) after modularization, `BB-BLE-v1` open-spec packaging, live Google Maps integration, Street Shield hardware PoC tooling, and Chromium E2E testing.

---

## 1. Completed In Repository

| Area | Current Verified Status |
| :--- | :--- |
| **Strict TypeScript & Modularity** | `"strict": true` and `"noUnusedLocals": true`; **0 `as any` casts** and **0 `src/` or `server/` files over 1,000 lines**. |
| **Open Protocol & OEM SDK Kit** | Honest `BB-BLE-v1` Open Draft Spec (`Apache-2.0 WITH RAND-Zero Patent Pledge`; formerly labeled `RFC-9402` internally), C99/Swift/Kotlin/Rust zero-allocation decoders, 10-vector `conformance-vectors.json`, and Threat Model review under `production_assets/sdk/`. |
| **Street Shield Hardware PoC** | Flashable `esp32_c3_beacon.ino` + `nrf52840_beacon.cpp`, `TWO_DEVICE_POC_GUIDE.md`, consolidated Capacitor iOS/Android BLE plugins (`production_assets/capacitor/`), live **Two-Device Receiver Test**, and **Hardware Field-Test Benchmark Logger** (CSV/JSON export). |
| **Upload Discovery & Takedowns** | SSRF-hardened `/api/discovery/*` public URL metadata checker (with honest walled-garden detection), local 64-bit dHash perceptual frame matcher, and GDPR/UK/BIPA/platform takedown notice tracker. |
| **User-Chosen Storage & Security** | Local-only default, **AES-256-GCM + PBKDF2 (150k)** encrypted `.bbvault.json` portable backup/restore, opt-in cloud readiness matrix, Helmet headers, sliding-window rate limiter, and ECDSA P-256 identity keys. |
| **Maps, SEO & Verification** | Google Maps Platform enabled (`VITE_GOOGLE_MAPS_API_KEY`), dynamic `APP_URL` `/robots.txt` + `/sitemap.xml`, gzip asset serving, **20 unit/API/SSR test suites**, and Chromium E2E coverage (`8/8` passing). |

---

## 2. Optional External Steps (Safe To Leave Blank Until Ready)

| Item | Why External | How to Enable |
| :--- | :--- | :--- |
| **Opt-In Cloud Sync & Push Alerts** | Intentionally deferred so users keep local-first control by default. | Provision a remote adapter against `PersistenceAdapter<T>` (e.g., Firebase Firestore + Auth) when ready for cross-device sync and scheduled alerts. |
| **Live Public Search Indexing** | Optional external search API for broader upload discovery. | Set `WEB_SEARCH_API_KEY` server-side. Without it, URL header checks, local dHash matching, and takedown drafting remain active. |
| **Live Email Dispatch** | Requires Resend credentials (`emailConfigured: false` by default). | Set `RESEND_API_KEY` and `OUTREACH_FROM_EMAIL` server-side. |
| **CA-Backed C2PA & Timestamping** | Upgrades offline self-signed ES256 provenance to CA-trusted signing. | Set `C2PA_SIGNING_CERT_PEM`, `C2PA_SIGNING_KEY_PEM`, and `RFC3161_TSA_URL` server-side. |
| **Native iOS / Android Store Builds** | Requires macOS Xcode / Android Studio signing credentials. | Follow `docs/STORE_SIGNING_AND_CREDENTIALS.md` and `production_assets/capacitor/README.md`. |

