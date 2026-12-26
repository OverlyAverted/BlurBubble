import { Camera, ImagePlus, ShieldCheck } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  clearVisionModelCache,
  detectFacesWithTelemetry,
  detectVisionEngineCapability,
  disposeMediaPipeDetectors,
  downloadAndCacheVisionModelPack,
  inspectVisionCacheStatus,
  notifyVisionWebGlContextLost,
  resolveVisionTierLabel,
  type VisionCapabilityStatus,
  type VisionEngineKind,
  type VisionModelDownloadProgress,
  type VisionTierPreference,
} from '../../lib/offlineVisionEngine';
import type { RedactionZone } from '../../lib/redactedMediaExport';
import { signVisionBenchmarkReceipt } from '../../lib/visionBenchmarkReceipt';
import {
  IspTelemetryProfiler,
  type IspTelemetrySnapshot,
  type TargetFpsBudget,
} from '../../lib/visionTelemetryProfiler';
import {
  readVisionPrefs,
  saveVisionPrefs,
  type StoredVisionPrefs,
} from '../../lib/redactorSampleScene';
import { downloadBlob } from '../../lib/downloadBlob';
import {
  detectComputeCapabilities,
  resolveComputeBackend,
} from '../../lib/webgpuRedactor';
import {
  probeWebCodecsSupport,
  type WebCodecsSupportReport,
} from '../../lib/webcodecsExporter';
import type { CitizenState, DetectionLog, PrivacyLevel } from '../../types';
import { OpticalTelemetryRail, type Rfc9402PolicyPreset } from './OpticalTelemetryRail';
import { useBatchPhotoQueue } from './useBatchPhotoQueue';
import { RedactorPhotoStage } from './RedactorPhotoStage';
import { RedactorCameraStage } from './RedactorCameraStage';
import { RedactorInspectorControls } from './RedactorInspectorControls';
import {
  buildAndDecodeRfc9402PolicyPreset,
  useRedactorCompute,
} from './useRedactorCompute';
import { useRedactorLiveExport } from './useRedactorLiveExport';
import { SmartRedactionToolsBar } from './SmartRedactionToolsBar';
import { LiveRxRedactionBridge } from './LiveRxRedactionBridge';
import { MetadataAndCloakWorkbench } from './MetadataAndCloakWorkbench';
import { AudioFileRedactorPanel } from './AudioFileRedactorPanel';
import { UltrasonicBeaconDetector } from './UltrasonicBeaconDetector';

interface PhotoPrivacyRedactorProps {
  citizenState: CitizenState;
  onChange?: (state: CitizenState | ((prev: CitizenState) => CitizenState)) => void;
  addLog: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  onOpenAdvancedHud?: () => void;
}

