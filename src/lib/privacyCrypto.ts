/**
 * BlurBubble Web Crypto Core
 * Implements real Web Crypto API operations across browser and Node >= 22.
 * Supports ECDSA P-256 signing/verification, SPKI public-key import,
 * signed Passport envelope verification, and PBKDF2 + AES-256-GCM backups.
 */

export interface CryptoShieldState {
  publicKeyBase64: string;
  privateKeyRaw: CryptoKey | null;
  publicKeyRaw: CryptoKey | null;
  signatureBase64: string;
  fingerprint: string;
  signDurationMs: number;
  verifyDurationMs: number;
  verificationSuccess: boolean;
  lastRotated: number;
}

export interface SignedPassportVerificationResult {
  verified: boolean;
  durationMs: number;
  parsedPayload: Record<string, unknown> | null;
  derivedFingerprint?: string;
  derivedShortId?: string;
  reason?: string;
}

export interface EncryptedBackupEnvelope {
  format: 'BB_ENCRYPTED_BACKUP_V1';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  cipher: 'AES-256-GCM';
  saltBase64: string;
  ivBase64: string;
  ciphertextBase64: string;
  createdAt: string;
}

const BACKUP_FORMAT = 'BB_ENCRYPTED_BACKUP_V1';
const PBKDF2_ITERATIONS = 100_000;

function getSubtleCrypto(): SubtleCrypto {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || !cryptoObj.subtle) {
    throw new Error('Web Crypto SubtleCrypto is unavailable in this environment');
  }
  return cryptoObj.subtle;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return globalThis.btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binaryString = globalThis.atob(base64.trim());
  const len = binaryString.length;
  const buffer = new ArrayBuffer(len);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Generates a standard ECDSA P-256 key pair for physical broadcast protection
 */
export async function generateECDSAKeyPair(): Promise<{ privateKey: CryptoKey; publicKey: CryptoKey }> {
  const subtle = getSubtleCrypto();
  const keyPair = await subtle.generateKey(
    {
      name: 'ECDSA',
      namedCurve: 'P-256',
    },
    true, // Extractable
    ['sign', 'verify']
  );
  return keyPair;
}

/**
 * Imports a Base64-encoded SPKI ECDSA P-256 public key for third-party verification
 */
export async function importPublicKeyFromSpki(spkiBase64: string): Promise<CryptoKey> {
  const subtle = getSubtleCrypto();
  const keyBytes = base64ToBytes(spkiBase64);
  return subtle.importKey(
    'spki',
    keyBytes.buffer,
    {
      name: 'ECDSA',
      namedCurve: 'P-256',
    },
    true,
    ['verify']
  );
}

/**
 * Helper to convert an ArrayBuffer to a Hexadecimal string
 */
export function bufferToHex(buffer: ArrayBuffer): string {
  return Array.prototype.map
    .call(new Uint8Array(buffer), (x: number) => ('00' + x.toString(16)).slice(-2))
    .join('');
}

/**
 * Helper to convert a Hexadecimal string to an ArrayBuffer
 */
export function hexToBuffer(hexString: string): ArrayBuffer {
  const bytes = new Uint8Array(hexString.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hexString.substr(i * 2, 2), 16);
  }
  return bytes.buffer;
}

/**
 * Exports a public key to SPKI format, hashes it with SHA-256, and returns a 16-character tracking id
 */
export async function deriveKeyFingerprint(
  publicKey: CryptoKey
): Promise<{ fullFingerprint: string; shortId: string; spkiBase64: string }> {
  const subtle = getSubtleCrypto();
  const spki = await subtle.exportKey('spki', publicKey);
  const hashBuffer = await subtle.digest('SHA-256', spki);

  const fullFingerprint = bufferToHex(hashBuffer).toUpperCase();
  // Standard BlurBubble ID format is 16 characters (e.g. A8F90C12E345D8B6)
  const shortId = fullFingerprint.slice(0, 16);
  const spkiBase64 = bytesToBase64(new Uint8Array(spki));

  return {
    fullFingerprint,
    shortId,
    spkiBase64,
  };
}

/**
 * Signs a compliance opt-out payload with the private key and measures performance
 */
export async function signCompliancePayload(
  privateKey: CryptoKey,
  payloadText: string
): Promise<{ signatureBase64: string; durationMs: number }> {
  const subtle = getSubtleCrypto();
  const t0 = performance.now();
  const data = new TextEncoder().encode(payloadText);

  const signatureBuffer = await subtle.sign(
    {
      name: 'ECDSA',
      hash: { name: 'SHA-256' },
    },
    privateKey,
    data
  );

  const signatureBase64 = bytesToBase64(new Uint8Array(signatureBuffer));
  const durationMs = performance.now() - t0;

  return {
    signatureBase64,
    durationMs,
  };
}

/**
 * Verifies a compliance opt-out signature with the public key and measures performance
 */
export async function verifyCompliancePayload(
  publicKey: CryptoKey,
  payloadText: string,
  signatureBase64: string
): Promise<{ verified: boolean; durationMs: number }> {
  const t0 = performance.now();
  try {
    const subtle = getSubtleCrypto();
    const data = new TextEncoder().encode(payloadText);
    const bytes = base64ToBytes(signatureBase64);

    const verified = await subtle.verify(
      {
        name: 'ECDSA',
        hash: { name: 'SHA-256' },
      },
      publicKey,
      bytes.buffer,
      data
    );

    const durationMs = performance.now() - t0;
    return {
      verified,
      durationMs,
    };
  } catch (err) {
    console.error('SubtleCrypto verification error:', err);
    return {
      verified: false,
      durationMs: performance.now() - t0,
    };
  }
}

