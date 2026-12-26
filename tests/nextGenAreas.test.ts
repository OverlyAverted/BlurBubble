import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import test from 'node:test';
import { createApiApp } from '../server/app';
import {
  buildGlassesSdkContract,
  buildMatterEsp32C6Manifest,
  buildNfcDoorwayPayload,
  compareRangingAccuracy,
  parseNfcDoorwayUrl,
} from '../src/lib/nfcDoorwayTag';
import {
  comparePerceptualHashes,
  computeDHashFromRgba,
  detectPlateAndTextZonesFromRgba,
} from '../src/lib/smartRedactionDetectors';
import {
  buildOpenId4VpPresentation,
  createSaltedAttributeCommitment,
  verifySaltedAttributeCommitment,
} from '../src/lib/trustStandards';

async function withTestServer(fn: (baseUrl: string) => Promise<void>) {
  const app = createApiApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('computeDHashFromRgba is deterministic and comparePerceptualHashes measures Hamming distance', () => {
  const w = 36;
  const h = 32;
  const gradA = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = Math.round((x / w) * 255);
      const o = (y * w + x) * 4;
      gradA[o] = v;
      gradA[o + 1] = v;
      gradA[o + 2] = v;
      gradA[o + 3] = 255;
    }
  }
  const hashA = computeDHashFromRgba(gradA, w, h);
  assert.match(hashA, /^[0-9a-f]{16}$/);
  assert.equal(computeDHashFromRgba(gradA, w, h), hashA);

  const same = comparePerceptualHashes(hashA, hashA);
  assert.equal(same.hammingDistance, 0);
  assert.equal(same.similarityPercent, 100);
  assert.equal(same.isSameScene, true);

  const invalid = comparePerceptualHashes('bad', hashA);
  assert.equal(invalid.similarityPercent, 0);
  assert.equal(invalid.isSameScene, false);
});

test('detectPlateAndTextZonesFromRgba identifies high-contrast horizontal plate-like stripe', () => {
  const w = 240;
  const h = 160;
  const rgba = new Uint8ClampedArray(w * h * 4);
  // Dark low-edge background
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = 20;
    rgba[i * 4 + 1] = 24;
    rgba[i * 4 + 2] = 30;
    rgba[i * 4 + 3] = 255;
  }
  // Draw bright horizontal alternating stripes simulating a license plate (aspect ~3.5:1)
  for (let y = 90; y < 118; y++) {
    for (let x = 70; x < 170; x++) {
      const bar = Math.floor((x - 70) / 3) % 2 === 0 ? 245 : 30;
      const o = (y * w + x) * 4;
      rgba[o] = bar;
      rgba[o + 1] = bar;
      rgba[o + 2] = bar;
      rgba[o + 3] = 255;
    }
  }
  const res = detectPlateAndTextZonesFromRgba(rgba, w, h);
  assert.ok(res.zones.length >= 1, 'Expected at least one detected plate/text zone');
  assert.ok(res.plateCount + res.textBandCount === res.zones.length);
});

test('Web NFC payload builder rejects unsafe schemes, UWB beats BLE indoors, and manifests are valid', () => {
  const payload = buildNfcDoorwayPayload({
    origin: 'https://blurbubble.org',
    presetId: 'clinic_waiting',
    venueName: 'Clinic Lobby',
    rangeMeters: 18,
    privacyLevel: 'strict_blur',
  });
  assert.equal(payload.url, 'https://blurbubble.org/?tab=safe_zone&preset=clinic_waiting&range=18');
  assert.deepEqual(parseNfcDoorwayUrl(payload.url), { presetId: 'clinic_waiting', rangeMeters: 18 });
  assert.equal(parseNfcDoorwayUrl('javascript:alert(1)'), null);

  const safeFallback = buildNfcDoorwayPayload({
    origin: 'javascript:alert(1)',
    presetId: 'studio',
    venueName: 'Studio',
    rangeMeters: 10,
    privacyLevel: 'pixelate',
  });
  assert.ok(safeFallback.url.startsWith('https://blurbubble.local/'));

  const indoor = compareRangingAccuracy(15, 'indoor_office');
  assert.ok(indoor.uwbErrorMeters < indoor.bleErrorMeters);
  assert.ok(indoor.precisionGainFactor > 1);

  const matter = buildMatterEsp32C6Manifest({ venueName: 'Gallery', txRangeMeters: 12 });
  assert.equal(matter.serviceUuids.compact, '0xFE69');
  assert.equal(matter.serviceUuids.extended, '0xFD70');

  const sdk = buildGlassesSdkContract();
  assert.equal(sdk.protocol, 'BB-BLE-v1 (Open Draft, non-IETF)');
  assert.ok(sdk.supportedTargets.length >= 3);
});

