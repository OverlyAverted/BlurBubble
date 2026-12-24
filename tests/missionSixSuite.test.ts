import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { createApiApp } from '../server/app';
import {
  BbReceiverEngine,
  matchFacesToBeacons,
} from '../src/lib/bbSpatialBinding';
import {
  buildRfc9402CompactFrame,
  bytesToHexSpaced,
} from '../src/lib/rfc9402WireProtocol';
import {
  analyzeRssiThresholds,
  parseFieldTestImportText,
} from '../src/lib/fieldTestAnalyzer';
import { verifyTrustListOffline, type SignedTrustListClientDoc } from '../src/lib/trustListClient';

const spatialVectorsPath = path.resolve('production_assets/sdk/spatial-vectors.json');
const spatialSuite = JSON.parse(fs.readFileSync(spatialVectorsPath, 'utf8'));

test('matchFacesToBeacons matches all golden spatial-vectors.json cases', () => {
  for (const vec of spatialSuite.vectors) {
    const actual = matchFacesToBeacons(vec.faces, vec.beacons, spatialSuite.config);
    assert.equal(actual.length, vec.expected.length, `${vec.id}: length mismatch`);
    for (let i = 0; i < actual.length; i++) {
      assert.equal(actual[i].shouldRedact, vec.expected[i].shouldRedact, `${vec.id}[${i}] shouldRedact`);
      assert.equal(actual[i].privacyOpcode, vec.expected[i].privacyOpcode, `${vec.id}[${i}] opcode`);
      assert.equal(actual[i].reason, vec.expected[i].reason, `${vec.id}[${i}] reason`);
    }
  }
});

test('BbReceiverEngine enforces RSSI gate, CRC check, dedup, opcode priority, and 10s TTL', () => {
  const rx = new BbReceiverEngine(-70, 10_000, 32);
  const frameBlur = bytesToHexSpaced(
    buildRfc9402CompactFrame({
      privacyLevel: 'strict_blur',
      emergencyOverride: false,
      childProtectionTag: false,
      tokenBytes: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]),
    })
  );
  const frameChild = bytesToHexSpaced(
    buildRfc9402CompactFrame({
      privacyLevel: 'emoji',
      emergencyOverride: false,
      childProtectionTag: true,
      tokenBytes: new Uint8Array([9, 8, 7, 6, 5, 4, 3, 2]),
    })
  );

  assert.equal(rx.ingestHex(frameBlur, -82, 1000).accepted, false);
  assert.equal(rx.ingestHex('01 04 AA 3B CC DD 11 22 33 44 DE 24', -55, 1000).accepted, false);
  assert.equal(rx.ingestHex(frameBlur, -58, 1000).accepted, true);
  assert.equal(rx.ingestHex(frameBlur, -56, 1500).accepted, true);
  assert.equal(rx.getDirective(2000).activeCount, 1);

  assert.equal(rx.ingestHex(frameChild, -55, 2100).accepted, true);
  const dir = rx.getDirective(2500);
  assert.equal(dir.activeCount, 2);
  assert.equal(dir.privacyLevel, 'emoji');
  assert.equal(dir.childAdvisory, true);

  assert.equal(rx.getDirective(13_000).shouldRedact, false);
});

test('fieldTestAnalyzer parses CSV/JSON logs and computes empirical RSSI gate', () => {
  const csv = [
    'broadcasterDevice,receiverDevice,environment,distanceMeters,rssiDbm,detectionRatePercent,falsePositivePercent,blurLatencyMs,batteryPercent,crcVerified,notes',
    'esp32_c3,Pixel 8,outdoor_street,2,-54,99,0,14,95,true,Close walk-by',
    'esp32_c3,Pixel 8,outdoor_street,5,-66,92,2,18,92,true,Pocket tag',
    'esp32_c3,Pixel 8,outdoor_street,14,-82,40,10,25,90,true,Across street',
  ].join('\n');

  const parsed = parseFieldTestImportText(csv);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.runs.length, 3);

  const sweep = analyzeRssiThresholds(parsed.runs, 6);
  assert.ok(sweep !== null);
  assert.ok(sweep.recommendedThresholdDbm >= -70 && sweep.recommendedThresholdDbm <= -60);
  assert.equal(sweep.bestPoint.recallPercent, 100);
  assert.equal(sweep.bestPoint.precisionPercent, 100);

  const fromJson = parseFieldTestImportText(JSON.stringify(parsed.runs));
  assert.equal(fromJson.runs.length, 3);
});

