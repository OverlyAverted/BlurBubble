# BlurBubble v2.6.0 — Launch Readiness, Blind Spots & External Steps

This document reflects the verified state of **BlurBubble v2.6.0** (Author: **Paul Stuart**) after modularization, `BB-BLE-v1` open-spec packaging, TX+RX+Spatial OEM SDK completion, public-GitHub hygiene cleanup, and automated CI verification.

---

## 1. Completed In Repository

| Area | Current Verified Status |
| :--- | :--- |
| **Strict TypeScript & Modularity** | `"strict": true` and `"noUnusedLocals": true`; **0 `as any` casts**, **0 `@ts-ignore`**, and **0 `src/` or `server/` files over 1,000 lines**. |
| **Open Protocol & OEM SDK Kit** | Honest `BB-BLE-v1` Open Draft Spec (`Apache-2.0 WITH RAND-Zero Patent Pledge`; formerly labeled `RFC-9402` internally — not an IETF RFC), zero-alloc C99/Swift/Kotlin/Rust decoders, C99/Swift/Kotlin receiver state machines (`-70 dBm` gate, 10s TTL, opcode arbitration), AoA/UWB spatial face-to-beacon matcher (`spatial-vectors.json`), 10-vector `conformance-vectors.json`, fuzz & throughput benchmarks (`~50 ns/frame` C99, 0 escapes / 0 false accepts), and CMake/SwiftPM/Gradle packaging under `production_assets/sdk/`. |
| **Street Shield Hardware PoC** | Flashable `esp32_c3_beacon.ino` + `nrf52840_beacon.cpp`, `TWO_DEVICE_POC_GUIDE.md`, `DEMO_30S_SHOTLIST.md`, `scripts/serial_to_field_test_csv.mjs`, upgraded Capacitor iOS/Android **TX+RX** BLE plugins (`production_assets/capacitor/`), live **RX → Redactor Bridge**, **Two-Device Receiver Test**, and **Hardware Field-Test Benchmark Logger** with CSV/JSON import & empirical RSSI threshold tuner. |
| **Upload Discovery & Takedowns** | SSRF-hardened `/api/discovery/*` public URL metadata checker (with honest walled-garden detection), optional self-hosted **SearXNG** open meta-search relay (`POST /api/discovery/searxng-search`), local 64-bit dHash perceptual frame matcher, and GDPR/UK/BIPA/platform takedown notice drafts. |
| **Dual AI & Next-Gen Ranging Docs** | Offline MediaPipe BlazeFace WASM default, honest WebGPU/ONNX Runtime capability probe (`onnxWebGpuProbe.ts`), optional server-only Gemini status check (`/api/health`), and `docs/hardware/RANGING_BLE6_CS_AND_UWB.md` (Nordic nRF54L15 + Zephyr CS vs. ESP32-C3/C6 vs. UWB). |
| **Pilot Trust List & Security** | Signed `/.well-known/blurbubble-trust-list.json` & `/api/trust-list/*` OpenID4VP pilot registry (ephemeral ES256 root unless `TRUST_LIST_SIGNING_KEY_PEM` is set), offline Web Crypto verifier, Helmet headers, sliding-window rate limiter, and ECDSA P-256 identity keys. |
| **User-Chosen Storage** | Local-only default, **AES-256-GCM + PBKDF2 (150k)** encrypted `.bbvault.json` portable backup/restore, optional self-hosted ciphertext-only sync (`selfHostedSync.ts` — HTTPS-enforced, memory-only bearer token), and zero forced cloud accounts. |
| **Public GitHub Readiness** | Root `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, issue/PR templates, `.github/workflows/ci.yml`, `scripts/prepare_public_repo.sh`, **0 secrets / 0 personal emails**, **0 broken doc links**, and **22 test files / 111 passing tests** (+ production build & C99 `-Wall -Wextra -Werror` check). |

---

## 2. Speculative / External Steps (Cannot Live Inside A Web Repo)

| Item | Why External | How to Enable / Next Milestone |
| :--- | :--- | :--- |
| **OEM Smart-Glasses Adoption** | Locked third-party cameras (Meta, Apple, Google, Snap) ignore broadcasts until the maker integrates `BB-BLE-v1`. | Share `production_assets/sdk/` + a filmed 30s ESP32-C3 two-device demo (`DEMO_30S_SHOTLIST.md`) with pilot hardware teams. |
| **Real AoA / UWB / BLE 6.0 CS Crowd Binding** | Plain BLE RSSI detects *presence*, not *which* face in a crowd holds the tag. | Port `bb_ble_v1_spatial.h` onto Nordic nRF54L15 + Zephyr `connected_cs` or UWB silicon (see `docs/hardware/RANGING_BLE6_CS_AND_UWB.md`). |
| **Commercial CA & OpenID4VP Roots** | Requires an accredited certificate authority (pilot API uses an ephemeral self-signed key). | Set `C2PA_SIGNING_CERT_PEM`, `C2PA_SIGNING_KEY_PEM`, `RFC3161_TSA_URL`, and `TRUST_LIST_SIGNING_KEY_PEM` server-side. |
| **Opt-In Cloud Sync & Search Indexing** | Intentionally deferred so users keep local-first control by default. | Use the built-in optional self-hosted encrypted sync (WebDAV/PocketBase/REST) or `SEARXNG_BASE_URL` / `WEB_SEARCH_API_KEY` / `RESEND_API_KEY` server-side. |
| **Manufacturing, Labs & Store Builds** | Requires physical hardware, FCC/CE labs, and Apple/Google signing certificates. | Use `docs/hardware/pcb_design_and_bom.md`, `docs/hardware/fcc_ce_certifications.md`, and `docs/STORE_SIGNING_AND_CREDENTIALS.md`. |
