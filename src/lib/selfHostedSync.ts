import type { EncryptedVaultEnvelope } from './encryptedBackup';

export interface SyncedVaultRecord {
  schema: 'blurbubble-sync-v1';
  revision: number;
  updatedAt: string;
  envelope: EncryptedVaultEnvelope;
}

export interface SyncEndpointConfig {
  url: string;
  bearerToken?: string;
  allowLocalhost?: boolean;
}

export interface SyncMergeDecision {
  action: 'keep_local' | 'accept_remote' | 'in_sync';
  reason: string;
  winner: SyncedVaultRecord;
}

export type SyncUrlValidationResult =
  | { ok: true; normalizedUrl: string }
  | { ok: false; error: string };

function isPrivateHostName(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

/**
 * Strict validation for user-supplied self-hosted WebDAV / PocketBase / REST JSON sync URLs.
 * Enforces HTTPS for all remote servers and forbids embedded credentials in the URL.
 */
export function validateSyncEndpointUrl(
  rawUrl: string,
  options: { allowLocalhost?: boolean } = {}
): SyncUrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter your self-hosted encrypted vault URL.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Enter a valid URL (e.g., https://vault.example.org/blurbubble.json).' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Do not embed usernames or passwords in the URL; use a bearer token header instead.' };
  }

  const isLocalhost =
    parsed.hostname.toLowerCase() === 'localhost' ||
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === '[::1]';

  if (parsed.protocol === 'http:') {
    if (!options.allowLocalhost || !isLocalhost) {
      return { ok: false, error: 'Remote sync endpoints must use HTTPS so transport metadata stays protected.' };
    }
  } else if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only https:// endpoints (or http://localhost with local opt-in) are allowed.' };
  }

  if (!options.allowLocalhost && isPrivateHostName(parsed.hostname)) {
    return {
      ok: false,
      error: 'Local/private hostnames require enabling the local LAN testing toggle.',
    };
  }

  return { ok: true, normalizedUrl: parsed.toString() };
}

export function isEncryptedVaultEnvelope(value: unknown): value is EncryptedVaultEnvelope {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    obj.format === 'blurbubble-encrypted-backup-v1' &&
    obj.kdf === 'PBKDF2-SHA256' &&
    obj.iterations === 150000 &&
    obj.cipher === 'AES-256-GCM' &&
    typeof obj.saltBase64 === 'string' &&
    typeof obj.ivBase64 === 'string' &&
    typeof obj.ciphertextBase64 === 'string' &&
    typeof obj.createdAt === 'string'
  );
}

export function isSyncedVaultRecord(value: unknown): value is SyncedVaultRecord {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    obj.schema === 'blurbubble-sync-v1' &&
    typeof obj.revision === 'number' &&
    Number.isInteger(obj.revision) &&
    obj.revision >= 1 &&
    typeof obj.updatedAt === 'string' &&
    isEncryptedVaultEnvelope(obj.envelope)
  );
}

export function wrapEncryptedVaultRecord(
  envelope: EncryptedVaultEnvelope,
  previousRevision = 0
): SyncedVaultRecord {
  const nextRevision = Math.max(1, Math.floor(previousRevision) + 1);
  return {
    schema: 'blurbubble-sync-v1',
    revision: nextRevision,
    updatedAt: new Date().toISOString(),
    envelope,
  };
}

/**
 * Deterministic, conflict-safe revision comparison for ciphertext-only sync records.
 * Higher integer revision wins; on equal revision, later ISO timestamp breaks ties.
 */
export function mergeSyncRevision(
  local: SyncedVaultRecord | null,
  remote: SyncedVaultRecord
): SyncMergeDecision {
  if (!local) {
    return {
      action: 'accept_remote',
      reason: 'No local synced revision exists yet.',
      winner: remote,
    };
  }
  if (remote.revision > local.revision) {
    return {
      action: 'accept_remote',
      reason: `Remote revision ${remote.revision} is newer than local revision ${local.revision}.`,
      winner: remote,
    };
  }
  if (local.revision > remote.revision) {
    return {
      action: 'keep_local',
      reason: `Local revision ${local.revision} is newer than remote revision ${remote.revision}.`,
      winner: local,
    };
  }

  const localMs = Date.parse(local.updatedAt) || 0;
  const remoteMs = Date.parse(remote.updatedAt) || 0;
  if (remoteMs > localMs) {
    return {
      action: 'accept_remote',
      reason: `Equal revision (${remote.revision}); remote timestamp is newer.`,
      winner: remote,
    };
  }
  if (localMs > remoteMs) {
    return {
      action: 'keep_local',
      reason: `Equal revision (${local.revision}); local timestamp is newer.`,
      winner: local,
    };
  }

  return {
    action: 'in_sync',
    reason: `Local and remote match at revision ${local.revision}.`,
    winner: local,
  };
}

function buildSyncHeaders(bearerToken?: string): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  const trimmedToken = bearerToken?.trim();
  if (trimmedToken) {
    headers.Authorization = `Bearer ${trimmedToken}`;
  }
  return headers;
}

/**
 * Uploads strictly ciphertext (`EncryptedVaultEnvelope`) via HTTP PUT.
 * Never transmits plaintext settings, keys, or passphrases.
 */
export async function pushEncryptedVault(
  config: SyncEndpointConfig,
  record: SyncedVaultRecord,
  fetchImpl: typeof fetch = fetch
): Promise<{ ok: true; status: number } | { ok: false; error: string }> {
  const validated = validateSyncEndpointUrl(config.url, { allowLocalhost: config.allowLocalhost });
  if (!validated.ok) return validated;
  if (!isSyncedVaultRecord(record)) {
    return { ok: false, error: 'Refused upload: payload is not a valid ciphertext-only vault record.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetchImpl(validated.normalizedUrl, {
      method: 'PUT',
      headers: buildSyncHeaders(config.bearerToken),
      body: JSON.stringify(record),
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, error: `Self-hosted server returned HTTP ${res.status} during encrypted push.` };
    }
    return { ok: true, status: res.status };
  } catch {
    return { ok: false, error: 'Unable to reach self-hosted sync endpoint (check HTTPS and CORS settings).' };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Downloads strictly ciphertext (`SyncedVaultRecord` or raw `EncryptedVaultEnvelope`) via HTTP GET.
 */
export async function pullEncryptedVault(
  config: SyncEndpointConfig,
  fetchImpl: typeof fetch = fetch
): Promise<{ ok: true; record: SyncedVaultRecord } | { ok: false; error: string }> {
  const validated = validateSyncEndpointUrl(config.url, { allowLocalhost: config.allowLocalhost });
  if (!validated.ok) return validated;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetchImpl(validated.normalizedUrl, {
      method: 'GET',
      headers: buildSyncHeaders(config.bearerToken),
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, error: `Self-hosted server returned HTTP ${res.status} during encrypted pull.` };
    }
    const raw = (await res.json()) as unknown;
    if (isSyncedVaultRecord(raw)) {
      return { ok: true, record: raw };
    }
    if (isEncryptedVaultEnvelope(raw)) {
      return { ok: true, record: wrapEncryptedVaultRecord(raw, 0) };
    }
    return { ok: false, error: 'Remote file is not a valid BlurBubble encrypted vault JSON payload.' };
  } catch {
    return { ok: false, error: 'Unable to pull encrypted vault (check endpoint URL, CORS, and JSON format).' };
  } finally {
    clearTimeout(timer);
  }
}
