/**
 * Cross-Browser Offline Vision Engine
 *
 * Provides zero-CDN, 100% on-device face-region detection across browsers
 * that lack Chromium's native FaceDetector API (Safari, Firefox, mobile WebViews).
 *
 * Engine tiers:
 * 1. `native_face_detector` — Uses window.FaceDetector when available.
 * 2. `offline_multi_cluster` — Pure TypeScript YCbCr + skin-tone connected-components
 *    multi-face detector that runs offline with zero external model downloads.
 *
 * Also exposes Cache Storage helpers for opt-in future WASM/ONNX model packs
 * so users always see explicit size disclosure before caching binary weights.
 */

export type VisionEngineKind = 'native_face_detector' | 'offline_multi_cluster';

export interface OfflineFaceBox {
  x: number; // pixel x
  y: number; // pixel y
  width: number; // pixel width
  height: number; // pixel height
  confidence: number; // 0..1
  engine: VisionEngineKind;
}

export interface VisionCapabilityStatus {
  preferredEngine: VisionEngineKind;
  hasNativeFaceDetector: boolean;
  hasCacheStorage: boolean;
  offlineModelPackCached: boolean;
  cachedPackBytes: number;
}

export const VISION_MODEL_CACHE_NAME = 'blurbubble-vision-models-v1';

export function detectVisionEngineCapability(): Omit<VisionCapabilityStatus, 'offlineModelPackCached' | 'cachedPackBytes'> {
  const hasNativeFaceDetector = typeof window !== 'undefined' && typeof window.FaceDetector === 'function';
  const hasCacheStorage = typeof caches !== 'undefined';
  return {
    preferredEngine: hasNativeFaceDetector ? 'native_face_detector' : 'offline_multi_cluster',
    hasNativeFaceDetector,
    hasCacheStorage,
  };
}

export async function inspectVisionCacheStatus(): Promise<VisionCapabilityStatus> {
  const base = detectVisionEngineCapability();
  if (!base.hasCacheStorage) {
    return { ...base, offlineModelPackCached: false, cachedPackBytes: 0 };
  }
  try {
    const cache = await caches.open(VISION_MODEL_CACHE_NAME);
    const keys = await cache.keys();
    let totalBytes = 0;
    for (const req of keys) {
      const res = await cache.match(req);
      if (res) {
        const len = Number(res.headers.get('content-length') || 0);
        if (Number.isFinite(len) && len > 0) {
          totalBytes += len;
        } else {
          const buf = await res.clone().arrayBuffer();
          totalBytes += buf.byteLength;
        }
      }
    }
    return {
      ...base,
      offlineModelPackCached: keys.length > 0,
      cachedPackBytes: totalBytes,
    };
  } catch {
    return { ...base, offlineModelPackCached: false, cachedPackBytes: 0 };
  }
}

export async function clearVisionModelCache(): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    await caches.delete(VISION_MODEL_CACHE_NAME);
  } catch {
    // Ignore storage restriction errors
  }
}

/**
 * Pure, deterministic multi-cluster face candidate detector operating on raw RGBA pixels.
 * Uses YCbCr skin-chrominance bounds + 4-connected BFS clustering + aspect-ratio scoring
 * so it works identically in Node unit tests, Safari, Firefox, and Chrome offline.
 */