/**
 * Verifies a portable Passport JSON or QR envelope without needing the original in-memory CryptoKey.
 */
export async function verifySignedPassportEnvelope(envelope: {
  signedPayload?: unknown;
  ecdsaPublicKey?: unknown;
  ecdsaSignature?: unknown;
}): Promise<SignedPassportVerificationResult> {
  const t0 = performance.now();
  try {
    if (
      typeof envelope.signedPayload !== 'string' ||
      !envelope.signedPayload.trim() ||
      typeof envelope.ecdsaPublicKey !== 'string' ||
      !envelope.ecdsaPublicKey.trim() ||
      typeof envelope.ecdsaSignature !== 'string' ||
      !envelope.ecdsaSignature.trim()
    ) {
      return {
        verified: false,
        durationMs: performance.now() - t0,
        parsedPayload: null,
        reason: 'Missing signedPayload, ecdsaPublicKey, or ecdsaSignature field.',
      };
    }

    const importedKey = await importPublicKeyFromSpki(envelope.ecdsaPublicKey);
    const fingerprintData = await deriveKeyFingerprint(importedKey);
    const verifyRes = await verifyCompliancePayload(
      importedKey,
      envelope.signedPayload,
      envelope.ecdsaSignature
    );

    let parsedPayload: Record<string, unknown> | null = null;
    try {
      const candidate = JSON.parse(envelope.signedPayload);
      if (candidate && typeof candidate === 'object') {
        parsedPayload = candidate as Record<string, unknown>;
      }
    } catch {
      parsedPayload = null;
    }

    return {
      verified: verifyRes.verified,
      durationMs: Math.round((performance.now() - t0) * 100) / 100,
      parsedPayload,
      derivedFingerprint: fingerprintData.fullFingerprint,
      derivedShortId: fingerprintData.shortId,
      reason: verifyRes.verified
        ? undefined
        : 'Cryptographic signature does not match the signed payload or public key.',
    };
  } catch (err) {
    return {
      verified: false,
      durationMs: Math.round((performance.now() - t0) * 100) / 100,
      parsedPayload: null,
      reason: err instanceof Error ? err.message : 'Invalid key or malformed signature data.',
    };
  }
}

async function deriveAesKeyFromPassphrase(
  passphrase: string,
  saltBytes: Uint8Array<ArrayBuffer>,
  iterations: number,
  usage: KeyUsage[]
): Promise<CryptoKey> {
  const subtle = getSubtleCrypto();
  const baseKey = await subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    usage
  );
}

/**
 * Encrypts a serialized Citizen profile JSON string using PBKDF2-SHA256 + AES-256-GCM.
 */
export async function encryptProfileBackup(plaintextJson: string, passphrase: string): Promise<string> {
  if (!passphrase || passphrase.length < 4) {
    throw new Error('Passphrase must be at least 4 characters long.');
  }

  const subtle = getSubtleCrypto();
  const saltBytes = globalThis.crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const ivBytes = globalThis.crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const aesKey = await deriveAesKeyFromPassphrase(passphrase, saltBytes, PBKDF2_ITERATIONS, ['encrypt']);

  const plaintextBytes = new TextEncoder().encode(plaintextJson);
  const cipherBuffer = await subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: ivBytes.buffer,
    },
    aesKey,
    plaintextBytes
  );

  const envelope: EncryptedBackupEnvelope = {
    format: BACKUP_FORMAT,
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    cipher: 'AES-256-GCM',
    saltBase64: bytesToBase64(saltBytes),
    ivBase64: bytesToBase64(ivBytes),
    ciphertextBase64: bytesToBase64(new Uint8Array(cipherBuffer)),
    createdAt: new Date().toISOString(),
  };

  return JSON.stringify(envelope, null, 2);
}

/**
 * Decrypts a BlurBubble encrypted backup JSON envelope back into the plaintext JSON string.
 */
export async function decryptProfileBackup(backupJson: string, passphrase: string): Promise<string> {
  if (!passphrase) {
    throw new Error('Enter your backup passphrase to decrypt.');
  }

  let parsed: Partial<EncryptedBackupEnvelope>;
  try {
    parsed = JSON.parse(backupJson);
  } catch {
    throw new Error('Backup file is not valid JSON.');
  }

  if (
    parsed.format !== BACKUP_FORMAT ||
    typeof parsed.saltBase64 !== 'string' ||
    typeof parsed.ivBase64 !== 'string' ||
    typeof parsed.ciphertextBase64 !== 'string'
  ) {
    throw new Error('Unsupported or malformed BlurBubble encrypted backup format.');
  }

  const iterations =
    typeof parsed.iterations === 'number' && parsed.iterations >= 10_000
      ? parsed.iterations
      : PBKDF2_ITERATIONS;

  const saltBytes = base64ToBytes(parsed.saltBase64);
  const ivBytes = base64ToBytes(parsed.ivBase64);
  const cipherBytes = base64ToBytes(parsed.ciphertextBase64);

  const subtle = getSubtleCrypto();
  const aesKey = await deriveAesKeyFromPassphrase(passphrase, saltBytes, iterations, ['decrypt']);

  try {
    const plainBuffer = await subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: ivBytes.buffer,
      },
      aesKey,
      cipherBytes.buffer
    );
    return new TextDecoder().decode(plainBuffer);
  } catch {
    throw new Error('Incorrect passphrase or tampered backup file.');
  }
}
