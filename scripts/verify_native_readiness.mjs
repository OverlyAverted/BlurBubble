#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];
const warnings = [];
const passed = [];

function check(label, ok, detail = '') {
  if (ok) {
    passed.push(label);
    console.log(`  PASS  ${label}${detail ? ` (${detail})` : ''}`);
  } else {
    errors.push(`${label}${detail ? `: ${detail}` : ''}`);
    console.error(`  FAIL  ${label}${detail ? ` (${detail})` : ''}`);
  }
}

function warn(label, detail = '') {
  warnings.push(`${label}${detail ? `: ${detail}` : ''}`);
  console.warn(`  WARN  ${label}${detail ? ` (${detail})` : ''}`);
}

function readPngHeader(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 26 || !buf.subarray(0, 8).equals(sig)) return null;
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    colorType: buf.readUInt8(25), // 2 = RGB (no alpha), 6 = RGBA
    bytes: buf.length,
  };
}

console.log('BlurBubble Native App Store Readiness Check');
console.log('-------------------------------------------');

// 1. Package & Capacitor dependencies
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
for (const dep of ['@capacitor/core', '@capacitor/cli', '@capacitor/android', '@capacitor/ios']) {
  check(`dependency ${dep}`, Boolean(pkg.dependencies?.[dep]), pkg.dependencies?.[dep] || 'missing');
}

// 2. Capacitor config
const capConfig = fs.readFileSync(path.join(ROOT, 'capacitor.config.ts'), 'utf8');
check('capacitor.config.ts appId', capConfig.includes("appId: 'com.blurbubble.shield'"));
check('capacitor.config.ts webDir', capConfig.includes("webDir: 'dist'"));
check('capacitor.config.ts mixed content disabled', capConfig.includes('allowMixedContent: false'));

// 3. Store icons (opaque RGB, no alpha)
const iosIconPath = path.join(ROOT, 'production_assets/store/app-icon-1024.png');
if (fs.existsSync(iosIconPath)) {
  const hdr = readPngHeader(iosIconPath);
  check(
    'App Store icon 1024x1024 opaque RGB',
    Boolean(hdr && hdr.width === 1024 && hdr.height === 1024 && hdr.colorType === 2),
    hdr ? `${hdr.width}x${hdr.height}, colorType=${hdr.colorType}` : 'invalid PNG'
  );
} else {
  check('App Store icon 1024x1024 exists', false, 'production_assets/store/app-icon-1024.png missing');
}

const playIconPath = path.join(ROOT, 'production_assets/store/play-icon-512.png');
if (fs.existsSync(playIconPath)) {
  const hdr = readPngHeader(playIconPath);
  check(
    'Play Store icon 512x512 opaque RGB',
    Boolean(hdr && hdr.width === 512 && hdr.height === 512 && hdr.colorType === 2),
    hdr ? `${hdr.width}x${hdr.height}, colorType=${hdr.colorType}` : 'invalid PNG'
  );
} else {
  check('Play Store icon 512x512 exists', false, 'production_assets/store/play-icon-512.png missing');
}

// 4. Privacy policy & native template accuracy (no stale RFC-9402)
const textFiles = [
  'public/privacy.html',
  'production_assets/capacitor/Info.plist.fragment.xml',
  'production_assets/capacitor/PrivacyInfo.xcprivacy',
  'production_assets/capacitor/AndroidManifest.permissions.xml',
];
for (const rel of textFiles) {
  const full = path.join(ROOT, rel);
  const exists = fs.existsSync(full);
  check(`${rel} exists`, exists);
  if (exists) {
    const content = fs.readFileSync(full, 'utf8');
    check(`${rel} has no stale RFC-9402`, !/RFC-9402/i.test(content));
  }
}

const privManifest = fs.readFileSync(path.join(ROOT, 'production_assets/capacitor/PrivacyInfo.xcprivacy'), 'utf8');
check('PrivacyInfo.xcprivacy declares NSPrivacyTracking=false', privManifest.includes('<key>NSPrivacyTracking</key>') && privManifest.includes('<false/>'));
check('PrivacyInfo.xcprivacy declares UserDefaults CA92.1', privManifest.includes('NSPrivacyAccessedAPICategoryUserDefaults') && privManifest.includes('CA92.1'));

