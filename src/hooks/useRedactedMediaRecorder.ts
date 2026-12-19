import { useEffect, useRef, useState } from 'react';
import {
  drawRedactedCompositeFrame,
  exportRedactedPngSnapshot,
  pickSupportedVideoMimeType,
} from '../lib/redactedMediaExport';
import { CitizenState, DetectionLog } from '../types';

interface UseRedactedMediaRecorderProps {
  citizenState: CitizenState;
  addLog: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  activeTab: 'webcam' | 'street' | 'scanner' | 'heatmap' | 'audio-lab';
  blurPosition: { x: number; y: number; scale?: number };
  aiTrackingMode: 'static' | 'face' | 'body';
  playHudSound: (type: 'beep' | 'success' | 'sweep' | 'shutdown' | 'alarm' | 'static') => void;
}

export function useRedactedMediaRecorder({
  citizenState,
  addLog,
  activeTab,
  blurPosition,
  aiTrackingMode,
  playHudSound,
}: UseRedactedMediaRecorderProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const webcamSessionRef = useRef<number>(0);
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [useVirtualWebcam, setUseVirtualWebcam] = useState(false);
  const [webcamFacingMode, setWebcamFacingMode] = useState<'user' | 'environment'>('user');
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedWebcamId, setSelectedWebcamId] = useState<string>('');
  const [detectedCameraFps, setDetectedCameraFps] = useState<number>(60);

  const [isRecordingRedactedVideo, setIsRecordingRedactedVideo] = useState(false);
  const [redactedRecordSeconds, setRedactedRecordSeconds] = useState(0);
  const [mediaExportStatus, setMediaExportStatus] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaRenderRafRef = useRef<number | null>(null);
  const mediaTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const latestCaptureParamsRef = useRef({
    blurX: 50,
    blurY: 40,
    privacyLevel: citizenState.privacyLevel,
    shouldRedact: true,
    emergencyActive: false,
    isMirrored: true,
    trackingMode: 'face' as 'face' | 'body',
    anonymousId: citizenState.anonymousId,
  });

  latestCaptureParamsRef.current = {
    blurX: blurPosition.x,
    blurY: blurPosition.y,
    privacyLevel: citizenState.privacyLevel,
    shouldRedact: Boolean(citizenState.emergencyPrivacyActive || (citizenState.isBroadcasting && !citizenState.overrideActive)),
    emergencyActive: Boolean(citizenState.emergencyPrivacyActive),
    isMirrored: webcamFacingMode === 'user' && !selectedWebcamId,
    trackingMode: aiTrackingMode === 'body' ? 'body' : 'face',
    anonymousId: citizenState.anonymousId,
  };

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      navigator.mediaDevices
        .enumerateDevices()
        .then((devices) => {
          setAvailableCameras(devices.filter((d) => d.kind === 'videoinput'));
        })
        .catch((err) => console.warn('enumerateDevices failed: ', err));
    }
  }, [webcamActive]);

  const startWebcam = async () => {
    const session = ++webcamSessionRef.current;
    try {
      setWebcamError(null);
      setUseVirtualWebcam(false);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setWebcamError('Camera hardware API not supported in this browser environment. Switched to Virtual NPU Simulation.');
        setWebcamActive(false);
        setUseVirtualWebcam(true);
        return;
      }

      let stream: MediaStream | null = null;
      try {
        const videoConstraints: MediaTrackConstraints = {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 60, max: 240 },
        };

        if (selectedWebcamId) {
          videoConstraints.deviceId = { ideal: selectedWebcamId };
        } else if (webcamFacingMode) {
          videoConstraints.facingMode = { ideal: webcamFacingMode };
        }

        stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }

      if (!stream || session !== webcamSessionRef.current) {
        if (stream) stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const settings = videoTrack.getSettings();
        if (settings.frameRate) {
          const fps = Math.round(settings.frameRate);
          setDetectedCameraFps(fps > 0 ? fps : 60);
          addLog({
            deviceModel: 'CAMERA_HARDWARE',
            action: 'discovered',
            shieldApplied: 'DYNAMIC_FPS_SYNC_INITIALIZED',
            distance: 0,
            rotatedId: `${fps}HZ_CAP`,
          });
        }
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch((e) => {
          if (e.name !== 'AbortError' && !e.message?.includes('interrupted')) {
            console.warn('Video play safely ignored: ', e);
          }
        });
        setWebcamActive(true);
      }
    } catch (err: any) {
      if (session !== webcamSessionRef.current) return;

      const isNotFound =
        err?.name === 'NotFoundError' ||
        err?.name === 'DevicesNotFoundError' ||
        err?.message?.includes('Requested device not found') ||
        err?.message?.includes('device not found');
      const isPermissionDenied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';

      if (isNotFound) {
        setWebcamError('No physical camera device detected on this system. Virtual NPU Simulation is active.');
      } else if (isPermissionDenied) {
        setWebcamError('Camera permission was not granted. Virtual NPU Simulation is active.');
      } else {
        setWebcamError('Camera unavailable. Virtual NPU Simulation is active.');
      }

      setWebcamActive(false);
      setUseVirtualWebcam(true);
    }
  };

  const stopWebcam = () => {
    webcamSessionRef.current++;
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setWebcamActive(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'webcam') {
      startWebcam();
    } else {
      stopWebcam();
    }
    return () => stopWebcam();
  }, [activeTab, webcamFacingMode, selectedWebcamId]);

  const stopRedactedVideoRecording = () => {
    if (mediaRenderRafRef.current !== null) {
      cancelAnimationFrame(mediaRenderRafRef.current);
      mediaRenderRafRef.current = null;
    }
    if (mediaTimerRef.current !== null) {
      clearInterval(mediaTimerRef.current);
      mediaTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsRecordingRedactedVideo(false);
  };

  useEffect(() => {
    return () => {
      stopRedactedVideoRecording();
    };
  }, []);

  const handleCaptureRedactedPhoto = async () => {
    try {
      const width = 640;
      const height = 480;
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = width;
      exportCanvas.height = height;
      const pixelBufCanvas = document.createElement('canvas');
      const ctx = exportCanvas.getContext('2d');
      if (!ctx) return;

      const p = latestCaptureParamsRef.current;
      drawRedactedCompositeFrame(ctx, useVirtualWebcam ? null : videoRef.current, pixelBufCanvas, {
        width,
        height,
        isMirrored: p.isMirrored,
        shouldRedact: p.shouldRedact,
        privacyLevel: p.privacyLevel,
        emergencyActive: p.emergencyActive,
        trackingMode: p.trackingMode,
        blurXPercent: p.blurX,
        blurYPercent: p.blurY,
        anonymousId: p.anonymousId,
      });

      const { blob, filename } = await exportRedactedPngSnapshot(exportCanvas);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      playHudSound('success');
      setMediaExportStatus(`Saved EXIF-stripped PNG (${filename})`);
      addLog({
        deviceModel: 'OPTICAL_EXPORTER',
        action: 'censored',
        shieldApplied: 'REDACTED_PHOTO_EXPORTED',
        distance: 0,
        rotatedId: filename.slice(0, 24),
      });
    } catch (err: any) {
      setMediaExportStatus(err?.message || 'Failed to export redacted snapshot.');
    }
  };

  const handleToggleRedactedVideoRecording = () => {
    if (isRecordingRedactedVideo) {
      stopRedactedVideoRecording();
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setMediaExportStatus('Video recording (MediaRecorder) is unavailable in this browser.');
      return;
    }

    try {
      const width = 640;
      const height = 480;
      const recCanvas = document.createElement('canvas');
      recCanvas.width = width;
      recCanvas.height = height;
      const pixelBufCanvas = document.createElement('canvas');
      const ctx = recCanvas.getContext('2d');
      if (!ctx) return;

      const renderFrame = () => {
        const p = latestCaptureParamsRef.current;
        drawRedactedCompositeFrame(ctx, useVirtualWebcam ? null : videoRef.current, pixelBufCanvas, {
          width,
          height,
          isMirrored: p.isMirrored,
          shouldRedact: p.shouldRedact,
          privacyLevel: p.privacyLevel,
          emergencyActive: p.emergencyActive,
          trackingMode: p.trackingMode,
          blurXPercent: p.blurX,
          blurYPercent: p.blurY,
          anonymousId: p.anonymousId,
        });
        mediaRenderRafRef.current = requestAnimationFrame(renderFrame);
      };

      renderFrame();

      const stream = recCanvas.captureStream(30);
      mediaStreamRef.current = stream;
      const mimeType = pickSupportedVideoMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      recorder.onstop = () => {
        if (mediaRenderRafRef.current !== null) {
          cancelAnimationFrame(mediaRenderRafRef.current);
          mediaRenderRafRef.current = null;
        }
        if (mediaTimerRef.current !== null) {
          clearInterval(mediaTimerRef.current);
          mediaTimerRef.current = null;
        }
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
        setIsRecordingRedactedVideo(false);

        if (chunks.length === 0) return;
        const outType = mimeType || 'video/webm';
        const ext = outType.includes('mp4') ? 'mp4' : 'webm';
        const filename = `blurbubble-redacted-${Date.now()}.${ext}`;
        const blob = new Blob(chunks, { type: outType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);

        playHudSound('success');
        setMediaExportStatus(`Saved redacted video (${filename})`);
        addLog({
          deviceModel: 'OPTICAL_EXPORTER',
          action: 'censored',
          shieldApplied: 'REDACTED_VIDEO_SAVED',
          distance: 0,
          rotatedId: filename.slice(0, 24),
        });
      };

      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setRedactedRecordSeconds(0);
      setIsRecordingRedactedVideo(true);
      setMediaExportStatus('Recording redacted stream (metadata stripped)...');
      playHudSound('beep');
      mediaTimerRef.current = setInterval(() => {
        setRedactedRecordSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      stopRedactedVideoRecording();
      setMediaExportStatus(err?.message || 'Unable to start video recording.');
    }
  };

  return {
    videoRef,
    webcamActive,
    webcamError,
    useVirtualWebcam,
    webcamFacingMode,
    setWebcamFacingMode,
    availableCameras,
    selectedWebcamId,
    setSelectedWebcamId,
    detectedCameraFps,
    isRecordingRedactedVideo,
    redactedRecordSeconds,
    mediaExportStatus,
    startWebcam,
    handleCaptureRedactedPhoto,
    handleToggleRedactedVideoRecording,
  };
}