export const PhotoPrivacyRedactor: React.FC<PhotoPrivacyRedactorProps> = ({
  citizenState,
  onChange,
  addLog,
  onOpenAdvancedHud,
}) => {
  const [sourceMode, setSourceMode] = useState<'photo' | 'camera'>('photo');
  const [extraTool, setExtraTool] = useState<'none' | 'metadata' | 'audio' | 'ultrasonic'>('none');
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

  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [keptZoneIds, setKeptZoneIds] = useState<string[]>([]);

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

  const { applyComputeRedactionToCanvas, terminateWorker } = useRedactorCompute();

  const getPixelBuffer = useCallback(() => {
    if (!pixelBufferRef.current) {
      pixelBufferRef.current = document.createElement('canvas');
    }
    return pixelBufferRef.current;
  }, []);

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

  useEffect(() => {
    if (batchQueue.activeItemId && zones.length > 0) {
      batchQueue.syncActiveZones(batchQueue.activeItemId, zones, keptZoneIds);
    }
  }, [zones, keptZoneIds]);

  const liveExport = useRedactorLiveExport({
    sourceMode,
    setSourceMode,
    maskMode,
    blurStrength,
    includeStamp,
    photoUrl,
    zones,
    keptZoneIds,
    selectedZoneId,
    visionPrefs,
    offlineModelPackCached: cacheStatus.offlineModelPackCached,
    webCodecsReport,
    activePolicyHex,
    anonymousId: citizenState.anonymousId,
    loadedImageRef,
    previewCanvasRef,
    profilerRef,
    lastDetectMsRef,
    getPixelBuffer,
    applyComputeRedactionToCanvas,
    syncTelemetry,
    setTelemetry,
    setActiveEngine,
    setFallbackNotice,
    setExportStatus,
    addLog,
  });
  const { stopLiveCamera, cleanupLiveExport } = liveExport;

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
      terminateWorker();
      cleanupLiveExport();
      disposeMediaPipeDetectors();
    };
  }, [cleanupLiveExport, terminateWorker]);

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
      if (result.fallbackReason) setFallbackNotice(result.fallbackReason);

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
        profilerRef.current.record({ detectMs: result.detectMs, composeMs: 0.4, faceCount: 0 });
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
    const decoded = buildAndDecodeRfc9402PolicyPreset(presetId);
    if (!decoded) return;

    setMaskMode(decoded.privacyLevel);
    updateVisionPrefs({ paddingMarginPct: decoded.nextPadding });
    applyPaddingToPhotoZones(decoded.nextPadding);
    setActivePolicyHex(decoded.hex);
    setActivePolicySummary(decoded.summary);
    if (onChange) {
      onChange((prev) => ({ ...prev, privacyLevel: decoded.privacyLevel }));
    }
    addLog({
      deviceModel: 'RFC9402_POLICY_RX',
      action: 'censored',
      shieldApplied: `${decoded.privacyLevel.toUpperCase()}_${decoded.childTag ? 'CHILD' : 'STD'}`,
      distance: 1,
      rotatedId: decoded.checksumHex,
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
                sourceMode === 'photo' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ImagePlus className="w-4 h-4" />
              <span>Photo Upload</span>
            </button>
            <button
              id="redactor-mode-camera-btn"
              type="button"
              onClick={() => void liveExport.startLiveCamera(liveExport.facingMode)}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                sourceMode === 'camera' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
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
            <RedactorPhotoStage
              photoUrl={photoUrl}
              photoFilename={photoFilename}
              photoDims={photoDims}
              isDraggingFile={isDraggingFile}
              setIsDraggingFile={setIsDraggingFile}
              detectingFaces={detectingFaces}
              detectNote={detectNote}
              fileInputRef={fileInputRef}
              previewCanvasRef={previewCanvasRef}
              onMultipleFilesPicked={handleMultipleFilesPicked}
              onLoadSamplePhoto={(url, name) => loadPhotoFromUrl(url, name, true)}
              onClearPhoto={() => {
                setPhotoUrl(null);
                setZones([]);
                setSelectedZoneId(null);
                loadedImageRef.current = null;
              }}
              onCanvasPointerDown={handleCanvasPointerDown}
              onCanvasPointerMove={handleCanvasPointerMove}
              onCanvasPointerUp={handleCanvasPointerUp}
              batchItems={batchQueue.items}
              activeBatchItemId={batchQueue.activeItemId}
              isExportingZip={batchQueue.isExportingZip}
              zipProgress={batchQueue.zipProgress}
              onSelectBatchItem={(id) => {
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
              onAddBatchFiles={(files) => void batchQueue.addFiles(files)}
              onRemoveBatchItem={(id) => batchQueue.removeItem(id)}
              onClearBatchAll={() => batchQueue.clearAll()}
              onExportBatchZip={() => void batchQueue.exportZip()}
              onApplyBatchRuleToAll={(rule) => {
                setKeptZoneIds([]);
                batchQueue.applyRuleToAll(rule);
              }}
            />
          ) : (
            <RedactorCameraStage
              camStageRef={liveExport.camStageRef}
              videoRef={liveExport.videoRef}
              cameraActive={liveExport.cameraActive}
              cameraError={liveExport.cameraError}
              facingMode={liveExport.facingMode}
              trackMode={liveExport.trackMode}
              maskMode={maskMode}
              trackedZones={liveExport.trackedZones}
              keptTrackIds={liveExport.keptTrackIds}
              whitelist={liveExport.whitelist}
              isDraggingCamZone={liveExport.isDraggingCamZone}
              activeEngine={activeEngine}
              telemetry={telemetry}
              onSetDraggingCamZone={liveExport.setIsDraggingCamZone}
              onSetTrackMode={liveExport.setTrackMode}
              onSetTrackedZones={liveExport.setTrackedZones}
              onStartCamera={(mode) => void liveExport.startLiveCamera(mode)}
              onSetFacingMode={liveExport.setFacingMode}
              onToggleKeepTrack={(trackId) => {
                liveExport.setKeptTrackIds((prev) =>
                  prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId]
                );
              }}
              onEnrollWhitelistEntry={liveExport.enrollWhitelistEntry}
              onDeleteWhitelistEntry={liveExport.deleteWhitelistEntry}
            />
          )}
        </div>

        <div className="xl:col-span-4 bg-slate-900/75 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-5">
          <RedactorInspectorControls
            sourceMode={sourceMode}
            maskMode={maskMode}
            trackMode={liveExport.trackMode}
            blurStrength={blurStrength}
            includeStamp={includeStamp}
            photoUrl={photoUrl}
            cameraActive={liveExport.cameraActive}
            zones={zones}
            selectedZone={selectedZone}
            keptZoneIds={keptZoneIds}
            voiceSettings={liveExport.voiceSettings}
            micLevel={liveExport.micLevel}
            micNotice={liveExport.micNotice}
            isRecordingClip={liveExport.isRecordingClip}
            recordSeconds={liveExport.recordSeconds}
            exportStatus={exportStatus}
            onSelectMaskMode={(mode) => {
              setMaskMode(mode);
              if (onChange) onChange((prev) => ({ ...prev, privacyLevel: mode }));
            }}
            onSelectTrackMode={liveExport.setTrackMode}
            onResetTrackerFrames={liveExport.resetTrackerFrames}
            onSetTrackedZones={liveExport.setTrackedZones}
            onVoiceSettingsChange={(patch) => void liveExport.handleVoiceSettingsChange(patch)}
            onBlurStrengthChange={setBlurStrength}
            onAddPhotoZone={() => {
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
            onToggleKeepZone={(zoneId) => {
              setKeptZoneIds((prev) =>
                prev.includes(zoneId) ? prev.filter((id) => id !== zoneId) : [...prev, zoneId]
              );
            }}
            onRemoveZone={(zoneId) => {
              setZones((prev) => prev.filter((z) => z.id !== zoneId));
              setKeptZoneIds((prev) => prev.filter((id) => id !== zoneId));
              setSelectedZoneId(null);
            }}
            onResizeSelectedZone={(zoneId, nextRx) => {
              setZones((prev) =>
                prev.map((z) =>
                  z.id === zoneId ? { ...z, rxPercent: nextRx, ryPercent: Math.round(nextRx * 1.25) } : z
                )
              );
            }}
            onIncludeStampChange={setIncludeStamp}
            onSaveCleanPhoto={(shareInstead) => void liveExport.handleSaveCleanPhoto(shareInstead)}
            onToggleCameraClip={() => void liveExport.handleToggleCameraClip()}
          />

          <SmartRedactionToolsBar
            sourceMode={sourceMode}
            loadedImageRef={loadedImageRef}
            previewCanvasRef={previewCanvasRef}
            hasPhoto={Boolean(photoUrl)}
            onAddDetectedZones={(detected, summary) => {
              setZones((prev) => [...prev, ...detected]);
              if (detected[0]) setSelectedZoneId(detected[0].id);
              setExportStatus(summary);
            }}
            onApplyVoiceProfile={(pitchSemitones, label) => {
              void liveExport.handleVoiceSettingsChange({
                enabled: true,
                mode: 'pitch_shift',
                shiftSemitones: pitchSemitones,
              });
              setExportStatus(`Applied ${label} voice defense profile (${pitchSemitones > 0 ? `+${pitchSemitones}` : pitchSemitones} st).`);
            }}
          />

          <LiveRxRedactionBridge
            zones={zones}
            onApplyDirective={({ maskMode: nextMask, keptZoneIds: nextKept, summary }) => {
              setMaskMode(nextMask);
              setKeptZoneIds(nextKept);
              setExportStatus(summary);
            }}
          />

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
            c2paLastStatus={liveExport.c2paLastStatus}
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

      {/* On-Device Media & Acoustic Shield Companion Tools */}
      <div className="pt-2 space-y-3">
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-900 pt-4">
          <span className="text-xs text-slate-400 mr-1">More on-device tools:</span>
          {([
            { id: 'metadata', label: 'Metadata, C2PA & Cloak' },
            { id: 'audio', label: 'Audio Clip Redactor' },
            { id: 'ultrasonic', label: 'Ultrasonic Sweep (18–22 kHz)' },
          ] as const).map((tool) => {
            const active = extraTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setExtraTool(active ? 'none' : tool.id)}
                className={`min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap border ${
                  active
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-900/70 hover:bg-slate-900 border-slate-800 text-slate-300'
                }`}
              >
                {tool.label}
              </button>
            );
          })}
        </div>

        {extraTool === 'metadata' && <MetadataAndCloakWorkbench />}
        {extraTool === 'audio' && <AudioFileRedactorPanel />}
        {extraTool === 'ultrasonic' && (
          <UltrasonicBeaconDetector
            onEventLogged={(ev) =>
              addLog({
                deviceModel: `Ultrasonic ${(ev.peakFreqHz / 1000).toFixed(2)} kHz`,
                action: 'discovered',
                shieldApplied: `${ev.classification.replace('_', ' ')} (+${ev.snrDb} dB, ${(ev.durationMs / 1000).toFixed(1)}s)`,
                distance: 0,
                rotatedId: ev.id,
              })
            }
          />
        )}
      </div>
    </div>
  );
};

export default PhotoPrivacyRedactor;
