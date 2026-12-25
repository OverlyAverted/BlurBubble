/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-63ab604a'], (function (workbox) { 'use strict';

  importScripts("/sw-share-target.js");
  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "sw-share-target.js",
    "revision": "7c81f34b0ec0ee7971f6a1f33d200e8a"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "2e200bc76468d46b7001dff1bbeb6fb8"
  }, {
    "url": "pwa-512x512.png",
    "revision": "25864f0187294977204ac00875a40871"
  }, {
    "url": "pwa-192x192.png",
    "revision": "0de207416ff18d641fe55079a3644ce6"
  }, {
    "url": "privacy.html",
    "revision": "a6897083cd75ff286fca2f553e4ce57f"
  }, {
    "url": "index.html",
    "revision": "ad60e00ce6a06115f4ea97a0608242af"
  }, {
    "url": "icon.svg",
    "revision": "564548dd0f2cf36024c9bc220513007f"
  }, {
    "url": "favicon.ico",
    "revision": "4bd3b35c8c50d3c221108981bff8860c"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "13fc78d11621de741f6c7e46ecfdb9b3"
  }, {
    "url": "assets/w3cConsentDid-OUpBKRU_.js",
    "revision": null
  }, {
    "url": "assets/vendor-react-V6uSzKoL.js",
    "revision": null
  }, {
    "url": "assets/vendor-qr-C1ZmJo7L.js",
    "revision": null
  }, {
    "url": "assets/vendor-muxers-CGDniUt6.js",
    "revision": null
  }, {
    "url": "assets/vendor-motion-ejDxX4bD.js",
    "revision": null
  }, {
    "url": "assets/vendor-mediapipe-DFIaFnVy.js",
    "revision": null
  }, {
    "url": "assets/vendor-icons-DraWkrqi.js",
    "revision": null
  }, {
    "url": "assets/useModalBehavior-DdnG6UFb.js",
    "revision": null
  }, {
    "url": "assets/rfc9402WireProtocol-C786Ol2l.js",
    "revision": null
  }, {
    "url": "assets/persistenceAdapter-CENf4UXG.js",
    "revision": null
  }, {
    "url": "assets/nativeBleBridge-D78Pulbb.js",
    "revision": null
  }, {
    "url": "assets/index.es-C5y3PBdu.js",
    "revision": null
  }, {
    "url": "assets/index-JDFeYHqm.css",
    "revision": null
  }, {
    "url": "assets/index-Culq8gwX.js",
    "revision": null
  }, {
    "url": "assets/downloadBlob-COhLpCH9.js",
    "revision": null
  }, {
    "url": "assets/c2paProvenance-ByYKfTK-.js",
    "revision": null
  }, {
    "url": "assets/blur.worker-Dfj-xfem.js",
    "revision": null
  }, {
    "url": "assets/WebSerialProvisioner-CrxFihxy.js",
    "revision": null
  }, {
    "url": "assets/VoiceCommandController-Dd0acjbr.js",
    "revision": null
  }, {
    "url": "assets/VenueComplianceStudio-BVX9Uomh.js",
    "revision": null
  }, {
    "url": "assets/UploadDiscoveryPanel-C1AW0UIN.js",
    "revision": null
  }, {
    "url": "assets/TimelineSpecsTab-CQtLdM0b.js",
    "revision": null
  }, {
    "url": "assets/TechSpecs-BLK1lcf8.js",
    "revision": null
  }, {
    "url": "assets/TechOutreachHub-CUv4C7l2.js",
    "revision": null
  }, {
    "url": "assets/TacticalSignalRadar-DBj07hQw.js",
    "revision": null
  }, {
    "url": "assets/StorageChoicePanel-IRmnHZEp.js",
    "revision": null
  }, {
    "url": "assets/SignalHistoryAreaChart-Cheel8qe.js",
    "revision": null
  }, {
    "url": "assets/ShieldTelemetryTooltipPopover-KuTFZkOc.js",
    "revision": null
  }, {
    "url": "assets/ShieldContextMenuPopover-B92DJMyA.js",
    "revision": null
  }, {
    "url": "assets/SecurityAndStatusModals-CO913r_V.js",
    "revision": null
  }, {
    "url": "assets/RealNearbyScanner-LT0bxgrw.js",
    "revision": null
  }, {
    "url": "assets/RadarSweepOverlay-DWUr2ZMu.js",
    "revision": null
  }, {
    "url": "assets/PublicLegalModal-BGUkrd8I.js",
    "revision": null
  }, {
    "url": "assets/ProtocolSiliconLab-B8hK0Try.js",
    "revision": null
  }, {
    "url": "assets/PrivacyToolsDirectoryModal-Cs-b3NSl.js",
    "revision": null
  }, {
    "url": "assets/PrivacyPassportModal-CeDyHTFI.js",
    "revision": null
  }, {
    "url": "assets/PrivacyBeacon-DseAfNH7.js",
    "revision": null
  }, {
    "url": "assets/PhotoPrivacyRedactor-rur2lWG_.js",
    "revision": null
  }, {
    "url": "assets/OemComplianceTab-COxMEu5k.js",
    "revision": null
  }, {
    "url": "assets/OSHomeLauncher-9rFF_E7O.js",
    "revision": null
  }, {
    "url": "assets/NDAGatekeeper-CeVPZ9-x.js",
    "revision": null
  }, {
    "url": "assets/LiveBeaconLinkPanel-Dy0TKneB.js",
    "revision": null
  }, {
    "url": "assets/LazySearchOverlay-zjD20BXY.js",
    "revision": null
  }, {
    "url": "assets/InvestorPitchTab-CfGiduPz.js",
    "revision": null
  }, {
    "url": "assets/HelpCenterModal-CSTB5TGX.js",
    "revision": null
  }, {
    "url": "assets/HardwareRfAudioTab-px-0UdX0.js",
    "revision": null
  }, {
    "url": "assets/HardwareReceiverBenchPanel-Bbak59r2.js",
    "revision": null
  }, {
    "url": "assets/GoogleMapsPrivacyRadar-D5rDW9Kq.js",
    "revision": null
  }, {
    "url": "assets/GlassesScannerTab-D4jLcdAz.js",
    "revision": null
  }, {
    "url": "assets/GlassesHUD-BffWLoVa.js",
    "revision": null
  }, {
    "url": "assets/EncryptedBackupPanel-BPBJ2ASR.js",
    "revision": null
  }, {
    "url": "assets/DeveloperCodeTab-g0kNiyIS.js",
    "revision": null
  }, {
    "url": "assets/CryptoVaultTab-DQPkgVds.js",
    "revision": null
  }, {
    "url": "assets/BeaconSettingsTab-COT6CQOx.js",
    "revision": null
  }, {
    "url": "assets/BeaconRssiGauge-VpP1thLb.js",
    "revision": null
  }, {
    "url": "assets/BeaconRetentionTab-Becl3vkT.js",
    "revision": null
  }, {
    "url": "assets/BeaconLegalTab-CcBAwv3t.js",
    "revision": null
  }, {
    "url": "assets/BeaconLegalAndComplianceTabs-BlqYNs-C.js",
    "revision": null
  }, {
    "url": "assets/BeaconIdentityAndScrubTabs-D3N8qldN.js",
    "revision": null
  }, {
    "url": "assets/BeaconHierarchyAndPerimeterTabs-BqRx9YVV.js",
    "revision": null
  }, {
    "url": "assets/BeaconFacesTab-_e-Po3t3.js",
    "revision": null
  }, {
    "url": "assets/BeaconConnectivityAndLockTabs-DHE_L9kB.js",
    "revision": null
  }, {
    "url": "assets/BeaconAudioTabs-Bfsn3GDw.js",
    "revision": null
  }, {
    "url": "assets/BeaconAudioShieldTab-DW4HL1Rk.js",
    "revision": null
  }, {
    "url": "assets/BatteryPowerAreaChart-CLECXLk1.js",
    "revision": null
  }, {
    "url": "assets/AutomatedShieldEngine-DByPVOYt.js",
    "revision": null
  }, {
    "url": "assets/AudioLab-9PemCZhN.js",
    "revision": null
  }, {
    "url": "assets/AppStoreLaunchModal-C3gSw5ax.js",
    "revision": null
  }, {
    "url": "assets/AiTacticalCopilot-CFYo7AmE.js",
    "revision": null
  }, {
    "url": "assets/AiPrivacyModuleCard-CPVvhrMU.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "13fc78d11621de741f6c7e46ecfdb9b3"
  }, {
    "url": "icon.svg",
    "revision": "564548dd0f2cf36024c9bc220513007f"
  }, {
    "url": "pwa-192x192.png",
    "revision": "0de207416ff18d641fe55079a3644ce6"
  }, {
    "url": "pwa-512x512.png",
    "revision": "25864f0187294977204ac00875a40871"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "2e200bc76468d46b7001dff1bbeb6fb8"
  }, {
    "url": "sw-share-target.js",
    "revision": "7c81f34b0ec0ee7971f6a1f33d200e8a"
  }, {
    "url": "manifest.webmanifest",
    "revision": "7dc3d8c5bacc6aad3982bc9db07730db"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(({
    url
  }) => url.pathname.startsWith("/api/"), new workbox.NetworkOnly(), 'GET');
  workbox.registerRoute(({
    url
  }) => url.pathname.startsWith("/assets/") && /(jspdf|html2canvas|purify|vendor-charts|vendor-maps)/.test(url.pathname), new workbox.CacheFirst({
    "cacheName": "lazy-heavy-assets",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 20,
      maxAgeSeconds: 2592000
    })]
  }), 'GET');

}));
