# BlurBubble Capacitor Native Wrapper Templates (v2.6.0)

Ready-to-drop native packaging files for wrapping `dist/` into **iOS (Xcode)** and **Android (Android Studio)** apps with full **`BB-BLE-v1` TX + RX BLE support (`0xFE69` / `0xFD70`)** — peripheral advertising plus scanning with CRC-16 validation, `-70 dBm` proximity gate, and 10s TTL caching.

## Quick Setup
```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npm run build
npx cap add ios && npx cap add android
npx cap sync
```

## iOS `ios/App/App/Info.plist` Permission Keys
```xml
<key>NSBluetoothAlwaysUsageDescription</key>
<string>BlurBubble broadcasts and scans BB-BLE-v1 privacy opt-out beacons for nearby compatible cameras.</string>
<key>NSBluetoothPeripheralUsageDescription</key>
<string>BlurBubble advertises your rotating anonymous opt-out flag via BLE.</string>
<key>NSCameraUsageDescription</key>
<string>Used strictly on-device to redact bystanders in live camera previews.</string>
<key>NSMicrophoneUsageDescription</key>
<string>Optional microphone input processed locally with voice redaction for video clips.</string>
```

## Android `android/app/src/main/AndroidManifest.xml` Permissions
```xml
<uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" android:usesPermissionFlags="neverForLocation" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
```

Copy `BlurBubbleBleCapacitorPlugin.swift` into `ios/App/App/` and `BlurBubbleBleCapacitorPlugin.kt` into `android/app/src/main/java/com/blurbubble/shield/plugins/` to satisfy the `BlurBubbleBleBridge` contract in `src/lib/nativeBleBridge.ts`. Ready-to-merge XML snippets are included in `Info.plist.fragment.xml` and `AndroidManifest.permissions.xml`.
