import { decodeRfc9402HexFrame, bytesToHexSpaced, DecodedRfc9402Frame } from './rfc9402WireProtocol';

export type MobileBleRuntimePlatform =
  | 'capacitor-ios'
  | 'capacitor-android'
  | 'react-native-webview'
  | 'web-bluetooth-central'
  | 'browser-no-ble';

export interface MobileBleRuntimeCapabilities {
  platform: MobileBleRuntimePlatform;
  canAdvertisePeripheral: boolean;
  canScanCentral: boolean;
  bridgePluginDetected: boolean;
  summary: string;
}

export interface NativeBleBroadcastResult {
  started: boolean;
  runtime: MobileBleRuntimePlatform;
  mode: 'native-peripheral-active' | 'web-browser-central-only';
  message: string;
  frameHex?: string;
}

export interface BleGattProbeResult {
  connected: boolean;
  deviceName: string;
  deviceId: string;
  batteryPercent: number | null;
  manufacturerName: string | null;
  firmwareRevision: string | null;
  rawFrameHex: string | null;
  decodedRfc9402: DecodedRfc9402Frame | null;
  reason?: string;
}

interface NativeNearbyBleDevicePayload {
  id: string;
  localName?: string;
  rssiDbm?: number;
  serviceUuids?: string[];
  manufacturerCompanyIds?: number[];
  manufacturerDataHexById?: Record<string, string>;
  serviceDataHexByUuid?: Record<string, string>;
  lastSeenEpochSec?: number;
}

interface NativeWifiNetworkPayload {
  ssid?: string;
  bssid?: string;
  rssiDbm?: number;
  security?: string;
  ageSeconds?: number;
}

export interface NativeWifiScanResponse {
  supported: boolean;
  throttled: boolean;
  nextScanAvailableInSec: number;
  networks: NativeWifiNetworkPayload[];
  reason?: string;
}

export interface NearbyScanCapabilities {
  runtime: MobileBleRuntimePlatform;
  nativeAllBleScan: boolean;
  nativeWifiScan: boolean;
  webBluetoothPicker: boolean;
  webSerialAvailable: boolean;
  wifiNote: string;
  bleNote: string;
}

interface CapacitorBridgePlugin {
  isHardwareSupported?: () => Promise<boolean | { supported: boolean; supportsAllNearbyScan?: boolean; supportsWifiScan?: boolean }>;
  startSignal?: (options: {
    secretKey: string;
    compactFrameHex: string;
    extendedAdHex: string;
    rotationEpochSec: number;
  }) => Promise<boolean | { started: boolean }>;
  stopSignal?: () => Promise<boolean | { stopped: boolean }>;
  startScanning?: (options?: { minRssiDbm?: number; includeAllNearby?: boolean }) => Promise<{ scanning?: boolean }>;
  stopScanning?: () => Promise<{ stopped?: boolean }>;
  getNearbyDevices?: () => Promise<{ devices?: NativeNearbyBleDevicePayload[] }>;
  getNearbyWifiNetworks?: (options?: { forceRefresh?: boolean }) => Promise<NativeWifiScanResponse>;
}

function getCapacitorGlobal(): {
  getPlatform?: () => string;
  isNativePlatform?: () => boolean;
  Plugins?: { BlurBubbleBleBridge?: CapacitorBridgePlugin };
} | null {
  const g = globalThis as unknown as {
    Capacitor?: {
      getPlatform?: () => string;
      isNativePlatform?: () => boolean;
      Plugins?: { BlurBubbleBleBridge?: CapacitorBridgePlugin };
    };
  };
  return g?.Capacitor ?? null;
}

function getReactNativeWebView(): { postMessage?: (payload: string) => void } | null {
  const g = globalThis as unknown as {
    ReactNativeWebView?: { postMessage?: (payload: string) => void };
  };
  return g?.ReactNativeWebView ?? null;
}

/**
 * Inspects the runtime host environment truthfully:
 * detects Capacitor native bridge (iOS/Android peripheral capable), RN WebView,
 * Chromium Web Bluetooth (Central-only), or unsupported browser sandbox.
 */
