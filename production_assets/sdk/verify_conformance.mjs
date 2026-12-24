#!/usr/bin/env node
/**
 * verify_conformance.mjs — Zero-dependency CI verifier for BB-BLE-v1 conformance-vectors.json.
 * Usage: node production_assets/sdk/verify_conformance.mjs
 * License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const vectorsPath = path.join(__dirname, 'conformance-vectors.json');
const doc = JSON.parse(fs.readFileSync(vectorsPath, 'utf8'));

const OPCODE_TO_PRIVACY = {
  0x00: 'none',
  0x01: 'strict_blur',
  0x02: 'pixelate',
  0x03: 'emoji',
  0x04: 'black_bar',
  0x05: 'magic_removal',
};

function crc16Modbus(bytes) {
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x0001) !== 0 ? (crc >> 1) ^ 0xa001 : crc >> 1;
    }
  }
  return crc & 0xffff;
}

function parseHex(str) {
  const clean = str.replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
  if (!clean || clean.length % 2 !== 0) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function decodeFrame(hex) {
  const bytes = parseHex(hex);
  if (!bytes) return { valid: false };
  if (bytes.length === 12) {
    const version = bytes[0];
    const flags = bytes[1];
    const rxCrc = bytes[10] | (bytes[11] << 8);
    const expectedCrc = crc16Modbus(bytes.slice(0, 10));
    const crcValid = rxCrc === expectedCrc;
    const opcode = (flags >> 2) & 0x07;
    return {
      valid: version === 0x01 && crcValid,
      privacyOpcode: opcode,
      privacyLevel: OPCODE_TO_PRIVACY[opcode] ?? 'strict_blur',
      emergencyOverride: (flags & 0x01) !== 0,
      childProtectionTag: (flags & 0x02) !== 0,
      expectedChecksumHex: `0x${expectedCrc.toString(16).padStart(4, '0').toUpperCase()}`,
      checksumValid: crcValid,
    };
  }
  if (
    bytes.length === 28 &&
    bytes[5] === 0x70 &&
    bytes[6] === 0xfd &&
    bytes[9] === 0xbb &&
    bytes[10] === 0x04
  ) {
    return { valid: true };
  }
  return { valid: false };
}

let passed = 0;
let failed = 0;

for (const v of doc.vectors) {
  const actual = decodeFrame(v.hex);
  const errs = [];
  if (actual.valid !== v.expectValid) errs.push(`valid=${actual.valid}`);
  if (v.expectedPrivacyOpcode !== undefined && actual.privacyOpcode !== v.expectedPrivacyOpcode) errs.push(`opcode=${actual.privacyOpcode}`);
  if (v.expectedPrivacyLevel !== undefined && actual.privacyLevel !== v.expectedPrivacyLevel) errs.push(`level=${actual.privacyLevel}`);
  if (v.expectedEmergencyOverride !== undefined && actual.emergencyOverride !== v.expectedEmergencyOverride) errs.push(`emergency=${actual.emergencyOverride}`);
  if (v.expectedChildProtectionTag !== undefined && actual.childProtectionTag !== v.expectedChildProtectionTag) errs.push(`child=${actual.childProtectionTag}`);
  if (v.expectedChecksumValid !== undefined && actual.checksumValid !== v.expectedChecksumValid) errs.push(`crcValid=${actual.checksumValid}`);
  if (v.expectedChecksumHex !== undefined && actual.expectedChecksumHex !== v.expectedChecksumHex) errs.push(`crc=${actual.expectedChecksumHex}`);

  if (errs.length === 0) {
    passed++;
    console.log(`PASS  ${v.id}`);
  } else {
    failed++;
    console.error(`FAIL  ${v.id}: ${errs.join(', ')}`);
  }
}

console.log(`\nBB-BLE-v1 conformance: ${passed}/${doc.vectors.length} passed`);
process.exit(failed === 0 ? 0 : 1);
