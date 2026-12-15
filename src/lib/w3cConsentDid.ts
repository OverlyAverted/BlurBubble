import { signStructuredAuditDocument } from './identityKeyStore';

export type ConsentSubjectRole =
  | 'Family Photographer'
  | 'School Event Staff'
  | 'Venue Accredited Media'
  | 'Caregiver / Guardian';

export interface ConsentCredentialInput {
  granteeLabel: string;
  granteeDid?: string;
  role: ConsentSubjectRole;
  allowedScope: string;
  venueOrHousehold: string;
  validHours: number;
}

export interface SignedW3CConsentCredential {
  '@context': string[];
  id: string;
  type: string[];
  protocol: 'W3C-DID-CONSENT-VC';
  issuer: string;
  issuanceDate: string;
  expirationDate: string;
  credentialSubject: {
    id: string;
    label: string;
    role: ConsentSubjectRole;
    allowedScope: string;
    venueOrHousehold: string;
  };
  signedPayload: string;
  ecdsaPublicKey: string;
  ecdsaSignature: string;
  signerShortId: string;
  fullFingerprint: string;
  signedAt: string;
}

export function formatBlurDid(shortId: string): string {
  const cleaned = (shortId || '0000000000000000').replace(/[^A-Za-z0-9_-]/g, '').toLowerCase();
  return `did:blur:${cleaned || 'local-citizen'}`;
}

/**
 * Generates a short deterministic holder DID if the grantee doesn't provide one yet.
 */
export function buildSuggestedGranteeDid(label: string): string {
  const slug = (label || 'guest')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  return `did:blur:creator-${slug || 'guest'}`;
}

/**
 * Issues a signed W3C Verifiable Credential authorizing conditional opt-in bypass
 * (per TECHNICAL_WHITE_PAPER.md Section 5C and Patent Claim 17).
 * The returned envelope is directly verifiable via verifySignedPassportEnvelope().
 */
export async function issueSignedConsentCredential(
  input: ConsentCredentialInput
): Promise<SignedW3CConsentCredential> {
  const hours = Math.max(1, Math.min(24 * 365, Math.round(input.validHours || 24)));
  const now = new Date();
  const expiry = new Date(now.getTime() + hours * 3600 * 1000);
  const issuanceDate = now.toISOString();
  const expirationDate = expiry.toISOString();

  const subjectDid = input.granteeDid?.trim() || buildSuggestedGranteeDid(input.granteeLabel);
  const credentialId = `urn:uuid:bb-vc-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  const signedBody = {
    '@context': ['https://www.w3.org/2018/credentials/v1'],
    id: credentialId,
    type: ['VerifiableCredential', 'BlurBubbleConsentCredential'],
    protocol: 'W3C-DID-CONSENT-VC' as const,
    issuanceDate,
    expirationDate,
    validHours: hours,
    granteeLabel: input.granteeLabel.trim() || 'Authorized Family / Creator',
    granteeDid: subjectDid,
    role: input.role,
    allowedScope: input.allowedScope.trim() || 'Authorized family & event capture inside designated zone',
    venueOrHousehold: input.venueOrHousehold.trim() || 'Personal / Venue Bubble',
    credentialSubject: {
      id: subjectDid,
      label: input.granteeLabel.trim() || 'Authorized Family / Creator',
      role: input.role,
      allowedScope: input.allowedScope.trim() || 'Authorized family & event capture inside designated zone',
      venueOrHousehold: input.venueOrHousehold.trim() || 'Personal / Venue Bubble',
    },
  };

  const envelope = await signStructuredAuditDocument(signedBody);
  const issuerDid = formatBlurDid(envelope.signerShortId);

  return {
    ...envelope,
    issuer: issuerDid,
  };
}

export function evaluateConsentCredentialStatus(
  parsedPayload: Record<string, unknown> | null,
  signatureVerified: boolean,
  referenceTimeMs: number = Date.now()
): {
  isConsentCredential: boolean;
  isActiveNow: boolean;
  isExpired: boolean;
  issuerDid?: string;
  subjectDid?: string;
  granteeLabel?: string;
  role?: string;
  allowedScope?: string;
  expirationDate?: string;
} {
  if (!parsedPayload || parsedPayload.protocol !== 'W3C-DID-CONSENT-VC') {
    return { isConsentCredential: false, isActiveNow: false, isExpired: false };
  }

  const expirationRaw = typeof parsedPayload.expirationDate === 'string' ? parsedPayload.expirationDate : '';
  const expiryMs = expirationRaw ? Date.parse(expirationRaw) : NaN;
  const isExpired = Number.isFinite(expiryMs) ? referenceTimeMs > expiryMs : false;
  const signerShort = typeof parsedPayload.signerShortId === 'string' ? parsedPayload.signerShortId : '';

  return {
    isConsentCredential: true,
    isActiveNow: signatureVerified && !isExpired,
    isExpired,
    issuerDid: signerShort ? formatBlurDid(signerShort) : undefined,
    subjectDid: typeof parsedPayload.granteeDid === 'string' ? parsedPayload.granteeDid : undefined,
    granteeLabel: typeof parsedPayload.granteeLabel === 'string' ? parsedPayload.granteeLabel : undefined,
    role: typeof parsedPayload.role === 'string' ? parsedPayload.role : undefined,
    allowedScope: typeof parsedPayload.allowedScope === 'string' ? parsedPayload.allowedScope : undefined,
    expirationDate: expirationRaw || undefined,
  };
}
