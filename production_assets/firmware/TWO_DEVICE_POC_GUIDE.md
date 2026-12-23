# BlurBubble Two-Device Hardware Proof-of-Concept Guide

Practical steps to test **real** `BB-BLE-v1` broadcasts (`0xFE69`, 12-byte compact frame, CRC-16/MODBUS) between a physical pocket tag / phone and a compliant camera receiver—and log real field-test measurements.

## 1. Flash an ESP32-C3 SuperMini (~$4 DIY Tag)
1. Install **Arduino IDE 2.x** with the **ESP32 by Espressif** board package (`>= 2.0.14`).
2. Open `production_assets/firmware/esp32_c3_beacon.ino` and select **ESP32C3 Dev Module** (enable *USB CDC On Boot*).
3. Upload over USB-C and open **Serial Monitor** at `115200 baud`.
4. Confirm you see `BLURBUBBLE_BB_BLE_V1_READY` followed by `BB_TX_HEX=01 04 ...`.
5. Paste that hex line into the app's **Receiver & Field Tests** panel (or connect directly over desktop Chrome/Edge **WebSerial**) to confirm CRC-16/MODBUS parity and live redaction triggers.

### Serial Configuration Commands
- `SEED:<secret>` — Rotate the tag's private HMAC-SHA256 seed (never leave the default seed on a production tag).
- `OPCODE:<0..5>` — `0` none, `1` strict blur (default), `2` pixelate, `3` emoji/avatar, `4` black bar, `5` background removal.
- `CHILD:<0|1>` — Switches to 90-second faster token rotation and sets Bit 1 advisory flag.
- `EMERG:<0|1>` — Toggles Bit 0 emergency override flag.
- `TX_DUMP` — Immediately recomputes and prints the active `BB_TX_HEX=` broadcast frame.

## 2. Two-Phone / Browser Proof-of-Concept
- **Fastest zero-hardware test**: Open BlurBubble in two tabs (or two devices on the same session) — **Device A** runs **Street Shield** broadcasting over the local test channel, and **Device B** opens **Receiver & Field Tests → Enable Camera Receiver** to verify real-time RSSI gating (`>= -70 dBm`) and decoded privacy mode changes.
- **Native mobile BLE test**: Drop the consolidated plugins in `production_assets/capacitor/` into your iOS (`Xcode`) and Android (`Android Studio`) Capacitor builds:
  - **iOS Background Limit**: CoreBluetooth moves 16-bit Service UUID `0xFE69` into the background overflow area (only foreground/compatible BLE scanners wake on overflow UUIDs).
  - **Android Doze Limit**: Use a foreground service with `ADVERTISE_MODE_LOW_POWER` so the OS does not kill the 300-second token rotation timer.

## 3. Recording Honest Field Benchmarks
Use the **Hardware Field-Test Logger** inside **Receiver & Field Tests** to capture real measured sessions:
1. Measure straight-line distances (`1 m`, `3 m`, `5 m`, `10 m`) indoors and outdoors.
2. Record observed **RSSI (dBm)**, **detection rate (%)**, **false-positive rate (%)**, **receiver blur latency (ms/frame)**, and **battery voltage / %**.
3. Export JSON or CSV to share verifiable numbers with hardware partners—never substitute estimated figures for measured bench runs.
