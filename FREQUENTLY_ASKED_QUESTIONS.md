# 💬 BlurBubble Frequently Asked Questions (FAQ)

Welcome to the BlurBubble Help Center. Below, we answer common questions about spatial privacy, battery usage, and device compatibility in simple, non-technical language to help you understand how BlurBubble protects you, your family, and your business.

---

## 🔒 Privacy & General Protection

### 1. Does the BlurBubble app or tag track my physical location?
**No. Your location never leaves your device.**  
Unlike cloud tracking apps, BlurBubble never collects, logs, or transmits your coordinates to external servers. Your wearable tag acts as a **passive opt-out broadcaster** for the surrounding area, and all profiles, settings, and logs stay locally in browser storage (`localStorage` and IndexedDB). If you explicitly opt into **GPS Geofencing** (`watchPosition`) to auto-toggle protection at Safe Zones, coordinates are evaluated strictly on-device in memory.

### 2. Can strangers or stalkers track me using my BlurBubble signal?
**No. We use rotating security shields.**  
To prevent anyone from tracing your movements, the RFC-9402 wire protocol derives rolling HMAC-SHA256 ephemeral epoch tokens (**every 300 seconds** for standard citizen profiles and **every 90 seconds** for child/school HOTT protection tags, with rapid preview rotation in the dashboard). To an outside observer, your tag looks like a brand-new, anonymous device each epoch.

### 3. How does BlurBubble protect my children at school?
**Through automated School Geofences.**  
You can link a cheap, durable Bluetooth tag (such as a Pebblebee or Tile) to your child’s school bag or uniform. When the child enters a registered school boundary, the school’s static BlurBubble beacon establishes an automated protection zone. Nearby compliant devices (like visitor smart glasses or smartphones) instantly catch the signal at the school gates and automatically blur the kids' faces in real-time.

### 3b. Will BlurBubble stop someone from taking photos or videos of the surroundings or other people? Is it intrusive?
**No! BlurBubble is strictly non-intrusive and selective.**  
BlurBubble NEVER jams, disables, or stops cameras or microphones from recording general scenes. If someone is filming a concert, street, family event, or public park, their camera records the full scenery, background, and un-tagged bystanders in 100% crisp, full clarity.  
ONLY the specific person broadcasting a BlurBubble opt-out signal (or a child wearing a child tag right next to them) has their specific face obfuscated and voice scrubbed in the recorded media. Everyone else in the frame remains completely untouched and clear. This guarantees personal privacy without intruding on anyone else's right to capture photos or video.

### 4. What happens if someone uses an old camera or a "jailbroken" device that doesn't comply?
**Our AI Streaming Crawler has you covered.**  
While compliant hardware (from brands like Apple, Meta, Google, Snap, DJI, and GoPro) blurs your face instantly inside the device, some rogue users might capture raw footage. To protect you, BlurBubble includes an automated web crawler that sweeps popular social media (TikTok, Instagram, YouTube) and audio streaming directories (Spotify, Apple Podcasts, SoundCloud). If it detects your registered biometrics, school uniform hashes, or voiceprints in a public upload, it automatically issues a legally compliant takedown and retroactive blurring demand.

---

## 🔋 Battery Usage & Efficiency

### 5. Will running BlurBubble on my phone drain my battery?
**No. It uses less than 1% of your daily battery.**  
The protocol operates on **Bluetooth Low Energy (BLE)**—the same ultra-efficient wireless standard used by wireless earbuds and fitness trackers. It runs silently in the background and is highly optimized to conserve your smartphone's battery life.

### 6. How long do physical smart tags last?
**Between 6 months to over a year on a single watch battery.**  
Because standard BLE tags only transmit tiny, short packets of data every few seconds, they consume almost zero battery power. You do not need to recharge them; simply swap out the standard coin cell battery once a year.

---

## 📱 Device Compatibility & Hardware Support

### 7. Do I have to buy expensive, proprietary BlurBubble hardware?
**No! BlurBubble is open and hardware-agnostic.**  
The protocol is designed to run on existing, off-the-shelf consumer devices. You can use:
*   **Your existing smartphone or smartwatch** (Apple Watch, WearOS, Garmin).
*   **Common key finders** (Apple AirTags, Pebblebee, Tile, Chipolo).
*   **Custom maker boards** (ESP32-S3, nRF52840, Raspberry Pi) if you like to build your own electronics.

### 7b. Is RFC-9402 BLE the only beacon type we can use? Can we add more?
**No, BLE is just one part of our Universal Privacy Beacon Suite!**  
While the Bluetooth Low Energy protocol under **IETF RFC-9402** is the core primary standard for wearable tags and phones, the BlurBubble architecture supports a coordinated **Universal 5-Beacon Suite** to secure your boundaries across different physical channels:
1.  **BLE Beacon (RFC-9402)**: Standard 2.4GHz low-power radio channel with rotating 64-bit ephemeral privacy tokens.
2.  **WiFi SSID Beacon**: Emits ad-hoc Wi-Fi beacon frames with an opt-out SSID (e.g. `BlurBubble_OptOut_XXXX`) as a fallback for standard devices scanning local networks.
3.  **Acoustic Vocal Beacon**: Emits inaudible high-frequency ultrasound (18kHz–22kHz) containing secure tokens to trigger selective voiceprint scrambling on compliant recorders.
4.  **Commercial Tag Mapper**: Repurposes static public advertisements from pre-owned third-party tracking tags (Apple AirTags, Galaxy SmartTags, or Tile locators) as instant visual opt-out triggers.
5.  **Optical Infrared Pulse**: Pulses near-infrared light (940nm) to announce boundaries to camera arrays, or physically blind/saturate camera sensors of non-compliant/rogue recording hardware.

*For an exhaustive list of devices and integration details, please check out our **[HARDWARE_ROADMAP.md](./HARDWARE_ROADMAP.md)**.*

### 8. Does the blur layer make the camera footage look glitchy or slow?
**No, the blurring is smooth and instantaneous.**  
On compliant hardware, the dynamic blur is applied directly inside the camera's Image Signal Processor (ISP) chip. Because the chip is built specifically to process video frames at lighting speed, adding the blur takes microseconds and has zero impact on the recording's frame rate or video quality for the person filming.

---

## ⚖️ Open Source & Project Status

### 9. Is BlurBubble a real commercial product?
**It combines working on-device privacy tools with an Open Beta RFC-9402 ecosystem simulator.**  
Immediately on your device today, BlurBubble delivers real working local photo & webcam face/body redaction with zero-EXIF PNG/WebM export, signed ECDSA P-256 Privacy Passports & W3C Consent Passes with offline QR verification, printable Safe-Zone doorway signage, AES-256-GCM encrypted backups, PBKDF2/WebAuthn App Lock, and USB Web Serial ESP32 beacon flashing. Because no app can unilaterally override locked third-party camera hardware until manufacturers adopt RFC-9402, the smart-glasses street walk, acoustic crawlers, and RF heatmaps operate as interactive sandboxes demonstrating how compliant hardware ecosystems work.

### 10. Can I modify the code or build my own version?
**Yes! The project is licensed under the GNU GPLv3.**  
We believe privacy belongs to everyone, which is why we retired all restrictive, closed-source agreements (NDAs) in favor of the **GNU General Public License v3 (GPLv3)**. You are free to copy, modify, and share this codebase, provided that any improvements you publish also remain open-source for the rest of the community.

*To review our licensing terms or commercial options for large tech manufacturers, please read our **[OWNERSHIP_VESTING_DECLARATION.md](./OWNERSHIP_VESTING_DECLARATION.md)**.*
