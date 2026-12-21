/**
 * WebGPU Compute Shader Redaction & Background Inpainting Engine (v2.5.0)
 *
 * Feature-detects navigator.gpu and compiles a WGSL compute shader supporting:
 *   - Multi-zone separable-style box blur
 *   - Mosaic pixelation
 *   - Boundary-diffusion background inpainting (magic_removal)
 *   - Privacy blackout bar
 *
 * Falls back cleanly to OffscreenCanvas Worker or Canvas2D when WebGPU is unavailable.
 */

import type { PrivacyLevel } from '../types';

export type ComputeBackendId = 'webgpu' | 'worker_offscreen' | 'canvas2d';
export type ComputeBackendPreference = 'auto' | ComputeBackendId;

export interface GpuRedactionZone {
  x: number; // pixel center X
  y: number; // pixel center Y
  rx: number; // pixel radius X
  ry: number; // pixel radius Y
}

export interface ComputeCapabilities {
  hasWebGpu: boolean;
  hasOffscreenCanvas: boolean;
  hasWorker: boolean;
  recommendedBackend: ComputeBackendId;
  adapterLabel: string | null;
}

const WGSL_REDACT_SHADER = /* wgsl */ `
struct Params {
  width: u32,
  height: u32,
  mode: u32,        // 0=blur, 1=pixelate, 2=inpaint, 3=blackout
  radius: u32,
  zoneCount: u32,
  _pad0: u32,
  _pad1: u32,
  _pad2: u32,
}

struct Zone {
  cx: f32,
  cy: f32,
  rx: f32,
  ry: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var<storage, read> zones: array<Zone>;
@group(0) @binding(2) var<storage, read> srcPixels: array<u32>;
@group(0) @binding(3) var<storage, read_write> dstPixels: array<u32>;

fn unpackRgba(p: u32) -> vec4<f32> {
  return vec4<f32>(
    f32(p & 0xffu),
    f32((p >> 8u) & 0xffu),
    f32((p >> 16u) & 0xffu),
    f32((p >> 24u) & 0xffu)
  );
}

fn packRgba(c: vec4<f32>) -> u32 {
  let r = u32(clamp(c.r, 0.0, 255.0));
  let g = u32(clamp(c.g, 0.0, 255.0));
  let b = u32(clamp(c.b, 0.0, 255.0));
  let a = u32(clamp(c.a, 0.0, 255.0));
  return r | (g << 8u) | (b << 16u) | (a << 24u);
}

fn loadPixel(x: i32, y: i32) -> vec4<f32> {
  let cx = u32(clamp(x, 0, i32(params.width) - 1));
  let cy = u32(clamp(y, 0, i32(params.height) - 1));
  return unpackRgba(srcPixels[cy * params.width + cx]);
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) {
    return;
  }

  let idx = gid.y * params.width + gid.x;
  let fx = f32(gid.x);
  let fy = f32(gid.y);

  var matchedZone: i32 = -1;
  for (var z: u32 = 0u; z < params.zoneCount; z = z + 1u) {
    let zn = zones[z];
    let dx = (fx - zn.cx) / max(1.0, zn.rx);
    let dy = (fy - zn.cy) / max(1.0, zn.ry);
    if (dx * dx + dy * dy <= 1.0) {
      matchedZone = i32(z);
      break;
    }
  }

  if (matchedZone < 0) {
    dstPixels[idx] = srcPixels[idx];
    return;
  }

  if (params.mode == 3u) {
    dstPixels[idx] = 0xff120c08u; // dark slate blackout
    return;
  }

  if (params.mode == 1u) {
    let block = max(2u, params.radius);
    let sx = (gid.x / block) * block + (block / 2u);
    let sy = (gid.y / block) * block + (block / 2u);
    dstPixels[idx] = packRgba(loadPixel(i32(sx), i32(sy)));
    return;
  }

  if (params.mode == 2u) {
    // Fast boundary-diffusion background inpainting (4-edge bilinear interpolation)
    let zn = zones[u32(matchedZone)];
    let x0 = i32(floor(zn.cx - zn.rx)) - 3;
    let x1 = i32(ceil(zn.cx + zn.rx)) + 3;
    let y0 = i32(floor(zn.cy - zn.ry)) - 3;
    let y1 = i32(ceil(zn.cy + zn.ry)) + 3;
    let u = clamp((fx - f32(x0)) / max(1.0, f32(x1 - x0)), 0.0, 1.0);
    let v = clamp((fy - f32(y0)) / max(1.0, f32(y1 - y0)), 0.0, 1.0);
    let cL = loadPixel(x0, i32(gid.y));
    let cR = loadPixel(x1, i32(gid.y));
    let cT = loadPixel(i32(gid.x), y0);
    let cB = loadPixel(i32(gid.x), y1);
    let horiz = mix(cL, cR, u);
    let vert = mix(cT, cB, v);
    let filled = mix(horiz, vert, 0.45);
    dstPixels[idx] = packRgba(vec4<f32>(filled.rgb, 255.0));
    return;
  }

  // Mode 0: Box blur sampling stride for real-time speed
  let r = i32(clamp(params.radius, 2u, 20u));
  let step = max(1, r / 3);
  var sum = vec4<f32>(0.0);
  var count: f32 = 0.0;
  for (var dy: i32 = -r; dy <= r; dy = dy + step) {
    for (var dx: i32 = -r; dx <= r; dx = dx + step) {
      sum = sum + loadPixel(i32(gid.x) + dx, i32(gid.y) + dy);
      count = count + 1.0;
    }
  }
  dstPixels[idx] = packRgba(vec4<f32>(sum.rgb / max(1.0, count), 255.0));
}
`;

