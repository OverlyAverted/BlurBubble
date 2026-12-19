import { EyeOff, FlaskConical, Sliders, Zap } from 'lucide-react';
import React from 'react';
import { DetectionLog, CitizenState } from '../../types';

interface BeaconSignalOpticalSectionProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  onOpenExperimentalLab: () => void;
}

export const BeaconSignalOpticalSection: React.FC<BeaconSignalOpticalSectionProps> = ({
  state,
  onChange,
  onAddLog,
  onOpenExperimentalLab,
}) => {
  return (
    <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-sans">
            <EyeOff className="w-4 h-4 text-emerald-400" />
            Optical &amp; Laser Countermeasures (IR / LiDAR)
          </h3>
          <p className="text-[11px] text-slate-400 font-sans">
            Simulation models for near-infrared masking, lip-reading defense, and LiDAR point-cloud scattering.
          </p>
        </div>
        <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 px-2.5 py-0.5 rounded-full font-mono uppercase font-semibold">
          Optical Profile
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          className={`p-4 rounded-xl border transition-all ${
            state.irDisruptionEnabled ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200' : 'bg-slate-950/20 border-slate-850/80 text-slate-400'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
                940nm Infrared (IR) Pulse Jammer
              </span>
              <span className="text-[10px] text-slate-400 block leading-relaxed">
                Models near-infrared optical noise for compatible wearable IR emitter hardware.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onChange({ ...state, irDisruptionEnabled: !state.irDisruptionEnabled })}
              className={`px-3 py-1 rounded text-[10px] font-bold font-mono uppercase border transition shrink-0 ${
                state.irDisruptionEnabled
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              }`}
            >
              {state.irDisruptionEnabled ? 'ACTIVE' : 'MUTED'}
            </button>
          </div>
        </div>

        <div
          className={`p-4 rounded-xl border transition-all ${
            state.lidarInterferenceEnabled ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200' : 'bg-slate-950/20 border-slate-850/80 text-slate-400'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                LiDAR Time-of-Flight Scrambler
              </span>
              <span className="text-[10px] text-slate-400 block leading-relaxed">
                Models 3D depth scattering patterns for speculative optical hardware.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onChange({ ...state, lidarInterferenceEnabled: !state.lidarInterferenceEnabled })}
              className={`px-3 py-1 rounded text-[10px] font-bold font-mono uppercase border transition shrink-0 ${
                state.lidarInterferenceEnabled
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              }`}
            >
              {state.lidarInterferenceEnabled ? 'ACTIVE' : 'MUTED'}
            </button>
          </div>
        </div>

        <div
          id="experimental-lab-link"
          onClick={onOpenExperimentalLab}
          className="p-4 rounded-xl border bg-slate-950/40 border-slate-900 hover:border-emerald-500/40 cursor-pointer transition flex flex-col justify-between group gap-3 col-span-1 md:col-span-2"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="text-xs font-bold block text-white flex items-center gap-1.5 group-hover:text-emerald-400 transition-colors">
                <FlaskConical className="w-4 h-4 text-emerald-400 animate-pulse" />
                🧪 Speculative &amp; Experimental Shielding Lab
              </span>
              <span className="text-[10px] text-slate-400 block leading-relaxed">
                Explore FLIR thermal masking, retroreflective lens scramblers, 3D mesh projections, and anti-lip-reading concepts.
              </span>
            </div>
            <span className="text-[10px] text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded font-mono font-bold uppercase transition group-hover:bg-emerald-500 group-hover:text-slate-950 shrink-0">
              OPEN LAB →
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
        <div className="bg-slate-950 border border-slate-900 p-3 rounded-lg md:col-span-2 space-y-2">
          <div className="flex items-center justify-between text-[9px] font-bold font-mono text-slate-500 uppercase">
            <span>Optical Shield Telemetry</span>
            <span className="text-emerald-400">Simulated Matrix</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-mono">
            <div className="bg-slate-900/30 p-2 rounded border border-slate-900/40 space-y-0.5">
              <span className="text-[9px] text-slate-500 block">IR PULSE SPEED</span>
              <span className="font-bold text-slate-200">{state.irDisruptionEnabled ? '142 Hz' : 'OFF'}</span>
            </div>
            <div className="bg-slate-900/30 p-2 rounded border border-slate-900/40 space-y-0.5">
              <span className="text-[9px] text-slate-500 block">LIDAR SCRAMBLE</span>
              <span className="font-bold text-emerald-400">{state.lidarInterferenceEnabled ? '98.7%' : '0.0%'}</span>
            </div>
            <div className="bg-slate-900/30 p-2 rounded border border-slate-900/40 space-y-0.5">
              <span className="text-[9px] text-slate-500 block">THERMAL BIOMASK</span>
              <span className="font-bold text-emerald-400">{state.thermalPulseEnabled ? '41.2°C' : 'OFF'}</span>
            </div>
            <div className="bg-slate-900/30 p-2 rounded border border-slate-900/40 space-y-0.5">
              <span className="text-[9px] text-slate-500 block">RETRO LENS</span>
              <span className="font-bold text-slate-200">{state.retroScramblerEnabled ? 'ACTIVE' : 'OFF'}</span>
            </div>
            <div className="bg-slate-900/30 p-2 rounded border border-slate-900/40 space-y-0.5">
              <span className="text-[9px] text-slate-500 block">LIP DEFLECTOR</span>
              <span className="font-bold text-emerald-400">{state.antiLipReadingEnabled ? 'ACTIVE' : 'OFF'}</span>
            </div>
            <div className="bg-slate-900/30 p-2 rounded border border-slate-900/40 space-y-0.5">
              <span className="text-[9px] text-slate-500 block">3D MESH FLOOD</span>
              <span className="font-bold text-slate-200">{state.lidarMeshFloodEnabled ? '1024 pts/m²' : 'OFF'}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!state.isBroadcasting) {
              window.dispatchEvent(
                new CustomEvent('trigger-test-alert', {
                  detail: {
                    title: 'Signal Offline',
                    body: 'Activate your Signal Beacon before simulating an IR/LiDAR sensor probe.',
                    type: 'restricted',
                  },
                })
              );
              return;
            }
            window.dispatchEvent(
              new CustomEvent('trigger-test-alert', {
                detail: {
                  title: 'Active LiDAR & IR Sweep Repelled',
                  body: 'Simulated IR & LiDAR depth probe repelled by optical countermeasure profile.',
                  type: 'success',
                },
              })
            );
            onAddLog?.({
              deviceModel: 'IR_LIDAR_PROBE (Lip-Reading Target)',
              action: 'censored',
              shieldApplied: '940nm_IR_LED_PULSE_&_PHASE_DISTORTION_JAM',
              distance: 1.2,
              rotatedId: 'REPELLED_LIDAR_POINT_CLOUD_SCAN',
            });
          }}
          className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 hover:from-emerald-500/20 hover:to-teal-500/20 border border-emerald-500/20 hover:border-emerald-500/50 p-3 rounded-lg flex flex-col items-center justify-center text-center gap-1 transition cursor-pointer group"
        >
          <span className="text-xs font-bold text-white group-hover:text-emerald-400 transition">⚡ Simulate IR/LiDAR Probe</span>
          <span className="text-[9px] text-slate-400">Test anti-lip-reading &amp; optical shield response.</span>
        </button>
      </div>
    </div>
  );
};
