# Next-Gen Ranging Roadmap: BLE 6.0 Channel Sounding & UWB

**Author:** Paul Stuart  
**Status:** Open Engineering Notes (`BB-BLE-v1` Open Draft, non-IETF)

RSSI-only proximity (`-70 dBm` gate in `BB-BLE-v1` v1) is intentionally cheap and works on every existing smartphone and ~$3 pocket tag today. Its known limitation is **multipath drift and lack of direction**: inside a crowded street or venue, RSSI alone cannot tell which face belongs to which opt-out beacon.

This guide evaluates **open, standards-based ranging upgrades** and maps them honestly onto the hardware that actually supports them.

---

## 1. Honest Comparison Matrix

| Layer | Hardware Cost / Availability | Typical Accuracy | Direction (Bearing) | Current Repo Support |
| :--- | :--- | :--- | :--- | :--- |
| **BLE Advertising RSSI (`BB-BLE-v1` v1)** | ~$3 ESP32-C3 / nRF52840; all modern phones | Rough zone (~2–8 m, body/wall dependent) | None (omni) | **Shipped** (`bb_ble_v1_receiver.h`, Swift/Kotlin/TS) |
| **BLE 6.0 Channel Sounding (CS)** | Newer radios (e.g., **Nordic nRF54L15** + Zephyr RTOS) | SIG target **~±50 cm** (up to 100 m); expect **~±1 m drift** in multipath without multi-antenna switching | Optional with multi-antenna AoA switching | **Planned (v2 extension)** — spatial interface ready |
| **IEEE 802.15.4z UWB** | Phone U1/U2-class chips or DW3000 dev kits (~$15–$40) | **~±10–30 cm** line-of-sight | Yes (AoA azimuth/elevation on dual-antenna receivers) | **Planned (v2 extension)** — spatial interface ready |

---

## 2. Bluetooth 6.0 Channel Sounding Reality Check

Bluetooth Core 6.0 **Channel Sounding (CS)** combines two physical-layer measurements:

- **Phase-Based Ranging (PBR):** Measures phase rotation across multiple 2.4 GHz channels. High resolution, vulnerable to multipath reflections unless filtered.
- **Round-Trip Time (RTT):** Time-of-flight packet exchange to bound phase ambiguity and deter simple relay attacks.

### Open-Source Software & Reference Hardware
- **Recommended dev target:** **Nordic nRF54L15** (native BLE 6.0 CS radio hardware).
- **Open-source RTOS stack:** **Zephyr RTOS** provides Apache-2.0 sample code out of the box:
  - `samples/bluetooth/channel_sounding/cs_test` (raw CS procedure bring-up)
  - `samples/bluetooth/channel_sounding/connected_cs` (distance reporting over the GATT **Ranging Service (`RAS`)**)
- **Important ESP32 limitation:** **ESP32-C3 and ESP32-C6 do NOT include native BLE 6.0 Channel Sounding radio hardware.**
  - Keep ESP32-C3 for the affordable **v1 RSSI advertising tag** and two-device demo.
  - An ESP32-C6 can only act as an HCI host wired to a separate CS-capable controller—do not plan on standalone CS ranging from ESP32-C3/C6 silicon.

---

## 3. IEEE 802.15.4z UWB (High-Precision Crowd Binding)

Ultra-Wideband remains the strongest option for tight crowds where a camera must bind a beacon to **one specific face** inside a narrow camera field of view:

- Works through **FiRa / CCC** interoperable ranging sessions and standard mobile APIs (`NearbyInteraction` on iOS, `UwbManager` on Android).
- Gives true **distance + azimuth/elevation bearing**, cutting false blurs on uninvolved bystanders.
- Tradeoff: higher BOM cost, shorter battery life than passive BLE advertising, and stricter background-session limits on consumer phones.

---

## 4. Mapping Future Ranging Into Existing SDK (`bb_ble_v1_spatial.h`)

The repo's existing spatial matcher (`production_assets/sdk/bb_ble_v1_spatial.h`, `BbBleV1Spatial.swift`, `BbBleV1Spatial.kt`, and `src/lib/bbSpatialBinding.ts`) already decouples radio transport from face-to-beacon binding. Future CS or UWB drivers feed directly into the same input fields:

```c
// Existing spatial observation fields in bb_ble_v1_spatial.h
// - distance_m:  from RSSI estimate (v1), BLE 6.0 CS RAS (v2), or UWB ToF (v2)
// - bearing_deg: unavailable in v1 RSSI (triggers fail-closed crowd fallback),
//                populated by multi-antenna CS AoA or UWB azimuth in v2
// - has_bearing: 0 for omni RSSI, 1 for directional CS/UWB lock
```

### Privacy & Anti-Tracking Rules for v2 Ranging
1. **No permanent ranging IDs:** CS/UWB sessions must remain tied to rotating ephemeral tokens (never static MAC addresses or persistent identity keys).
2. **Fail-closed fallback:** When multipath noise degrades CS/UWB confidence below threshold, fall back to the existing `bb_ble_v1_spatial.h` crowd-safe blur policy rather than exposing someone who asked for privacy.
3. **Passive-first default:** Keep one-way `BB-BLE-v1` advertising as the baseline because two-way CS/UWB ranging consumes more power and reveals presence to the specific peer during ranging.

---

## 5. Practical Build Order

1. **Now:** Ship reliable two-device `BB-BLE-v1` RSSI tests on ESP32-C3 + phone and collect real CSV sweeps (`scripts/serial_to_field_test_csv.mjs`).
2. **Next:** Port `bb_ble_v1_receiver.h` + Zephyr `connected_cs` sample onto two **nRF54L15** boards to log real indoor/outdoor multipath variance against `-70 dBm` RSSI.
3. **Later:** Feed live `distance_m` + optional `bearing_deg` from Zephyr `RAS` or mobile UWB APIs straight into `bb_ble_v1_spatial.h`.
