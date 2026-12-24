# BlurBubble: Open Spatial Privacy & Compliance Protocol (Beta Sandbox)

Welcome to **BlurBubble** (Stop Recording Me) — a modern, open-source tactical privacy shield and decentralized compliance manager designed to defend citizens, localized spaces, and physical/digital assets from unauthorized biometric, audio, and video recording.

This repository is a **personal learning project** built to practice advanced frontend architecture, high-frequency browser animations, canvas telemetry simulators, and client-side cryptographic state.

---

## 🛠️ Purpose & Educational Goals
The main goal of this repository is to build hands-on experience with:
- **Interactive State Engines**: Orchestrating complex local state machines to simulate multiple interconnected components (wearable devices, scanners, live filters, and audit logs).
- **Advanced UI Design & Micro-Animations**: Constructing a high-contrast Cyberpunk / Tactical Tech interface using Tailwind CSS and Framer Motion (`motion/react`) for a professional, tactile look and feel.
- **Simulated Signal & DSP Processing**: Practicing digital signal processing concepts via Web Audio API frequency scramblers, Kalman filtering mathematical simulations, and dynamic spectrum analyzers.
- **Client-Side Cryptography**: Exercising asymmetric cryptographic generation (Web Crypto API) for mock secure handshakes, rotating tokens, and signature verification.

---

## 🔒 Security Audit & Safe Publication Check
If you are nervous about making this repository public, rest assured that this project is **100% safe to publish on GitHub**:
- **NO API Keys or Secrets Exposed**: Core shield, redactor, passport, and simulation workflows run locally in the browser with no required backend. Optional Gemini AI analysis and venue outreach endpoints in `server.ts` run strictly server-side using runtime environment variables (`GEMINI_API_KEY`, `RESEND_API_KEY`)—never committed to source code or exposed in client bundles.
- **NO Sensitive User Data**: All profiles, face hashes, linked smart tags, and compliance logs are stored exclusively in your local browser (`localStorage` and IndexedDB). No personal location details, network settings, or photos are ever transmitted by default.
- **Comprehensive `.gitignore` Configured**: Our repository includes an industry-grade `.gitignore` file that automatically excludes IDE settings (`.vscode`, `.idea`), local environments (`.env`, `.env.local`), and build outputs (`dist/`, `node_modules/`), preventing accidental leakages of personal developer keys.

---

## 📂 Core Features & Functional Architecture

BlurBubble provides a full-spectrum visual and acoustic protection simulation, structured as follows:

### 1. Unified Client & Wearable Beacon Management
- **Universal Beacon Linking**: Simulates the pairing of diverse, existing hardware devices (and potential specialized wearables) to broadcast the BlurBubble opt-out signal.
- **Rolling Ephemeral IDs**: Refreshes beacon signatures dynamically to prevent passive tracking, aligning with modern decentralized "Find My" protocols.

### 2. Live Intelligent Camera Overlay (Glasses HUD)
- **Face & Body Target Redaction**: A real-time camera viewfinder demonstrating live pixelation, blur filters, emoji covers, and holographic bounding cages around detected faces.
- **Interactive Coordinate Calibration**: Drag-and-drop focus offsets with Kalman noise filtering variables ($Q$ and $R$ parameters) simulating advanced targeting math.

### 3. Geofencing Zones (Physical Privacy Safeguards)
- **Entrance Automation (e.g., Primary Schools)**: Anchors broadcast specific geofenced rules. When children in school uniform enter a pre-registered "School Zone", compliant recording devices (smart-glasses, smartphones) automatically apply blurred masks at the hardware ISP level.
- **Private Events & Corporate Spaces**: Organizations can define geofences protecting proprietary display screens, art installations, or sensitive documents. Non-compliant lenses automatically capture redacted screens, protecting trade secrets without intrusive barriers.

### 4. Acoustic Scrambler & Media Indexing Crawler
- **Psychoacoustic Sound Scrambler**: Employs real-time Web Audio oscillators to emit high-frequency auditory guards or spectral inversions, demonstrating physical audio recording jammer logic.
- **Media Compliance Audit Spider**: Simulates a high-efficiency cloud crawler that scans directories across major streaming indexes (Spotify, SoundCloud, Apple Podcasts) and social video networks (TikTok, Instagram, YouTube, Facebook). It detects raw face hashes or vocal watermarks and triggers automated retroactive blur requests or takedown compliance orders.

