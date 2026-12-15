import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCrc16Modbus,
  deriveEphemeralWireToken,
  buildRfc9402CompactFrame,
  buildRfc9402ExtendedAdFrame,
  decodeRfc9402HexFrame,
  calculateHardwarePowerProfile,
  bytesToHexSpaced,
  formatWireFrameAsCArray,
} from '../src/lib/rfc9402WireProtocol.ts';

test('computeCrc16Modbus produces deterministic 16-bit checksum and detects single-bit tampering', () => {
  const sample = new Uint8Array([0x01, 0x05, 0xde, 0xad, 0xbe, 0xef, 0x10, 0x20, 0x30, 0x40]);
  const crc = computeCrc16Modbus(sample);
  assert.ok(crc >= 0 && crc <= 0xffff);
  assert.equal(crc, computeCrc16Modbus(sample));

  const altered = new Uint8Array(sample);
  altered[4] ^= 0x01;
  assert.notEqual(computeCrc16Modbus(altered), crc);
});

test('buildRfc9402CompactFrame & decodeRfc9402HexFrame round-trip 12-byte 0xFE69 packet and reject corruption', async () => {
  const tokenInfo = await deriveEphemeralWireToken('citizen-seed-alpha', 1734150000, 300, 8);
  const frame = buildRfc9402CompactFrame({
    privacyLevel: 'magic_removal',
    emergencyOverride: true,
    childProtectionTag: true,
    tokenBytes: tokenInfo.tokenBytes,
  });

  assert.equal(frame.length, 12);
  const hex = bytesToHexSpaced(frame);
  const decoded = decodeRfc9402HexFrame(hex);

  assert.equal(decoded.valid, true);
  assert.equal(decoded.frameFormat, 'RFC9402_COMPACT_12B_0xFE69');
  assert.equal(decoded.checksumValid, true);
  assert.equal(decoded.privacyLevel, 'magic_removal');
  assert.equal(decoded.privacyOpcode, 0x05);
  assert.equal(decoded.emergencyOverride, true);
  assert.equal(decoded.childProtectionTag, true);
  assert.equal(decoded.ephemeralTokenHex, tokenInfo.tokenHex);
  assert.equal(decoded.wifiOptOutSsid, tokenInfo.wifiOptOutSsid);

  // Flip a byte inside the ephemeral token and verify checksum mismatch is flagged
  const corrupted = new Uint8Array(frame);
  corrupted[5] ^= 0xff;
  const rejected = decodeRfc9402HexFrame(bytesToHexSpaced(corrupted));
  assert.equal(rejected.valid, false);
  assert.equal(rejected.checksumValid, false);
});

test('buildRfc9402ExtendedAdFrame encodes 28-byte 0xFD70 / 0x04BB BLE hardware advertisement', async () => {
  const token16 = await deriveEphemeralWireToken('hardware-seed-beta', 1734150000, 90, 16);
  const adFrame = buildRfc9402ExtendedAdFrame(token16.tokenBytes);

  assert.equal(adFrame.length, 28);
  assert.equal(adFrame[5], 0x70);
  assert.equal(adFrame[6], 0xfd);
  assert.equal(adFrame[9], 0xbb);
  assert.equal(adFrame[10], 0x04);

  const decoded = decodeRfc9402HexFrame(bytesToHexSpaced(adFrame));
  assert.equal(decoded.valid, true);
  assert.equal(decoded.frameFormat, 'RFC9402_EXTENDED_28B_0xFD70');
  assert.equal(decoded.ephemeralTokenHex, token16.tokenHex);

  const cSource = formatWireFrameAsCArray(adFrame, 'test_ad');
  assert.match(cSource, /const uint8_t test_ad\[28\]/);
});

test('deriveEphemeralWireToken distinguishes 300s citizen epochs from 90s child HOTT rotation', async () => {
  const t1 = await deriveEphemeralWireToken('same-secret', 900, 300, 8);
  const t2SameEpoch = await deriveEphemeralWireToken('same-secret', 1050, 300, 8);
  const t3NextEpoch = await deriveEphemeralWireToken('same-secret', 1200, 300, 8);
  const tChild90 = await deriveEphemeralWireToken('same-secret', 1050, 90, 8);

  assert.equal(t1.tokenHex, t2SameEpoch.tokenHex);
  assert.equal(t1.epochBucket, t2SameEpoch.epochBucket);
  assert.notEqual(t1.tokenHex, t3NextEpoch.tokenHex);
  assert.notEqual(t2SameEpoch.tokenHex, tChild90.tokenHex);
  assert.ok(tChild90.wifiOptOutSsid.startsWith('BlurBubble_OptOut_'));
});

test('calculateHardwarePowerProfile models CR2032 battery longevity and -70 dBm draft compliance', () => {
  const wearable = calculateHardwarePowerProfile({
    socModel: 'nrf52840',
    batteryModel: 'cr2032_220mah',
    advIntervalMs: 850,
    rangeMeters: 12,
    environment: 'los',
  });

  assert.equal(wearable.txPowerDbm, 0);
  assert.equal(wearable.meetsDraft70DbmThreshold, true);
  assert.ok(wearable.estimatedMonths >= 4);
  assert.ok(wearable.dutyCyclePercent < 1);

  const farIndoor = calculateHardwarePowerProfile({
    socModel: 'esp32_c3',
    batteryModel: 'pebble_lipo_150mah',
    advIntervalMs: 500,
    rangeMeters: 45,
    environment: 'indoor',
  });

  assert.equal(farIndoor.txPowerDbm, 4);
  assert.equal(farIndoor.meetsDraft70DbmThreshold, false);
});
