/**
 * Multi-Person Persistent Track Identity & Local Opt-In Face Whitelist.
 * Zero biometric data leaves the browser: compact normalized descriptors live
 * strictly in localStorage with one-click deletion.
 */

export interface WhitelistedFaceEntry {
  id: string;
  label: string;
  createdAt: string;
  descriptorVector: number[];
  consentNote: string;
}

export interface TrackBoxInput {
  x: number; // center % (0..100)
  y: number; // center % (0..100)
  wPct: number;
  hPct: number;
  confidence?: number;
  descriptor?: number[];
}

export interface PersistentTrackSlot {
  trackId: string; // e.g., 'subject-a'
  label: string; // e.g., 'Subject A'
  x: number;
  y: number;
  wPct: number;
  hPct: number;
  missedFrames: number;
  descriptor?: number[];
  matchedWhitelistId?: string;
}

const WHITELIST_STORAGE_KEY = 'blurbubble_face_whitelist_v1';
const SUBJECT_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function formatSubjectLabel(slotIndex: number): string {
  const letter = SUBJECT_LETTERS[slotIndex % SUBJECT_LETTERS.length] ?? String(slotIndex + 1);
  return `Subject ${letter}`;
}

export function normalizeDescriptorVector(raw: number[]): number[] {
  let sumSq = 0;
  for (let i = 0; i < raw.length; i++) {
    const v = Number.isFinite(raw[i]) ? raw[i] : 0;
    sumSq += v * v;
  }
  const mag = Math.sqrt(sumSq);
  if (mag <= 1e-8) return raw.map(() => 0);
  return raw.map((v) => (Number.isFinite(v) ? v / mag : 0));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom <= 1e-8 ? 0 : dot / denom;
}

/**
 * Extracts a lightweight, privacy-safe 16-bin color/proportion descriptor from
 * an image or video canvas patch (never raw facial geometry stored server-side).
 */
export function buildCompactPatchDescriptor(
  source: CanvasImageSource,
  box: { x: number; y: number; wPct: number; hPct: number },
  sourceW: number,
  sourceH: number
): number[] {
  if (typeof document === 'undefined' || sourceW <= 0 || sourceH <= 0) {
    return normalizeDescriptorVector([box.wPct / 100, box.hPct / 100, 0.5, 0.5]);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 8;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return normalizeDescriptorVector([box.wPct / 100, box.hPct / 100, 0.5, 0.5]);

  const px = Math.max(0, ((box.x - box.wPct / 2) / 100) * sourceW);
  const py = Math.max(0, ((box.y - box.hPct / 2) / 100) * sourceH);
  const pw = Math.max(4, (box.wPct / 100) * sourceW);
  const ph = Math.max(4, (box.hPct / 100) * sourceH);

  try {
    ctx.drawImage(source, px, py, pw, ph, 0, 0, 8, 8);
    const data = ctx.getImageData(0, 0, 8, 8).data;
    // 4x4 grid luma + R-G/B-G chrominance summary (24 floats)
    const vec: number[] = [];
    for (let gy = 0; gy < 4; gy++) {
      for (let gx = 0; gx < 4; gx++) {
        let lumaSum = 0;
        let rgSum = 0;
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = 0; dx < 2; dx++) {
            const idx = ((gy * 2 + dy) * 8 + (gx * 2 + dx)) * 4;
            const r = data[idx] / 255;
            const g = data[idx + 1] / 255;
            const b = data[idx + 2] / 255;
            lumaSum += 0.299 * r + 0.587 * g + 0.114 * b;
            rgSum += r - g;
          }
        }
        vec.push(lumaSum / 4, rgSum / 4);
      }
    }
    return normalizeDescriptorVector(vec);
  } catch {
    return normalizeDescriptorVector([box.wPct / 100, box.hPct / 100, 0.5, 0.5]);
  }
}

export function matchWhitelistEntry(
  descriptor: number[] | undefined,
  entries: WhitelistedFaceEntry[],
  threshold = 0.92
): WhitelistedFaceEntry | null {
  if (!descriptor || descriptor.length === 0 || entries.length === 0) return null;
  let best: WhitelistedFaceEntry | null = null;
  let bestScore = threshold;
  for (const entry of entries) {
    const score = cosineSimilarity(descriptor, entry.descriptorVector);
    if (score >= bestScore) {
      bestScore = score;
      best = entry;
    }
  }
  return best;
}

export function readFaceWhitelist(): WhitelistedFaceEntry[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(WHITELIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is WhitelistedFaceEntry =>
        item &&
        typeof item.id === 'string' &&
        typeof item.label === 'string' &&
        Array.isArray(item.descriptorVector)
    );
  } catch {
    return [];
  }
}

export function saveFaceWhitelist(entries: WhitelistedFaceEntry[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(WHITELIST_STORAGE_KEY, JSON.stringify(entries.slice(0, 24)));
  } catch {
    // Ignore storage quota errors
  }
}

