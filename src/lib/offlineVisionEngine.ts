/**
 * Unified 3-Tier Cross-Browser Offline Vision Engine
 *
 * Provides zero-CDN, 100% on-device face detection across Safari, Firefox, Chrome,
 * and mobile WebViews:
 *
 * Tier 1: `mediapipe_blazeface` — Self-hosted MediaPipe BlazeFace short-range model
 *         (WebGL2 GPU delegate with automatic XNNPACK WASM CPU fallback).
 *         Opt-in cached in Cache Storage (`blurbubble-vision-models-v1`) with SHA-256 verification.
 * Tier 2: `native_face_detector` — Chromium hardware FaceDetector API when present.
 * Tier 3: `offline_multi_cluster` — Pure TypeScript YCbCr connected-components fallback.
 */

import type { FaceDetector as MediaPipeFaceDetector } from '@mediapipe/tasks-vision';
import type { VisionExecutionDelegate } from './visionTelemetryProfiler';

export type VisionEngineKind =
  | 'mediapipe_blazeface'
  | 'native_face_detector'
  | 'offline_multi_cluster';

export type VisionTierPreference = 'auto' | VisionEngineKind;

export interface OfflineFaceBox {
  x: number; // pixel x
  y: number; // pixel y
  width: number; // pixel width
  height: number; // pixel height
  confidence: number; // 0..1
  engine: VisionEngineKind;
  delegate?: VisionExecutionDelegate;
}

export interface VisionModelAssetEntry {
  url: string;
  label: string;
  rawBytes: number;
  gzipBytes: number;
  sha256: string;
  contentType: string;
}

export interface VisionCapabilityStatus {
  preferredEngine: VisionEngineKind;
  hasNativeFaceDetector: boolean;
  hasCacheStorage: boolean;
  hasWebGl2: boolean;
  offlineModelPackCached: boolean;
  cachedPackBytes: number;
  verifiedAssetCount: number;
  totalAssetCount: number;
}

export interface VisionModelDownloadProgress {
  phase: 'downloading' | 'verifying' | 'initializing' | 'complete';
  loadedBytes: number;
  totalBytes: number;
  percent: number;
  currentFile: string;
}

export interface VisionDetectionResult {
  boxes: OfflineFaceBox[];
  engine: VisionEngineKind;
  delegate: VisionExecutionDelegate;
  detectMs: number;
  fallbackReason?: string;
}

export const VISION_MODEL_CACHE_NAME = 'blurbubble-vision-models-v1';
export const VISION_WASM_BASE_PATH = '/models/vision/wasm';
export const VISION_BLAZEFACE_MODEL_URL = '/models/vision/blaze_face_short_range.tflite';

export const VISION_MODEL_MANIFEST: readonly VisionModelAssetEntry[] = [
  {
    url: VISION_BLAZEFACE_MODEL_URL,
    label: 'BlazeFace Short-Range Model',
    rawBytes: 229746,
    gzipBytes: 199218,
    sha256: 'b4578f35940bf5a1a655214a1cce5cab13eba73c1297cd78e1a04c2380b0152f',
    contentType: 'application/octet-stream',
  },
  {
    url: `${VISION_WASM_BASE_PATH}/vision_wasm_internal.js`,
    label: 'MediaPipe Vision Loader',
    rawBytes: 345233,
    gzipBytes: 83769,
    sha256: '67b4ad679449712b3711f2979a580f893980e05e6ccec74c89149094387ed8b4',
    contentType: 'application/javascript',
  },
  {
    url: `${VISION_WASM_BASE_PATH}/vision_wasm_internal.wasm`,
    label: 'MediaPipe Vision WASM Runtime',
    rawBytes: 13793926,
    gzipBytes: 3845823,
    sha256: '19a52123f13011bc106556d5c40f5deda922e01220ebb9acca9b2c7292bd0122',
    contentType: 'application/wasm',
  },
] as const;

export const VISION_MODEL_TOTAL_RAW_BYTES = VISION_MODEL_MANIFEST.reduce((acc, a) => acc + a.rawBytes, 0);
export const VISION_MODEL_TOTAL_GZIP_BYTES = VISION_MODEL_MANIFEST.reduce((acc, a) => acc + a.gzipBytes, 0);

