import type { FaceDetector as MediaPipeFaceDetector } from '@mediapipe/tasks-vision';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_VOICE_REDACTION_SETTINGS,
  startAudioAnonymizerSession,
  type AudioAnonymizerSession,
  type VoiceRedactionSettings,
} from '../../lib/audioAnonymizer';
import { embedC2paManifestInMp4, embedC2paManifestInPng } from '../../lib/c2paProvenance';
import { downloadBlob } from '../../lib/downloadBlob';
import {
  createTrackerInternalState,
  LiveTrackMode,
  TrackedCameraZone,
  trackLiveVideoSubjects,
} from '../../lib/liveVisionTracker';
import {
  readFaceWhitelist,
  saveFaceWhitelist,
  type WhitelistedFaceEntry,
} from '../../lib/multiPersonWhitelist';
import { getMediaPipeFaceDetector, type VisionEngineKind } from '../../lib/offlineVisionEngine';
import {
  drawRedactedCompositeFrame,
  exportRedactedPngSnapshot,
  pickSupportedVideoMimeType,
  RedactionZone,
  renderMultiZoneRedactedImage,
} from '../../lib/redactedMediaExport';
import type { StoredVisionPrefs } from '../../lib/redactorSampleScene';
import type { IspTelemetrySnapshot, IspTelemetryProfiler } from '../../lib/visionTelemetryProfiler';
import {
  startWebCodecsRecorder,
  type WebCodecsRecorderSession,
  type WebCodecsSupportReport,
} from '../../lib/webcodecsExporter';
import type { ComputeBackendId } from '../../lib/webgpuRedactor';
import type { CitizenState, DetectionLog, PrivacyLevel } from '../../types';
import { filterActiveZones } from './useBatchPhotoQueue';

interface UseRedactorLiveExportOptions {
  sourceMode: 'photo' | 'camera';
  setSourceMode: (mode: 'photo' | 'camera') => void;
  maskMode: PrivacyLevel;
  blurStrength: number;
  includeStamp: boolean;
  photoUrl: string | null;
  zones: RedactionZone[];
  keptZoneIds: string[];
  selectedZoneId: string | null;
  visionPrefs: StoredVisionPrefs;
  offlineModelPackCached: boolean;
  webCodecsReport: WebCodecsSupportReport | null;
  activePolicyHex: string | null;
  anonymousId: CitizenState['anonymousId'];
  loadedImageRef: React.RefObject<HTMLImageElement | null>;
  previewCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  profilerRef: React.RefObject<IspTelemetryProfiler>;
  lastDetectMsRef: React.RefObject<number>;
  getPixelBuffer: () => HTMLCanvasElement;
  applyComputeRedactionToCanvas: (
    canvas: HTMLCanvasElement,
    img: HTMLImageElement,
    activeZones: RedactionZone[],
    mode: PrivacyLevel,
    strength: number,
    pref: StoredVisionPrefs['computeBackend']
  ) => Promise<ComputeBackendId>;
  syncTelemetry: () => void;
  setTelemetry: (snapshot: IspTelemetrySnapshot) => void;
  setActiveEngine: (engine: VisionEngineKind) => void;
  setFallbackNotice: (msg: string | null) => void;
  setExportStatus: (msg: string | null) => void;
  addLog: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
}

