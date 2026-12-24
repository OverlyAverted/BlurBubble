import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Code,
  Copy,
  Cpu,
  Download,
  FileText,
  Play,
  Radio,
  Scale,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  probeOnnxWebGpuCapabilities,
  type OnnxWebGpuCapabilityReport,
} from '../../lib/onnxWebGpuProbe';
import {
  OPEN_PROTOCOL_META,
  OPEN_SPEC_MARKDOWN,
  PATENT_PLEDGE_MARKDOWN,
  SDK_DECODER_ARTIFACTS,
  THREAT_MODEL_MATRIX,
  type SdkLanguageId,
  type ThreatModelEntry,
} from '../../data/openProtocolSpec';
import {
  buildBbConformanceSuiteDocument,
  runBbConformanceSuite,
  type BbConformanceRunSummary,
} from '../../lib/bbConformanceSuite';
import { downloadJson, downloadText } from '../../lib/downloadBlob';

const THREAT_STATUS_LABELS: Record<ThreatModelEntry['status'], { label: string; className: string }> = {
  in_spec: {
    label: 'In Spec',
    className: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
  },
  requires_ca: {
    label: 'Requires CA Cert',
    className: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
  },
  engineering_target: {
    label: 'Target Budget',
    className: 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300',
  },
};

const THREAT_CATEGORIES: Array<{ id: 'all' | ThreatModelEntry['category']; label: string }> = [
  { id: 'all', label: 'All Risks' },
  { id: 'anti_abuse', label: 'Anti-Abuse' },
  { id: 'spoofing', label: 'Spoofing & Trust' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'legal', label: 'Legal Exemptions' },
  { id: 'performance', label: 'Power & Latency' },
];

