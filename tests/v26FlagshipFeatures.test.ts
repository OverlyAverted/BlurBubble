import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { buildZipArchive, computeCrc32, inspectZipArchive } from '../src/lib/zipExporter.ts';
import {
  assignStableSubjectSlots,
  cosineSimilarity,
  matchWhitelistEntry,
  normalizeDescriptorVector,
  type PersistentTrackSlot,
} from '../src/lib/multiPersonWhitelist.ts';
import { filterActiveZones } from '../src/components/glasses/useBatchPhotoQueue.ts';
import {
  clampVoiceSettings,
  DEFAULT_VOICE_REDACTION_SETTINGS,
  semitonesToPitchFactor,
} from '../src/lib/audioAnonymizer.ts';

test('pure-TS ZIP archiver round-trips multiple files, deduplicates names, and detects CRC tampering', () => {
  const payloadA = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);
  const payloadB = new TextEncoder().encode('blurbubble-clean-meta');

  const archive = buildZipArchive([
    { name: '../../evil/photo.png', data: payloadA },
    { name: 'photo.png', data: payloadB },
  ]);

  const entries = inspectZipArchive(archive);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].name, 'photo.png');
  assert.equal(entries[1].name, 'photo-2.png');
  assert.equal(entries[0].crcOk, true);
  assert.equal(entries[1].crcOk, true);
  assert.deepEqual(entries[0].data, payloadA);
  assert.deepEqual(entries[1].data, payloadB);

  // Standard IEEE CRC-32 sanity check
  assert.equal(computeCrc32(new TextEncoder().encode('123456789')), 0xcbf43926);

  // Flip 1 byte in payload data and verify CRC failure is caught
  const tampered = archive.slice();
  tampered[30 + 'photo.png'.length + 2] ^= 0xff;
  const tamperedEntries = inspectZipArchive(tampered);
  assert.equal(tamperedEntries[0].crcOk, false);
});

test('multi-person tracker keeps Subject A/B IDs stable across motion and short dropouts', () => {
  const counter = { current: 0 };
  const descA = normalizeDescriptorVector([0.9, 0.2, 0.1, 0.4]);
  const descB = normalizeDescriptorVector([0.1, 0.9, 0.3, 0.2]);

  const whitelist = [
    {
      id: 'wl-maya',
      label: 'Maya',
      createdAt: '2026-12-21T00:00:00.000Z',
      descriptorVector: descA,
      consentNote: 'Opt-in consent',
    },
  ];

  // Frame 1: two people appear
  let slots: PersistentTrackSlot[] = assignStableSubjectSlots(
    [],
    [
      { x: 25, y: 40, wPct: 18, hPct: 28, descriptor: descA },
      { x: 72, y: 42, wPct: 18, hPct: 28, descriptor: descB },
    ],
    { whitelist, nextSlotCounterRef: counter }
  );
  assert.equal(slots.length, 2);
  const firstA = slots.find((s) => s.x < 50)!;
  const firstB = slots.find((s) => s.x > 50)!;
  assert.equal(firstA.matchedWhitelistId, 'wl-maya');
  assert.equal(firstB.matchedWhitelistId, undefined);

  // Frame 2: slight motion + Subject B occluded for 1 frame
  slots = assignStableSubjectSlots(
    slots,
    [{ x: 27, y: 41, wPct: 18, hPct: 28, descriptor: descA }],
    { whitelist, nextSlotCounterRef: counter, maxMissedFrames: 5 }
  );
  assert.equal(slots.length, 2);
  assert.equal(slots.find((s) => s.trackId === firstA.trackId)?.missedFrames, 0);
  assert.equal(slots.find((s) => s.trackId === firstB.trackId)?.missedFrames, 1);

  assert.equal(matchWhitelistEntry(descB, whitelist), null);
  assert.ok(cosineSimilarity(descA, descA) > 0.999);
});

test('selective face blur filterActiveZones excludes Keep Visible zones cleanly', () => {
  const zones = [
    { id: 'z1', xPercent: 25, yPercent: 40, rxPercent: 10, ryPercent: 12 },
    { id: 'z2', xPercent: 60, yPercent: 42, rxPercent: 10, ryPercent: 12 },
    { id: 'z3', xPercent: 82, yPercent: 44, rxPercent: 10, ryPercent: 12 },
  ];
  const filtered = filterActiveZones(zones, ['z2']);
  assert.deepEqual(filtered.map((z) => z.id), ['z1', 'z3']);
});

test('voice redaction clamps parameters cleanly and defaults to formant pitch shift', () => {
  assert.equal(DEFAULT_VOICE_REDACTION_SETTINGS.mode, 'pitch_shift');
  const clamped = clampVoiceSettings({
    enabled: true,
    mode: 'vocoder',
    shiftSemitones: 99,
    gain: -3,
  });
  assert.equal(clamped.shiftSemitones, 12);
  assert.equal(clamped.gain, 0);
  assert.equal(clamped.mode, 'vocoder');

  assert.ok(Math.abs(semitonesToPitchFactor(12) - 2) < 1e-6);
  assert.ok(Math.abs(semitonesToPitchFactor(-12) - 0.5) < 1e-6);
});

test('PWA manifest declares Share Target and Capacitor native bridge scaffolds exist', () => {
  const root = process.cwd();
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public', 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.share_target.action, '/share-target');
  assert.equal(manifest.share_target.method, 'POST');
  assert.ok(fs.existsSync(path.join(root, 'public', 'sw-share-target.js')));
  assert.ok(fs.existsSync(path.join(root, 'capacitor.config.ts')));
  assert.ok(fs.existsSync(path.join(root, 'production_assets', 'capacitor', 'BlurBubbleBleCapacitorPlugin.swift')));
  assert.ok(fs.existsSync(path.join(root, 'production_assets', 'capacitor', 'BlurBubbleBleCapacitorPlugin.kt')));
});
