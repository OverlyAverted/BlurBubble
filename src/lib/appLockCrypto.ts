const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_PREFIX = 'PBKDF2-SHA256';
const MIN_PIN_LENGTH = 4;
const MAX_PIN_LENGTH = 16;

function getWebCrypto(): Crypto {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    return globalThis.crypto;
  }
  throw new Error('Web Crypto API is unavailable in this environment.');
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    out[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function hashAppLockPin(pin: string): Promise<string> {
  const normalized = pin.trim();
  if (normalized.length < MIN_PIN_LENGTH || normalized.length > MAX_PIN_LENGTH) {
    throw new Error(`Lock PIN must be between ${MIN_PIN_LENGTH} and ${MAX_PIN_LENGTH} characters.`);
  }

  const cryptoApi = getWebCrypto();
  const salt = new Uint8Array(16);
  cryptoApi.getRandomValues(salt);

  const keyMaterial = await cryptoApi.subtle.importKey(
    'raw',
    new TextEncoder().encode(normalized),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await cryptoApi.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  const hashBytes = new Uint8Array(derivedBits);
  return `${PBKDF2_PREFIX}$${bytesToHex(salt)}$${bytesToHex(hashBytes)}`;
}

export async function verifyAppLockPin(pin: string, storedHash?: string): Promise<boolean> {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== PBKDF2_PREFIX) return false;

  const salt = hexToBytes(parts[1]);
  const expectedHash = hexToBytes(parts[2]);
  if (!salt || !expectedHash || salt.length < 16 || expectedHash.length !== 32) {
    return false;
  }

  const normalized = pin.trim();
  if (normalized.length < MIN_PIN_LENGTH || normalized.length > MAX_PIN_LENGTH) {
    return false;
  }

  const cryptoApi = getWebCrypto();
  const keyMaterial = await cryptoApi.subtle.importKey(
    'raw',
    new TextEncoder().encode(normalized),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await cryptoApi.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new Uint8Array(salt),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return constantTimeEqual(new Uint8Array(derivedBits), expectedHash);
}

export function decodeCredentialIdToBuffer(credentialId?: string): Uint8Array | null {
  if (!credentialId || typeof credentialId !== 'string') return null;
  const trimmed = credentialId.trim();
  if (!trimmed || trimmed.startsWith('virtual_ecc_')) {
    return null;
  }

  try {
    const base64Standard = trimmed.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (base64Standard.length % 4)) % 4;
    const padded = base64Standard + '='.repeat(padLen);

    if (typeof atob === 'function') {
      const binary = atob(padded);
      const out = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        out[i] = binary.charCodeAt(i);
      }
      return out.length > 0 ? out : null;
    }

    if (typeof Buffer !== 'undefined') {
      const buf = Buffer.from(padded, 'base64');
      return buf.length > 0 ? new Uint8Array(buf) : null;
    }
  } catch {
    return null;
  }

  return null;
}

export function isRealWebAuthnCredential(credentialId?: string): boolean {
  return decodeCredentialIdToBuffer(credentialId) !== null;
}