export function detectMobileBleRuntime(): MobileBleRuntimeCapabilities {
  const cap = getCapacitorGlobal();
  if (cap?.isNativePlatform?.() || cap?.Plugins?.BlurBubbleBleBridge) {
    const plat = cap.getPlatform?.() === 'android' ? 'capacitor-android' : 'capacitor-ios';
    const hasPlugin = Boolean(cap.Plugins?.BlurBubbleBleBridge?.startSignal);
    return {
      platform: plat,
      canAdvertisePeripheral: hasPlugin,
      canScanCentral: true,
      bridgePluginDetected: hasPlugin,
      summary: hasPlugin
        ? `Capacitor ${plat === 'capacitor-android' ? 'Android' : 'iOS'} native BLE Peripheral bridge active (0xFE69 / 0xFD70).`
        : `Capacitor ${plat} shell detected; install BlurBubbleBleBridge plugin to advertise BLE peripherals.`,
    };
  }

  const rn = getReactNativeWebView();
  if (rn?.postMessage) {
    return {
      platform: 'react-native-webview',
      canAdvertisePeripheral: true,
      canScanCentral: true,
      bridgePluginDetected: true,
      summary: 'React Native WebView host detected; routing BB-BLE-v1 startSignal/stopSignal commands to native bridge.',
    };
  }

  const hasWebBluetooth = typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  if (hasWebBluetooth) {
    return {
      platform: 'web-bluetooth-central',
      canAdvertisePeripheral: false,
      canScanCentral: true,
      bridgePluginDetected: false,
      summary:
        'Desktop/Android Web Bluetooth (Central Scanner only). Browsers cannot advertise 0xFE69 peripherals; use USB Web Serial hardware or Capacitor native wrapper for full advertising.',
    };
  }

  return {
    platform: 'browser-no-ble',
    canAdvertisePeripheral: false,
    canScanCentral: false,
    bridgePluginDetected: false,
    summary:
      'Browser lacks Web Bluetooth & native bridge. Wrap dist/ via Capacitor (iOS CoreBluetooth / Android BluetoothLeAdvertiser) or flash USB ESP32/nRF52.',
  };
}

export async function startNativeBleBroadcast(params: {
  secretKey: string;
  compactFrameHex: string;
  extendedAdHex: string;
  rotationEpochSec: 90 | 300;
}): Promise<NativeBleBroadcastResult> {
  const runtime = detectMobileBleRuntime();
  const cap = getCapacitorGlobal();
  const plugin = cap?.Plugins?.BlurBubbleBleBridge;

  if (plugin?.startSignal) {
    try {
      await plugin.startSignal(params);
      return {
        started: true,
        runtime: runtime.platform,
        mode: 'native-peripheral-active',
        frameHex: params.compactFrameHex,
        message: `Native ${runtime.platform} peripheral broadcasting 0xFE69 BB-BLE-v1 beacon.`,
      };
    } catch (err) {
      return {
        started: false,
        runtime: runtime.platform,
        mode: 'web-browser-central-only',
        message: err instanceof Error ? err.message : 'Native BLE startSignal rejected by OS.',
      };
    }
  }

  const rn = getReactNativeWebView();
  if (rn?.postMessage) {
    rn.postMessage(
      JSON.stringify({
        bridge: 'BlurBubbleBleBridge',
        action: 'startSignal',
        payload: params,
      })
    );
    return {
      started: true,
      runtime: 'react-native-webview',
      mode: 'native-peripheral-active',
      frameHex: params.compactFrameHex,
      message: 'Dispatched BB-BLE-v1 peripheral broadcast command to React Native host bridge.',
    };
  }

  return {
    started: false,
    runtime: runtime.platform,
    mode: 'web-browser-central-only',
    frameHex: params.compactFrameHex,
    message:
      'Browser runtime cannot broadcast raw BLE advertisements directly. Package with Capacitor or flash an ESP32/nRF52 over USB Web Serial.',
  };
}

export async function stopNativeBleBroadcast(): Promise<{ stopped: boolean; message: string }> {
  const cap = getCapacitorGlobal();
  const plugin = cap?.Plugins?.BlurBubbleBleBridge;
  if (plugin?.stopSignal) {
    await plugin.stopSignal();
    return { stopped: true, message: 'Native BLE peripheral stopped cleanly.' };
  }

  const rn = getReactNativeWebView();
  if (rn?.postMessage) {
    rn.postMessage(JSON.stringify({ bridge: 'BlurBubbleBleBridge', action: 'stopSignal' }));
    return { stopped: true, message: 'Dispatched stopSignal to React Native host bridge.' };
  }

  return { stopped: false, message: 'No native BLE peripheral plugin active in browser mode.' };
}

/**
 * Probes a nearby BLE peripheral over Web Bluetooth GATT, attempting to read
 * Battery Service, Device Information, and BlurBubble 0xFE69 / 0xFD70 payload characteristics.
 */
