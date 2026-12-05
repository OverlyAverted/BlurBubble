import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateECDSAKeyPair,
  deriveKeyFingerprint,
  signCompliancePayload,
  verifyCompliancePayload,
  verifySignedPassportEnvelope,
  encryptProfileBackup,
  decryptProfileBackup,
} from '../src/lib/privacyCrypto.ts';
import { parseAndValidateCitizenBackup } from '../src/lib/backupSchema.ts';
import type { CitizenState } from '../src/types.ts';

test('ECDSA P-256 sign and verify authentic vs tampered payloads', async () => {
  const { privateKey, publicKey } = await generateECDSAKeyPair();
  const fp = await deriveKeyFingerprint(publicKey);

  assert.equal(fp.shortId.length, 16);
  assert.match(fp.shortId, /^[0-9A-F]{16}$/);
  assert.ok(fp.spkiBase64.length > 40);

  const payload = JSON.stringify({ protocol: 'RFC-9402', citizenId: fp.shortId, rangeMeters: 15 });
  const { signatureBase64 } = await signCompliancePayload(privateKey, payload);

  const valid = await verifyCompliancePayload(publicKey, payload, signatureBase64);
  assert.equal(valid.verified, true);

  const tamperedPayload = await verifyCompliancePayload(
    publicKey,
    JSON.stringify({ protocol: 'RFC-9402', citizenId: fp.shortId, rangeMeters: 99 }),
    signatureBase64
  );
  assert.equal(tamperedPayload.verified, false);

  const badSig = await verifyCompliancePayload(publicKey, payload, signatureBase64.slice(0, -4) + 'AAAA');
  assert.equal(badSig.verified, false);
});

test('verifySignedPassportEnvelope imports SPKI key and rejects tampering', async () => {
  const { privateKey, publicKey } = await generateECDSAKeyPair();
  const fp = await deriveKeyFingerprint(publicKey);
  const signedPayload = JSON.stringify({
    protocol: 'RFC-9402',
    citizenId: fp.shortId,
    privacyLevel: 'strict_blur',
    rangeMeters: 12,
  });
  const { signatureBase64 } = await signCompliancePayload(privateKey, signedPayload);

  const ok = await verifySignedPassportEnvelope({
    signedPayload,
    ecdsaPublicKey: fp.spkiBase64,
    ecdsaSignature: signatureBase64,
  });
  assert.equal(ok.verified, true);
  assert.equal(ok.derivedShortId, fp.shortId);
  assert.equal(ok.parsedPayload?.privacyLevel, 'strict_blur');

  const tampered = await verifySignedPassportEnvelope({
    signedPayload: signedPayload.replace('strict_blur', 'none'),
    ecdsaPublicKey: fp.spkiBase64,
    ecdsaSignature: signatureBase64,
  });
  assert.equal(tampered.verified, false);

  const missing = await verifySignedPassportEnvelope({ ecdsaPublicKey: fp.spkiBase64 });
  assert.equal(missing.verified, false);
});

test('AES-256-GCM encrypted backup round-trip and wrong-passphrase rejection', async () => {
  const secretProfile = JSON.stringify({
    exportedProfile: {
      anonymousId: 'TESTCITIZEN00001',
      privacyLevel: 'magic_removal',
      rangeMeters: 25,
      registeredEntities: [],
    },
  });

  const encrypted = await encryptProfileBackup(secretProfile, 'correct-horse-battery');
  const envelope = JSON.parse(encrypted);
  assert.equal(envelope.format, 'BB_ENCRYPTED_BACKUP_V1');
  assert.equal(envelope.cipher, 'AES-256-GCM');

  const decrypted = await decryptProfileBackup(encrypted, 'correct-horse-battery');
  assert.equal(decrypted, secretProfile);

  await assert.rejects(
    () => decryptProfileBackup(encrypted, 'wrong-passphrase'),
    /Incorrect passphrase or tampered/
  );

  await assert.rejects(() => encryptProfileBackup(secretProfile, '12'), /at least 4 characters/);
});

test('parseAndValidateCitizenBackup validates required fields and clamps values', () => {
  const fallback = {
    isBroadcasting: true,
    privacyLevel: 'strict_blur',
    rangeMeters: 12,
    anonymousId: 'DEFAULT',
    facialRecognitionOptOut: true,
    showWarpGrid: false,
    autoCalibrate: true,
    showDepthHeatmap: true,
    dataRetentionPref: 'zero_retention',
    registeredEntities: [],
    registeredFaces: [],
  } as CitizenState;

  const valid = parseAndValidateCitizenBackup(
    JSON.stringify({
      exportedProfile: {
        anonymousId: 'RESTORED01',
        privacyLevel: 'pixelate',
        rangeMeters: 250,
        registeredEntities: [{ id: 't1', name: 'Tag', type: 'smart_tag', isActive: true, privacyLevel: 'pixelate', batteryPercent: 90 }],
      },
    }),
    fallback
  );
  assert.equal(valid.anonymousId, 'RESTORED01');
  assert.equal(valid.privacyLevel, 'pixelate');
  assert.equal(valid.rangeMeters, 100);
  assert.equal(valid.registeredEntities.length, 1);

  assert.throws(
    () => parseAndValidateCitizenBackup(JSON.stringify({ exportedProfile: { rangeMeters: 10 } }), fallback),
    /missing required CitizenState fields/
  );
});
