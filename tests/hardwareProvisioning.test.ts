import test from 'node:test';
import assert from 'node:assert/strict';
import { signStructuredAuditDocument } from '../src/lib/identityKeyStore.ts';
import { verifySignedPassportEnvelope } from '../src/lib/privacyCrypto.ts';
import { buildSerialProvisionCommand, ESP32_BEACON_ARDUINO_INO } from '../src/data/esp32BeaconFirmware.ts';
import { evaluateGeofences } from '../src/utils/geofence.ts';
import type { GeofenceZone } from '../src/types.ts';

test('signStructuredAuditDocument signs real audit payloads verifiable by verifySignedPassportEnvelope', async () => {
  const doc = {
    exportTimestamp: '2026-12-14T00:00:00.000Z',
    anonymousId: 'TESTKEY000000001',
    protocol: 'RFC-9402',
    entries: 2,
  };

  const envelope = await signStructuredAuditDocument(doc);
  assert.equal(envelope.signerShortId.length, 16);
  assert.ok(envelope.ecdsaPublicKey.length > 40);
  assert.ok(envelope.ecdsaSignature.length > 20);

  const verification = await verifySignedPassportEnvelope({
    signedPayload: envelope.signedPayload,
    ecdsaPublicKey: envelope.ecdsaPublicKey,
    ecdsaSignature: envelope.ecdsaSignature,
  });

  assert.equal(verification.verified, true);
  assert.equal(verification.derivedShortId, envelope.signerShortId);
});

test('buildSerialProvisionCommand serializes clamped JSON config for ESP32 firmware', () => {
  const cmd = buildSerialProvisionCommand({
    anonymousId: 'A8F90C12E345D8B6!!',
    rangeMeters: 999,
    privacyLevel: 'strict_blur',
    isBroadcasting: true,
    facialRecognitionOptOut: true,
  });

  assert.ok(cmd.startsWith('BB_CFG '));
  assert.ok(cmd.endsWith('\n'));
  const parsed = JSON.parse(cmd.slice('BB_CFG '.length).trim());
  assert.equal(parsed.id, 'A8F90C12E345D8B6');
  assert.equal(parsed.range, 100);
  assert.equal(parsed.mode, 'strict_blur');
  assert.equal(parsed.broadcast, true);
  assert.equal(parsed.rfc, 9402);

  assert.ok(ESP32_BEACON_ARDUINO_INO.includes('0000fd70-0000-1000-8000-00805f9b34fb'));
  assert.ok(ESP32_BEACON_ARDUINO_INO.includes('BB_CFG '));
});

test('evaluateGeofences detects entry and exit across active perimeters', () => {
  const zones: GeofenceZone[] = [
    {
      id: 'zone-sf',
      name: 'SF Civic Center',
      lat: 37.7793,
      lng: -122.4192,
      radiusMeters: 200,
      isActive: true,
      targetPrivacyLevel: 'strict_blur',
      triggerOnEnter: true,
    },
    {
      id: 'zone-inactive',
      name: 'Inactive Zone',
      lat: 37.7749,
      lng: -122.4194,
      radiusMeters: 500,
      isActive: false,
      targetPrivacyLevel: 'black_bar',
      triggerOnEnter: true,
    },
  ];

  const inside = evaluateGeofences({ lat: 37.7795, lng: -122.4190 }, zones);
  assert.equal(inside.insideZone?.id, 'zone-sf');
  assert.ok(inside.distanceMeters < 200);

  const outside = evaluateGeofences({ lat: 37.7749, lng: -122.4194 }, zones);
  assert.equal(outside.insideZone, null);
  assert.equal(outside.distanceMeters, Infinity);
});
