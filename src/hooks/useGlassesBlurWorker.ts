import React, { useEffect, useRef, useState } from 'react';
import { PrivacyLevel } from '../types';

interface UseGlassesBlurWorkerParams {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  wasmCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  useVirtualWebcam: boolean;
  privacyLevel: PrivacyLevel;
  rangeMeters: number;
  emergencyPrivacyActive?: boolean;
  anonymousId: string;
  blurPosition: { x: number; y: number; scale?: number };
  aiTrackingMode: 'static' | 'face' | 'body';
  trackingFpsLimit: number | 'auto';
  detectedCameraFps: number;
  webcamFacingMode: 'user' | 'environment';
  selectedWebcamId: string;
}

export function useGlassesBlurWorker({
  videoRef,
  wasmCanvasRef,
  useVirtualWebcam,
  privacyLevel,
  rangeMeters,
  emergencyPrivacyActive,
  anonymousId,
  blurPosition,
  aiTrackingMode,
  trackingFpsLimit,
  detectedCameraFps,
  webcamFacingMode,
  selectedWebcamId,
}: UseGlassesBlurWorkerParams) {
  const [wasmStats, setWasmStats] = useState({ wasmLatency: 0, jsLatency: 0, fps: 60, wasmActive: false });
  const workerRef = useRef<Worker | null>(null);
  const isWorkerBusy = useRef<boolean>(false);

  // Initialize Web Worker for high-frequency background image processing
  useEffect(() => {
    const worker = new Worker(new URL('../lib/blur.worker.ts', import.meta.url), {
      type: 'module',
    });

    workerRef.current = worker;

    worker.onmessage = (e) => {
      const { pixels, duration, wasmActive } = e.data;
      isWorkerBusy.current = false;

      const canvas = wasmCanvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;

      const imgData = new ImageData(new Uint8ClampedArray(pixels), w, h);
      ctx.putImageData(imgData, 0, 0);

      if (privacyLevel === 'emoji') {
        ctx.font = `${Math.round(w * 0.45)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const emojis = ['🤫', '🕶️', '🔒', '🛡️', '👽', '👁️'];
        const charCode = anonymousId ? anonymousId.charCodeAt(0) : 65;
        ctx.fillText(emojis[charCode % 6], w / 2, h / 2);
      }

      setWasmStats((prev) => ({
        ...prev,
        wasmLatency: wasmActive ? parseFloat(duration.toFixed(2)) : 0,
        jsLatency: !wasmActive ? parseFloat(duration.toFixed(2)) : 0,
        wasmActive,
      }));
    };

    return () => {
      worker.terminate();
    };
  }, [privacyLevel, anonymousId, wasmCanvasRef]);

  // High-performance vectorized frame loop
  useEffect(() => {
    let scheduleId: any;
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsVal = 60;

    const offscreenCanvas = document.createElement('canvas');
    const offscreenCtx = offscreenCanvas.getContext('2d', { willReadFrequently: true });

    const scheduleNextFrame = (callback: () => void) => {
      const video = videoRef.current;
      if (trackingFpsLimit === 'auto') {
        if (!useVirtualWebcam && video && (video as any).requestVideoFrameCallback) {
          return (video as any).requestVideoFrameCallback(callback);
        }
        return requestAnimationFrame(callback);
      }
      const delay = 1000 / (trackingFpsLimit as number);
      return setTimeout(callback, delay);
    };

    const cancelScheduledFrame = (id: any) => {
      const video = videoRef.current;
      if (trackingFpsLimit === 'auto') {
        if (!useVirtualWebcam && video && (video as any).cancelVideoFrameCallback) {
          (video as any).cancelVideoFrameCallback(id);
        } else {
          cancelAnimationFrame(id);
        }
      } else {
        clearTimeout(id);
      }
    };

    const renderLoop = () => {
      const canvas = wasmCanvasRef.current;
      if (!canvas || !offscreenCtx) {
        scheduleId = scheduleNextFrame(renderLoop);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;

      frameCount++;
      const now = performance.now();
      if (now - lastTime >= 1000) {
        fpsVal = Math.round((frameCount * 1000) / (now - lastTime));
        frameCount = 0;
        lastTime = now;
        setWasmStats((prev) => ({ ...prev, fps: fpsVal }));
      }

      let sourceLoaded = false;
      const isMirrored = webcamFacingMode === 'user' && !selectedWebcamId;

      if (!useVirtualWebcam && videoRef.current && videoRef.current.readyState >= 2) {
        const video = videoRef.current;
        const vW = video.videoWidth || 640;
        const vH = video.videoHeight || 480;

        const centerPercentX = isMirrored ? 1 - blurPosition.x / 100 : blurPosition.x / 100;
        const centerPercentY = blurPosition.y / 100;

        const cropW = aiTrackingMode === 'body' ? Math.round(vW * 0.22) : Math.round(vW * 0.25);
        const cropH = aiTrackingMode === 'body' ? Math.round(vH * 0.5) : Math.round(vW * 0.25);

        const cropX = Math.max(0, Math.min(vW - cropW, Math.round(centerPercentX * vW - cropW / 2)));
        const cropY = Math.max(0, Math.min(vH - cropH, Math.round(centerPercentY * vH - cropH / 2)));

        offscreenCanvas.width = w;
        offscreenCanvas.height = h;

        offscreenCtx.clearRect(0, 0, w, h);
        offscreenCtx.save();
        if (isMirrored) {
          offscreenCtx.scale(-1, 1);
          offscreenCtx.drawImage(video, cropX, cropY, cropW, cropH, -w, 0, w, h);
        } else {
          offscreenCtx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, w, h);
        }
        offscreenCtx.restore();
        sourceLoaded = true;
      } else {
        offscreenCanvas.width = w;
        offscreenCanvas.height = h;
        offscreenCtx.fillStyle = '#0a0f1d';
        offscreenCtx.fillRect(0, 0, w, h);

        offscreenCtx.strokeStyle = 'rgba(6, 182, 212, 0.12)';
        offscreenCtx.lineWidth = 1;
        for (let i = 0; i < w; i += 16) {
          offscreenCtx.beginPath();
          offscreenCtx.moveTo(i, 0);
          offscreenCtx.lineTo(i, h);
          offscreenCtx.stroke();
        }
        for (let i = 0; i < h; i += 16) {
          offscreenCtx.beginPath();
          offscreenCtx.moveTo(0, i);
          offscreenCtx.lineTo(w, i);
          offscreenCtx.stroke();
        }

        const pulse = 1 + Math.sin(performance.now() * 0.005) * 0.04;
        const cx = w / 2;
        const cy = h / 2;
        const rx = w * 0.32 * pulse;
        const ry = h * 0.42 * pulse;

        const faceGrad = offscreenCtx.createRadialGradient(cx, cy - ry * 0.1, rx * 0.2, cx, cy, ry);
        faceGrad.addColorStop(0, '#f2d6c1');
        faceGrad.addColorStop(0.6, '#d9a07b');
        faceGrad.addColorStop(1, '#9e623f');

        offscreenCtx.save();
        offscreenCtx.beginPath();
        offscreenCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        offscreenCtx.fillStyle = faceGrad;
        offscreenCtx.fill();
        offscreenCtx.strokeStyle = 'rgba(52, 211, 153, 0.8)';
        offscreenCtx.lineWidth = 1.5;
        offscreenCtx.stroke();

        offscreenCtx.fillStyle = '#2d1b11';
        offscreenCtx.beginPath();
        offscreenCtx.ellipse(cx - rx * 0.4, cy - ry * 0.15, rx * 0.14, ry * 0.08, 0, 0, Math.PI * 2);
        offscreenCtx.ellipse(cx + rx * 0.4, cy - ry * 0.15, rx * 0.14, ry * 0.08, 0, 0, Math.PI * 2);
        offscreenCtx.fill();

        offscreenCtx.fillStyle = '#38bdf8';
        offscreenCtx.beginPath();
        offscreenCtx.arc(cx - rx * 0.4, cy - ry * 0.15, rx * 0.06, 0, Math.PI * 2);
        offscreenCtx.arc(cx + rx * 0.4, cy - ry * 0.15, rx * 0.06, 0, Math.PI * 2);
        offscreenCtx.fill();

        offscreenCtx.fillStyle = '#b85353';
        offscreenCtx.beginPath();
        offscreenCtx.ellipse(cx, cy + ry * 0.45, rx * 0.28, ry * 0.08, 0, 0, Math.PI * 2);
        offscreenCtx.fill();

        offscreenCtx.restore();
        sourceLoaded = true;
      }

      if (sourceLoaded) {
        const isPrivacyActive =
          privacyLevel === 'strict_blur' ||
          privacyLevel === 'pixelate' ||
          privacyLevel === 'emoji' ||
          emergencyPrivacyActive;

        if (isPrivacyActive && workerRef.current && !isWorkerBusy.current) {
          const imgData = offscreenCtx.getImageData(0, 0, w, h);
          isWorkerBusy.current = true;
          workerRef.current.postMessage(
            {
              pixels: imgData.data.buffer,
              width: w,
              height: h,
              privacyLevel,
              rangeMeters,
              emergencyPrivacyActive,
            },
            [imgData.data.buffer]
          );
        } else if (!isPrivacyActive) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(offscreenCanvas, 0, 0);
          }
        }
      }

      scheduleId = scheduleNextFrame(renderLoop);
    };

    scheduleId = scheduleNextFrame(renderLoop);
    return () => cancelScheduledFrame(scheduleId);
  }, [
    useVirtualWebcam,
    privacyLevel,
    rangeMeters,
    emergencyPrivacyActive,
    blurPosition,
    aiTrackingMode,
    trackingFpsLimit,
    detectedCameraFps,
    webcamFacingMode,
    selectedWebcamId,
    videoRef,
    wasmCanvasRef,
  ]);

  return wasmStats;
}
