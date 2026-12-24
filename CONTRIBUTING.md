# Contributing to BlurBubble

Thanks for helping improve everyday bystander privacy and the open `BB-BLE-v1` signal draft!

## Ways to Contribute

- **Bug reports & usability fixes** in the citizen shield, redactor, or upload discovery flows.
- **OEM SDK improvements** inside `production_assets/sdk/` (C99, Swift, Kotlin, Rust) verified against `conformance-vectors.json` and `spatial-vectors.json`.
- **Hardware field-test logs** captured with real ESP32-C3 or nRF52840 tags (exported via the in-app Field-Test Benchmark Logger).
- **Translations & accessibility improvements** across the web app.

## Local Setup

```bash
npm ci
npm run dev
```

## Required Checks Before Opening a PR

Run the same checks enforced by `.github/workflows/ci.yml`:

```bash
npm run lint
npm test
node production_assets/sdk/verify_conformance.mjs
node production_assets/sdk/bench_and_fuzz.mjs
gcc -std=c99 -O2 -Wall -Wextra -Werror \
  -Iproduction_assets/sdk production_assets/sdk/bench_c99.c -lm -o /tmp/bb_bench_c99 \
  && /tmp/bb_bench_c99 && rm -f /tmp/bb_bench_c99
npm run build
```

## Style & Privacy Rules

- **No secrets or personal data**: Never commit `.env` files, keys, certificates, or real personal photos/emails.
- **Be honest about capabilities**: Distinguish real on-device/verified behavior from simulators and engineering targets. Use **`BB-BLE-v1` (Open Draft, non-IETF)** in visible UI and documentation — do not claim `RFC-9402` is an IETF RFC.
- **Keep it local-first**: Do not add analytics trackers, third-party CDN scripts, or forced cloud storage.
- **Licensing**: By submitting a pull request to `production_assets/sdk/`, you agree to license your contribution under **Apache-2.0**. Contributions to the consumer app fall under **GNU GPLv3**.
