# BlurBubble 30-Second Two-Device Proof-of-Concept Shot List

**Author:** Paul Stuart  
**Protocol:** `BB-BLE-v1` (Open Draft, non-IETF)  
**Hardware:** 1× ESP32-C3 SuperMini (~$3–$5 USB-C) + 1× laptop or phone running BlurBubble

Use one continuous, unedited 30-second take so any OEM reviewer, journalist, or contributor can see the real radio-to-blur loop working with zero mock data.

---

## Pre-Take Prep (2 Minutes)

1. Flash the ESP32-C3 with `production_assets/firmware/esp32_c3_bb_ble_v1/esp32_c3_bb_ble_v1.ino` (or use the built-in WebSerial flasher).
2. Open a serial capture log on your laptop at `115200` baud (or copy a live `BB_TX_HEX=...` line):
   ```bash
   # macOS / Linux example
   screen -L -Logfile bench_capture.log /dev/ttyACM0 115200
   ```
3. Open **BlurBubble → Hardware Test Bench** on the receiver device.
4. Keep both the ESP32-C3 board and the receiver screen clearly visible in the same frame.

---

## 30-Second Unedited Shot List

| Time | Action on Camera | What Reviewers Should See |
| :--- | :--- | :--- |
| **0:00 – 0:05** | Plug ESP32-C3 into USB power; point camera at serial output and receiver bench. | Serial monitor begins printing `BB_TX_HEX=...` 12-byte compact frames (`0xFE69`). |
| **0:05 – 0:12** | Paste or stream a live `BB_TX_HEX=` line into the receiver bench (or trigger cross-tab RX). Set RSSI inside gate (`-58 dBm`) or hold tag ~1 m away. | Badge switches to green: **CRC-16 OK** · **Trigger Redaction Active** (`>= -70 dBm`). |
| **0:12 – 0:19** | Switch to **Camera Blur / Redactor** with live RX bridge enabled. | On-device MediaPipe face blur turns on locally with zero cloud uploads. |
| **0:19 – 0:25** | Walk tag back past the gate (or slide RSSI to `-82 dBm`). | Receiver status flips to **Ignored: Outside -70 dBm Proximity Gate** and blur releases cleanly after the 10 s TTL. |
| **0:25 – 0:30** | Click **Export CSV** (or show the converted serial log CSV). | Real timestamped run row saved with device, distance, RSSI, latency, and `crcVerified=true`. |

---

## Convert Raw Serial Logs to Field-Test CSV

After recording your walk test, convert raw UART logs directly into the exact CSV format accepted by **Hardware Field-Test Benchmark Logger → Import CSV/JSON**:

```bash
node scripts/serial_to_field_test_csv.mjs \
  --in bench_capture.log \
  --out blurbubble-field-tests.csv \
  --device esp32_c3 \
  --receiver "Pixel 8 / Chrome" \
  --env outdoor_street \
  --distance 3
```

Every `BB_TX_HEX=` line is checked for valid **CRC-16/MODBUS** before setting `crcVerified=true`. You can also include inline key/value tags in your serial logs (`RSSI=-62 DIST=3 LATENCY=18 BAT=96 NOTE="jacket pocket"`) and the converter will map them automatically.

---

## Honest Scope Note

- Keep the video **unedited** and state your exact board revision, phone model, distance, and environment.
- Current `BB-BLE-v1` tags use **RSSI gating (`-70 dBm`)** for proximity; for centimeter-level crowd binding, see [`docs/hardware/RANGING_BLE6_CS_AND_UWB.md`](../../docs/hardware/RANGING_BLE6_CS_AND_UWB.md).
- For C99/Swift/Kotlin reference decoders and conformance checks, run `node production_assets/sdk/verify_conformance.mjs`.
