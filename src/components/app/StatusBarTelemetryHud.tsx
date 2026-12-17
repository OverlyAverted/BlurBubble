import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield,
  Clock,
  X,
  Radio,
  Grid3X3,
  VolumeX,
  Volume2,
  Zap,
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
  Wifi,
} from 'lucide-react';
import { CitizenState, DetectionLog } from '../../types';
import { LiveStatusClock } from '../LiveStatusClock';
import { ShieldUptimeTimer } from '../ShieldUptimeTimer';
const RadarSweepOverlay = React.lazy(() => import('../RadarSweepOverlay'));
import { RfLinkBudgetResult, ObstructionPreset } from '../../lib/rfLinkBudget';
import { playAlertSound } from '../../lib/audioAlerts';

export interface StatusBarTelemetryHudProps {
  citizenState: CitizenState;
  setCitizenState: React.Dispatch<React.SetStateAction<CitizenState>>;
  shieldIntegrity: number;
  integrityTrend: 'STABLE' | 'RISING' | 'DROPPING' | 'MUTED';
  broadcastStartedAt: number;
  setBroadcastStartedAt: React.Dispatch<React.SetStateAction<number>>;
  isIndicatorHovered: boolean;
  setIsIndicatorHovered: React.Dispatch<React.SetStateAction<boolean>>;
  showShieldContextMenu: boolean;
  setShowShieldContextMenu: React.Dispatch<React.SetStateAction<boolean>>;
  showRadarSweep: boolean;
  setShowRadarSweep: React.Dispatch<React.SetStateAction<boolean>>;
  statusbarRippleCount: number;
  setStatusbarRippleCount: React.Dispatch<React.SetStateAction<number>>;
  isDeflecting: boolean;
  alertsMuted: boolean;
  setAlertsMuted: React.Dispatch<React.SetStateAction<boolean>>;
  autoHideInactive: boolean;
  setAutoHideInactive: React.Dispatch<React.SetStateAction<boolean>>;
  rfObstructionType: ObstructionPreset;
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
  onOpenSettings: () => void;
}

