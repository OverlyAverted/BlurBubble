import React from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Bot,
  Compass,
  Cpu,
  EyeOff,
  FlaskConical,
  Gamepad2,
  Layers,
  Users,
} from 'lucide-react';
import {
  CitizenState,
} from '../../types';

interface BeaconExperimentalTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: any) => void;
}

export const BeaconExperimentalTab: React.FC<BeaconExperimentalTabProps> = ({
  state,
  onChange,
  onAddLog,
}) => {


  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
    <div className="bg-slate-950/60 border border-slate-900 rounded-xl p-5 space-y-3 relative overflow-hidden">
      <div className="absolute right-0 top-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5 font-sans">
            <FlaskConical className="w-4 h-4 text-emerald-400 animate-pulse" />
            Speculative &amp; Experimental Countermeasures Lab
          </h3>
          <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
            Sandbox for next-generation privacy shielding. Simulate biothermal masking, retroreflective lens disruption, and adversarial AI countermeasures.
          </p>
        </div>
        <span className="text-[10px] bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 px-2.5 py-0.5 rounded-full font-mono uppercase font-semibold">
          Speculative Tech Area
        </span>
      </div>

      <div className="bg-yellow-500/5 border border-yellow-500/10 rounded-lg p-3 flex items-start gap-2.5 text-[10px] text-yellow-400/90 leading-relaxed font-sans">
        <span className="text-sm shrink-0">⚠️</span>
        <div>
          <strong className="block text-white mb-0.5">Physical Device Limitations</strong>
          These defenses are highly advanced simulations of prototype concepts. Standard smartphones do not possess near-IR or active-laser arrays natively. Refer to the diagnostic panel on the right to verify which shields can run directly on your current browser.
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="space-y-4">
        <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-4 space-y-4">
          <h4 className="text-xs font-bold text-slate-300 font-mono tracking-wider uppercase border-b border-slate-900 pb-2">
            Active Shields Configuration
          </h4>

          <div className="space-y-3">
            <div
              className={`p-3.5 rounded-xl border transition-all ${
                state.thermalPulseEnabled
                  ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                  : 'bg-slate-950/20 border-slate-900/60 text-slate-400'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    Thermal Infrared (FLIR) Pulse Masker
                  </span>
                  <span className="text-[10px] text-slate-400 block leading-relaxed pr-2">
                    Emits rapid, micro-calibrated biothermal pulses. Simulates heat signature masking to prevent biometric FLIR face-mapping.
                  </span>
                </div>
                <button
                  type="button"
                  id="toggle-thermal-masker"
                  onClick={() => onChange({ ...state, thermalPulseEnabled: !state.thermalPulseEnabled })}
                  className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase border transition shrink-0 ${
                    state.thermalPulseEnabled
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {state.thermalPulseEnabled ? 'ACTIVE' : 'OFF'}
                </button>
              </div>
            </div>

            <div
              className={`p-3.5 rounded-xl border transition-all ${
                state.retroScramblerEnabled
                  ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                  : 'bg-slate-950/20 border-slate-900/60 text-slate-400'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                    <EyeOff className="w-3.5 h-3.5 text-emerald-400" />
                    Retroreflective Lens Scrambler
                  </span>
                  <span className="text-[10px] text-slate-400 block leading-relaxed pr-2">
                    Detects optical feedback from smartphone or CCTV camera lenses. Triggers targeted safe anti-reflection flares to overexpose captures.
                  </span>
                </div>
                <button
                  type="button"
                  id="toggle-retro-scrambler"
                  onClick={() => onChange({ ...state, retroScramblerEnabled: !state.retroScramblerEnabled })}
                  className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase border transition shrink-0 ${
                    state.retroScramblerEnabled
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {state.retroScramblerEnabled ? 'ACTIVE' : 'OFF'}
                </button>
              </div>
            </div>

            <div
              className={`p-3.5 rounded-xl border transition-all ${
                state.antiLipReadingEnabled
                  ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                  : 'bg-slate-950/20 border-slate-900/60 text-slate-400'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                    Anti-Lip Reading Coordinate Deflector
                  </span>
                  <span className="text-[10px] text-slate-400 block leading-relaxed pr-2">
                    Feeds micro-oscillations into real-time facial feature bounding boxes to prevent AI lip-reconstruction.
                  </span>
                </div>
                <button
                  type="button"
                  id="toggle-lip-reading"
                  onClick={() => onChange({ ...state, antiLipReadingEnabled: !state.antiLipReadingEnabled })}
                  className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase border transition shrink-0 ${
                    state.antiLipReadingEnabled
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {state.antiLipReadingEnabled ? 'ACTIVE' : 'OFF'}
                </button>
              </div>
            </div>

            <div
              className={`p-3.5 rounded-xl border transition-all ${
                state.lidarMeshFloodEnabled
                  ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                  : 'bg-slate-950/20 border-slate-900/60 text-slate-400'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-400" />
                    LiDAR 3D Mesh Deflection Projector
                  </span>
                  <span className="text-[10px] text-slate-400 block leading-relaxed pr-2">
                    Emits spatial depth laser deflection pulses to scramble point-cloud 3D mapping scans of nearby devices.
                  </span>
                </div>
                <button
                  type="button"
                  id="toggle-lidar-mesh"
                  onClick={() => onChange({ ...state, lidarMeshFloodEnabled: !state.lidarMeshFloodEnabled })}
                  className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase border transition shrink-0 ${
                    state.lidarMeshFloodEnabled
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {state.lidarMeshFloodEnabled ? 'ACTIVE' : 'OFF'}
                </button>
              </div>
            </div>

            <div
              className={`p-3.5 rounded-xl border transition-all ${
                state.adversarialPoisoning
                  ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                  : 'bg-slate-950/20 border-slate-900/60 text-slate-400'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                    <Bot className="w-3.5 h-3.5 text-emerald-400" />
                    Adversarial Pixel Poisoning
                  </span>
                  <span className="text-[10px] text-slate-400 block leading-relaxed pr-2">
                    Injects specialized high-contrast color noise patterns into smart video feeds to corrupt convolutional neural networks.
                  </span>
                </div>
                <button
                  type="button"
                  id="toggle-adversarial"
                  onClick={() => onChange({ ...state, adversarialPoisoning: !state.adversarialPoisoning })}
                  className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase border transition shrink-0 ${
                    state.adversarialPoisoning
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {state.adversarialPoisoning ? 'ACTIVE' : 'OFF'}
                </button>
              </div>
            </div>

            <div
              className={`p-3.5 rounded-xl border transition-all ${
                state.decoyPersonaBroadcast
                  ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                  : 'bg-slate-950/20 border-slate-900/60 text-slate-400'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                    Decoy Metadata &amp; BLE Spoofing
                  </span>
                  <span className="text-[10px] text-slate-400 block leading-relaxed pr-2">
                    Broadcasting randomized device MAC payloads to generate multiple mock metadata targets, confusing localization tracking.
                  </span>
                </div>
                <button
                  type="button"
                  id="toggle-decoy"
                  onClick={() => onChange({ ...state, decoyPersonaBroadcast: !state.decoyPersonaBroadcast })}
                  className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase border transition shrink-0 ${
                    state.decoyPersonaBroadcast
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {state.decoyPersonaBroadcast ? 'ACTIVE' : 'OFF'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-900 pb-2">
            <h4 className="text-xs font-bold text-slate-300 font-mono tracking-wider uppercase flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-emerald-400" />
              Real-World Compatibility Diagnostics
            </h4>
            <span className="text-[9px] font-mono text-slate-500">USER DEVICE CHECK</span>
          </div>

          <p className="text-[10px] text-slate-400 leading-normal font-sans">
            Will this app work on your phone in real life? Standard browsers restrict direct hardware radio controls. Let's inspect your current device capabilities:
          </p>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-slate-900 text-[10px]">
              <span className="text-slate-300 font-sans">GPS Geofencing / Zone Protection</span>
              <div className="flex items-center gap-1.5 font-mono">
                <span className="text-emerald-400">●</span>
                <span className="text-slate-300">NATIVELY SUPPORTED</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-slate-900 text-[10px]">
              <div className="space-y-0.5">
                <span className="text-slate-300 block font-sans">Haptic Pocket Buzzers (Alerts)</span>
                <span className="text-[9px] text-slate-500 block font-sans">Tested via browser Vibration API</span>
              </div>
              <button
                type="button"
                id="test-phone-buzz-btn"
                onClick={() => {
                  if (navigator.vibrate) {
                    navigator.vibrate([100, 50, 100]);
                    if (onAddLog) {
                      onAddLog({
                        title: 'Diagnostic Test',
                        text: 'Triggered pocket vibration buzzer pattern [100ms, 50ms, 100ms] natively.',
                        type: 'info',
                      });
                    }
                  } else {
                    if (onAddLog) {
                      onAddLog({
                        title: 'Diagnostic Fail',
                        text: 'Vibration API is not supported on this browser/platform.',
                        type: 'warning',
                      });
                    }
                  }
                }}
                className="px-2 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded font-mono font-bold uppercase text-[9px] transition shrink-0"
              >
                TEST PHONE BUZZ
              </button>
            </div>

            <div className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-slate-900 text-[10px]">
              <span className="text-slate-300 font-sans">Acoustic Mic Saturation / Scrambling</span>
              <div className="flex items-center gap-1.5 font-mono">
                <span className="text-emerald-400">●</span>
                <span className="text-slate-300">NATIVELY SUPPORTED (via AudioContext)</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-slate-900 text-[10px]">
              <div className="space-y-0.5">
                <span className="text-slate-300 block font-sans">WebBluetooth API (Device Interfacing)</span>
                <span className="text-[9px] text-slate-500 block font-sans">Requires Chrome, Edge, or Opera</span>
              </div>
              <span
                className={`font-mono px-1.5 py-0.5 rounded text-[8px] font-bold ${
                  'bluetooth' in navigator ? 'bg-emerald-500/10 text-emerald-400' : 'bg-yellow-500/10 text-yellow-500'
                }`}
              >
                {'bluetooth' in navigator ? 'AVAILABLE' : 'RESTRICTED / EMULATED'}
              </span>
            </div>

            <div className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-slate-900 text-[10px]">
              <div className="space-y-0.5">
                <span className="text-slate-300 block font-sans">Physical Optical/IR Lasers</span>
                <span className="text-[9px] text-slate-500 block font-sans">Requires BlurBubble Companion Badge</span>
              </div>
              <span className="bg-blue-500/10 border border-blue-500/20 text-blue-400 font-mono px-1.5 py-0.5 rounded text-[8px] font-bold">
                COMPANION GEAR ONLY
              </span>
            </div>
          </div>
        </div>

        <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-900 pb-2">
            <h4 className="text-xs font-bold text-slate-300 font-mono tracking-wider uppercase flex items-center gap-1.5">
              <Gamepad2 className="w-4 h-4 text-emerald-400" />
              Intrusion Simulation Feed
            </h4>
            <span className="text-[9px] bg-red-500/10 border border-red-500/20 text-red-400 px-1.5 py-0.5 rounded font-mono font-bold animate-pulse">
              LIVE ATTACK
            </span>
          </div>

          <div className="relative aspect-video bg-slate-950 border border-slate-900 rounded-lg overflow-hidden flex flex-col justify-between p-3">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#020617_1px,transparent_1px),linear-gradient(to_bottom,#020617_1px,transparent_1px)] bg-[size:16px_16px] opacity-20 pointer-events-none" />

            <div className="relative z-10 flex items-center justify-between text-[9px] font-mono text-slate-500">
              <span>RECON_CAM_ID: SW-770</span>
              <span>RES: 1080P // fps: 30</span>
            </div>

            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-40 h-40">
                <div
                  className={`absolute inset-0 border rounded-[50%_40%] transition-all duration-300 ${
                    state.adversarialPoisoning
                      ? 'border-red-500/10 bg-red-500/5 animate-pulse'
                      : state.thermalPulseEnabled
                        ? 'border-yellow-500/20 bg-yellow-500/5 animate-ping'
                        : 'border-emerald-500/40 bg-emerald-500/5'
                  }`}
                />

                <div className="absolute inset-x-0 top-1/3 flex justify-around px-8">
                  <div
                    className={`w-3.5 h-2 rounded-full border border-emerald-500/60 relative ${
                      state.retroScramblerEnabled ? 'bg-white shadow-[0_0_15px_#fff]' : ''
                    }`}
                  />
                  <div
                    className={`w-3.5 h-2 rounded-full border border-emerald-500/60 relative ${
                      state.retroScramblerEnabled ? 'bg-white shadow-[0_0_15px_#fff]' : ''
                    }`}
                  />
                </div>

                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 w-1 h-6 border-l border-emerald-500/60" />

                <div
                  className={`absolute bottom-1/4 left-1/2 -translate-x-1/2 w-10 h-3 rounded-[50%] border-b transition-all ${
                    state.antiLipReadingEnabled ? 'border-red-400 border-t scale-y-125 animate-bounce' : 'border-emerald-500/60'
                  }`}
                />

                {state.thermalPulseEnabled && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle,rgba(234,179,8,0.15)_0%,transparent_70%)] animate-pulse" />
                )}

                {state.retroScramblerEnabled && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full bg-white opacity-90 animate-ping" />
                    <div className="absolute w-20 h-20 rounded-full bg-emerald-400 opacity-60 animate-pulse" />
                  </div>
                )}

                {state.lidarMeshFloodEnabled && (
                  <div className="absolute inset-0 grid grid-cols-4 gap-2 opacity-30">
                    {Array.from({ length: 16 }).map((_, i) => (
                      <div key={i} className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" style={{ animationDelay: `${i * 100}ms` }} />
                    ))}
                  </div>
                )}

                {state.adversarialPoisoning && (
                  <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center opacity-90 border border-red-500/40 rounded-xl">
                    <span className="text-[10px] font-mono font-bold text-red-500 animate-pulse">CATASTROPHIC MATRIX POISONING</span>
                    <span className="text-[8px] font-mono text-slate-500">FACIAL IDENTIFIER CORRUPTED</span>
                  </div>
                )}
              </div>
            </div>

            <div className="relative z-10 flex flex-col gap-1 text-[9px] font-mono">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">TRACKING TARGET STATUS</span>
                <span
                  className={`font-bold uppercase ${
                    state.adversarialPoisoning
                      ? 'text-red-500'
                      : state.thermalPulseEnabled || state.retroScramblerEnabled || state.antiLipReadingEnabled || state.lidarMeshFloodEnabled
                        ? 'text-yellow-400 animate-pulse'
                        : 'text-emerald-400'
                  }`}
                >
                  {state.adversarialPoisoning
                    ? 'LOST_TARGET'
                    : state.thermalPulseEnabled || state.retroScramblerEnabled || state.antiLipReadingEnabled || state.lidarMeshFloodEnabled
                      ? 'DEFLECTING / COMPROMISED'
                      : 'LOCKED_ON // NORMAL'}
                </span>
              </div>

              <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    state.adversarialPoisoning
                      ? 'bg-red-500 w-[5%]'
                      : state.retroScramblerEnabled
                        ? 'bg-yellow-400 w-1/4'
                        : state.thermalPulseEnabled || state.antiLipReadingEnabled || state.lidarMeshFloodEnabled
                          ? 'bg-yellow-400 w-[45%]'
                          : 'bg-emerald-500 w-full'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </motion.div>
  );
};

export default BeaconExperimentalTab;