export async function probeNearbyBleRfc9402Device(
  filterOnlyBlurBubble: boolean = false
): Promise<BleGattProbeResult> {
  if (typeof navigator === 'undefined' || !('bluetooth' in navigator)) {
    return {
      connected: false,
      deviceName: 'Unavailable',
      deviceId: '',
      batteryPercent: null,
      manufacturerName: null,
      firmwareRevision: null,
      rawFrameHex: null,
      decodedRfc9402: null,
      reason: 'Web Bluetooth API is not supported in this browser (requires Chrome/Edge/Bluefy).',
    };
  }

  const bt = (navigator as unknown as {
    bluetooth: {
      requestDevice: (options: Record<string, unknown>) => Promise<{
        id: string;
        name?: string;
        gatt?: {
          connected: boolean;
          connect: () => Promise<{
            disconnect: () => void;
            getPrimaryService: (uuid: number | string) => Promise<{
              getCharacteristic: (uuid: number | string) => Promise<{
                readValue: () => Promise<DataView>;
              }>;
              getCharacteristics: () => Promise<
                Array<{
                  uuid: string;
                  properties: { read: boolean };
                  readValue: () => Promise<DataView>;
                }>
              >;
            }>;
          }>;
        };
      }>;
    };
  }).bluetooth;

  try {
    const requestOptions = filterOnlyBlurBubble
      ? {
          filters: [{ services: [0xfe69] }, { services: [0xfd70] }],
          optionalServices: ['battery_service', 'device_information', 0xfe69, 0xfd70],
        }
      : {
          acceptAllDevices: true,
          optionalServices: ['battery_service', 'device_information', 0xfe69, 0xfd70],
        };

    const device = await bt.requestDevice(requestOptions);
    const server = await device.gatt?.connect();
    if (!server) {
      return {
        connected: false,
        deviceName: device.name || 'Unnamed BLE Device',
        deviceId: device.id,
        batteryPercent: null,
        manufacturerName: null,
        firmwareRevision: null,
        rawFrameHex: null,
        decodedRfc9402: null,
        reason: 'GATT server unavailable on selected device.',
      };
    }

    let batteryPercent: number | null = null;
    let manufacturerName: string | null = null;
    let firmwareRevision: string | null = null;
    let rawFrameHex: string | null = null;
    let decodedRfc9402: DecodedRfc9402Frame | null = null;

    try {
      const battService = await server.getPrimaryService('battery_service');
      const battChar = await battService.getCharacteristic('battery_level');
      const dv = await battChar.readValue();
      batteryPercent = dv.getUint8(0);
    } catch {
      // Optional service absent
    }

    try {
      const infoService = await server.getPrimaryService('device_information');
      const decoder = new TextDecoder();
      try {
        const mfgChar = await infoService.getCharacteristic('manufacturer_name_string');
        const dv = await mfgChar.readValue();
        manufacturerName =
          decoder.decode(new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength)).replace(/\0/g, '').trim() ||
          null;
      } catch {}
      try {
        const fwChar = await infoService.getCharacteristic('firmware_revision_string');
        const dv = await fwChar.readValue();
        firmwareRevision =
          decoder.decode(new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength)).replace(/\0/g, '').trim() ||
          null;
      } catch {}
    } catch {
      // Optional service absent
    }

    for (const serviceUuid of [0xfe69, 0xfd70]) {
      try {
        const bbService = await server.getPrimaryService(serviceUuid);
        const chars = await bbService.getCharacteristics();
        for (const ch of chars) {
          if (!ch.properties.read) continue;
          try {
            const dv = await ch.readValue();
            const bytes = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
            rawFrameHex = bytesToHexSpaced(bytes);
            decodedRfc9402 = decodeRfc9402HexFrame(rawFrameHex);
            break;
          } catch {
            // Skip unreadable characteristic
          }
        }
        if (rawFrameHex) break;
      } catch {
        // Service not exposed on device
      }
    }

    return {
      connected: true,
      deviceName: device.name || 'Unnamed BLE Beacon',
      deviceId: device.id,
      batteryPercent,
      manufacturerName,
      firmwareRevision,
      rawFrameHex,
      decodedRfc9402,
    };
  } catch (err) {
    return {
      connected: false,
      deviceName: 'Scan Cancelled / Error',
      deviceId: '',
      batteryPercent: null,
      manufacturerName: null,
      firmwareRevision: null,
      rawFrameHex: null,
      decodedRfc9402: null,
      reason: err instanceof Error ? err.message : 'Bluetooth scan cancelled.',
    };
  }
}

