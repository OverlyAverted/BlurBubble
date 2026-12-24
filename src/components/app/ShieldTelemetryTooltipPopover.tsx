import React from 'react';
import { motion } from 'motion/react';
import {
  Shield,
  Clock,
  Radio,
  Grid3X3,
  VolumeX,
  Volume2,
  Antenna,
  Activity,
  Layers,
  Sliders,
  RotateCcw,
  Fingerprint,
  EyeOff,
  Eye,
  Cpu,
  Target,
} from 'lucide-react';
import { CitizenState, DetectionLog } from '../../types';
import { ShieldUptimeTimer } from '../ShieldUptimeTimer';
import { RfLinkBudgetResult, ObstructionPreset } from '../../lib/rfLinkBudget';
import { playAlertSound } from '../../lib/audioAlerts';

interface ShieldTelemetryTooltipPopoverProps {
  citizenState: CitizenState;
  setCitizenState: React.Dispatch<React.SetStateAction<CitizenState>>;
  shieldIntegrity: number;
  broadcastStartedAt: number;
  setBroadcastStartedAt: React.Dispatch<React.SetStateAction<number>>;
  alertsMuted: boolean;
  setAlertsMuted: React.Dispatch<React.SetStateAction<boolean>>;
  autoHideInactive: boolean;
  setAutoHideInactive: React.Dispatch<React.SetStateAction<boolean>>;
  customObstructionDb: number;
  linkBudget: RfLinkBudgetResult;
  onSelectObstructionPreset: (preset: ObstructionPreset) => void;
  onCustomObstructionChange: (val: number) => void;
  addLog: (newLog: Omit<DetectionLog, 'id'> | Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  triggerAlert: (
    title: string,
    body: string,
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning'
  ) => void;
}

export default function ShieldTelemetryTooltipPopover({
  citizenState,
  setCitizenState,
  shieldIntegrity,
  broadcastStartedAt,
  setBroadcastStartedAt,
  alertsMuted,
  setAlertsMuted,
  autoHideInactive,
  setAutoHideInactive,
  customObstructionDb,
  linkBudget,
  onSelectObstructionPreset,
  onCustomObstructionChange,
  addLog,
  triggerAlert,
}: ShieldTelemetryTooltipPopoverProps) {
  const {
    txPowerDbm,
    rxSensitivityDbm,
    distanceMeters: currentDistanceMeters,
    pathLossDb: calculatedPathLossDb,
    obstructionLossDb: calculatedObsLossDb,
    rslDbm: calculatedRslDbm,
    linkMarginDb: calculatedLinkMarginDb,
    gaugePercent,
    quality: linkQuality,
  } = linkBudget;

  return (
    <motion.div
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -15, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 280, damping: 22, mass: 0.8 }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      style={{
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
        userSelect: 'none',
        touchAction: 'manipulation',
      }}
      id="statusbar-bubble-indicator-tooltip"
      className="absolute right-0 top-full mt-2 w-[min(22rem,calc(100vw-1.5rem))] sm:w-96 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-4.5rem)] overflow-y-auto bg-slate-950 border border-slate-700/90 rounded-2xl shadow-[0_16px_45px_rgba(0,0,0,0.85),0_0_24px_rgba(16,185,129,0.15)] p-4 text-slate-200 z-[60] flex flex-col font-sans select-none scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-slate-950/60"
    >
      <div className="flex items-center justify-between border-b border-slate-900 pb-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] font-bold uppercase tracking-wider font-mono text-slate-400">
            Shield Telemetry (Sim)
          </span>
          <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-emerald-950/70 text-emerald-400 border border-emerald-800/40 tabular-nums">
            {calculatedRslDbm > -100 ? `${calculatedRslDbm.toFixed(1)} dBm` : 'MUTED'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            id="rapid-audio-shield-mute-btn"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setAlertsMuted((prev) => !prev);
              playAlertSound('tactical_click');
            }}
            className={`p-1 rounded-lg border transition-all duration-200 flex items-center justify-center cursor-pointer ${
              alertsMuted
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20 hover:border-rose-500/50 hover:shadow-[0_0_8px_rgba(244,63,94,0.3)]'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 hover:border-emerald-500/50 hover:shadow-[0_0_8px_rgba(16,185,129,0.3)]'
            }`}
            title={alertsMuted ? 'Rapid Unmute Notification Alerts' : 'Rapid Mute Notification Alerts'}
          >
            {alertsMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <span
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase ${
              citizenState.isBroadcasting
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-red-500/10 text-red-400 border border-red-500/20'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.isBroadcasting ? 'bg-emerald-400' : 'bg-red-400'}`} />
            {citizenState.isBroadcasting ? 'ACTIVE' : 'MUTED'}
          </span>
        </div>
      </div>

      <div
        id="statusbar-link-budget-telemetry"
        className="mb-3 p-3 rounded-xl bg-slate-900/90 border border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.08)] flex flex-col gap-2.5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Antenna className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black uppercase font-mono tracking-wider text-emerald-400">
                  RF LINK BUDGET
                </span>
                <span className="text-[7.5px] font-mono px-1 py-0.2 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800/50">
                  2.4 GHz BLE
                </span>
              </div>
              <span className="text-[8px] font-mono text-slate-400 block">
                BB-BLE-v1 Signal Propagation Model
              </span>
            </div>
          </div>

          <div className={`px-2 py-0.5 rounded-md border text-[8px] font-mono font-bold tracking-wider ${linkQuality.colorClass}`}>
            {linkQuality.label}
          </div>
        </div>

        <div className="flex items-baseline justify-between bg-slate-950/85 p-2.5 rounded-lg border border-slate-800/80">
          <div className="flex flex-col">
            <span className="text-[8px] uppercase tracking-wider font-mono text-slate-400">
              Received Power @ Perimeter (RSL)
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span
                className={`text-2xl font-black font-mono tracking-tight tabular-nums ${
                  !citizenState.isBroadcasting
                    ? 'text-slate-500'
                    : calculatedRslDbm >= -70
                      ? 'text-emerald-400'
                      : calculatedRslDbm >= -82
                        ? 'text-cyan-400'
                        : calculatedRslDbm >= -90
                          ? 'text-amber-400'
                          : 'text-rose-400'
                }`}
              >
                {citizenState.isBroadcasting ? calculatedRslDbm.toFixed(1) : 'OFFLINE'}
              </span>
              {citizenState.isBroadcasting && (
                <span className="text-xs font-mono font-bold text-slate-400">dBm</span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end">
            <span className="text-[8px] uppercase tracking-wider font-mono text-slate-400">
              Fade Margin (vs -95 dBm)
            </span>
            <div className="flex items-center gap-1 mt-0.5">
              <span
                className={`text-sm font-mono font-extrabold tabular-nums ${
                  !citizenState.isBroadcasting
                    ? 'text-slate-500'
                    : calculatedLinkMarginDb >= 20
                      ? 'text-emerald-400'
                      : calculatedLinkMarginDb >= 8
                        ? 'text-cyan-400'
                        : 'text-amber-400'
                }`}
              >
                {citizenState.isBroadcasting
                  ? `${calculatedLinkMarginDb > 0 ? '+' : ''}${calculatedLinkMarginDb.toFixed(1)} dB`
                  : '0.0 dB'}
              </span>
              <Activity className={`w-3 h-3 ${citizenState.isBroadcasting ? 'text-emerald-400' : 'text-slate-600'}`} />
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[7px] font-mono text-slate-500 px-0.5">
            <span>-95 dBm (Sensitivity Floor)</span>
            <span>-75 dBm</span>
            <span>-55 dBm</span>
            <span>-30 dBm (Max)</span>
          </div>
          <div className="relative w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800 p-[1px]">
            <div className="absolute inset-0 bg-gradient-to-r from-rose-500/20 via-amber-500/20 via-cyan-500/20 to-emerald-500/30 pointer-events-none" />
            <motion.div
              className={`h-full rounded-full ${linkQuality.barColor}`}
              initial={{ width: 0 }}
              animate={{ width: `${gaugePercent}%` }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            />
          </div>
        </div>

        <div className="space-y-1.5 pt-1 border-t border-slate-800/60">
          <div className="flex items-center justify-between">
            <span className="text-[8px] uppercase tracking-wider font-mono font-bold text-slate-300 flex items-center gap-1.5">
              <Layers className="w-3 h-3 text-cyan-400" />
              Obstruction Level:
            </span>
            <span className="text-[8.5px] font-mono font-bold text-cyan-300 tabular-nums">
              -{customObstructionDb.toFixed(1)} dB Attenuation
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {[
              { id: 'los' as const, label: 'Line of Sight', short: 'LOS', loss: 0.0, icon: '🟢' },
              { id: 'pocket' as const, label: 'Pocket / Body', short: 'Pocket', loss: 4.5, icon: '🟡' },
              { id: 'drywall' as const, label: 'Interior Wall', short: 'Drywall', loss: 10.5, icon: '🟠' },
              { id: 'concrete' as const, label: 'Concrete / Glass', short: 'Concrete', loss: 22.0, icon: '🔴' },
            ].map((preset) => {
              const isSelected = Math.abs(customObstructionDb - preset.loss) < 0.2;
              return (
                <button
                  key={preset.id}
                  id={`link-budget-obs-${preset.id}`}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectObstructionPreset(preset.id);
                  }}
                  className={`py-1.5 px-1 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                    isSelected
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                  title={`${preset.label} (-${preset.loss} dB attenuation)`}
                >
                  <span className="text-[9px]">{preset.icon}</span>
                  <span className="text-[8px] font-mono font-bold">{preset.short}</span>
                  <span className="text-[7px] font-mono text-slate-500">
                    {preset.loss === 0 ? '0 dB' : `-${preset.loss}dB`}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            <Sliders className="w-3 h-3 text-slate-400 shrink-0" />
            <input
              id="link-budget-obstruction-slider"
              type="range"
              min="0"
              max="30"
              step="0.5"
              value={customObstructionDb}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                e.stopPropagation();
                onCustomObstructionChange(parseFloat(e.target.value));
              }}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
              title="Fine-tune RF Obstruction Attenuation in dB"
            />
            <span className="text-[8px] font-mono text-slate-400 w-10 text-right shrink-0 tabular-nums">
              {customObstructionDb.toFixed(1)}dB
            </span>
          </div>
        </div>

        <div className="space-y-1.5 pt-1 border-t border-slate-800/60">
          <div className="flex items-center justify-between">
            <span className="text-[8px] uppercase tracking-wider font-mono font-bold text-slate-300 flex items-center gap-1.5">
              <Radio className="w-3 h-3 text-emerald-400" />
              Shield Distance (Radius):
            </span>
            <div className="flex items-baseline gap-1 text-[9px] font-mono tabular-nums">
              <span className="font-extrabold text-emerald-400">{currentDistanceMeters} m</span>
              <span className="text-slate-500">({Math.round(currentDistanceMeters * 3.28084)} ft)</span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {[5, 10, 12, 25, 50].map((meters) => {
              const isSelected = citizenState.rangeMeters === meters;
              return (
                <button
                  key={meters}
                  id={`link-budget-dist-${meters}m`}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setCitizenState((prev) => ({ ...prev, rangeMeters: meters }));
                    if (typeof navigator !== 'undefined' && navigator.vibrate) {
                      navigator.vibrate(10);
                    }
                    playAlertSound('tactical_click', 40);
                  }}
                  className={`flex-1 py-1 text-[7.5px] font-mono font-bold rounded border transition cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/25 border-emerald-400/80 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-300'
                  }`}
                >
                  {meters}m
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800/80 space-y-0.5 font-mono text-[7.5px] tabular-nums">
          <div className="flex justify-between text-slate-400 font-bold border-b border-slate-900 pb-0.5 mb-0.5">
            <span>Link Parameter</span>
            <span>Calculated Value</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-400">P_tx (Beacon EIRP)</span>
            <span className="text-emerald-400">+{txPowerDbm.toFixed(1)} dBm</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-400">Path Loss (FSPL @ {currentDistanceMeters}m)</span>
            <span className="text-rose-400">-{calculatedPathLossDb.toFixed(1)} dB</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-400">Obstruction Loss (L_obs)</span>
            <span className="text-amber-400">-{calculatedObsLossDb.toFixed(1)} dB</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-400">Receiver Sensitivity (S_rx)</span>
            <span className="text-slate-400">{rxSensitivityDbm.toFixed(1)} dBm</span>
          </div>
          <div className="flex justify-between text-white font-extrabold border-t border-slate-900 pt-0.5 mt-0.5">
            <span className="text-emerald-300">Effective Link Budget (RSL)</span>
            <span className={calculatedRslDbm >= -85 ? 'text-emerald-400' : 'text-amber-400'}>
              {citizenState.isBroadcasting ? `${calculatedRslDbm.toFixed(1)} dBm` : 'OFFLINE'}
            </span>
          </div>
        </div>

        <p className="text-[7.5px] font-mono leading-relaxed text-slate-400 bg-emerald-950/20 border border-emerald-500/20 rounded-md p-1.5">
          {linkQuality.desc}
        </p>
      </div>

      <div className="flex items-center justify-between bg-slate-900/60 border border-slate-900 rounded-xl px-3 py-2 mb-2.5">
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-[9px] font-bold font-mono text-slate-300">Threat Detection Frequency</span>
        </div>
        <span className="text-[10px] font-bold font-mono text-cyan-400 tabular-nums">
          {citizenState.isBroadcasting ? `${(2.4 + (100 - shieldIntegrity) * 0.15).toFixed(2)} GHz` : '0.00 GHz'}
        </span>
      </div>

      {citizenState.isBroadcasting && (
        <div className="flex items-center justify-between bg-emerald-950/20 border border-emerald-900/30 rounded-xl px-3 py-2 mb-2.5">
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <div className="flex flex-col">
              <span className="text-[8px] uppercase tracking-wider font-mono text-slate-400">Time Active</span>
              <span className="text-xs font-bold font-mono text-emerald-300 tabular-nums">
                <ShieldUptimeTimer isBroadcasting={citizenState.isBroadcasting} startedAt={broadcastStartedAt} />
              </span>
            </div>
          </div>
          <button
            type="button"
            id="reset-broadcast-timer-btn"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setBroadcastStartedAt(Date.now());
              addLog({
                deviceModel: 'WEARABLE_SHIELD',
                action: 'censored',
                shieldApplied: 'BROADCAST TIMER RESET',
                distance: 0,
                rotatedId: 'TIMER_RESET',
              });
            }}
            className="flex items-center gap-1 px-2 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-lg text-slate-300 hover:text-white font-mono text-[9px] uppercase font-bold transition duration-200 cursor-pointer"
            title="Reset Broadcasting Timer to 0:00"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            Reset
          </button>
        </div>
      )}

      <div className="flex items-center justify-between bg-slate-900/50 border border-slate-900 rounded-xl px-3 py-2 mb-2">
        <div className="flex items-center gap-2">
          {alertsMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
          <span className="text-[10px] font-bold font-mono text-slate-300">Mute Alerts</span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setAlertsMuted((prev) => !prev);
          }}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
            alertsMuted ? 'bg-rose-500/80' : 'bg-slate-800'
          }`}
          title={alertsMuted ? 'Unmute notification alerts' : 'Mute notification alerts'}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              alertsMuted ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
            }`}
          />
        </button>
      </div>

      <div className="flex flex-col gap-1.5 bg-slate-900/50 border border-slate-900 rounded-xl px-3 py-2 mb-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Fingerprint className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[10px] font-bold font-mono text-slate-300">Haptic Intensity</span>
          </div>
          <span className="text-[8px] font-bold font-mono uppercase text-emerald-400">
            {citizenState.hapticIntensity || 'medium'}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-900">
          {(['low', 'medium', 'high'] as const).map((level) => {
            const isActive = (citizenState.hapticIntensity || 'medium') === level;
            return (
              <button
                key={level}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCitizenState((prev) => ({ ...prev, hapticIntensity: level }));
                  if (typeof navigator !== 'undefined' && navigator.vibrate) {
                    if (level === 'low') navigator.vibrate(5);
                    else if (level === 'medium') navigator.vibrate(15);
                    else if (level === 'high') navigator.vibrate(30);
                  }
                  addLog({
                    deviceModel: 'WEARABLE_SHIELD',
                    action: 'censored',
                    shieldApplied: `HAPTIC INTENSITY: ${level.toUpperCase()}`,
                    distance: 0,
                    rotatedId: `HAPTIC_${level.toUpperCase()}`,
                  });
                }}
                className={`py-1 text-[8px] font-bold font-mono uppercase rounded transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 font-extrabold'
                    : 'text-slate-500 hover:text-slate-300 border border-transparent'
                }`}
              >
                {level}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between bg-slate-900/50 border border-slate-900 rounded-xl px-3 py-2 mb-2.5">
        <div className="flex items-center gap-2">
          {autoHideInactive ? <EyeOff className="w-3.5 h-3.5 text-emerald-400" /> : <Eye className="w-3.5 h-3.5 text-slate-400" />}
          <span className="text-[10px] font-bold font-mono text-slate-300">Focus Active Only</span>
        </div>
        <button
          type="button"
          id="toggle-autohide-inactive-btn"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setAutoHideInactive((prev) => !prev);
          }}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
            autoHideInactive ? 'bg-emerald-500/85' : 'bg-slate-800'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              autoHideInactive ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
            }`}
          />
        </button>
      </div>

      <div className="flex items-center justify-between bg-slate-900/50 border border-slate-900 rounded-xl px-3 py-2 mb-2.5">
        <div className="flex items-center gap-2">
          <Grid3X3 className={`w-3.5 h-3.5 ${citizenState.showWarpGrid ? 'text-cyan-400' : 'text-slate-400'}`} />
          <span className="text-[10px] font-bold font-mono text-slate-300">Warp Grid Overlay</span>
        </div>
        <button
          type="button"
          id="toggle-warp-grid-tooltip-btn"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const updatedWarp = !citizenState.showWarpGrid;
            setCitizenState((prev) => ({ ...prev, showWarpGrid: updatedWarp }));
            addLog({
              deviceModel: 'WEARABLE_SHIELD',
              action: updatedWarp ? 'censored' : 'ignored',
              shieldApplied: updatedWarp ? 'PERSPECTIVE GRID OVERLAY ON' : 'PERSPECTIVE GRID OVERLAY OFF',
              distance: 0,
              rotatedId: 'WARP_GRID_TOGGLE',
            });
          }}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
            citizenState.showWarpGrid ? 'bg-cyan-500/85' : 'bg-slate-800'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              citizenState.showWarpGrid ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
            }`}
          />
        </button>
      </div>

      <div className="flex items-center justify-between bg-slate-900/50 border border-slate-900 rounded-xl px-3 py-2 mb-2.5">
        <div className="flex items-center gap-2">
          <Cpu className={`w-3.5 h-3.5 ${citizenState.autoCalibrate ? 'text-cyan-400' : 'text-slate-400'}`} />
          <span className="text-[10px] font-bold font-mono text-slate-300">Auto-Calibrate Sensors</span>
        </div>
        <button
          type="button"
          id="toggle-auto-calibrate-btn"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const updatedCalib = !citizenState.autoCalibrate;
            setCitizenState((prev) => ({ ...prev, autoCalibrate: updatedCalib }));
            addLog({
              deviceModel: 'WEARABLE_SHIELD',
              action: updatedCalib ? 'censored' : 'ignored',
              shieldApplied: updatedCalib ? 'AUTO-CALIBRATION ON' : 'AUTO-CALIBRATION OFF',
              distance: 0,
              rotatedId: 'AUTO_CALIB_TOGGLE',
            });
          }}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
            citizenState.autoCalibrate ? 'bg-cyan-500/85' : 'bg-slate-800'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              citizenState.autoCalibrate ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
            }`}
          />
        </button>
      </div>

      <div className="flex items-center justify-between bg-slate-900/50 border border-slate-900 rounded-xl px-3 py-2 mb-2.5">
        <div className="flex items-center gap-2">
          <Layers className={`w-3.5 h-3.5 ${citizenState.showDepthHeatmap ? 'text-red-400' : 'text-slate-400'}`} />
          <span className="text-[10px] font-bold font-mono text-slate-300">Depth Heatmap Mode</span>
        </div>
        <button
          type="button"
          id="toggle-depth-heatmap-btn"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const updatedHeatmap = !citizenState.showDepthHeatmap;
            setCitizenState((prev) => ({ ...prev, showDepthHeatmap: updatedHeatmap }));
            addLog({
              deviceModel: 'WEARABLE_SHIELD',
              action: updatedHeatmap ? 'censored' : 'ignored',
              shieldApplied: updatedHeatmap ? 'DEPTH HEATMAP ON' : 'DEPTH HEATMAP OFF',
              distance: 0,
              rotatedId: 'DEPTH_HEATMAP_TOGGLE',
            });
          }}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
            citizenState.showDepthHeatmap ? 'bg-cyan-500/85' : 'bg-slate-800'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              citizenState.showDepthHeatmap ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
            }`}
          />
        </button>
      </div>

      <div className="flex flex-col gap-1 mb-3">
        <button
          type="button"
          id="calibrate-warp-btn"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            window.dispatchEvent(new CustomEvent('calibrate-warp'));
            setCitizenState((prev) => ({ ...prev, showWarpGrid: true }));
            addLog({
              deviceModel: 'WEARABLE_SHIELD',
              action: 'censored',
              shieldApplied: 'CALIBRATE WARPING GRID',
              distance: 0,
              rotatedId: 'CALIBRATE_WARP_SIG',
            });
          }}
          className="w-full flex items-center justify-center gap-2 py-1.5 px-3 bg-cyan-950/40 hover:bg-cyan-900/50 border border-cyan-500/30 hover:border-cyan-400/50 rounded-xl text-cyan-400 hover:text-cyan-300 font-mono text-[10px] uppercase font-bold tracking-tight transition duration-200 cursor-pointer whitespace-nowrap"
        >
          <Target className="w-3.5 h-3.5 text-cyan-400" />
          Calibrate 3D Warp Pose
        </button>
      </div>

      {!citizenState.isBroadcasting && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setCitizenState((prev) => ({ ...prev, isBroadcasting: true }));
            addLog({
              deviceModel: 'ALL_NEARBY_DEVICES',
              action: 'censored',
              shieldApplied: 'STRICT BLUR',
              distance: 0,
              rotatedId: 'RECONNECTED_SIG',
            });
            triggerAlert(
              '🛡️ Privacy Broadcast Active',
              'Your localized privacy shield signal has been restored and is active.',
              'blocking'
            );
          }}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 mb-3 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-400 font-extrabold font-mono text-[10px] uppercase tracking-wider transition cursor-pointer whitespace-nowrap"
        >
          <Shield className="w-3.5 h-3.5" />
          Reconnect Shield
        </button>
      )}

      <div className="space-y-1.5 mb-2.5">
        <div className="flex justify-between items-center text-[10px] font-mono">
          <span className="text-slate-400 flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            Shield Integrity
          </span>
          <span
            className={`font-bold tabular-nums ${
              shieldIntegrity >= 80 ? 'text-emerald-400' : shieldIntegrity > 0 ? 'text-amber-400' : 'text-red-400'
            }`}
          >
            {shieldIntegrity}%
          </span>
        </div>
        <div className="w-full bg-slate-900/60 border border-slate-800/40 rounded-full h-1.5 overflow-hidden">
          <motion.div
            className={`h-full rounded-full ${shieldIntegrity >= 80 ? 'bg-emerald-500' : shieldIntegrity > 0 ? 'bg-amber-500' : 'bg-red-500/30'}`}
            initial={{ width: 0 }}
            animate={{ width: `${shieldIntegrity}%` }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
        </div>
      </div>

      <div className="border-t border-b border-slate-900/60 py-2 mb-2.5 space-y-1 text-[9px] font-mono">
        {(!autoHideInactive || citizenState.isBroadcasting) && (
          <div className="flex items-center justify-between">
            <span className="text-slate-300">Active Signal Masking</span>
            <span className={`font-bold ${citizenState.isBroadcasting ? 'text-emerald-400' : 'text-slate-500'}`}>
              {citizenState.isBroadcasting ? '+60%' : 'Inactive'}
            </span>
          </div>
        )}
        {(!autoHideInactive || citizenState.facialRecognitionOptOut) && (
          <div className="flex items-center justify-between">
            <span className="text-slate-300">Biometric Opt-Out</span>
            <span className={`font-bold ${citizenState.facialRecognitionOptOut ? 'text-emerald-400' : 'text-slate-500'}`}>
              {citizenState.facialRecognitionOptOut ? '+15%' : 'Inactive'}
            </span>
          </div>
        )}
        {(!autoHideInactive || citizenState.dataRetentionPref === 'zero_retention') && (
          <div className="flex items-center justify-between">
            <span className="text-slate-300">Zero Data Retention</span>
            <span className={`font-bold ${citizenState.dataRetentionPref === 'zero_retention' ? 'text-emerald-400' : 'text-slate-500'}`}>
              {citizenState.dataRetentionPref === 'zero_retention' ? '+15%' : 'Inactive'}
            </span>
          </div>
        )}
        {(!autoHideInactive || citizenState.irDisruptionEnabled) && (
          <div className="flex items-center justify-between">
            <span className="text-slate-300">IR Disruption Shield</span>
            <span className={`font-bold ${citizenState.irDisruptionEnabled ? 'text-emerald-400' : 'text-slate-500'}`}>
              {citizenState.irDisruptionEnabled ? '+10%' : 'Inactive'}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-1.5 pt-2 border-t border-slate-900">
        <div className="flex justify-between items-center text-[10px] font-mono">
          <span className="text-slate-400">Simulated Nearby Beacons</span>
          <span className="text-slate-300 font-bold bg-slate-900 px-1.5 py-0.5 rounded text-[8px]">3 Scenarios</span>
        </div>
        <div className="bg-slate-900/20 rounded-lg p-2 border border-slate-900 space-y-1 font-mono text-[9px]">
          {[
            { icon: '📹', label: 'Traffic Cam Facial Scan', threshold: 7 },
            { icon: '🚁', label: 'Patrol Drone Stream', threshold: 14 },
            { icon: '📺', label: 'Smart TV Beacon (BLE)', threshold: 19 },
          ].map((item) => {
            const masked = citizenState.isBroadcasting && citizenState.rangeMeters >= item.threshold;
            return (
              <div key={item.label} className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1 truncate">
                  <span>{item.icon}</span> {item.label}
                </span>
                <span className={`font-bold px-1 py-0.5 rounded-[3px] text-[8px] ${masked ? 'text-emerald-400 bg-emerald-500/5' : 'text-red-400 bg-red-500/5'}`}>
                  {masked ? 'MASKED' : 'EXPOSED'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