export function OemProtocolHubPanel() {
  const [selectedLang, setSelectedLang] = useState<SdkLanguageId>('c99');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [threatFilter, setThreatFilter] = useState<'all' | ThreatModelEntry['category']>('all');
  const [conformanceResult, setConformanceResult] = useState<BbConformanceRunSummary | null>(null);
  const [aiProbe, setAiProbe] = useState<OnnxWebGpuCapabilityReport | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void probeOnnxWebGpuCapabilities().then((report) => {
      if (active) setAiProbe(report);
    });
    void fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && typeof data?.geminiConfigured === 'boolean') {
          setGeminiConfigured(data.geminiConfigured);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeSdk = useMemo(
    () => SDK_DECODER_ARTIFACTS.find((item) => item.id === selectedLang) ?? SDK_DECODER_ARTIFACTS[0],
    [selectedLang]
  );

  const filteredThreats = useMemo(
    () =>
      threatFilter === 'all'
        ? THREAT_MODEL_MATRIX
        : THREAT_MODEL_MATRIX.filter((entry) => entry.category === threatFilter),
    [threatFilter]
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted sandboxes
    }
  };

  const handleRunSuite = () => {
    setConformanceResult(runBbConformanceSuite());
  };

  const handleDownloadVectors = () => {
    downloadJson(buildBbConformanceSuiteDocument(), 'conformance-vectors.json');
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. Open Draft Spec & RAND-Zero Patent Pledge */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-mono font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                {OPEN_PROTOCOL_META.protocolId} · {OPEN_PROTOCOL_META.status}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-300 text-[11px] font-mono font-bold">
                <Scale className="w-3.5 h-3.5" />
                {OPEN_PROTOCOL_META.license}
              </span>
            </div>
            <h3 className="text-base font-bold text-white">
              OEM Adoption Kit: Open Spec, Reference Decoders &amp; Threat Model
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {OPEN_PROTOCOL_META.legacyNote} Compact UUID:{' '}
              <code className="text-emerald-400">{OPEN_PROTOCOL_META.compactUuid}</code> · Extended AD:{' '}
              <code className="text-emerald-400">{OPEN_PROTOCOL_META.extendedUuid}</code> /{' '}
              <code className="text-emerald-400">{OPEN_PROTOCOL_META.companyId}</code> · Checksum:{' '}
              <code className="text-slate-300">{OPEN_PROTOCOL_META.checksum}</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              id="btn-download-open-spec"
              onClick={() =>
                downloadText(OPEN_SPEC_MARKDOWN, 'OPEN_SPEC_BB_BLE_V1.md', 'text/markdown;charset=utf-8')
              }
              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>1-Page Spec (.md)</span>
            </button>
            <button
              type="button"
              id="btn-download-patent-pledge"
              onClick={() =>
                downloadText(PATENT_PLEDGE_MARKDOWN, 'PATENT_PLEDGE.md', 'text/markdown;charset=utf-8')
              }
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5 text-blue-400" />
              <span>Patent Pledge (.md)</span>
            </button>
          </div>
        </div>

        {/* 3-Step Pilot Onboarding Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-800/80">
          {[
            {
              step: '01 · CI Check (10 min)',
              title: 'Run Golden Test Vectors',
              body: 'Drop a zero-allocation decoder into your build and verify 10/10 vectors from conformance-vectors.json.',
            },
            {
              step: '02 · Passive BLE Hook',
              title: 'Piggyback Existing Scans',
              body: 'Listen for 0xFE69 inside existing low-power BLE scan windows with an RSSI >= -70 dBm gate.',
            },
            {
              step: '03 · Trust & Proof',
              title: 'Attach CA-Backed C2PA',
              body: 'Sign redacted media provenance with your platform CA key so downstream apps verify opt-out integrity.',
            },
          ].map((item) => (
            <div key={item.step} className="rounded-xl bg-slate-900/60 border border-slate-800/80 p-3 space-y-1">
              <div className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-wider">
                {item.step}
              </div>
              <div className="text-xs font-bold text-white">{item.title}</div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>

        {/* TX & RX Reference Readiness Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
          <div className="rounded-xl bg-slate-900/60 border border-emerald-500/25 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-bold text-emerald-400 uppercase tracking-wider">
                Ready in Repo · TX &amp; RX Reference Kit
              </span>
              <span className="text-[10px] font-mono text-emerald-300/90">10/10 vectors</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              <strong>TX:</strong> ESP32-C3 &amp; nRF52840 firmware, WebSerial provisioner, and Capacitor iOS/Android TX+RX BLE plugins.{' '}
              <strong>RX:</strong>{' '}
              <code className="text-emerald-300">bb_ble_v1_receiver.h</code> (zero-alloc C99),{' '}
              <code className="text-emerald-300">BbBleV1Receiver.swift</code>,{' '}
              <code className="text-emerald-300">BbBleV1Receiver.kt</code>, and{' '}
              <code className="text-emerald-300">verify_conformance.mjs</code> with CRC-16/MODBUS, -70 dBm RSSI gate, 10s TTL cache, and opcode arbitration.
            </p>
          </div>
          <div className="rounded-xl bg-slate-900/60 border border-amber-500/25 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-bold text-amber-400 uppercase tracking-wider">
                OEM / Lab Side · Still Required
              </span>
              <span className="text-[10px] font-mono text-amber-300/90">Production</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Camera ISP/NPU pipeline hooks, spatial face-to-beacon binding (AoA/UWB/Channel Sounding for crowds), CA-backed C2PA trust-list &amp; OpenID4VP venue issuer registries, measured power/latency lab benchmarks, FCC/CE hardware certification, and signed native app-store builds.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Copy-Paste Reference Decoders */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Code className="w-4 h-4 text-emerald-400" />
            <div>
              <h4 className="text-sm font-bold text-white">Zero-Allocation Reference Decoders</h4>
              <p className="text-[11px] text-slate-400">{activeSdk.target} — {activeSdk.notes}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SDK_DECODER_ARTIFACTS.map((artifact) => (
              <button
                key={artifact.id}
                type="button"
                id={`sdk-lang-${artifact.id}`}
                onClick={() => setSelectedLang(artifact.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition cursor-pointer ${
                  selectedLang === artifact.id
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {artifact.label}
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 py-2 bg-slate-900/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-mono text-slate-300">{activeSdk.filename}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy(activeSdk.id, activeSdk.code)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              {copiedId === activeSdk.id ? (
                <>
                  <ClipboardCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => downloadText(activeSdk.code, activeSdk.filename, 'text/plain;charset=utf-8')}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          </div>
        </div>

        <pre className="p-4 text-[11px] font-mono text-emerald-200/90 overflow-x-auto max-h-80 leading-relaxed bg-slate-950">
          <code>{activeSdk.code}</code>
        </pre>
      </div>

      {/* 3. Live Conformance Test Harness */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Golden Conformance Vector Suite (10 Vectors)</span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Deterministic test cases covering opcodes 0x00–0x05, flag bitfields, CRC-16 tamper rejection, version rejection, truncated input safety, and 28B extended AD frames.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              id="btn-run-conformance-suite"
              onClick={handleRunSuite}
              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run Conformance Suite</span>
            </button>
            <button
              type="button"
              id="btn-download-conformance-json"
              onClick={handleDownloadVectors}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>conformance-vectors.json</span>
            </button>
          </div>
        </div>

        {conformanceResult && (
          <div className="space-y-3">
            <div
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between text-xs font-mono font-bold ${
                conformanceResult.allPassed
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/35 text-rose-300'
              }`}
            >
              <span>
                {conformanceResult.allPassed
                  ? `PASS: ${conformanceResult.passed}/${conformanceResult.total} vectors verified byte-exact`
                  : `FAIL: ${conformanceResult.failed} vector(s) mismatched`}
              </span>
              <span className="text-[10px] opacity-80">BB-BLE-v1 · CRC-16/MODBUS</span>
            </div>

            <div className="grid grid-cols-1 gap-2 max-h-72 overflow-y-auto pr-1">
              {conformanceResult.results.map(({ vector, passed, mismatchDetails }) => (
                <div
                  key={vector.id}
                  className="rounded-xl bg-slate-900/60 border border-slate-800 p-3 flex flex-col gap-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold text-white flex items-center gap-1.5">
                      {passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      )}
                      {vector.id}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {vector.expectValid ? 'expect: VALID' : 'expect: REJECT'}
                      {vector.expectedChecksumHex ? ` · CRC ${vector.expectedChecksumHex}` : ''}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{vector.description}</p>
                  <code className="text-[10px] font-mono text-emerald-300/80 break-all">{vector.hex}</code>
                  {mismatchDetails && (
                    <span className="text-[10px] font-mono text-rose-300">{mismatchDetails}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 4. Threat Model & Abuse-Mitigation Matrix */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Threat Model &amp; Abuse-Mitigation Review</span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Direct answers to the top security, legal, and hardware-budget objections raised by OEM reviewers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {THREAT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setThreatFilter(cat.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition cursor-pointer ${
                  threatFilter === cat.id
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filteredThreats.map((item) => {
            const badge = THREAT_STATUS_LABELS[item.status];
            return (
              <div
                key={item.id}
                className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{item.threat}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold whitespace-nowrap ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  <strong className="text-slate-300">OEM Concern:</strong> {item.oemConcern}
                </p>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  <strong className="text-emerald-400">Mitigation:</strong> {item.mitigation}
                </p>
              </div>
            );
          })}
        </div>

        <p className="text-[10px] font-mono text-slate-500 border-t border-slate-800/80 pt-3">
          Transparency note: power and latency figures in this panel are engineering design targets for OEM pilot testing — not certified laboratory measurements. Production compliance claims require hardware-in-the-loop verification.
        </p>
      </div>

      {/* 5. Next-Gen Ranging Matrix & Dual AI Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-cyan-400" />
              <span>Next-Gen Ranging Roadmap</span>
            </h4>
            <span className="text-[10px] font-mono text-slate-400">
              docs/hardware/RANGING_BLE6_CS_AND_UWB.md
            </span>
          </div>
          <div className="space-y-2 text-[11px]">
            <div className="rounded-xl bg-slate-900/60 border border-emerald-500/25 p-3">
              <div className="font-mono font-bold text-emerald-400">v1 Shipped · BLE Advertising RSSI</div>
              <p className="text-slate-300 mt-0.5">
                Works on ~$3 ESP32-C3 / nRF52840 tags and all phones today. Uses <code className="text-emerald-300">-70 dBm</code> gate (zone proximity only, no bearing).
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3">
              <div className="font-mono font-bold text-cyan-300">v2 Planned · BLE 6.0 Channel Sounding (RTT + PBR)</div>
              <p className="text-slate-300 mt-0.5">
                Target ~±50 cm (expect ~±1 m multipath drift). Build on <strong>Nordic nRF54L15</strong> + Zephyr RTOS (<code className="text-slate-200">connected_cs</code>). Note: ESP32-C3/C6 lack native CS radio hardware.
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3">
              <div className="font-mono font-bold text-amber-300">v2 Planned · IEEE 802.15.4z UWB</div>
              <p className="text-slate-300 mt-0.5">
                ~±10–30 cm line-of-sight with azimuth/elevation bearing. Maps straight into existing <code className="text-slate-200">distance_m</code> / <code className="text-slate-200">bearing_deg</code> inputs inside <code className="text-slate-200">bb_ble_v1_spatial.h</code>.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-400" />
            <span>Dual AI Status (Offline Open + Optional Cloud)</span>
          </h4>
          <div className="space-y-2 text-[11px]">
            <div className="rounded-xl bg-slate-900/60 border border-emerald-500/25 p-3">
              <div className="flex items-center justify-between gap-2 font-mono font-bold">
                <span className="text-emerald-400">Default · MediaPipe BlazeFace WASM</span>
                <span className="text-emerald-300">Active Offline</span>
              </div>
              <p className="text-slate-300 mt-0.5">
                Runs 100% locally in your browser with bundled weights—zero camera frames or audio leave the device.
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3">
              <div className="flex items-center justify-between gap-2 font-mono font-bold">
                <span className="text-cyan-300">Optional Hook · ONNX Runtime WebGPU</span>
                <span className={aiProbe?.recommendedBackend === 'onnx_webgpu_ready' ? 'text-emerald-300' : 'text-slate-400'}>
                  {aiProbe === null
                    ? 'Probing...'
                    : aiProbe.recommendedBackend === 'onnx_webgpu_ready'
                      ? 'Hardware Ready'
                      : 'Fallback: WASM'}
                </span>
              </div>
              <p className="text-slate-300 mt-0.5">
                {aiProbe?.summary ?? 'Checking WebGPU, OffscreenCanvas, and Worker support...'}
                {aiProbe?.adapterVendorHint ? ` (${aiProbe.adapterVendorHint})` : ''}
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3">
              <div className="flex items-center justify-between gap-2 font-mono font-bold">
                <span className="text-amber-300">Optional Server · Gemini AI Copilot</span>
                <span className={geminiConfigured ? 'text-emerald-300' : 'text-slate-400'}>
                  {geminiConfigured === null
                    ? 'Checking...'
                    : geminiConfigured
                      ? 'Server Key Set'
                      : 'Not Configured'}
                </span>
              </div>
              <p className="text-slate-300 mt-0.5">
                Strictly opt-in server-side proxy (<code className="text-slate-200">/api/gemini/*</code>). API keys never ship to the browser; core shielding works fully without it.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
