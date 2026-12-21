export type CommitmentClaimType = 'over_18_attested' | 'bystander_opt_in' | 'venue_authorized';

export interface SaltedAttributeCommitment {
  format: 'blurbubble-salted-commitment-v1';
  disclosure: 'Salted SHA-256 hash commitment (not a zk-SNARK circuit)';
  claimType: CommitmentClaimType;
  nonceHex: string;
  saltHex: string;
  commitmentHex: string;
  attestedAt: string;
}

export interface OpenId4VpPresentation {
  format: 'blurbubble-oid4vp-preview-v1';
  vp_token: {
    '@context': string[];
    type: string[];
    holder: string;
    verifiableCredential: unknown[];
  };
  presentation_submission: {
    id: string;
    definition_id: string;
    descriptor_map: Array<{ id: string; format: string; path: string }>;
  };
  trustModel: 'local_did_blur_self_issued';
  createdAt: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256HexString(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return bytesToHex(new Uint8Array(digest));
}

function randomHex(byteLength: number): string {
  const buf = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

/**
 * Creates a privacy-preserving salted SHA-256 commitment proving an assertion state
 * without embedding name, date of birth, or raw biometric data.
 */
export async function createSaltedAttributeCommitment(
  claimType: CommitmentClaimType,
  value: boolean = true
): Promise<SaltedAttributeCommitment> {
  const saltHex = randomHex(16);
  const nonceHex = randomHex(8);
  const attestedAt = new Date().toISOString();
  const preimage = `blurbubble:commit:v1|${claimType}|${value ? '1' : '0'}|${nonceHex}|${saltHex}`;
  const commitmentHex = await sha256HexString(preimage);

  return {
    format: 'blurbubble-salted-commitment-v1',
    disclosure: 'Salted SHA-256 hash commitment (not a zk-SNARK circuit)',
    claimType,
    nonceHex,
    saltHex,
    commitmentHex,
    attestedAt,
  };
}

export async function verifySaltedAttributeCommitment(
  proof: SaltedAttributeCommitment,
  expectedValue: boolean = true
): Promise<boolean> {
  if (
    !proof ||
    proof.format !== 'blurbubble-salted-commitment-v1' ||
    !/^[0-9a-f]{32}$/.test(proof.saltHex) ||
    !/^[0-9a-f]{16}$/.test(proof.nonceHex) ||
    !/^[0-9a-f]{64}$/.test(proof.commitmentHex)
  ) {
    return false;
  }
  const preimage = `blurbubble:commit:v1|${proof.claimType}|${expectedValue ? '1' : '0'}|${proof.nonceHex}|${proof.saltHex}`;
  const computed = await sha256HexString(preimage);
  return computed === proof.commitmentHex;
}

export function buildOpenId4VpPresentation(params: {
  holderDid: string;
  credentialPayload: unknown;
  definitionId?: string;
}): OpenId4VpPresentation {
  const subId = `sub-${Date.now().toString(36)}`;
  return {
    format: 'blurbubble-oid4vp-preview-v1',
    vp_token: {
      '@context': ['https://www.w3.org/2018/credentials/v1'],
      type: ['VerifiablePresentation', 'BlurBubblePrivacyConsentPresentation'],
      holder: params.holderDid,
      verifiableCredential: [params.credentialPayload],
    },
    presentation_submission: {
      id: subId,
      definition_id: params.definitionId || 'blurbubble-rfc9402-consent-def-v1',
      descriptor_map: [
        {
          id: 'consent_credential',
          format: 'ldp_vc',
          path: '$.verifiableCredential[0]',
        },
      ],
    },
    trustModel: 'local_did_blur_self_issued',
    createdAt: new Date().toISOString(),
  };
}
