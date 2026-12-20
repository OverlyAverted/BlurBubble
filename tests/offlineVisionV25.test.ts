import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createApiApp } from '../server/app.ts';
import {
  resolvePreferredEngine,
  resolveVisionTierLabel,
  VISION_MODEL_MANIFEST,
} from '../src/lib/offlineVisionEngine.ts';
import { verifySignedPassportEnvelope } from '../src/lib/privacyCrypto.ts';
import { signVisionBenchmarkReceipt } from '../src/lib/visionBenchmarkReceipt.ts';
import { IspTelemetryProfiler } from '../src/lib/visionTelemetryProfiler.ts';

test('IspTelemetryProfiler bounds ring buffer to capacity, computes percentiles, and guards tab spikes', () => {
  const profiler = new IspTelemetryProfiler(10);
  profiler.setDelegate('webgl2_gpu');

  const idle = profiler.getSnapshot(30);
  assert.equal(idle.sampleCount, 0);
  assert.equal(idle.budgetStatus, 'idle');

  // Insert 12 samples (first 2 should be overwritten by ring buffer)
  for (let i = 0; i < 12; i++) {
    profiler.record({ detectMs: 10, composeMs: 2, faceCount: 2 });
  }
  // Background-tab spike (> 2000ms) must be ignored
  profiler.record({ detectMs: 3500, composeMs: 5, faceCount: 1 });

  const snap60 = profiler.getSnapshot(60);
  assert.equal(snap60.sampleCount, 10);
  assert.equal(snap60.avgDetectMs, 10);
  assert.equal(snap60.avgComposeMs, 2);
  assert.equal(snap60.medianTotalMs, 12);
  assert.equal(snap60.p95TotalMs, 12);
  assert.equal(snap60.budgetStatus, 'pass');
  assert.equal(snap60.delegate, 'webgl2_gpu');

  // Push slow frames to verify OVER_BUDGET classification
  for (let i = 0; i < 10; i++) {
    profiler.record({ detectMs: 38, composeMs: 6, faceCount: 3 });
  }
  const slow30 = profiler.getSnapshot(30);
  assert.equal(slow30.budgetStatus, 'over_budget');
  assert.equal(slow30.p95TotalMs, 44);
});

test('resolvePreferredEngine cascades cleanly across Tier 1, Tier 2, and Tier 3', () => {
  assert.equal(
    resolvePreferredEngine('auto', { modelCached: true, hasNativeFaceDetector: true }),
    'mediapipe_blazeface'
  );
  assert.equal(
    resolvePreferredEngine('auto', { modelCached: false, hasNativeFaceDetector: true }),
    'native_face_detector'
  );
  assert.equal(
    resolvePreferredEngine('auto', { modelCached: false, hasNativeFaceDetector: false }),
    'offline_multi_cluster'
  );
  assert.equal(
    resolvePreferredEngine('mediapipe_blazeface', { modelCached: false, hasNativeFaceDetector: true }),
    'native_face_detector'
  );
  assert.equal(
    resolvePreferredEngine('offline_multi_cluster', { modelCached: true, hasNativeFaceDetector: true }),
    'offline_multi_cluster'
  );
  assert.equal(resolveVisionTierLabel('mediapipe_blazeface', 'webgl2_gpu'), 'BlazeFace · WebGL2');
  assert.equal(resolveVisionTierLabel('mediapipe_blazeface', 'wasm_cpu'), 'BlazeFace · WASM CPU');
  assert.equal(resolveVisionTierLabel('native_face_detector', 'native_api'), 'Native FaceDetector');
  assert.equal(resolveVisionTierLabel('offline_multi_cluster', 'ts_heuristic'), 'Offline Cluster');
});

test('VISION_MODEL_MANIFEST enforces same-origin zero-CDN URLs and exact SHA-256 disk parity', () => {
  for (const entry of VISION_MODEL_MANIFEST) {
    assert.ok(entry.url.startsWith('/models/vision/'), `Expected same-origin path for ${entry.url}`);
    assert.equal(entry.sha256.length, 64);

    const diskPath = path.join(process.cwd(), 'public', entry.url);
    assert.ok(fs.existsSync(diskPath), `Missing self-hosted asset at ${diskPath}`);
    const bytes = fs.readFileSync(diskPath);
    assert.equal(bytes.byteLength, entry.rawBytes, `Byte size mismatch for ${entry.url}`);
    const actualSha = crypto.createHash('sha256').update(bytes).digest('hex');
    assert.equal(actualSha, entry.sha256, `SHA-256 mismatch for ${entry.url}`);
  }
});

test('signVisionBenchmarkReceipt produces ECDSA P-256 envelope verifiable offline and tamper-evident', async () => {
  const profiler = new IspTelemetryProfiler(10);
  profiler.setDelegate('wasm_cpu');
  profiler.record({ detectMs: 14.5, composeMs: 2.1, faceCount: 2 });

  const signed = await signVisionBenchmarkReceipt({
    sourceMode: 'synthetic_scene',
    activeTier: 'mediapipe_blazeface',
    activeTierLabel: 'BlazeFace · WASM CPU',
    telemetry: profiler.getSnapshot(30),
    policy: {
      maskMode: 'strict_blur',
      minConfidence: 0.45,
      paddingMarginPct: 25,
      rfc9402Triggered: true,
      lastWireFrameHex: '01 06 42 4C 55 52 94 02 02 50 00 00',
    },
  });

  assert.equal(signed.documentType, 'BLURBUBBLE_OEM_VISION_BENCHMARK_V1');
  assert.equal(signed.appVersion, '2.5.0');

  const validCheck = await verifySignedPassportEnvelope({
    signedPayload: signed.signedPayload,
    ecdsaPublicKey: signed.ecdsaPublicKey,
    ecdsaSignature: signed.ecdsaSignature,
  });
  assert.equal(validCheck.verified, true);

  const tamperedCheck = await verifySignedPassportEnvelope({
    signedPayload: signed.signedPayload.replace('strict_blur', 'none'),
    ecdsaPublicKey: signed.ecdsaPublicKey,
    ecdsaSignature: signed.ecdsaSignature,
  });
  assert.equal(tamperedCheck.verified, false);
});

test('Production CSP allows wasm-unsafe-eval (not unsafe-eval) and sets application/wasm MIME header', async () => {
  const express = (await import('express')).default;
  const prevEnv = process.env.NODE_ENV;
  const prevStandalone = process.env.STANDALONE_CSP;
  process.env.NODE_ENV = 'production';
  process.env.STANDALONE_CSP = 'true';

  const app = createApiApp();
  app.use(express.static(path.join(process.cwd(), 'public')));
  const server = app.listen(0, '127.0.0.1');

  try {
    await new Promise<void>((resolve) => server.once('listening', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const healthRes = await fetch(`${baseUrl}/api/health`);
    const csp = healthRes.headers.get('content-security-policy') || '';
    assert.ok(csp.includes("'wasm-unsafe-eval'"), `Expected 'wasm-unsafe-eval' in CSP: ${csp}`);
    assert.ok(!csp.includes("'unsafe-eval'"), `Banned 'unsafe-eval' found in CSP: ${csp}`);

    const wasmRes = await fetch(`${baseUrl}/models/vision/wasm/vision_wasm_internal.wasm`);
    assert.equal(wasmRes.status, 200);
    assert.match(wasmRes.headers.get('content-type') || '', /^application\/wasm\b/i);
  } finally {
    server.close();
    process.env.NODE_ENV = prevEnv;
    process.env.STANDALONE_CSP = prevStandalone;
  }
});