export function useRedactorLiveExport({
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
  offlineModelPackCached,
  webCodecsReport,
  activePolicyHex,
  anonymousId,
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
}: UseRedactorLiveExportOptions) {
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
  const [keptTrackIds, setKeptTrackIds] = useState<string[]>([]);
  const [whitelist, setWhitelist] = useState<WhitelistedFaceEntry[]>(() => readFaceWhitelist());
  const [voiceSettings, setVoiceSettings] = useState<VoiceRedactionSettings>(
    DEFAULT_VOICE_REDACTION_SETTINGS
  );
  const [micLevel, setMicLevel] = useState(0);
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [c2paLastStatus, setC2paLastStatus] = useState<string | null>(null);

  const audioSessionRef = useRef<AudioAnonymizerSession | null>(null);
  const micMeterRafRef = useRef<number | null>(null);
  const whitelistRef = useRef<WhitelistedFaceEntry[]>(whitelist);
  whitelistRef.current = whitelist;

  const trackSampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackerStateRef = useRef(createTrackerInternalState());
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const camStageRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const webCodecsSessionRef = useRef<WebCodecsRecorderSession | null>(null);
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

  const stopLiveCamera = useCallback(() => {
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
  }, []);

  const cleanupLiveExport = useCallback(() => {
    webCodecsSessionRef.current?.abort();
    webCodecsSessionRef.current = null;
    stopVoiceSession();
    stopLiveCamera();
  }, [stopLiveCamera, stopVoiceSession]);

  // Render live redacted photo preview whenever zones, style, or image updates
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
          profilerRef.current.record({
            detectMs: lastDetectMsRef.current,
            composeMs,
            faceCount: activePhotoZones.length,
          });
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
    getPixelBuffer,
    loadedImageRef,
    previewCanvasRef,
    profilerRef,
    lastDetectMsRef,
  ]);

  // Real-time on-device video tracking loop when camera mode is active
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
        offlineModelPackCached &&
        (visionPrefs.tierPreference === 'auto' || visionPrefs.tierPreference === 'mediapipe_blazeface')
      ) {
        try {
          const res = await getMediaPipeFaceDetector('VIDEO', visionPrefs.minConfidence);
          if (!cancelled) {
            mpDetector = res.detector;
            mpDelegate = res.delegate;
            setActiveEngine('mediapipe_blazeface');
            profilerRef.current.setDelegate(res.delegate);
            if (res.fallbackReason) setFallbackNotice(res.fallbackReason);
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
        faceDetector: visionPrefs.tierPreference === 'offline_multi_cluster' ? null : nativeDetector,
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
          profilerRef.current.record({ detectMs, composeMs: 1.4, faceCount: zonesOut.length });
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
    offlineModelPackCached,
    visionPrefs.tierPreference,
    visionPrefs.minConfidence,
    visionPrefs.paddingMarginPct,
    visionPrefs.targetFps,
    profilerRef,
    setActiveEngine,
    setFallbackNotice,
    setTelemetry,
  ]);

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
          anonymousId,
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
        anonymousId,
      });
    };

    if (webCodecsReport?.supported) {
      try {
        const session = await startWebCodecsRecorder({ width: canvas.width, height: canvas.height, fps: 24 });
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

  return {
    camStageRef,
    videoRef,
    cameraActive,
    cameraError,
    facingMode,
    setFacingMode,
    trackMode,
    setTrackMode,
    trackedZones,
    setTrackedZones,
    keptTrackIds,
    setKeptTrackIds,
    whitelist,
    enrollWhitelistEntry: (entry: WhitelistedFaceEntry, trackId: string) => {
      const next = [entry, ...whitelist].slice(0, 24);
      setWhitelist(next);
      saveFaceWhitelist(next);
      setKeptTrackIds((prev) => (prev.includes(trackId) ? prev : [...prev, trackId]));
      setExportStatus(`Saved "${entry.label}" to local opt-in whitelist.`);
    },
    deleteWhitelistEntry: (id: string) => {
      const next = whitelist.filter((w) => w.id !== id);
      setWhitelist(next);
      saveFaceWhitelist(next);
    },
    isDraggingCamZone,
    setIsDraggingCamZone,
    isRecordingClip,
    recordSeconds,
    voiceSettings,
    micLevel,
    micNotice,
    c2paLastStatus,
    resetTrackerFrames: () => {
      trackerStateRef.current.missedFrames = 0;
    },
    stopLiveCamera,
    startLiveCamera,
    cleanupLiveExport,
    handleVoiceSettingsChange,
    handleSaveCleanPhoto,
    handleToggleCameraClip,
  };
}
