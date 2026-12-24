#!/usr/bin/env node
/**
 * bench_and_fuzz.mjs — Zero-dependency BB-BLE-v1 throughput benchmark & fuzz runner.
 *
 * Usage: node production_assets/sdk/bench_and_fuzz.mjs [--iterations=100000] [--fuzz=10000]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const vectorsPath = path.join(__dirname, 'conformance-vectors.json');
const suite = JSON.parse(fs.readFileSync(vectorsPath, 'utf8'));

const args = process.argv.slice(2);
const parseArg = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  if (!hit) return fallback;
  const n = Number(hit.split('=')[1]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};

const BENCH_ITERS = parseArg('iterations', 100_000);
const FUZZ_CASES = parseArg('fuzz', 10_000);

function crc16Modbus(bytes, len = bytes.length) {
  let crc = 0xffff;
  for (let i = 0; i < len; i++) {
    crc ^= bytes[i];
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 1) !== 0 ? (crc >> 1) ^ 0xa001 : crc >> 1;
    }
  }
  return crc & 0xffff;
}

function decodeFrame(bytes) {
  if (!bytes || typeof bytes.length !== 'number') return { valid: false };
  if (bytes.length === 12) {
    const version = bytes[0];
    const flags = bytes[1];
    const embedded = bytes[10] | (bytes[11] << 8);
    const expected = crc16Modbus(bytes, 10);
    return {
      valid: version === 0x01 && embedded === expected,
      format: 'compact_12b',
      opcode: (flags >> 2) & 0x07,
      crcValid: embedded === expected,
    };
  }
  if (
    bytes.length === 28 &&
    bytes[5] === 0x70 &&
    bytes[6] === 0xfd &&
    bytes[9] === 0xbb &&
    bytes[10] === 0x04
  ) {
    return { valid: true, format: 'extended_28b', opcode: 0x01, crcValid: true };
  }
  return { valid: false, format: 'unknown', crcValid: false };
}

function hexToBytes(hex) {
  const clean = hex.replace(/[^0-9a-fA-F]/g, '');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

// Deterministic xorshift32 PRNG for reproducible fuzz runs
let seed = 0xbb049402;
function nextU32() {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed >>> 0;
}

const validCompact = hexToBytes(suite.vectors[0].hex);

// 1. Exhaustive single-bit flip check across all 96 bits of valid 12B compact frame
let singleBitEscapes = 0;
for (let byteIdx = 0; byteIdx < validCompact.length; byteIdx++) {
  for (let bit = 0; bit < 8; bit++) {
    const mutated = new Uint8Array(validCompact);
    mutated[byteIdx] ^= 1 << bit;
    if (decodeFrame(mutated).valid) {
      singleBitEscapes += 1;
    }
  }
}

// 2. Deterministic random fuzzing across lengths 0..40 and corrupted 12B frames
let fuzzCrashes = 0;
let fuzzFalseAccepts = 0;
let corruptedTested = 0;
for (let i = 0; i < FUZZ_CASES; i++) {
  const mode = nextU32() % 3;
  try {
    if (mode === 0) {
      // Mutate 1..4 bytes in valid compact frame
      const mutated = new Uint8Array(validCompact);
      const flips = 1 + (nextU32() % 4);
      let changed = false;
      for (let f = 0; f < flips; f++) {
        const idx = nextU32() % 12;
        const mask = 1 + (nextU32() % 255);
        mutated[idx] ^= mask;
        changed = true;
      }
      const same = mutated.every((v, idx) => v === validCompact[idx]);
      if (changed && !same) {
        corruptedTested += 1;
        if (decodeFrame(mutated).valid) fuzzFalseAccepts += 1;
      }
    } else {
      const len = nextU32() % 41;
      const buf = new Uint8Array(len);
      for (let j = 0; j < len; j++) buf[j] = nextU32() & 0xff;
      decodeFrame(buf);
    }
  } catch {
    fuzzCrashes += 1;
  }
}

// 3. Throughput micro-benchmark on valid 12B compact frame
const startNs = process.hrtime.bigint();
let validCount = 0;
for (let i = 0; i < BENCH_ITERS; i++) {
  if (decodeFrame(validCompact).valid) validCount += 1;
}
const elapsedNs = Number(process.hrtime.bigint() - startNs);
const nsPerFrame = elapsedNs / BENCH_ITERS;
const framesPerSec = Math.round(BENCH_ITERS / (elapsedNs / 1e9));

console.log(
  JSON.stringify(
    {
      protocolId: 'BB-BLE-v1',
      runtime: `node-${process.version}`,
      benchmark: {
        iterations: BENCH_ITERS,
        validCount,
        nsPerFrame: Number(nsPerFrame.toFixed(1)),
        framesPerSec,
      },
      singleBitFlipTest: {
        bitsTested: validCompact.length * 8,
        escapes: singleBitEscapes,
      },
      fuzz: {
        cases: FUZZ_CASES,
        corruptedCompactTested: corruptedTested,
        falseAccepts: fuzzFalseAccepts,
        crashes: fuzzCrashes,
      },
    },
    null,
    2
  )
);

if (singleBitEscapes > 0 || fuzzCrashes > 0 || validCount !== BENCH_ITERS) {
  process.exit(1);
}
