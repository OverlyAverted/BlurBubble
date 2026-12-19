import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { detectFaceClustersInRgba } from '../src/lib/offlineVisionEngine';
import { packEncryptedEnvelope, unpackEncryptedEnvelope } from '../src/lib/opfsVault';
import { isPasskeySupported } from '../src/lib/passkeyAuth';
import { parseAndValidateCitizenBackup } from '../src/lib/backupSchema';
import type { CitizenState } from '../src/types';

test('offlineVisionEngine detects multiple synthetic skin-tone face clusters deterministically', () => {
  const W = 64;
  const H = 48;
  const rgba = new Uint8ClampedArray(W * H * 4);

  // Fill dark slate background
  for (let i = 0; i < W * H; i++) {
    rgba[i * 4] = 15;
    rgba[i * 4 + 1] = 23;
    rgba[i * 4 + 2] = 42;
    rgba[i * 4 + 3] = 255;
  }

  // Paint two separated skin-tone rectangles (YCbCr skin cluster)
  const paintFace = (x0: number, y0: number, bw: number, bh: number) => {
    for (let y = y0; y < y0 + bh; y++) {
      for (let x = x0; x < x0 + bw; x++) {
        const idx = (y * W + x) * 4;
        rgba[idx] = 215;
        rgba[idx + 1] = 165;
        rgba[idx + 2] = 135;
        rgba[idx + 3] = 255;
      }
    }
  };

  paintFace(8, 10, 12, 16);
  paintFace(40, 12, 12, 16);

  const faces = detectFaceClustersInRgba(rgba, W, H, 640, 480, 6);
  assert.equal(faces.length, 2);
  assert.equal(faces[0].engine, 'offline_multi_cluster');
  assert.ok(faces[0].width > 100 && faces[0].height > 120);
  assert.ok(faces[1].width > 100 && faces[1].height > 120);
  assert.ok(Math.abs(faces[0].x - faces[1].x) > 200);
});

test('opfsVault AES-GCM 256-bit envelope round-trips plaintext and rejects tampering', async () => {
  const subtle = webcrypto.subtle;
  const key = (await subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ])) as CryptoKey;

  const secretText = JSON.stringify({ shield: 'active', anonId: 'BB-TEST-9402' });
  const encoded = new TextEncoder().encode(secretText);
  const packed = await packEncryptedEnvelope(encoded, key);
  assert.ok(packed.byteLength > encoded.byteLength + 12);

  const unpacked = await unpackEncryptedEnvelope(packed, key);
  assert.equal(new TextDecoder().decode(unpacked), secretText);

  // Tamper with ciphertext byte -> must throw authentication failure
  const tampered = new Uint8Array(packed);
  tampered[tampered.length - 1] ^= 0xff;
  await assert.rejects(() => unpackEncryptedEnvelope(tampered, key));
});

test('passkeyAuth detects unsupported Node runtime cleanly', () => {
  assert.equal(isPasskeySupported(), false);
});

test('Zod backupSchema validates, clamps range, and preserves fallback on invalid privacyLevel', () => {
  const fallback = {
    isBroadcasting: true,
    privacyLevel: 'strict_blur',
    rangeMeters: 10,
    anonymousId: 'FALLBACK-ID',
    facialRecognitionOptOut: true,
    dataRetentionPref: 'zero_retention',
    registeredEntities: [],
    registeredFaces: [],
  } as CitizenState;

  const restored = parseAndValidateCitizenBackup(
    JSON.stringify({
      exportedProfile: {
        anonymousId: 'USER-1234',
        rangeMeters: 999,
        registeredEntities: [{ id: 'e1' }],
        privacyLevel: 'invalid_mode',
      },
    }),
    fallback
  );

  assert.equal(restored.anonymousId, 'USER-1234');
  assert.equal(restored.rangeMeters, 100);
  assert.equal(restored.privacyLevel, 'strict_blur');

  assert.throws(() => parseAndValidateCitizenBackup('{"anonymousId": ""}', fallback));
});

test('sanitizeHttpUrl permits http/https and blocks javascript/data/vbscript schemes', async () => {
  const { sanitizeHttpUrl } = await import('../src/lib/safeUrl');
  assert.equal(sanitizeHttpUrl('https://youtube.com/watch?v=abc'), 'https://youtube.com/watch?v=abc');
  assert.equal(sanitizeHttpUrl('http://example.com/path'), 'http://example.com/path');
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), '#');
  assert.equal(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>'), '#');
  assert.equal(sanitizeHttpUrl('vbscript:msgbox(1)'), '#');
  assert.equal(sanitizeHttpUrl('not a url'), '#');
  assert.equal(sanitizeHttpUrl(''), '#');
});
