import { useCallback, useRef } from 'react';
import {
  buildRfc9402CompactFrame,
  bytesToHexSpaced,
  decodeRfc9402HexFrame,
} from '../../lib/rfc9402WireProtocol';
import {
  resolveComputeBackend,
  runWebGpuRedaction,
  type ComputeBackendId,
  type ComputeBackendPreference,
  type GpuRedactionZone,
} from '../../lib/webgpuRedactor';
import type { WorkerRedactionRequest, WorkerRedactionResponse } from '../../lib/blur.worker';
import type { RedactionZone } from '../../lib/redactedMediaExport';
import type { PrivacyLevel } from '../../types';
import type { Rfc9402PolicyPreset } from './OpticalTelemetryRail';

export const REDACTOR_MASK_OPTIONS: { id: PrivacyLevel; label: string }[] = [
  { id: 'strict_blur', label: 'Soft Blur' },
  { id: 'pixelate', label: 'Pixelate' },
  { id: 'magic_removal', label: 'Bg Inpaint' },
  { id: 'emoji', label: 'Shield Emoji' },
  { id: 'black_bar', label: 'Black Bar' },
];

export interface DecodedRfc9402PolicyPreset {
  privacyLevel: PrivacyLevel;
  childTag: boolean;
  nextPadding: number;
  hex: string;
  summary: string;
  checksumHex: string;
}

export function buildAndDecodeRfc9402PolicyPreset(
  presetId: Rfc9402PolicyPreset['id']
): DecodedRfc9402PolicyPreset | null {
  const token = new Uint8Array([0x42, 0x4c, 0x55, 0x52, 0x94, 0x02, 0x02, 0x50]);
  const presetConfig: Record<
    Rfc9402PolicyPreset['id'],
    { level: PrivacyLevel; emergency: boolean; childTag: boolean; nextPadding: number; summary: string }
  > = {
    strict_blur: {
      level: 'strict_blur',
      emergency: false,
      childTag: false,
      nextPadding: 25,
      summary: 'Opcode 0x01 · Soft Blur · Margin +25%',
    },
    pixelate_lock: {
      level: 'pixelate',
      emergency: false,
      childTag: false,
      nextPadding: 25,
      summary: 'Opcode 0x02 · Pixelate Lock · Margin +25%',
    },
    blackout: {
      level: 'black_bar',
      emergency: true,
      childTag: false,
      nextPadding: 35,
      summary: 'Opcode 0x04 · Emergency Hard Bar · Margin +35%',
    },
    child_tag: {
      level: 'strict_blur',
      emergency: true,
      childTag: true,
      nextPadding: 40,
      summary: 'Child Tag (Bit 1) · Soft Blur · Margin +40%',
    },
  };

  const cfg = presetConfig[presetId];
  const frame = buildRfc9402CompactFrame({
    privacyLevel: cfg.level,
    emergencyOverride: cfg.emergency,
    childProtectionTag: cfg.childTag,
    tokenBytes: token,
  });
  const hex = bytesToHexSpaced(frame);
  const decoded = decodeRfc9402HexFrame(hex);
  if (!decoded.valid || !decoded.privacyLevel) return null;

  return {
    privacyLevel: decoded.privacyLevel,
    childTag: cfg.childTag,
    nextPadding: cfg.nextPadding,
    hex,
    summary: `${cfg.summary} · CRC-16 ${decoded.checksumHex}`,
    checksumHex: decoded.checksumHex || 'CRC_OK',
  };
}

export function useRedactorCompute() {
  const redactWorkerRef = useRef<Worker | null>(null);
  const workerReqIdRef = useRef(0);

  const terminateWorker = useCallback(() => {
    redactWorkerRef.current?.terminate();
    redactWorkerRef.current = null;
  }, []);

  const runWorkerRedaction = useCallback(
    (
      imageData: ImageData,
      workerZones: GpuRedactionZone[],
      mode: PrivacyLevel,
      radius: number
    ): Promise<{ imageData: ImageData; backend: ComputeBackendId } | null> => {
      if (typeof Worker === 'undefined' || workerZones.length === 0) return Promise.resolve(null);
      if (!redactWorkerRef.current) {
        redactWorkerRef.current = new Worker(new URL('../../lib/blur.worker.ts', import.meta.url), {
          type: 'module',
        });
      }
      const worker = redactWorkerRef.current;
      const reqId = ++workerReqIdRef.current;
      const copyBuf = new Uint8ClampedArray(imageData.data).buffer;
      return new Promise((resolve) => {
        const timeout = window.setTimeout(() => {
          worker.removeEventListener('message', onMsg);
          resolve(null);
        }, 4000);
        const onMsg = (ev: MessageEvent<WorkerRedactionResponse>) => {
          if (ev.data.id !== reqId) return;
          window.clearTimeout(timeout);
          worker.removeEventListener('message', onMsg);
          resolve({
            imageData: new ImageData(new Uint8ClampedArray(ev.data.pixels), imageData.width, imageData.height),
            backend: ev.data.backend === 'worker_offscreen' ? 'worker_offscreen' : 'canvas2d',
          });
        };
        worker.addEventListener('message', onMsg);
        const payload: WorkerRedactionRequest = {
          id: reqId,
          pixels: copyBuf,
          width: imageData.width,
          height: imageData.height,
          privacyLevel: mode,
          radius: Math.max(4, Math.min(26, Math.round(radius / 2))),
          pixelSize: Math.max(8, Math.round(radius / 2)),
          zones: workerZones,
        };
        worker.postMessage(payload, [copyBuf]);
      });
    },
    []
  );

  const applyComputeRedactionToCanvas = useCallback(
    async (
      targetCanvas: HTMLCanvasElement,
      img: HTMLImageElement,
      zoneList: RedactionZone[],
      mode: PrivacyLevel,
      strength: number,
      preference: ComputeBackendPreference
    ): Promise<ComputeBackendId> => {
      const resolved = resolveComputeBackend(preference);
      const shouldUseCompute =
        mode === 'magic_removal' || resolved === 'webgpu' || resolved === 'worker_offscreen';
      if (!shouldUseCompute || mode === 'emoji' || zoneList.length === 0) return 'canvas2d';

      const w = targetCanvas.width;
      const h = targetCanvas.height;
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) return 'canvas2d';

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const sourceData = ctx.getImageData(0, 0, w, h);
      const pxZones: GpuRedactionZone[] = zoneList.map((z) => ({
        x: (z.xPercent / 100) * w,
        y: (z.yPercent / 100) * h,
        rx: (z.rxPercent / 100) * w,
        ry: (z.ryPercent / 100) * h,
      }));

      if (resolved === 'webgpu') {
        const gpuRes = await runWebGpuRedaction(sourceData, pxZones, mode, Math.round(strength / 2));
        if (gpuRes) {
          ctx.putImageData(gpuRes.imageData, 0, 0);
          return 'webgpu';
        }
      }

      const workerRes = await runWorkerRedaction(sourceData, pxZones, mode, strength);
      if (workerRes) {
        ctx.putImageData(workerRes.imageData, 0, 0);
        return workerRes.backend;
      }

      return 'canvas2d';
    },
    [runWorkerRedaction]
  );

  return { applyComputeRedactionToCanvas, terminateWorker };
}
