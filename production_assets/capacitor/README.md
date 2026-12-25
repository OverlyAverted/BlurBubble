# BlurBubble Capacitor Native Wrapper (Capacitor 8.7.2, v2.6.0)

The repository already ships **real, bootstrapped `android/` and `ios/` Capacitor 8.7.2 projects** wired to `com.blurbubble.shield` with full **`BB-BLE-v1` (Open Draft, non-IETF)** TX/RX BLE support (`0xFE69` / `0xFD70`), unwanted tracker & smart-glasses cue scanning, and Android Wi-Fi network scanning.

## What Is Already Wired
- **Dependencies**: `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/ios` (`^8.7.2`, Node 22 compatible).
- **Android (`android/`, API 24–36, Java 21, Kotlin 2.1.20)**:
  - `BlurBubbleBleCapacitorPlugin.kt` installed and registered inside `MainActivity.java`.
  - Permissions merged into `android/app/src/main/AndroidManifest.xml` (`BLUETOOTH_SCAN`, `BLUETOOTH_ADVERTISE`, `BLUETOOTH_CONNECT`, `NEARBY_WIFI_DEVICES` with `neverForLocation`, `ACCESS_WIFI_STATE`, `CHANGE_WIFI_STATE`, `ACCESS_FINE_LOCATION`, `CAMERA`, `RECORD_AUDIO`, `VIBRATE`).
  - Opaque BlurBubble launcher icons (`mdpi`–`xxxhdpi`) with `#020617` adaptive background and `versionName "2.6.0"`.
- **iOS (`ios/`, iOS 15+, Swift Package Manager)**:
  - `BlurBubbleBleCapacitorPlugin.swift` compiled into `App` target (`project.pbxproj`) and registered via `BlurBubbleBridgeViewController` in `SceneDelegate.swift`.
  - Mandatory Apple Privacy Manifest (`PrivacyInfo.xcprivacy`) bundled into `App` target (`NSPrivacyTracking: false`, `UserDefaults` `CA92.1`).
  - Accurate App-Review usage descriptions merged into `ios/App/App/Info.plist`.
  - Opaque 1024×1024 RGB `AppIcon-512@2x.png` (`colorType=2`, zero alpha channel) and `MARKETING_VERSION = 2.6.0`.

## Daily Commands
```bash
npm run cap:sync      # Builds dist/, runs npx cap sync, re-applies bootstrap patches
npm run cap:verify    # Validates config, opaque icons, manifests, PrivacyInfo, PBXProj & git secrets
npm run cap:android   # Opens android/ in Android Studio
npm run cap:ios       # Opens ios/App/App.xcodeproj in Xcode (macOS only)
```

## Store Icons
- Apple App Store Connect (opaque RGB 1024×1024): `production_assets/store/app-icon-1024.png`
- Google Play Console (opaque RGB 512×512): `production_assets/store/play-icon-512.png`

## Honest Platform Limits
- **Android Wi-Fi scans**: Throttled by Android OS to 4 foreground scans per 2 minutes. `ACCESS_FINE_LOCATION` requires a Google Play Console permissions declaration if kept for Wi-Fi/geofence features.
- **iOS Wi-Fi scans**: Apple blocks third-party apps from listing nearby Wi-Fi networks; the plugin honestly returns `supported: false`.
- **Signing & store release**: Use `docs/STORE_SIGNING_AND_CREDENTIALS.md` for upload keystores, TestFlight, and Google Play Internal Testing.
