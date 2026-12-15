import {
  generateECDSAKeyPair,
  deriveKeyFingerprint,
  signCompliancePayload,
} from './privacyCrypto';

export interface PersistentIdentityBundle {
  privateKey: CryptoKey;
  publicKey: CryptoKey;
  spkiBase64: string;
  fullFingerprint: string;
  shortId: string;
  createdAt: string;
}

interface StoredJwkIdentity {
  id: string;
  privateJwk: JsonWebKey;
  publicJwk: JsonWebKey;
  createdAt: string;
}

const DB_NAME = 'blurbubble_crypto_keystore';
const DB_VERSION = 1;
const STORE_NAME = 'identities';
const PRIMARY_KEY_ID = 'citizen-primary-ecdsa-p256';

let memoryIdentityCache: StoredJwkIdentity | null = null;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openKeyDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed opening IndexedDB keystore'));
  });
}

async function readStoredJwk(): Promise<StoredJwkIdentity | null> {
  if (!hasIndexedDb()) return memoryIdentityCache;
  try {
    const db = await openKeyDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(PRIMARY_KEY_ID);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredJwkIdentity) || null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return memoryIdentityCache;
  }
}

async function writeStoredJwk(record: StoredJwkIdentity): Promise<void> {
  memoryIdentityCache = record;
  if (!hasIndexedDb()) return;
  try {
    const db = await openKeyDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Keep memory cache as fallback if private browsing disables IndexedDB writes
  }
}

async function hydrateBundleFromJwk(record: StoredJwkIdentity): Promise<PersistentIdentityBundle> {
  const subtle = globalThis.crypto.subtle;
  const privateKey = await subtle.importKey(
    'jwk',
    record.privateJwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign']
  );
  const publicKey = await subtle.importKey(
    'jwk',
    record.publicJwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['verify']
  );
  const fp = await deriveKeyFingerprint(publicKey);
  return {
    privateKey,
    publicKey,
    spkiBase64: fp.spkiBase64,
    fullFingerprint: fp.fullFingerprint,
    shortId: fp.shortId,
    createdAt: record.createdAt,
  };
}

/**
 * Generates and stores a brand new ECDSA P-256 identity keypair in IndexedDB.
 */
export async function rotateIdentityKeyPair(): Promise<PersistentIdentityBundle> {
  const { privateKey, publicKey } = await generateECDSAKeyPair();
  const subtle = globalThis.crypto.subtle;
  const [privateJwk, publicJwk, fp] = await Promise.all([
    subtle.exportKey('jwk', privateKey),
    subtle.exportKey('jwk', publicKey),
    deriveKeyFingerprint(publicKey),
  ]);

  const createdAt = new Date().toISOString();
  await writeStoredJwk({
    id: PRIMARY_KEY_ID,
    privateJwk,
    publicJwk,
    createdAt,
  });

  return {
    privateKey,
    publicKey,
    spkiBase64: fp.spkiBase64,
    fullFingerprint: fp.fullFingerprint,
    shortId: fp.shortId,
    createdAt,
  };
}

/**
 * Retrieves the citizen's persistent ECDSA P-256 keypair from IndexedDB or creates one on first run.
 */
export async function getOrCreateIdentityKeyPair(): Promise<PersistentIdentityBundle> {
  const stored = await readStoredJwk();
  if (stored?.privateJwk && stored?.publicJwk) {
    try {
      return await hydrateBundleFromJwk(stored);
    } catch {
      // Regenerate if stored JWK was corrupted
    }
  }
  return rotateIdentityKeyPair();
}

/**
 * Signs any structured JSON audit document with the user's persistent ECDSA P-256 identity key.
 * Returns a flat envelope compatible with verifySignedPassportEnvelope().
 */
export async function signStructuredAuditDocument<T extends Record<string, unknown>>(
  payloadBody: T
): Promise<
  T & {
    signedPayload: string;
    ecdsaPublicKey: string;
    ecdsaSignature: string;
    signerShortId: string;
    fullFingerprint: string;
    signedAt: string;
  }
> {
  const identity = await getOrCreateIdentityKeyPair();
  const signedAt = new Date().toISOString();
  const signedPayload = JSON.stringify({
    ...payloadBody,
    signerShortId: identity.shortId,
    signedAt,
  });
  const { signatureBase64 } = await signCompliancePayload(identity.privateKey, signedPayload);

  return {
    ...payloadBody,
    signedPayload,
    ecdsaPublicKey: identity.spkiBase64,
    ecdsaSignature: signatureBase64,
    signerShortId: identity.shortId,
    fullFingerprint: identity.fullFingerprint,
    signedAt,
  };
}

/**
 * Purges the stored ECDSA P-256 identity keypair from IndexedDB and memory (used on Factory Reset).
 */
export async function clearIdentityKeyStore(): Promise<void> {
  memoryIdentityCache = null;
  if (!hasIndexedDb()) return;
  try {
    const db = await openKeyDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(PRIMARY_KEY_ID);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore storage delete errors
  }
}
