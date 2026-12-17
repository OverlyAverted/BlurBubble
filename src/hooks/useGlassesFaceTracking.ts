import React, { useEffect } from 'react';
import { mapCoordsWithAspectCrop } from '../lib/glassesHudHelpers';

interface UseGlassesFaceTrackingParams {
  aiTrackingActive: boolean;
  aiTrackingMode: 'static' | 'face' | 'body';
  aiSwaySpeed: number;
  activeTab: 'webcam' | 'street' | 'scanner' | 'heatmap' | 'audio-lab';
  webcamActive: boolean;
  useVirtualWebcam: boolean;
  useEdgeAiModel: boolean;
  trackingFpsLimit: number | 'auto';
  detectedCameraFps: number;
  kalmanEnabled: boolean;
  kalmanQ: number;
  kalmanR: number;
  webcamFacingMode: 'user' | 'environment';
  selectedWebcamId: string;
  calibrationXOffset: number;
  calibrationYOffset: number;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  kalmanXStateRef: React.MutableRefObject<{ x: number; p: number }>;
  kalmanYStateRef: React.MutableRefObject<{ y: number; p: number }>;
  lastFaceDetectedPosRef: React.MutableRefObject<{ x: number; y: number } | null>;
  framesSinceLastFaceRef: React.MutableRefObject<number>;
  manualLockRef: React.MutableRefObject<{ x: number; y: number; framesLeft: number } | null>;
  setBlurPosition: React.Dispatch<React.SetStateAction<{ x: number; y: number; scale: number }>>;
  setAiScanLineY: React.Dispatch<React.SetStateAction<number>>;
}

