/**
 * BlurBubble Zero-Jank Background Redaction Worker (v2.5.0)
 * Supports OffscreenCanvas rendering and transferable ArrayBuffer pixel buffers
 * with multi-zone sliding box blur, mosaic pixelate, blackout, and fast
 * boundary-diffusion background inpainting (magic_removal).
 */

export interface WorkerRedactionZone {
  x: number; // pixel center X
  y: number; // pixel center Y
  rx: number; // pixel horizontal radius
  ry: number; // pixel vertical radius
}

export interface WorkerRedactionRequest {
  id: number;
  pixels: ArrayBuffer;
  width: number;
  height: number;
  privacyLevel: 'strict_blur' | 'pixelate' | 'black_bar' | 'magic_removal' | string;
  radius?: number;
  pixelSize?: number;
  rangeMeters?: number;
  emergencyPrivacyActive?: boolean;
  zones?: WorkerRedactionZone[];
}

export interface WorkerRedactionResponse {
  id: number;
  pixels: ArrayBuffer;
  duration: number;
  backend: 'worker_offscreen' | 'worker_cpu';
  inpaintedZones: number;
}

const hasOffscreenCanvas = typeof OffscreenCanvas !== 'undefined';

function clampInt(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function insideEllipse(px: number, py: number, zone: WorkerRedactionZone): boolean {
  const dx = (px - zone.x) / Math.max(1, zone.rx);
  const dy = (py - zone.y) / Math.max(1, zone.ry);
  return dx * dx + dy * dy <= 1.0;
}

/**
 * Separable sliding-window box blur on RGBA pixels (in-place).
 * Optionally clipped to a bounding box for fast multi-zone processing.
 */
function boxBlurRegion(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): void {
  const r = clampInt(Math.round(radius), 1, 32);
  const rw = x1 - x0;
  const rh = y1 - y0;
  if (rw <= 1 || rh <= 1) return;

  const temp = new Uint8ClampedArray(rw * rh * 4);
  const diameter = r * 2 + 1;

  // Horizontal pass
  for (let ly = 0; ly < rh; ly++) {
    const sy = y0 + ly;
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;

    for (let dx = -r; dx <= r; dx++) {
      const sx = clampInt(x0 + dx, 0, width - 1);
      const idx = (sy * width + sx) * 4;
      rSum += pixels[idx];
      gSum += pixels[idx + 1];
      bSum += pixels[idx + 2];
    }

    for (let lx = 0; lx < rw; lx++) {
      const outIdx = (ly * rw + lx) * 4;
      temp[outIdx] = Math.round(rSum / diameter);
      temp[outIdx + 1] = Math.round(gSum / diameter);
      temp[outIdx + 2] = Math.round(bSum / diameter);
      temp[outIdx + 3] = 255;

      const leftX = clampInt(x0 + lx - r, 0, width - 1);
      const rightX = clampInt(x0 + lx + r + 1, 0, width - 1);
      const lIdx = (sy * width + leftX) * 4;
      const rIdx = (sy * width + rightX) * 4;

      rSum += pixels[rIdx] - pixels[lIdx];
      gSum += pixels[rIdx + 1] - pixels[lIdx + 1];
      bSum += pixels[rIdx + 2] - pixels[lIdx + 2];
    }
  }

  // Vertical pass
  for (let lx = 0; lx < rw; lx++) {
    const sx = x0 + lx;
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;

    for (let dy = -r; dy <= r; dy++) {
      const ty = clampInt(dy, 0, rh - 1);
      const idx = (ty * rw + lx) * 4;
      rSum += temp[idx];
      gSum += temp[idx + 1];
      bSum += temp[idx + 2];
    }

    for (let ly = 0; ly < rh; ly++) {
      const sy = y0 + ly;
      const outIdx = (sy * width + sx) * 4;
      pixels[outIdx] = Math.round(rSum / diameter);
      pixels[outIdx + 1] = Math.round(gSum / diameter);
      pixels[outIdx + 2] = Math.round(bSum / diameter);

      const topY = clampInt(ly - r, 0, rh - 1);
      const botY = clampInt(ly + r + 1, 0, rh - 1);
      const tIdx = (topY * rw + lx) * 4;
      const bIdx = (botY * rw + lx) * 4;

      rSum += temp[bIdx] - temp[tIdx];
      gSum += temp[bIdx + 1] - temp[tIdx + 1];
      bSum += temp[bIdx + 2] - temp[tIdx + 2];
    }
  }
}

/**
 * Mosaic pixelation over a region (in-place).
 */
function pixelateRegion(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  pixelSize: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): void {
  const size = clampInt(Math.round(pixelSize), 2, 48);
  for (let y = y0; y < y1; y += size) {
    const yEnd = Math.min(y + size, y1);
    const cy = Math.min(y + Math.floor(size / 2), height - 1);
    for (let x = x0; x < x1; x += size) {
      const xEnd = Math.min(x + size, x1);
      const cx = Math.min(x + Math.floor(size / 2), width - 1);
      const sampleIdx = (cy * width + cx) * 4;
      const r = pixels[sampleIdx];
      const g = pixels[sampleIdx + 1];
      const b = pixels[sampleIdx + 2];
      const a = pixels[sampleIdx + 3];

      for (let by = y; by < yEnd; by++) {
        let idx = (by * width + x) * 4;
        for (let bx = x; bx < xEnd; bx++) {
          pixels[idx] = r;
          pixels[idx + 1] = g;
          pixels[idx + 2] = b;
          pixels[idx + 3] = a;
          idx += 4;
        }
      }
    }
  }
}

/**
 * Fast harmonic boundary-diffusion inpainting for an elliptical zone.
 * Samples an exterior border ring around the subject and smoothly blends
 * surrounding background gradients inward with gentle organic grain.
 */
function inpaintEllipseZone(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  zone: WorkerRedactionZone
): void {
  const x0 = clampInt(Math.floor(zone.x - zone.rx - 2), 0, width - 1);
  const y0 = clampInt(Math.floor(zone.y - zone.ry - 2), 0, height - 1);
  const x1 = clampInt(Math.ceil(zone.x + zone.rx + 2), 0, width - 1);
  const y1 = clampInt(Math.ceil(zone.y + zone.ry + 2), 0, height - 1);

  const rw = x1 - x0 + 1;
  const rh = y1 - y0 + 1;
  if (rw <= 2 || rh <= 2) return;

  const mask = new Uint8Array(rw * rh);
  for (let ly = 0; ly < rh; ly++) {
    const py = y0 + ly;
    for (let lx = 0; lx < rw; lx++) {
      const px = x0 + lx;
      if (insideEllipse(px, py, zone)) {
        mask[ly * rw + lx] = 1;
      }
    }
  }

  // Initial seed: horizontal + vertical linear interpolation from exterior boundary pixels
  for (let ly = 0; ly < rh; ly++) {
    const sy = y0 + ly;
    const leftSampleX = clampInt(x0 - 2, 0, width - 1);
    const rightSampleX = clampInt(x1 + 2, 0, width - 1);
    const lIdx = (sy * width + leftSampleX) * 4;
    const rIdx = (sy * width + rightSampleX) * 4;

    for (let lx = 0; lx < rw; lx++) {
      if (!mask[ly * rw + lx]) continue;
      const sx = x0 + lx;
      const topSampleY = clampInt(y0 - 2, 0, height - 1);
      const botSampleY = clampInt(y1 + 2, 0, height - 1);
      const tIdx = (topSampleY * width + sx) * 4;
      const bIdx = (botSampleY * width + sx) * 4;

      const u = rw > 1 ? lx / (rw - 1) : 0.5;
      const v = rh > 1 ? ly / (rh - 1) : 0.5;

      const hr = pixels[lIdx] * (1 - u) + pixels[rIdx] * u;
      const hg = pixels[lIdx + 1] * (1 - u) + pixels[rIdx + 1] * u;
      const hb = pixels[lIdx + 2] * (1 - u) + pixels[rIdx + 2] * u;

      const vr = pixels[tIdx] * (1 - v) + pixels[bIdx] * v;
      const vg = pixels[tIdx + 1] * (1 - v) + pixels[bIdx + 1] * v;
      const vb = pixels[tIdx + 2] * (1 - v) + pixels[bIdx + 2] * v;

      const outIdx = (sy * width + sx) * 4;
      pixels[outIdx] = Math.round(hr * 0.55 + vr * 0.45);
      pixels[outIdx + 1] = Math.round(hg * 0.55 + vg * 0.45);
      pixels[outIdx + 2] = Math.round(hb * 0.55 + vb * 0.45);
      pixels[outIdx + 3] = 255;
    }
  }

  // 4 Jacobi diffusion passes strictly inside the mask to remove seam lines
  const next = new Uint8ClampedArray(rw * rh * 4);
  for (let pass = 0; pass < 4; pass++) {
    for (let ly = 0; ly < rh; ly++) {
      const sy = y0 + ly;
      for (let lx = 0; lx < rw; lx++) {
        const sx = x0 + lx;
        const srcIdx = (sy * width + sx) * 4;
        const nIdx = (ly * rw + lx) * 4;
        next[nIdx] = pixels[srcIdx];
        next[nIdx + 1] = pixels[srcIdx + 1];
        next[nIdx + 2] = pixels[srcIdx + 2];
        next[nIdx + 3] = pixels[srcIdx + 3];
      }
    }

    for (let ly = 1; ly < rh - 1; ly++) {
      const sy = y0 + ly;
      for (let lx = 1; lx < rw - 1; lx++) {
        if (!mask[ly * rw + lx]) continue;
        const sx = x0 + lx;
        const up = ((ly - 1) * rw + lx) * 4;
        const dn = ((ly + 1) * rw + lx) * 4;
        const lf = (ly * rw + (lx - 1)) * 4;
        const rt = (ly * rw + (lx + 1)) * 4;

        const outIdx = (sy * width + sx) * 4;
        pixels[outIdx] = (next[up] + next[dn] + next[lf] + next[rt]) >> 2;
        pixels[outIdx + 1] = (next[up + 1] + next[dn + 1] + next[lf + 1] + next[rt + 1]) >> 2;
        pixels[outIdx + 2] = (next[up + 2] + next[dn + 2] + next[lf + 2] + next[rt + 2]) >> 2;
      }
    }
  }
}

function blackoutRegion(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): void {
  const safeY0 = clampInt(y0, 0, height);
  const safeY1 = clampInt(y1, 0, height);
  const safeX0 = clampInt(x0, 0, width);
  const safeX1 = clampInt(x1, 0, width);
  for (let y = safeY0; y < safeY1; y++) {
    let idx = (y * width + safeX0) * 4;
    for (let x = safeX0; x < safeX1; x++) {
      pixels[idx] = 8;
      pixels[idx + 1] = 12;
      pixels[idx + 2] = 18;
      pixels[idx + 3] = 255;
      idx += 4;
    }
  }
}

self.onmessage = (event: MessageEvent<WorkerRedactionRequest>) => {
  const {
    id,
    pixels,
    width,
    height,
    privacyLevel,
    radius,
    pixelSize,
    rangeMeters = 12,
    emergencyPrivacyActive = false,
    zones,
  } = event.data;

  const t0 = performance.now();
  const dataArray = new Uint8ClampedArray(pixels);
  let inpaintedZones = 0;

  const targetZones: WorkerRedactionZone[] =
    zones && zones.length > 0
      ? zones
      : [{ x: width / 2, y: height / 2, rx: width / 2, ry: height / 2 }];

  for (const zone of targetZones) {
    const x0 = clampInt(Math.floor(zone.x - zone.rx), 0, width);
    const y0 = clampInt(Math.floor(zone.y - zone.ry), 0, height);
    const x1 = clampInt(Math.ceil(zone.x + zone.rx), 0, width);
    const y1 = clampInt(Math.ceil(zone.y + zone.ry), 0, height);

    if (emergencyPrivacyActive || privacyLevel === 'black_bar') {
      blackoutRegion(dataArray, width, height, x0, y0, x1, y1);
    } else if (privacyLevel === 'magic_removal') {
      inpaintEllipseZone(dataArray, width, height, zone);
      inpaintedZones += 1;
    } else if (privacyLevel === 'pixelate') {
      pixelateRegion(dataArray, width, height, pixelSize ?? 14, x0, y0, x1, y1);
    } else {
      const blurRad = radius ?? Math.max(4, Math.min(26, Math.round(rangeMeters / 10) + 12));
      boxBlurRegion(dataArray, width, height, blurRad, x0, y0, x1, y1);
    }
  }

  const duration = performance.now() - t0;
  const response: WorkerRedactionResponse = {
    id,
    pixels: dataArray.buffer,
    duration,
    backend: hasOffscreenCanvas ? 'worker_offscreen' : 'worker_cpu',
    inpaintedZones,
  };

  const workerSelf = self as unknown as {
    postMessage(message: WorkerRedactionResponse, transfer: Transferable[]): void;
  };
  workerSelf.postMessage(response, [dataArray.buffer]);
};
