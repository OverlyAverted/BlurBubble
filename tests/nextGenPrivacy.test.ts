import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyNearbySignal } from '../src/lib/nearbySignalClassifier';
import {
  analyzeUltrasonicSpectrum,
  canSampleRateCaptureBand,
  classifyUltrasonicEvent,
  getNyquistCeilingHz,
} from '../src/lib/ultrasonicDetector';
import {
  detectContainerFormat,
  inspectMediaMetadata,
  stripMediaMetadata,
} from '../src/lib/mediaMetadataInspector';
import { applyAntiAiCloakToPixels } from '../src/lib/antiAiCloak';
import { encodePcm16Wav, redactPcmSamples } from '../src/lib/audioFileRedactor';
import { runPhoneLeakAudit } from '../src/lib/phoneLeakAudit';
import { HIDDEN_SURVEILLANCE_VECTORS } from '../src/data/hiddenSurveillanceVectors';
import { buildGlassesSdkContract } from '../src/lib/nfcDoorwayTag';

test('BLE classifier detects Snap Inc. 0x03C2 and AI wearable pendant cues honestly', () => {
  const snap = classifyNearbySignal({
    id: 'snap-1',
    transport: 'capacitor_ble',
    manufacturerCompanyIds: [0x03c2],
    rssiDbm: -62,
  });
  assert.equal(snap.category, 'glasses_cue');
  assert.equal(snap.confidence, 'possible_cue');
  assert.match(snap.label, /Snap/i);
  assert.match(snap.caveat ?? '', /cannot confirm active recording/i);

  const pendant = classifyNearbySignal({
    id: 'pend-1',
    transport: 'capacitor_ble',
    localName: 'Limitless Pendant',
    rssiDbm: -55,
  });
  assert.equal(pendant.category, 'ai_wearable');
  assert.equal(pendant.confidence, 'possible_cue');
  assert.match(pendant.caveat ?? '', /spoofed|cannot confirm/i);
});

test('Ultrasonic detector computes Nyquist ceiling and identifies narrowband 19.2 kHz spikes', () => {
  assert.equal(getNyquistCeilingHz(48_000), 24_000);
  assert.equal(canSampleRateCaptureBand(48_000), true);
  assert.equal(canSampleRateCaptureBand(32_000), false);

  const bins = new Float32Array(2048).fill(-85);
  const targetBin = Math.round((19_200 / 24_000) * 2048);
  bins[targetBin] = -52;

  const frame = analyzeUltrasonicSpectrum(bins, 48_000, { snrThresholdDb: 12 });
  assert.equal(frame.canHearUltrasonic, true);
  assert.equal(frame.isSpike, true);
  assert.ok(frame.peakFreqHz >= 19_000 && frame.peakFreqHz <= 19_400);
  assert.ok(frame.snrDb >= 30);

  assert.equal(classifyUltrasonicEvent(2500, 18), 'possible_beacon');
  assert.equal(classifyUltrasonicEvent(200, 20), 'ambient_harmonic');
});

test('Media metadata inspector detects and losslessly strips JPEG EXIF and C2PA blocks', () => {
  const exifPayload = new Uint8Array([
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // Exif\0\0
    0x88, 0x25, // GPS IFD marker
    0x01, 0x02,
  ]);
  const app1Len = exifPayload.length + 2;
  const c2paPayload = new TextEncoder().encode('jumbc2pa-manifest-test');
  const app11Len = c2paPayload.length + 2;

  const jpeg = new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xe1, (app1Len >> 8) & 0xff, app1Len & 0xff, ...exifPayload,
    0xff, 0xeb, (app11Len >> 8) & 0xff, app11Len & 0xff, ...c2paPayload,
    0xff, 0xda, 0x00, 0x04, 0x11, 0x22, // minimal SOS stub
    0xff, 0xd9, // EOI
  ]);

  assert.equal(detectContainerFormat(jpeg), 'jpeg');
  const report = inspectMediaMetadata(jpeg);
  assert.equal(report.exifPresent, true);
  assert.equal(report.gpsFound, true);
  assert.equal(report.c2paPresent, true);

  const stripped = stripMediaMetadata(jpeg, {
    stripGpsAndExif: true,
    stripXmpAndText: true,
    stripC2pa: true,
  });
  assert.equal(stripped.removedCount, 2);
  const rechecked = inspectMediaMetadata(stripped.bytes);
  assert.equal(rechecked.exifPresent, false);
  assert.equal(rechecked.gpsFound, false);
  assert.equal(rechecked.c2paPresent, false);
});

test('Anti-AI cloak applies deterministic bounded pixel perturbations with valid PSNR', () => {
  const src = new Uint8ClampedArray(16 * 16 * 4);
  for (let i = 0; i < src.length; i += 4) {
    src[i] = 128;
    src[i + 1] = 128;
    src[i + 2] = 128;
    src[i + 3] = 255;
  }

  const zero = applyAntiAiCloakToPixels(src, 16, 16, 0);
  assert.equal(zero.meanAbsDelta, 0);

  const mid = applyAntiAiCloakToPixels(src, 16, 16, 50);
  assert.ok(mid.meanAbsDelta > 0);
  assert.ok(mid.psnrDb > 25 && mid.psnrDb < 60);
});

test('Offline audio redactor mutes time windows and encodes clean 44-byte PCM WAV header', () => {
  const samples = new Float32Array(8000).fill(0.5);
  const redacted = redactPcmSamples(samples, 8000, {
    pitchSemitones: 0,
    muteStartSec: 0.25,
    muteEndSec: 0.5,
    addSubtleMaskNoise: false,
  });
  assert.equal(redacted[1000], 0.5);
  assert.equal(redacted[2500], 0);
  assert.equal(redacted[5000], 0.5);

  const wav = encodePcm16Wav([redacted], 8000);
  assert.equal(wav.byteLength, 44 + redacted.length * 2);
  assert.equal(String.fromCharCode(wav[0], wav[1], wav[2], wav[3]), 'RIFF');
  assert.equal(String.fromCharCode(wav[8], wav[9], wav[10], wav[11]), 'WAVE');
});

test('Phone leak audit handles SSR cleanly and field guide/NFC contract stay accurate', async () => {
  const audit = await runPhoneLeakAudit();
  assert.equal(audit.runtime, 'node_ssr');
  assert.ok(audit.findings.length >= 1);

  assert.ok(HIDDEN_SURVEILLANCE_VECTORS.length >= 10);
  const ids = new Set(HIDDEN_SURVEILLANCE_VECTORS.map((v) => v.id));
  assert.ok(ids.has('alpr-flock'));
  assert.ok(ids.has('tpms-ids'));
  assert.ok(ids.has('smart-tv-acr'));
  assert.ok(ids.has('ai-pendants'));

  const sdk = buildGlassesSdkContract();
  assert.match(sdk.protocol, /BB-BLE-v1/);
  assert.doesNotMatch(sdk.protocol, /RFC-9402/);
});
