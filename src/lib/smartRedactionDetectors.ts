import type { RedactionZone } from './redactedMediaExport';

export interface SmartDetectionResult {
  zones: RedactionZone[];
  plateCount: number;
  textBandCount: number;
}

export interface PerceptualHashComparison {
  hammingDistance: number;
  similarityPercent: number;
  isSameScene: boolean;
}

export interface VoiceDefenseProfile {
  id: 'natural_cloak' | 'speaker_id_breaker' | 'studio_mask';
  label: string;
  pitchSemitones: number;
  formantShift: number;
  noiseFloorDb: number;
  description: string;
}

export const VOICE_DEFENSE_PROFILES: readonly VoiceDefenseProfile[] = [
  {
    id: 'natural_cloak',
    label: 'Natural Cloak',
    pitchSemitones: -4,
    formantShift: 0.88,
    noiseFloorDb: -54,
    description: 'Subtle pitch shift + gentle band shaping for everyday clips.',
  },
  {
    id: 'speaker_id_breaker',
    label: 'Speaker-ID Breaker',
    pitchSemitones: 6,
    formantShift: 1.24,
    noiseFloorDb: -46,
    description: 'Aggressive formant warper designed to reduce automated voice-match confidence.',
  },
  {
    id: 'studio_mask',
    label: 'Broadcast Mask',
    pitchSemitones: -7,
    formantShift: 0.78,
    noiseFloorDb: -40,
    description: 'Deep anonymization preset with bandpass limiting for sensitive interviews.',
  },
] as const;

export function getGrayscaleBuffer(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): Float32Array {
  const out = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    out[i] = rgba[o] * 0.299 + rgba[o + 1] * 0.587 + rgba[o + 2] * 0.114;
  }
  return out;
}

/**
 * Computes a deterministic 64-bit perceptual difference hash (dHash) over a 9x8 grayscale grid.
 * Allows proving a redacted export originated from the same scene without sharing original pixels.
 */
export function computeDHashFromRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): string {
  const gridW = 9;
  const gridH = 8;
  const lumas = new Float32Array(gridW * gridH);

  for (let gy = 0; gy < gridH; gy++) {
    const y0 = Math.floor((gy * height) / gridH);
    const y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * height) / gridH));
    for (let gx = 0; gx < gridW; gx++) {
      const x0 = Math.floor((gx * width) / gridW);
      const x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * width) / gridW));
      let sum = 0;
      let count = 0;
      for (let y = y0; y < y1 && y < height; y++) {
        for (let x = x0; x < x1 && x < width; x++) {
          const o = (y * width + x) * 4;
          sum += rgba[o] * 0.299 + rgba[o + 1] * 0.587 + rgba[o + 2] * 0.114;
          count++;
        }
      }
      lumas[gy * gridW + gx] = count > 0 ? sum / count : 0;
    }
  }

  let hex = '';
  for (let row = 0; row < gridH; row++) {
    let byte = 0;
    for (let col = 0; col < 8; col++) {
      const left = lumas[row * gridW + col];
      const right = lumas[row * gridW + col + 1];
      byte = (byte << 1) | (left > right ? 1 : 0);
    }
    hex += byte.toString(16).padStart(2, '0');
  }
  return hex;
}

const POPCOUNT_NIBBLE = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];

export function comparePerceptualHashes(
  hashA: string,
  hashB: string
): PerceptualHashComparison {
  const a = hashA.trim().toLowerCase();
  const b = hashB.trim().toLowerCase();
  if (!/^[0-9a-f]{16}$/.test(a) || !/^[0-9a-f]{16}$/.test(b)) {
    return { hammingDistance: 64, similarityPercent: 0, isSameScene: false };
  }

  let dist = 0;
  for (let i = 0; i < 16; i++) {
    const xor = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    dist += POPCOUNT_NIBBLE[xor];
  }
  const similarityPercent = Math.round(((64 - dist) / 64) * 100);
  return {
    hammingDistance: dist,
    similarityPercent,
    isSameScene: dist <= 14,
  };
}

/**
 * Pure on-device heuristic detector locating horizontal high-contrast character bands
 * typical of license plates, ID cards, receipts, and screen text overlays.
 * Works 100% offline with zero external model downloads or network calls.
 */
export function detectPlateAndTextZonesFromRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): SmartDetectionResult {
  if (width < 24 || height < 24) {
    return { zones: [], plateCount: 0, textBandCount: 0 };
  }

  const gray = getGrayscaleBuffer(rgba, width, height);
  const cols = Math.min(32, Math.max(12, Math.floor(width / 10)));
  const rows = Math.min(24, Math.max(10, Math.floor(height / 10)));
  const cellW = width / cols;
  const cellH = height / rows;

  const activeCells = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    const yStart = Math.floor(r * cellH);
    const yEnd = Math.min(height, Math.floor((r + 1) * cellH));
    for (let c = 0; c < cols; c++) {
      const xStart = Math.floor(c * cellW);
      const xEnd = Math.min(width - 1, Math.floor((c + 1) * cellW));
      let strongEdges = 0;
      let samples = 0;
      let sum = 0;
      for (let y = yStart; y < yEnd; y++) {
        for (let x = xStart; x < xEnd; x++) {
          const idx = y * width + x;
          const v = gray[idx];
          sum += v;
          if (Math.abs(v - gray[idx + 1]) > 36) strongEdges++;
          samples++;
        }
      }
      if (samples === 0) continue;
      const edgeDensity = strongEdges / samples;
      const meanLuma = sum / samples;
      // License plates and document text combine high horizontal edge density with bright/mid contrast
      if (edgeDensity >= 0.14 && meanLuma >= 65) {
        activeCells[r * cols + c] = 1;
      }
    }
  }

  const visited = new Uint8Array(cols * rows);
  const candidates: Array<{
    minC: number;
    maxC: number;
    minR: number;
    maxR: number;
    area: number;
  }> = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const startIdx = r * cols + c;
      if (!activeCells[startIdx] || visited[startIdx]) continue;
      const stack: Array<[number, number]> = [[r, c]];
      visited[startIdx] = 1;
      let minC = c;
      let maxC = c;
      let minR = r;
      let maxR = r;
      let area = 0;
      while (stack.length > 0) {
        const [cr, cc] = stack.pop()!;
        area++;
        if (cc < minC) minC = cc;
        if (cc > maxC) maxC = cc;
        if (cr < minR) minR = cr;
        if (cr > maxR) maxR = cr;
        for (const [dr, dc] of [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
        ]) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const nIdx = nr * cols + nc;
          if (activeCells[nIdx] && !visited[nIdx]) {
            visited[nIdx] = 1;
            stack.push([nr, nc]);
          }
        }
      }
      if (area >= 2 && area <= Math.floor(cols * rows * 0.25)) {
        candidates.push({ minC, maxC, minR, maxR, area });
      }
    }
  }

  const zones: RedactionZone[] = [];
  let plateCount = 0;
  let textBandCount = 0;
  const now = Date.now();

  candidates
    .sort((a, b) => b.area - a.area)
    .slice(0, 6)
    .forEach((box, idx) => {
      const pxW = (box.maxC - box.minC + 1) * cellW;
      const pxH = (box.maxR - box.minR + 1) * cellH;
      const aspect = pxW / Math.max(1, pxH);
      if (aspect < 1.3 || aspect > 10) return;

      const isPlate = aspect >= 2.0 && aspect <= 5.5 && pxH <= height * 0.24;
      const label = isPlate ? `Plate ${++plateCount}` : `Text ${++textBandCount}`;

      zones.push({
        id: `smart-${isPlate ? 'plate' : 'text'}-${now}-${idx}`,
        xPercent: ((box.minC + box.maxC + 1) / 2 / cols) * 100,
        yPercent: ((box.minR + box.maxR + 1) / 2 / rows) * 100,
        rxPercent: Math.max(5, Math.min(40, ((box.maxC - box.minC + 1) / 2 / cols) * 100 * 1.15)),
        ryPercent: Math.max(4, Math.min(25, ((box.maxR - box.minR + 1) / 2 / rows) * 100 * 1.2)),
        label,
      });
    });

  return { zones, plateCount, textBandCount };
}

export function detectZonesAndHashFromImage(
  source: HTMLImageElement | HTMLCanvasElement
): SmartDetectionResult & { dHash: string } {
  const sampleW = 320;
  const natW = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const natH = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
  const sampleH = Math.max(48, Math.round((Math.max(1, natH) / Math.max(1, natW)) * sampleW));

  const canvas = document.createElement('canvas');
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { zones: [], plateCount: 0, textBandCount: 0, dHash: '' };
  }
  ctx.drawImage(source, 0, 0, sampleW, sampleH);
  const imageData = ctx.getImageData(0, 0, sampleW, sampleH);
  const detection = detectPlateAndTextZonesFromRgba(imageData.data, sampleW, sampleH);
  const dHash = computeDHashFromRgba(imageData.data, sampleW, sampleH);
  return { ...detection, dHash };
}

export function computeDHashFromCanvas(canvas: HTMLCanvasElement): string {
  const sampleW = 144;
  const sampleH = Math.max(32, Math.round((Math.max(1, canvas.height) / Math.max(1, canvas.width)) * sampleW));
  const tmp = document.createElement('canvas');
  tmp.width = sampleW;
  tmp.height = sampleH;
  const ctx = tmp.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(canvas, 0, 0, sampleW, sampleH);
  const img = ctx.getImageData(0, 0, sampleW, sampleH);
  return computeDHashFromRgba(img.data, sampleW, sampleH);
}
