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

## 2. Android & iOS Store Signing (Capacitor)

Native packaging requires **macOS + Xcode** (for iOS) and **Android Studio + JDK 17+** (for Android), plus your own Apple Developer ($99/yr) and Google Play Developer ($25) accounts.

### Step A — Scaffold native projects locally
```bash
npm ci
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npm run build
npx cap add ios && npx cap add android
npx cap sync
```
Copy the native BLE plugins from `production_assets/capacitor/` (`BlurBubbleBleCapacitorPlugin.swift` and `BlurBubbleBleCapacitorPlugin.kt`) and add the permission keys listed in `production_assets/capacitor/README.md`.

### Step B — Android Play Store Signing
1. Generate an upload keystore (store securely outside git):
   ```bash
   keytool -genkey -v -keystore blurbubble-upload.jks \
     -alias blurbubble-upload -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Create `android/key.properties` (never commit):
   ```properties
   storePassword=YOUR_STORE_PASSWORD
   keyPassword=YOUR_KEY_PASSWORD
   keyAlias=blurbubble-upload
   storeFile=/absolute/path/to/blurbubble-upload.jks
   ```
3. Build a signed App Bundle (`.aab`) in Android Studio (**Build → Generate Signed App Bundle**) or `./gradlew bundleRelease`, then upload to Google Play **Internal Testing**.

### Step C — iOS App Store / TestFlight Signing
1. Open the project in Xcode: `npx cap open ios`.
2. Select target **App → Signing & Capabilities → Automatically manage signing**, choose your Apple Developer **Team**, and verify Bundle Identifier matches `com.blurbubble.shield` (from `capacitor.config.ts`).
3. Confirm `Info.plist` includes Bluetooth, Camera, and Microphone usage descriptions from `production_assets/capacitor/README.md`.
4. Run **Product → Archive → Distribute App → App Store Connect (TestFlight)**.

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
