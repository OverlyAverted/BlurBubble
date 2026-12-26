import { useState } from 'react';
import { Cpu, RefreshCw } from 'lucide-react';
import {
  probeOnnxWebGpuCapabilities,
  type OnnxWebGpuCapabilityReport,
} from '../../lib/onnxWebGpuProbe';
import {
  buildVisionBackendSummary,
  DEFAULT_VISION_BACKEND_PROFILE,
  resolveEffectiveVisionBackend,
  type ActiveVisionBackend,
  type VisionBackendProfile,
} from '../../lib/visionBackendState';
import { readLocalJson, writeLocalJson } from '../../lib/persistenceAdapter';

const VISION_BACKEND_KEY = 'bb_vision_backend_profile_v1';

export function VisionBackendPanel() {
  const [profile, setProfile] = useState<VisionBackendProfile>(() =>
    readLocalJson<VisionBackendProfile>(VISION_BACKEND_KEY, DEFAULT_VISION_BACKEND_PROFILE)
  );
  const [probe, setProbe] = useState<OnnxWebGpuCapabilityReport | null>(null);
  const [probing, setProbing] = useState(false);

  const persist = (next: VisionBackendProfile) => {
    setProfile(next);
    writeLocalJson(VISION_BACKEND_KEY, next);
  };

  const handleProbe = async () => {
    setProbing(true);
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const report = await probeOnnxWebGpuCapabilities();
    const dt = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    setProbe(report);
    const resolved = resolveEffectiveVisionBackend(profile.requestedBackend, report);
    persist({
      ...profile,
      ...resolved,
      lastProbeAt: report.checkedAt,
      lastAvgInferenceMs: Number(dt.toFixed(1)),
    });
    setProbing(false);
  };

  const handleSelectBackend = (requested: ActiveVisionBackend) => {
    const resolved = resolveEffectiveVisionBackend(requested, probe);
    persist({
      ...profile,
      requestedBackend: requested,
      ...resolved,
    });
  };

  return (
    <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Cpu className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-semibold text-white">On-device vision backend</span>
        </div>
        <button
          type="button"
          id="btn-probe-vision-backend"
          disabled={probing}
          onClick={() => void handleProbe()}
          className="min-h-[36px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${probing ? 'animate-spin' : ''}`} />
          <span>{probing ? 'Probing...' : 'Check device'}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800">
        <button
          type="button"
          onClick={() => handleSelectBackend('mediapipe_wasm')}
          className={`min-h-[36px] px-2.5 rounded-lg font-medium whitespace-nowrap cursor-pointer transition ${
            profile.effectiveBackend === 'mediapipe_wasm'
              ? 'bg-emerald-500 text-slate-950'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          MediaPipe WASM
        </button>
        <button
          type="button"
          onClick={() => handleSelectBackend('onnx_webgpu_optin')}
          className={`min-h-[36px] px-2.5 rounded-lg font-medium whitespace-nowrap cursor-pointer transition ${
            profile.effectiveBackend === 'onnx_webgpu_optin'
              ? 'bg-emerald-500 text-slate-950'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          WebGPU Opt-In
        </button>
      </div>

      <p className="text-[11px] text-slate-400 leading-relaxed">
        {buildVisionBackendSummary(profile)}
      </p>

      {probe && (
        <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex flex-wrap gap-x-2 gap-y-1 tabular-nums">
          <span>WebGPU: {probe.webGpuAdapterAvailable ? 'Ready' : 'No'}</span>
          <span aria-hidden="true">·</span>
          <span>WASM SIMD: {probe.wasmSimdSupported ? 'Yes' : 'No'}</span>
          <span aria-hidden="true">·</span>
          <span>Worker/Offscreen: {probe.workerSupported && probe.offscreenCanvasSupported ? 'Yes' : 'No'}</span>
          {probe.adapterVendorHint && (
            <>
              <span aria-hidden="true">·</span>
              <span>{probe.adapterVendorHint}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
