import React from 'react';
import { motion } from 'motion/react';
import { Shield, X, Radio, Grid3X3, VolumeX, Volume2, Zap } from 'lucide-react';
import { CitizenState, DetectionLog } from '../../types';
import { playAlertSound } from '../../lib/audioAlerts';

interface ShieldContextMenuPopoverProps {
  citizenState: CitizenState;
  setCitizenState: React.Dispatch<React.SetStateAction<CitizenState>>;
  alertsMuted: boolean;
  setAlertsMuted: React.Dispatch<React.SetStateAction<boolean>>;
  addLog: (newLog: Omit<DetectionLog, 'id'> | Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  triggerAlert: (
    title: string,
    body: string,
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning'
  ) => void;
  onClose: () => void;
  onOpenSettings: () => void;
}

export default function ShieldContextMenuPopover({
  citizenState,
  setCitizenState,
  alertsMuted,
  setAlertsMuted,
  addLog,
  triggerAlert,
  onClose,
  onOpenSettings,
}: ShieldContextMenuPopoverProps) {
  return (
    <motion.div
      id="shield-quick-settings-context-menu"
      initial={{ opacity: 0, y: -10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 350, damping: 25 }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      className="absolute right-0 top-full mt-2 w-[min(20rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-4.5rem)] overflow-y-auto bg-slate-950 border border-emerald-500/40 rounded-2xl shadow-[0_16px_45px_rgba(0,0,0,0.85),0_0_30px_rgba(16,185,129,0.25)] p-4 text-slate-200 z-[100] flex flex-col font-sans select-none"
    >
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider font-mono text-emerald-400 block">
              Shield Quick Settings
            </span>
            <span className="text-[8px] font-mono text-slate-400">
              Right-Click Context Control Panel
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 mb-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`p-2 rounded-lg border ${
              citizenState.isBroadcasting
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                : 'bg-rose-500/20 border-rose-500/40 text-rose-400'
            }`}
          >
            <Radio className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold font-mono text-white block">
              {citizenState.isBroadcasting ? 'Broadcasting Shield ACTIVE' : 'Broadcasting SILENT'}
            </span>
            <span className="text-[9px] font-mono text-slate-400">
              {citizenState.isBroadcasting ? 'RF signal pulse masking active' : 'Signal muted, device unmasked'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            const updated = !citizenState.isBroadcasting;
            setCitizenState((prev) => ({ ...prev, isBroadcasting: updated }));
            addLog({
              deviceModel: 'WEARABLE_SHIELD',
              action: updated ? 'censored' : 'ignored',
              shieldApplied: updated ? 'QUICK_SETTINGS_ACTIVE' : 'QUICK_SETTINGS_MUTED',
              distance: 0,
              rotatedId: 'QUICK_SETTINGS_TOGGLE',
            });
            playAlertSound('tactical_click', 60);
          }}
          className={`px-2.5 py-1.5 rounded-lg border text-[9px] font-mono font-bold uppercase tracking-wider transition cursor-pointer whitespace-nowrap ${
            citizenState.isBroadcasting
              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 hover:bg-emerald-500/30'
              : 'bg-rose-500/20 border-rose-400 text-rose-300 hover:bg-rose-500/30'
          }`}
        >
          {citizenState.isBroadcasting ? 'MUTE' : 'ENABLE'}
        </button>
      </div>

      <div className="mb-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[9px] font-bold font-mono uppercase text-slate-400 tracking-wider">
            Privacy Filter Mode
          </span>
          <span className="text-[8px] font-mono text-emerald-400 uppercase font-bold">
            {citizenState.privacyLevel.replace('_', ' ')}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {([
            { id: 'strict_blur', label: 'Frosted Blur', icon: '🛡️' },
            { id: 'pixelate', label: 'Pixelate', icon: '🟧' },
            { id: 'emoji', label: 'Emoji Mask', icon: '😀' },
            { id: 'magic_removal', label: 'Magic Eraser', icon: '✨' },
            { id: 'black_bar', label: 'Black Bar', icon: '⬛' },
            { id: 'none', label: 'Unmasked', icon: '🔓' },
          ] as const).map((mode) => {
            const isActive = citizenState.privacyLevel === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setCitizenState((prev) => ({ ...prev, privacyLevel: mode.id }));
                  playAlertSound('tactical_click', 50);
                }}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[9px] font-mono transition cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-bold shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                    : 'bg-slate-900/60 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                <span className="text-xs">{mode.icon}</span>
                <span className="truncate">{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-3 bg-slate-900/60 border border-slate-800 rounded-xl p-2.5">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[9px] font-bold font-mono uppercase text-slate-400 tracking-wider">
            Protection Radius
          </span>
          <span className="text-[10px] font-bold font-mono text-cyan-400 tabular-nums">
            {citizenState.rangeMeters} Meters
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {[5, 15, 30, 50].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setCitizenState((prev) => ({ ...prev, rangeMeters: m }));
                playAlertSound('tactical_click', 40);
              }}
              className={`py-1 rounded text-[9px] font-mono font-bold transition cursor-pointer ${
                citizenState.rangeMeters === m
                  ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-300'
                  : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {m}m
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5 mb-3">
        <button
          type="button"
          onClick={() => {
            setCitizenState((prev) => ({ ...prev, showWarpGrid: !prev.showWarpGrid }));
            playAlertSound('tactical_click', 40);
          }}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-[9px] font-mono transition cursor-pointer ${
            citizenState.showWarpGrid
              ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 font-bold'
              : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <Grid3X3 className="w-3 h-3 text-cyan-400" />
            3D Perspective Warp Grid
          </span>
          <span>{citizenState.showWarpGrid ? '[ON]' : '[OFF]'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAlertsMuted((prev) => !prev);
            playAlertSound('tactical_click', 40);
          }}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-[9px] font-mono transition cursor-pointer ${
            alertsMuted
              ? 'bg-rose-500/15 border-rose-500/40 text-rose-300 font-bold'
              : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
          }`}
        >
          <span className="flex items-center gap-1.5">
            {alertsMuted ? (
              <VolumeX className="w-3 h-3 text-rose-400" />
            ) : (
              <Volume2 className="w-3 h-3 text-emerald-400" />
            )}
            Notification Audio Alerts
          </span>
          <span>{alertsMuted ? '[MUTED]' : '[ACTIVE]'}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          setCitizenState((prev) => ({
            ...prev,
            emergencyPrivacyActive: true,
            isBroadcasting: true,
            privacyLevel: 'strict_blur' as const,
            irDisruptionEnabled: true,
            rangeMeters: 50,
          }));
          triggerAlert(
            '🚨 Emergency Privacy Activated!',
            'Maximum lockdown enabled: Strict Blur, IR Disruption & 50m max shield range.',
            'blocking'
          );
          playAlertSound('emergency_alarm', 90);
          onClose();
        }}
        className="w-full py-2 px-3 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 border border-red-400/50 rounded-xl text-white font-extrabold font-mono text-[10px] uppercase tracking-wider flex items-center justify-center gap-2 transition shadow-[0_0_15px_rgba(239,68,68,0.3)] cursor-pointer whitespace-nowrap"
      >
        <Zap className="w-3.5 h-3.5 fill-current" />
        Emergency Shield Lockdown
      </button>

      <button
        type="button"
        onClick={() => {
          onOpenSettings();
          onClose();
        }}
        className="w-full mt-2 text-center text-[8px] font-mono text-slate-400 hover:text-emerald-400 transition cursor-pointer underline"
      >
        Open Advanced Beacon Configuration ➔
      </button>
    </motion.div>
  );
}
