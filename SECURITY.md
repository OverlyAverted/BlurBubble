# Security Policy

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities, cryptographic weaknesses, or privacy leaks.

Instead, email **Paul Stuart** at **overly.averted@icloud.com** with:
- A clear description of the issue and affected area (app, server proxy, or `BB-BLE-v1` SDK).
- Steps to reproduce or a minimal proof of concept.
- Any suggested mitigation (optional).

Target acknowledgement: **within 48 hours**.

## Scope

In scope:
- Client-side crypto (`Web Crypto` ECDSA P-256, PBKDF2/AES-256-GCM `.bbvault.json` backups, C2PA signing/verification).
- Express proxy hardening (rate limiting, CSP headers, SSRF checks on `/api/discovery/inspect-url`, input validation).
- `BB-BLE-v1` decoder, receiver, and spatial matcher safety (buffer bounds, CRC-16 bypasses, fuzz crashes).

Out of scope:
- Physical RF jamming or third-party smart-glasses firmware we do not control.
- The pilot trust-list endpoint (`/.well-known/blurbubble-trust-list.json`) using an ephemeral self-signed key when `TRUST_LIST_SIGNING_KEY_PEM` is not configured (this is documented pilot behavior).

## Known Build-Time Dependency Advisories

`npm audit --omit=dev` currently reports **0 critical / 0 high** advisories. Four moderate build-time-only advisories exist transitively inside `vite-plugin-pwa` → `workbox-build` → `minimatch` (they run only during Vite bundling, not in user browsers or the Express runtime). Upgrading them currently requires a breaking downgrade to `vite-plugin-pwa@1.1.0`, so we track upstream updates instead of forcing a breaking change.
