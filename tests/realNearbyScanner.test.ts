import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  classifyNearbySignal,
  estimateProximityZone,
  normalizeUuid16,
} from '../src/lib/nearbySignalClassifier.ts';
import {
  exportSightingsAsCsv,
  getRepeatedSightings,
  isRepeatedFollowAlert,
  pruneSightingRecords,
  recordSighting,
  setSightingSafeFlag,
  SIGHTING_BUCKET_MS,
  SIGHTING_RETENTION_MS,
  updateSightingNote,
} from '../src/lib/nearbySightingLedger.ts';
import { detectNearbyScanCapabilities } from '../src/lib/nativeBleBridge.ts';
import { computeCrc16Modbus } from '../src/lib/rfc9402WireProtocol.ts';
import { RealNearbyScanner } from '../src/components/glasses/RealNearbyScanner.tsx';

function buildValidCompactHex(opcode = 0x01, flagsLow = 0x02): string {
  const bytes = new Uint8Array(12);
  bytes[0] = 0x01;
  bytes[1] = ((opcode & 0x07) << 2) | (flagsLow & 0x03);
  bytes[2] = 0x10;
  bytes[3] = 0x20;
  bytes[4] = 0x30;
  bytes[5] = 0x40;
  bytes[6] = 0x50;
  bytes[7] = 0x60;
  bytes[8] = 0x70;
  bytes[9] = 0x80;
  const crc = computeCrc16Modbus(bytes.slice(0, 10));
  bytes[10] = crc & 0xff;
  bytes[11] = (crc >> 8) & 0xff;
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0').toUpperCase()).join('');
}

test('nearbySignalClassifier matches BB-BLE-v1, trackers, glasses cues, generic BLE, and Android Wi-Fi', () => {
  assert.equal(normalizeUuid16('0000fe69-0000-1000-8000-00805f9b34fb'), 'FE69');
  assert.equal(estimateProximityZone(-52), 'immediate');
  assert.equal(estimateProximityZone(-68), 'near');
  assert.equal(estimateProximityZone(-85), 'far');
  assert.equal(estimateProximityZone(null), 'unknown');

  const bbVerified = classifyNearbySignal({
    id: 'bb-1',
    transport: 'capacitor_ble',
    rssiDbm: -55,
    serviceUuids: ['FE69'],
    serviceDataHexByUuid: { FE69: buildValidCompactHex(0x01, 0x02) },
  });
  assert.equal(bbVerified.category, 'bb_ble_v1');
  assert.equal(bbVerified.confidence, 'verified');
  assert.equal(bbVerified.zone, 'immediate');
  assert.match(bbVerified.label, /Child Opt-Out/);

  const dult = classifyNearbySignal({
    id: 'tr-1',
    transport: 'capacitor_ble',
    rssiDbm: -64,
    serviceUuids: ['0000fcb2-0000-1000-8000-00805f9b34fb'],
  });
  assert.equal(dult.category, 'tracker');
  assert.match(dult.label, /DULT/);

  const tile = classifyNearbySignal({
    id: 'tr-2',
    transport: 'capacitor_ble',
    serviceUuids: ['FEED'],
  });
  assert.equal(tile.category, 'tracker');
  assert.match(tile.label, /Tile/);

  const smartTag = classifyNearbySignal({
    id: 'tr-3',
    transport: 'capacitor_ble',
    serviceUuids: ['FD5A'],
  });
  assert.equal(smartTag.category, 'tracker');
  assert.match(smartTag.label, /SmartTag/);

  const fmdn = classifyNearbySignal({
    id: 'tr-4',
    transport: 'capacitor_ble',
    serviceUuids: ['FEAA'],
    serviceDataHexByUuid: { FEAA: '41AABBCCDD' },
  });
  assert.equal(fmdn.category, 'tracker');
  assert.match(fmdn.matchedIdentifier, /0x41/);

  const airTag = classifyNearbySignal({
    id: 'tr-5',
    transport: 'capacitor_ble',
    manufacturerCompanyIds: [0x004c],
    manufacturerDataHexById: { '0x004C': '121910AABB' },
  });
  assert.equal(airTag.category, 'tracker');
  assert.match(airTag.label, /Apple Find My/);

  const metaGlasses = classifyNearbySignal({
    id: 'gl-1',
    transport: 'capacitor_ble',
    manufacturerCompanyIds: [0x01ab],
  });
  assert.equal(metaGlasses.category, 'glasses_cue');
  assert.equal(metaGlasses.confidence, 'possible_cue');
  assert.ok(metaGlasses.caveat && /cannot confirm active recording/i.test(metaGlasses.caveat));

  const luxottica = classifyNearbySignal({
    id: 'gl-2',
    transport: 'capacitor_ble',
    manufacturerCompanyIds: [0x0d53],
  });
  assert.equal(luxottica.category, 'glasses_cue');

  const genericPhone = classifyNearbySignal({
    id: 'ph-1',
    transport: 'capacitor_ble',
    localName: 'Headphones',
    rssiDbm: -80,
  });
  assert.equal(genericPhone.category, 'generic_ble');
  assert.equal(genericPhone.confidence, 'generic');

  const goproAp = classifyNearbySignal({
    id: 'wf-1',
    transport: 'capacitor_wifi',
    ssid: 'GoPro-Hero12',
    bssid: 'AA:BB:CC:DD:EE:FF',
    rssiDbm: -61,
    wifiSecurity: '[WPA2-PSK]',
    ageSeconds: 4,
  });
  assert.equal(goproAp.category, 'wifi_ap');
  assert.equal(goproAp.confidence, 'possible_cue');
  assert.match(goproAp.label, /Action Camera/);

  const homeWifi = classifyNearbySignal({
    id: 'wf-2',
    transport: 'capacitor_wifi',
    ssid: 'CafeGuest',
    rssiDbm: -70,
  });
  assert.equal(homeWifi.category, 'wifi_ap');
  assert.equal(homeWifi.confidence, 'generic');
});

