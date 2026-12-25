import test from 'node:test';
import assert from 'node:assert/strict';
import capacitorConfig from '../capacitor.config.ts';
import {
  buildRfc9402CompactFrame,
  bytesToHexSpaced,
  decodeRfc9402HexFrame,
  deriveEphemeralWireToken,
  extractRfc9402HexFromSerialLine,
  runDeterministicHardwareVectorSelfTest,
} from '../src/lib/rfc9402WireProtocol.ts';
import {
  CAPACITOR_CLI_BOOT_STEPS,
  detectMobileBleRuntime,
  startNativeBleBroadcast,
  stopNativeBleBroadcast,
} from '../src/lib/nativeBleBridge.ts';

test('runDeterministicHardwareVectorSelfTest passes all compact, CRC tamper, and extended AD checks', () => {
  const result = runDeterministicHardwareVectorSelfTest();
  assert.equal(result.allPassed, true);
  assert.equal(result.checks.length, 3);
  for (const check of result.checks) {
    assert.equal(check.passed, true, `Vector check failed: ${check.name}`);
  }
});

test('deriveEphemeralWireToken stays deterministic across epoch 0 and epoch 123456', async () => {
  const epochZeroA = await deriveEphemeralWireToken('bb-hw-vector-seed', 0, 300, 8);
  const epochZeroB = await deriveEphemeralWireToken('bb-hw-vector-seed', 299, 300, 8);
  const epochLater = await deriveEphemeralWireToken('bb-hw-vector-seed', 123456, 300, 8);

  assert.equal(epochZeroA.epochBucket, 0);
  assert.equal(epochZeroA.tokenHex, epochZeroB.tokenHex);
  assert.notEqual(epochZeroA.tokenHex, epochLater.tokenHex);

  const frame0 = buildRfc9402CompactFrame({
    privacyLevel: 'strict_blur',
    emergencyOverride: false,
    childProtectionTag: false,
    tokenBytes: epochZeroA.tokenBytes,
  });
  const decoded0 = decodeRfc9402HexFrame(bytesToHexSpaced(frame0));
  assert.equal(decoded0.valid, true);
  assert.equal(decoded0.checksumValid, true);
});

test('extractRfc9402HexFromSerialLine decodes noisy UART telemetry and rejects invalid text', async () => {
  const token = await deriveEphemeralWireToken('uart-probe-seed', 123456, 90, 8);
  const frame = buildRfc9402CompactFrame({
    privacyLevel: 'emoji',
    emergencyOverride: true,
    childProtectionTag: true,
    tokenBytes: token.tokenBytes,
  });
  const spacedHex = bytesToHexSpaced(frame);
  const compactHex = spacedHex.replace(/\s+/g, '');

  const noisyLogLine = `[12:04:11.982] BB_TX_HEX=${spacedHex} rssi=-58dBm`;
  const decodedSpaced = extractRfc9402HexFromSerialLine(noisyLogLine);
  assert.ok(decodedSpaced);
  assert.equal(decodedSpaced.valid, true);
  assert.equal(decodedSpaced.privacyLevel, 'emoji');
  assert.equal(decodedSpaced.emergencyOverride, true);
  assert.equal(decodedSpaced.childProtectionTag, true);

  const contiguousLine = `TX_OK 0x${compactHex} crc=ok`;
  const decodedContiguous = extractRfc9402HexFromSerialLine(contiguousLine);
  assert.ok(decodedContiguous);
  assert.equal(decodedContiguous.valid, true);
  assert.equal(decodedContiguous.ephemeralTokenHex, token.tokenHex);

  assert.equal(extractRfc9402HexFromSerialLine('READY: Waiting for serial command...'), null);
  assert.equal(extractRfc9402HexFromSerialLine(''), null);
});

test('nativeBleBridge reports honest web fallback and routes Capacitor plugin broadcasts when present', async () => {
  const caps = detectMobileBleRuntime();
  assert.equal(caps.canAdvertisePeripheral, false);
  assert.equal(caps.bridgePluginDetected, false);

  const webFallback = await startNativeBleBroadcast({
    secretKey: 'test-seed',
    compactFrameHex: '01 04 AA BB CC DD 11 22 33 44 12 34',
    extendedAdHex: '02 01 06',
    rotationEpochSec: 300,
  });
  assert.equal(webFallback.started, false);
  assert.equal(webFallback.mode, 'web-browser-central-only');
  assert.equal(webFallback.frameHex, '01 04 AA BB CC DD 11 22 33 44 12 34');

  const g = globalThis as unknown as Record<string, unknown>;
  const previousCapacitor = g.Capacitor;
  let startedNative = false;
  let stoppedNative = false;
  try {
    g.Capacitor = {
      getPlatform: () => 'ios',
      isNativePlatform: () => true,
      Plugins: {
        BlurBubbleBleBridge: {
          startSignal: async () => {
            startedNative = true;
            return { started: true };
          },
          stopSignal: async () => {
            stoppedNative = true;
            return { stopped: true };
          },
        },
      },
    };

    const nativeCaps = detectMobileBleRuntime();
    assert.equal(nativeCaps.platform, 'capacitor-ios');
    assert.equal(nativeCaps.canAdvertisePeripheral, true);
    assert.equal(nativeCaps.bridgePluginDetected, true);

    const nativeStart = await startNativeBleBroadcast({
      secretKey: 'native-seed',
      compactFrameHex: '01 04 AA BB CC DD 11 22 33 44 12 34',
      extendedAdHex: '02 01 06',
      rotationEpochSec: 90,
    });
    assert.equal(startedNative, true);
    assert.equal(nativeStart.started, true);
    assert.equal(nativeStart.mode, 'native-peripheral-active');

    const nativeStop = await stopNativeBleBroadcast();
    assert.equal(stoppedNative, true);
    assert.equal(nativeStop.stopped, true);
  } finally {
    if (previousCapacitor === undefined) {
      delete g.Capacitor;
    } else {
      g.Capacitor = previousCapacitor;
    }
  }
});

test('capacitor.config.ts defines compliant BlurBubble bundle identifiers and RFC-9402 BLE UUIDs', () => {
  assert.equal(capacitorConfig.appId, 'com.blurbubble.shield');
  assert.equal(capacitorConfig.appName, 'BlurBubble');
  assert.equal(capacitorConfig.webDir, 'dist');
  assert.equal(capacitorConfig.plugins?.BlurBubbleBleBridge?.serviceUuidCompact, '0xFE69');
  assert.equal(capacitorConfig.plugins?.BlurBubbleBleBridge?.serviceUuidExtended, '0xFD70');
  assert.equal(capacitorConfig.plugins?.BlurBubbleBleBridge?.manufacturerId, '0x04BB');
  assert.ok(CAPACITOR_CLI_BOOT_STEPS.length >= 4);
});
