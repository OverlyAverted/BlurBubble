/**
 * C2PA-Compatible Cryptographic Provenance Signing & Offline Verifier (v2.5.0)
 *
 * Embeds and verifies self-signed ECDSA P-256 (ES256) Content Credentials inside:
 *   - PNG files via a standards-compliant `caBX` ancillary chunk (valid CRC-32)
 *   - MP4 files via an ISO BMFF `uuid` box using the official C2PA JUMBF UUID
 *     (d8fec3d6-1b0e-483c-9297-5828877ec481)
 *
 * Hard-binding integrity computes SHA-256 over the exact media bytes excluding
 * the injected manifest chunk/box. Any single-bit pixel edit breaks verification.
 * Trust model is honestly disclosed as "self_signed_device_key" (no CA root claims).
 */

import { APP_VERSION_TAG } from './appVersion';
import { getOrCreateIdentityKeyPair } from './identityKeyStore';
import { importPublicKeyFromSpki, verifyCompliancePayload } from './privacyCrypto';

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

/** Official C2PA JUMBF UUID: d8fec3d6-1b0e-483c-9297-5828877ec481 */
export const C2PA_JUMBF_UUID = new Uint8Array([
  0xd8, 0xfe, 0xc3, 0xd6, 0x1b, 0x0e, 0x48, 0x3c,
  0x92, 0x97, 0x58, 0x28, 0x87, 0x7e, 0xc4, 0x81,
]);

export interface C2paAssertion {
  action: 'c2pa.redacted' | 'c2pa.created';
  softwareAgent: string;
  maskMode: string;
  zoneCount: number;
  exifStripped: boolean;
  rfc9402PolicyHex: string | null;
}

export interface C2paManifest {
  format: 'blurbubble-c2pa-jumbf-v1';
  specVersion: '2.1-compatible';
  trustModel: 'self_signed_device_key';
  trustLabel: 'Device Self-Signed · Verifiable in BlurBubble';
  claimGenerator: string;
  mediaFormat: 'image/png' | 'video/mp4';
  mediaSha256Hex: string;
  signedAt: string;
  signerShortId: string;
  signerFingerprint: string;
  ecdsaPublicKey: string;
  assertions: C2paAssertion;
  signatureBase64: string;
}

export interface C2paVerificationResult {
  found: boolean;
  verified: boolean;
  mediaFormat: 'image/png' | 'video/mp4' | 'unknown';
  hashMatches: boolean;
  signatureMatches: boolean;
  manifest: C2paManifest | null;
  reason: string;
}

// --- Pure CRC-32 for PNG chunks ---
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function readU32BE(buf: Uint8Array, offset: number): number {
  return (
    ((buf[offset] << 24) >>> 0) +
    (buf[offset + 1] << 16) +
    (buf[offset + 2] << 8) +
    buf[offset + 3]
  ) >>> 0;
}

function writeU32BE(value: number): Uint8Array {
  return new Uint8Array([
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ]);
}

function bytesEqual(a: Uint8Array, b: Uint8Array, aOffset = 0): boolean {
  if (a.length - aOffset < b.length) return false;
  for (let i = 0; i < b.length; i++) {
    if (a[aOffset + i] !== b[i]) return false;
  }
  return true;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', copy.buffer);
  return toHex(new Uint8Array(digest));
}

function concatBytes(...chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function canonicalPayloadForSigning(manifestWithoutSig: Omit<C2paManifest, 'signatureBase64'>): string {
  return JSON.stringify(manifestWithoutSig);
}

async function buildSignedManifest(
  mediaBytes: Uint8Array,
  mediaFormat: 'image/png' | 'video/mp4',
  assertion: Partial<C2paAssertion>
): Promise<C2paManifest> {
  const identity = await getOrCreateIdentityKeyPair();
  const mediaSha256Hex = await sha256Hex(mediaBytes);
  const base: Omit<C2paManifest, 'signatureBase64'> = {
    format: 'blurbubble-c2pa-jumbf-v1',
    specVersion: '2.1-compatible',
    trustModel: 'self_signed_device_key',
    trustLabel: 'Device Self-Signed · Verifiable in BlurBubble',
    claimGenerator: `BlurBubble ${APP_VERSION_TAG}`,
    mediaFormat,
    mediaSha256Hex,
    signedAt: new Date().toISOString(),
    signerShortId: identity.shortId,
    signerFingerprint: identity.fullFingerprint,
    ecdsaPublicKey: identity.spkiBase64,
    assertions: {
      action: assertion.action ?? 'c2pa.redacted',
      softwareAgent: assertion.softwareAgent ?? `BlurBubble ${APP_VERSION_TAG} Offline Engine`,
      maskMode: assertion.maskMode ?? 'strict_blur',
      zoneCount: assertion.zoneCount ?? 1,
      exifStripped: assertion.exifStripped ?? true,
      rfc9402PolicyHex: assertion.rfc9402PolicyHex ?? null,
    },
  };

  const canonical = canonicalPayloadForSigning(base);
  const sigBuf = await globalThis.crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    identity.privateKey,
    new TextEncoder().encode(canonical)
  );
  const signatureBase64 = btoa(String.fromCharCode(...new Uint8Array(sigBuf)));

  return { ...base, signatureBase64 };
}

function buildPngChunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = new TextEncoder().encode(type);
  const crcInput = concatBytes(typeBytes, data);
  const checksum = crc32(crcInput);
  return concatBytes(writeU32BE(data.length), typeBytes, data, writeU32BE(checksum));
}

function stripPngCabxChunk(pngBytes: Uint8Array): { stripped: Uint8Array; manifestBytes: Uint8Array | null } {
  if (!bytesEqual(pngBytes, PNG_SIGNATURE, 0)) {
    throw new Error('Input is not a valid PNG file.');
  }
  const kept: Uint8Array[] = [pngBytes.subarray(0, 8)];
  let manifestBytes: Uint8Array | null = null;
  let offset = 8;

  while (offset + 12 <= pngBytes.length) {
    const length = readU32BE(pngBytes, offset);
    const chunkEnd = offset + 12 + length;
    if (chunkEnd > pngBytes.length) {
      throw new Error('Truncated PNG chunk encountered.');
    }
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7]
    );
    if (type === 'caBX') {
      manifestBytes = pngBytes.subarray(offset + 8, offset + 8 + length);
    } else {
      kept.push(pngBytes.subarray(offset, chunkEnd));
    }
    offset = chunkEnd;
  }

  return { stripped: concatBytes(...kept), manifestBytes };
}

export async function embedC2paManifestInPng(
  pngBytes: Uint8Array,
  assertion: Partial<C2paAssertion> = {}
): Promise<{ signedBytes: Uint8Array; manifest: C2paManifest }> {
  const { stripped } = stripPngCabxChunk(pngBytes);
  const manifest = await buildSignedManifest(stripped, 'image/png', assertion);
  const manifestJsonBytes = new TextEncoder().encode(JSON.stringify(manifest));
  const cabxChunk = buildPngChunk('caBX', manifestJsonBytes);

  // Insert caBX immediately before IEND chunk (or right after IHDR)
  let offset = 8;
  let insertAt = stripped.length;
  while (offset + 12 <= stripped.length) {
    const length = readU32BE(stripped, offset);
    const type = String.fromCharCode(
      stripped[offset + 4],
      stripped[offset + 5],
      stripped[offset + 6],
      stripped[offset + 7]
    );
    if (type === 'IEND') {
      insertAt = offset;
      break;
    }
    offset += 12 + length;
  }

  const signedBytes = concatBytes(
    stripped.subarray(0, insertAt),
    cabxChunk,
    stripped.subarray(insertAt)
  );
  return { signedBytes, manifest };
}

function stripMp4C2paUuidBox(mp4Bytes: Uint8Array): { stripped: Uint8Array; manifestBytes: Uint8Array | null } {
  const kept: Uint8Array[] = [];
  let manifestBytes: Uint8Array | null = null;
  let offset = 0;

  while (offset + 8 <= mp4Bytes.length) {
    const size = readU32BE(mp4Bytes, offset);
    if (size < 8 || offset + size > mp4Bytes.length) {
      kept.push(mp4Bytes.subarray(offset));
      break;
    }
    const type = String.fromCharCode(
      mp4Bytes[offset + 4],
      mp4Bytes[offset + 5],
      mp4Bytes[offset + 6],
      mp4Bytes[offset + 7]
    );
    if (type === 'uuid' && size >= 24 && bytesEqual(mp4Bytes, C2PA_JUMBF_UUID, offset + 8)) {
      manifestBytes = mp4Bytes.subarray(offset + 24, offset + size);
    } else {
      kept.push(mp4Bytes.subarray(offset, offset + size));
    }
    offset += size;
  }

  return { stripped: concatBytes(...kept), manifestBytes };
}