// 5. Android generated native project checks
if (fs.existsSync(path.join(ROOT, 'android'))) {
  const ktPlugin = path.join(ROOT, 'android/app/src/main/java/com/blurbubble/shield/plugins/BlurBubbleBleCapacitorPlugin.kt');
  check('android plugin BlurBubbleBleCapacitorPlugin.kt copied', fs.existsSync(ktPlugin));
  if (fs.existsSync(ktPlugin)) {
    const kt = fs.readFileSync(ktPlugin, 'utf8');
    check('android plugin avoids JSArray.toList crash', !kt.includes('uuidArr.toList'));
  }

  const mainActivity = fs.readFileSync(path.join(ROOT, 'android/app/src/main/java/com/blurbubble/shield/MainActivity.java'), 'utf8');
  check('android MainActivity registers plugin', mainActivity.includes('registerPlugin(BlurBubbleBleCapacitorPlugin.class)'));

  const appGradle = fs.readFileSync(path.join(ROOT, 'android/app/build.gradle'), 'utf8');
  check('android build.gradle applies kotlin-android', appGradle.includes('org.jetbrains.kotlin.android'));
  check('android versionName synced to package.json', appGradle.includes(`versionName "${pkg.version}"`), pkg.version);

  const manifest = fs.readFileSync(path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
  for (const perm of ['BLUETOOTH_SCAN', 'BLUETOOTH_ADVERTISE', 'BLUETOOTH_CONNECT', 'NEARBY_WIFI_DEVICES', 'CAMERA', 'POST_NOTIFICATIONS']) {
    check(`AndroidManifest includes ${perm}`, manifest.includes(`android.permission.${perm}`));
  }
} else {
  warn('android/ directory not generated yet');
}

// 6. iOS generated native project checks
if (fs.existsSync(path.join(ROOT, 'ios/App/App'))) {
  check('ios plugin BlurBubbleBleCapacitorPlugin.swift copied', fs.existsSync(path.join(ROOT, 'ios/App/App/BlurBubbleBleCapacitorPlugin.swift')));
  check('ios PrivacyInfo.xcprivacy copied', fs.existsSync(path.join(ROOT, 'ios/App/App/PrivacyInfo.xcprivacy')));

  const scene = fs.readFileSync(path.join(ROOT, 'ios/App/App/SceneDelegate.swift'), 'utf8');
  check('ios SceneDelegate registers plugin bridge', scene.includes('registerPluginInstance(BlurBubbleBleCapacitorPlugin())'));

  const plist = fs.readFileSync(path.join(ROOT, 'ios/App/App/Info.plist'), 'utf8');
  for (const key of ['NSBluetoothAlwaysUsageDescription', 'NSBluetoothPeripheralUsageDescription', 'NSCameraUsageDescription', 'NSMicrophoneUsageDescription', 'NSLocationWhenInUseUsageDescription', 'UIBackgroundModes']) {
    check(`Info.plist includes ${key}`, plist.includes(`<key>${key}</key>`));
  }
  check('Info.plist has no stale RFC-9402', !/RFC-9402/i.test(plist));

  const pbx = fs.readFileSync(path.join(ROOT, 'ios/App/App.xcodeproj/project.pbxproj'), 'utf8');
  check('Xcode pbxproj compiles BlurBubbleBleCapacitorPlugin.swift', pbx.includes('BlurBubbleBleCapacitorPlugin.swift in Sources'));
  check('Xcode pbxproj bundles PrivacyInfo.xcprivacy', pbx.includes('PrivacyInfo.xcprivacy in Resources'));
  check('Xcode MARKETING_VERSION synced', pbx.includes(`MARKETING_VERSION = ${pkg.version};`), pkg.version);

  const iosBundledIcon = readPngHeader(path.join(ROOT, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'));
  check(
    'ios AppIcon-512@2x.png is 1024x1024 opaque RGB',
    Boolean(iosBundledIcon && iosBundledIcon.width === 1024 && iosBundledIcon.height === 1024 && iosBundledIcon.colorType === 2)
  );
} else {
  warn('ios/App/App directory not generated yet');
}

// 7. Ensure no signing keys/secrets are tracked in git
try {
  const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split(/\r?\n/);
  const forbidden = tracked.filter((f) => /\.(jks|keystore|p12|mobileprovision|key|pem)$|key\.properties$|local\.properties$/i.test(f));
  check('no signing keys tracked in git', forbidden.length === 0, forbidden.join(', '));
} catch {
  warn('git ls-files skipped (not a git checkout)');
}

console.log('-------------------------------------------');
console.log(`Summary: ${passed.length} passed, ${warnings.length} warnings, ${errors.length} failed.`);
if (errors.length > 0) {
  process.exit(1);
}
