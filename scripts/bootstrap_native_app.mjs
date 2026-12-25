#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const appVersion = String(pkg.version || '1.0.0');
const KOTLIN_VERSION = '2.1.20';

function exists(p) {
  return fs.existsSync(p);
}

function read(p) {
  return fs.readFileSync(p, 'utf8');
}

function writeIfChanged(p, content) {
  const prev = exists(p) ? read(p) : null;
  if (prev === content) return false;
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content, 'utf8');
  return true;
}

function copyIfDifferent(src, dest) {
  if (!exists(src)) return false;
  const srcBuf = fs.readFileSync(src);
  if (exists(dest) && fs.readFileSync(dest).equals(srcBuf)) return false;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  return true;
}

function hasImageMagick() {
  try {
    execFileSync('convert', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function patchAndroid() {
  const androidDir = path.join(ROOT, 'android');
  if (!exists(androidDir)) {
    console.log('[skip] android/ not found (run `npx cap add android` first).');
    return;
  }

  // 1. Copy native Kotlin BLE + Wi-Fi plugin
  const ktSrc = path.join(ROOT, 'production_assets/capacitor/BlurBubbleBleCapacitorPlugin.kt');
  const ktDest = path.join(
    androidDir,
    'app/src/main/java/com/blurbubble/shield/plugins/BlurBubbleBleCapacitorPlugin.kt'
  );
  if (copyIfDifferent(ktSrc, ktDest)) {
    console.log('[android] Installed BlurBubbleBleCapacitorPlugin.kt');
  }

  // 2. Enable Kotlin Gradle Plugin in android/build.gradle (required to compile .kt plugins)
  const rootGradlePath = path.join(androidDir, 'build.gradle');
  if (exists(rootGradlePath)) {
    let rootGradle = read(rootGradlePath);
    if (!rootGradle.includes('kotlin-gradle-plugin')) {
      rootGradle = rootGradle.replace(
        /(classpath\s+['"]com\.android\.tools\.build:gradle:[^'"]+['"])/,
        `$1\n        classpath 'org.jetbrains.kotlin:kotlin-gradle-plugin:${KOTLIN_VERSION}'`
      );
      if (writeIfChanged(rootGradlePath, rootGradle)) {
        console.log(`[android] Added Kotlin Gradle plugin ${KOTLIN_VERSION} to android/build.gradle`);
      }
    }
  }

  // 3. Apply kotlin-android plugin, jvmTarget=21, stdlib, and sync versionName in android/app/build.gradle
  const appGradlePath = path.join(androidDir, 'app/build.gradle');
  if (exists(appGradlePath)) {
    let appGradle = read(appGradlePath);
    if (!appGradle.includes('org.jetbrains.kotlin.android')) {
      appGradle = appGradle.replace(
        "apply plugin: 'com.android.application'",
        "apply plugin: 'com.android.application'\napply plugin: 'org.jetbrains.kotlin.android'"
      );
    }
    if (!appGradle.includes('kotlinOptions')) {
      appGradle = appGradle.replace(
        /(\n\s*buildTypes\s*\{)/,
        `\n    compileOptions {\n        sourceCompatibility JavaVersion.VERSION_21\n        targetCompatibility JavaVersion.VERSION_21\n    }\n    kotlinOptions {\n        jvmTarget = '21'\n    }$1`
      );
    }
    if (!appGradle.includes('kotlin-stdlib')) {
      appGradle = appGradle.replace(
        "implementation project(':capacitor-android')",
        `implementation project(':capacitor-android')\n    implementation "org.jetbrains.kotlin:kotlin-stdlib:${KOTLIN_VERSION}"`
      );
    }
    appGradle = appGradle.replace(/versionName\s+"[^"]+"/, `versionName "${appVersion}"`);
    if (writeIfChanged(appGradlePath, appGradle)) {
      console.log(`[android] Configured Kotlin JVM 21 & versionName ${appVersion} in android/app/build.gradle`);
    }
  }

  // 4. Register BlurBubbleBleCapacitorPlugin inside MainActivity.java
  const mainActivityPath = path.join(androidDir, 'app/src/main/java/com/blurbubble/shield/MainActivity.java');
  if (exists(mainActivityPath)) {
    const desired = `package com.blurbubble.shield;

import android.os.Bundle;
import com.blurbubble.shield.plugins.BlurBubbleBleCapacitorPlugin;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BlurBubbleBleCapacitorPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`;
    if (writeIfChanged(mainActivityPath, desired)) {
      console.log('[android] Registered BlurBubbleBleCapacitorPlugin in MainActivity.java');
    }
  }

  // 5. Merge permissions & hardware features idempotently into AndroidManifest.xml
  const manifestPath = path.join(androidDir, 'app/src/main/AndroidManifest.xml');
  const permsFragmentPath = path.join(ROOT, 'production_assets/capacitor/AndroidManifest.permissions.xml');
  if (exists(manifestPath) && exists(permsFragmentPath)) {
    let manifest = read(manifestPath);
    const fragmentLines = read(permsFragmentPath)
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.startsWith('<uses-permission ') || l.startsWith('<uses-feature '));

    const toInsert = [];
    for (const line of fragmentLines) {
      const m = line.match(/android:name="([^"]+)"/);
      if (!m) continue;
      if (!manifest.includes(`android:name="${m[1]}"`)) {
        toInsert.push(`    ${line}`);
      }
    }
    if (toInsert.length > 0) {
      manifest = manifest.replace(
        '</manifest>',
        `${toInsert.join('\n')}\n</manifest>`
      );
      if (writeIfChanged(manifestPath, manifest)) {
        console.log(`[android] Merged ${toInsert.length} permission/feature entries into AndroidManifest.xml`);
      }
    }
  }

  // 6. Set dark slate adaptive icon background (#020617)
  const bgXmlPath = path.join(androidDir, 'app/src/main/res/values/ic_launcher_background.xml');
  if (exists(bgXmlPath)) {
    const bgXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#020617</color>
</resources>
`;
    if (writeIfChanged(bgXmlPath, bgXml)) {
      console.log('[android] Set adaptive icon background to #020617');
    }
  }

  // 7. Generate real Android mipmap icons from production_assets/store/app-icon-1024.png
  const iconSrc = path.join(ROOT, 'production_assets/store/app-icon-1024.png');
  if (exists(iconSrc) && hasImageMagick()) {
    const densities = [
      { name: 'mdpi', legacy: 48, fg: 108 },
      { name: 'hdpi', legacy: 72, fg: 162 },
      { name: 'xhdpi', legacy: 96, fg: 216 },
      { name: 'xxhdpi', legacy: 144, fg: 324 },
      { name: 'xxxhdpi', legacy: 192, fg: 432 },
    ];
    for (const d of densities) {
      const dir = path.join(androidDir, `app/src/main/res/mipmap-${d.name}`);
      fs.mkdirSync(dir, { recursive: true });
      const legacyOut = path.join(dir, 'ic_launcher.png');
      const roundOut = path.join(dir, 'ic_launcher_round.png');
      const fgOut = path.join(dir, 'ic_launcher_foreground.png');
      execFileSync('convert', [iconSrc, '-resize', `${d.legacy}x${d.legacy}`, '-filter', 'Lanczos', legacyOut]);
      execFileSync('convert', [
        iconSrc,
        '-resize',
        `${d.legacy}x${d.legacy}`,
        '(',
        '-size',
        `${d.legacy}x${d.legacy}`,
        'xc:none',
        '-fill',
        'white',
        '-draw',
        `circle ${d.legacy / 2},${d.legacy / 2} ${d.legacy / 2},0`,
        ')',
        '-compose',
        'CopyOpacity',
        '-composite',
        roundOut,
      ]);
      const safeSize = Math.round(d.fg * 0.66);
      execFileSync('convert', [
        '-size',
        `${d.fg}x${d.fg}`,
        'xc:none',
        '(',
        iconSrc,
        '-resize',
        `${safeSize}x${safeSize}`,
        '-filter',
        'Lanczos',
        ')',
        '-gravity',
        'center',
        '-composite',
        fgOut,
      ]);
    }
    console.log('[android] Generated BlurBubble launcher icons (mdpi–xxxhdpi)');
  }
}

function patchIos() {
  const iosDir = path.join(ROOT, 'ios/App/App');
  if (!exists(iosDir)) {
    console.log('[skip] ios/App/App not found (run `npx cap add ios` first).');
    return;
  }

  // 1. Copy Swift plugin & Apple Privacy Manifest
  const swiftSrc = path.join(ROOT, 'production_assets/capacitor/BlurBubbleBleCapacitorPlugin.swift');
  const swiftDest = path.join(iosDir, 'BlurBubbleBleCapacitorPlugin.swift');
  if (copyIfDifferent(swiftSrc, swiftDest)) {
    console.log('[ios] Installed BlurBubbleBleCapacitorPlugin.swift');
  }

  const privSrc = path.join(ROOT, 'production_assets/capacitor/PrivacyInfo.xcprivacy');
  const privDest = path.join(iosDir, 'PrivacyInfo.xcprivacy');
  if (copyIfDifferent(privSrc, privDest)) {
    console.log('[ios] Installed PrivacyInfo.xcprivacy');
  }

  // 2. Copy opaque 1024x1024 App Store icon
  const iconSrc = path.join(ROOT, 'production_assets/store/app-icon-1024.png');
  const iconDest = path.join(iosDir, 'Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png');
  if (copyIfDifferent(iconSrc, iconDest)) {
    console.log('[ios] Installed 1024x1024 opaque AppIcon-512@2x.png');
  }

  // 3. Register local plugin in SceneDelegate via CAPBridgeViewController subclass
  const sceneDelegatePath = path.join(iosDir, 'SceneDelegate.swift');
  if (exists(sceneDelegatePath)) {
    const desiredScene = `import UIKit
import Capacitor

/// Local Capacitor bridge host registering BlurBubbleBleCapacitorPlugin into the App target.
class BlurBubbleBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(BlurBubbleBleCapacitorPlugin())
    }
}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = BlurBubbleBridgeViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
`;
    if (writeIfChanged(sceneDelegatePath, desiredScene)) {
      console.log('[ios] Wired BlurBubbleBridgeViewController plugin registration in SceneDelegate.swift');
    }
  }

  // 4. Merge missing Info.plist permission keys idempotently
  const infoPlistPath = path.join(iosDir, 'Info.plist');
  const fragmentPath = path.join(ROOT, 'production_assets/capacitor/Info.plist.fragment.xml');
  if (exists(infoPlistPath) && exists(fragmentPath)) {
    let plist = read(infoPlistPath);
    const fragment = read(fragmentPath);
    const keyBlocks = fragment.match(/<key>[^<]+<\/key>\s*(?:<string>[\s\S]*?<\/string>|<array>[\s\S]*?<\/array>)/g) || [];
    const additions = [];
    for (const block of keyBlocks) {
      const keyMatch = block.match(/<key>([^<]+)<\/key>/);
      if (!keyMatch) continue;
      if (!plist.includes(`<key>${keyMatch[1]}</key>`)) {
        additions.push(
          block
            .split(/\r?\n/)
            .map((line) => `\t${line}`)
            .join('\n')
        );
      }
    }
    if (additions.length > 0) {
      const closeIdx = plist.lastIndexOf('</dict>');
      if (closeIdx !== -1) {
        plist = `${plist.slice(0, closeIdx)}${additions.join('\n')}\n${plist.slice(closeIdx)}`;
        if (writeIfChanged(infoPlistPath, plist)) {
          console.log(`[ios] Merged ${additions.length} permission/background keys into Info.plist`);
        }
      }
    }
  }

  // 5. Register Swift plugin & PrivacyInfo.xcprivacy inside Xcode project.pbxproj + sync MARKETING_VERSION
  const pbxPath = path.join(ROOT, 'ios/App/App.xcodeproj/project.pbxproj');
  if (exists(pbxPath)) {
    let pbx = read(pbxPath);
    const PLUGIN_BUILD_ID = 'BB0100010000000000000001';
    const PLUGIN_FILE_ID = 'BB0100020000000000000002';
    const PRIV_BUILD_ID = 'BB0100030000000000000003';
    const PRIV_FILE_ID = 'BB0100040000000000000004';

    if (!pbx.includes('BlurBubbleBleCapacitorPlugin.swift')) {
      pbx = pbx.replace(
        '/* End PBXBuildFile section */',
        `\t\t${PLUGIN_BUILD_ID} /* BlurBubbleBleCapacitorPlugin.swift in Sources */ = {isa = PBXBuildFile; fileRef = ${PLUGIN_FILE_ID} /* BlurBubbleBleCapacitorPlugin.swift */; };\n/* End PBXBuildFile section */`
      );
      pbx = pbx.replace(
        '/* End PBXFileReference section */',
        `\t\t${PLUGIN_FILE_ID} /* BlurBubbleBleCapacitorPlugin.swift */ = {isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = BlurBubbleBleCapacitorPlugin.swift; sourceTree = "<group>"; };\n/* End PBXFileReference section */`
      );
      pbx = pbx.replace(
        /(\s+504EC3071FED79650016851F \/\* AppDelegate\.swift \*\/,)/,
        `$1\n\t\t\t\t${PLUGIN_FILE_ID} /* BlurBubbleBleCapacitorPlugin.swift */,`
      );
      pbx = pbx.replace(
        /(\s+504EC3081FED79650016851F \/\* AppDelegate\.swift in Sources \*\/,)/,
        `$1\n\t\t\t\t${PLUGIN_BUILD_ID} /* BlurBubbleBleCapacitorPlugin.swift in Sources */,`
      );
    }

    if (!pbx.includes('PrivacyInfo.xcprivacy')) {
      pbx = pbx.replace(
        '/* End PBXBuildFile section */',
        `\t\t${PRIV_BUILD_ID} /* PrivacyInfo.xcprivacy in Resources */ = {isa = PBXBuildFile; fileRef = ${PRIV_FILE_ID} /* PrivacyInfo.xcprivacy */; };\n/* End PBXBuildFile section */`
      );
      pbx = pbx.replace(
        '/* End PBXFileReference section */',
        `\t\t${PRIV_FILE_ID} /* PrivacyInfo.xcprivacy */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>"; };\n/* End PBXFileReference section */`
      );
      pbx = pbx.replace(
        /(\s+504EC3131FED79650016851F \/\* Info\.plist \*\/,)/,
        `$1\n\t\t\t\t${PRIV_FILE_ID} /* PrivacyInfo.xcprivacy */,`
      );
      pbx = pbx.replace(
        /(\s+50379B232058CBB4000EE86E \/\* capacitor\.config\.json in Resources \*\/,)/,
        `$1\n\t\t\t\t${PRIV_BUILD_ID} /* PrivacyInfo.xcprivacy in Resources */,`
      );
    }

    pbx = pbx.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${appVersion};`);
    if (writeIfChanged(pbxPath, pbx)) {
      console.log(`[ios] Updated Xcode project.pbxproj (Swift plugin, PrivacyInfo.xcprivacy, MARKETING_VERSION=${appVersion})`);
    }
  }
}

patchAndroid();
patchIos();
console.log('[done] Native Capacitor bootstrap complete.');