---

## 📋 Comprehensive Target Demographics: Why This Wins

### 👨‍👩‍👧‍👦 General Public & Families (The Layman's Advantage)
- **Privacy is a Right**: BlurBubble lets parents protect their children, themselves, and their property from being recorded without their knowledge.
- **Set & Forget**: Simply carry a linked standard BLE tag, keychain, or run the app in your pocket. There are no tech configurations; you are protected in public places like school gates, restaurants, or subways.
- **Ownership of Identity**: Your biometric face is yours. This technology ensures your image isn't mined to train AI models or uploaded permanently to social databases.

### 🏢 Businesses & Private Venues
- **Frictionless Compliance**: Establish private, secure meeting rooms or confidential corporate floors without locking up attendee phones.
- **Automatic IP Shielding**: Proprietary screens, whiteboards, or physical blueprints automatically send "redaction instructions" to compliant cameras, protecting corporate assets from corporate espionage.
- **Consumer Trust**: Venues displaying the "BlurBubble Guarded" logo reassure customers that they can socialize, dine, or converse without fear of appearing unconsented on TikTok or YouTube streams.

### 🛸 Big Tech & Hardware OEM Companies (Apple, Meta, Google, Snap)
- **Regulatory Immunization**: Major companies are facing massive litigation risk and incoming legislative fines regarding spatial digital trespass (recording people in private/public without consent). By native integration of the BlurBubble protocol, they gain instant legal defense compliance.
- **Consumer Confidence Boost**: Smart glasses will only achieve mass adoption if the general public doesn't feel threatened by them. BlurBubble solves the "social creep" problem, enabling high hardware sales.
- **Zero Raw Data Liability**: Because blurring is enforced on-device at the Image Signal Processor (ISP) level, the hardware company never collects raw unauthorized bystander data, dodging GDPR and COPPA violations.

---

## 🚀 Potential Hardware List: Edge Devices Covered

BlurBubble's open-source protocol is designed to operate seamlessly across existing off-the-shelf and bespoke physical devices to maximize coverage against all forms of media capture:

| Category | Device Examples | Integration Method | Purpose |
| :--- | :--- | :--- | :--- |
| **Wearable Beacons** | Phones, Smartwatches, AirTags, Tile, bespoke key fobs | Bluetooth Low Energy 5.4, WiFi-NAN | Continual local opt-out broadcasting |
| **Video Recording Lenses** | Smart Glasses (Meta Ray-Ban, Apple Vision Pro, Snap Spectacles) | Integrated ISP firmware parser | Real-time onboard YUV face & object blurring |
| **Action & Drone Lenses** | GoPro, DJI drones, security IP cameras, dashcams | SDK driver patch | Auto-redaction of licensed property, kids, or events |
| **Sound Capture Recorders** | Dictaphones, smartphones, parabolic microphones | High-frequency acoustic emission | Spectral audio scrambling & ultrasonic masking |

---

## 🚀 Future Roadmap & Scope for Advancement
As my development skills mature, I plan to:
1. **Refactor and modularize** the existing code to improve maintainability and performance (ongoing modularization across `src/components/app/`, `beacon/`, `glasses/`, and `techspecs/`).
2. **Add rigorous error handling** for camera media device failures and Web Audio contexts.
3. **Expand automated testing** — an automated 107-test TypeScript suite across 21 files (`npm test` via `tsx --test`) already verifies ECDSA crypto, App Lock PBKDF2, AES-GCM backups, `BB-BLE-v1` binary/CRC/spatial frames, pilot trust-list signing, Safe-Zone links, and schedule rules; Playwright E2E specs verify end-to-end browser flows.
4. **Upgrade to WiFi-Compliant Beacons (Wi-Fi NAN / Neighbor Awareness Networking)** to support higher bandwidth broadcasts.
5. **Formulate Speculative Future Tech**: Researching sub-terahertz micro-reflectors and active optical prism shielding to physicalize opt-out boundaries.

---

> 📝 **Note**: This is a learning sandbox and a work in progress. It does not provide real physical shielding against non-compliant lenses, but represents the perfect architectural mockup and visual demo of what the protocol accomplishes in practice.
