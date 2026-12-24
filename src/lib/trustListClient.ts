export interface SignedTrustListClientDoc {
  schemaVersion: string;
  protocolId: string;
  trustModel: string;
  signingKeyId: string;
  rootPublicKeyJwk: JsonWebKey;
  canonicalPayload: string;
  signatureBase64: string;
  issuers: Array<{
    kid: string;
    label: string;
    domain: string;
    publicKeyJwk: JsonWebKey;
    status: 'active' | 'revoked';
    registeredAt: string;
    revokedAt?: string;
    revocationReason?: string;
  }>;
  disclaimer?: string;
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Verifies a signed .well-known/blurbubble-trust-list.json document offline using Web Crypto ES256
 * (IEEE P1363 raw 64-byte signature) and optionally checks an issuer kid's active/revoked status.
 */
export async function verifyTrustListOffline(
  doc: SignedTrustListClientDoc,
  issuerKid?: string
): Promise<{
  signatureValid: boolean;
  issuerStatus: 'active' | 'revoked' | 'unknown' | 'not_checked';
  trusted: boolean;
}> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto SubtleCrypto unavailable for trust-list verification.');
  }
  try {
    const publicKey = await subtle.importKey(
      'jwk',
      doc.rootPublicKeyJwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );
    const sigBytes = base64ToBytes(doc.signatureBase64);
    const payloadBytes = new TextEncoder().encode(doc.canonicalPayload);
    const sigBuffer = sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer;
    const payloadBuffer = payloadBytes.buffer.slice(payloadBytes.byteOffset, payloadBytes.byteOffset + payloadBytes.byteLength) as ArrayBuffer;
    const signatureValid = await subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publicKey,
      sigBuffer,
      payloadBuffer
    );
    if (!issuerKid) {
      return { signatureValid, issuerStatus: 'not_checked', trusted: signatureValid };
    }
    const found = doc.issuers.find((item) => item.kid === issuerKid);
    const issuerStatus = found?.status ?? 'unknown';
    return {
      signatureValid,
      issuerStatus,
      trusted: signatureValid && issuerStatus === 'active',
    };
  } catch {
    return { signatureValid: false, issuerStatus: issuerKid ? 'unknown' : 'not_checked', trusted: false };
  }
}
