/**
 * Origin Private File System (OPFS) Encrypted Local Archive Vault
 *
 * Stores large encrypted snapshots, redacted media exports, and compliance
 * archives strictly on-device beyond localStorage's ~5 MB quota.
 * Uses AES-GCM 256-bit Web Crypto encryption with a device-bound key stored
 * in IndexedDB (falling back to session memory if IndexedDB is blocked).
 */

export interface OpfsVaultEntryMeta {
  id: string;
  label: string;
  kind: 'profile_snapshot' | 'audit_archive' | 'redacted_media';
  mimeType: string;
  plainSizeBytes: number;
  encryptedSizeBytes: number;
  createdAt: string;
}

export interface OpfsStorageEstimate {
  supported: boolean;
  usageBytes: number;
  quotaBytes: number;
  entryCount: number;
}

const VAULT_DIR_NAME = 'blurbubble-vault-v1';
const INDEX_FILENAME = '_index.json';
const KEY_DB_NAME = 'blurbubble-opfs-key-db';
const KEY_STORE_NAME = 'keys';
const KEY_RECORD_ID = 'aes-gcm-256-v1';

let fallbackMemoryKey: CryptoKey | null = null;

function sanitizeVaultId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `entry-${Date.now()}`;
}

export function isOpfsSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.storage?.getDirectory === 'function' &&
    typeof globalThis.crypto?.subtle !== 'undefined'
  );
}