export function detectComputeCapabilities(): ComputeCapabilities {
  const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator && Boolean((navigator as { gpu?: unknown }).gpu);
  const hasOffscreenCanvas = typeof OffscreenCanvas !== 'undefined';
  const hasWorker = typeof Worker !== 'undefined';

  let recommendedBackend: ComputeBackendId = 'canvas2d';
  if (hasWebGpu) recommendedBackend = 'webgpu';
  else if (hasWorker && hasOffscreenCanvas) recommendedBackend = 'worker_offscreen';

  return {
    hasWebGpu,
    hasOffscreenCanvas,
    hasWorker,
    recommendedBackend,
    adapterLabel: hasWebGpu ? 'WebGPU Compute (WGSL)' : hasOffscreenCanvas ? 'OffscreenCanvas Worker' : 'Canvas2D Main Thread',
  };
}

export function resolveComputeBackend(preference: ComputeBackendPreference): ComputeBackendId {
  const caps = detectComputeCapabilities();
  if (preference === 'auto') return caps.recommendedBackend;
  if (preference === 'webgpu' && !caps.hasWebGpu) return caps.recommendedBackend;
  if (preference === 'worker_offscreen' && !caps.hasWorker) return 'canvas2d';
  return preference;
}

export function mapMaskModeToGpuCode(mode: PrivacyLevel): number {
  if (mode === 'pixelate') return 1;
  if (mode === 'magic_removal') return 2;
  if (mode === 'black_bar') return 3;
  return 0;
}

interface GpuBufferLike {
  mapAsync: (mode: number) => Promise<void>;
  getMappedRange: () => ArrayBuffer;
  unmap: () => void;
  destroy: () => void;
}

interface GpuCommandEncoderLike {
  beginComputePass: () => {
    setPipeline: (pipeline: unknown) => void;
    setBindGroup: (index: number, bindGroup: unknown) => void;
    dispatchWorkgroups: (x: number, y: number) => void;
    end: () => void;
  };
  copyBufferToBuffer: (src: GpuBufferLike, srcOffset: number, dst: GpuBufferLike, dstOffset: number, size: number) => void;
  finish: () => unknown;
}

interface GpuDeviceLike {
  createShaderModule: (desc: { code: string }) => unknown;
  createComputePipelineAsync: (desc: { layout: 'auto'; compute: { module: unknown; entryPoint: string } }) => Promise<{ getBindGroupLayout: (index: number) => unknown }>;
  createBuffer: (desc: { size: number; usage: number }) => GpuBufferLike;
  createBindGroup: (desc: { layout: unknown; entries: Array<{ binding: number; resource: { buffer: GpuBufferLike } }> }) => unknown;
  createCommandEncoder: () => GpuCommandEncoderLike;
  queue: {
    writeBuffer: (buffer: GpuBufferLike, offset: number, data: BufferSource) => void;
    submit: (commands: unknown[]) => void;
  };
}

interface GpuNavigatorLike {
  gpu?: {
    requestAdapter?: (opts?: { powerPreference?: string }) => Promise<{ requestDevice: () => Promise<GpuDeviceLike> } | null>;
  };
}

interface GpuUsageFlags {
  UNIFORM: number;
  COPY_DST: number;
  COPY_SRC: number;
  STORAGE: number;
  MAP_READ: number;
}

interface GpuMapModeFlags {
  READ: number;
}

interface GpuPipelineState {
  device: GpuDeviceLike;
  pipeline: { getBindGroupLayout: (index: number) => unknown };
}

