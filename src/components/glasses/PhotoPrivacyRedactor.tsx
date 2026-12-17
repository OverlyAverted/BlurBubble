import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  EyeOff,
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
import type { CitizenState, DetectionLog, PrivacyLevel } from '../../types';
import {
  drawRedactedCompositeFrame,
  exportRedactedPngSnapshot,
  pickSupportedVideoMimeType,
  RedactionZone,
  renderMultiZoneRedactedImage,
} from '../../lib/redactedMediaExport';
import {
  createTrackerInternalState,
  LiveTrackMode,
  TrackedCameraZone,
  trackLiveVideoSubjects,
} from '../../lib/liveVisionTracker';

interface PhotoPrivacyRedactorProps {
  citizenState: CitizenState;
  onChange?: (state: CitizenState | ((prev: CitizenState) => CitizenState)) => void;
  addLog: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  onOpenAdvancedHud?: () => void;
}

const MASK_OPTIONS: { id: PrivacyLevel; label: string }[] = [
  { id: 'strict_blur', label: 'Soft Blur' },
  { id: 'pixelate', label: 'Pixelate' },
  { id: 'emoji', label: 'Shield Emoji' },
  { id: 'black_bar', label: 'Black Bar' },
];

function createSampleSceneDataUrl(): string {
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 640;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const grad = ctx.createLinearGradient(0, 0, 960, 640);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 640);

  // Architectural background hints
  ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
  ctx.fillRect(60, 80, 260, 480);
  ctx.fillRect(640, 110, 240, 450);

  // Two stylized subjects for instant blur testing
  const drawPerson = (cx: number, cy: number, color: string) => {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(cx - 85, cy + 75, 170, 210, 45);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58, 74, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx - 20, cy - 10, 7, 0, Math.PI * 2);
    ctx.arc(cx + 20, cy - 10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy + 16, 18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  };

  drawPerson(360, 230, '#cbd5e1');
  drawPerson(620, 255, '#94a3b8');

  return c.toDataURL('image/png');
}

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

  // Cleanup camera & URLs on unmount
  useEffect(() => {
    return () => {
      stopLiveCamera();
    };
  }, []);

  // Re-render photo canvas whenever image, zones, strength, or selected zone changes
  useEffect(() => {
    if (sourceMode !== 'photo' || !loadedImageRef.current || !previewCanvasRef.current) return;
    renderMultiZoneRedactedImage(previewCanvasRef.current, getPixelBuffer(), {
      image: loadedImageRef.current,
      zones,
      defaultMode: maskMode,
      blurStrength,
      showZoneOutlines: true,
      selectedZoneId,
      includeStamp,
    });
  }, [sourceMode, photoUrl, zones, maskMode, blurStrength, selectedZoneId, includeStamp]);

  // Real-time multi-layer Face + Full Body tracker (FaceDetector API + Chrominance/Motion cluster fallback)
  useEffect(() => {
    if (sourceMode !== 'camera' || !cameraActive || trackMode === 'manual') return;
    let cancelled = false;
    let rafId = 0;
    let lastTick = 0;
    let busy = false;

    const FaceDetectorCtor = (window as any).FaceDetector;
    const detector = FaceDetectorCtor ? new FaceDetectorCtor({ fastMode: true, maxDetectedFaces: 4 }) : null;
    if (!trackSampleCanvasRef.current) {
      trackSampleCanvasRef.current = document.createElement('canvas');
    }
    const sampleCanvas = trackSampleCanvasRef.current;

    const tick = (now: number) => {
      if (cancelled) return;
      rafId = requestAnimationFrame(tick);
      if (busy || now - lastTick < 40) return; // ~25 fps smooth tracking without CPU overload
      lastTick = now;

      const video = videoRef.current;
      if (!video || video.readyState < 2) return;

      busy = true;
      const stageRect = camStageRef.current?.getBoundingClientRect();
      const viewportAspect = stageRect && stageRect.height > 0 ? stageRect.width / stageRect.height : 16 / 9;

      void trackLiveVideoSubjects(video, sampleCanvas, trackerStateRef.current, {
        mode: trackMode === 'body' ? 'body' : 'face',
        isMirrored: facingMode === 'user',
        viewportAspect,
        faceDetector: detector,
      })
        .then((zonesOut) => {
          if (!cancelled && zonesOut.length > 0) {
            setTrackedZones(zonesOut);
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
  }, [sourceMode, cameraActive, facingMode, trackMode]);

  const stopLiveCamera = () => {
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
    } catch (err: any) {
      setCameraError(err?.message || 'Camera permission denied or unavailable.');
      setCameraActive(false);
    }
  };

  const detectFacesInImage = async (img: HTMLImageElement) => {
    setDetectingFaces(true);
    setDetectNote(null);
    const w = img.naturalWidth || img.width || 800;
    const h = img.naturalHeight || img.height || 600;
    let foundZones: RedactionZone[] = [];

    try {
      const FaceDetectorCtor = (window as any).FaceDetector;
      if (FaceDetectorCtor) {
        const detector = new FaceDetectorCtor({ fastMode: true, maxDetectedFaces: 12 });
        const detected = await detector.detect(img);
        if (Array.isArray(detected) && detected.length > 0) {
          foundZones = detected.map((face: any, idx: number) => {
            const b = face.boundingBox;
            return {
              id: `face-${Date.now()}-${idx}`,
              xPercent: ((b.x + b.width / 2) / w) * 100,
              yPercent: ((b.y + b.height / 2) / h) * 100,
              rxPercent: Math.max(5, ((b.width / 2) / w) * 100 * 1.25),
              ryPercent: Math.max(6, ((b.height / 2) / h) * 100 * 1.3),
              label: `Face ${idx + 1}`,
            };
          });
          setDetectNote(`Auto-detected ${foundZones.length} face${foundZones.length > 1 ? 's' : ''}. Tap photo to add more.`);
        }
      }
    } catch {
      // Fall back below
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

  const loadPhotoFromUrl = (url: string, name: string) => {
    stopLiveCamera();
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
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        loadPhotoFromUrl(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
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

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  const handleSaveCleanPhoto = async (shareInstead = false) => {
    try {
      const exportCanvas = document.createElement('canvas');
      if (sourceMode === 'photo') {
        if (!loadedImageRef.current) return;
        renderMultiZoneRedactedImage(exportCanvas, getPixelBuffer(), {
          image: loadedImageRef.current,
          zones,
          defaultMode: maskMode,
          blurStrength,
          showZoneOutlines: false,
          includeStamp,
        });
      } else {
        exportCanvas.width = videoRef.current?.videoWidth || 960;
        exportCanvas.height = videoRef.current?.videoHeight || 540;
        const ctx = exportCanvas.getContext('2d');
        if (!ctx) return;
        const primary = trackedZones[0] || { x: 50, y: 42 };
        drawRedactedCompositeFrame(ctx, videoRef.current, getPixelBuffer(), {
          width: exportCanvas.width,
          height: exportCanvas.height,
          isMirrored: facingMode === 'user',
          shouldRedact: true,
          privacyLevel: maskMode,
          emergencyActive: false,
          trackingMode: trackMode === 'body' ? 'body' : 'face',
          blurXPercent: primary.x,
          blurYPercent: primary.y,
          trackedZones,
          anonymousId: citizenState.anonymousId,
        });
      }

      const { blob, filename } = await exportRedactedPngSnapshot(exportCanvas);

      if (shareInstead && navigator.share) {
        const file = new File([blob], filename, { type: 'image/png' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Blurred EXIF-Free Photo' });
          setExportStatus('Shared clean photo (0 bytes EXIF metadata).');
          return;
        }
      }

      triggerBlobDownload(blob, filename);
      setExportStatus(`Saved ${filename} (${zones.length || trackedZones.length || 1} redacted zone${(sourceMode === 'photo' ? zones.length : trackedZones.length) > 1 ? 's' : ''}, EXIF stripped).`);
      addLog({
        deviceModel: sourceMode === 'photo' ? 'ZERO_EXIF_PHOTO_REDACTOR' : 'LIVE_CAMERA_REDACTOR',
        action: 'censored',
        shieldApplied: `SAVED_${maskMode.toUpperCase()}`,
        distance: 0,
        rotatedId: filename.slice(0, 22),
      });
    } catch (err: any) {
      setExportStatus(err?.message || 'Unable to export clean photo.');
    }
  };

  const handleToggleCameraClip = () => {
    if (isRecordingClip) {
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

    const drawLoop = () => {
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
      recordRafRef.current = requestAnimationFrame(drawLoop);
    };
    drawLoop();

    const stream = canvas.captureStream(24);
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
      triggerBlobDownload(new Blob(chunks, { type: outType }), filename);
      setExportStatus(`Saved clean clip (${filename}).`);
    };

    recorder.start(250);
    mediaRecorderRef.current = recorder;
    setRecordSeconds(0);
    setIsRecordingClip(true);
    setExportStatus('Recording redacted clip...');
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
            className="hidden"
            onChange={(e) => {
              handleFilePicked(e.target.files?.[0]);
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
                  handleFilePicked(e.dataTransfer.files?.[0]);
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
                      if (sampleUrl) loadPhotoFromUrl(sampleUrl, 'sample-street-portrait.png');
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
                  trackedZones.map((zone) => (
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
                  ))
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

                    <div className="px-2.5 py-1 rounded-xl bg-slate-950/85 border border-emerald-500/35 text-[11px] font-mono font-bold text-emerald-300">
                      {trackMode === 'manual'
                        ? 'Manual Lock'
                        : trackMode === 'body'
                          ? 'Full-Body Tracking'
                          : trackedZones.length > 1
                            ? `Tracking ${trackedZones.length} Faces`
                            : 'Face Auto-Tracking'}
                    </div>
                  </div>
                )}
              </div>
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
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-200">{selectedZone.label || 'Selected Zone'}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setZones((prev) => prev.filter((z) => z.id !== selectedZone.id));
                          setSelectedZoneId(null);
                        }}
                        className="text-rose-400 hover:text-rose-300 text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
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
        </div>
      </div>
    </div>
  );
};

export default PhotoPrivacyRedactor;
