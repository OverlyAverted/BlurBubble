import React, { Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Clock, Wifi } from 'lucide-react';
import { CitizenState, DetectionLog } from '../../types';
import { LiveStatusClock } from '../LiveStatusClock';
import { ShieldUptimeTimer } from '../ShieldUptimeTimer';
import { RfLinkBudgetResult, ObstructionPreset } from '../../lib/rfLinkBudget';
import { playAlertSound } from '../../lib/audioAlerts';

const RadarSweepOverlay = React.lazy(() => import('../RadarSweepOverlay'));
const ShieldContextMenuPopover = React.lazy(() => import('./ShieldContextMenuPopover'));
const ShieldTelemetryTooltipPopover = React.lazy(() => import('./ShieldTelemetryTooltipPopover'));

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
  const { rslDbm: calculatedRslDbm, linkMarginDb: calculatedLinkMarginDb } = linkBudget;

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
            setShowShieldContextMenu((prev) => !prev);
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate(25);
            }
            playAlertSound('tactical_click', 60);
          }}
          style={{
            WebkitTouchCallout: 'none',
            WebkitUserSelect: 'none',
            userSelect: 'none',
            touchAction: 'manipulation',
          }}
        >
          <button
            id="statusbar-bubble-indicator"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              const updated = !citizenState.isBroadcasting;
              setCitizenState((prev) => ({ ...prev, isBroadcasting: updated }));
              addLog({
                deviceModel: 'WEARABLE_SHIELD',
                action: updated ? 'censored' : 'ignored',
                shieldApplied: updated ? 'SHIELD BROADCAST ACTIVE' : 'SHIELD BROADCAST SILENT',
                distance: 0,
                rotatedId: 'BROADCAST_SIG_MANUAL',
              });
              if (typeof navigator !== 'undefined' && navigator.vibrate) {
                const intensity = citizenState.hapticIntensity || 'medium';
                const duration = intensity === 'low' ? 15 : intensity === 'high' ? 60 : 30;
                navigator.vibrate(duration);
              }
              setShowRadarSweep((prev) => !prev);
              setStatusbarRippleCount((prev) => prev + 1);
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
              setShowShieldContextMenu((prev) => !prev);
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
              touchAction: 'manipulation',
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
                  <span
                    className={`absolute inset-0 rounded-full border-2 animate-shield-glow-ring pointer-events-none ${
                      shieldIntegrity >= 85 ? 'border-emerald-400' : shieldIntegrity >= 70 ? 'border-emerald-500' : 'border-amber-400'
                    }`}
                  />
                  <span
                    className={`absolute inset-0 rounded-full border animate-shield-glow-ring pointer-events-none ${
                      shieldIntegrity >= 85 ? 'border-emerald-400' : shieldIntegrity >= 70 ? 'border-emerald-500' : 'border-amber-400'
                    }`}
                    style={{ animationDelay: '0.15s' }}
                  />
                </>
              )}

              <motion.div
                className="flex items-center justify-center"
                animate={
                  citizenState.isBroadcasting
                    ? {
                        scale: shieldIntegrity >= 85 ? [1, 1.05, 1] : shieldIntegrity >= 70 ? [1, 1.1, 1] : [1, 1.18, 1],
                        opacity: shieldIntegrity >= 85 ? [0.85, 1, 0.85] : shieldIntegrity >= 70 ? [0.75, 1, 0.75] : [0.55, 1, 0.55],
                      }
                    : {}
                }
                transition={{
                  repeat: Infinity,
                  duration: shieldIntegrity >= 85 ? 2.5 : shieldIntegrity >= 70 ? 1.6 : 0.8,
                  ease: 'easeInOut',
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
                <span
                  className={`hidden sm:inline text-[8px] font-mono font-extrabold tracking-wider ${
                    integrityTrend === 'RISING'
                      ? 'text-emerald-300 animate-pulse'
                      : integrityTrend === 'DROPPING'
                        ? 'text-amber-400 animate-pulse'
                        : shieldIntegrity >= 85
                          ? 'text-emerald-400/80'
                          : 'text-amber-500/80'
                  }`}
                >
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
              role="button"
              tabIndex={0}
              aria-label={citizenState.showWarpGrid ? 'Disable Warp Grid Overlay' : 'Enable Warp Grid Overlay'}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  const updatedWarp = !citizenState.showWarpGrid;
                  setCitizenState((prev) => ({ ...prev, showWarpGrid: updatedWarp }));
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                const updatedWarp = !citizenState.showWarpGrid;
                setCitizenState((prev) => ({ ...prev, showWarpGrid: updatedWarp }));
                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                  navigator.vibrate(30);
                }
                addLog({
                  deviceModel: 'WEARABLE_SHIELD',
                  action: updatedWarp ? 'censored' : 'ignored',
                  shieldApplied: updatedWarp ? 'PERSPECTIVE GRID OVERLAY ON' : 'PERSPECTIVE GRID OVERLAY OFF',
                  distance: 0,
                  rotatedId: 'WARP_GRID_TOGGLE',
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
                touchAction: 'manipulation',
              }}
              className="flex items-center gap-1 sm:gap-1.5 ml-1 sm:ml-2 border-l border-slate-800/80 pl-1.5 sm:pl-2 cursor-pointer group hover:bg-slate-900/40 p-0.5 sm:p-1 rounded transition-all select-none"
              title={
                citizenState.showWarpGrid
                  ? 'Face Warp Mesh Geometry Overlay is ACTIVE. Click to toggle.'
                  : 'Click to overlay real-time 3D face mesh & perspective geometry on camera blurs'
              }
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

              <span
                className={`hidden sm:inline text-[8px] font-mono font-bold tracking-tight select-none ${
                  citizenState.showWarpGrid ? 'text-cyan-400 font-extrabold' : 'text-slate-500 group-hover:text-slate-400'
                }`}
              >
                {citizenState.showWarpGrid ? 'WARP ON' : 'WARP OFF'}
              </span>
            </div>
          </button>

          <AnimatePresence>
            {showShieldContextMenu && (
              <Suspense fallback={null}>
                <ShieldContextMenuPopover
                  citizenState={citizenState}
                  setCitizenState={setCitizenState}
                  alertsMuted={alertsMuted}
                  setAlertsMuted={setAlertsMuted}
                  addLog={addLog}
                  triggerAlert={triggerAlert}
                  onClose={() => setShowShieldContextMenu(false)}
                  onOpenSettings={onOpenSettings}
                />
              </Suspense>
            )}

            {isIndicatorHovered && !showRadarSweep && !showShieldContextMenu && (
              <Suspense fallback={null}>
                <ShieldTelemetryTooltipPopover
                  citizenState={citizenState}
                  setCitizenState={setCitizenState}
                  shieldIntegrity={shieldIntegrity}
                  broadcastStartedAt={broadcastStartedAt}
                  setBroadcastStartedAt={setBroadcastStartedAt}
                  alertsMuted={alertsMuted}
                  setAlertsMuted={setAlertsMuted}
                  autoHideInactive={autoHideInactive}
                  setAutoHideInactive={setAutoHideInactive}
                  customObstructionDb={customObstructionDb}
                  linkBudget={linkBudget}
                  onSelectObstructionPreset={onSelectObstructionPreset}
                  onCustomObstructionChange={onCustomObstructionChange}
                  addLog={addLog}
                  triggerAlert={triggerAlert}
                />
              </Suspense>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {showRadarSweep && (
              <Suspense fallback={null}>
                <RadarSweepOverlay
                  isBroadcasting={citizenState.isBroadcasting}
                  rangeMeters={citizenState.rangeMeters}
                  onToggleBroadcast={() => {
                    const updated = !citizenState.isBroadcasting;
                    setCitizenState((prev) => ({ ...prev, isBroadcasting: updated }));
                    addLog({
                      deviceModel: 'WEARABLE_SHIELD',
                      action: updated ? 'censored' : 'ignored',
                      shieldApplied: updated ? 'SHIELD BROADCAST ACTIVE' : 'SHIELD BROADCAST SILENT',
                      distance: 0,
                      rotatedId: 'BROADCAST_SIG_MANUAL',
                    });
                  }}
                  onChangeRange={(newRange) => setCitizenState((prev) => ({ ...prev, rangeMeters: newRange }))}
                  onClose={() => setShowRadarSweep(false)}
                  addLog={addLog}
                />
              </Suspense>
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