test('Salted SHA-256 privacy commitments verify authentically and OpenID4VP presentation wraps VC', async () => {
  const proof = await createSaltedAttributeCommitment('over_18_attested', true);
  assert.equal(await verifySaltedAttributeCommitment(proof, true), true);
  assert.equal(await verifySaltedAttributeCommitment(proof, false), false);
  assert.equal(
    await verifySaltedAttributeCommitment({ ...proof, commitmentHex: '0'.repeat(64) }, true),
    false
  );

  const vp = buildOpenId4VpPresentation({
    holderDid: 'did:blur:test123',
    credentialPayload: { id: 'vc-1', type: ['VerifiableCredential'] },
  });
  assert.equal(vp.format, 'blurbubble-oid4vp-preview-v1');
  assert.equal(vp.vp_token.holder, 'did:blur:test123');
  assert.equal(vp.trustModel, 'local_did_blur_self_issued');
});

test('Trust & OEM API routes enforce validation, honest 503 when CA unset, and real PEM signing when configured', async () => {
  const prevCert = process.env.C2PA_SIGNING_CERT_PEM;
  const prevKey = process.env.C2PA_SIGNING_KEY_PEM;
  delete process.env.C2PA_SIGNING_CERT_PEM;
  delete process.env.C2PA_SIGNING_KEY_PEM;

  try {
    await withTestServer(async (baseUrl) => {
      const statusRes = await fetch(`${baseUrl}/api/trust/status`);
      assert.equal(statusRes.status, 200);
      const statusBody = (await statusRes.json()) as { caC2paConfigured: boolean; offlineFallback: string };
      assert.equal(statusBody.caC2paConfigured, false);
      assert.equal(statusBody.offlineFallback, 'self_signed_es256');

      const billingRes = await fetch(`${baseUrl}/api/oem/billing-status`);
      assert.equal(billingRes.status, 200);
      const billingBody = (await billingRes.json()) as { consumerTier: string; stripeConfigured: boolean };
      assert.equal(billingBody.consumerTier, 'FREE_GPLV3');
      assert.equal(billingBody.stripeConfigured, false);

      const badRes = await fetch(`${baseUrl}/api/trust/c2pa-cosign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaSha256Hex: 'not-a-hash' }),
      });
      assert.equal(badRes.status, 400);

      const validDigest = 'a'.repeat(64);
      const unsetRes = await fetch(`${baseUrl}/api/trust/c2pa-cosign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaSha256Hex: validDigest, maskMode: 'strict_blur' }),
      });
      assert.equal(unsetRes.status, 503);
      const unsetBody = (await unsetRes.json()) as { code: string };
      assert.equal(unsetBody.code, 'CA_NOT_CONFIGURED');

      // Test real server-side digest signing using an ephemeral EC keypair
      const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
      process.env.C2PA_SIGNING_CERT_PEM = '-----BEGIN CERTIFICATE-----\nEPHEMERAL_TEST\n-----END CERTIFICATE-----';
      process.env.C2PA_SIGNING_KEY_PEM = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();

      const signedRes = await fetch(`${baseUrl}/api/trust/c2pa-cosign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaSha256Hex: validDigest, maskMode: 'pixelate' }),
      });
      assert.equal(signedRes.status, 200);
      const signedBody = (await signedRes.json()) as {
        trustModel: string;
        signatureBase64: string;
        certSha256Hex: string;
      };
      assert.equal(signedBody.trustModel, 'server_ca_cosigned');
      assert.ok(signedBody.signatureBase64.length > 20);
      assert.match(signedBody.certSha256Hex, /^[0-9a-f]{64}$/);
    });
  } finally {
    if (prevCert !== undefined) process.env.C2PA_SIGNING_CERT_PEM = prevCert;
    else delete process.env.C2PA_SIGNING_CERT_PEM;
    if (prevKey !== undefined) process.env.C2PA_SIGNING_KEY_PEM = prevKey;
    else delete process.env.C2PA_SIGNING_KEY_PEM;
  }
});
