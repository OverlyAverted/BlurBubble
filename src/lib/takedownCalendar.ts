import {
  classifyDHashMatch,
  computeDHashFromGrayscale9x8,
  hammingDistanceHex64,
  type TakedownCase,
  type TakedownJurisdiction,
} from './uploadDiscovery';

const FOLLOW_UP_DAYS_BY_JURISDICTION: Record<TakedownJurisdiction, number> = {
  gdpr_eu: 30,
  uk_osa: 30,
  bipa_us: 14,
  platform_privacy: 7,
};

export function getFollowUpDaysForJurisdiction(jurisdiction: TakedownJurisdiction): number {
  return FOLLOW_UP_DAYS_BY_JURISDICTION[jurisdiction] ?? 14;
}

export function computeFollowUpDueDate(
  sentAtIso: string,
  jurisdiction: TakedownJurisdiction
): string {
  const baseMs = Date.parse(sentAtIso);
  const startMs = Number.isFinite(baseMs) ? baseMs : Date.now();
  const days = getFollowUpDaysForJurisdiction(jurisdiction);
  return new Date(startMs + days * 24 * 60 * 60 * 1000).toISOString();
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatIcsUtc(iso: string): string {
  const d = new Date(iso);
  const safe = Number.isFinite(d.getTime()) ? d : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${safe.getUTCFullYear()}${pad(safe.getUTCMonth() + 1)}${pad(safe.getUTCDate())}T${pad(
    safe.getUTCHours()
  )}${pad(safe.getUTCMinutes())}${pad(safe.getUTCSeconds())}Z`;
}

/**
 * Generates a standards-compliant RFC 5545 .ics calendar reminder for a takedown follow-up date.
 */
export function buildTakedownFollowUpIcs(takedownCase: TakedownCase): string {
  const dueIso =
    takedownCase.followUpDueAt ??
    computeFollowUpDueDate(takedownCase.sentAt ?? takedownCase.createdAt, takedownCase.jurisdiction);
  const startMs = Date.parse(dueIso);
  const endIso = new Date((Number.isFinite(startMs) ? startMs : Date.now()) + 30 * 60 * 1000).toISOString();
  const summary = `BlurBubble takedown follow-up: ${takedownCase.platformLabel}`;
  const description = [
    `Review response status for ${takedownCase.targetUrl}.`,
    `Basis: ${takedownCase.jurisdiction.toUpperCase()}`,
    `Reason: ${takedownCase.reason}`,
  ].join('\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BlurBubble//Privacy Takedown Tracker//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${takedownCase.id}@blurbubble.local`,
    `DTSTAMP:${formatIcsUtc(new Date().toISOString())}`,
    `DTSTART:${formatIcsUtc(dueIso)}`,
    `DTEND:${formatIcsUtc(endIso)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(summary)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export interface MultiFrameHashComparison {
  bestDistance: number;
  averageDistance: number;
  comparedPairs: number;
  bestRefIndex: number;
  bestCandIndex: number;
  classification: ReturnType<typeof classifyDHashMatch>;
}

/**
 * Compares two sets of 64-bit dHashes (e.g. reference clip vs. candidate clip frames).
 */
export function compareDHashSets(refHashes: string[], candHashes: string[]): MultiFrameHashComparison | null {
  if (refHashes.length === 0 || candHashes.length === 0) return null;
  let bestDistance = 64;
  let bestRefIndex = 0;
  let bestCandIndex = 0;
  let sum = 0;
  let count = 0;

  for (let r = 0; r < refHashes.length; r++) {
    for (let c = 0; c < candHashes.length; c++) {
      const dist = hammingDistanceHex64(refHashes[r], candHashes[c]);
      sum += dist;
      count += 1;
      if (dist < bestDistance) {
        bestDistance = dist;
        bestRefIndex = r;
        bestCandIndex = c;
      }
    }
  }

  return {
    bestDistance,
    averageDistance: Number((sum / Math.max(1, count)).toFixed(1)),
    comparedPairs: count,
    bestRefIndex,
    bestCandIndex,
    classification: classifyDHashMatch(bestDistance),
  };
}

/**
 * Browser-only helper sampling evenly spaced frames from a local video File into 64-bit dHashes.
 * Never uploads video bytes off-device.
 */
export async function computeVideoMultiFrameDHashes(
  file: File,
  sampleCount = 5
): Promise<string[]> {
  const safeCount = Math.max(1, Math.min(8, Math.floor(sampleCount)));
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Could not read local video file.'));
      video.src = url;
    });

    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0.2;
    const canvas = document.createElement('canvas');
    canvas.width = 9;
    canvas.height = 8;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    const hashes: string[] = [];
    for (let i = 0; i < safeCount; i++) {
      const targetSec = safeCount === 1 ? duration * 0.5 : (duration * (i + 0.5)) / safeCount;
      await new Promise<void>((resolve) => {
        const onSeeked = () => {
          video.removeEventListener('seeked', onSeeked);
          resolve();
        };
        video.addEventListener('seeked', onSeeked, { once: true });
        video.currentTime = Math.min(Math.max(0, targetSec), Math.max(0, duration - 0.05));
      });
      ctx.drawImage(video, 0, 0, 9, 8);
      const data = ctx.getImageData(0, 0, 9, 8).data;
      const gray: number[] = [];
      for (let p = 0; p < data.length; p += 4) {
        gray.push(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
      }
      hashes.push(computeDHashFromGrayscale9x8(gray));
    }
    return hashes;
  } finally {
    video.src = '';
    URL.revokeObjectURL(url);
  }
}
