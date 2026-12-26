import { useEffect, useState } from 'react';
import { Cpu, FlaskConical, Radio, ShieldCheck, Wifi } from 'lucide-react';
import { compareRangingAccuracy } from '../../lib/nfcDoorwayTag';
import { probeOnnxWebGpuCapabilities, type OnnxWebGpuCapabilityReport } from '../../lib/onnxWebGpuProbe';

export function FutureLabPanel() {
  const [distanceMeters, setDistanceMeters] = useState(6);
  const [environment, setEnvironment] = useState<'open_line' | 'indoor_office' | 'dense_crowd'>('indoor_office');
  const [gpuReport, setGpuReport] = useState<OnnxWebGpuCapabilityReport | null>(null);
  const [webNnPresent, setWebNnPresent] = useState(false);

  useEffect(() => {
    void probeOnnxWebGpuCapabilities().then(setGpuReport);
    if (typeof navigator !== 'undefined') {
      const nav = navigator as Navigator & { ml?: { createContext?: unknown } };
      setWebNnPresent(Boolean(nav.ml && typeof nav.ml.createContext === 'function'));
    }
  }, []);

  const ranging = compareRangingAccuracy(distanceMeters, environment);
  // Bluetooth 6.0 Channel Sounding phase-based ranging (~0.25–0.5m typical target envelope)
  const bt6ErrorMeters = Number(
    (environment === 'open_line' ? 0.22 : environment === 'indoor_office' ? 0.35 : 0.48).toFixed(2),
  );

  return (
    <section
      id="future-lab-panel"
      className="bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-5"
    >
      <div className="space-y-1 border-b border-slate-900 pb-3">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="text-amber-300 font-semibold">Future Lab</span>
          <span aria-hidden="true">·</span>
          <span>Standards &amp; R&amp;D</span>
          <span aria-hidden="true">·</span>
          <span>Not live radio capture</span>
        </div>
        <h3 className="text-base font-semibold text-white flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-amber-300" />
          <span>Next-Gen Sensing &amp; On-Device Hardware Explorer</span>
        </h3>
        <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
          Honest look at emerging wireless and AI standards shaping privacy over the next few years. Browser sandboxes cannot access raw Wi-Fi CSI or UWB radios—so standards models below are clearly separated from live device probes.
        </p>
      </div>

      {/* Live WebGPU + WebNN Hardware Probe */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="p-3.5 rounded-xl bg-slate-900/50 border border-slate-800/80 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              Live Probe: WebGPU &amp; WebNN
            </span>
            <span className="text-emerald-400 font-medium">Real probe</span>
          </div>
          <p className="text-slate-300 font-mono text-[11px]">
            WebGPU: {gpuReport?.webGpuAdapterAvailable ? gpuReport.adapterVendorHint || 'Adapter ready' : 'Unavailable'}
            {' · '}
            WebNN NPU: {webNnPresent ? 'API present' : 'Not exposed yet'}
          </p>
          <p className="text-slate-400">
            As WebNN rolls out, face blurring and audio redaction can run directly on phone Neural Processing Units with lower battery drain and zero cloud upload.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/50 border border-slate-800/80 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5 text-amber-300" />
              IEEE 802.11bf (Wi-Fi Sensing)
            </span>
            <span className="text-amber-300 font-medium">Standard / R&amp;D</span>
          </div>
          <p className="text-slate-300">
            Analyzes ambient Channel State Information (CSI) reflections to infer room presence, movement, or breathing without cameras.
          </p>
          <p className="text-slate-400">
            Privacy gap: WPA3 encrypts data payloads, not physical multipath channel measurements. Always review router/mesh opt-in sensing settings.
          </p>
        </div>
      </div>

      {/* Interactive Ranging Precision Comparison: BLE RSSI vs Bluetooth 6.0 vs UWB */}
      <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-white flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-emerald-400" />
              Ranging Error Model: BLE RSSI vs. Bluetooth 6.0 vs. UWB
            </h4>
            <p className="text-xs text-slate-400">
              Interactive comparison showing why RSSI alone triggers false alerts through walls while Channel Sounding &amp; UWB tighten doorway boundaries.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-300">{distanceMeters} m target</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1.5">
            <span className="text-slate-300">Distance (meters)</span>
            <input
              type="range"
              min={1}
              max={25}
              step={1}
              value={distanceMeters}
              onChange={(e) => setDistanceMeters(Number(e.target.value))}
              className="w-full accent-emerald-400"
            />
          </label>
          <div className="flex items-end gap-1.5">
            {([
              { id: 'open_line', label: 'Open air' },
              { id: 'indoor_office', label: 'Office' },
              { id: 'dense_crowd', label: 'Crowd' },
            ] as const).map((env) => (
              <button
                key={env.id}
                type="button"
                onClick={() => setEnvironment(env.id)}
                className={`flex-1 min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition ${
                  environment === env.id
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {env.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80">
            <div className="text-slate-400">Classic BLE RSSI</div>
            <div className="font-mono tabular-nums text-base font-semibold text-rose-400 mt-0.5">
              ±{ranging.bleErrorMeters} m
            </div>
            <p className="text-slate-500 mt-1">Affected by walls, pockets, and human bodies.</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80">
            <div className="text-slate-400">Bluetooth 6.0 Channel Sounding</div>
            <div className="font-mono tabular-nums text-base font-semibold text-amber-300 mt-0.5">
              ±{bt6ErrorMeters} m
            </div>
            <p className="text-slate-500 mt-1">Phase-Based Ranging + RTT (requires paired BT 6.0 hardware).</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80">
            <div className="text-slate-400">Ultra-Wideband (UWB)</div>
            <div className="font-mono tabular-nums text-base font-semibold text-emerald-400 mt-0.5">
              ±{ranging.uwbErrorMeters} m
            </div>
            <p className="text-slate-500 mt-1">Time-of-Flight pulses; strongest doorway threshold precision.</p>
          </div>
        </div>
      </div>

      {/* C2PA & Optical Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="p-3.5 rounded-xl bg-slate-900/40 border border-slate-800/80 space-y-1">
          <div className="font-semibold text-white flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            C2PA 2.x &amp; Regulatory Horizon
          </div>
          <p className="text-slate-400 leading-relaxed">
            EU AI Act Article 50 and California SB 942 push machine-readable provenance for synthetic media. Future BlurBubble builds can pair anonymous zero-knowledge proofs with C2PA so users verify authenticity without exposing personal identity.
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900/40 border border-slate-800/80 space-y-1">
          <div className="font-semibold text-white">Optical &amp; IR Eyewear Reality Check</div>
          <p className="text-slate-400 leading-relaxed">
            High-output infrared LEDs on hats or glasses can saturate older CCD sensors, yet modern phone cameras include IR-cut filters that greatly reduce IR blinding. Hardware privacy covers and pre-capture opt-out remain more reliable.
          </p>
        </div>
      </div>
    </section>
  );
}
