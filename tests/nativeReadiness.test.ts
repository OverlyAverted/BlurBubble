import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function readPngHeader(relPath: string) {
  const buf = fs.readFileSync(path.join(ROOT, relPath));
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${relPath} must be a PNG`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    colorType: buf.readUInt8(25),
  };
}

test('store icons are opaque RGB PNGs meeting Apple/Google requirements', () => {
  const ios = readPngHeader('production_assets/store/app-icon-1024.png');
  assert.equal(ios.width, 1024);
  assert.equal(ios.height, 1024);
  assert.equal(ios.colorType, 2, 'Apple App Store icon must have no alpha channel');

  const play = readPngHeader('production_assets/store/play-icon-512.png');
  assert.equal(play.width, 512);
  assert.equal(play.height, 512);
  assert.equal(play.colorType, 2, 'Play Store icon must be opaque RGB');
});

test('privacy policy and native templates contain no stale RFC-9402 references', () => {
  for (const rel of [
    'public/privacy.html',
    'production_assets/capacitor/Info.plist.fragment.xml',
    'production_assets/capacitor/PrivacyInfo.xcprivacy',
    'production_assets/capacitor/AndroidManifest.permissions.xml',
    'ios/App/App/Info.plist',
  ]) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!/RFC-9402/i.test(content), `${rel} should reference BB-BLE-v1 instead of RFC-9402`);
  }
});

test('Apple PrivacyInfo.xcprivacy declares zero tracking and UserDefaults CA92.1', () => {
  const priv = fs.readFileSync(path.join(ROOT, 'ios/App/App/PrivacyInfo.xcprivacy'), 'utf8');
  assert.ok(priv.includes('<key>NSPrivacyTracking</key>'));
  assert.ok(priv.includes('<false/>'));
  assert.ok(priv.includes('NSPrivacyAccessedAPICategoryUserDefaults'));
  assert.ok(priv.includes('CA92.1'));
});

test('Android and iOS Capacitor projects wire native plugins and match package version', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

  const mainActivity = fs.readFileSync(
    path.join(ROOT, 'android/app/src/main/java/com/blurbubble/shield/MainActivity.java'),
    'utf8'
  );
  assert.ok(mainActivity.includes('registerPlugin(BlurBubbleBleCapacitorPlugin.class)'));

  const kt = fs.readFileSync(
    path.join(ROOT, 'android/app/src/main/java/com/blurbubble/shield/plugins/BlurBubbleBleCapacitorPlugin.kt'),
    'utf8'
  );
  assert.ok(!kt.includes('uuidArr.toList'), 'Kotlin plugin must use MutableSet instead of JSArray.toList');

  const appGradle = fs.readFileSync(path.join(ROOT, 'android/app/build.gradle'), 'utf8');
  assert.ok(appGradle.includes('org.jetbrains.kotlin.android'));
  assert.ok(appGradle.includes(`versionName "${pkg.version}"`));

  const scene = fs.readFileSync(path.join(ROOT, 'ios/App/App/SceneDelegate.swift'), 'utf8');
  assert.ok(scene.includes('registerPluginInstance(BlurBubbleBleCapacitorPlugin())'));

  const pbx = fs.readFileSync(path.join(ROOT, 'ios/App/App.xcodeproj/project.pbxproj'), 'utf8');
  assert.ok(pbx.includes('BlurBubbleBleCapacitorPlugin.swift in Sources'));
  assert.ok(pbx.includes('PrivacyInfo.xcprivacy in Resources'));
  assert.ok(pbx.includes(`MARKETING_VERSION = ${pkg.version};`));
});
