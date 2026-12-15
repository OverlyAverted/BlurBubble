import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashAppLockPin,
  verifyAppLockPin,
  decodeCredentialIdToBuffer,
  isRealWebAuthnCredential,
} from '../src/lib/appLockCrypto.ts';

test('PBKDF2-SHA256 App Lock PIN hashing uses random salts and constant-time verification', async () => {
  const hashA = await hashAppLockPin('849201');
  const hashB = await hashAppLockPin('849201');

  assert.match(hashA, /^PBKDF2-SHA256\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
  assert.notEqual(hashA, hashB, 'Same PIN should yield distinct salted hashes');

  assert.equal(await verifyAppLockPin('849201', hashA), true);
  assert.equal(await verifyAppLockPin(' 849201 ', hashA), true);
  assert.equal(await verifyAppLockPin('849202', hashA), false);
  assert.equal(await verifyAppLockPin('1234', hashA), false);
  assert.equal(await verifyAppLockPin('', hashA), false);
  assert.equal(await verifyAppLockPin('849201', undefined), false);
  assert.equal(await verifyAppLockPin('849201', 'invalid$salt$hash'), false);
});

test('hashAppLockPin rejects short or empty PINs', async () => {
  await assert.rejects(() => hashAppLockPin('123'), /at least|between 4/);
  await assert.rejects(() => hashAppLockPin('   '), /between 4/);
});

test('decodeCredentialIdToBuffer accepts real base64 WebAuthn IDs and rejects legacy simulated IDs', () => {
  assert.equal(isRealWebAuthnCredential('virtual_ecc_ab12cd34_1700000000'), false);
  assert.equal(decodeCredentialIdToBuffer('virtual_ecc_ab12cd34_1700000000'), null);
  assert.equal(decodeCredentialIdToBuffer(''), null);

  const sampleRaw = new Uint8Array([10, 20, 30, 40, 50, 60]);
  const base64 = Buffer.from(sampleRaw).toString('base64');
  const decoded = decodeCredentialIdToBuffer(base64);
  assert.ok(decoded instanceof Uint8Array);
  assert.deepEqual(Array.from(decoded!), [10, 20, 30, 40, 50, 60]);
  assert.equal(isRealWebAuthnCredential(base64), true);
});