test('nearbySightingLedger tracks 5-minute buckets, triggers follow alert, respects safe list, and prunes 24h', () => {
  const baseMs = Date.UTC(2026, 11, 24, 12, 0, 0);
  const tracker = classifyNearbySignal({
    id: 'trk-a',
    transport: 'capacitor_ble',
    serviceUuids: ['FCB2'],
    rssiDbm: -72,
  });

  // Burst inside same 5-min bucket should NOT alert
  let ledger = recordSighting([], tracker, baseMs);
  ledger = recordSighting(ledger, { ...tracker, rssiDbm: -60 }, baseMs + 20_000);
  assert.equal(ledger[0].sightingCount, 2);
  assert.equal(ledger[0].distinctBuckets.length, 1);
  assert.equal(ledger[0].peakRssiDbm, -60);
  assert.equal(isRepeatedFollowAlert(ledger[0]), false);

  // Two more distinct 5-min buckets -> alert fires
  ledger = recordSighting(ledger, tracker, baseMs + SIGHTING_BUCKET_MS + 1000);
  assert.equal(isRepeatedFollowAlert(ledger[0]), false);
  ledger = recordSighting(ledger, tracker, baseMs + SIGHTING_BUCKET_MS * 2 + 2000);
  assert.equal(ledger[0].distinctBuckets.length, 3);
  assert.equal(isRepeatedFollowAlert(ledger[0]), true);
  assert.equal(getRepeatedSightings(ledger).length, 1);

  // Mark safe suppresses alert; note persists
  ledger = updateSightingNote(ledger, tracker.fingerprint, 'Friend bike tag');
  ledger = setSightingSafeFlag(ledger, tracker.fingerprint, true);
  assert.equal(isRepeatedFollowAlert(ledger[0]), false);
  assert.equal(ledger[0].userNote, 'Friend bike tag');

  // CSV export contains expected header and note
  const csv = exportSightingsAsCsv(ledger);
  assert.match(csv, /distinct5MinBuckets/);
  assert.match(csv, /Friend bike tag/);

  // Auto-prune drops records older than 24h
  const pruned = pruneSightingRecords(ledger, baseMs + SIGHTING_RETENTION_MS + SIGHTING_BUCKET_MS * 3);
  assert.equal(pruned.length, 0);
});

test('RealNearbyScanner renders honest browser capability note and empty state cleanly in SSR', () => {
  const caps = detectNearbyScanCapabilities();
  assert.equal(caps.nativeWifiScan, false);
  assert.equal(caps.nativeAllBleScan, false);

  const html = renderToStaticMarkup(React.createElement(RealNearbyScanner));
  assert.match(html, /Real Nearby Scanner/);
  assert.match(html, /No real signals captured yet/);
  assert.match(html, /Repeat Sightings/);
  assert.match(html, /Wi-Fi/);
});