let cachedGpuState: GpuPipelineState | null = null;
let gpuInitAttempted = false;

async function initWebGpuPipeline(): Promise<GpuPipelineState | null> {
  if (cachedGpuState) return cachedGpuState;
  if (gpuInitAttempted) return null;
  gpuInitAttempted = true;

  const gpu = typeof navigator !== 'undefined' ? (navigator as unknown as GpuNavigatorLike).gpu ?? null : null;
  if (!gpu || typeof gpu.requestAdapter !== 'function') return null;

  try {
    const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) return null;
    const device = await adapter.requestDevice();
    const shaderModule = device.createShaderModule({ code: WGSL_REDACT_SHADER });
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto',
      compute: {
        module: shaderModule,
        entryPoint: 'main',
      },
    });
    cachedGpuState = { device, pipeline };
    return cachedGpuState;
  } catch {
    return null;
  }
}

/**
 * Applies multi-zone redaction via WebGPU compute shader when available.
 * Returns null if WebGPU is unavailable or fails so caller can fall back seamlessly.
 */
export async function runWebGpuRedaction(
  imageData: ImageData,
  zones: GpuRedactionZone[],
  mode: PrivacyLevel,
  radius: number
): Promise<{ imageData: ImageData; durationMs: number } | null> {
  if (zones.length === 0) return { imageData, durationMs: 0 };
  const state = await initWebGpuPipeline();
  if (!state) return null;

  const t0 = performance.now();
  const { device, pipeline } = state;
  const { width, height } = imageData;
  const pixelBytes = imageData.data.byteLength;

  const g = globalThis as unknown as {
    GPUBufferUsage?: GpuUsageFlags;
    GPUMapMode?: GpuMapModeFlags;
  };
  const gpuBufferUsage = g.GPUBufferUsage;
  const gpuMapMode = g.GPUMapMode;
  if (!gpuBufferUsage || !gpuMapMode) return null;

  const paramsBuf = device.createBuffer({
    size: 32,
    usage: gpuBufferUsage.UNIFORM | gpuBufferUsage.COPY_DST,
  });
  const paramsData = new Uint32Array([width, height, mapMaskModeToGpuCode(mode), Math.max(2, Math.round(radius)), zones.length, 0, 0, 0]);
  device.queue.writeBuffer(paramsBuf, 0, paramsData);

  const zonesArray = new Float32Array(zones.length * 4);
  zones.forEach((z, idx) => {
    zonesArray[idx * 4] = z.x;
    zonesArray[idx * 4 + 1] = z.y;
    zonesArray[idx * 4 + 2] = Math.max(1, z.rx);
    zonesArray[idx * 4 + 3] = Math.max(1, z.ry);
  });
  const zonesBuf = device.createBuffer({
    size: Math.max(16, zonesArray.byteLength),
    usage: gpuBufferUsage.STORAGE | gpuBufferUsage.COPY_DST,
  });
  device.queue.writeBuffer(zonesBuf, 0, zonesArray);

  const srcBuf = device.createBuffer({
    size: pixelBytes,
    usage: gpuBufferUsage.STORAGE | gpuBufferUsage.COPY_DST,
  });
  device.queue.writeBuffer(srcBuf, 0, imageData.data);

  const dstBuf = device.createBuffer({
    size: pixelBytes,
    usage: gpuBufferUsage.STORAGE | gpuBufferUsage.COPY_SRC,
  });
  const readBuf = device.createBuffer({
    size: pixelBytes,
    usage: gpuBufferUsage.COPY_DST | gpuBufferUsage.MAP_READ,
  });

  const bindGroup = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: zonesBuf } },
      { binding: 2, resource: { buffer: srcBuf } },
      { binding: 3, resource: { buffer: dstBuf } },
    ],
  });

  const encoder = device.createCommandEncoder();
  const pass = encoder.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, bindGroup);
  pass.dispatchWorkgroups(Math.ceil(width / 8), Math.ceil(height / 8));
  pass.end();
  encoder.copyBufferToBuffer(dstBuf, 0, readBuf, 0, pixelBytes);
  device.queue.submit([encoder.finish()]);

  await readBuf.mapAsync(gpuMapMode.READ);
  const copy = new Uint8ClampedArray(readBuf.getMappedRange().slice(0));
  readBuf.unmap();

  paramsBuf.destroy();
  zonesBuf.destroy();
  srcBuf.destroy();
  dstBuf.destroy();
  readBuf.destroy();

  return {
    imageData: new ImageData(copy, width, height),
    durationMs: performance.now() - t0,
  };
}
