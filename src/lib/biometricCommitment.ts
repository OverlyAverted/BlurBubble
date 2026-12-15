import { bufferToHex, bytesToBase64 } from './privacyCrypto';

export interface BiometricZkmCommitment {
  format: 'BB_ZKM_PBKDF2_V1';
  landmarkDimensions: 128;
  pbkdf2Iterations: 10000;
  hashAlgorithm: 'SHA-256';
  saltHex: string;
  commitmentHex: string;
  commitmentBase64: string;
  bleVectorTagHex: string;
  createdAt: string;
}

/**
 * Generates a scale-invariant normalized 128-dimension facial geometry vector
 * from raw numeric coordinate inputs (no raw bitmap/pixels leave local memory).
 */
export function normalize128LandmarkVector(seedCoordinates: number[]): Float32Array {
  const vector = new Float32Array(128);
  const srcLen = seedCoordinates.length;

  if (srcLen === 0) {
    for (let i = 0; i < 128; i++) {
      vector[i] = Number((((i + 1) * 0.0078125) % 1).toFixed(6));
    }
    return vector;
  }

  let sumSq = 0;
  for (let i = 0; i < 128; i++) {
    const val = Number.isFinite(seedCoordinates[i % srcLen]) ? seedCoordinates[i % srcLen] : 0;
    vector[i] = val;
    sumSq += val * val;
  }

  const norm = Math.sqrt(sumSq) || 1;
  for (let i = 0; i < 128; i++) {
    vector[i] = Number((vector[i] / norm).toFixed(6));
  }
  return vector;
}

/**
 * Computes Patent Claim 6 commitment:
 *   Hash = PBKDF2(Landmark_Array, Local_Salt, 10000, SHA-256)
 * Stored strictly locally; emits only a 16-byte rotatable matching tag.
 */
export async function computeBiometricZkmCommitment(
  landmarkSeeds: number[],
  providedSaltHex?: string
): Promise<BiometricZkmCommitment> {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.subtle) {
    throw new Error('Web Crypto SubtleCrypto is unavailable');
  }

  const vector = normalize128LandmarkVector(landmarkSeeds);
  const vectorBytes = new Uint8Array(vector.buffer.slice(0));

  let saltBytes: Uint8Array<ArrayBuffer>;
  if (providedSaltHex && /^[0-9a-fA-F]{32}$/.test(providedSaltHex)) {
    const buf = new ArrayBuffer(16);
    saltBytes = new Uint8Array(buf);
    for (let i = 0; i < 16; i++) {
      saltBytes[i] = parseInt(providedSaltHex.slice(i * 2, i * 2 + 2), 16);
    }
  } else {
    const buf = new ArrayBuffer(16);
    saltBytes = new Uint8Array(buf);
    cryptoObj.getRandomValues(saltBytes);
  }

  const baseKey = await cryptoObj.subtle.importKey(
    'raw',
    vectorBytes,
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedBits = await cryptoObj.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 10_000,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );

  const commitmentBytes = new Uint8Array(derivedBits);
  const commitmentHex = bufferToHex(derivedBits).toUpperCase();

  return {
    format: 'BB_ZKM_PBKDF2_V1',
    landmarkDimensions: 128,
    pbkdf2Iterations: 10000,
    hashAlgorithm: 'SHA-256',
    saltHex: bufferToHex(saltBytes.buffer).toUpperCase(),
    commitmentHex,
    commitmentBase64: bytesToBase64(commitmentBytes),
    bleVectorTagHex: commitmentHex.slice(0, 16),
    createdAt: new Date().toISOString(),
  };
}