export function detectNearbyScanCapabilities(): NearbyScanCapabilities {
  const base = detectMobileBleRuntime();
  const plugin = getCapacitorGlobal()?.Plugins?.BlurBubbleBleBridge;
  const nativeAllBleScan = Boolean(plugin?.startScanning && plugin?.getNearbyDevices);
  const nativeWifiScan = base.platform === 'capacitor-android' && Boolean(plugin?.getNearbyWifiNetworks);
  const webBluetoothPicker = typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  const webSerialAvailable = typeof navigator !== 'undefined' && 'serial' in navigator;

  let bleNote = '';
  if (nativeAllBleScan) {
    bleNote = `Native ${base.platform === 'capacitor-android' ? 'Android' : 'iOS'} continuous BLE scanning active (BB-BLE-v1, trackers, glasses cues, generic BLE).`;
  } else if (webBluetoothPicker) {
    bleNote = 'Browser mode supports picking one BLE device at a time via Web Bluetooth (Android/Desktop Chrome). Background multi-device sweeps require the native app or a USB ESP32-C3.';
  } else {
    bleNote = 'This browser lacks Web Bluetooth (e.g., iOS Safari). Use a USB ESP32-C3 receiver on desktop Chrome or wrap the app with Capacitor for real BLE scanning.';
  }

  let wifiNote = '';
  if (nativeWifiScan) {
    wifiNote = 'Android native Wi-Fi scanning available (throttled by OS to 4 scans per 2 minutes foreground).';
  } else if (base.platform === 'capacitor-ios') {
    wifiNote = 'Apple iOS blocks third-party apps from scanning nearby Wi-Fi network lists.';
  } else {
    wifiNote = 'Web browsers cannot scan nearby Wi-Fi networks. Wi-Fi hotspot detection is available in the Android Capacitor build.';
  }

  return {
    runtime: base.platform,
    nativeAllBleScan,
    nativeWifiScan,
    webBluetoothPicker,
    webSerialAvailable,
    bleNote,
    wifiNote,
  };
}

export async function startNativeNearbyScan(minRssiDbm = -95): Promise<{ started: boolean; message: string }> {
  const plugin = getCapacitorGlobal()?.Plugins?.BlurBubbleBleBridge;
  if (!plugin?.startScanning) {
    return { started: false, message: 'Continuous native BLE scan plugin is not installed in browser mode.' };
  }
  try {
    await plugin.startScanning({ minRssiDbm, includeAllNearby: true });
    return { started: true, message: 'Continuous native BLE scan started.' };
  } catch (err) {
    return {
      started: false,
      message: err instanceof Error ? err.message : 'Native BLE scan permission denied or Bluetooth off.',
    };
  }
}

export async function stopNativeNearbyScan(): Promise<{ stopped: boolean }> {
  const plugin = getCapacitorGlobal()?.Plugins?.BlurBubbleBleBridge;
  if (!plugin?.stopScanning) return { stopped: false };
  try {
    await plugin.stopScanning();
    return { stopped: true };
  } catch {
    return { stopped: false };
  }
}

export async function getNativeNearbyDevices(): Promise<NativeNearbyBleDevicePayload[]> {
  const plugin = getCapacitorGlobal()?.Plugins?.BlurBubbleBleBridge;
  if (!plugin?.getNearbyDevices) return [];
  try {
    const res = await plugin.getNearbyDevices();
    return Array.isArray(res?.devices) ? res.devices : [];
  } catch {
    return [];
  }
}

export async function scanNativeWifiNetworks(forceRefresh = false): Promise<NativeWifiScanResponse> {
  const caps = detectNearbyScanCapabilities();
  const plugin = getCapacitorGlobal()?.Plugins?.BlurBubbleBleBridge;
  if (!plugin?.getNearbyWifiNetworks) {
    return {
      supported: false,
      throttled: false,
      nextScanAvailableInSec: 0,
      networks: [],
      reason: caps.wifiNote,
    };
  }
  try {
    return await plugin.getNearbyWifiNetworks({ forceRefresh });
  } catch (err) {
    return {
      supported: caps.nativeWifiScan,
      throttled: false,
      nextScanAvailableInSec: 0,
      networks: [],
      reason: err instanceof Error ? err.message : 'Unable to read Android Wi-Fi scan results.',
    };
  }
}

export const CAPACITOR_CLI_BOOT_STEPS = [
  'npm run cap:sync',
  'npm run cap:verify',
  'npm run cap:android',
  'npm run cap:ios',
];
