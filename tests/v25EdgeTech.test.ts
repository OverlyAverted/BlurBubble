import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import WebSocket from 'ws';
import { APP_VERSION, APP_VERSION_SHORT, APP_VERSION_TAG } from '../src/lib/appVersion';
import {
  embedC2paManifestInMp4,
  embedC2paManifestInPng,
  extractAndVerifyC2paFromMedia,
} from '../src/lib/c2paProvenance';
import { downloadBlob, downloadJson, downloadText } from '../src/lib/downloadBlob';
import { probeWebCodecsSupport } from '../src/lib/webcodecsExporter';
import {
  detectComputeCapabilities,
  mapMaskModeToGpuCode,
  resolveComputeBackend,
} from '../src/lib/webgpuRedactor';
import { attachBeaconSignalingServer } from '../server/signalingServer';

/** Minimal valid PNG binary (signature + IHDR + dummy IDAT + IEND) for C2PA chunk round-trip tests. */
function makeMinimalPngBytes(): Uint8Array {
  return new Uint8Array([
    // PNG signature
    137, 80, 78, 71, 13, 10, 26, 10,
    // IHDR chunk (length 13)
    0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52,
    0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0,
    0x90, 0x77, 0x53, 0xde,
    // IDAT chunk (length 4 payload)
    0, 0, 0, 4, 0x49, 0x44, 0x41, 0x54,
    0x11, 0x22, 0x33, 0x44,
    0x00, 0x00, 0x00, 0x00,
    // IEND chunk (length 0)
    0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44,
    0xae, 0x42, 0x60, 0x82,
  ]);
}

/** Minimal valid ISO BMFF / MP4 binary (ftyp + mdat) for C2PA JUMBF UUID round-trip tests. */
function makeMinimalMp4Bytes(): Uint8Array {
  return new Uint8Array([
    // ftyp box (16 bytes)
    0, 0, 0, 16, 0x66, 0x74, 0x79, 0x70,
    0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 0,
    // mdat box (16 bytes)
    0, 0, 0, 16, 0x6d, 0x64, 0x61, 0x74,
    0xaa, 0xbb, 0xcc, 0xdd, 0x01, 0x02, 0x03, 0x04,
  ]);
}

test('single-source version constants match expected 2.6.0 format', () => {
  assert.equal(APP_VERSION, '2.6.0');
  assert.equal(APP_VERSION_TAG, 'v2.6.0');
  assert.equal(APP_VERSION_SHORT, 'v2.6');
});

test('downloadBlob helpers remain safe no-ops in Node SSR environment', () => {
  assert.doesNotThrow(() => downloadBlob(new Blob(['ok']), 'test.txt'));
  assert.doesNotThrow(() => downloadText('hello', 'hello.txt'));
  assert.doesNotThrow(() => downloadJson({ ok: true }, 'ok.json'));
});

test('C2PA PNG caBX chunk signs, verifies authentically, and rejects 1-byte tampering', async () => {
  const original = makeMinimalPngBytes();
  const { signedBytes, manifest } = await embedC2paManifestInPng(original, {
    action: 'c2pa.redacted',
    maskMode: 'strict_blur',
    zoneCount: 2,
    exifStripped: true,
    rfc9402PolicyHex: 'BB 01 02 03',
  });

  assert.equal(manifest.trustModel, 'self_signed_device_key');
  assert.equal(manifest.assertions.zoneCount, 2);
  assert.equal(manifest.assertions.maskMode, 'strict_blur');

  const okResult = await extractAndVerifyC2paFromMedia(signedBytes);
  assert.equal(okResult.found, true);
  assert.equal(okResult.verified, true);
  assert.equal(okResult.hashMatches, true);
  assert.equal(okResult.signatureMatches, true);
  assert.equal(okResult.mediaFormat, 'image/png');

  // Flip 1 byte inside IDAT payload (offset 33 + 8 = 41)
  const tampered = new Uint8Array(signedBytes);
  tampered[41] ^= 0xff;
  const badResult = await extractAndVerifyC2paFromMedia(tampered);
  assert.equal(badResult.found, true);
  assert.equal(badResult.verified, false);
  assert.equal(badResult.hashMatches, false);
});

