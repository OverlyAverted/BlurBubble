import {
  Camera,
  CheckCircle2,
  Download,
  ImagePlus,
  Plus,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { FaceDetector as MediaPipeFaceDetector } from '@mediapipe/tasks-vision';
import {
  createTrackerInternalState,
  LiveTrackMode,
  TrackedCameraZone,
  trackLiveVideoSubjects,
} from '../../lib/liveVisionTracker';
import {
  clearVisionModelCache,
  detectFacesWithTelemetry,
  detectVisionEngineCapability,
  disposeMediaPipeDetectors,
  downloadAndCacheVisionModelPack,
  getMediaPipeFaceDetector,
  inspectVisionCacheStatus,
  notifyVisionWebGlContextLost,
  resolveVisionTierLabel,
  type VisionCapabilityStatus,
  type VisionEngineKind,
  type VisionModelDownloadProgress,
  type VisionTierPreference,
} from '../../lib/offlineVisionEngine';
import {
  drawRedactedCompositeFrame,
  exportRedactedPngSnapshot,
  pickSupportedVideoMimeType,
  RedactionZone,
  renderMultiZoneRedactedImage,
} from '../../lib/redactedMediaExport';
import {
  buildRfc9402CompactFrame,
  bytesToHexSpaced,
  decodeRfc9402HexFrame,
} from '../../lib/rfc9402WireProtocol';
import { signVisionBenchmarkReceipt } from '../../lib/visionBenchmarkReceipt';
import {
  IspTelemetryProfiler,
  type IspTelemetrySnapshot,
  type TargetFpsBudget,
} from '../../lib/visionTelemetryProfiler';
import {
  createSampleSceneDataUrl,
  readVisionPrefs,
  saveVisionPrefs,
  type StoredVisionPrefs,
} from '../../lib/redactorSampleScene';
import { downloadBlob } from '../../lib/downloadBlob';
import {
  detectComputeCapabilities,
  resolveComputeBackend,
  runWebGpuRedaction,
  type ComputeBackendId,
  type ComputeBackendPreference,
  type GpuRedactionZone,
} from '../../lib/webgpuRedactor';
import {
  probeWebCodecsSupport,
  startWebCodecsRecorder,
  type WebCodecsRecorderSession,
  type WebCodecsSupportReport,
} from '../../lib/webcodecsExporter';
import {
  embedC2paManifestInMp4,
  embedC2paManifestInPng,
} from '../../lib/c2paProvenance';
import type { WorkerRedactionRequest, WorkerRedactionResponse } from '../../lib/blur.worker';
import type { CitizenState, DetectionLog, PrivacyLevel } from '../../types';
import { OpticalTelemetryRail, type Rfc9402PolicyPreset } from './OpticalTelemetryRail';
import { BatchPhotoQueueStrip } from './BatchPhotoQueueStrip';
import { filterActiveZones, useBatchPhotoQueue } from './useBatchPhotoQueue';
import { SubjectWhitelistBar } from './SubjectWhitelistBar';
import { AudioAnonymizerControls } from './AudioAnonymizerControls';
import {
  buildCompactPatchDescriptor,
  readFaceWhitelist,
  saveFaceWhitelist,
  type WhitelistedFaceEntry,
} from '../../lib/multiPersonWhitelist';
import {
  DEFAULT_VOICE_REDACTION_SETTINGS,
  startAudioAnonymizerSession,
  type AudioAnonymizerSession,
  type VoiceRedactionSettings,
} from '../../lib/audioAnonymizer';

interface PhotoPrivacyRedactorProps {
  citizenState: CitizenState;
  onChange?: (state: CitizenState | ((prev: CitizenState) => CitizenState)) => void;
  addLog: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  onOpenAdvancedHud?: () => void;
}

const MASK_OPTIONS: { id: PrivacyLevel; label: string }[] = [
  { id: 'strict_blur', label: 'Soft Blur' },
  { id: 'pixelate', label: 'Pixelate' },
  { id: 'magic_removal', label: 'Bg Inpaint' },
  { id: 'emoji', label: 'Shield Emoji' },
  { id: 'black_bar', label: 'Black Bar' },
];

export const PhotoPrivacyRedactor: React.FC<PhotoPrivacyRedactorProps> = ({
  citizenState,
  onChange,
  addLog,
  onOpenAdvancedHud,
}) => {
  const [sourceMode, setSourceMode] = useState<'photo' | 'camera'>('photo');
  const [maskMode, setMaskMode] = useState<PrivacyLevel>(
    citizenState.privacyLevel === 'none' ? 'strict_blur' : citizenState.privacyLevel
  );
  const [blurStrength, setBlurStrength] = useState<number>(28);
  const [includeStamp, setIncludeStamp] = useState<boolean>(false);

  // Photo workflow states
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoFilename, setPhotoFilename] = useState<string>('');
  const [photoDims, setPhotoDims] = useState<{ w: number; h: number } | null>(null);
  const [zones, setZones] = useState<RedactionZone[]>([]);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [detectingFaces, setDetectingFaces] = useState(false);
  const [detectNote, setDetectNote] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{ zoneId: string } | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Camera workflow states
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [trackMode, setTrackMode] = useState<LiveTrackMode>('face');
  const [trackedZones, setTrackedZones] = useState<TrackedCameraZone[]>([
    { id: 'track-0', x: 50, y: 42, wPct: 22, hPct: 34, source: 'cluster_motion' },
  ]);
  const [isDraggingCamZone, setIsDraggingCamZone] = useState(false);
  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  // Selective face blur (photo) & multi-person opt-in whitelist (camera)
  const [keptZoneIds, setKeptZoneIds] = useState<string[]>([]);
  const [keptTrackIds, setKeptTrackIds] = useState<string[]>([]);
  const [whitelist, setWhitelist] = useState<WhitelistedFaceEntry[]>(() => readFaceWhitelist());

  // On-device Web Audio voice redaction (camera video clips)
  const [voiceSettings, setVoiceSettings] = useState<VoiceRedactionSettings>(
    DEFAULT_VOICE_REDACTION_SETTINGS
  );
  const [micLevel, setMicLevel] = useState(0);
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const audioSessionRef = useRef<AudioAnonymizerSession | null>(null);
  const micMeterRafRef = useRef<number | null>(null);
  const whitelistRef = useRef<WhitelistedFaceEntry[]>(whitelist);
  whitelistRef.current = whitelist;

  // Unified 3-tier vision & ISP telemetry state
  const [visionPrefs, setVisionPrefs] = useState<StoredVisionPrefs>(() => readVisionPrefs());
  const [cacheStatus, setCacheStatus] = useState<VisionCapabilityStatus>(() => ({
    ...detectVisionEngineCapability(),
    offlineModelPackCached: false,
    cachedPackBytes: 0,
    verifiedAssetCount: 0,
  }));
  const [activeEngine, setActiveEngine] = useState<VisionEngineKind>(() =>
    detectVisionEngineCapability().preferredEngine
  );
  const [downloadProgress, setDownloadProgress] = useState<VisionModelDownloadProgress | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [activePolicyHex, setActivePolicyHex] = useState<string | null>(null);
  const [activePolicySummary, setActivePolicySummary] = useState<string | null>(null);
  const [signingReceipt, setSigningReceipt] = useState(false);
  const [receiptStatus, setReceiptStatus] = useState<{ fingerprint: string; filename: string } | null>(null);
  const [computeCaps, setComputeCaps] = useState(() => detectComputeCapabilities());
  const [webCodecsReport, setWebCodecsReport] = useState<WebCodecsSupportReport | null>(null);
  const [c2paLastStatus, setC2paLastStatus] = useState<string | null>(null);

  const profilerRef = useRef<IspTelemetryProfiler>(new IspTelemetryProfiler(60));
  const [telemetry, setTelemetry] = useState<IspTelemetrySnapshot>(() =>
    profilerRef.current.getSnapshot(visionPrefs.targetFps)
  );
  const downloadAbortRef = useRef<AbortController | null>(null);
  const isSyntheticPhotoRef = useRef<boolean>(false);
  const lastDetectBoxesRef = useRef<Array<{ x: number; y: number; w: number; h: number; conf: number }>>([]);
  const lastDetectMsRef = useRef<number>(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pixelBufferRef = useRef<HTMLCanvasElement | null>(null);
  const trackSampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackerStateRef = useRef(createTrackerInternalState());
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const camStageRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const webCodecsSessionRef = useRef<WebCodecsRecorderSession | null>(null);
  const redactWorkerRef = useRef<Worker | null>(null);
  const workerReqIdRef = useRef(0);
  const recordRafRef = useRef<number | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const camExportParamsRef = useRef({
    zones: trackedZones,
    trackMode: 'face' as LiveTrackMode,
    mode: maskMode,
    mirrored: true,
  });

  camExportParamsRef.current = {
    zones: trackedZones,
    trackMode,
    mode: maskMode,
    mirrored: facingMode === 'user',
  };

  const getPixelBuffer = () => {
    if (!pixelBufferRef.current) {
      pixelBufferRef.current = document.createElement('canvas');
    }
    return pixelBufferRef.current;
  };

  const runWorkerRedaction = useCallback(
    (
      imageData: ImageData,
      workerZones: GpuRedactionZone[],
      mode: PrivacyLevel,
      radius: number
    ): Promise<{ imageData: ImageData; backend: ComputeBackendId } | null> => {
      if (typeof Worker === 'undefined' || workerZones.length === 0) return Promise.resolve(null);
      if (!redactWorkerRef.current) {
        redactWorkerRef.current = new Worker(new URL('../../lib/blur.worker.ts', import.meta.url), {
          type: 'module',
        });
      }
      const worker = redactWorkerRef.current;
      const reqId = ++workerReqIdRef.current;
      const copyBuf = new Uint8ClampedArray(imageData.data).buffer;
      return new Promise((resolve) => {
        const timeout = window.setTimeout(() => {
          worker.removeEventListener('message', onMsg);
          resolve(null);
        }, 4000);
        const onMsg = (ev: MessageEvent<WorkerRedactionResponse>) => {
          if (ev.data.id !== reqId) return;
          window.clearTimeout(timeout);
          worker.removeEventListener('message', onMsg);
          resolve({
            imageData: new ImageData(new Uint8ClampedArray(ev.data.pixels), imageData.width, imageData.height),
            backend: ev.data.backend === 'worker_offscreen' ? 'worker_offscreen' : 'canvas2d',
          });
        };
        worker.addEventListener('message', onMsg);
        const payload: WorkerRedactionRequest = {
          id: reqId,
          pixels: copyBuf,
          width: imageData.width,
          height: imageData.height,
          privacyLevel: mode,
          radius: Math.max(4, Math.min(26, Math.round(radius / 2))),
          pixelSize: Math.max(8, Math.round(radius / 2)),
          zones: workerZones,
        };
        worker.postMessage(payload, [copyBuf]);
      });
    },
    []
  );

  const applyComputeRedactionToCanvas = useCallback(
    async (
      targetCanvas: HTMLCanvasElement,
      img: HTMLImageElement,
      zoneList: RedactionZone[],
      mode: PrivacyLevel,
      strength: number,
      preference: ComputeBackendPreference
    ): Promise<ComputeBackendId> => {
      const resolved = resolveComputeBackend(preference);
      const shouldUseCompute =
        mode === 'magic_removal' || resolved === 'webgpu' || resolved === 'worker_offscreen';
      if (!shouldUseCompute || mode === 'emoji' || zoneList.length === 0) return 'canvas2d';

      const w = targetCanvas.width;
      const h = targetCanvas.height;
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) return 'canvas2d';

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const sourceData = ctx.getImageData(0, 0, w, h);
      const pxZones: GpuRedactionZone[] = zoneList.map((z) => ({
        x: (z.xPercent / 100) * w,
        y: (z.yPercent / 100) * h,
        rx: (z.rxPercent / 100) * w,
        ry: (z.ryPercent / 100) * h,
      }));

      if (resolved === 'webgpu') {
        const gpuRes = await runWebGpuRedaction(sourceData, pxZones, mode, Math.round(strength / 2));
        if (gpuRes) {
          ctx.putImageData(gpuRes.imageData, 0, 0);
          return 'webgpu';
        }
      }

      const workerRes = await runWorkerRedaction(sourceData, pxZones, mode, strength);
      if (workerRes) {
        ctx.putImageData(workerRes.imageData, 0, 0);
        return workerRes.backend;
      }

      return 'canvas2d';
    },
    [runWorkerRedaction]
  );

  const syncTelemetry = useCallback((fps: TargetFpsBudget = visionPrefs.targetFps) => {
    setTelemetry(profilerRef.current.getSnapshot(fps));
  }, [visionPrefs.targetFps]);

  const updateVisionPrefs = useCallback((patch: Partial<StoredVisionPrefs>) => {
    setVisionPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveVisionPrefs(next);
      return next;
    });
  }, []);

  const detectZonesForBatchUrl = useCallback(
    async (url: string, w: number, h: number): Promise<RedactionZone[]> => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = url;
      });
      const padScale = 1 + visionPrefs.paddingMarginPct / 100;
      try {
        const result = await detectFacesWithTelemetry(img, {
          maxFaces: 12,
          minConfidence: visionPrefs.minConfidence,
          preference: visionPrefs.tierPreference,
        });
        if (result.boxes.length > 0) {
          return result.boxes.map((box, idx) => ({
            id: `batch-face-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
            xPercent: ((box.x + box.width / 2) / Math.max(1, w)) * 100,
            yPercent: ((box.y + box.height / 2) / Math.max(1, h)) * 100,
            rxPercent: Math.max(5, ((box.width / 2) / Math.max(1, w)) * 100 * padScale),
            ryPercent: Math.max(6, ((box.height / 2) / Math.max(1, h)) * 100 * padScale * 1.08),
            label: `Face ${idx + 1}`,
          }));
        }
      } catch {
        // Fallback starter zone
      }
      return [
        {
          id: `batch-zone-${Date.now()}`,
          xPercent: 50,
          yPercent: 38,
          rxPercent: 11,
          ryPercent: 15,
          label: 'Zone 1',
        },
      ];
    },
    [visionPrefs.minConfidence, visionPrefs.paddingMarginPct, visionPrefs.tierPreference]
  );

  const batchQueue = useBatchPhotoQueue({
    detectZonesForUrl: detectZonesForBatchUrl,
    maskMode,
    blurStrength,
    includeStamp,
    c2paEnabled: visionPrefs.signC2pa,
    onStatus: (msg) => setExportStatus(msg),
  });

  // Sync active stage edits back into the batch item when one is selected
  useEffect(() => {
    if (batchQueue.activeItemId && zones.length > 0) {
      batchQueue.syncActiveZones(batchQueue.activeItemId, zones, keptZoneIds);
    }
  }, [zones, keptZoneIds]);

  const stopVoiceSession = useCallback(() => {
    if (micMeterRafRef.current !== null) {
      cancelAnimationFrame(micMeterRafRef.current);
      micMeterRafRef.current = null;
    }
    audioSessionRef.current?.stop();
    audioSessionRef.current = null;
    setMicLevel(0);
  }, []);

  const handleVoiceSettingsChange = useCallback(
    async (patch: Partial<VoiceRedactionSettings>) => {
      const next: VoiceRedactionSettings = { ...voiceSettings, ...patch };
      setVoiceSettings(next);
      setMicNotice(null);

      if (!next.enabled) {
        stopVoiceSession();
        return;
      }

      if (!audioSessionRef.current) {
        const session = await startAudioAnonymizerSession(next);
        if (!session) {
          setVoiceSettings((prev) => ({ ...prev, enabled: false }));
          setMicNotice('Microphone denied or unavailable — recording continues video-only.');
          return;
        }
        audioSessionRef.current = session;
        const tickMeter = () => {
          if (!audioSessionRef.current) return;
          setMicLevel(audioSessionRef.current.getLevelRms());
          micMeterRafRef.current = requestAnimationFrame(tickMeter);
        };
        tickMeter();
      } else {
        audioSessionRef.current.updateSettings(next);
      }
    },
    [voiceSettings, stopVoiceSession]
  );

  // Pull shared photos from Service Worker OS Share Target cache (if present)
  useEffect(() => {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('share-target') !== '1') return;

    let cancelled = false;
    void (async () => {
      try {
        const cache = await caches.open('blurbubble-share-intake-v1');
        const keys = await cache.keys();
        const files: File[] = [];
        for (const req of keys) {
          const res = await cache.match(req);
          if (!res) continue;
          const blob = await res.blob();
          if (blob.type.startsWith('image/')) {
            const nameHeader = res.headers.get('x-share-filename') || `shared-${Date.now()}.png`;
            files.push(new File([blob], nameHeader, { type: blob.type }));
          }
          await cache.delete(req);
        }
        if (!cancelled && files.length > 0) {
          setSourceMode('photo');
          await batchQueue.addFiles(files);
          setExportStatus(`Loaded ${files.length} shared photo(s) from OS Share Sheet (local cache cleared).`);
        }
      } catch {
        // Ignore cache access failures
      } finally {
        params.delete('share-target');
        const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Inspect cached self-hosted model pack, WebGPU & WebCodecs on mount and clean up on unmount
  useEffect(() => {
    let mounted = true;
    setComputeCaps(detectComputeCapabilities());
    void probeWebCodecsSupport(960, 540, 24).then((report) => {
      if (mounted) setWebCodecsReport(report);
    });
    void inspectVisionCacheStatus().then((status) => {
      if (!mounted) return;
      setCacheStatus(status);
      setActiveEngine(status.preferredEngine);
    });

    const handleContextLost = () => {
      notifyVisionWebGlContextLost();
      setFallbackNotice('WebGL2 context lost — switched cleanly to XNNPACK WASM CPU.');
    };
    window.addEventListener('webglcontextlost', handleContextLost, true);

    return () => {
      mounted = false;
      downloadAbortRef.current?.abort();
      window.removeEventListener('webglcontextlost', handleContextLost, true);
      webCodecsSessionRef.current?.abort();
      webCodecsSessionRef.current = null;
      redactWorkerRef.current?.terminate();
      redactWorkerRef.current = null;
      stopVoiceSession();
      stopLiveCamera();
      disposeMediaPipeDetectors();
    };
  }, []);

  // Re-render photo canvas whenever image, zones, strength, guides, or selected zone changes
  useEffect(() => {
    if (sourceMode !== 'photo' || !loadedImageRef.current || !previewCanvasRef.current) return;
    const img = loadedImageRef.current;
    const canvas = previewCanvasRef.current;
    let cancelled = false;
    const t0 = performance.now();

    const activePhotoZones = filterActiveZones(zones, keptZoneIds);

    if (maskMode === 'magic_removal' && activePhotoZones.length > 0) {
      canvas.width = img.naturalWidth || img.width || 960;
      canvas.height = img.naturalHeight || img.height || 640;
      void applyComputeRedactionToCanvas(
        canvas,
        img,
        activePhotoZones,
        'magic_removal',
        blurStrength,
        visionPrefs.computeBackend
      ).then(() => {
        if (cancelled) return;
        const composeMs = Math.max(0.1, performance.now() - t0);
        if (lastDetectMsRef.current > 0) {
          profilerRef.current.record({ detectMs: lastDetectMsRef.current, composeMs, faceCount: activePhotoZones.length });
          syncTelemetry();
        }
      });
      return () => {
        cancelled = true;
      };
    }

    renderMultiZoneRedactedImage(canvas, getPixelBuffer(), {
      image: img,
      zones: activePhotoZones,
      defaultMode: maskMode,
      blurStrength,
      showZoneOutlines: visionPrefs.showGuides,
      selectedZoneId,
      includeStamp,
    });
    const composeMs = Math.max(0.1, performance.now() - t0);
    if (lastDetectMsRef.current > 0) {
      profilerRef.current.record({
        detectMs: lastDetectMsRef.current,
        composeMs,
        faceCount: activePhotoZones.length,
      });
      syncTelemetry();
    }
  }, [
    sourceMode,
    photoUrl,
    zones,
    keptZoneIds,
    maskMode,
    blurStrength,
    selectedZoneId,
    includeStamp,
    visionPrefs.showGuides,
    visionPrefs.computeBackend,
    applyComputeRedactionToCanvas,
    syncTelemetry,
  ]);

  // Real-time 3-tier Face + Full Body tracker (BlazeFace -> Native FaceDetector -> Cluster Motion)
  useEffect(() => {
    if (sourceMode !== 'camera' || !cameraActive || trackMode === 'manual') return;
    let cancelled = false;
    let rafId = 0;
    let lastTick = 0;
    let lastUiTelemetrySync = 0;
    let busy = false;
    let mpDetector: MediaPipeFaceDetector | null = null;
    let mpDelegate: 'webgl2_gpu' | 'wasm_cpu' | undefined;

    const FaceDetectorCtor = window.FaceDetector;
    const nativeDetector =
      FaceDetectorCtor && visionPrefs.tierPreference !== 'offline_multi_cluster'
        ? new FaceDetectorCtor({ fastMode: true, maxDetectedFaces: 6 })
        : null;

    if (!trackSampleCanvasRef.current) {
      trackSampleCanvasRef.current = document.createElement('canvas');
    }
    const sampleCanvas = trackSampleCanvasRef.current;

    const initVideoDetector = async () => {
      if (
        cacheStatus.offlineModelPackCached &&
        (visionPrefs.tierPreference === 'auto' || visionPrefs.tierPreference === 'mediapipe_blazeface')
      ) {
        try {
          const res = await getMediaPipeFaceDetector('VIDEO', visionPrefs.minConfidence);
          if (!cancelled) {
            mpDetector = res.detector;
            mpDelegate = res.delegate;
            setActiveEngine('mediapipe_blazeface');
            profilerRef.current.setDelegate(res.delegate);
            if (res.fallbackReason) {
              setFallbackNotice(res.fallbackReason);
            }
          }
        } catch {
          if (!cancelled) {
            setFallbackNotice('BlazeFace video init failed — stepped down to fallback tracker.');
          }
        }
      }
    };

    void initVideoDetector();

    const tick = (now: number) => {
      if (cancelled) return;
      rafId = requestAnimationFrame(tick);
      if (busy || now - lastTick < 32) return;
      lastTick = now;

      const video = videoRef.current;
      if (!video || video.readyState < 2) return;

      busy = true;
      const stageRect = camStageRef.current?.getBoundingClientRect();
      const viewportAspect = stageRect && stageRect.height > 0 ? stageRect.width / stageRect.height : 16 / 9;
      const tStart = performance.now();

      void trackLiveVideoSubjects(video, sampleCanvas, trackerStateRef.current, {
        mode: trackMode === 'body' ? 'body' : 'face',
        isMirrored: facingMode === 'user',
        viewportAspect,
        faceDetector:
          visionPrefs.tierPreference === 'offline_multi_cluster' ? null : nativeDetector,
        mediapipeDetector: mpDetector,
        mediapipeDelegate: mpDelegate,
        paddingMarginPct: visionPrefs.paddingMarginPct,
        whitelist: whitelistRef.current,
      })
        .then((zonesOut) => {
          if (cancelled || zonesOut.length === 0) return;
          const detectMs = Math.max(0.1, performance.now() - tStart);
          const primaryZone = zonesOut[0];
          const zoneEngine: VisionEngineKind =
            primaryZone.engine ??
            (primaryZone.source === 'mediapipe'
              ? 'mediapipe_blazeface'
              : primaryZone.source === 'face_api'
                ? 'native_face_detector'
                : 'offline_multi_cluster');
          const zoneDelegate =
            primaryZone.delegate ??
            (zoneEngine === 'mediapipe_blazeface'
              ? mpDelegate ?? 'wasm_cpu'
              : zoneEngine === 'native_face_detector'
                ? 'native_api'
                : 'ts_heuristic');

          setActiveEngine(zoneEngine);
          profilerRef.current.setDelegate(zoneDelegate);
          // Account for lightweight DOM/composite pass
          profilerRef.current.record({
            detectMs,
            composeMs: 1.4,
            faceCount: zonesOut.length,
          });
          setTrackedZones(zonesOut);

          if (now - lastUiTelemetrySync >= 240) {
            lastUiTelemetrySync = now;
            setTelemetry(profilerRef.current.getSnapshot(visionPrefs.targetFps));
          }
        })
        .finally(() => {
          busy = false;
        });
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [
    sourceMode,
    cameraActive,
    facingMode,
    trackMode,
    cacheStatus.offlineModelPackCached,
    visionPrefs.tierPreference,
    visionPrefs.minConfidence,
    visionPrefs.paddingMarginPct,
    visionPrefs.targetFps,
  ]);

  const stopLiveCamera = () => {
    if (webCodecsSessionRef.current) {
      webCodecsSessionRef.current.abort();
      webCodecsSessionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }
    if (recordRafRef.current !== null) {
      cancelAnimationFrame(recordRafRef.current);
      recordRafRef.current = null;
    }
    if (recordTimerRef.current !== null) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setIsRecordingClip(false);
  };

  const startLiveCamera = async (nextFacing: 'user' | 'environment' = facingMode) => {
    stopLiveCamera();
    trackerStateRef.current.prevLuma = null;
    trackerStateRef.current.missedFrames = 0;
    setCameraError(null);
    setSourceMode('camera');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera access is not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err: unknown) {
      setCameraError(err instanceof Error ? err.message : 'Camera permission denied or unavailable.');
      setCameraActive(false);
    }
  };

  const detectFacesInImage = async (
    img: HTMLImageElement,
    overrides?: { minConfidence?: number; paddingMarginPct?: number; preference?: VisionTierPreference }
  ) => {
    setDetectingFaces(true);
    setDetectNote(null);
    setFallbackNotice(null);
    const w = img.naturalWidth || img.width || 800;
    const h = img.naturalHeight || img.height || 600;
    const minConfidence = overrides?.minConfidence ?? visionPrefs.minConfidence;
    const padScale = 1 + (overrides?.paddingMarginPct ?? visionPrefs.paddingMarginPct) / 100;
    const preference = overrides?.preference ?? visionPrefs.tierPreference;
    let foundZones: RedactionZone[] = [];

    try {
      const result = await detectFacesWithTelemetry(img, {
        maxFaces: 12,
        minConfidence,
        preference,
      });
      setActiveEngine(result.engine);
      profilerRef.current.setDelegate(result.delegate);
      lastDetectMsRef.current = result.detectMs;
      if (result.fallbackReason) {
        setFallbackNotice(result.fallbackReason);
      }

      if (result.boxes.length > 0) {
        lastDetectBoxesRef.current = result.boxes.map((b) => ({
          x: b.x,
          y: b.y,
          w: b.width,
          h: b.height,
          conf: b.confidence,
        }));
        foundZones = result.boxes.map((box, idx: number) => ({
          id: `face-${Date.now()}-${idx}`,
          xPercent: ((box.x + box.width / 2) / w) * 100,
          yPercent: ((box.y + box.height / 2) / h) * 100,
          rxPercent: Math.max(5, ((box.width / 2) / w) * 100 * padScale),
          ryPercent: Math.max(6, ((box.height / 2) / h) * 100 * padScale * 1.08),
          label: `Face ${idx + 1} (${Math.round(box.confidence * 100)}%)`,
        }));
        const tierLabel = resolveVisionTierLabel(result.engine, result.delegate);
        setDetectNote(
          `Detected ${foundZones.length} face${foundZones.length > 1 ? 's' : ''} · ${tierLabel} · ${result.detectMs.toFixed(1)} ms`
        );
      } else {
        lastDetectBoxesRef.current = [];
        profilerRef.current.record({
          detectMs: result.detectMs,
          composeMs: 0.4,
          faceCount: 0,
        });
        syncTelemetry();
      }
    } catch {
      lastDetectBoxesRef.current = [];
    }

    if (foundZones.length === 0) {
      foundZones = [
        {
          id: `zone-${Date.now()}`,
          xPercent: 50,
          yPercent: 38,
          rxPercent: 11,
          ryPercent: 15,
          label: 'Zone 1',
        },
      ];
      setDetectNote('Starter blur zone placed — drag it over a face or tap anywhere on the photo to add more.');
    }

    setZones(foundZones);
    setSelectedZoneId(foundZones[0].id);
    setDetectingFaces(false);
  };

  const applyPaddingToPhotoZones = (nextPaddingPct: number) => {
    const img = loadedImageRef.current;
    if (!img || lastDetectBoxesRef.current.length === 0) return;
    const w = img.naturalWidth || img.width || 800;
    const h = img.naturalHeight || img.height || 600;
    const padScale = 1 + nextPaddingPct / 100;
    setZones((prev) =>
      prev.map((z, idx) => {
        const box = lastDetectBoxesRef.current[idx];
        if (!box) return z;
        return {
          ...z,
          rxPercent: Math.max(5, ((box.w / 2) / w) * 100 * padScale),
          ryPercent: Math.max(6, ((box.h / 2) / h) * 100 * padScale * 1.08),
        };
      })
    );
  };

  const handleDownloadModelPack = async () => {
    downloadAbortRef.current?.abort();
    const controller = new AbortController();
    downloadAbortRef.current = controller;
    setDownloadError(null);
    setFallbackNotice(null);
    setDownloadProgress({
      phase: 'downloading',
      loadedBytes: 0,
      totalBytes: 14368905,
      percent: 1,
      currentFile: 'Connecting to local origin...',
    });

    try {
      const nextStatus = await downloadAndCacheVisionModelPack((p) => {
        setDownloadProgress(p);
      }, controller.signal);
      setCacheStatus(nextStatus);
      setActiveEngine(nextStatus.preferredEngine);
      setDownloadProgress(null);
      addLog({
        deviceModel: 'OFFLINE_AI_MODEL_PACK',
        action: 'discovered',
        shieldApplied: 'BLAZEFACE_CACHED',
        distance: 0,
        rotatedId: 'SHA256_OK',
      });
      if (loadedImageRef.current && sourceMode === 'photo') {
        void detectFacesInImage(loadedImageRef.current, { preference: 'mediapipe_blazeface' });
      }
    } catch (err) {
      setDownloadProgress(null);
      if (err instanceof DOMException && err.name === 'AbortError') {
        setDownloadError('Download cancelled.');
        return;
      }
      setDownloadError(err instanceof Error ? err.message : 'Unable to cache offline AI model pack.');
    }
  };

  const handlePurgeModelPack = async () => {
    await clearVisionModelCache();
    const nextStatus = await inspectVisionCacheStatus();
    setCacheStatus(nextStatus);
    setActiveEngine(nextStatus.preferredEngine);
    setFallbackNotice(null);
    setDownloadError(null);
    addLog({
      deviceModel: 'OFFLINE_AI_MODEL_PACK',
      action: 'discovered',
      shieldApplied: 'CACHE_PURGED',
      distance: 0,
      rotatedId: 'LOCAL_FALLBACK',
    });
    if (loadedImageRef.current && sourceMode === 'photo') {
      void detectFacesInImage(loadedImageRef.current, { preference: 'auto' });
    }
  };

  const handleTriggerRfc9402Policy = (presetId: Rfc9402PolicyPreset['id']) => {
    const token = new Uint8Array([0x42, 0x4c, 0x55, 0x52, 0x94, 0x02, 0x02, 0x50]);
    const presetConfig: Record<
      Rfc9402PolicyPreset['id'],
      { level: PrivacyLevel; emergency: boolean; childTag: boolean; nextPadding: number; summary: string }
    > = {
      strict_blur: {
        level: 'strict_blur',
        emergency: false,
        childTag: false,
        nextPadding: 25,
        summary: 'Opcode 0x01 · Soft Blur · Margin +25%',
      },
      pixelate_lock: {
        level: 'pixelate',
        emergency: false,
        childTag: false,
        nextPadding: 25,
        summary: 'Opcode 0x02 · Pixelate Lock · Margin +25%',
      },
      blackout: {
        level: 'black_bar',
        emergency: true,
        childTag: false,
        nextPadding: 35,
        summary: 'Opcode 0x04 · Emergency Hard Bar · Margin +35%',
      },
      child_tag: {
        level: 'strict_blur',
        emergency: true,
        childTag: true,
        nextPadding: 40,
        summary: 'Child Tag (Bit 1) · Soft Blur · Margin +40%',
      },
    };

    const cfg = presetConfig[presetId];
    const frame = buildRfc9402CompactFrame({
      privacyLevel: cfg.level,
      emergencyOverride: cfg.emergency,
      childProtectionTag: cfg.childTag,
      tokenBytes: token,
    });
    const hex = bytesToHexSpaced(frame);
    const decoded = decodeRfc9402HexFrame(hex);
    if (!decoded.valid || !decoded.privacyLevel) return;

    setMaskMode(decoded.privacyLevel);
    updateVisionPrefs({ paddingMarginPct: cfg.nextPadding });
    applyPaddingToPhotoZones(cfg.nextPadding);
    setActivePolicyHex(hex);
    setActivePolicySummary(`${cfg.summary} · CRC-16 ${decoded.checksumHex}`);
    if (onChange) {
      onChange((prev) => ({ ...prev, privacyLevel: decoded.privacyLevel! }));
    }
    addLog({
      deviceModel: 'RFC9402_POLICY_RX',
      action: 'censored',
      shieldApplied: `${decoded.privacyLevel.toUpperCase()}_${cfg.childTag ? 'CHILD' : 'STD'}`,
      distance: 1,
      rotatedId: decoded.checksumHex || 'CRC_OK',
    });
  };

  const handleExportSignedReceipt = async () => {
    setSigningReceipt(true);
    setReceiptStatus(null);
    try {
      const snapshot = profilerRef.current.getSnapshot(visionPrefs.targetFps);
      const signed = await signVisionBenchmarkReceipt({
        sourceMode:
          sourceMode === 'camera'
            ? 'camera'
            : isSyntheticPhotoRef.current
              ? 'synthetic_scene'
              : 'photo',
        activeTier: activeEngine,
        activeTierLabel: resolveVisionTierLabel(activeEngine, snapshot.delegate),
        telemetry: snapshot,
        policy: {
          maskMode,
          minConfidence: visionPrefs.minConfidence,
          paddingMarginPct: visionPrefs.paddingMarginPct,
          rfc9402Triggered: Boolean(activePolicyHex),
          lastWireFrameHex: activePolicyHex,
        },
      });
      const filename = `blurbubble-vision-benchmark-${Date.now()}.json`;
      const blob = new Blob([JSON.stringify(signed, null, 2)], { type: 'application/json' });
      downloadBlob(blob, filename);
      setReceiptStatus({ fingerprint: signed.fullFingerprint, filename });
      setExportStatus(`Exported signed benchmark receipt (${filename}).`);
      addLog({
        deviceModel: 'OEM_BENCHMARK_RECEIPT',
        action: 'censored',
        shieldApplied: 'ECDSA_P256_SIGNED',
        distance: 0,
        rotatedId: signed.signerShortId,
      });
    } catch (err) {
      setExportStatus(err instanceof Error ? err.message : 'Unable to sign benchmark receipt.');
    } finally {
      setSigningReceipt(false);
    }
  };

  const loadPhotoFromUrl = (url: string, name: string, isSynthetic = false) => {
    stopLiveCamera();
    isSyntheticPhotoRef.current = isSynthetic;
    setSourceMode('photo');
    setExportStatus(null);
    const img = new Image();
    img.onload = () => {
      loadedImageRef.current = img;
      setPhotoDims({ w: img.naturalWidth, h: img.naturalHeight });
      setPhotoUrl(url);
      setPhotoFilename(name);
      void detectFacesInImage(img);
    };
    img.src = url;
  };

  const handleFilePicked = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    setKeptZoneIds([]);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        loadPhotoFromUrl(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleMultipleFilesPicked = (fileList: File[]) => {
    const imgs = fileList.filter((f) => f.type.startsWith('image/'));
    if (imgs.length === 0) return;
    if (imgs.length === 1 && batchQueue.items.length === 0) {
      handleFilePicked(imgs[0]);
      return;
    }
    void batchQueue.addFiles(imgs);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!previewCanvasRef.current) return;
    const rect = previewCanvasRef.current.getBoundingClientRect();
    const xPct = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));

    // Check if user tapped inside an existing zone
    const hit = [...zones].reverse().find((z) => {
      const dx = (xPct - z.xPercent) / Math.max(4, z.rxPercent);
      const dy = (yPct - z.yPercent) / Math.max(4, z.ryPercent);
      return dx * dx + dy * dy <= 1.15;
    });

    if (hit) {
      setSelectedZoneId(hit.id);
      setDragState({ zoneId: hit.id });
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    // Add a new blur zone on tap
    const newZone: RedactionZone = {
      id: `zone-${Date.now()}-${zones.length}`,
      xPercent: xPct,
      yPercent: yPct,
      rxPercent: 10,
      ryPercent: 14,
      label: `Zone ${zones.length + 1}`,
    };
    setZones((prev) => [...prev, newZone]);
    setSelectedZoneId(newZone.id);
    setDragState({ zoneId: newZone.id });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragState || !previewCanvasRef.current) return;
    const rect = previewCanvasRef.current.getBoundingClientRect();
    const xPct = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));
    setZones((prev) =>
      prev.map((z) => (z.id === dragState.zoneId ? { ...z, xPercent: xPct, yPercent: yPct } : z))
    );
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragState) {
      setDragState(null);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  const handleSaveCleanPhoto = async (shareInstead = false) => {
    try {
      const exportCanvas = document.createElement('canvas');
      let usedBackend: ComputeBackendId = 'canvas2d';
      if (sourceMode === 'photo') {
        if (!loadedImageRef.current) return;
        const img = loadedImageRef.current;
        const activePhotoZones = filterActiveZones(zones, keptZoneIds);
        exportCanvas.width = img.naturalWidth || img.width || 960;
        exportCanvas.height = img.naturalHeight || img.height || 640;
        usedBackend = await applyComputeRedactionToCanvas(
          exportCanvas,
          img,
          activePhotoZones,
          maskMode,
          blurStrength,
          visionPrefs.computeBackend
        );
        if (usedBackend === 'canvas2d') {
          renderMultiZoneRedactedImage(exportCanvas, getPixelBuffer(), {
            image: img,
            zones: activePhotoZones,
            defaultMode: maskMode,
            blurStrength,
            showZoneOutlines: false,
            includeStamp,
          });
        }
      } else {
        exportCanvas.width = videoRef.current?.videoWidth || 960;
        exportCanvas.height = videoRef.current?.videoHeight || 540;
        const ctx = exportCanvas.getContext('2d');
        if (!ctx) return;
        const activeCamZones = trackedZones.filter(
          (z) => !keptTrackIds.includes(z.id) && !z.matchedWhitelistId
        );
        const primary = activeCamZones[0] || { x: 50, y: 42 };
        drawRedactedCompositeFrame(ctx, videoRef.current, getPixelBuffer(), {
          width: exportCanvas.width,
          height: exportCanvas.height,
          isMirrored: facingMode === 'user',
          shouldRedact: activeCamZones.length > 0,
          privacyLevel: maskMode,
          emergencyActive: false,
          trackingMode: trackMode === 'body' ? 'body' : 'face',
          blurXPercent: primary.x,
          blurYPercent: primary.y,
          trackedZones: activeCamZones,
          anonymousId: citizenState.anonymousId,
        });
      }

      const exported = await exportRedactedPngSnapshot(exportCanvas);
      let finalBlob = exported.blob;
      const filename = exported.filename;
      let c2paNote = '';

      if (visionPrefs.signC2pa) {
        try {
          const rawBytes = new Uint8Array(await exported.blob.arrayBuffer());
          const { signedBytes, manifest } = await embedC2paManifestInPng(rawBytes, {
            action: 'c2pa.redacted',
            maskMode,
            zoneCount: sourceMode === 'photo' ? zones.length : trackedZones.length || 1,
            exifStripped: true,
            rfc9402PolicyHex: activePolicyHex,
          });
          finalBlob = new Blob([signedBytes], { type: 'image/png' });
          c2paNote = ` · C2PA ES256 (${manifest.signerShortId})`;
          setC2paLastStatus(`Signed PNG · ${manifest.signerShortId} (Device Self-Signed ES256)`);
        } catch {
          setC2paLastStatus('C2PA signing skipped (crypto unavailable).');
        }
      }

      if (shareInstead && navigator.share) {
        const file = new File([finalBlob], filename, { type: 'image/png' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Blurred EXIF-Free Photo' });
          setExportStatus(`Shared clean photo (0 bytes EXIF${c2paNote}).`);
          return;
        }
      }

      downloadBlob(finalBlob, filename);
      const count = sourceMode === 'photo' ? zones.length : trackedZones.length || 1;
      setExportStatus(`Saved ${filename} (${count} zone${count > 1 ? 's' : ''}, ${usedBackend}, EXIF stripped${c2paNote}).`);
      addLog({
        deviceModel: sourceMode === 'photo' ? 'ZERO_EXIF_PHOTO_REDACTOR' : 'LIVE_CAMERA_REDACTOR',
        action: 'censored',
        shieldApplied: `SAVED_${maskMode.toUpperCase()}`,
        distance: 0,
        rotatedId: filename.slice(0, 22),
      });
    } catch (err: unknown) {
      setExportStatus(err instanceof Error ? err.message : 'Unable to export clean photo.');
    }
  };

  const handleToggleCameraClip = async () => {
    if (isRecordingClip) {
      if (webCodecsSessionRef.current) {
        const session = webCodecsSessionRef.current;
        webCodecsSessionRef.current = null;
        if (recordRafRef.current !== null) cancelAnimationFrame(recordRafRef.current);
        if (recordTimerRef.current !== null) clearInterval(recordTimerRef.current);
        setIsRecordingClip(false);
        try {
          const result = await session.finish();
          let finalBlob = result.blob;
          let c2paNote = '';
          if (visionPrefs.signC2pa && session.container === 'mp4') {
            try {
              const { signedBytes, manifest } = await embedC2paManifestInMp4(result.bytes, {
                action: 'c2pa.redacted',
                maskMode,
                zoneCount: trackedZones.length || 1,
                exifStripped: true,
                rfc9402PolicyHex: activePolicyHex,
              });
              finalBlob = new Blob([signedBytes], { type: 'video/mp4' });
              c2paNote = ` · C2PA ES256 (${manifest.signerShortId})`;
              setC2paLastStatus(`Signed MP4 · ${manifest.signerShortId} (Device Self-Signed ES256)`);
            } catch {}
          }
          downloadBlob(finalBlob, result.filename);
          setExportStatus(
            `Saved WebCodecs ${session.container.toUpperCase()} (${result.frameCount} frames${c2paNote}).`
          );
        } catch (err) {
          setExportStatus(err instanceof Error ? err.message : 'WebCodecs export failed.');
        }
        return;
      }

      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderFrame = () => {
      const p = camExportParamsRef.current;
      const primary = p.zones[0] || { x: 50, y: 42 };
      drawRedactedCompositeFrame(ctx, videoRef.current, getPixelBuffer(), {
        width: canvas.width,
        height: canvas.height,
        isMirrored: p.mirrored,
        shouldRedact: true,
        privacyLevel: p.mode,
        emergencyActive: false,
        trackingMode: p.trackMode === 'body' ? 'body' : 'face',
        blurXPercent: primary.x,
        blurYPercent: primary.y,
        trackedZones: p.zones,
        anonymousId: citizenState.anonymousId,
      });
    };

    // Attempt hardware-accelerated WebCodecs first, fall back cleanly to MediaRecorder
    if (webCodecsReport?.supported) {
      try {
        const session = await startWebCodecsRecorder({
          width: canvas.width,
          height: canvas.height,
          fps: 24,
        });
        webCodecsSessionRef.current = session;
        const loop = () => {
          if (!webCodecsSessionRef.current) return;
          renderFrame();
          session.captureFrame(canvas);
          recordRafRef.current = requestAnimationFrame(loop);
        };
        loop();
        setRecordSeconds(0);
        setIsRecordingClip(true);
        setExportStatus(`Recording via WebCodecs (${session.container.toUpperCase()} · ${session.codec})...`);
        recordTimerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
        return;
      } catch {
        webCodecsSessionRef.current = null;
      }
    }

    const drawLoop = () => {
      renderFrame();
      recordRafRef.current = requestAnimationFrame(drawLoop);
    };
    drawLoop();

    const stream = canvas.captureStream(24);
    // Attach real on-device anonymized microphone audio track if enabled
    if (voiceSettings.enabled && audioSessionRef.current?.audioTrack) {
      stream.addTrack(audioSessionRef.current.audioTrack);
    }
    const mimeType = pickSupportedVideoMimeType();
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    const chunks: BlobPart[] = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      if (recordRafRef.current !== null) cancelAnimationFrame(recordRafRef.current);
      if (recordTimerRef.current !== null) clearInterval(recordTimerRef.current);
      stream.getTracks().forEach((t) => t.stop());
      setIsRecordingClip(false);
      if (chunks.length === 0) return;
      const outType = mimeType || 'video/webm';
      const ext = outType.includes('mp4') ? 'mp4' : 'webm';
      const filename = `blurbubble-clip-${Date.now()}.${ext}`;
      downloadBlob(new Blob(chunks, { type: outType }), filename);
      setExportStatus(`Saved clean clip (${filename} via MediaRecorder).`);
    };

    recorder.start(250);
    mediaRecorderRef.current = recorder;
    setRecordSeconds(0);
    setIsRecordingClip(true);
    setExportStatus('Recording redacted clip (MediaRecorder fallback)...');
    recordTimerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
  };

  const selectedZone = zones.find((z) => z.id === selectedZoneId) || null;

  return (
    <div className="space-y-4">
      {/* Compact Header & Step Progress */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Photo &amp; Camera Privacy Redactor
            </h2>
            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              100% On-Device • Zero EXIF
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            1. Pick a photo or open camera &rarr; 2. Adjust auto-detected blur zones &rarr; 3. Download clean metadata-free copy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              id="redactor-mode-photo-btn"
              type="button"
              onClick={() => {
                stopLiveCamera();
                setSourceMode('photo');
              }}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                sourceMode === 'photo'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ImagePlus className="w-4 h-4" />
              <span>Photo Upload</span>
            </button>
            <button
              id="redactor-mode-camera-btn"
              type="button"
              onClick={() => void startLiveCamera(facingMode)}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                sourceMode === 'camera'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>Live Camera</span>
            </button>
          </div>

          {onOpenAdvancedHud && (
            <button
              type="button"
              onClick={onOpenAdvancedHud}
              className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-mono font-bold bg-slate-950 hover:bg-slate-800 border border-slate-800 text-amber-300 transition cursor-pointer"
            >
              Open Optics HUD →
            </button>
          )}
        </div>
      </div>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Interactive Canvas / Camera Stage */}
        <div className="xl:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
          <input
            ref={fileInputRef}
            id="photo-redactor-file-input"
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleMultipleFilesPicked(Array.from(e.target.files ?? []));
              e.target.value = '';
            }}
          />

          {sourceMode === 'photo' ? (
            !photoUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(false);
                  handleMultipleFilesPicked(Array.from(e.dataTransfer.files ?? []));
                }}
                className={`min-h-[340px] sm:min-h-[420px] flex flex-col items-center justify-center p-6 sm:p-10 text-center transition border-2 border-dashed m-3 rounded-2xl ${
                  isDraggingFile
                    ? 'border-emerald-400 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-900/40'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-4">
                  <Upload className="w-7 h-7" />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white mb-1.5">
                  Drop a photo here or pick from your device
                </h3>
                <p className="text-xs text-slate-400 max-w-md mb-6 leading-relaxed">
                  Photos stay in your browser memory only—never uploaded. BlurBubble automatically locates faces and strips EXIF/GPS metadata on export.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    id="btn-choose-photo-file"
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-lg shadow-emerald-500/20"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>Choose Photo</span>
                  </button>
                  <button
                    id="btn-load-sample-photo"
                    type="button"
                    onClick={() => {
                      const sampleUrl = createSampleSceneDataUrl();
                      if (sampleUrl) loadPhotoFromUrl(sampleUrl, 'sample-street-portrait.png', true);
                    }}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-2 transition cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span>Try Instant Demo Photo</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-mono text-slate-300 truncate max-w-[220px] sm:max-w-sm">
                      {photoFilename}
                    </span>
                    {photoDims && (
                      <span className="text-[10px] font-mono text-slate-500 shrink-0">
                        {photoDims.w}&times;{photoDims.h}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                    >
                      Change Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoUrl(null);
                        setZones([]);
                        setSelectedZoneId(null);
                        loadedImageRef.current = null;
                      }}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/50 border border-slate-800 text-slate-400 hover:text-rose-300 text-xs cursor-pointer"
                      aria-label="Clear photo"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="relative bg-black rounded-xl border border-slate-800 overflow-hidden flex items-center justify-center">
                  <canvas
                    ref={previewCanvasRef}
                    onPointerDown={handleCanvasPointerDown}
                    onPointerMove={handleCanvasPointerMove}
                    onPointerUp={handleCanvasPointerUp}
                    className="max-w-full max-h-[62vh] w-auto h-auto touch-none cursor-crosshair block"
                  />
                  {detectingFaces && (
                    <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center gap-2 text-xs font-mono text-emerald-300">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Scanning for faces...</span>
                    </div>
                  )}
                </div>

                {detectNote && (
                  <p className="text-[11px] font-mono text-slate-400 px-1">{detectNote}</p>
                )}

                <BatchPhotoQueueStrip
                  items={batchQueue.items}
                  activeItemId={batchQueue.activeItemId}
                  isExportingZip={batchQueue.isExportingZip}
                  zipProgress={batchQueue.zipProgress}
                  onSelectItem={(id) => {
                    const target = batchQueue.items.find((it) => it.id === id);
                    if (!target) return;
                    batchQueue.setActiveItemId(id);
                    const img = new Image();
                    img.onload = () => {
                      loadedImageRef.current = img;
                      setPhotoDims({ w: img.naturalWidth, h: img.naturalHeight });
                      setPhotoUrl(target.sourceBlobUrl);
                      setPhotoFilename(target.fileName);
                      setZones(target.zones);
                      setKeptZoneIds(target.keptZoneIds);
                      setSelectedZoneId(target.zones[0]?.id ?? null);
                    };
                    img.src = target.sourceBlobUrl;
                  }}
                  onAddFiles={(files) => void batchQueue.addFiles(files)}
                  onRemoveItem={(id) => batchQueue.removeItem(id)}
                  onClearAll={() => batchQueue.clearAll()}
                  onExportZip={() => void batchQueue.exportZip()}
                  onApplyRuleToAll={(rule) => {
                    setKeptZoneIds([]);
                    batchQueue.applyRuleToAll(rule);
                  }}
                />
              </div>
            )
          ) : (
            <div className="p-3 sm:p-4 space-y-3">
              <div
                ref={camStageRef}
                onPointerMove={(e) => {
                  if (!isDraggingCamZone || !camStageRef.current) return;
                  const rect = camStageRef.current.getBoundingClientRect();
                  const x = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
                  const y = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
                  setTrackedZones((prev) => {
                    const first = prev[0] || { id: 'track-0', x: 50, y: 42, wPct: 22, hPct: 34, source: 'manual' as const };
                    return [{ ...first, x, y, source: 'manual' }];
                  });
                }}
                onPointerUp={() => setIsDraggingCamZone(false)}
                onPointerCancel={() => setIsDraggingCamZone(false)}
                className="relative aspect-video bg-black rounded-xl border border-slate-800 overflow-hidden touch-none"
              >
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
                />
                {cameraActive ? (
                  trackedZones.map((zone) => {
                    const isWhitelisted =
                      keptTrackIds.includes(zone.id) || Boolean(zone.matchedWhitelistId);
                    if (isWhitelisted) {
                      return (
                        <div
                          key={zone.id}
                          style={{
                            left: `${zone.x}%`,
                            top: `${zone.y}%`,
                            width: `${zone.wPct}%`,
                            height: `${zone.hPct}%`,
                            transform: 'translate(-50%, -50%)',
                          }}
                          className="absolute border border-dashed border-cyan-400/70 rounded-full flex items-end justify-center pb-1 pointer-events-none"
                        >
                          <span className="px-1.5 py-0.5 rounded bg-slate-950/85 text-[10px] font-mono text-cyan-300">
                            {zone.label ?? 'Subject'} · Visible
                          </span>
                        </div>
                      );
                    }
                    return (
                    <div
                      key={zone.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setTrackMode('manual');
                        setIsDraggingCamZone(true);
                        if (camStageRef.current) {
                          const rect = camStageRef.current.getBoundingClientRect();
                          const x = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
                          const y = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
                          setTrackedZones([{ ...zone, x, y, source: 'manual' }]);
                        }
                      }}
                      style={{
                        left: `${zone.x}%`,
                        top: `${zone.y}%`,
                        width: `${zone.wPct}%`,
                        height: `${zone.hPct}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className={`absolute border-2 border-emerald-400/85 backdrop-blur-xl bg-slate-950/25 flex items-center justify-center cursor-move shadow-[0_0_24px_rgba(52,211,153,0.3)] transition-[left,top,width,height] duration-75 ${
                        trackMode === 'body' ? 'rounded-[2.5rem]' : 'rounded-full'
                      }`}
                    >
                      {maskMode === 'emoji' && <span className="text-4xl select-none">🛡️</span>}
                      {maskMode === 'black_bar' && (
                        <div className="w-full h-9 bg-black border border-slate-700 flex items-center justify-center text-[10px] font-mono text-rose-400 font-bold">
                          REDACTED
                        </div>
                      )}
                      {maskMode === 'pixelate' && (
                        <div
                          className="w-full h-full rounded-[inherit] opacity-90"
                          style={{
                            backgroundImage: 'radial-gradient(rgba(255,255,255,0.35) 2px, transparent 0)',
                            backgroundSize: '8px 8px',
                          }}
                        />
                      )}
                    </div>
                    );
                  })
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-3 bg-slate-950/90">
                    <Camera className="w-8 h-8 text-slate-500" />
                    <p className="text-xs text-slate-400 max-w-sm">
                      {cameraError || 'Camera stream paused. Tap Start Camera to test live face & body tracking.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => void startLiveCamera(facingMode)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      Start Camera
                    </button>
                  </div>
                )}

                {cameraActive && (
                  <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                    <div className="flex items-center gap-1.5 bg-slate-950/85 border border-slate-800 rounded-xl p-1 pointer-events-auto">
                      {(['user', 'environment'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => {
                            setFacingMode(mode);
                            void startLiveCamera(mode);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                            facingMode === mode ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {mode === 'user' ? 'Front' : 'Back'}
                        </button>
                      ))}
                    </div>

                    <div className="px-2.5 py-1 rounded-xl bg-slate-950/85 border border-emerald-500/35 text-[11px] font-mono font-bold text-emerald-300 tabular-nums">
                      {trackMode === 'manual'
                        ? 'Manual Lock'
                        : `${resolveVisionTierLabel(activeEngine, telemetry.delegate)} · ${telemetry.avgDetectMs.toFixed(1)}ms`}
                    </div>
                  </div>
                )}
              </div>

              <SubjectWhitelistBar
                trackedZones={trackedZones}
                keptTrackIds={keptTrackIds}
                whitelist={whitelist}
                onToggleKeepTrack={(trackId) => {
                  setKeptTrackIds((prev) =>
                    prev.includes(trackId)
                      ? prev.filter((id) => id !== trackId)
                      : [...prev, trackId]
                  );
                }}
                onEnrollTrack={(zone, label) => {
                  const video = videoRef.current;
                  const desc =
                    zone.descriptor ??
                    (video && video.videoWidth > 0
                      ? buildCompactPatchDescriptor(video, zone, video.videoWidth, video.videoHeight)
                      : [zone.wPct / 100, zone.hPct / 100, 0.5, 0.5]);
                  const entry: WhitelistedFaceEntry = {
                    id: `wl-${Date.now()}`,
                    label,
                    createdAt: new Date().toISOString(),
                    descriptorVector: desc,
                    consentNote: 'Opt-in consent granted on this device',
                  };
                  const next = [entry, ...whitelist].slice(0, 24);
                  setWhitelist(next);
                  saveFaceWhitelist(next);
                  setKeptTrackIds((prev) => (prev.includes(zone.id) ? prev : [...prev, zone.id]));
                  setExportStatus(`Saved "${label}" to local opt-in whitelist.`);
                }}
                onDeleteWhitelistEntry={(id) => {
                  const next = whitelist.filter((w) => w.id !== id);
                  setWhitelist(next);
                  saveFaceWhitelist(next);
                }}
              />
            </div>
          )}
        </div>

        {/* Right: Clean 3-Control Inspector */}
        <div className="xl:col-span-4 bg-slate-900/75 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-5">
          {/* Mask Style */}
          <div className="space-y-2.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
              Mask Style
            </span>
            <div className="grid grid-cols-2 gap-2">
              {MASK_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setMaskMode(opt.id);
                    if (onChange) {
                      onChange((prev) => ({ ...prev, privacyLevel: opt.id }));
                    }
                  }}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    maskMode === opt.id
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Camera Tracking Target (Face / Full Body / Manual) */}
          {sourceMode === 'camera' && (
            <div className="space-y-2.5 pt-2 border-t border-slate-800">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                Follow Mode
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'face' as const, label: 'Face Track' },
                  { id: 'body' as const, label: 'Full Body' },
                  { id: 'manual' as const, label: 'Manual' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    id={`btn-camera-track-${opt.id}`}
                    type="button"
                    onClick={() => {
                      setTrackMode(opt.id);
                      if (opt.id !== 'manual') {
                        trackerStateRef.current.missedFrames = 0;
                        setTrackedZones((prev) => {
                          const first = prev[0] || { id: 'track-0', x: 50, y: 42, wPct: 22, hPct: 34, source: 'cluster_motion' as const };
                          return [
                            {
                              ...first,
                              wPct: opt.id === 'body' ? 28 : 22,
                              hPct: opt.id === 'body' ? 62 : 34,
                            },
                          ];
                        });
                      }
                    }}
                    className={`min-h-[42px] px-2 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      trackMode === opt.id
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                {trackMode === 'manual'
                  ? 'Drag the blur zone anywhere on the video. Tap Face Track or Full Body to resume following.'
                  : 'Automatically follows movement on-device. Drag the blur zone anytime to lock a spot.'}
              </p>

              <AudioAnonymizerControls
                settings={voiceSettings}
                micLevel={micLevel}
                micNotice={micNotice}
                onChange={(patch) => void handleVoiceSettingsChange(patch)}
              />
            </div>
          )}

          {/* Blur Strength + Stamp */}
          {sourceMode === 'photo' && (
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-400">Blur Intensity</span>
                <span className="font-mono font-bold text-emerald-400">{blurStrength}px</span>
              </div>
              <input
                type="range"
                min={10}
                max={44}
                step={2}
                value={blurStrength}
                onChange={(e) => setBlurStrength(Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
              />

              {/* Selected Zone Size & Add/Delete */}
              <div className="pt-2 border-t border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Blur Zones ({zones.length})
                  </span>
                  <button
                    type="button"
                    disabled={!photoUrl}
                    onClick={() => {
                      const z: RedactionZone = {
                        id: `zone-${Date.now()}`,
                        xPercent: 50,
                        yPercent: 50,
                        rxPercent: 11,
                        ryPercent: 14,
                        label: `Zone ${zones.length + 1}`,
                      };
                      setZones((prev) => [...prev, z]);
                      setSelectedZoneId(z.id);
                    }}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-emerald-300 flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Zone</span>
                  </button>
                </div>

                {selectedZone && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-200 truncate">{selectedZone.label || 'Selected Zone'}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          id="btn-zone-keep-toggle"
                          type="button"
                          onClick={() => {
                            setKeptZoneIds((prev) =>
                              prev.includes(selectedZone.id)
                                ? prev.filter((id) => id !== selectedZone.id)
                                : [...prev, selectedZone.id]
                            );
                          }}
                          className={`px-2 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                            keptZoneIds.includes(selectedZone.id)
                              ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                              : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {keptZoneIds.includes(selectedZone.id) ? 'Keep Visible' : 'Redact'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setZones((prev) => prev.filter((z) => z.id !== selectedZone.id));
                            setKeptZoneIds((prev) => prev.filter((id) => id !== selectedZone.id));
                            setSelectedZoneId(null);
                          }}
                          className="text-rose-400 hover:text-rose-300 text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span>Zone Size</span>
                      <span>{Math.round(selectedZone.rxPercent * 2)}%</span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={30}
                      step={1}
                      value={selectedZone.rxPercent}
                      onChange={(e) => {
                        const nextRx = Number(e.target.value);
                        setZones((prev) =>
                          prev.map((z) =>
                            z.id === selectedZone.id ? { ...z, rxPercent: nextRx, ryPercent: Math.round(nextRx * 1.25) } : z
                          )
                        );
                      }}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                  </div>
                )}
              </div>

              <label className="flex items-center justify-between gap-2 text-xs text-slate-300 pt-1 cursor-pointer">
                <span>Add &ldquo;EXIF-Stripped&rdquo; badge corner</span>
                <input
                  type="checkbox"
                  checked={includeStamp}
                  onChange={(e) => setIncludeStamp(e.target.checked)}
                  className="w-4 h-4 accent-emerald-400"
                />
              </label>
            </div>
          )}

          {/* Export Actions */}
          <div className="pt-3 border-t border-slate-800 space-y-2.5">
            <button
              id="btn-save-exif-free-png"
              type="button"
              disabled={sourceMode === 'photo' ? !photoUrl : !cameraActive}
              onClick={() => void handleSaveCleanPhoto(false)}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-40 cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              <Download className="w-4 h-4" />
              <span>Save Clean PNG (Zero EXIF)</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  disabled={sourceMode === 'photo' ? !photoUrl : !cameraActive}
                  onClick={() => void handleSaveCleanPhoto(true)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Share Clean</span>
                </button>
              )}

              {sourceMode === 'camera' && (
                <button
                  type="button"
                  disabled={!cameraActive}
                  onClick={handleToggleCameraClip}
                  className={`min-h-[44px] px-3 py-2 rounded-xl font-bold text-xs border flex items-center justify-center gap-1.5 transition disabled:opacity-40 cursor-pointer ${
                    isRecordingClip
                      ? 'bg-rose-500/20 border-rose-400 text-rose-200 animate-pulse'
                      : 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-200'
                  }`}
                >
                  {isRecordingClip ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
                      <span>Stop ({recordSeconds}s)</span>
                    </>
                  ) : (
                    <>
                      <Video className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Record Clip</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {exportStatus && (
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-mono text-emerald-300 break-words">
                {exportStatus}
              </div>
            )}
          </div>

          <OpticalTelemetryRail
            cacheStatus={cacheStatus}
            tierPreference={visionPrefs.tierPreference}
            onTierPreferenceChange={(pref) => {
              updateVisionPrefs({ tierPreference: pref });
              if (loadedImageRef.current && sourceMode === 'photo') {
                void detectFacesInImage(loadedImageRef.current, { preference: pref });
              }
            }}
            activeEngine={activeEngine}
            downloadProgress={downloadProgress}
            downloadError={downloadError}
            fallbackNotice={fallbackNotice}
            onDownloadModelPack={() => void handleDownloadModelPack()}
            onCancelDownload={() => downloadAbortRef.current?.abort()}
            onPurgeModelPack={() => void handlePurgeModelPack()}
            computeBackend={visionPrefs.computeBackend}
            activeComputeLabel={
              resolveComputeBackend(visionPrefs.computeBackend) === 'webgpu'
                ? 'WebGPU WGSL'
                : resolveComputeBackend(visionPrefs.computeBackend) === 'worker_offscreen'
                  ? 'Offscreen Worker'
                  : 'Canvas2D'
            }
            hasWebGpu={computeCaps.hasWebGpu}
            onComputeBackendChange={(backend) => updateVisionPrefs({ computeBackend: backend })}
            webCodecsReport={webCodecsReport}
            signC2pa={visionPrefs.signC2pa}
            onSignC2paChange={(sign) => updateVisionPrefs({ signC2pa: sign })}
            c2paLastStatus={c2paLastStatus}
            telemetry={telemetry}
            targetFps={visionPrefs.targetFps}
            onTargetFpsChange={(fps) => {
              updateVisionPrefs({ targetFps: fps });
              syncTelemetry(fps);
            }}
            onResetTelemetry={() => {
              profilerRef.current.reset();
              syncTelemetry();
            }}
            minConfidence={visionPrefs.minConfidence}
            onMinConfidenceChange={(val) => {
              updateVisionPrefs({ minConfidence: val });
              if (loadedImageRef.current && sourceMode === 'photo') {
                void detectFacesInImage(loadedImageRef.current, { minConfidence: val });
              }
            }}
            paddingMarginPct={visionPrefs.paddingMarginPct}
            onPaddingMarginPctChange={(val) => {
              updateVisionPrefs({ paddingMarginPct: val });
              applyPaddingToPhotoZones(val);
            }}
            showGuides={visionPrefs.showGuides}
            onShowGuidesChange={(val) => updateVisionPrefs({ showGuides: val })}
            activePolicyHex={activePolicyHex}
            activePolicySummary={activePolicySummary}
            onTriggerRfc9402Policy={handleTriggerRfc9402Policy}
            onExportSignedReceipt={() => void handleExportSignedReceipt()}
            signingReceipt={signingReceipt}
            receiptStatus={receiptStatus}
          />
        </div>
      </div>
    </div>
  );
};

export default PhotoPrivacyRedactor;
