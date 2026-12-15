import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAppShareUrl,
  buildVerifyDeepLinkUrl,
  decodeVerifyParamToEnvelopeJson,
  extractEnvelopeJsonFromQrOrInput,
} from '../src/lib/qrDeepLink.ts';
import {
  deriveKeyFingerprint,
  generateECDSAKeyPair,
  signCompliancePayload,
  verifySignedPassportEnvelope,
} from '../src/lib/privacyCrypto.ts';
import { PLATFORMIO_INI_CONFIG } from '../src/data/esp32BeaconFirmware.ts';

test('buildVerifyDeepLinkUrl & extractEnvelopeJsonFromQrOrInput preserve ECDSA P-256 signatures across URL round-trip', async () => {
  const { privateKey, publicKey } = await generateECDSAKeyPair();
  const { spkiBase64, shortId } = await deriveKeyFingerprint(publicKey);

  const signedPayload = JSON.stringify({
    protocol: 'RFC-9402-VENUE-SAFE-ZONE',
    venueName: 'Public Park & Family Zone — North',
    rangeMeters: 15,
    issuedAt: '2026-12-15T06:35:00.000Z',
  });
  const { signatureBase64 } = await signCompliancePayload(privateKey, signedPayload);

  const deepLinkUrl = buildVerifyDeepLinkUrl(
    {
      protocol: 'RFC-9402-VENUE-SAFE-ZONE',
      venueName: 'Public Park & Family Zone — North',
      signerShortId: shortId,
      signedPayload,
      ecdsaPublicKey: spkiBase64,
      ecdsaSignature: signatureBase64,
    },
    'https://blurbubble.app/'
  );

  assert.ok(deepLinkUrl.startsWith('https://blurbubble.app/?verify='));

  const extractedJson = extractEnvelopeJsonFromQrOrInput(deepLinkUrl);
  const parsed = JSON.parse(extractedJson);
  const verifyRes = await verifySignedPassportEnvelope(parsed);

  assert.equal(verifyRes.verified, true);
  assert.equal(verifyRes.derivedShortId, shortId);
  assert.equal(verifyRes.parsedPayload?.venueName, 'Public Park & Family Zone — North');
});

test('decodeVerifyParamToEnvelopeJson rejects invalid encodings and extractEnvelopeJsonFromQrOrInput passes through raw JSON', () => {
  assert.equal(decodeVerifyParamToEnvelopeJson(''), null);
  assert.equal(decodeVerifyParamToEnvelopeJson('not-valid-base64!!!'), null);

  const rawJson = '{"protocol":"RFC-9402","signedPayload":"{}"}';
  assert.equal(extractEnvelopeJsonFromQrOrInput(rawJson), rawJson);

  assert.equal(
    buildAppShareUrl('https://blurbubble.app/?verify=abc#privacy'),
    'https://blurbubble.app/'
  );
});

test('PLATFORMIO_INI_CONFIG defines esp32c3, esp32dev, and nrf52840_dk build targets', () => {
  assert.match(PLATFORMIO_INI_CONFIG, /\[env:esp32c3\]/);
  assert.match(PLATFORMIO_INI_CONFIG, /\[env:esp32dev\]/);
  assert.match(PLATFORMIO_INI_CONFIG, /\[env:nrf52840_dk\]/);
  assert.match(PLATFORMIO_INI_CONFIG, /0xFE69/);
  assert.match(PLATFORMIO_INI_CONFIG, /0xFD70/);
});
