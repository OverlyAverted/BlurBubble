import { ArrowRight, Code, Cpu, Radio, Sliders } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';

export interface OemPayloadParams {
  scope: string;
  format: string;
  enableVideoBlur: boolean;
  enableAudioScramble: boolean;
  minDistance: number;
  keyRotInterval: number;
  vibrationPulsePattern: string;
}

interface OemProtocolsPanelProps {
  oemPayloadParams: OemPayloadParams;
  setOemPayloadParams: Dispatch<SetStateAction<OemPayloadParams>>;
  isSimulatingOemBroadcaster: boolean;
  setIsSimulatingOemBroadcaster: (value: boolean) => void;
  oemBroadcastLogs: string[];
  publicKeyBase64?: string;
}

export function OemProtocolsPanel({
  oemPayloadParams,
  setOemPayloadParams,
  isSimulatingOemBroadcaster,
  setIsSimulatingOemBroadcaster,
  oemBroadcastLogs,
  publicKeyBase64,
}: OemProtocolsPanelProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5 bg-slate-900/40 border border-slate-800 p-6 rounded-2xl space-y-6">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            Configure Beacon Broadcast
          </h3>
          <p className="text-xs text-slate-400 mt-1 font-sans">
            Adjust parameters of your hardware shield or soft-beacon to inspect raw compliance packets assembled in real-time.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] text-slate-500 uppercase font-bold block">Protocol Scope</label>
            <select
              value={oemPayloadParams.scope}
              onChange={(e) => setOemPayloadParams((prev) => ({ ...prev, scope: e.target.value }))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
            >
              <option value="opt-out-global">opt-out-global (Default BB-BLE-v1)</option>
              <option value="opt-out-school">opt-out-school (Zone Restricted)</option>
              <option value="opt-out-high-privacy">opt-out-high-privacy (Lockdown)</option>
            </select>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[10px]">
              <span className="text-slate-500 uppercase font-bold">Signal Radius (Power)</span>
              <span className="text-cyan-400 font-bold font-mono tabular-nums">{oemPayloadParams.minDistance} Meters</span>
            </div>
            <input
              type="range"
              min="5"
              max="50"
              step="5"
              value={oemPayloadParams.minDistance}
              onChange={(e) => setOemPayloadParams((prev) => ({ ...prev, minDistance: parseInt(e.target.value, 10) }))}
              className="w-full accent-cyan-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <label className="flex items-center gap-2 cursor-pointer bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 hover:border-slate-700">
              <input
                type="checkbox"
                checked={oemPayloadParams.enableVideoBlur}
                onChange={(e) => setOemPayloadParams((prev) => ({ ...prev, enableVideoBlur: e.target.checked }))}
                className="rounded accent-cyan-400 w-3.5 h-3.5"
              />
              <div className="text-[10px]">
                <span className="font-bold text-slate-300 block">Apply Blur</span>
                <span className="text-slate-500">Real-time YUV</span>
              </div>
            </label>

            <label className="flex items-center gap-2 cursor-pointer bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 hover:border-slate-700">
              <input
                type="checkbox"
                checked={oemPayloadParams.enableAudioScramble}
                onChange={(e) => setOemPayloadParams((prev) => ({ ...prev, enableAudioScramble: e.target.checked }))}
                className="rounded accent-cyan-400 w-3.5 h-3.5"
              />
              <div className="text-[10px]">
                <span className="font-bold text-slate-300 block">Scramble Voice</span>
                <span className="text-slate-500">Watermark payload</span>
              </div>
            </label>
          </div>

          <button
            type="button"
            onClick={() => setIsSimulatingOemBroadcaster(!isSimulatingOemBroadcaster)}
            className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 border cursor-pointer whitespace-nowrap ${
              isSimulatingOemBroadcaster
                ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20'
            }`}
          >
            <Radio className="w-4 h-4" />
            {isSimulatingOemBroadcaster ? 'Stop Local Compliance Broadcaster' : 'Start Local Compliance Broadcaster'}
          </button>
        </div>
      </div>

      <div className="lg:col-span-7 bg-slate-900/40 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between space-y-6">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Code className="w-4 h-4 text-cyan-400" />
            BLE ADV Packet Assembly &amp; Log Output
          </h3>
          <p className="text-xs text-slate-400 mt-1 font-sans">
            Inspect the low-level Bluetooth Low Energy Manufacturer-Specific AD data structure parsed by compliant receivers.
          </p>
        </div>

        <div className="space-y-4">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <span className="text-[9px] text-slate-500 uppercase font-bold font-mono">AD structure payload (HEX dump)</span>
            <div className="flex flex-wrap gap-1.5 mt-2 font-mono text-xs tabular-nums">
              <span className="bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded">1E</span>
              <span className="bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded">FF</span>
              <span className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-1.5 py-0.5 rounded font-bold">99 04</span>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded font-bold">02</span>
              <span className="bg-slate-900 text-slate-300 px-1.5 py-0.5 rounded">
                {oemPayloadParams.enableVideoBlur ? '01' : '00'}
              </span>
              <span className="bg-slate-900 text-slate-300 px-1.5 py-0.5 rounded">
                {oemPayloadParams.enableAudioScramble ? '01' : '00'}
              </span>
              <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 px-1.5 py-0.5 rounded font-bold">
                {oemPayloadParams.minDistance.toString(16).padStart(2, '0').toUpperCase()}
              </span>
              {publicKeyBase64 ? (
                <>
                  <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded">7A</span>
                  <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded">F3</span>
                  <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded">11</span>
                  <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded">DE</span>
                </>
              ) : (
                <span className="text-slate-600 italic">No signature</span>
              )}
              <span className="bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded">00</span>
              <span className="bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded">00</span>
              <span className="bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded">EA</span>
              <span className="bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded">82</span>
            </div>
          </div>

          <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 font-mono text-[10px] text-slate-400 space-y-1.5 h-48 overflow-y-auto">
            {oemBroadcastLogs.map((log, idx) => (
              <div key={idx} className="border-l-2 border-slate-800 pl-2 leading-relaxed">
                {log}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function OemCamerasPanel() {
  return (
    <div className="space-y-6">
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row items-center gap-6 backdrop-blur-md">
        <div className="bg-cyan-500/10 p-4 rounded-xl border border-cyan-500/20 shrink-0">
          <Cpu className="w-10 h-10 text-cyan-400" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-white">Natively Baked Image Signal Processor (ISP) Censorship</h3>
          <p className="text-sm text-slate-400 mt-1 font-sans leading-relaxed">
            Rather than relying on post-processing, compliant hardware (Apple/Google lenses, GoPro firmware) intercepts raw pixel arrays directly within the camera pipeline (ISP). Before data is saved to flash, a low-latency detector verifies nearby BLE opt-out signatures and pixelates YUV frames.
          </p>
          <p className="text-xs font-mono text-emerald-300 mt-2.5">
            Live Browser Reference: BlazeFace (WebGL2 → XNNPACK WASM CPU) · Native FaceDetector · Offline Cluster · Zero-CDN SHA-256 Cache · ECDSA P-256 Benchmark Receipts
          </p>
        </div>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-6 border-b border-slate-900 pb-2">
          ON-DEVICE SECURE MEDIA FLOW
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
          <div className="md:col-span-3 bg-slate-900/50 border border-slate-800 p-4 rounded-xl text-center space-y-2">
            <div className="w-8 h-8 rounded-full bg-slate-950 flex items-center justify-center mx-auto border border-slate-800 text-slate-500 text-xs font-bold">
              1
            </div>
            <h5 className="text-xs font-bold text-white">RAW Optical Feed</h5>
            <p className="text-[10px] text-slate-500 font-sans leading-normal">
              Full-resolution RGB/YUV data streamed directly from Sony/OmniVision sensor nodes.
            </p>
          </div>

          <div className="md:col-span-1 text-center hidden md:block">
            <ArrowRight className="w-5 h-5 mx-auto text-cyan-400" />
          </div>

          <div className="md:col-span-3 bg-cyan-500/5 border border-cyan-500/30 p-5 rounded-xl text-center space-y-3 relative overflow-hidden">
            <span className="text-[9px] font-mono font-black uppercase text-cyan-400">FILTER ACTIVE</span>
            <div className="w-8 h-8 rounded-full bg-cyan-950 flex items-center justify-center mx-auto border border-cyan-500/30 text-cyan-400 text-xs font-bold">
              2
            </div>
            <h5 className="text-xs font-bold text-cyan-400">BlurBubble ISP Filter</h5>
            <p className="text-[10px] text-slate-300 font-sans leading-normal">
              Detects P-256 beacon tags, checks registered biometric commitments in the local BLE envelope, and pixelates YUV matrices.
            </p>
          </div>

          <div className="md:col-span-1 text-center hidden md:block">
            <ArrowRight className="w-5 h-5 mx-auto text-cyan-400" />
          </div>

          <div className="md:col-span-3 bg-slate-900/50 border border-slate-800 p-4 rounded-xl text-center space-y-2">
            <div className="w-8 h-8 rounded-full bg-slate-950 flex items-center justify-center mx-auto border border-slate-800 text-slate-500 text-xs font-bold">
              3
            </div>
            <h5 className="text-xs font-bold text-emerald-400">Compliant Encoded File</h5>
            <p className="text-[10px] text-slate-500 font-sans leading-normal">
              MP4, H.265, or AAC output committed to flash storage with visual and acoustic redaction applied.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
        <div className="flex justify-between items-center border-b border-slate-800 pb-4 mb-4">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono">
            ISP PIPELINE REGISTER IMPLEMENTATION (C++)
          </h4>
          <span className="bg-slate-950 text-slate-500 text-[10px] font-mono px-2 py-0.5 rounded border border-slate-800">
            core_camera_filter.cpp
          </span>
        </div>

        <pre className="bg-slate-950 p-5 rounded-xl border border-slate-900 text-cyan-400/90 text-xs font-mono overflow-x-auto leading-relaxed max-h-72">
{`#include <blur_bubble_oem_sdk.h>
#include <image_signal_processor.h>

void OnRawFrameCaptured(YUVFrame* frame, BLEScannerEnvelope* envelope) {
    if (!envelope->HasActiveOptOutSignals()) return;
    for (const auto& signal : envelope->GetActiveSignals()) {
        if (BlurBubble::VerifyOptOutSignature(signal.publicKey, signal.signedToken)) {
            for (auto& face : CoreML::DetectFaces(frame)) {
                if (BlurBubble::MatchesPrivacySignature(face, signal.biometricFingerprint)) {
                    ISP::ApplyPixelationFilter(frame, face, FILTER_LEVEL_PIXELATE);
                }
            }
            if (signal.requestAudioScramble) {
                ISP::InjectAcousticWatermark(frame->audioBuffer, WATERMARK_RFC9402_COMPLIANT);
            }
        }
    }
}`}
        </pre>
      </div>
    </div>
  );
}
