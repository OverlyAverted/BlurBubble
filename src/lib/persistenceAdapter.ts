/**
 * Persistence Repository Contract
 *
 * BlurBubble defaults to local-first storage (browser localStorage + IndexedDB
 * for non-extractable ECDSA P-256 keys). When a deployment enables a real
 * backend database (e.g., Firebase Firestore or Cloud SQL PostgreSQL),
 * implement PersistenceAdapter to add opt-in cross-device sync or durable
 * server-side RFQ/audit history without coupling UI components to any vendor.
 */

export interface PersistenceAdapter<T> {
  readonly kind: 'local' | 'remote';
  load(): Promise<T | null>;
  save(value: T): Promise<void>;
  clear(): Promise<void>;
}

export interface StorageResult {
  ok: boolean;
  error?: string;
}

/**
 * Safe synchronous JSON read from localStorage that never throws in private
 * browsing or quota-restricted environments.
 */
export function readLocalJson<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Safe synchronous JSON write to localStorage with quota error capture.
 */
export function writeLocalJson<T>(key: string, value: T): StorageResult {
  try {
    if (typeof localStorage === 'undefined') {
      return { ok: false, error: 'localStorage is unavailable in this environment.' };
    }
    localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to persist data locally.',
    };
  }
}

export function createLocalStorageAdapter<T>(key: string): PersistenceAdapter<T> {
  return {
    kind: 'local',
    async load() {
      return readLocalJson<T | null>(key, null);
    },
    async save(value: T) {
      writeLocalJson(key, value);
    },
    async clear() {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem(key);
        }
      } catch {
        // Ignore restricted storage cleanup errors
      }
    },
  };
}
