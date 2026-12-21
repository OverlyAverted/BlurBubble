import type { FaceDetector as MediaPipeFaceDetector } from '@mediapipe/tasks-vision';
import { getNextMonotonicVideoTimestamp, type VisionEngineKind } from './offlineVisionEngine';
import type { VisionExecutionDelegate } from './visionTelemetryProfiler';
import {
  assignStableSubjectSlots,
  buildCompactPatchDescriptor,
  type PersistentTrackSlot,
  type WhitelistedFaceEntry,
} from './multiPersonWhitelist';

export type LiveTrackMode = 'face' | 'body' | 'manual';

export interface TrackedCameraZone {
  id: string;
  label?: string;
  x: number; // 0..100 viewport %
  y: number; // 0..100 viewport %
  wPct: number; // width in viewport %
  hPct: number; // height in viewport %
  source: 'mediapipe' | 'face_api' | 'cluster_motion' | 'manual';
  confidence?: number;
  engine?: VisionEngineKind;
  delegate?: VisionExecutionDelegate;
  descriptor?: number[];
  matchedWhitelistId?: string;
}

export interface TrackerInternalState {
  prevLuma: Uint8Array | null;
  smoothed: TrackedCameraZone[];
  slots: PersistentTrackSlot[];
  nextSlotCounter: { current: number };
  missedFrames: number;
}

export function createTrackerInternalState(): TrackerInternalState {
  return {
    prevLuma: null,
    smoothed: [],
    slots: [],
    nextSlotCounter: { current: 0 },
    missedFrames: 0,
  };
}

