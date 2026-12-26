/**
 * Experimental Anti-AI Pixel Cloak Utility (Client-Side)
 *
 * Applies subtle deterministic high-frequency luminance/chroma perturbation
 * designed to disrupt naive feature extractors and scraping heuristics while
 * remaining visually low-impact to human eyes.
 *
 * Honest caveat: lightweight browser-side pixel perturbation is NOT mathematically
 * immune to JPEG recompression, resizing, screenshots, or generative denoising.
 */

export interface CloakResult {
  cloaked: ImageData;
  diffPreview: ImageData;
  psnrDb: number;
  meanAbsDelta: number;
  amplitude: number;
}

function hashSeed(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return ((h >>> 0) / 0xffffffff) * 2 - 1; // [-1, 1]
}

function clampByte(n: number): number {
  if (n < 0) return 0;
  if (n > 255) return 255;
  return Math.round(n);
}

/**
 * Pure pixel-buffer processor usable in browsers and Node unit tests.
 */
export function applyAntiAiCloakToPixels(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  strengthPercent: number,
  seed = 1337,
): { cloaked: Uint8ClampedArray; diff: Uint8ClampedArray; psnrDb: number; meanAbsDelta: number; amplitude: number } {
  const clampedStrength = Math.max(0, Math.min(100, strengthPercent));
  const amplitude = Number(((clampedStrength / 100) * 14).toFixed(2)); // max ±14 LSB
  const cloaked = new Uint8ClampedArray(src.length);
  const diff = new Uint8ClampedArray(src.length);

  if (amplitude === 0) {
    cloaked.set(src);
    for (let i = 0; i < diff.length; i += 4) {
      diff[i] = 8;
      diff[i + 1] = 15;
      diff[i + 2] = 28;
      diff[i + 3] = 255;
    }
    return { cloaked, diff, psnrDb: 99.9, meanAbsDelta: 0, amplitude: 0 };
  }

  let sqErrSum = 0;
  let absSum = 0;
  let channelCount = 0;

  for (let y = 0; y < height; y++) {
    const waveY = Math.sin((y * Math.PI) / 4);
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const checker = ((x + y) & 1) === 0 ? 1 : -1;
      const waveX = Math.cos((x * Math.PI) / 3);
      const prng = hashSeed(x, y, seed);
      // Mix structured high-frequency carrier with pseudo-random jitter
      const deltaBase = (checker * 0.45 + waveX * waveY * 0.25 + prng * 0.3) * amplitude;

      // Slight cross-channel decorrelation disrupts RGB edge/embedding consistency
      const dr = deltaBase;
      const dg = -deltaBase * 0.65;
      const db = deltaBase * 0.85;

      const nr = clampByte(src[idx] + dr);
      const ng = clampByte(src[idx + 1] + dg);
      const nb = clampByte(src[idx + 2] + db);

      cloaked[idx] = nr;
      cloaked[idx + 1] = ng;
      cloaked[idx + 2] = nb;
      cloaked[idx + 3] = src[idx + 3];

      const er = nr - src[idx];
      const eg = ng - src[idx + 1];
      const eb = nb - src[idx + 2];

      sqErrSum += er * er + eg * eg + eb * eb;
      absSum += Math.abs(er) + Math.abs(eg) + Math.abs(eb);
      channelCount += 3;

      // 12x amplified difference map for honest human visual inspection
      diff[idx] = clampByte(Math.abs(er) * 12);
      diff[idx + 1] = clampByte(Math.abs(eg) * 16);
      diff[idx + 2] = clampByte(Math.abs(eb) * 12);
      diff[idx + 3] = 255;
    }
  }

  const mse = channelCount > 0 ? sqErrSum / channelCount : 0;
  const psnrDb = mse <= 0.0001 ? 99.9 : Number((10 * Math.log10((255 * 255) / mse)).toFixed(1));
  const meanAbsDelta = channelCount > 0 ? Number((absSum / channelCount).toFixed(2)) : 0;

  return { cloaked, diff, psnrDb, meanAbsDelta, amplitude };
}

export function applyAntiAiCloakImageData(
  source: ImageData,
  strengthPercent: number,
  seed = 1337,
): CloakResult {
  const res = applyAntiAiCloakToPixels(source.data, source.width, source.height, strengthPercent, seed);
  return {
    cloaked: new ImageData(new Uint8ClampedArray(res.cloaked), source.width, source.height),
    diffPreview: new ImageData(new Uint8ClampedArray(res.diff), source.width, source.height),
    psnrDb: res.psnrDb,
    meanAbsDelta: res.meanAbsDelta,
    amplitude: res.amplitude,
  };
}
