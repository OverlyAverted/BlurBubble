import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  computeCrc16Modbus,
  formatFieldTestCsv,
  parseSerialLogLines,
  verifyCompact12bHexFrame,
} from '../scripts/serial_to_field_test_csv.mjs';
import { parseFieldTestImportText } from '../src/lib/fieldTestAnalyzer.ts';
import {
  isEncryptedVaultEnvelope,
  mergeSyncRevision,
  pullEncryptedVault,
  pushEncryptedVault,
  validateSyncEndpointUrl,
  wrapEncryptedVaultRecord,
} from '../src/lib/selfHostedSync.ts';
import { encryptBackupPayload, decryptBackupPayload } from '../src/lib/encryptedBackup.ts';
import { probeOnnxWebGpuCapabilities } from '../src/lib/onnxWebGpuProbe.ts';
import { createApiApp } from '../server/app.ts';

function buildValid12bHex(opcode = 0x01, flagsLow = 0x00): string {
  const bytes = new Uint8Array(12);
  bytes[0] = 0x01; // version
  bytes[1] = ((opcode & 0x07) << 2) | (flagsLow & 0x03);
  bytes[2] = 0xaa;
  bytes[3] = 0xbb;
  bytes[4] = 0xcc;
  bytes[5] = 0xdd;
  bytes[6] = 0x11;
  bytes[7] = 0x22;
  bytes[8] = 0x33;
  bytes[9] = 0x44;
  const crc = computeCrc16Modbus(bytes.slice(0, 10));
  bytes[10] = crc & 0xff;
  bytes[11] = (crc >> 8) & 0xff;
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
}

test('serial_to_field_test_csv parses UART logs, validates CRC-16, and round-trips into fieldTestAnalyzer', () => {
  const validHex = buildValid12bHex(0x01, 0x02); // strict_blur + child tag
  const corruptedHex = `${validHex.slice(0, -2)}00`;

  const goodCheck = verifyCompact12bHexFrame(validHex);
  assert.equal(goodCheck.valid, true);
  assert.equal(goodCheck.childProtectionTag, true);
  assert.equal(goodCheck.opcode, 0x01);

  const badCheck = verifyCompact12bHexFrame(corruptedHex);
  assert.equal(badCheck.valid, false);

  const sampleLog = [
    `[00:01.2] BB_TX_HEX=${validHex} RSSI=-58 DIST=2.5 LATENCY=16 BAT=94 NOTE="jacket pocket"`,
    `[00:02.4] unrelated boot log line`,
    `[00:03.1] BB_TX_HEX=${corruptedHex} RSSI=-79 DIST=9.0`,
  ].join('\n');

  const rows = parseSerialLogLines(sampleLog, {
    device: 'esp32_c3',
    receiver: 'Test Phone',
    env: 'outdoor_street',
  });
  assert.equal(rows.length, 2);
  assert.equal(rows[0].crcVerified, true);
  assert.equal(rows[0].rssiDbm, -58);
  assert.equal(rows[0].distanceMeters, 2.5);
  assert.equal(rows[0].blurLatencyMs, 16);
  assert.equal(rows[0].batteryPercent, 94);
  assert.equal(rows[1].crcVerified, false);

  const csv = formatFieldTestCsv(rows);
  const imported = parseFieldTestImportText(csv);
  assert.equal(imported.errors.length, 0);
  assert.equal(imported.runs.length, 2);
  assert.equal(imported.runs[0].crcVerified, true);
  assert.equal(imported.runs[1].crcVerified, false);
});

