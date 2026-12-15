import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBlurDid,
  buildSuggestedGranteeDid,
  issueSignedConsentCredential,
  evaluateConsentCredentialStatus,
} from '../src/lib/w3cConsentDid.ts';
import {
  normalize128LandmarkVector,
  computeBiometricZkmCommitment,
} from '../src/lib/biometricCommitment.ts';
import { verifySignedPassportEnvelope } from '../src/lib/privacyCrypto.ts';
import { signStructuredAuditDocument } from '../src/lib/identityKeyStore.ts';

test('W3C Consent Credential issues valid ECDSA-signed did:blur VC and enforces expiration windows', async () => {
  const credential = await issueSignedConsentCredential({
    granteeLabel: 'Aunt Clara Family Cam',
    role: 'Family Photographer',
    allowedScope: 'Family Picnic & Birthday Album',
    venueOrHousehold: 'Murray Household Bubble',
    validHours: 12,
  });

  assert.equal(credential.protocol, 'W3C-DID-CONSENT-VC');
  assert.ok(credential.issuer.startsWith('did:blur:'));
  assert.equal(credential.credentialSubject.id, buildSuggestedGranteeDid('Aunt Clara Family Cam'));

  const cryptoVerification = await verifySignedPassportEnvelope(credential);
  assert.equal(cryptoVerification.verified, true);

  // Active right now
  const activeStatus = evaluateConsentCredentialStatus(
    cryptoVerification.parsedPayload,
    cryptoVerification.verified,
    Date.now()
  );
  assert.equal(activeStatus.isConsentCredential, true);
  assert.equal(activeStatus.isActiveNow, true);
  assert.equal(activeStatus.isExpired, false);
  assert.equal(activeStatus.issuerDid, formatBlurDid(credential.signerShortId));

  // Expired 48 hours later
  const futureStatus = evaluateConsentCredentialStatus(
    cryptoVerification.parsedPayload,
    cryptoVerification.verified,
    Date.now() + 48 * 3600 * 1000
  );
  assert.equal(futureStatus.isConsentCredential, true);
  assert.equal(futureStatus.isActiveNow, false);
  assert.equal(futureStatus.isExpired, true);

  // Tampered signedPayload fails ECDSA verification
  const tampered = {
    ...credential,
    signedPayload: credential.signedPayload.replace(
      'Family Picnic & Birthday Album',
      'Unlimited Public Broadcast'
    ),
  };
  const tamperedCheck = await verifySignedPassportEnvelope(tampered);
  assert.equal(tamperedCheck.verified, false);
});

test('Zero-Knowledge 128-landmark vector normalization and PBKDF2-SHA256 10k-iteration commitment behave deterministically', async () => {
  const unitVec = normalize128LandmarkVector([10, -20, 30, 40]);
  assert.equal(unitVec.length, 128);

  const commitmentA = await computeBiometricZkmCommitment([10, -20, 30, 40], '00112233445566778899AABBCCDDEEFF');
  const commitmentB = await computeBiometricZkmCommitment([10, -20, 30, 40], '00112233445566778899AABBCCDDEEFF');
  const commitmentRandomSalt = await computeBiometricZkmCommitment([10, -20, 30, 40]);

  assert.equal(commitmentA.format, 'BB_ZKM_PBKDF2_V1');
  assert.equal(commitmentA.landmarkDimensions, 128);
  assert.equal(commitmentA.pbkdf2Iterations, 10000);
  assert.equal(commitmentA.commitmentHex.length, 64);
  assert.equal(commitmentA.bleVectorTagHex.length, 16);
  assert.equal(commitmentA.commitmentHex, commitmentB.commitmentHex);
  assert.notEqual(commitmentA.commitmentHex, commitmentRandomSalt.commitmentHex);
});

test('Enterprise OEM SLA ECDSA envelope verifies offline via verifySignedPassportEnvelope', async () => {
  const slaEnvelope = await signStructuredAuditDocument({
    protocol: 'RFC-9402-OEM-SLA',
    certId: 'BB-SLA-2026-AABBCC',
    corpName: 'Nordic Smart Optics Ltd',
    officerName: 'Ada Lovelace',
    slaLevel: 'strict_9402',
    ispMaxLatencyMs: 50,
  });

  const verification = await verifySignedPassportEnvelope(slaEnvelope);
  assert.equal(verification.verified, true);
  assert.equal(verification.parsedPayload?.protocol, 'RFC-9402-OEM-SLA');
  assert.equal(verification.parsedPayload?.corpName, 'Nordic Smart Optics Ltd');
});
