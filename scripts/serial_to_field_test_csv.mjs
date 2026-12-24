#!/usr/bin/env node
/**
 * Zero-dependency converter for ESP32-C3 / nRF52840 UART diagnostic logs -> BlurBubble Field-Test CSV.
 * Matches the exact CSV schema consumed by src/lib/fieldTestAnalyzer.ts.
 *
 * Usage:
 *   node scripts/serial_to_field_test_csv.mjs --in bench_capture.log --out blurbubble-field-tests.csv \
 *     --device esp32_c3 --receiver "Pixel 8 / Chrome" --env outdoor_street --distance 3
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const CSV_HEADER = [
  'id',
  'recordedAt',
  'broadcasterDevice',
  'receiverDevice',
  'environment',
  'distanceMeters',
  'rssiDbm',
  'detectionRatePercent',
  'falsePositivePercent',
  'blurLatencyMs',
  'batteryPercent',
  'crcVerified',
  'notes',
];

const VALID_DEVICES = new Set(['esp32_c3', 'nrf52840', 'ios_phone', 'android_phone', 'browser_channel']);
const VALID_ENVS = new Set(['outdoor_street', 'indoor_venue', 'lab_bench']);

export function computeCrc16Modbus(bytes) {
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x0001) !== 0) {
        crc = (crc >> 1) ^ 0xa001;
      } else {
        crc = crc >> 1;
      }
    }
  }
  return crc & 0xffff;
}

export function verifyCompact12bHexFrame(hexInput) {
  const cleaned = String(hexInput ?? '')
    .replace(/0x/gi, '')
    .replace(/[^0-9a-fA-F]/g, '');
  if (cleaned.length !== 24) {
    return { valid: false, reason: `expected 24 hex chars (12B), got ${cleaned.length}` };
  }
  const bytes = new Uint8Array(12);
  for (let i = 0; i < 12; i++) {
    bytes[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  const versionValid = bytes[0] === 0x01;
  const embeddedCrc = bytes[10] | (bytes[11] << 8);
  const expectedCrc = computeCrc16Modbus(bytes.slice(0, 10));
  const crcValid = embeddedCrc === expectedCrc;
  const flags = bytes[1];
  const opcode = (flags >> 2) & 0x07;
  return {
    valid: versionValid && crcValid,
    crcValid,
    versionValid,
    opcode,
    emergencyOverride: (flags & 0x01) !== 0,
    childProtectionTag: (flags & 0x02) !== 0,
    crcHex: `0x${embeddedCrc.toString(16).padStart(4, '0').toUpperCase()}`,
  };
}

function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

function extractNumberTag(line, key) {
  const re = new RegExp(`\\b${key}\\s*[:=]\\s*(-?\\d+(?:\\.\\d+)?)`, 'i');
  const match = line.match(re);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) ? num : null;
}

function extractNoteTag(line) {
  const quoted = line.match(/\bNOTE\s*[:=]\s*"([^"]{1,180})"/i);
  if (quoted) return quoted[1].trim();
  const plain = line.match(/\bNOTE\s*[:=]\s*([^|;,]{1,120})/i);
  return plain ? plain[1].trim() : '';
}

export function parseSerialLogLines(rawText, defaults = {}) {
  const broadcasterDevice = VALID_DEVICES.has(defaults.device) ? defaults.device : 'esp32_c3';
  const receiverDevice = String(defaults.receiver || 'ESP32 Serial Capture').trim().slice(0, 80);
  const environment = VALID_ENVS.has(defaults.env) ? defaults.env : 'outdoor_street';
  const defaultDistance = Number.isFinite(Number(defaults.distance)) ? Number(defaults.distance) : 3;
  const defaultRssi = Number.isFinite(Number(defaults.rssi)) ? Number(defaults.rssi) : -62;
  const defaultLatency = Number.isFinite(Number(defaults.latency)) ? Number(defaults.latency) : 0;

  const lines = String(rawText ?? '').split(/\r?\n/);
  const rows = [];
  let seq = 0;

  for (const line of lines) {
    const hexMatch = line.match(/BB_TX_HEX\s*=\s*([0-9a-fA-F:\s-]{23,60})/i);
    if (!hexMatch) continue;

    seq += 1;
    const verification = verifyCompact12bHexFrame(hexMatch[1]);
    const rssiDbm = Math.round(extractNumberTag(line, 'RSSI') ?? defaultRssi);
    const distanceMeters = Number((extractNumberTag(line, 'DIST(?:ANCE)?') ?? defaultDistance).toFixed(1));
    const blurLatencyMs = Number((extractNumberTag(line, 'LATENCY') ?? defaultLatency).toFixed(1));
    const batteryVal = extractNumberTag(line, 'BAT(?:TERY)?');
    const batteryPercent = batteryVal === null ? '' : Math.round(Math.max(0, Math.min(100, batteryVal)));
    const inlineNote = extractNoteTag(line);
    const crcNote = verification.valid
      ? `CRC ${verification.crcHex} OK (op 0x0${verification.opcode})`
      : `CRC/ver check failed (${verification.reason || verification.crcHex || 'invalid'})`;

    rows.push({
      id: `ser-${Date.now().toString(36)}-${seq}`,
      recordedAt: new Date().toISOString(),
      broadcasterDevice,
      receiverDevice,
      environment,
      distanceMeters,
      rssiDbm,
      detectionRatePercent: verification.valid ? 100 : 0,
      falsePositivePercent: 0,
      blurLatencyMs,
      batteryPercent,
      crcVerified: verification.valid,
      notes: inlineNote ? `${inlineNote} · ${crcNote}` : crcNote,
    });
  }

  return rows;
}

export function formatFieldTestCsv(rows) {
  const lines = [CSV_HEADER.join(',')];
  for (const row of rows) {
    lines.push(CSV_HEADER.map((col) => escapeCsvCell(row[col])).join(','));
  }
  return lines.join('\n');
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const value = argv[i + 1];
    if (value && !value.startsWith('--')) {
      args[key] = value;
      i += 1;
    } else {
      args[key] = true;
    }
  }
  return args;
}

function runCli() {
  const args = parseCliArgs(process.argv.slice(2));
  if (!args.in || typeof args.in !== 'string') {
    console.error(
      'Usage: node scripts/serial_to_field_test_csv.mjs --in <capture.log> [--out <output.csv>] [--device esp32_c3] [--receiver "Phone"] [--env outdoor_street] [--distance 3] [--rssi -62]'
    );
    process.exit(1);
  }

  const inputPath = path.resolve(args.in);
  const raw = fs.readFileSync(inputPath, 'utf8');
  const rows = parseSerialLogLines(raw, {
    device: args.device,
    receiver: args.receiver,
    env: args.env,
    distance: args.distance,
    rssi: args.rssi,
    latency: args.latency,
  });

  if (rows.length === 0) {
    console.error(`No BB_TX_HEX=... lines found in ${inputPath}.`);
    process.exit(2);
  }

  const csv = formatFieldTestCsv(rows);
  if (args.out && typeof args.out === 'string') {
    const outPath = path.resolve(args.out);
    fs.writeFileSync(outPath, `${csv}\n`, 'utf8');
    const verifiedCount = rows.filter((r) => r.crcVerified).length;
    console.log(`Converted ${rows.length} frame(s) (${verifiedCount} CRC-verified) -> ${outPath}`);
  } else {
    process.stdout.write(`${csv}\n`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runCli();
}
