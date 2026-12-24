import React from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  FileJson,
  Radio,
  RefreshCw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatBytesCompact,
  resolveVisionTierLabel,
  VISION_MODEL_TOTAL_GZIP_BYTES,
  VISION_MODEL_TOTAL_RAW_BYTES,
  type VisionCapabilityStatus,
  type VisionEngineKind,
  type VisionModelDownloadProgress,
  type VisionTierPreference,
} from '../../lib/offlineVisionEngine';
import type { IspTelemetrySnapshot, TargetFpsBudget } from '../../lib/visionTelemetryProfiler';
import type { ComputeBackendPreference } from '../../lib/webgpuRedactor';
import type { WebCodecsSupportReport } from '../../lib/webcodecsExporter';

export interface Rfc9402PolicyPreset {
  id: 'strict_blur' | 'blackout' | 'child_tag' | 'pixelate_lock';
  label: string;
  wireHex: string;
}

export interface OpticalTelemetryRailProps {
  cacheStatus: VisionCapabilityStatus;
  tierPreference: VisionTierPreference;
  onTierPreferenceChange: (pref: VisionTierPreference) => void;
  activeEngine: VisionEngineKind;
  downloadProgress: VisionModelDownloadProgress | null;
  downloadError: string | null;
  fallbackNotice: string | null;
  onDownloadModelPack: () => void;
  onCancelDownload: () => void;
  onPurgeModelPack: () => void;

  computeBackend: ComputeBackendPreference;
  activeComputeLabel: string;
  hasWebGpu: boolean;
  onComputeBackendChange: (backend: ComputeBackendPreference) => void;
  webCodecsReport: WebCodecsSupportReport | null;
  signC2pa: boolean;
  onSignC2paChange: (sign: boolean) => void;
  c2paLastStatus: string | null;

  telemetry: IspTelemetrySnapshot;
  targetFps: TargetFpsBudget;
  onTargetFpsChange: (fps: TargetFpsBudget) => void;
  onResetTelemetry: () => void;

  minConfidence: number;
  onMinConfidenceChange: (val: number) => void;
  paddingMarginPct: number;
  onPaddingMarginPctChange: (val: number) => void;
  showGuides: boolean;
  onShowGuidesChange: (val: boolean) => void;

  activePolicyHex: string | null;
  activePolicySummary: string | null;
  onTriggerRfc9402Policy: (presetId: Rfc9402PolicyPreset['id']) => void;

  onExportSignedReceipt: () => void;
  signingReceipt: boolean;
  receiptStatus: { fingerprint: string; filename: string } | null;
}

