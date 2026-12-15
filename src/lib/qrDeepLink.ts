/**
 * Portable URL Deep-Link Encoder / Decoder for BlurBubble ECDSA P-256 Envelopes
 * Allows standard phone cameras to scan a doorway Safe-Zone placard or Citizen Passport
 * QR code, launch the live web app via ?verify=..., and verify its signature offline.
 */

export interface PortableEnvelope {
  protocol?: string;
  citizenId?: string;
  venueName?: string;
  signerShortId?: string;
  signedPayload?: unknown;
  ecdsaPublicKey?: unknown;
  ecdsaSignature?: unknown;
  [key: string]: unknown;
}

function utf8ToBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof globalThis.btoa === 'function'
      ? globalThis.btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToUtf8(b64url: string): string {
  const base64 = b64url.trim().replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (base64.length % 4)) % 4;
  const padded = base64 + '='.repeat(padLen);

  let bytes: Uint8Array;
  if (typeof globalThis.atob === 'function') {
    const binary = globalThis.atob(padded);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
  } else {
    bytes = new Uint8Array(Buffer.from(padded, 'base64'));
  }
  return new TextDecoder().decode(bytes);
}

export function buildVerifyDeepLinkUrl(envelope: PortableEnvelope, baseOrigin?: string): string {
  const compact: PortableEnvelope = {
    protocol: envelope.protocol || 'RFC-9402',
    ...(envelope.citizenId ? { citizenId: envelope.citizenId } : {}),
    ...(envelope.venueName ? { venueName: envelope.venueName } : {}),
    ...(envelope.signerShortId ? { signerShortId: envelope.signerShortId } : {}),
    signedPayload: envelope.signedPayload,
    ecdsaPublicKey: envelope.ecdsaPublicKey,
    ecdsaSignature: envelope.ecdsaSignature,
  };
  const encoded = utf8ToBase64Url(JSON.stringify(compact));
  const origin =
    baseOrigin ||
    (typeof window !== 'undefined' && window.location?.origin
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://blurbubble.app/');
  const cleanBase = origin.split('?')[0].split('#')[0];
  return `${cleanBase}?verify=${encoded}`;
}

export function decodeVerifyParamToEnvelopeJson(verifyParam: string): string | null {
  if (!verifyParam || !verifyParam.trim()) return null;
  try {
    const decodedText = base64UrlToUtf8(verifyParam.trim());
    const parsed = JSON.parse(decodedText);
    if (!parsed || typeof parsed !== 'object') return null;
    return JSON.stringify(parsed, null, 2);
  } catch {
    return null;
  }
}

/**
 * Normalizes pasted JSON OR a full deep-link URL (?verify=...) scanned by a QR reader
 * back into raw formatted JSON ready for verifySignedPassportEnvelope().
 */
export function extractEnvelopeJsonFromQrOrInput(rawInput: string): string {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return '';

  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/?verify=') || trimmed.startsWith('?verify=')) {
    try {
      const url = trimmed.startsWith('http')
        ? new URL(trimmed)
        : new URL(trimmed, 'https://blurbubble.app');
      const param = url.searchParams.get('verify');
      if (param) {
        const decodedJson = decodeVerifyParamToEnvelopeJson(param);
        if (decodedJson) return decodedJson;
      }
    } catch {
      // Fallback below
    }
  }

  return trimmed;
}

export function buildAppShareUrl(baseOrigin?: string): string {
  if (baseOrigin) return baseOrigin.split('?')[0].split('#')[0];
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${window.location.pathname}`;
  }
  return 'https://blurbubble.app/';
}