// Singleton detector cache per running mode to avoid repeated WASM initialization
let imageDetectorInstance: MediaPipeFaceDetector | null = null;
let imageDetectorDelegate: 'webgl2_gpu' | 'wasm_cpu' | null = null;
let imageDetectorMinConf = 0.5;

let videoDetectorInstance: MediaPipeFaceDetector | null = null;
let videoDetectorDelegate: 'webgl2_gpu' | 'wasm_cpu' | null = null;
let videoDetectorMinConf = 0.5;
let lastVideoTimestampMs = -1;

let gpuDisabledDueToContextLoss = false;

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function resolveVisionTierLabel(
  engine: VisionEngineKind,
  delegate?: VisionExecutionDelegate
): string {
  if (engine === 'mediapipe_blazeface') {
    if (delegate === 'webgl2_gpu') return 'BlazeFace · WebGL2';
    return 'BlazeFace · WASM CPU';
  }
  if (engine === 'native_face_detector') return 'Native FaceDetector';
  return 'Offline Cluster';
}

export function resolvePreferredEngine(
  preference: VisionTierPreference,
  availability: { modelCached: boolean; hasNativeFaceDetector: boolean }
): VisionEngineKind {
  if (preference === 'mediapipe_blazeface' && availability.modelCached) {
    return 'mediapipe_blazeface';
  }
  if (preference === 'native_face_detector' && availability.hasNativeFaceDetector) {
    return 'native_face_detector';
  }
  if (preference === 'offline_multi_cluster') {
    return 'offline_multi_cluster';
  }
  // Auto cascade: Tier 1 (cached BlazeFace) -> Tier 2 (Native FaceDetector) -> Tier 3 (Cluster)
  if (availability.modelCached) return 'mediapipe_blazeface';
  if (availability.hasNativeFaceDetector) return 'native_face_detector';
  return 'offline_multi_cluster';
}

export function hasWebGl2Support(): boolean {
  if (typeof document === 'undefined' || gpuDisabledDueToContextLoss) return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function detectVisionEngineCapability(): Omit<
  VisionCapabilityStatus,
  'offlineModelPackCached' | 'cachedPackBytes' | 'verifiedAssetCount'
> {
  const hasNativeFaceDetector =
    typeof window !== 'undefined' && typeof window.FaceDetector === 'function';
  const hasCacheStorage = typeof caches !== 'undefined';
  const hasWebGl2 = hasWebGl2Support();
  return {
    preferredEngine: hasNativeFaceDetector ? 'native_face_detector' : 'offline_multi_cluster',
    hasNativeFaceDetector,
    hasCacheStorage,
    hasWebGl2,
    totalAssetCount: VISION_MODEL_MANIFEST.length,
  };
}

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto SubtleCrypto is unavailable for model integrity verification.');
  }
  const digest = await subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function inspectVisionCacheStatus(): Promise<VisionCapabilityStatus> {
  const base = detectVisionEngineCapability();
  if (!base.hasCacheStorage) {
    return {
      ...base,
      offlineModelPackCached: false,
      cachedPackBytes: 0,
      verifiedAssetCount: 0,
    };
  }
  try {
    const cache = await caches.open(VISION_MODEL_CACHE_NAME);
    let totalBytes = 0;
    let verifiedAssetCount = 0;

    for (const entry of VISION_MODEL_MANIFEST) {
      const res = await cache.match(entry.url);
      if (res) {
        const lenHeader = Number(res.headers.get('content-length') || 0);
        if (Number.isFinite(lenHeader) && lenHeader > 0) {
          totalBytes += lenHeader;
        } else {
          const buf = await res.clone().arrayBuffer();
          totalBytes += buf.byteLength;
        }
        verifiedAssetCount += 1;
      }
    }

    const offlineModelPackCached = verifiedAssetCount === VISION_MODEL_MANIFEST.length;
    return {
      ...base,
      preferredEngine: offlineModelPackCached
        ? 'mediapipe_blazeface'
        : base.preferredEngine,
      offlineModelPackCached,
      cachedPackBytes: totalBytes,
      verifiedAssetCount,
    };
  } catch {
    return {
      ...base,
      offlineModelPackCached: false,
      cachedPackBytes: 0,
      verifiedAssetCount: 0,
    };
  }
}