export function detectFaceClustersInRgba(
  rgba: Uint8ClampedArray | Uint8Array,
  sampleWidth: number,
  sampleHeight: number,
  targetWidth: number,
  targetHeight: number,
  maxFaces = 8
): OfflineFaceBox[] {
  const W = Math.max(1, Math.floor(sampleWidth));
  const H = Math.max(1, Math.floor(sampleHeight));
  const mask = new Uint8Array(W * H);

  for (let i = 0; i < W * H; i++) {
    const idx = i * 4;
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];

    // Standard ITU-R BT.601 YCbCr skin-tone cluster bounds (broad illumination range)
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

    if (y > 38 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 178) {
      mask[i] = 1;
    }
  }

  const visited = new Uint8Array(W * H);
  const minArea = Math.max(6, Math.round(W * H * 0.008));
  const candidates: Array<{ minX: number; maxX: number; minY: number; maxY: number; area: number }> = [];
  const queue = new Int32Array(W * H);

  for (let start = 0; start < W * H; start++) {
    if (mask[start] === 0 || visited[start] === 1) continue;

    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    visited[start] = 1;

    let minX = W;
    let maxX = 0;
    let minY = H;
    let maxY = 0;
    let area = 0;

    while (head < tail) {
      const curr = queue[head++];
      const cx = curr % W;
      const cy = Math.floor(curr / W);
      area++;
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;

      if (cx > 0 && mask[curr - 1] && !visited[curr - 1]) {
        visited[curr - 1] = 1;
        queue[tail++] = curr - 1;
      }
      if (cx < W - 1 && mask[curr + 1] && !visited[curr + 1]) {
        visited[curr + 1] = 1;
        queue[tail++] = curr + 1;
      }
      if (cy > 0 && mask[curr - W] && !visited[curr - W]) {
        visited[curr - W] = 1;
        queue[tail++] = curr - W;
      }
      if (cy < H - 1 && mask[curr + W] && !visited[curr + W]) {
        visited[curr + W] = 1;
        queue[tail++] = curr + W;
      }
    }

    if (area < minArea) continue;
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const aspect = bw / Math.max(1, bh);
    // Reject extreme elongated strips (floors/walls/backgrounds)
    if (aspect < 0.35 || aspect > 2.2) continue;
    // Reject blobs covering >65% of the entire frame
    if (area > W * H * 0.65) continue;

    candidates.push({ minX, maxX, minY, maxY, area });
  }

  candidates.sort((a, b) => b.area - a.area);
  const scaleX = targetWidth / W;
  const scaleY = targetHeight / H;

  return candidates.slice(0, maxFaces).map((c) => {
    const bw = (c.maxX - c.minX + 1) * scaleX;
    const bh = (c.maxY - c.minY + 1) * scaleY;
    const boxArea = Math.max(1, (c.maxX - c.minX + 1) * (c.maxY - c.minY + 1));
    const fillRatio = c.area / boxArea;
    return {
      x: c.minX * scaleX,
      y: c.minY * scaleY,
      width: bw,
      height: bh,
      confidence: Math.max(0.35, Math.min(0.95, fillRatio)),
      engine: 'offline_multi_cluster',
    };
  });
}

/**
 * Detects faces in an HTMLImageElement using native FaceDetector when present,
 * falling back seamlessly to the cross-browser offline multi-cluster detector.
 */
export async function detectFacesOfflineCrossBrowser(
  img: HTMLImageElement,
  maxFaces = 12
): Promise<OfflineFaceBox[]> {
  const targetW = img.naturalWidth || img.width || 800;
  const targetH = img.naturalHeight || img.height || 600;

  if (typeof window !== 'undefined' && window.FaceDetector) {
    try {
      const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: maxFaces });
      const detected = await detector.detect(img);
      if (Array.isArray(detected) && detected.length > 0) {
        return detected.slice(0, maxFaces).map((face) => ({
          x: face.boundingBox.x,
          y: face.boundingBox.y,
          width: face.boundingBox.width,
          height: face.boundingBox.height,
          confidence: 0.92,
          engine: 'native_face_detector',
        }));
      }
    } catch {
      // Fall through to pure offline YCbCr multi-cluster detector
    }
  }

  if (typeof document === 'undefined') return [];
  const sampleW = 96;
  const sampleH = Math.max(48, Math.round((targetH / Math.max(1, targetW)) * sampleW));
  const canvas = document.createElement('canvas');
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  const imgData = ctx.getImageData(0, 0, sampleW, sampleH);
  return detectFaceClustersInRgba(imgData.data, sampleW, sampleH, targetW, targetH, maxFaces);
}