test('selfHostedSync enforces HTTPS URL rules, blocks embedded creds, and merges revisions cleanly', async () => {
  assert.equal(validateSyncEndpointUrl('https://vault.example.org/bb.json').ok, true);
  assert.equal(validateSyncEndpointUrl('http://vault.example.org/bb.json').ok, false);
  assert.equal(validateSyncEndpointUrl('https://user:pass@vault.example.org/bb.json').ok, false);
  assert.equal(validateSyncEndpointUrl('http://127.0.0.1:8080/bb.json').ok, false);
  assert.equal(
    validateSyncEndpointUrl('http://127.0.0.1:8080/bb.json', { allowLocalhost: true }).ok,
    true
  );

  const envelope = await encryptBackupPayload({ note: 'private street shield' }, 'CorrectHorse99!');
  assert.equal(isEncryptedVaultEnvelope(envelope), true);

  const rev1 = wrapEncryptedVaultRecord(envelope, 0);
  const rev2 = wrapEncryptedVaultRecord(envelope, rev1.revision);
  assert.equal(rev1.revision, 1);
  assert.equal(rev2.revision, 2);

  assert.equal(mergeSyncRevision(null, rev1).action, 'accept_remote');
  assert.equal(mergeSyncRevision(rev1, rev2).action, 'accept_remote');
  assert.equal(mergeSyncRevision(rev2, rev1).action, 'keep_local');
  assert.equal(mergeSyncRevision(rev2, rev2).action, 'in_sync');

  let pushedBody = '';
  let capturedAuth = '';
  const mockFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    if (init?.method === 'PUT') {
      pushedBody = String(init.body ?? '');
      const hdrs = (init.headers ?? {}) as Record<string, string>;
      capturedAuth = hdrs.Authorization ?? '';
      return new Response(null, { status: 204 });
    }
    return new Response(pushedBody, {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  const pushRes = await pushEncryptedVault(
    { url: 'https://vault.example.org/bb.json', bearerToken: 'tok-test' },
    rev2,
    mockFetch
  );
  assert.equal(pushRes.ok, true);
  assert.equal(capturedAuth, 'Bearer tok-test');
  assert.equal(pushedBody.includes('private street shield'), false); // ciphertext only!

  const pullRes = await pullEncryptedVault({ url: 'https://vault.example.org/bb.json' }, mockFetch);
  assert.equal(pullRes.ok, true);
  if (pullRes.ok) {
    const decrypted = await decryptBackupPayload<{ note: string }>(
      pullRes.record.envelope,
      'CorrectHorse99!'
    );
    assert.equal(decrypted.note, 'private street shield');
  }
});

test('onnxWebGpuProbe returns honest Node SSR fallback report', async () => {
  const report = await probeOnnxWebGpuCapabilities();
  assert.equal(report.runtimeEnvironment, 'node_ssr');
  assert.equal(report.recommendedBackend, 'mediapipe_wasm');
  assert.equal(report.webGpuAdapterAvailable, false);
});

test('POST /api/discovery/searxng-search blocks SSRF/HTTP and reports missing config honestly', async () => {
  const prevUrl = process.env.SEARXNG_BASE_URL;
  delete process.env.SEARXNG_BASE_URL;

  const app = createApiApp();
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const missingRes = await fetch(`${baseUrl}/api/discovery/searxng-search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'blurbubble privacy' }),
    });
    assert.equal(missingRes.status, 503);

    const httpRes = await fetch(`${baseUrl}/api/discovery/searxng-search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'blurbubble', instanceUrl: 'http://search.example.org' }),
    });
    assert.equal(httpRes.status, 400);

    const ssrfRes = await fetch(`${baseUrl}/api/discovery/searxng-search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'blurbubble', instanceUrl: 'https://127.0.0.1' }),
    });
    assert.equal(ssrfRes.status, 400);

    const shortQueryRes = await fetch(`${baseUrl}/api/discovery/searxng-search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'a', instanceUrl: 'https://search.example.org' }),
    });
    assert.equal(shortQueryRes.status, 400);

    const statusRes = await fetch(`${baseUrl}/api/discovery/status`);
    assert.equal(statusRes.status, 200);
    const statusJson = (await statusRes.json()) as { searxngConfigured?: boolean };
    assert.equal(statusJson.searxngConfigured, false);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevUrl !== undefined) {
      process.env.SEARXNG_BASE_URL = prevUrl;
    }
  }
});