export function useGlassesFaceTracking({
  aiTrackingActive,
  aiTrackingMode,
  aiSwaySpeed,
  activeTab,
  webcamActive,
  useVirtualWebcam,
  useEdgeAiModel,
  trackingFpsLimit,
  detectedCameraFps,
  kalmanEnabled,
  kalmanQ,
  kalmanR,
  webcamFacingMode,
  selectedWebcamId,
  calibrationXOffset,
  calibrationYOffset,
  videoRef,
  kalmanXStateRef,
  kalmanYStateRef,
  lastFaceDetectedPosRef,
  framesSinceLastFaceRef,
  manualLockRef,
  setBlurPosition,
  setAiScanLineY,
}: UseGlassesFaceTrackingParams) {
  useEffect(() => {
    if (!aiTrackingActive || activeTab !== 'webcam' || (!webcamActive && !useVirtualWebcam)) return;

    let scheduleId: any;
    let isProcessing = false;

    const canvas = document.createElement('canvas');
    canvas.width = 40;
    canvas.height = 30;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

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

    const runTrackerFrame = async () => {
      if (isProcessing) return;
      isProcessing = true;

      try {
        let targetX = 50;
        let targetY = 40;
        let targetScale = 1.0;
        let detectedRealFace = false;
        const isMirrored = webcamFacingMode === 'user' && !selectedWebcamId;

        if (videoRef.current && videoRef.current.readyState >= 2 && ctx) {
          try {
            ctx.drawImage(videoRef.current, 0, 0, 40, 30);
            const imgData = ctx.getImageData(0, 0, 40, 30);
            const data = imgData.data;

            // Layer 1: Native hardware-accelerated FaceDetector API (Shape Detection API)
            let faceDetectorSuccess = false;
            if ('FaceDetector' in window) {
              try {
                const FaceDetectorConstructor = (window as any).FaceDetector;
                const faceDetector = new FaceDetectorConstructor({ fastMode: true });
                const faces = await faceDetector.detect(videoRef.current);
                if (faces && faces.length > 0) {
                  const face = faces[0];
                  const { x, y, width, height } = face.boundingBox;
                  const vWidth = videoRef.current.videoWidth || 640;
                  const vHeight = videoRef.current.videoHeight || 480;

                  targetScale = Math.max(0.4, Math.min(2.4, width / vWidth / 0.18));

                  const cx = x + width / 2;
                  const cy = y + height * 0.58;
                  const mapped = mapCoordsWithAspectCrop(cx, cy, vWidth, vHeight);
                  targetX = mapped.x;
                  targetY = mapped.y;

                  if (isMirrored) {
                    targetX = 100 - targetX;
                  }

                  targetX = Math.max(12, Math.min(88, targetX));
                  targetY = Math.max(12, Math.min(88, targetY));

                  detectedRealFace = true;
                  faceDetectorSuccess = true;
                }
              } catch {
                // Fail silently and let chrominance fallback take over
              }
            }

            // Layer 2: Optimized Integral-Image Chrominance HSL Density Cluster Tracker
            if (!faceDetectorSuccess) {
              const skinGrid = new Uint8Array(40 * 30);
              for (let y = 0; y < 30; y++) {
                for (let x = 0; x < 40; x++) {
                  const idx = (y * 40 + x) * 4;
                  const r = data[idx];
                  const g = data[idx + 1];
                  const b = data[idx + 2];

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
                    if (maxVal === rf) {
                      h = (gf - bf) / d + (gf < bf ? 6 : 0);
                    } else if (maxVal === gf) {
                      h = (bf - rf) / d + 2;
                    } else {
                      h = (rf - gf) / d + 4;
                    }
                    h /= 6;
                  }

                  const isSkinRGB =
                    r > 45 &&
                    g > 30 &&
                    b > 15 &&
                    r - g > 6 &&
                    r > g &&
                    r > b &&
                    Math.max(r, g, b) - Math.min(r, g, b) > 10;
                  const isSkinHSL =
                    ((h >= 0 && h <= 0.18) || (h >= 0.82 && h <= 1.0)) && s >= 0.06 && s <= 0.85 && l >= 0.05 && l <= 0.95;
                  skinGrid[y * 40 + x] = isSkinHSL || isSkinRGB ? 1 : 0;
                }
              }

              const integral = new Int32Array(40 * 30);
              for (let y = 0; y < 30; y++) {
                let rowSum = 0;
                for (let x = 0; x < 40; x++) {
                  rowSum += skinGrid[y * 40 + x];
                  integral[y * 40 + x] = rowSum + (y > 0 ? integral[(y - 1) * 40 + x] : 0);
                }
              }

              const winW = aiTrackingMode === 'body' ? 16 : 12;
              const winH = aiTrackingMode === 'body' ? 20 : 12;
              const minMatches = aiTrackingMode === 'body' ? 20 : 8;

              let maxSkinCount = 0;
              let bestWinX = 14;
              let bestWinY = 9;

              for (let wy = 0; wy <= 30 - winH; wy++) {
                for (let wx = 0; wx <= 40 - winW; wx++) {
                  const x1 = wx;
                  const y1 = wy;
                  const x2 = wx + winW - 1;
                  const y2 = wy + winH - 1;

                  let count = integral[y2 * 40 + x2];
                  if (x1 > 0) count -= integral[y2 * 40 + (x1 - 1)];
                  if (y1 > 0) count -= integral[(y1 - 1) * 40 + x2];
                  if (x1 > 0 && y1 > 0) count += integral[(y1 - 1) * 40 + (x1 - 1)];

                  if (count > maxSkinCount) {
                    maxSkinCount = count;
                    bestWinX = wx;
                    bestWinY = wy;
                  }
                }
              }

              if (maxSkinCount >= minMatches) {
                let sumX = 0;
                let sumY = 0;
                let weightSum = 0;
                for (let dy = 0; dy < winH; dy++) {
                  for (let dx = 0; dx < winW; dx++) {
                    const px = bestWinX + dx;
                    const py = bestWinY + dy;
                    if (skinGrid[py * 40 + px]) {
                      sumX += px;
                      sumY += py;
                      weightSum += 1;
                    }
                  }
                }

                if (weightSum > 0) {
                  const rawX = sumX / weightSum;
                  const rawY = sumY / weightSum;

                  targetScale = Math.max(0.4, Math.min(2.4, weightSum / (aiTrackingMode === 'body' ? 70 : 45)));

                  const mapped = mapCoordsWithAspectCrop(rawX, rawY + 1.8, 40, 30);
                  targetX = mapped.x;
                  targetY = mapped.y;

                  if (isMirrored) {
                    targetX = 100 - targetX;
                  }

                  targetX = Math.max(12, Math.min(88, targetX));
                  targetY = Math.max(12, Math.min(88, targetY));
                  detectedRealFace = true;
                }
              }
            }
          } catch (e) {
            console.warn('Real-time vision tracking fallback active:', e);
          }
        }

        if (detectedRealFace && (!manualLockRef.current || manualLockRef.current.framesLeft <= 0)) {
          targetX = Math.max(5, Math.min(95, targetX + calibrationXOffset));
          targetY = Math.max(5, Math.min(95, targetY + calibrationYOffset));
        }

        if (manualLockRef.current && manualLockRef.current.framesLeft > 0) {
          targetX = manualLockRef.current.x;
          targetY = manualLockRef.current.y;
          detectedRealFace = true;
          manualLockRef.current.framesLeft--;
          if (manualLockRef.current.framesLeft <= 0) {
            manualLockRef.current = null;
          }
        }

        if (detectedRealFace) {
          framesSinceLastFaceRef.current = 0;
          lastFaceDetectedPosRef.current = { x: targetX, y: targetY };
        } else {
          framesSinceLastFaceRef.current += 1;
          if (framesSinceLastFaceRef.current < 240 && lastFaceDetectedPosRef.current) {
            targetX = lastFaceDetectedPosRef.current.x;
            targetY = lastFaceDetectedPosRef.current.y;
            detectedRealFace = true;
          }
        }

        if (!detectedRealFace) {
          if (lastFaceDetectedPosRef.current) {
            targetX = lastFaceDetectedPosRef.current.x;
            targetY = lastFaceDetectedPosRef.current.y;
          } else {
            targetX = 50;
            targetY = 40;
          }
          targetScale = 1.0;
        }

        let finalX = targetX;
        let finalY = targetY;

        if (kalmanEnabled) {
          const pX_predicted = kalmanXStateRef.current.p + kalmanQ;
          const pY_predicted = kalmanYStateRef.current.p + kalmanQ;

          const kX = pX_predicted / (pX_predicted + kalmanR);
          const kY = pY_predicted / (pY_predicted + kalmanR);

          const estX = kalmanXStateRef.current.x + kX * (targetX - kalmanXStateRef.current.x);
          const estY = kalmanYStateRef.current.y + kY * (targetY - kalmanYStateRef.current.y);

          const pX_updated = (1 - kX) * pX_predicted;
          const pY_updated = (1 - kY) * pY_predicted;

          kalmanXStateRef.current = { x: estX, p: pX_updated };
          kalmanYStateRef.current = { y: estY, p: pY_updated };

          finalX = estX;
          finalY = estY;
        } else {
          kalmanXStateRef.current.x = targetX;
          kalmanYStateRef.current.y = targetY;
        }

        setBlurPosition((prev) => {
          const prevScale = prev.scale ?? 1.0;
          const nextScale = parseFloat((prevScale + (targetScale - prevScale) * (detectedRealFace ? 0.2 : 0.1)).toFixed(3));

          if (kalmanEnabled) {
            return {
              x: parseFloat(finalX.toFixed(2)),
              y: parseFloat(finalY.toFixed(2)),
              scale: nextScale,
            };
          }
          const easeFactor = detectedRealFace || useVirtualWebcam ? 0.95 : 0.85;
          return {
            x: parseFloat((prev.x + (targetX - prev.x) * easeFactor).toFixed(2)),
            y: parseFloat((prev.y + (targetY - prev.y) * easeFactor).toFixed(2)),
            scale: nextScale,
          };
        });

        setAiScanLineY((prev) => (prev + 2.5 * aiSwaySpeed) % 100);
      } finally {
        isProcessing = false;
        if (aiTrackingActive && activeTab === 'webcam' && (webcamActive || useVirtualWebcam)) {
          scheduleId = scheduleNextFrame(runTrackerFrame);
        }
      }
    };

    scheduleId = scheduleNextFrame(runTrackerFrame);
    return () => cancelScheduledFrame(scheduleId);
  }, [
    aiTrackingActive,
    aiTrackingMode,
    aiSwaySpeed,
    activeTab,
    webcamActive,
    useVirtualWebcam,
    useEdgeAiModel,
    trackingFpsLimit,
    detectedCameraFps,
    kalmanEnabled,
    kalmanQ,
    kalmanR,
    webcamFacingMode,
    selectedWebcamId,
    calibrationXOffset,
    calibrationYOffset,
    videoRef,
    kalmanXStateRef,
    kalmanYStateRef,
    lastFaceDetectedPosRef,
    framesSinceLastFaceRef,
    manualLockRef,
    setBlurPosition,
    setAiScanLineY,
  ]);
}