export const OpticalTelemetryRail: React.FC<OpticalTelemetryRailProps> = ({
  cacheStatus,
  tierPreference,
  onTierPreferenceChange,
  activeEngine,
  downloadProgress,
  downloadError,
  fallbackNotice,
  onDownloadModelPack,
  onCancelDownload,
  onPurgeModelPack,
  computeBackend,
  activeComputeLabel,
  hasWebGpu,
  onComputeBackendChange,
  webCodecsReport,
  signC2pa,
  onSignC2paChange,
  c2paLastStatus,
  telemetry,
  targetFps,
  onTargetFpsChange,
  onResetTelemetry,
  minConfidence,
  onMinConfidenceChange,
  paddingMarginPct,
  onPaddingMarginPctChange,
  showGuides,
  onShowGuidesChange,
  activePolicyHex,
  activePolicySummary,
  onTriggerRfc9402Policy,
  onExportSignedReceipt,
  signingReceipt,
  receiptStatus,
}) => {
  const isDownloading = Boolean(downloadProgress && downloadProgress.phase !== 'complete');
  const activeTierLabel = resolveVisionTierLabel(activeEngine, telemetry.delegate);
  const totalForBar = Math.max(0.1, telemetry.avgDetectMs + telemetry.avgComposeMs);
  const detectSharePct = Math.round((telemetry.avgDetectMs / totalForBar) * 100);
  const composeSharePct = 100 - detectSharePct;

  const budgetColor =
    telemetry.budgetStatus === 'pass'
      ? 'text-emerald-400'
      : telemetry.budgetStatus === 'marginal'
        ? 'text-amber-400'
        : telemetry.budgetStatus === 'over_budget'
          ? 'text-rose-400'
          : 'text-slate-500';

  const budgetLabel =
    telemetry.budgetStatus === 'pass'
      ? 'PASS'
      : telemetry.budgetStatus === 'marginal'
        ? 'MARGINAL'
        : telemetry.budgetStatus === 'over_budget'
          ? 'OVER BUDGET'
          : 'AWAITING FRAMES';

  return (
    <div className="space-y-4">
      {/* Section 1: Self-Hosted Neural Model Pack */}
      <section className="pt-3 border-t border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            <span>Offline AI Engine</span>
          </span>
          <span
            id="vision-active-tier-label"
            className="text-[10px] font-mono font-bold text-emerald-300 tabular-nums"
          >
            {activeTierLabel}
          </span>
        </div>

        <p className="text-[11px] font-mono text-slate-400 leading-snug">
          {cacheStatus.offlineModelPackCached
            ? `Cached · ${formatBytesCompact(cacheStatus.cachedPackBytes)} · SHA-256 verified · Zero CDN`
            : `Not installed · ${formatBytesCompact(VISION_MODEL_TOTAL_GZIP_BYTES)} transfer (${formatBytesCompact(VISION_MODEL_TOTAL_RAW_BYTES)} local)`}
        </p>

        {isDownloading && downloadProgress ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300">
              <span className="truncate pr-2">{downloadProgress.currentFile}</span>
              <span className="tabular-nums shrink-0">{downloadProgress.percent}%</span>
            </div>
            <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-[width] duration-150"
                style={{ width: `${downloadProgress.percent}%` }}
              />
            </div>
            <button
              id="btn-cancel-vision-model"
              type="button"
              onClick={onCancelDownload}
              className="min-h-[38px] w-full px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel Download</span>
            </button>
          </div>
        ) : cacheStatus.offlineModelPackCached ? (
          <div className="flex items-center gap-2">
            <select
              id="select-vision-tier"
              aria-label="Preferred vision detection tier"
              value={tierPreference}
              onChange={(e) => onTierPreferenceChange(e.target.value as VisionTierPreference)}
              className="flex-1 min-h-[40px] px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-400"
            >
              <option value="auto">Auto (BlazeFace → Native → Cluster)</option>
              <option value="mediapipe_blazeface">BlazeFace Neural Only</option>
              {cacheStatus.hasNativeFaceDetector && (
                <option value="native_face_detector">Native FaceDetector</option>
              )}
              <option value="offline_multi_cluster">Offline Cluster Heuristic</option>
            </select>
            <button
              id="btn-purge-vision-model"
              type="button"
              onClick={onPurgeModelPack}
              title="Purge cached AI model pack"
              aria-label="Purge cached AI model pack"
              className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-rose-950/50 border border-slate-800 text-slate-400 hover:text-rose-300 transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            id="btn-enable-offline-ai"
            type="button"
            disabled={!cacheStatus.hasCacheStorage}
            onClick={onDownloadModelPack}
            className="min-h-[42px] w-full px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 transition disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Enable Offline AI ({formatBytesCompact(VISION_MODEL_TOTAL_GZIP_BYTES)})</span>
          </button>
        )}

        {fallbackNotice && (
          <p className="text-[11px] font-mono text-amber-300 flex items-start gap-1.5 leading-snug">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{fallbackNotice}</span>
          </p>
        )}

        {downloadError && (
          <p className="text-[11px] font-mono text-rose-300 flex items-start gap-1.5 leading-snug">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{downloadError}</span>
          </p>
        )}
      </section>

      {/* Section 1B: Compute Engine, WebCodecs & C2PA Content Credentials */}
      <section className="pt-3 border-t border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
            Redaction Compute
          </span>
          <span
            id="compute-active-backend-label"
            className="text-[10px] font-mono font-bold text-cyan-300 tabular-nums"
          >
            {activeComputeLabel}
          </span>
        </div>

        <select
          id="select-compute-backend"
          aria-label="Select redaction compute backend"
          value={computeBackend}
          onChange={(e) => onComputeBackendChange(e.target.value as ComputeBackendPreference)}
          className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-400"
        >
          <option value="auto">Auto (WebGPU → Offscreen Worker → Canvas2D)</option>
          {hasWebGpu && <option value="webgpu">WebGPU Compute Shader (WGSL)</option>}
          <option value="worker_offscreen">OffscreenCanvas Worker (Zero-Jank)</option>
          <option value="canvas2d">Canvas2D Main Thread</option>
        </select>

        {webCodecsReport && (
          <p className="text-[10px] font-mono text-slate-400 leading-snug">
            Video Encoder:{' '}
            <span className={webCodecsReport.supported ? 'text-emerald-300' : 'text-amber-300'}>
              {webCodecsReport.supported
                ? `WebCodecs ${webCodecsReport.preferredContainer?.toUpperCase()} (${webCodecsReport.codecString})`
                : 'MediaRecorder Fallback'}
            </span>
          </p>
        )}

        <label className="flex items-center justify-between gap-2 text-xs text-slate-300 cursor-pointer pt-0.5">
          <span>Sign exports (C2PA · ES256)</span>
          <input
            id="toggle-sign-c2pa"
            type="checkbox"
            checked={signC2pa}
            onChange={(e) => onSignC2paChange(e.target.checked)}
            className="w-4 h-4 accent-emerald-400"
          />
        </label>

        {c2paLastStatus && (
          <p className="text-[10px] font-mono text-emerald-300 leading-snug">{c2paLastStatus}</p>
        )}
      </section>

      {/* Section 2: ISP Frame-Budget Telemetry */}
      <section className="pt-3 border-t border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
            ISP Frame Budget
          </span>
          <div className="flex items-center gap-1.5">
            {([30, 60] as const).map((fps) => (
              <button
                key={fps}
                id={`btn-budget-${fps}fps`}
                type="button"
                onClick={() => onTargetFpsChange(fps)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition cursor-pointer tabular-nums ${
                  targetFps === fps
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {fps}fps
              </button>
            ))}
            <button
              id="btn-reset-isp-telemetry"
              type="button"
              onClick={onResetTelemetry}
              title="Reset rolling telemetry window"
              aria-label="Reset rolling telemetry window"
              className="p-1 rounded text-slate-500 hover:text-slate-200 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
          <div>
            <span className="text-[10px] text-slate-500 block">MEDIAN</span>
            <span className="text-xs font-bold text-white">{telemetry.medianTotalMs.toFixed(1)} ms</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block">P95</span>
            <span className="text-xs font-bold text-white">{telemetry.p95TotalMs.toFixed(1)} ms</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block">EST. FPS</span>
            <span className="text-xs font-bold text-emerald-300">{telemetry.effectiveFps.toFixed(0)}</span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden flex">
            <div
              className="h-full bg-emerald-400 transition-[width] duration-150"
              style={{ width: `${telemetry.sampleCount > 0 ? detectSharePct : 0}%` }}
            />
            <div
              className="h-full bg-cyan-400 transition-[width] duration-150"
              style={{ width: `${telemetry.sampleCount > 0 ? composeSharePct : 0}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
            <span className="text-slate-400">
              Detect {telemetry.avgDetectMs.toFixed(1)}ms · Mask {telemetry.avgComposeMs.toFixed(1)}ms
            </span>
            <span className={`font-bold ${budgetColor}`}>{budgetLabel}</span>
          </div>
        </div>
      </section>

      {/* Section 3: Detection Tuning */}
      <section className="pt-3 border-t border-slate-800 space-y-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-slate-400">Confidence Threshold</span>
            <span className="font-mono font-bold text-emerald-400 tabular-nums">
              {Math.round(minConfidence * 100)}%
            </span>
          </div>
          <input
            id="slider-min-confidence"
            type="range"
            min={0.2}
            max={0.9}
            step={0.05}
            value={minConfidence}
            onChange={(e) => onMinConfidenceChange(Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-slate-400">Mask Padding Margin</span>
            <span className="font-mono font-bold text-emerald-400 tabular-nums">
              +{paddingMarginPct}%
            </span>
          </div>
          <input
            id="slider-padding-margin"
            type="range"
            min={0}
            max={60}
            step={5}
            value={paddingMarginPct}
            onChange={(e) => onPaddingMarginPctChange(Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer"
          />
        </div>

        <label className="flex items-center justify-between gap-2 text-xs text-slate-300 cursor-pointer">
          <span>Show detection box guides</span>
          <input
            type="checkbox"
            checked={showGuides}
            onChange={(e) => onShowGuidesChange(e.target.checked)}
            className="w-4 h-4 accent-emerald-400"
          />
        </label>
      </section>

      {/* Section 4: Live BB-BLE-v1 Policy-to-Redaction Loop */}
      <section className="pt-3 border-t border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-cyan-400" />
            <span>BB-BLE-v1 Policy Loop</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: 'strict_blur' as const, label: 'Soft Blur (0x01)' },
            { id: 'pixelate_lock' as const, label: 'Pixelate (0x02)' },
            { id: 'blackout' as const, label: 'Hard Bar (0x04)' },
            { id: 'child_tag' as const, label: 'Child Tag +40%' },
          ].map((preset) => (
            <button
              key={preset.id}
              id={`btn-rfc9402-preset-${preset.id}`}
              type="button"
              onClick={() => onTriggerRfc9402Policy(preset.id)}
              className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-[11px] font-mono font-semibold text-slate-200 transition cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {activePolicyHex && (
          <div className="text-[10px] font-mono text-cyan-300 leading-snug space-y-0.5 tabular-nums">
            <div className="truncate" title={activePolicyHex}>
              RX 12B · {activePolicyHex}
            </div>
            {activePolicySummary && <div className="text-slate-400">{activePolicySummary}</div>}
          </div>
        )}
      </section>

      {/* Section 5: ECDSA P-256 Signed Benchmark Receipt */}
      <section className="pt-3 border-t border-slate-800 space-y-2">
        <button
          id="btn-export-benchmark-receipt"
          type="button"
          disabled={telemetry.sampleCount === 0 || signingReceipt}
          onClick={onExportSignedReceipt}
          className="min-h-[42px] w-full px-3 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-100 flex items-center justify-center gap-2 transition disabled:opacity-40 cursor-pointer"
        >
          <FileJson className="w-4 h-4 text-emerald-400" />
          <span>{signingReceipt ? 'Signing Receipt...' : 'Export Signed Receipt (JSON)'}</span>
        </button>

        {receiptStatus && (
          <p className="text-[10px] font-mono text-emerald-300 flex items-start gap-1.5 leading-snug">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Signed ({receiptStatus.fingerprint.slice(0, 14)}...) · Verify in Privacy Passport
            </span>
          </p>
        )}
      </section>
    </div>
  );
};