export function boxIoU(
  a: { x: number; y: number; wPct: number; hPct: number },
  b: { x: number; y: number; wPct: number; hPct: number }
): number {
  const ax1 = a.x - a.wPct / 2;
  const ay1 = a.y - a.hPct / 2;
  const ax2 = a.x + a.wPct / 2;
  const ay2 = a.y + a.hPct / 2;

  const bx1 = b.x - b.wPct / 2;
  const by1 = b.y - b.hPct / 2;
  const bx2 = b.x + b.wPct / 2;
  const by2 = b.y + b.hPct / 2;

  const ix1 = Math.max(ax1, bx1);
  const iy1 = Math.max(ay1, by1);
  const ix2 = Math.min(ax2, bx2);
  const iy2 = Math.min(ay2, by2);

  const iw = Math.max(0, ix2 - ix1);
  const ih = Math.max(0, iy2 - iy1);
  const inter = iw * ih;
  if (inter <= 0) return 0;
  const areaA = Math.max(1e-4, a.wPct * a.hPct);
  const areaB = Math.max(1e-4, b.wPct * b.hPct);
  return inter / (areaA + areaB - inter);
}

/**
 * Matches incoming detections against previous slots using combined IoU,
 * centroid proximity, and optional descriptor similarity so IDs stay stable
 * across motion and short frame dropouts.
 */
export function assignStableSubjectSlots(
  prevSlots: PersistentTrackSlot[],
  detections: TrackBoxInput[],
  opts: {
    maxMissedFrames?: number;
    smoothingAlpha?: number;
    whitelist?: WhitelistedFaceEntry[];
    nextSlotCounterRef: { current: number };
  }
): PersistentTrackSlot[] {
  const maxMissed = opts.maxMissedFrames ?? 18;
  const alpha = opts.smoothingAlpha ?? 0.34;
  const whitelist = opts.whitelist ?? [];

  const matchedPrev = new Set<number>();
  const matchedDet = new Set<number>();

  interface CandidatePair {
    pIdx: number;
    dIdx: number;
    score: number;
  }

  const pairs: CandidatePair[] = [];
  for (let pIdx = 0; pIdx < prevSlots.length; pIdx++) {
    const p = prevSlots[pIdx];
    for (let dIdx = 0; dIdx < detections.length; dIdx++) {
      const d = detections[dIdx];
      const iou = boxIoU(p, d);
      const dist = Math.hypot(p.x - d.x, p.y - d.y);
      const proxScore = Math.max(0, 1 - dist / 40);
      const descScore =
        p.descriptor && d.descriptor ? Math.max(0, cosineSimilarity(p.descriptor, d.descriptor)) : 0;
      const combined = iou * 0.55 + proxScore * 0.35 + descScore * 0.1;
      if (iou > 0.08 || dist < 26) {
        pairs.push({ pIdx, dIdx, score: combined });
      }
    }
  }

  pairs.sort((a, b) => b.score - a.score);

  const nextSlots: PersistentTrackSlot[] = [];

  for (const pair of pairs) {
    if (matchedPrev.has(pair.pIdx) || matchedDet.has(pair.dIdx)) continue;
    matchedPrev.add(pair.pIdx);
    matchedDet.add(pair.dIdx);

    const prev = prevSlots[pair.pIdx];
    const det = detections[pair.dIdx];
    const descriptor = det.descriptor ?? prev.descriptor;
    const wlMatch = matchWhitelistEntry(descriptor, whitelist);

    nextSlots.push({
      trackId: prev.trackId,
      label: prev.label,
      x: prev.x + (det.x - prev.x) * alpha,
      y: prev.y + (det.y - prev.y) * alpha,
      wPct: prev.wPct + (det.wPct - prev.wPct) * 0.25,
      hPct: prev.hPct + (det.hPct - prev.hPct) * 0.25,
      missedFrames: 0,
      descriptor,
      matchedWhitelistId: wlMatch?.id,
    });
  }

  // Retain unmatched previous slots briefly to prevent flicker on occlusion
  for (let pIdx = 0; pIdx < prevSlots.length; pIdx++) {
    if (matchedPrev.has(pIdx)) continue;
    const prev = prevSlots[pIdx];
    if (prev.missedFrames + 1 < maxMissed) {
      nextSlots.push({
        ...prev,
        missedFrames: prev.missedFrames + 1,
      });
    }
  }

  // Allocate new persistent slots for unmatched detections
  for (let dIdx = 0; dIdx < detections.length; dIdx++) {
    if (matchedDet.has(dIdx)) continue;
    const det = detections[dIdx];
    const slotIndex = opts.nextSlotCounterRef.current++;
    const label = formatSubjectLabel(slotIndex);
    const trackId = `subject-${slotIndex}`;
    const wlMatch = matchWhitelistEntry(det.descriptor, whitelist);

    nextSlots.push({
      trackId,
      label,
      x: det.x,
      y: det.y,
      wPct: det.wPct,
      hPct: det.hPct,
      missedFrames: 0,
      descriptor: det.descriptor,
      matchedWhitelistId: wlMatch?.id,
    });
  }

  nextSlots.sort((a, b) => a.label.localeCompare(b.label));
  return nextSlots.slice(0, 6);
}