async function openKeyDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return null;
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(KEY_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(KEY_STORE_NAME)) {
          db.createObjectStore(KEY_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function getOrCreateVaultKey(): Promise<CryptoKey> {
  const db = await openKeyDb();
  if (db) {
    try {
      const existing = await new Promise<CryptoKey | null>((resolve) => {
        const tx = db.transaction(KEY_STORE_NAME, 'readonly');
        const req = tx.objectStore(KEY_STORE_NAME).get(KEY_RECORD_ID);
        req.onsuccess = () => resolve((req.result as CryptoKey | undefined) ?? null);
        req.onerror = () => resolve(null);
      });
      if (existing) return existing;

      const fresh = await crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );
      await new Promise<void>((resolve) => {
        const tx = db.transaction(KEY_STORE_NAME, 'readwrite');
        tx.objectStore(KEY_STORE_NAME).put(fresh, KEY_RECORD_ID);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      return fresh;
    } finally {
      db.close();
    }
  }

  if (!fallbackMemoryKey) {
    fallbackMemoryKey = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }
  return fallbackMemoryKey;
}

export async function packEncryptedEnvelope(
  plainBytes: Uint8Array,
  key: CryptoKey
): Promise<Uint8Array> {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const copy = new Uint8Array(plainBytes);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, copy)
  );
  const combined = new Uint8Array(iv.length + ciphertext.length);
  combined.set(iv, 0);
  combined.set(ciphertext, iv.length);
  return combined;
}

export async function unpackEncryptedEnvelope(
  combined: Uint8Array,
  key: CryptoKey
): Promise<Uint8Array> {
  if (combined.byteLength <= 12) {
    throw new Error('Encrypted vault envelope is truncated.');
  }
  const iv = new Uint8Array(combined.slice(0, 12));
  const ciphertext = new Uint8Array(combined.slice(12));
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
  return new Uint8Array(decrypted);
}

async function getVaultDirectory(): Promise<FileSystemDirectoryHandle> {
  const root = await navigator.storage.getDirectory();
  return root.getDirectoryHandle(VAULT_DIR_NAME, { create: true });
}

async function readIndex(dir: FileSystemDirectoryHandle): Promise<OpfsVaultEntryMeta[]> {
  try {
    const fileHandle = await dir.getFileHandle(INDEX_FILENAME);
    const file = await fileHandle.getFile();
    const parsed = JSON.parse(await file.text());
    return Array.isArray(parsed) ? (parsed as OpfsVaultEntryMeta[]) : [];
  } catch {
    return [];
  }
}

async function writeIndex(dir: FileSystemDirectoryHandle, entries: OpfsVaultEntryMeta[]): Promise<void> {
  const fileHandle = await dir.getFileHandle(INDEX_FILENAME, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(JSON.stringify(entries));
  await writable.close();
}

export async function listOpfsVaultEntries(): Promise<OpfsVaultEntryMeta[]> {
  if (!isOpfsSupported()) return [];
  try {
    const dir = await getVaultDirectory();
    const entries = await readIndex(dir);
    return entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function saveEncryptedOpfsEntry(params: {
  label: string;
  kind: OpfsVaultEntryMeta['kind'];
  mimeType: string;
  data: Uint8Array | string;
}): Promise<OpfsVaultEntryMeta> {
  if (!isOpfsSupported()) {
    throw new Error('Origin Private File System (OPFS) is not available in this browser.');
  }
  const dir = await getVaultDirectory();
  const key = await getOrCreateVaultKey();
  const plainBytes =
    typeof params.data === 'string' ? new TextEncoder().encode(params.data) : params.data;
  const encrypted = await packEncryptedEnvelope(plainBytes, key);

  const id = sanitizeVaultId(`v-${Date.now().toString(36)}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(16)}`);
  const fileHandle = await dir.getFileHandle(`${id}.enc`, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(new Uint8Array(encrypted));
  await writable.close();

  const meta: OpfsVaultEntryMeta = {
    id,
    label: params.label.trim().slice(0, 100) || 'Encrypted Snapshot',
    kind: params.kind,
    mimeType: params.mimeType || 'application/octet-stream',
    plainSizeBytes: plainBytes.byteLength,
    encryptedSizeBytes: encrypted.byteLength,
    createdAt: new Date().toISOString(),
  };

  const existing = await readIndex(dir);
  existing.unshift(meta);
  await writeIndex(dir, existing.slice(0, 200));
  return meta;
}

export async function readEncryptedOpfsEntry(id: string): Promise<{ meta: OpfsVaultEntryMeta; bytes: Uint8Array }> {
  if (!isOpfsSupported()) {
    throw new Error('OPFS is not available in this browser.');
  }
  const safeId = sanitizeVaultId(id);
  const dir = await getVaultDirectory();
  const entries = await readIndex(dir);
  const meta = entries.find((e) => e.id === safeId);
  if (!meta) {
    throw new Error('Vault entry not found.');
  }
  const fileHandle = await dir.getFileHandle(`${safeId}.enc`);
  const file = await fileHandle.getFile();
  const combined = new Uint8Array(await file.arrayBuffer());
  const key = await getOrCreateVaultKey();
  const bytes = await unpackEncryptedEnvelope(combined, key);
  return { meta, bytes };
}

export async function deleteOpfsVaultEntry(id: string): Promise<void> {
  if (!isOpfsSupported()) return;
  const safeId = sanitizeVaultId(id);
  const dir = await getVaultDirectory();
  try {
    await dir.removeEntry(`${safeId}.enc`);
  } catch {
    // Ignore already-deleted entry
  }
  const entries = await readIndex(dir);
  await writeIndex(
    dir,
    entries.filter((e) => e.id !== safeId)
  );
}

export async function clearOpfsVault(): Promise<void> {
  if (!isOpfsSupported()) return;
  const root = await navigator.storage.getDirectory();
  try {
    await root.removeEntry(VAULT_DIR_NAME, { recursive: true });
  } catch {
    // Ignore if already removed
  }
}

export async function getOpfsStorageEstimate(): Promise<OpfsStorageEstimate> {
  const supported = isOpfsSupported();
  if (!supported) {
    return { supported: false, usageBytes: 0, quotaBytes: 0, entryCount: 0 };
  }
  try {
    const [est, entries] = await Promise.all([
      navigator.storage.estimate?.() ?? Promise.resolve({ usage: 0, quota: 0 }),
      listOpfsVaultEntries(),
    ]);
    return {
      supported: true,
      usageBytes: Number(est.usage || 0),
      quotaBytes: Number(est.quota || 0),
      entryCount: entries.length,
    };
  } catch {
    return { supported: true, usageBytes: 0, quotaBytes: 0, entryCount: 0 };
  }
}
