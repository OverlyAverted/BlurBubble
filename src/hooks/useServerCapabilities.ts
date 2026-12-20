import { useEffect, useState } from 'react';

export interface ServerCapabilities {
  loaded: boolean;
  offline: boolean;
  geminiConfigured: boolean;
  emailConfigured: boolean;
  mapsConfigured: boolean;
  appUrlConfigured: boolean;
}

const DEFAULT_CAPABILITIES: ServerCapabilities = {
  loaded: false,
  offline: false,
  geminiConfigured: false,
  emailConfigured: false,
  mapsConfigured: false,
  appUrlConfigured: false,
};

let cachedCapabilities: ServerCapabilities | null = null;
let inflightRequest: Promise<ServerCapabilities> | null = null;

async function fetchCapabilities(): Promise<ServerCapabilities> {
  if (cachedCapabilities) return cachedCapabilities;
  if (inflightRequest) return inflightRequest;

  inflightRequest = (async () => {
    try {
      const res = await fetch('/api/health', { headers: { Accept: 'application/json' } });
      if (!res.ok) {
        return { ...DEFAULT_CAPABILITIES, loaded: true, offline: true };
      }
      const data = await res.json();
      const result: ServerCapabilities = {
        loaded: true,
        offline: false,
        geminiConfigured: Boolean(data?.geminiConfigured),
        emailConfigured: Boolean(data?.emailConfigured),
        mapsConfigured: Boolean(data?.mapsConfigured),
        appUrlConfigured: Boolean(data?.appUrlConfigured),
      };
      cachedCapabilities = result;
      return result;
    } catch {
      return { ...DEFAULT_CAPABILITIES, loaded: true, offline: true };
    } finally {
      inflightRequest = null;
    }
  })();

  return inflightRequest;
}

/**
 * Fetches boolean backend capability flags once from /api/health.
 * Safely degrades to offline defaults when running as a cached offline PWA.
 */
export function useServerCapabilities(): ServerCapabilities {
  const [caps, setCaps] = useState<ServerCapabilities>(() => cachedCapabilities ?? DEFAULT_CAPABILITIES);

  useEffect(() => {
    let active = true;
    if (cachedCapabilities) {
      setCaps(cachedCapabilities);
      return;
    }
    fetchCapabilities().then((result) => {
      if (active) setCaps(result);
    });
    return () => {
      active = false;
    };
  }, []);

  return caps;
}
