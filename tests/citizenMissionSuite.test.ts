import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createApiApp } from '../server/app.ts';
import {
  createFieldTestRun,
  exportFieldTestRunsAsCsv,
  summarizeFieldTestRuns,
} from '../src/lib/hardwareFieldTest.ts';
import {
  buildTakedownNotice,
  classifyDHashMatch,
  computeDHashFromGrayscale9x8,
  hammingDistanceHex64,
} from '../src/lib/uploadDiscovery.ts';
import { decryptBackupPayload, encryptBackupPayload } from '../src/lib/encryptedBackup.ts';
import { HardwareReceiverBenchPanel } from '../src/components/citizen/HardwareReceiverBenchPanel.tsx';
import { UploadDiscoveryPanel } from '../src/components/citizen/UploadDiscoveryPanel.tsx';
import { StorageChoicePanel } from '../src/components/citizen/StorageChoicePanel.tsx';
import { INITIAL_CITIZEN_STATE } from '../src/data/appInitialState.ts';

test('hardwareFieldTest computes real summaries and escapes CSV cleanly', () => {
  const empty = summarizeFieldTestRuns([]);
  assert.equal(empty.totalRuns, 0);
  assert.equal(empty.avgRssiDbm, null);

  const r1 = createFieldTestRun({
    broadcasterDevice: 'esp32_c3',
    receiverDevice: 'Pixel 9',
    environment: 'outdoor_street',
    distanceMeters: 3,
    rssiDbm: -60,
    detectionRatePercent: 95,
    falsePositivePercent: 1,
    blurLatencyMs: 14,
    batteryPercent: 98,
    crcVerified: true,
    notes: 'sidewalk, jacket pocket',
  });
  const r2 = createFieldTestRun({
    broadcasterDevice: 'nrf52840',
    receiverDevice: 'iPhone 16',
    environment: 'indoor_venue',
    distanceMeters: 12,
    rssiDbm: -78,
    detectionRatePercent: 60,
    falsePositivePercent: 3,
    blurLatencyMs: 22,
    batteryPercent: 95,
    crcVerified: true,
    notes: 'behind wall',
  });

  const summary = summarizeFieldTestRuns([r1, r2]);
  assert.equal(summary.totalRuns, 2);
  assert.equal(summary.verifiedRuns, 2);
  assert.equal(summary.avgRssiDbm, -69);
  assert.equal(summary.maxDistanceMeetingGateMeters, 3);

  const csv = exportFieldTestRunsAsCsv([r1, r2]);
  assert.match(csv, /"sidewalk, jacket pocket"/);
  assert.match(csv, /esp32_c3/);
});

test('uploadDiscovery perceptual dHash and takedown notice generation behave deterministically', () => {
  const gradient: number[] = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 9; col++) {
      gradient.push(col * 20);
    }
  }
  const hashA = computeDHashFromGrayscale9x8(gradient);
  const hashB = computeDHashFromGrayscale9x8(gradient.map((v) => v + 5));
  const reversed = computeDHashFromGrayscale9x8([...gradient].reverse());

  assert.equal(hashA.length, 16);
  assert.equal(hammingDistanceHex64(hashA, hashB), 0);
  assert.equal(classifyDHashMatch(0).level, 'exact_or_near');
  assert.equal(hammingDistanceHex64(hashA, reversed) > 32, true);

  const notice = buildTakedownNotice({
    targetUrl: 'https://example.org/clip/123',
    platformLabel: 'Example Host',
    jurisdiction: 'gdpr_eu',
    requesterName: 'Test Citizen',
    reason: 'Recorded on street while opting out.',
  });
  assert.match(notice, /EU GDPR Article 17/);
  assert.match(notice, /https:\/\/example\.org\/clip\/123/);
  assert.match(notice, /Test Citizen/);
});

test('encryptedBackup AES-256-GCM round-trips payload and rejects wrong passphrase', async () => {
  const payload = { tag: 'street-01', mode: 'strict_blur', count: 3 };
  const envelope = await encryptBackupPayload(payload, 'correct-horse-battery');
  assert.equal(envelope.format, 'blurbubble-encrypted-backup-v1');
  assert.equal(envelope.cipher, 'AES-256-GCM');

  const restored = await decryptBackupPayload<typeof payload>(envelope, 'correct-horse-battery');
  assert.deepEqual(restored, payload);

  await assert.rejects(
    () => decryptBackupPayload(envelope, 'wrong-passphrase'),
    /Incorrect passphrase/
  );
  await assert.rejects(
    () => encryptBackupPayload(payload, 'short'),
    /at least 8 characters/
  );
});

test('discovery API reports honest status, flags walled gardens, and blocks private/loopback URLs', async () => {
  const app = createApiApp({ rateLimiter: { maxRequests: 50, windowMs: 60_000 } });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;

  try {
    const statusRes = await fetch(`${baseUrl}/api/discovery/status`);
    assert.equal(statusRes.status, 200);
    const statusJson = await statusRes.json();
    assert.equal(statusJson.ok, true);
    assert.equal(statusJson.walledGardenScrapingEnabled, false);

    // Block loopback / metadata addresses
    for (const blockedUrl of [
      'http://127.0.0.1/admin',
      'http://localhost:3000/api/health',
      'http://169.254.169.254/latest/meta-data/',
      'file:///etc/passwd',
      'http://192.168.1.1/',
    ]) {
      const blockedRes = await fetch(`${baseUrl}/api/discovery/inspect-url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: blockedUrl }),
      });
      assert.equal(blockedRes.status, 400, `Expected 400 for ${blockedUrl}`);
    }

    // Walled-garden URL returns honest manual-form response without scraping
    const igRes = await fetch(`${baseUrl}/api/discovery/inspect-url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://www.instagram.com/p/example/' }),
    });
    assert.equal(igRes.status, 200);
    const igJson = await igRes.json();
    assert.equal(igJson.sourceType, 'walled_garden_manual');
    assert.match(igJson.officialReportUrl, /help\.instagram\.com/);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

test('Citizen Mission panels render cleanly via SSR', () => {
  const receiverHtml = renderToStaticMarkup(
    React.createElement(HardwareReceiverBenchPanel, { state: INITIAL_CITIZEN_STATE })
  );
  assert.match(receiverHtml, /Two-Device Live Receiver Test/);
  assert.match(receiverHtml, /Hardware Field-Test Benchmark Logger/);

  const discoveryHtml = renderToStaticMarkup(React.createElement(UploadDiscoveryPanel));
  assert.match(discoveryHtml, /Public Upload Discovery/);
  assert.match(discoveryHtml, /On-Device Visual Frame Matcher/);
  assert.match(discoveryHtml, /Takedown Notice Drafts/);

  const storageHtml = renderToStaticMarkup(
    React.createElement(StorageChoicePanel, {
      state: INITIAL_CITIZEN_STATE,
      onRestoreState: () => {},
    })
  );
  assert.match(storageHtml, /Choose Where Your Data Lives/);
  assert.match(storageHtml, /AES-256-GCM/);
});
