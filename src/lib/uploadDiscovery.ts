export type TakedownJurisdiction = 'gdpr_eu' | 'uk_osa' | 'bipa_us' | 'platform_privacy';
export type TakedownCaseStatus = 'draft' | 'sent' | 'follow_up_due' | 'resolved';

export interface DiscoveryWatchItem {
  id: string;
  label: string;
  kind: 'keyword' | 'url' | 'dhash';
  value: string;
  createdAt: string;
}

export interface TakedownCase {
  id: string;
  targetUrl: string;
  platformLabel: string;
  jurisdiction: TakedownJurisdiction;
  status: TakedownCaseStatus;
  reason: string;
  noticeText: string;
  createdAt: string;
  sentAt?: string;
  followUpDueAt?: string;
  frameHashes?: string[];
}

export interface UrlInspectionResult {
  ok: boolean;
  url: string;
  hostname: string;
  sourceType: 'walled_garden_manual' | 'public_metadata' | 'public_redirect';
  platformLabel: string;
  officialReportUrl: string | null;
  title: string | null;
  description: string | null;
  httpStatus: number | null;
  message: string;
  checkedAt: string;
}

/**
 * Computes a 64-bit difference hash (dHash) hex string from a 9x8 grayscale grid.
 * Used strictly on-device for matching user-supplied clips/frames without cloud uploads.
 */
export function computeDHashFromGrayscale9x8(pixels: ArrayLike<number>): string {
  if (pixels.length < 72) {
    throw new Error('dHash requires at least 72 grayscale pixels (9x8 grid).');
  }
  let bits = '';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const left = pixels[row * 9 + col];
      const right = pixels[row * 9 + col + 1];
      bits += left > right ? '1' : '0';
    }
  }
  let hex = '';
  for (let i = 0; i < 64; i += 4) {
    hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  }
  return hex.toUpperCase();
}

export function hammingDistanceHex64(hashA: string, hashB: string): number {
  const a = hashA.trim().toUpperCase();
  const b = hashB.trim().toUpperCase();
  if (!/^[0-9A-F]{16}$/.test(a) || !/^[0-9A-F]{16}$/.test(b)) {
    return 64;
  }
  let distance = 0;
  for (let i = 0; i < 16; i++) {
    let diff = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (diff !== 0) {
      distance += diff & 1;
      diff >>= 1;
    }
  }
  return distance;
}

export function classifyDHashMatch(distance: number): {
  level: 'exact_or_near' | 'possible_match' | 'unlikely';
  similarityPercent: number;
  label: string;
} {
  const safeDist = Math.max(0, Math.min(64, distance));
  const similarityPercent = Math.round(((64 - safeDist) / 64) * 100);
  if (safeDist <= 8) {
    return {
      level: 'exact_or_near',
      similarityPercent,
      label: 'Likely visual match (near-identical frame)',
    };
  }
  if (safeDist <= 16) {
    return {
      level: 'possible_match',
      similarityPercent,
      label: 'Possible resized/compressed match — review manually',
    };
  }
  return {
    level: 'unlikely',
    similarityPercent,
    label: 'Low visual similarity',
  };
}

/**
 * Browser-only helper that computes a 64-bit dHash directly from an image File on-device.
 */
export async function computeImageFileDHash(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file locally.'));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 9;
    canvas.height = 8;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(img, 0, 0, 9, 8);
    const data = ctx.getImageData(0, 0, 9, 8).data;
    const gray: number[] = [];
    for (let i = 0; i < data.length; i += 4) {
      gray.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    }
    return computeDHashFromGrayscale9x8(gray);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function buildTakedownNotice(params: {
  targetUrl: string;
  platformLabel: string;
  jurisdiction: TakedownJurisdiction;
  requesterName: string;
  reason: string;
  referenceTokenHex?: string;
}): string {
  const today = new Date().toISOString().slice(0, 10);
  const name = params.requesterName.trim() || '[Your Name]';
  const refLine = params.referenceTokenHex
    ? `\nOpt-Out Beacon Reference (ephemeral, non-identifying): ${params.referenceTokenHex}\n`
    : '';

  const legalBasisMap: Record<TakedownJurisdiction, string> = {
    gdpr_eu:
      'EU GDPR Article 17 (Right to Erasure) and Article 21 (Right to Object) regarding unauthorized processing of identifiable likeness/voice.',
    uk_osa:
      'UK GDPR Article 17 (Right to Erasure) and applicable platform privacy / non-consensual capture standards.',
    bipa_us:
      'Illinois Biometric Information Privacy Act (BIPA) / state likeness and non-consensual recording privacy protections.',
    platform_privacy:
      'Platform Privacy & Non-Consensual Identifiable Imagery Policy requesting prompt removal or face/voice redaction.',
  };

  return `PRIVACY TAKEDOWN & REDACTION REQUEST
Date: ${today}
Platform / Host: ${params.platformLabel}
Target URL: ${params.targetUrl}
Requester: ${name}

Legal / Policy Basis:
${legalBasisMap[params.jurisdiction]}

Statement:
I did not consent to being recorded, identified, or published at the URL listed above. ${params.reason.trim() || 'I was captured without consent in a public or semi-private setting.'}
${refLine}
Requested Action:
Please promptly remove the content or blur/anonymize my face and voice so I am no longer identifiable, and confirm completion in writing.

Signed,
${name}
Generated locally with BlurBubble Citizen Shield (no personal data transmitted during drafting).
`;
}
