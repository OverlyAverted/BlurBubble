/**
 * Shared Photo & Camera Redactor Sample Scene + Vision Preference Persistence
 */

import { readLocalJson, writeLocalJson } from './persistenceAdapter';
import type { VisionTierPreference } from './offlineVisionEngine';
import type { TargetFpsBudget } from './visionTelemetryProfiler';
import type { ComputeBackendPreference } from './webgpuRedactor';

export const VISION_PREFS_STORAGE_KEY = 'blurbubble_vision_prefs_v1';

export interface StoredVisionPrefs {
  tierPreference: VisionTierPreference;
  computeBackend: ComputeBackendPreference;
  targetFps: TargetFpsBudget;
  minConfidence: number;
  paddingMarginPct: number;
  showGuides: boolean;
  signC2pa: boolean;
}

export const DEFAULT_VISION_PREFS: StoredVisionPrefs = {
  tierPreference: 'auto',
  computeBackend: 'auto',
  targetFps: 30,
  minConfidence: 0.45,
  paddingMarginPct: 25,
  showGuides: true,
  signC2pa: true,
};

export function readVisionPrefs(): StoredVisionPrefs {
  const parsed = readLocalJson<Partial<StoredVisionPrefs>>(VISION_PREFS_STORAGE_KEY, {});
  return {
    tierPreference:
      parsed.tierPreference === 'auto' ||
      parsed.tierPreference === 'mediapipe_blazeface' ||
      parsed.tierPreference === 'native_face_detector' ||
      parsed.tierPreference === 'offline_multi_cluster'
        ? parsed.tierPreference
        : 'auto',
    computeBackend:
      parsed.computeBackend === 'auto' ||
      parsed.computeBackend === 'webgpu' ||
      parsed.computeBackend === 'worker_offscreen' ||
      parsed.computeBackend === 'canvas2d'
        ? parsed.computeBackend
        : 'auto',
    targetFps: parsed.targetFps === 60 ? 60 : 30,
    minConfidence:
      typeof parsed.minConfidence === 'number' && parsed.minConfidence >= 0.2 && parsed.minConfidence <= 0.9
        ? parsed.minConfidence
        : 0.45,
    paddingMarginPct:
      typeof parsed.paddingMarginPct === 'number' && parsed.paddingMarginPct >= 0 && parsed.paddingMarginPct <= 60
        ? parsed.paddingMarginPct
        : 25,
    showGuides: typeof parsed.showGuides === 'boolean' ? parsed.showGuides : true,
    signC2pa: typeof parsed.signC2pa === 'boolean' ? parsed.signC2pa : true,
  };
}

export function saveVisionPrefs(prefs: StoredVisionPrefs): void {
  writeLocalJson(VISION_PREFS_STORAGE_KEY, prefs);
}

export function createSampleSceneDataUrl(): string {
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

  // Subtle architectural background shapes
  ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
  ctx.fillRect(60, 80, 260, 480);
  ctx.fillRect(640, 110, 240, 450);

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