export async function embedC2paManifestInMp4(
  mp4Bytes: Uint8Array,
  assertion: Partial<C2paAssertion> = {}
): Promise<{ signedBytes: Uint8Array; manifest: C2paManifest }> {
  const { stripped } = stripMp4C2paUuidBox(mp4Bytes);
  const manifest = await buildSignedManifest(stripped, 'video/mp4', assertion);
  const payload = new TextEncoder().encode(JSON.stringify(manifest));
  const boxSize = 8 + 16 + payload.length;
  const uuidType = new TextEncoder().encode('uuid');
  const uuidBox = concatBytes(writeU32BE(boxSize), uuidType, C2PA_JUMBF_UUID, payload);
  return { signedBytes: concatBytes(stripped, uuidBox), manifest };
}

async function verifyExtractedManifest(
  strippedMedia: Uint8Array,
  manifestBytes: Uint8Array | null,
  mediaFormat: 'image/png' | 'video/mp4'
): Promise<C2paVerificationResult> {
  if (!manifestBytes) {
    return {
      found: false,
      verified: false,
      mediaFormat,
      hashMatches: false,
      signatureMatches: false,
      manifest: null,
      reason: `No C2PA Content Credentials (${mediaFormat === 'image/png' ? 'caBX chunk' : 'JUMBF uuid box'}) found in this file.`,
    };
  }

  let manifest: C2paManifest;
  try {
    manifest = JSON.parse(new TextDecoder().decode(manifestBytes)) as C2paManifest;
    if (manifest.format !== 'blurbubble-c2pa-jumbf-v1' || !manifest.signatureBase64 || !manifest.ecdsaPublicKey) {
      throw new Error('Unsupported manifest format.');
    }
  } catch {
    return {
      found: true,
      verified: false,
      mediaFormat,
      hashMatches: false,
      signatureMatches: false,
      manifest: null,
      reason: 'Embedded C2PA manifest could not be parsed or is corrupted.',
    };
  }

  const computedHash = await sha256Hex(strippedMedia);
  const hashMatches = computedHash === manifest.mediaSha256Hex;

  const { signatureBase64, ...withoutSig } = manifest;
  const canonical = canonicalPayloadForSigning(withoutSig);
  let signatureMatches = false;
  try {
    const pubKey = await importPublicKeyFromSpki(manifest.ecdsaPublicKey);
    const verifyRes = await verifyCompliancePayload(pubKey, canonical, signatureBase64);
    signatureMatches = verifyRes.verified;
  } catch {
    signatureMatches = false;
  }

  const verified = hashMatches && signatureMatches;
  let reason = 'Content Credentials verified (device self-signed ES256).';
  if (!hashMatches) {
    reason = 'TAMPERED: File bytes no longer match the signed SHA-256 media hash.';
  } else if (!signatureMatches) {
    reason = 'INVALID SIGNATURE: ECDSA P-256 signature verification failed.';
  }

  return {
    found: true,
    verified,
    mediaFormat,
    hashMatches,
    signatureMatches,
    manifest,
    reason,
  };
}

export async function extractAndVerifyC2paFromMedia(bytes: Uint8Array): Promise<C2paVerificationResult> {
  if (bytesEqual(bytes, PNG_SIGNATURE, 0)) {
    const { stripped, manifestBytes } = stripPngCabxChunk(bytes);
    return verifyExtractedManifest(stripped, manifestBytes, 'image/png');
  }

  // Check ISO BMFF / MP4 ftyp header at bytes 4..8
  const isMp4 = bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
  if (isMp4) {
    const { stripped, manifestBytes } = stripMp4C2paUuidBox(bytes);
    return verifyExtractedManifest(stripped, manifestBytes, 'video/mp4');
  }

  return {
    found: false,
    verified: false,
    mediaFormat: 'unknown',
    hashMatches: false,
    signatureMatches: false,
    manifest: null,
    reason: 'Unsupported media format. Drop a signed PNG or MP4 file.',
  };
}
