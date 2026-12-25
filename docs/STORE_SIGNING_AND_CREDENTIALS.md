# Production Domain, Store Signing & Optional Credentials Guide

This guide covers the external accounts, signing keys, and environment variables that cannot be created inside this Linux build sandbox.

---

## 1. Production Domain (`APP_URL`) & Hardened CSP

BlurBubble automatically reads `process.env.APP_URL` at runtime (`server/lib/seoMeta.ts`) to inject absolute `canonical`, `og:url`, `og:image`, `twitter:image`, `/robots.txt`, and `/sitemap.xml` URLs.

1. Bind your custom domain (for example `https://blurbubble.org`) in your hosting provider / Publish settings.
2. Set these server environment variables:
   ```env
   APP_URL="https://blurbubble.org"
   STANDALONE_CSP="true"
   ```
   > Leave `STANDALONE_CSP` unset while embedded inside preview iframes; set it to `"true"` only on your standalone production domain.
3. Verify after deploy:
   ```bash
   curl -s https://blurbubble.org/api/health
   curl -s https://blurbubble.org/robots.txt
   curl -s https://blurbubble.org/sitemap.xml
   ```

---

## 2. Android & iOS Store Signing (Capacitor 8.7.2 — Already Scaffolded!)

The repo already includes bootstrapped **`android/`** (API 24–36, Java 21, Kotlin 2.1.20) and **`ios/`** (iOS 15+, Swift Package Manager) projects with `BlurBubbleBleBridge`, `PrivacyInfo.xcprivacy`, merged permissions, and opaque RGB store icons (`production_assets/store/`).

Run this anytime after changing web code:
```bash
npm ci
npm run cap:sync
npm run cap:verify
```

### Automated Cloud Builds (No Mac Needed to Compile Check!)
Go to **GitHub → Actions → Mobile Native Build (Android & iOS) → Run workflow** (or push a `v*` tag). It compiles:
- **Android**: real installable debug APK (`blurbubble-android-debug-apk`) on `ubuntu-latest` (Java 21).
- **iOS**: real unsigned Simulator `.app` (`blurbubble-ios-simulator-app`) on `macos-latest` (Xcode + SPM).

### Step A — Android Play Store Signing (Google Play Account: $25 one-time)
1. Generate an upload keystore (store securely outside git; `*.jks` and `android/key.properties` are gitignored):
   ```bash
   keytool -genkey -v -keystore blurbubble-upload.jks \
     -alias blurbubble-upload -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Create `android/key.properties` locally (never commit):
   ```properties
   storePassword=YOUR_STORE_PASSWORD
   keyPassword=YOUR_KEY_PASSWORD
   keyAlias=blurbubble-upload
   storeFile=/absolute/path/to/blurbubble-upload.jks
   ```
3. Open `npm run cap:android` in Android Studio → **Build → Generate Signed App Bundle (`.aab`)**, or run `./gradlew bundleRelease`, then upload to **Google Play Internal Testing**.
4. **Play Store Declarations**:
   - **Privacy Policy URL**: `https://YOUR_DOMAIN/privacy.html` (already updated for `BB-BLE-v1` Open Draft, local-only sighting log, and optional self-hosted sync).
   - **App Icon**: `production_assets/store/play-icon-512.png` (512×512 opaque RGB).
   - **Location / Wi-Fi Declaration**: `BLUETOOTH_SCAN` and `NEARBY_WIFI_DEVICES` carry `neverForLocation`. Keep `ACCESS_FINE_LOCATION` only if shipping on-device Safe-Zone geofences / Android Wi-Fi scan results, and explain clearly that location never leaves the device.
   - **Foreground/Background check**: Disclose exact behavior honestly; do **not** claim the app forces locked third-party smart glasses to blur.