export async function downloadAndCacheVisionModelPack(
  onProgress?: (progress: VisionModelDownloadProgress) => void,
  signal?: AbortSignal
): Promise<VisionCapabilityStatus> {
  if (typeof caches === 'undefined') {
    throw new Error('Cache Storage API is not supported in this browser.');
  }

  const cache = await caches.open(VISION_MODEL_CACHE_NAME);
  let loadedAcrossAll = 0;

  for (const entry of VISION_MODEL_MANIFEST) {
    if (signal?.aborted) {
      throw new DOMException('Download cancelled', 'AbortError');
    }

    const response = await fetch(entry.url, {
      credentials: 'same-origin',
      signal,
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch ${entry.label} (HTTP ${response.status}).`);
    }

    let fullBuffer: ArrayBuffer;
    if (response.body && typeof response.body.getReader === 'function') {
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          const totalLoaded = Math.min(VISION_MODEL_TOTAL_RAW_BYTES, loadedAcrossAll + received);
          onProgress?.({
            phase: 'downloading',
            loadedBytes: totalLoaded,
            totalBytes: VISION_MODEL_TOTAL_RAW_BYTES,
            percent: Math.min(92, Math.round((totalLoaded / VISION_MODEL_TOTAL_RAW_BYTES) * 90)),
            currentFile: entry.label,
          });
        }
      }

      const merged = new Uint8Array(received);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
      }
      fullBuffer = merged.buffer;
      loadedAcrossAll += received;
    } else {
      fullBuffer = await response.arrayBuffer();
      loadedAcrossAll += fullBuffer.byteLength;
      onProgress?.({
        phase: 'downloading',
        loadedBytes: Math.min(VISION_MODEL_TOTAL_RAW_BYTES, loadedAcrossAll),
        totalBytes: VISION_MODEL_TOTAL_RAW_BYTES,
        percent: Math.min(92, Math.round((loadedAcrossAll / VISION_MODEL_TOTAL_RAW_BYTES) * 90)),
        currentFile: entry.label,
      });
    }

    onProgress?.({
      phase: 'verifying',
      loadedBytes: Math.min(VISION_MODEL_TOTAL_RAW_BYTES, loadedAcrossAll),
      totalBytes: VISION_MODEL_TOTAL_RAW_BYTES,
      percent: 94,
      currentFile: `Verifying ${entry.label}...`,
    });

    const hashHex = await computeSha256Hex(fullBuffer);
    if (hashHex !== entry.sha256) {
      await cache.delete(entry.url);
      throw new Error(`Integrity check failed for ${entry.label}. Try resetting the model cache.`);
    }

    const headers = new Headers();
    headers.set('Content-Type', entry.contentType);
    headers.set('Content-Length', String(fullBuffer.byteLength));
    headers.set('X-BlurBubble-SHA256', hashHex);
    await cache.put(entry.url, new Response(fullBuffer, { status: 200, headers }));
  }

  onProgress?.({
    phase: 'complete',
    loadedBytes: VISION_MODEL_TOTAL_RAW_BYTES,
    totalBytes: VISION_MODEL_TOTAL_RAW_BYTES,
    percent: 100,
    currentFile: 'Offline AI model pack ready',
  });

  return inspectVisionCacheStatus();
}

export function disposeMediaPipeDetectors(): void {
  try {
    imageDetectorInstance?.close();
  } catch {
    // Ignore close errors during teardown
  }
  try {
    videoDetectorInstance?.close();
  } catch {
    // Ignore close errors during teardown
  }
  imageDetectorInstance = null;
  imageDetectorDelegate = null;
  videoDetectorInstance = null;
  videoDetectorDelegate = null;
  lastVideoTimestampMs = -1;
}

export async function clearVisionModelCache(): Promise<void> {
  disposeMediaPipeDetectors();
  gpuDisabledDueToContextLoss = false;
  if (typeof caches === 'undefined') return;
  try {
    await caches.delete(VISION_MODEL_CACHE_NAME);
  } catch {
    // Ignore storage restriction errors
  }
}

export function notifyVisionWebGlContextLost(): void {
  gpuDisabledDueToContextLoss = true;
  disposeMediaPipeDetectors();
}

async function loadCachedModelBuffer(): Promise<ArrayBuffer | undefined> {
  if (typeof caches === 'undefined') return undefined;
  try {
    const cache = await caches.open(VISION_MODEL_CACHE_NAME);
    const match = await cache.match(VISION_BLAZEFACE_MODEL_URL);
    if (match) {
      return await match.arrayBuffer();
    }
  } catch {
    // Fall back to direct same-origin path
  }
  return undefined;
}

export async function getMediaPipeFaceDetector(
  runningMode: 'IMAGE' | 'VIDEO',
  minDetectionConfidence = 0.5
): Promise<{
  detector: MediaPipeFaceDetector;
  delegate: 'webgl2_gpu' | 'wasm_cpu';
  fallbackReason?: string;
}> {
  const safeConf = Math.max(0.15, Math.min(0.95, minDetectionConfidence));

  if (runningMode === 'IMAGE' && imageDetectorInstance && imageDetectorDelegate) {
    if (Math.abs(imageDetectorMinConf - safeConf) > 0.02) {
      await imageDetectorInstance.setOptions({ minDetectionConfidence: safeConf });
      imageDetectorMinConf = safeConf;
    }
    return { detector: imageDetectorInstance, delegate: imageDetectorDelegate };
  }

  if (runningMode === 'VIDEO' && videoDetectorInstance && videoDetectorDelegate) {
    if (Math.abs(videoDetectorMinConf - safeConf) > 0.02) {
      await videoDetectorInstance.setOptions({ minDetectionConfidence: safeConf });
      videoDetectorMinConf = safeConf;
    }
    return { detector: videoDetectorInstance, delegate: videoDetectorDelegate };
  }

  const visionModule = await import('@mediapipe/tasks-vision');
  const { FilesetResolver, FaceDetector } = visionModule;

  // Serve WASM loader and binary strictly from local same-origin path
  const wasmFileset = await FilesetResolver.forVisionTasks(VISION_WASM_BASE_PATH);
  const modelBuffer = await loadCachedModelBuffer();
  const modelAssetOption = modelBuffer
    ? { modelAssetBuffer: new Uint8Array(modelBuffer) }
    : { modelAssetPath: VISION_BLAZEFACE_MODEL_URL };

  const tryDelegate = async (delegate: 'GPU' | 'CPU'): Promise<MediaPipeFaceDetector> => {
    return FaceDetector.createFromOptions(wasmFileset, {
      baseOptions: {
        ...modelAssetOption,
        delegate,
      },
      runningMode,
      minDetectionConfidence: safeConf,
      minSuppressionThreshold: 0.3,
    });
  };

  let detector: MediaPipeFaceDetector;
  let activeDelegate: 'webgl2_gpu' | 'wasm_cpu' = 'wasm_cpu';
  let fallbackReason: string | undefined;

  if (hasWebGl2Support()) {
    try {
      detector = await tryDelegate('GPU');
      activeDelegate = 'webgl2_gpu';
    } catch {
      fallbackReason = 'WebGL2 GPU delegate unavailable — fell back to XNNPACK WASM CPU.';
      detector = await tryDelegate('CPU');
      activeDelegate = 'wasm_cpu';
    }
  } else {
    fallbackReason = 'WebGL2 disabled or context lost — running on XNNPACK WASM CPU.';
    detector = await tryDelegate('CPU');
    activeDelegate = 'wasm_cpu';
  }

  if (runningMode === 'IMAGE') {
    imageDetectorInstance = detector;
    imageDetectorDelegate = activeDelegate;
    imageDetectorMinConf = safeConf;
  } else {
    videoDetectorInstance = detector;
    videoDetectorDelegate = activeDelegate;
    videoDetectorMinConf = safeConf;
    lastVideoTimestampMs = -1;
  }

  return { detector, delegate: activeDelegate, fallbackReason };
}

export function getNextMonotonicVideoTimestamp(nowMs?: number): number {
  const candidate = Math.round(nowMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  const next = candidate <= lastVideoTimestampMs ? lastVideoTimestampMs + 1 : candidate;
  lastVideoTimestampMs = next;
  return next;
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
    if (aspect < 0.35 || aspect > 2.2) continue;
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
      delegate: 'ts_heuristic',
    };
  });
}

/**
 * Runs the unified 3-tier detection cascade on a still image, returning boxes,
 * active engine/delegate, and exact detection latency.
 */
export async function detectFacesWithTelemetry(
  img: HTMLImageElement,
  options: {
    maxFaces?: number;
    minConfidence?: number;
    preference?: VisionTierPreference;
  } = {}
): Promise<VisionDetectionResult> {
  const maxFaces = options.maxFaces ?? 12;
  const minConfidence = options.minConfidence ?? 0.5;
  const preference = options.preference ?? 'auto';
  const targetW = img.naturalWidth || img.width || 800;
  const targetH = img.naturalHeight || img.height || 600;
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  let fallbackReason: string | undefined;

  // Tier 1: Self-hosted MediaPipe BlazeFace (if preferred or cached in Cache Storage)
  if (preference === 'auto' || preference === 'mediapipe_blazeface') {
    const status = await inspectVisionCacheStatus();
    if (status.offlineModelPackCached) {
      try {
        const { detector, delegate, fallbackReason: delReason } = await getMediaPipeFaceDetector(
          'IMAGE',
          minConfidence
        );
        if (delReason) fallbackReason = delReason;
        const detectStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const result = detector.detect(img);
        const detectMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - detectStart;

        const boxes: OfflineFaceBox[] = (result.detections || [])
          .filter((d) => Boolean(d.boundingBox))
          .slice(0, maxFaces)
          .map((d) => {
            const b = d.boundingBox!;
            const score = d.categories?.[0]?.score ?? 0.75;
            return {
              x: b.originX,
              y: b.originY,
              width: b.width,
              height: b.height,
              confidence: Math.max(0, Math.min(1, score)),
              engine: 'mediapipe_blazeface',
              delegate,
            };
          });

        return {
          boxes,
          engine: 'mediapipe_blazeface',
          delegate,
          detectMs: Math.max(0.1, detectMs),
          fallbackReason,
        };
      } catch (err) {
        fallbackReason =
          err instanceof Error
            ? `BlazeFace init failed (${err.message}) — stepped down to fallback.`
            : 'BlazeFace unavailable — stepped down to fallback.';
      }
    } else if (preference === 'mediapipe_blazeface') {
      fallbackReason = 'Offline AI model pack not cached yet — using fallback detector.';
    }
  }

  // Tier 2: Chromium Native FaceDetector API
  if (
    (preference === 'auto' || preference === 'native_face_detector' || preference === 'mediapipe_blazeface') &&
    typeof window !== 'undefined' &&
    window.FaceDetector
  ) {
    try {
      const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: maxFaces });
      const detectStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const detected = await detector.detect(img);
      const detectMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - detectStart;
      if (Array.isArray(detected) && detected.length > 0) {
        return {
          boxes: detected.slice(0, maxFaces).map((face) => ({
            x: face.boundingBox.x,
            y: face.boundingBox.y,
            width: face.boundingBox.width,
            height: face.boundingBox.height,
            confidence: 0.92,
            engine: 'native_face_detector',
            delegate: 'native_api',
          })),
          engine: 'native_face_detector',
          delegate: 'native_api',
          detectMs: Math.max(0.1, detectMs),
          fallbackReason,
        };
      }
    } catch {
      fallbackReason = fallbackReason || 'Native FaceDetector error — using offline multi-cluster detector.';
    }
  }

  // Tier 3: Pure-TS Offline Multi-Cluster Detector
  if (typeof document === 'undefined') {
    return {
      boxes: [],
      engine: 'offline_multi_cluster',
      delegate: 'ts_heuristic',
      detectMs: 0,
      fallbackReason,
    };
  }
  const sampleW = 96;
  const sampleH = Math.max(48, Math.round((targetH / Math.max(1, targetW)) * sampleW));
  const canvas = document.createElement('canvas');
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      boxes: [],
      engine: 'offline_multi_cluster',
      delegate: 'ts_heuristic',
      detectMs: 0,
      fallbackReason,
    };
  }
  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  const imgData = ctx.getImageData(0, 0, sampleW, sampleH);
  const boxes = detectFaceClustersInRgba(imgData.data, sampleW, sampleH, targetW, targetH, maxFaces);
  const detectMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;

  return {
    boxes,
    engine: 'offline_multi_cluster',
    delegate: 'ts_heuristic',
    detectMs: Math.max(0.1, detectMs),
    fallbackReason,
  };
}

/**
 * Backwards-compatible convenience helper returning detected face boxes directly.
 */
export async function detectFacesOfflineCrossBrowser(
  img: HTMLImageElement,
  maxFaces = 12
): Promise<OfflineFaceBox[]> {
  const res = await detectFacesWithTelemetry(img, { maxFaces });
  return res.boxes;
}