test('pilot trust-list & OpenID4VP venue registry signs, verifies offline, and revokes issuers', async () => {
  const app = createApiApp({ rateLimiter: { maxRequests: 100, windowMs: 60_000 } });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const metaRes = await fetch(`${baseUrl}/api/trust-list/openid4vp-metadata`);
    assert.equal(metaRes.status, 200);
    const meta = (await metaRes.json()) as { trust_list_uri: string; trust_model: string };
    assert.match(meta.trust_list_uri, /\/\.well-known\/blurbubble-trust-list\.json$/);
    assert.equal(meta.trust_model, 'pilot_ephemeral_self_signed');

    const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
    const pubJwk = publicKey.export({ format: 'jwk' });
    const privJwk = privateKey.export({ format: 'jwk' });

    // Must reject private keys submitted in registration payload
    const badRes = await fetch(`${baseUrl}/api/trust-list/register-venue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Bad Venue',
        domain: 'bad.example.org',
        publicKeyJwk: privJwk,
      }),
    });
    assert.equal(badRes.status, 400);

    // Valid registration
    const regRes = await fetch(`${baseUrl}/api/trust-list/register-venue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Pilot Community Center',
        domain: 'community.example.org',
        publicKeyJwk: pubJwk,
      }),
    });
    assert.equal(regRes.status, 201);
    const regData = (await regRes.json()) as { entry: { kid: string }; trustList: SignedTrustListClientDoc };
    const kid = regData.entry.kid;

    // Fetch via .well-known and verify offline with Web Crypto
    const wkRes = await fetch(`${baseUrl}/.well-known/blurbubble-trust-list.json`);
    assert.equal(wkRes.status, 200);
    const wkDoc = (await wkRes.json()) as SignedTrustListClientDoc;
    const offlineActive = await verifyTrustListOffline(wkDoc, kid);
    assert.equal(offlineActive.signatureValid, true);
    assert.equal(offlineActive.issuerStatus, 'active');
    assert.equal(offlineActive.trusted, true);

    // Tampered payload must fail offline verification
    const tampered = { ...wkDoc, canonicalPayload: wkDoc.canonicalPayload + ' ' };
    assert.equal((await verifyTrustListOffline(tampered, kid)).signatureValid, false);

    // Revoke issuer and confirm untrusted
    const revRes = await fetch(`${baseUrl}/api/trust-list/revoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kid, reason: 'Scheduled rotation' }),
    });
    assert.equal(revRes.status, 200);
    const revVerify = await fetch(`${baseUrl}/api/trust-list/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kid }),
    });
    const revCheck = (await revVerify.json()) as { signatureValid: boolean; issuerStatus: string; trusted: boolean };
    assert.equal(revCheck.signatureValid, true);
    assert.equal(revCheck.issuerStatus, 'revoked');
    assert.equal(revCheck.trusted, false);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('SDK packaging, CI workflow, and public-repo helper script exist', () => {
  for (const relPath of [
    'production_assets/sdk/bb_ble_v1_spatial.h',
    'production_assets/sdk/BbBleV1Spatial.swift',
    'production_assets/sdk/BbBleV1Spatial.kt',
    'production_assets/sdk/CMakeLists.txt',
    'production_assets/sdk/Package.swift',
    'production_assets/sdk/build.gradle.kts',
    'production_assets/sdk/bench_and_fuzz.mjs',
    'production_assets/sdk/bench_c99.c',
    '.github/workflows/ci.yml',
    'scripts/prepare_public_repo.sh',
  ]) {
    assert.equal(fs.existsSync(path.resolve(relPath)), true, `Missing ${relPath}`);
  }
});