### Step B — iOS App Store / TestFlight Signing (Apple Developer: $99/yr, macOS + Xcode required)
1. Open the project on a Mac: `npm run cap:ios` (`ios/App/App.xcodeproj`).
2. Wait for Swift Package Manager (`CapApp-SPM` → `capacitor-swift-pm 8.7.2`) to resolve automatically (no CocoaPods required).
3. Select target **App → Signing & Capabilities → Automatically manage signing**, choose your Apple Developer **Team**, and verify Bundle Identifier is `com.blurbubble.shield`.
4. Confirm `PrivacyInfo.xcprivacy` is listed in **Build Phases → Copy Bundle Resources** and `BlurBubbleBleCapacitorPlugin.swift` is in **Compile Sources** (already wired by `npm run cap:bootstrap`).
5. App Icon (`production_assets/store/app-icon-1024.png`, opaque 1024×1024 RGB with zero alpha) is already installed at `AppIcon-512@2x.png`.
6. Run **Product → Archive → Distribute App → App Store Connect (TestFlight)**.
7. **Apple App Review Notes (Important)**:
   - Clarify honestly that `BB-BLE-v1` is an **open draft protocol**, not an IETF RFC, and that BLE advertising notifies participating compatible receivers rather than modifying locked third-party cameras.
   - Note that iOS Wi-Fi network scanning is honestly reported as unsupported (`supported: false`) due to iOS platform rules.

### Step C — Required Physical-Phone Testing Before Public Launch
Before submitting to Apple/Google review:
- Test BLE peripheral advertising + scanning on **two physical phones** (and/or phone + ESP32-C3 USB receiver).
- Confirm Bluetooth, Camera, Microphone, and Location permission prompts display cleanly and graceful fallbacks appear when denied.
- Verify Android Wi-Fi scan throttling countdown (`4 scans / 2 min`) on real Android 13+ hardware.
- Verify VoiceOver / TalkBack readability, offline cold launch, and background/foreground resume behavior.

---

## 3. Optional Transactional Email (Resend)

Without mail credentials, `POST /api/outreach/send-presentation` operates honestly in simulated queue mode (`simulated: true`).

To enable live delivery, set server-side secrets (never expose in client code):
```env
RESEND_API_KEY="re_..."
OUTREACH_FROM_EMAIL="hello@yourdomain.com"
```
Verify your sending domain DNS records (SPF/DKIM) in Resend, then confirm `/api/health` reports `"emailConfigured": true`.

---

## 4. Optional Google Maps Platform Key

To enable interactive Google Maps tiles inside the radar view, enable Google Maps in the **Google Maps Settings Panel** (or set `GOOGLE_MAPS_PLATFORM_KEY` as a server/build secret on your own host).

- **Restrict your key** in Google Cloud Console to your exact HTTP referrers and only the Maps APIs you use:
  https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys
- **Cost notice**: Usage of Google Maps Platform APIs may incur charges against your Google Cloud billing account in production.
- Confirm `/api/health` reports `"mapsConfigured": true`.

---

## 5. CA-Backed C2PA Content Credentials (Commercial / Enterprise)

BlurBubble currently embeds and verifies standards-compliant **device self-signed ES256** C2PA manifests (`src/lib/c2paProvenance.ts`) for 100% offline consumer privacy.

To upgrade enterprise/OEM exports to a **CA-backed trust list** (recognized automatically by third-party C2PA verifiers):
1. Enroll your organization with a **C2PA-compliant Certificate Authority** (e.g., DigiCert, SSL.com, or Adobe/CAI trust-list partner) for an X.509 email/document/content-signing certificate (ES256/PS256).
2. Store the **private signing key strictly inside a server-side HSM/KMS** (e.g., Cloud KMS, AWS KMS, or Azure Key Vault) — **never ship a CA private key inside client JavaScript or mobile app binaries**.
3. Add a thin authenticated server endpoint that accepts only the **SHA-256 media hash + manifest claim bytes** (never the raw photo/video) and returns the detached X.509 certificate chain + timestamped signature (RFC 3161 TSA).
4. Keep device self-signed ES256 as the default offline fallback so citizen photos never require network access.
