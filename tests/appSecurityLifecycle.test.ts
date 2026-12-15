import test from 'node:test';
import assert from 'node:assert/strict';
import { hashAppLockPin, verifyAppLockPin } from '../src/lib/appLockCrypto.ts';
import { parseAndValidateCitizenBackup } from '../src/lib/backupSchema.ts';
import {
  decryptProfileBackup,
  encryptProfileBackup,
  verifySignedPassportEnvelope,
} from '../src/lib/privacyCrypto.ts';
import { signStructuredAuditDocument } from '../src/lib/identityKeyStore.ts';
import {
  buildSignedZonePayloadBody,
  buildVenueMarkdownNotice,
  buildVenuePilotRfqSummary,
  calculateVenueCoverage,
  validatePilotRequest,
} from '../src/lib/venueCompliance.ts';
import type { CitizenState } from '../src/types.ts';

const SAMPLE_CITIZEN_STATE: CitizenState = {
  isBroadcasting: true,
  privacyLevel: 'strict_blur',
  rangeMeters: 15,
  anonymousId: 'BB-CITIZEN-E2E-001',
  facialRecognitionOptOut: true,
  dataRetentionPref: 'zero_retention',
  registeredEntities: [
    {
      id: 'tag-1',
      name: 'Personal Pebble',
      type: 'key_fob',
      isActive: true,
      privacyLevel: 'strict_blur',
      batteryPercent: 92,
    },
  ],
  registeredFaces: [],
};

test('PBKDF2-SHA256 Lock PIN hashing verifies matching PIN and rejects tampering or short PINs', async () => {
  await assert.rejects(() => hashAppLockPin('12'));

  const hash = await hashAppLockPin('749201');
  assert.match(hash, /^PBKDF2-SHA256\$[0-9a-f]+\$[0-9a-f]+$/);

  assert.equal(await verifyAppLockPin('749201', hash), true);
  assert.equal(await verifyAppLockPin('749202', hash), false);
  assert.equal(await verifyAppLockPin('749201', 'invalid-hash'), false);
});

test('AES-256-GCM encrypted backup round-trips CitizenState and rejects wrong passphrases', async () => {
  const serialized = JSON.stringify({
    exportedAt: '2026-12-14T00:00:00.000Z',
    exportedProfile: SAMPLE_CITIZEN_STATE,
  });

  const encryptedEnvelope = await encryptProfileBackup(serialized, 'correct-horse-battery');
  const parsedEnvelope = JSON.parse(encryptedEnvelope);
  assert.equal(parsedEnvelope.format, 'BB_ENCRYPTED_BACKUP_V1');
  assert.equal(parsedEnvelope.cipher, 'AES-256-GCM');

  await assert.rejects(() => decryptProfileBackup(encryptedEnvelope, 'wrong-passphrase'));

  const decryptedJson = await decryptProfileBackup(encryptedEnvelope, 'correct-horse-battery');
  const restored = parseAndValidateCitizenBackup(decryptedJson, {
    ...SAMPLE_CITIZEN_STATE,
    rangeMeters: 5,
    anonymousId: 'FALLBACK-ID',
  });

  assert.equal(restored.anonymousId, 'BB-CITIZEN-E2E-001');
  assert.equal(restored.rangeMeters, 15);
  assert.equal(restored.privacyLevel, 'strict_blur');
  assert.equal(restored.registeredEntities.length, 1);
});

test('validatePilotRequest and buildVenuePilotRfqSummary enforce constraints and emit itemized RFQ spec', () => {
  assert.equal(
    validatePilotRequest({ venueName: 'A', contactName: 'Jo', contactEmail: 'jo@example.com' }).valid,
    false
  );
  assert.equal(
    validatePilotRequest({ venueName: 'Oakridge Lab', contactName: 'A', contactEmail: 'jo@example.com' }).valid,
    false
  );
  assert.equal(
    validatePilotRequest({ venueName: 'Oakridge Lab', contactName: 'Alex Rivera', contactEmail: 'bad-email' }).valid,
    false
  );

  const validInput = {
    venueName: 'Northside Hardware Lab — Studio B',
    sectorId: 'design_rd' as const,
    contactName: 'Alex Rivera',
    contactEmail: 'security@northsidelab.org',
    floorAreaSqm: 900,
    entryPoints: 2,
    rangeMeters: 35,
    licenseTrack: 'commercial_pack' as const,
    zoneSignerId: 'ECDSA-AB12CD34',
    notes: 'PoE mounts at lobby turnstiles',
  };

  assert.equal(validatePilotRequest(validInput).valid, true);

  const coverage = calculateVenueCoverage({
    floorAreaSqm: validInput.floorAreaSqm,
    entryPoints: validInput.entryPoints,
    rangeMeters: validInput.rangeMeters,
    licenseTrack: validInput.licenseTrack,
  });

  const summary = buildVenuePilotRfqSummary(validInput, coverage, 'PILOT-TEST99');
  assert.match(summary, /PILOT-TEST99/);
  assert.match(summary, /Northside Hardware Lab — Studio B/);
  assert.match(summary, /ECDSA-AB12CD34/);
  assert.match(summary, /PoE mounts at lobby turnstiles/);
});

test('Signed Safe-Zone notice and ECDSA envelope verify end-to-end via SubtleCrypto', async () => {
  const venueInput = {
    venueName: 'Harbourview Wellness & Therapy Suite',
    sectorId: 'medical_clinic' as const,
    floorAreaSqm: 380,
    entryPoints: 2,
    rangeMeters: 15,
    privacyLevel: 'magic_removal' as const,
    ultrasonicMicSaturation: true,
    acousticWatermarking: true,
    licenseTrack: 'commercial_pack' as const,
    contactEmail: 'privacy@harbourview.clinic',
  };

  const coverage = calculateVenueCoverage(venueInput);
  const payloadBody = buildSignedZonePayloadBody(venueInput, coverage);
  const signedEnvelope = await signStructuredAuditDocument(payloadBody);
  const verification = await verifySignedPassportEnvelope(signedEnvelope);

  assert.equal(verification.verified, true);
  assert.ok(verification.parsedPayload);
  assert.equal(verification.parsedPayload.protocol, 'RFC-9402-VENUE-SAFE-ZONE');

  const markdown = buildVenueMarkdownNotice(
    venueInput,
    coverage,
    signedEnvelope.signerShortId,
    signedEnvelope.signedAt
  );
  assert.match(markdown, /Harbourview Wellness & Therapy Suite/);
  assert.match(markdown, new RegExp(signedEnvelope.signerShortId));
});