export const StatusBarTelemetryHud: React.FC<StatusBarTelemetryHudProps> = ({
  citizenState,
  setCitizenState,
  shieldIntegrity,
  integrityTrend,
  broadcastStartedAt,
  setBroadcastStartedAt,
  isIndicatorHovered,
  setIsIndicatorHovered,
  showShieldContextMenu,
  setShowShieldContextMenu,
  showRadarSweep,
  setShowRadarSweep,
  statusbarRippleCount,
  setStatusbarRippleCount,
  isDeflecting,
  alertsMuted,
  setAlertsMuted,
  autoHideInactive,
  setAutoHideInactive,
  rfObstructionType,
  customObstructionDb,
  linkBudget,
  onSelectObstructionPreset,
  onCustomObstructionChange,
  addLog,
  triggerAlert,
  onOpenSettings,
}) => {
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
    <div className="relative z-[60] w-full max-w-full bg-slate-950/95 border-b border-slate-900/60 text-slate-400 text-xs pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 px-2.5 sm:px-4 font-mono select-none flex items-center justify-between gap-1.5 sm:gap-2 backdrop-blur-md">
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
        <LiveStatusClock />
        <span className="text-slate-700 select-none text-[9px] hidden sm:inline">•</span>
        <span className="hidden sm:inline text-[10px] font-bold text-slate-400 tracking-wider truncate">BlurBubble 5G</span>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
        <div
          className="relative select-none"
          onMouseEnter={() => {
            setIsIndicatorHovered(true);
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              const intensity = citizenState.hapticIntensity || 'medium';
              const duration = intensity === 'low' ? 5 : intensity === 'high' ? 30 : 15;
              navigator.vibrate(duration);
            }
          }}
          onMouseLeave={() => setIsIndicatorHovered(false)}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowShieldContextMenu(prev => !prev);
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate(25);
            }
            playAlertSound('tactical_click', 60);
          }}
          style={{
            WebkitTouchCallout: 'none',
            WebkitUserSelect: 'none',
            userSelect: 'none',
            touchAction: 'manipulation'
          }}
        >
          <button
            id="statusbar-bubble-indicator"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              const updated = !citizenState.isBroadcasting;
              setCitizenState(prev => ({ ...prev, isBroadcasting: updated }));
              addLog({
                deviceModel: 'WEARABLE_SHIELD',
                action: updated ? 'censored' : 'ignored',
                shieldApplied: updated ? 'SHIELD BROADCAST ACTIVE' : 'SHIELD BROADCAST SILENT',
                distance: 0,
                rotatedId: 'BROADCAST_SIG_MANUAL'
              });
              if (typeof navigator !== 'undefined' && navigator.vibrate) {
                const intensity = citizenState.hapticIntensity || 'medium';
                const duration = intensity === 'low' ? 15 : intensity === 'high' ? 60 : 30;
                navigator.vibrate(duration);
              }
              setShowRadarSweep(prev => !prev);
              setStatusbarRippleCount(prev => prev + 1);
              playAlertSound('tactical_click', 50);
            }}
            onMouseDown={(e) => e.stopPropagation()}
            onMouseUp={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowShieldContextMenu(prev => !prev);
              if (typeof navigator !== 'undefined' && navigator.vibrate) {
                navigator.vibrate(25);
              }
              playAlertSound('tactical_click', 60);
            }}
            onMouseEnter={() => setIsIndicatorHovered(true)}
            style={{
              WebkitTouchCallout: 'none',
              WebkitUserSelect: 'none',
              userSelect: 'none',
              touchAction: 'manipulation'
            }}
            aria-label={citizenState.isBroadcasting ? 'Broadcast Active' : 'Broadcast Silent'}
            className={`flex items-center justify-center rounded-lg border transition-all cursor-pointer relative overflow-visible select-none ${
              citizenState.isBroadcasting ? 'gap-1.5 px-2 py-1' : 'p-1.5'
            } ${
              citizenState.isBroadcasting
                ? shieldIntegrity >= 85
                  ? 'bg-emerald-950/45 border-emerald-400/40 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                  : shieldIntegrity >= 70
                    ? 'bg-emerald-950/30 border-emerald-500/25 text-emerald-500/90 shadow-[0_0_8px_rgba(16,185,129,0.15)]'
                    : 'bg-amber-950/20 border-amber-500/30 text-amber-500/95 shadow-[0_0_8px_rgba(245,158,11,0.15)] animate-pulse'
                : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-400'
            }`}
            title={
              citizenState.isBroadcasting
                ? `BlurBubble Shield Indicator [${calculatedRslDbm.toFixed(1)} dBm Link Budget | ${calculatedLinkMarginDb > 0 ? '+' : ''}${calculatedLinkMarginDb.toFixed(1)} dB Margin @ ${citizenState.rangeMeters}m (${rfObstructionType.toUpperCase()})] - Click to toggle broadcast, Right-click for Quick Settings`
                : 'BlurBubble Shield Indicator [MUTED / 0 dBm] - Click to activate broadcast, Right-click for Quick Settings'
            }
          >
            {statusbarRippleCount > 0 && (
              <motion.span
                key={`statusbar-ripple-${statusbarRippleCount}`}
                initial={{ scale: 0.1, opacity: 0.9 }}
                animate={{ scale: 3.5, opacity: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-emerald-400/30 border border-emerald-400/50 pointer-events-none z-20"
              />
            )}

            {isIndicatorHovered && (
              <div className="absolute inset-0 rounded-lg overflow-hidden pointer-events-none z-10">
                <motion.div
                  initial={{ top: '-100%' }}
                  animate={{ top: '100%' }}
                  transition={{ repeat: Infinity, duration: 1.8, ease: 'linear' }}
                  className="absolute left-0 right-0 h-[2px] bg-emerald-400/70 shadow-[0_0_6px_#34d399] opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-emerald-500/5 to-transparent pointer-events-none opacity-40 animate-pulse" />
              </div>
            )}

            <div className={`relative w-4 h-4 flex items-center justify-center ${isDeflecting ? 'animate-shield-deflect' : ''}`}>
              {isDeflecting && (
                <>
                  <span className={`absolute inset-0 rounded-full border-2 animate-shield-glow-ring pointer-events-none ${
                    shieldIntegrity >= 85 ? 'border-emerald-400' : shieldIntegrity >= 70 ? 'border-emerald-500' : 'border-amber-400'
                  }`} />
                  <span className={`absolute inset-0 rounded-full border animate-shield-glow-ring pointer-events-none ${
                    shieldIntegrity >= 85 ? 'border-emerald-400' : shieldIntegrity >= 70 ? 'border-emerald-500' : 'border-amber-400'
                  }`} style={{ animationDelay: '0.15s' }} />
                </>
              )}

              <motion.div
                className="flex items-center justify-center"
                animate={citizenState.isBroadcasting ? {
                  scale: shieldIntegrity >= 85 ? [1, 1.05, 1] : shieldIntegrity >= 70 ? [1, 1.1, 1] : [1, 1.18, 1],
                  opacity: shieldIntegrity >= 85 ? [0.85, 1, 0.85] : shieldIntegrity >= 70 ? [0.75, 1, 0.75] : [0.55, 1, 0.55],
                } : {}}
                transition={{
                  repeat: Infinity,
                  duration: shieldIntegrity >= 85 ? 2.5 : shieldIntegrity >= 70 ? 1.6 : 0.8,
                  ease: 'easeInOut'
                }}
              >
                <Shield
                  className={`w-4 h-4 transition-all duration-300 ${
                    citizenState.isBroadcasting
                      ? shieldIntegrity >= 85
                        ? 'text-emerald-400'
                        : shieldIntegrity >= 70
                          ? 'text-emerald-500'
                          : 'text-amber-500'
                      : 'text-slate-600 opacity-45 scale-95'
                  }`}
                />
              </motion.div>
            </div>

            {citizenState.isBroadcasting && (
              <div className="flex items-center gap-1 sm:gap-1.5 ml-1 sm:ml-1.5 border-l border-slate-800 pl-1.5">
                <span className={`hidden sm:inline text-[8px] font-mono font-extrabold tracking-wider ${
                  integrityTrend === 'RISING'
                    ? 'text-emerald-300 animate-pulse'
                    : integrityTrend === 'DROPPING'
                      ? 'text-amber-400 animate-pulse'
                      : shieldIntegrity >= 85
                        ? 'text-emerald-400/80'
                        : 'text-amber-500/80'
                }`}>
                  {integrityTrend}
                </span>
                <span className="hidden sm:inline text-slate-800 text-[8px] select-none font-mono">•</span>
                <span className="text-[8px] font-mono font-bold text-emerald-400/90 flex items-center gap-0.5 tabular-nums" title="Broadcasting Time Active">
                  <Clock className="w-2.5 h-2.5 shrink-0 text-emerald-400/60" />
                  <ShieldUptimeTimer isBroadcasting={citizenState.isBroadcasting} startedAt={broadcastStartedAt} />
                </span>
              </div>
            )}

            <div
              id="statusbar-warp-grid-toggle"
              onClick={(e) => {
                e.stopPropagation();
                const updatedWarp = !citizenState.showWarpGrid;
                setCitizenState(prev => ({ ...prev, showWarpGrid: updatedWarp }));
                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                  navigator.vibrate(30);
                }
                addLog({
                  deviceModel: 'WEARABLE_SHIELD',
                  action: updatedWarp ? 'censored' : 'ignored',
                  shieldApplied: updatedWarp ? 'PERSPECTIVE GRID OVERLAY ON' : 'PERSPECTIVE GRID OVERLAY OFF',
                  distance: 0,
                  rotatedId: 'WARP_GRID_TOGGLE'
                });
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              style={{
                WebkitTouchCallout: 'none',
                WebkitUserSelect: 'none',
                userSelect: 'none',
                touchAction: 'manipulation'
              }}
              className="flex items-center gap-1 sm:gap-1.5 ml-1 sm:ml-2 border-l border-slate-800/80 pl-1.5 sm:pl-2 cursor-pointer group hover:bg-slate-900/40 p-0.5 sm:p-1 rounded transition-all select-none"
              title={citizenState.showWarpGrid ? 'Face Warp Mesh Geometry Overlay is ACTIVE. Click to toggle.' : 'Click to overlay real-time 3D face mesh & perspective geometry on camera blurs'}
            >
              <div className="relative w-4 h-4 overflow-hidden border border-slate-800/80 rounded bg-slate-950 flex items-center justify-center shrink-0">
                <div className="absolute inset-0 flex items-center justify-center" style={{ perspective: '40px' }}>
                  <motion.div
                    animate={{
                      rotateX: [15, -15, 15],
                      rotateY: [-20, 20, -20],
                      scale: [1, 1.15, 1],
                    }}
                    transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                    className={`w-5 h-5 grid grid-cols-3 grid-rows-3 gap-[1px] ${
                      citizenState.showWarpGrid ? 'bg-cyan-500/20' : 'bg-slate-800/10'
                    }`}
                  >
                    {Array.from({ length: 9 }).map((_, i) => (
                      <div
                        key={i}
                        className={`border-[0.5px] transition-colors duration-300 ${
                          citizenState.showWarpGrid ? 'border-cyan-400/85 bg-cyan-400/10' : 'border-slate-700/40'
                        }`}
                      />
                    ))}
                  </motion.div>
                </div>
                <div className={`absolute w-1 h-1 rounded-full ${citizenState.showWarpGrid ? 'bg-cyan-400 animate-ping' : 'bg-slate-600'}`} />
              </div>

              <span className={`hidden sm:inline text-[8px] font-mono font-bold tracking-tight select-none ${
                citizenState.showWarpGrid ? 'text-cyan-400 font-extrabold' : 'text-slate-500 group-hover:text-slate-400'
              }`}>
                {citizenState.showWarpGrid ? 'WARP ON' : 'WARP OFF'}
              </span>
            </div>
          </button>

          <AnimatePresence>
            {showShieldContextMenu && (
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
                    onClick={() => setShowShieldContextMenu(false)}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-lg border ${
                      citizenState.isBroadcasting
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                        : 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                    }`}>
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
                      setCitizenState(prev => ({ ...prev, isBroadcasting: updated }));
                      addLog({
                        deviceModel: 'WEARABLE_SHIELD',
                        action: updated ? 'censored' : 'ignored',
                        shieldApplied: updated ? 'QUICK_SETTINGS_ACTIVE' : 'QUICK_SETTINGS_MUTED',
                        distance: 0,
                        rotatedId: 'QUICK_SETTINGS_TOGGLE'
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
                    {[
                      { id: 'strict_blur', label: 'Frosted Blur', icon: '🛡️' },
                      { id: 'pixelate', label: 'Pixelate', icon: '🟧' },
                      { id: 'emoji', label: 'Emoji Mask', icon: '😀' },
                      { id: 'magic_removal', label: 'Magic Eraser', icon: '✨' },
                      { id: 'black_bar', label: 'Black Bar', icon: '⬛' },
                      { id: 'none', label: 'Unmasked', icon: '🔓' },
                    ].map((mode) => {
                      const isActive = citizenState.privacyLevel === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => {
                            setCitizenState(prev => ({ ...prev, privacyLevel: mode.id as any }));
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
                          setCitizenState(prev => ({ ...prev, rangeMeters: m }));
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
                      setCitizenState(prev => ({ ...prev, showWarpGrid: !prev.showWarpGrid }));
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
                      setAlertsMuted(prev => !prev);
                      playAlertSound('tactical_click', 40);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-[9px] font-mono transition cursor-pointer ${
                      alertsMuted
                        ? 'bg-rose-500/15 border-rose-500/40 text-rose-300 font-bold'
                        : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {alertsMuted ? <VolumeX className="w-3 h-3 text-rose-400" /> : <Volume2 className="w-3 h-3 text-emerald-400" />}
                      Notification Audio Alerts
                    </span>
                    <span>{alertsMuted ? '[MUTED]' : '[ACTIVE]'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCitizenState(prev => ({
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
                    setShowShieldContextMenu(false);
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
                    setShowShieldContextMenu(false);
                  }}
                  className="w-full mt-2 text-center text-[8px] font-mono text-slate-400 hover:text-emerald-400 transition cursor-pointer underline"
                >
                  Open Advanced Beacon Configuration ➔
                </button>
              </motion.div>
            )}

            {isIndicatorHovered && !showRadarSweep && !showShieldContextMenu && (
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
                  touchAction: 'manipulation'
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
                        setAlertsMuted(prev => !prev);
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

                    <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase ${
                      citizenState.isBroadcasting
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${citizenState.isBroadcasting ? 'bg-emerald-400' : 'bg-red-400'}`} />
                      {citizenState.isBroadcasting ? 'ACTIVE' : 'MUTED'}
                    </span>
                  </div>
                </div>

                <div id="statusbar-link-budget-telemetry" className="mb-3 p-3 rounded-xl bg-slate-900/90 border border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.08)] flex flex-col gap-2.5">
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
                          RFC-9402 Signal Propagation Model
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
                        <span className={`text-2xl font-black font-mono tracking-tight tabular-nums ${
                          !citizenState.isBroadcasting
                            ? 'text-slate-500'
                            : calculatedRslDbm >= -70
                              ? 'text-emerald-400'
                              : calculatedRslDbm >= -82
                                ? 'text-cyan-400'
                                : calculatedRslDbm >= -90
                                  ? 'text-amber-400'
                                  : 'text-rose-400'
                        }`}>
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
                        <span className={`text-sm font-mono font-extrabold tabular-nums ${
                          !citizenState.isBroadcasting
                            ? 'text-slate-500'
                            : calculatedLinkMarginDb >= 20
                              ? 'text-emerald-400'
                              : calculatedLinkMarginDb >= 8
                                ? 'text-cyan-400'
                                : 'text-amber-400'
                        }`}>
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
                            <span className="text-[7px] font-mono text-slate-500">{preset.loss === 0 ? '0 dB' : `-${preset.loss}dB`}</span>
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
                              setCitizenState(prev => ({ ...prev, rangeMeters: meters }));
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
                    {citizenState.isBroadcasting
                      ? `${(2.4 + (100 - shieldIntegrity) * 0.15).toFixed(2)} GHz`
                      : '0.00 GHz'}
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
                          rotatedId: 'TIMER_RESET'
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
                      setAlertsMuted(prev => !prev);
                    }}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      alertsMuted ? 'bg-rose-500/80' : 'bg-slate-800'
                    }`}
                    title={alertsMuted ? 'Unmute notification alerts' : 'Mute notification alerts'}
                  >
                    <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      alertsMuted ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
                    }`} />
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
                            setCitizenState(prev => ({ ...prev, hapticIntensity: level }));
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
                              rotatedId: `HAPTIC_${level.toUpperCase()}`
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
                      setAutoHideInactive(prev => !prev);
                    }}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      autoHideInactive ? 'bg-emerald-500/85' : 'bg-slate-800'
                    }`}
                  >
                    <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      autoHideInactive ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
                    }`} />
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
                      setCitizenState(prev => ({ ...prev, showWarpGrid: updatedWarp }));
                      addLog({
                        deviceModel: 'WEARABLE_SHIELD',
                        action: updatedWarp ? 'censored' : 'ignored',
                        shieldApplied: updatedWarp ? 'PERSPECTIVE GRID OVERLAY ON' : 'PERSPECTIVE GRID OVERLAY OFF',
                        distance: 0,
                        rotatedId: 'WARP_GRID_TOGGLE'
                      });
                    }}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      citizenState.showWarpGrid ? 'bg-cyan-500/85' : 'bg-slate-800'
                    }`}
                  >
                    <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      citizenState.showWarpGrid ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
                    }`} />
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
                      setCitizenState(prev => ({ ...prev, autoCalibrate: updatedCalib }));
                      addLog({
                        deviceModel: 'WEARABLE_SHIELD',
                        action: updatedCalib ? 'censored' : 'ignored',
                        shieldApplied: updatedCalib ? 'AUTO-CALIBRATION ON' : 'AUTO-CALIBRATION OFF',
                        distance: 0,
                        rotatedId: 'AUTO_CALIB_TOGGLE'
                      });
                    }}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      citizenState.autoCalibrate ? 'bg-cyan-500/85' : 'bg-slate-800'
                    }`}
                  >
                    <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      citizenState.autoCalibrate ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
                    }`} />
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
                      setCitizenState(prev => ({ ...prev, showDepthHeatmap: updatedHeatmap }));
                      addLog({
                        deviceModel: 'WEARABLE_SHIELD',
                        action: updatedHeatmap ? 'censored' : 'ignored',
                        shieldApplied: updatedHeatmap ? 'DEPTH HEATMAP ON' : 'DEPTH HEATMAP OFF',
                        distance: 0,
                        rotatedId: 'DEPTH_HEATMAP_TOGGLE'
                      });
                    }}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      citizenState.showDepthHeatmap ? 'bg-cyan-500/85' : 'bg-slate-800'
                    }`}
                  >
                    <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      citizenState.showDepthHeatmap ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
                    }`} />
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
                      setCitizenState(prev => ({ ...prev, showWarpGrid: true }));
                      addLog({
                        deviceModel: 'WEARABLE_SHIELD',
                        action: 'censored',
                        shieldApplied: 'CALIBRATE WARPING GRID',
                        distance: 0,
                        rotatedId: 'CALIBRATE_WARP_SIG'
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
                      setCitizenState(prev => ({ ...prev, isBroadcasting: true }));
                      addLog({
                        deviceModel: 'ALL_NEARBY_DEVICES',
                        action: 'censored',
                        shieldApplied: 'STRICT BLUR',
                        distance: 0,
                        rotatedId: 'RECONNECTED_SIG'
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
                    <span className={`font-bold tabular-nums ${shieldIntegrity >= 80 ? 'text-emerald-400' : shieldIntegrity > 0 ? 'text-amber-400' : 'text-red-400'}`}>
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
            )}
          </AnimatePresence>

          <AnimatePresence>
            {showRadarSweep && (
              <React.Suspense fallback={null}>
                <RadarSweepOverlay
                  isBroadcasting={citizenState.isBroadcasting}
                  rangeMeters={citizenState.rangeMeters}
                  onToggleBroadcast={() => {
                    const updated = !citizenState.isBroadcasting;
                    setCitizenState(prev => ({ ...prev, isBroadcasting: updated }));
                    addLog({
                      deviceModel: 'WEARABLE_SHIELD',
                      action: updated ? 'censored' : 'ignored',
                      shieldApplied: updated ? 'SHIELD BROADCAST ACTIVE' : 'SHIELD BROADCAST SILENT',
                      distance: 0,
                      rotatedId: 'BROADCAST_SIG_MANUAL'
                    });
                  }}
                  onChangeRange={(newRange) => setCitizenState(prev => ({ ...prev, rangeMeters: newRange }))}
                  onClose={() => setShowRadarSweep(false)}
                  addLog={addLog}
                />
              </React.Suspense>
            )}
          </AnimatePresence>
        </div>

        {citizenState.activeGeofenceTriggered && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, x: 8 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.85, x: 8 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/60 shadow-[0_0_12px_rgba(244,63,94,0.35)] text-[10px] font-mono font-bold transition-all duration-500 ease-in-out backdrop-blur-md"
            title={`Geofence Intercept Active: ${citizenState.activeGeofenceZoneName || 'High-Risk Perimeter'} (STRICT BLUR ENGAGED)`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
            <span className="truncate max-w-[130px] sm:max-w-[200px]">
              📍 {citizenState.activeGeofenceZoneName ? citizenState.activeGeofenceZoneName.split('(')[0].trim() : 'GEOFENCE'}: STRICT BLUR
            </span>
          </motion.div>
        )}

        <div className="hidden xs:flex items-end gap-0.5 h-3.5 pb-0.5 text-emerald-400" title="Full Signal Strength">
          <span className="w-1 h-1.5 bg-emerald-500 rounded-2xs inline-block" />
          <span className="w-1 h-2 bg-emerald-500 rounded-2xs inline-block" />
          <span className="w-1 h-2.5 bg-emerald-500 rounded-2xs inline-block" />
          <span className="w-1 h-3.5 bg-emerald-500 rounded-2xs inline-block" />
        </div>

        <span className="hidden sm:inline" title="Connected to Secure WiFi Network">
          <Wifi className="w-3.5 h-3.5 text-emerald-400" />
        </span>

        <div className="flex items-center gap-1 sm:gap-1.5 text-[10px] text-slate-300 font-bold tabular-nums" title="Battery Level: 88%">
          <span>88%</span>
          <div className="relative w-5 sm:w-6 h-3.5 border border-slate-700 rounded-sm p-0.5 flex items-center bg-slate-900/50">
            <div className="h-full bg-emerald-500 rounded-3xs" style={{ width: '88%' }} />
            <div className="hidden sm:block absolute -right-1 top-1 w-0.5 h-1.5 bg-slate-700 rounded-r-3xs" />
          </div>
        </div>
      </div>
    </div>
  );
};