function mapVideoPointToCoverViewport(
  cx: number,
  cy: number,
  videoW: number,
  videoH: number,
  viewportAspect: number
): { x: number; y: number } {
  const safeVW = Math.max(1, videoW);
  const safeVH = Math.max(1, videoH);
  const videoAspect = safeVW / safeVH;

  let pctX = (cx / safeVW) * 100;
  let pctY = (cy / safeVH) * 100;

  if (videoAspect > viewportAspect) {
    // Video is wider than viewport: left/right cropped
    const visibleFraction = viewportAspect / videoAspect;
    const cropMarginPct = ((1 - visibleFraction) / 2) * 100;
    pctX = ((pctX - cropMarginPct) / (visibleFraction * 100)) * 100;
  } else if (videoAspect < viewportAspect) {
    // Video is taller than viewport: top/bottom cropped
    const visibleFraction = videoAspect / viewportAspect;
    const cropMarginPct = ((1 - visibleFraction) / 2) * 100;
    pctY = ((pctY - cropMarginPct) / (visibleFraction * 100)) * 100;
  }

  return { x: pctX, y: pctY };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export async function trackLiveVideoSubjects(
  video: HTMLVideoElement,
  sampleCanvas: HTMLCanvasElement,
  trackerState: TrackerInternalState,
  opts: {
    mode: 'face' | 'body';
    isMirrored: boolean;
    viewportAspect?: number;
    faceDetector?: { detect: (el: HTMLVideoElement) => Promise<Array<{ boundingBox: DOMRectReadOnly }>> } | null;
    mediapipeDetector?: MediaPipeFaceDetector | null;
    mediapipeDelegate?: 'webgl2_gpu' | 'wasm_cpu';
    paddingMarginPct?: number;
    whitelist?: WhitelistedFaceEntry[];
  }
): Promise<TrackedCameraZone[]> {
  if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
    return trackerState.smoothed;
  }

  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const viewportAspect = opts.viewportAspect || 16 / 9;
  const padScale = 1 + clamp(opts.paddingMarginPct ?? 25, 0, 80) / 100;
  const detected: TrackedCameraZone[] = [];

  // Layer 0 (Tier 1): Self-hosted MediaPipe BlazeFace (cross-browser neural detection)
  if (opts.mediapipeDetector) {
    try {
      const ts = getNextMonotonicVideoTimestamp();
      const result = opts.mediapipeDetector.detectForVideo(video, ts);
      const mpFaces = (result.detections || []).filter((d) => Boolean(d.boundingBox));
      if (mpFaces.length > 0) {
        mpFaces.slice(0, 6).forEach((face, idx) => {
          const b = face.boundingBox!;
          const cx = b.originX + b.width / 2;
          const cy = opts.mode === 'body' ? b.originY + b.height * 1.65 : b.originY + b.height * 0.52;
          const mapped = mapVideoPointToCoverViewport(cx, cy, vw, vh, viewportAspect);
          const x = clamp(opts.isMirrored ? 100 - mapped.x : mapped.x, 8, 92);
          const y = clamp(mapped.y, 8, 90);

          const rawFaceWPct = (b.width / vw) * 100;
          const rawFaceHPct = (b.height / vh) * 100;
          const wPct =
            opts.mode === 'body'
              ? clamp(rawFaceWPct * 2.1 * padScale, 20, 48)
              : clamp(rawFaceWPct * 1.12 * padScale, 12, 42);
          const hPct =
            opts.mode === 'body'
              ? clamp(rawFaceHPct * 3.1 * padScale, 44, 86)
              : clamp(rawFaceHPct * 1.2 * padScale, 16, 56);

          detected.push({
            id: `track-${idx}`,
            x,
            y,
            wPct,
            hPct,
            source: 'mediapipe',
            confidence: face.categories?.[0]?.score ?? 0.85,
            engine: 'mediapipe_blazeface',
            delegate: opts.mediapipeDelegate ?? 'wasm_cpu',
          });
        });
      }
    } catch {
      // Fall through cleanly to Tier 2 / Tier 3
    }
  }

  // Layer 1 (Tier 2): Native browser FaceDetector API (Chromium hardware fast-path)
  if (detected.length === 0 && opts.faceDetector) {
    try {
      const faces = await opts.faceDetector.detect(video);
      if (Array.isArray(faces) && faces.length > 0) {
        faces.slice(0, 6).forEach((face, idx) => {
          const b = face.boundingBox;
          const cx = b.x + b.width / 2;
          const cy = opts.mode === 'body' ? b.y + b.height * 1.65 : b.y + b.height * 0.54;
          const mapped = mapVideoPointToCoverViewport(cx, cy, vw, vh, viewportAspect);
          const x = clamp(opts.isMirrored ? 100 - mapped.x : mapped.x, 10, 90);
          const y = clamp(mapped.y, 10, 88);

          const rawFaceWPct = (b.width / vw) * 100;
          const rawFaceHPct = (b.height / vh) * 100;
          const wPct =
            opts.mode === 'body'
              ? clamp(rawFaceWPct * 2.1 * padScale, 20, 48)
              : clamp(rawFaceWPct * 1.15 * padScale, 14, 42);
          const hPct =
            opts.mode === 'body'
              ? clamp(rawFaceHPct * 3.1 * padScale, 44, 86)
              : clamp(rawFaceHPct * 1.25 * padScale, 20, 56);

          detected.push({
            id: `track-${idx}`,
            x,
            y,
            wPct,
            hPct,
            source: 'face_api',
            confidence: 0.92,
            engine: 'native_face_detector',
            delegate: 'native_api',
          });
        });
      }
    } catch {
      // Fall through cleanly to local pixel/motion tracker
    }
  }

  // Layer 2: Fast On-Device Integral-Image HSL Skin + Motion Cluster Tracker
  // Runs in every browser (Safari, Firefox, Chrome, mobile) with zero external dependencies
  if (detected.length === 0) {
    const W = 48;
    const H = 36;
    if (sampleCanvas.width !== W || sampleCanvas.height !== H) {
      sampleCanvas.width = W;
      sampleCanvas.height = H;
    }
    const ctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(video, 0, 0, W, H);
      const data = ctx.getImageData(0, 0, W, H).data;
      const scoreGrid = new Uint8Array(W * H);
      const currLuma = new Uint8Array(W * H);

      for (let py = 0; py < H; py++) {
        for (let px = 0; px < W; px++) {
          const pIdx = py * W + px;
          const idx = pIdx * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];

          const luma = (r * 77 + g * 150 + b * 29) >> 8;
          currLuma[pIdx] = luma;

          const rf = r / 255;
          const gf = g / 255;
          const bf = b / 255;
          const maxVal = Math.max(rf, gf, bf);
          const minVal = Math.min(rf, gf, bf);
          let h = 0;
          let s = 0;
          const l = (maxVal + minVal) / 2;

          if (maxVal !== minVal) {
            const d = maxVal - minVal;
            s = l > 0.5 ? d / (2 - maxVal - minVal) : d / (maxVal + minVal);
            if (maxVal === rf) h = (gf - bf) / d + (gf < bf ? 6 : 0);
            else if (maxVal === gf) h = (bf - rf) / d + 2;
            else h = (rf - gf) / d + 4;
            h /= 6;
          }

          const isSkinRGB =
            r > 42 &&
            g > 28 &&
            b > 14 &&
            r - g > 6 &&
            r > g &&
            r > b &&
            Math.max(r, g, b) - Math.min(r, g, b) > 9;
          const isSkinHSL =
            ((h >= 0 && h <= 0.17) || (h >= 0.84 && h <= 1.0)) &&
            s >= 0.06 &&
            s <= 0.85 &&
            l >= 0.06 &&
            l <= 0.94;

          const motionDiff = trackerState.prevLuma
            ? Math.abs(luma - trackerState.prevLuma[pIdx])
            : 0;
          const isMovingForeground = motionDiff > 16;

          if (isSkinHSL || isSkinRGB) {
            scoreGrid[pIdx] = isMovingForeground ? 3 : 2;
          } else if (opts.mode === 'body' && isMovingForeground) {
            // In full-body mode, active foreground motion helps track clothed torso/limbs
            scoreGrid[pIdx] = 2;
          } else if (isMovingForeground) {
            scoreGrid[pIdx] = 1;
          } else {
            scoreGrid[pIdx] = 0;
          }
        }
      }

      trackerState.prevLuma = currLuma;

      // Summed-area table for fast sliding-window density detection
      const integral = new Int32Array(W * H);
      for (let py = 0; py < H; py++) {
        let rowSum = 0;
        for (let px = 0; px < W; px++) {
          rowSum += scoreGrid[py * W + px];
          integral[py * W + px] = rowSum + (py > 0 ? integral[(py - 1) * W + px] : 0);
        }
      }

      const winW = opts.mode === 'body' ? 18 : 14;
      const winH = opts.mode === 'body' ? 24 : 14;
      const minScore = opts.mode === 'body' ? 36 : 18;

      let bestScore = 0;
      let bestX = Math.floor((W - winW) / 2);
      let bestY = Math.floor((H - winH) / 2);

      for (let wy = 0; wy <= H - winH; wy++) {
        for (let wx = 0; wx <= W - winW; wx++) {
          const x2 = wx + winW - 1;
          const y2 = wy + winH - 1;
          let sum = integral[y2 * W + x2];
          if (wx > 0) sum -= integral[y2 * W + (wx - 1)];
          if (wy > 0) sum -= integral[(wy - 1) * W + x2];
          if (wx > 0 && wy > 0) sum += integral[(wy - 1) * W + (wx - 1)];

          if (sum > bestScore) {
            bestScore = sum;
            bestX = wx;
            bestY = wy;
          }
        }
      }

      if (bestScore >= minScore) {
        let sumX = 0;
        let sumY = 0;
        let weightSum = 0;
        for (let dy = 0; dy < winH; dy++) {
          for (let dx = 0; dx < winW; dx++) {
            const px = bestX + dx;
            const py = bestY + dy;
            const wgt = scoreGrid[py * W + px];
            if (wgt > 0) {
              sumX += px * wgt;
              sumY += py * wgt;
              weightSum += wgt;
            }
          }
        }

        if (weightSum > 0) {
          const rawX = sumX / weightSum;
          const rawY = sumY / weightSum + (opts.mode === 'body' ? 2.5 : 1.6);
          const mapped = mapVideoPointToCoverViewport(rawX, rawY, W, H, viewportAspect);
          const x = clamp(opts.isMirrored ? 100 - mapped.x : mapped.x, 12, 88);
          const y = clamp(mapped.y, 12, 88);

          const densityScale = clamp(weightSum / (opts.mode === 'body' ? 210 : 110), 0.75, 1.5);
          const wPct = opts.mode === 'body' ? clamp(28 * densityScale, 24, 40) : clamp(21 * densityScale, 17, 32);
          const hPct = opts.mode === 'body' ? clamp(62 * densityScale, 52, 82) : clamp(33 * densityScale, 26, 46);

          detected.push({
            id: 'track-0',
            x,
            y,
            wPct,
            hPct,
            source: 'cluster_motion',
          });
        }
      }
    }
  }

  // Smooth positions & maintain persistent Subject A/B/C track IDs across dropouts
  if (detected.length === 0) {
    trackerState.missedFrames += 1;
    if (trackerState.smoothed.length > 0 && trackerState.missedFrames < 25) {
      return trackerState.smoothed;
    }
    return trackerState.smoothed.length > 0
      ? trackerState.smoothed
      : [
          {
            id: 'subject-0',
            label: 'Subject A',
            x: 50,
            y: opts.mode === 'body' ? 54 : 42,
            wPct: opts.mode === 'body' ? 28 : 22,
            hPct: opts.mode === 'body' ? 62 : 34,
            source: 'cluster_motion',
          },
        ];
  }

  trackerState.missedFrames = 0;

  // Attach lightweight local patch descriptors when tracking live frames for whitelist matching
  const withDescriptors = detected.map((target) => ({
    ...target,
    descriptor: buildCompactPatchDescriptor(video, target, vw, vh),
  }));

  const persistentSlots = assignStableSubjectSlots(trackerState.slots, withDescriptors, {
    maxMissedFrames: 18,
    smoothingAlpha: 0.34,
    whitelist: opts.whitelist ?? [],
    nextSlotCounterRef: trackerState.nextSlotCounter,
  });

  trackerState.slots = persistentSlots;
  const nextSmoothed: TrackedCameraZone[] = persistentSlots.map((slot, idx) => {
    const det = withDescriptors[idx] ?? withDescriptors[0];
    return {
      id: slot.trackId,
      label: slot.label,
      x: slot.x,
      y: slot.y,
      wPct: slot.wPct,
      hPct: slot.hPct,
      source: det?.source ?? 'cluster_motion',
      confidence: det?.confidence,
      engine: det?.engine,
      delegate: det?.delegate,
      descriptor: slot.descriptor,
      matchedWhitelistId: slot.matchedWhitelistId,
    };
  });

  trackerState.smoothed = nextSmoothed;
  return nextSmoothed;
}