test('C2PA MP4 JUMBF uuid box signs, verifies authentically, and rejects 1-byte tampering', async () => {
  const original = makeMinimalMp4Bytes();
  const { signedBytes, manifest } = await embedC2paManifestInMp4(original, {
    action: 'c2pa.redacted',
    maskMode: 'pixelate',
    zoneCount: 1,
    exifStripped: true,
  });

  assert.equal(manifest.mediaFormat, 'video/mp4');
  const okResult = await extractAndVerifyC2paFromMedia(signedBytes);
  assert.equal(okResult.found, true);
  assert.equal(okResult.verified, true);
  assert.equal(okResult.hashMatches, true);
  assert.equal(okResult.signatureMatches, true);
  assert.equal(okResult.mediaFormat, 'video/mp4');

  // Flip 1 byte inside mdat box payload (offset 25)
  const tampered = new Uint8Array(signedBytes);
  tampered[25] ^= 0x01;
  const badResult = await extractAndVerifyC2paFromMedia(tampered);
  assert.equal(badResult.found, true);
  assert.equal(badResult.verified, false);
  assert.equal(badResult.hashMatches, false);
});

test('C2PA verifier reports honest not-found on unsigned PNG and unknown binary', async () => {
  const unsignedPng = await extractAndVerifyC2paFromMedia(makeMinimalPngBytes());
  assert.equal(unsignedPng.found, false);
  assert.equal(unsignedPng.verified, false);

  const randomBytes = await extractAndVerifyC2paFromMedia(new Uint8Array([1, 2, 3, 4, 5]));
  assert.equal(randomBytes.found, false);
  assert.equal(randomBytes.mediaFormat, 'unknown');
});

test('WebGPU & WebCodecs capability probes fall back cleanly in Node without browser globals', async () => {
  const caps = detectComputeCapabilities();
  assert.equal(caps.hasWebGpu, false);
  assert.equal(resolveComputeBackend('auto'), 'canvas2d');
  assert.equal(resolveComputeBackend('webgpu'), 'canvas2d');
  assert.equal(mapMaskModeToGpuCode('strict_blur'), 0);
  assert.equal(mapMaskModeToGpuCode('pixelate'), 1);
  assert.equal(mapMaskModeToGpuCode('magic_removal'), 2);
  assert.equal(mapMaskModeToGpuCode('black_bar'), 3);

  const wc = await probeWebCodecsSupport(960, 540, 24);
  assert.equal(wc.supported, false);
  assert.match(wc.reason, /MediaRecorder/i);
});

test('WebRTC signaling WebSocket server relays join, offer/answer, rejects invalid rooms, and cleans up', async () => {
  const server = http.createServer();
  const signaling = attachBeaconSignalingServer(server);

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const url = `ws://127.0.0.1:${address.port}/ws/beacon-signal`;

  const openClient = () =>
    new Promise<WebSocket>((resolve, reject) => {
      const ws = new WebSocket(url);
      ws.once('open', () => resolve(ws));
      ws.once('error', reject);
    });

  const nextJson = (ws: WebSocket) =>
    new Promise<Record<string, unknown>>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for WS message')), 2500);
      ws.once('message', (raw) => {
        clearTimeout(timer);
        resolve(JSON.parse(raw.toString()) as Record<string, unknown>);
      });
    });

  const wsA = await openClient();
  const wsB = await openClient();

  try {
    // Reject invalid room code
    const errPromise = nextJson(wsA);
    wsA.send(JSON.stringify({ type: 'join', roomCode: 'bad!' }));
    const errMsg = await errPromise;
    assert.equal(errMsg.type, 'error');

    // Join valid room AB12CD
    const aJoinedP = nextJson(wsA);
    wsA.send(JSON.stringify({ type: 'join', roomCode: 'AB12CD', label: 'PhoneA' }));
    const aJoined = await aJoinedP;
    assert.equal(aJoined.type, 'joined');
    assert.equal(aJoined.roomCode, 'AB12CD');
    assert.deepEqual(aJoined.peers, []);

    const aPeerJoinedP = nextJson(wsA);
    const bJoinedP = nextJson(wsB);
    wsB.send(JSON.stringify({ type: 'join', roomCode: 'AB12CD', label: 'LaptopB' }));
    const [aPeerJoined, bJoined] = await Promise.all([aPeerJoinedP, bJoinedP]);
    assert.equal(bJoined.type, 'joined');
    assert.equal(Array.isArray(bJoined.peers) ? bJoined.peers.length : 0, 1);
    assert.equal(aPeerJoined.type, 'peer-joined');
    assert.equal(aPeerJoined.label, 'LaptopB');

    // Relay offer from A -> B
    const offerP = nextJson(wsB);
    wsA.send(JSON.stringify({ type: 'offer', data: { type: 'offer', sdp: 'v=0' } }));
    const offerMsg = await offerP;
    assert.equal(offerMsg.type, 'offer');
    assert.deepEqual(offerMsg.data, { type: 'offer', sdp: 'v=0' });

    // Verify peer-left fires on disconnect
    const leftP = nextJson(wsA);
    wsB.close();
    const leftMsg = await leftP;
    assert.equal(leftMsg.type, 'peer-left');
  } finally {
    wsA.close();
    wsB.close();
    signaling.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
