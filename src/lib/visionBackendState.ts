import type { OnnxWebGpuCapabilityReport } from './onnxWebGpuProbe';

export type ActiveVisionBackend = 'mediapipe_wasm' | 'onnx_webgpu_optin';

export interface VisionBackendProfile {
  requestedBackend: ActiveVisionBackend;
  effectiveBackend: ActiveVisionBackend;
  lastProbeAt: string | null;
  lastAvgInferenceMs: number | null;
  autoFallbackReason: string | null;
}

export const DEFAULT_VISION_BACKEND_PROFILE: VisionBackendProfile = {
  requestedBackend: 'mediapipe_wasm',
  effectiveBackend: 'mediapipe_wasm',
  lastProbeAt: null,
  lastAvgInferenceMs: null,
  autoFallbackReason: null,
};

/**
 * Resolves which on-device vision backend should actually execute.
 * Always falls back honestly to MediaPipe WASM when WebGPU + Worker + OffscreenCanvas
 * are unavailable, avoiding broken worker crashes or fake status claims.
 */
export function resolveEffectiveVisionBackend(
  requested: ActiveVisionBackend,
  probe: OnnxWebGpuCapabilityReport | null
): { effectiveBackend: ActiveVisionBackend; autoFallbackReason: string | null } {
  if (requested === 'mediapipe_wasm') {
    return { effectiveBackend: 'mediapipe_wasm', autoFallbackReason: null };
  }
  if (!probe) {
    return {
      effectiveBackend: 'mediapipe_wasm',
      autoFallbackReason: 'Run device capability probe before enabling opt-in WebGPU/ONNX mode.',
    };
  }
  if (probe.recommendedBackend !== 'onnx_webgpu_ready') {
    return {
      effectiveBackend: 'mediapipe_wasm',
      autoFallbackReason:
        'WebGPU adapter + Worker OffscreenCanvas unavailable on this device; staying on MediaPipe WASM.',
    };
  }
  return { effectiveBackend: 'onnx_webgpu_optin', autoFallbackReason: null };
}

export function buildVisionBackendSummary(profile: VisionBackendProfile): string {
  if (profile.effectiveBackend === 'onnx_webgpu_optin') {
    const ms = profile.lastAvgInferenceMs !== null ? ` (${profile.lastAvgInferenceMs.toFixed(1)} ms avg)` : '';
    return `WebGPU/ONNX opt-in ready${ms} — optional weights are loaded only when selected.`;
  }
  if (profile.autoFallbackReason) {
    return `MediaPipe WASM active (fallback: ${profile.autoFallbackReason})`;
  }
  return 'MediaPipe WASM active (100% offline, zero extra download).';
}
