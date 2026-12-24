/**
 * Honest feature-detection probe for optional open-source on-device AI backends.
 * Keeps bundled MediaPipe BlazeFace WASM as the zero-install default and never
 * fakes missing ONNX model weights or claims WebGPU is active when unavailable.
 */

export interface OnnxWebGpuCapabilityReport {
  checkedAt: string;
  runtimeEnvironment: 'browser' | 'node_ssr';
  webGpuApiPresent: boolean;
  webGpuAdapterAvailable: boolean;
  adapterVendorHint: string | null;
  offscreenCanvasSupported: boolean;
  workerSupported: boolean;
  wasmSimdSupported: boolean;
  recommendedBackend: 'mediapipe_wasm' | 'onnx_webgpu_ready';
  summary: string;
  modelNote: string;
}

interface GpuAdapterLike {
  info?: {
    vendor?: string;
    architecture?: string;
  };
}

interface NavigatorWithGpu extends Navigator {
  gpu?: {
    requestAdapter?: () => Promise<GpuAdapterLike | null>;
  };
}

function detectWasmSimd(): boolean {
  try {
    // Minimal 1-instruction WASM v128 SIMD validation module
    const simdProbe = new Uint8Array([
      0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0,
      253, 15, 253, 98, 11,
    ]);
    return typeof WebAssembly !== 'undefined' && WebAssembly.validate(simdProbe);
  } catch {
    return false;
  }
}

export async function probeOnnxWebGpuCapabilities(): Promise<OnnxWebGpuCapabilityReport> {
  const checkedAt = new Date().toISOString();

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      checkedAt,
      runtimeEnvironment: 'node_ssr',
      webGpuApiPresent: false,
      webGpuAdapterAvailable: false,
      adapterVendorHint: null,
      offscreenCanvasSupported: false,
      workerSupported: false,
      wasmSimdSupported: detectWasmSimd(),
      recommendedBackend: 'mediapipe_wasm',
      summary: 'Running outside browser runtime; using MediaPipe WASM default on client load.',
      modelNote:
        'Optional ONNX Runtime Web/WebGPU silhouette segmentation weights are not bundled by default to keep initial downloads small.',
    };
  }

  const nav = navigator as NavigatorWithGpu;
  const webGpuApiPresent = Boolean(nav.gpu && typeof nav.gpu.requestAdapter === 'function');
  let webGpuAdapterAvailable = false;
  let adapterVendorHint: string | null = null;

  if (webGpuApiPresent && nav.gpu?.requestAdapter) {
    try {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) {
        webGpuAdapterAvailable = true;
        const vendor = adapter.info?.vendor?.trim();
        const arch = adapter.info?.architecture?.trim();
        adapterVendorHint = [vendor, arch].filter(Boolean).join(' / ') || 'WebGPU GPU Adapter';
      }
    } catch {
      webGpuAdapterAvailable = false;
    }
  }

  const offscreenCanvasSupported = typeof OffscreenCanvas !== 'undefined';
  const workerSupported = typeof Worker !== 'undefined';
  const wasmSimdSupported = detectWasmSimd();

  const readyForOnnxWebGpu = webGpuAdapterAvailable && offscreenCanvasSupported && workerSupported;

  return {
    checkedAt,
    runtimeEnvironment: 'browser',
    webGpuApiPresent,
    webGpuAdapterAvailable,
    adapterVendorHint,
    offscreenCanvasSupported,
    workerSupported,
    wasmSimdSupported,
    recommendedBackend: readyForOnnxWebGpu ? 'onnx_webgpu_ready' : 'mediapipe_wasm',
    summary: readyForOnnxWebGpu
      ? 'Device supports WebGPU + Worker OffscreenCanvas for optional ONNX Runtime Web silhouette masking. MediaPipe WASM remains active by default.'
      : webGpuApiPresent
        ? 'WebGPU API detected, but no active hardware adapter/OffscreenCanvas worker path was confirmed. MediaPipe WASM stays active.'
        : 'MediaPipe WASM (100% offline, zero upload) is active. WebGPU is unavailable in this browser.',
    modelNote:
      'Optional INT8/FP16 ONNX silhouette models are intentionally opt-in and not auto-downloaded so BlurBubble stays offline-first and lightweight.',
  };
}
