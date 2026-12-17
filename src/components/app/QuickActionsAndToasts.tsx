import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield,
  ShieldAlert,
  BellRing,
  CheckCircle2,
  BatteryWarning,
  Smartphone,
  EyeOff,
  RefreshCw,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { CitizenState } from '../../types';

export interface AlertToastItem {
  id: string;
  title: string;
  body: string;
  type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning';
  timestamp: string;
}

export interface QuickActionsAndToastsProps {
  activeView: 'citizen' | 'glasses' | 'tech' | 'audit';
  citizenTab: string;
  citizenState: CitizenState;
  setCitizenState: React.Dispatch<React.SetStateAction<CitizenState>>;
  activeToast: AlertToastItem | null;
  setActiveToast: React.Dispatch<React.SetStateAction<AlertToastItem | null>>;
  showHapticRings: boolean;
  buzzing: boolean;
  isQuickActionsOpen: boolean;
  setIsQuickActionsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isDeepScanning: boolean;
  deepScanProgress: number;
  deepScanStep: number;
  deepScanStatus: string;
  onStartDeepScan: () => void;
  onShowEmergencyConfirm: () => void;
  onDeactivateEmergencyShield: () => void;
  addLog: (newLog: any) => void;
  triggerAlert: (
    title: string,
    body: string,
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning'
  ) => void;
}

export const QuickActionsAndToasts: React.FC<QuickActionsAndToastsProps> = ({
  activeView,
  citizenTab,
  citizenState,
  setCitizenState,
  activeToast,
  setActiveToast,
  showHapticRings,
  buzzing,
  isQuickActionsOpen,
  setIsQuickActionsOpen,
  isDeepScanning,
  deepScanProgress,
  deepScanStep,
  deepScanStatus,
  onStartDeepScan,
  onShowEmergencyConfirm,
  onDeactivateEmergencyShield,
  addLog,
  triggerAlert,
}) => {
  return (
    <>
      <AnimatePresence>
        {activeToast && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            drag="x"
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.65}
            onDragEnd={(_event, info) => {
              if (Math.abs(info.offset.x) > 120 || Math.abs(info.velocity.x) > 400) {
                setActiveToast(null);
              }
            }}
            whileDrag={{ scale: 0.98, opacity: 0.8 }}
            className="fixed top-[calc(4.5rem+env(safe-area-inset-top))] right-4 left-4 sm:left-auto sm:right-8 z-50 max-w-sm w-full max-w-[calc(100vw-2rem)] bg-slate-950/95 border border-slate-800 rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.8)] backdrop-blur-xl p-4 overflow-hidden cursor-grab active:cursor-grabbing touch-pan-y select-none"
          >
            <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${
              activeToast.type === 'blocking' ? 'bg-emerald-500' :
              activeToast.type === 'child_blocking' ? 'bg-purple-500' :
              activeToast.type === 'video_found' ? 'bg-amber-500' :
              activeToast.type === 'battery_warning' ? 'bg-rose-500' : 'bg-blue-500'
            }`} />

            <div className="flex gap-3 pl-1.5">
              <div className="shrink-0 mt-0.5">
                {activeToast.type === 'blocking' && <Shield className="w-5 h-5 text-emerald-400" />}
                {activeToast.type === 'child_blocking' && <ShieldAlert className="w-5 h-5 text-purple-400" />}
                {activeToast.type === 'video_found' && <BellRing className="w-5 h-5 text-amber-400" />}
                {activeToast.type === 'video_deleted' && <CheckCircle2 className="w-5 h-5 text-blue-400" />}
                {activeToast.type === 'battery_warning' && <BatteryWarning className="w-5 h-5 text-rose-400" />}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-slate-400">
                    {activeToast.type === 'blocking' && 'Shield Event'}
                    {activeToast.type === 'child_blocking' && 'Protection Tag Alert'}
                    {activeToast.type === 'video_found' && 'Crawler Match (Sim)'}
                    {activeToast.type === 'video_deleted' && 'Privacy Action Logged'}
                    {activeToast.type === 'battery_warning' && 'Battery Warning'}
                  </span>
                  <span className="text-[9px] text-slate-500 shrink-0 font-mono tabular-nums">{activeToast.timestamp}</span>
                </div>
                <h4 className="text-xs font-bold text-white mt-1">{activeToast.title}</h4>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">{activeToast.body}</p>

                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-900/60 text-[10px]">
                  {citizenState.enablePhoneBuzz ? (
                    <span className="text-emerald-400 flex items-center gap-1 font-mono">
                      <Smartphone className="w-3 h-3" /> Haptic pulse sent
                    </span>
                  ) : (
                    <span className="text-slate-600 font-mono select-none pointer-events-none">
                      Swipe to dismiss
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveToast(null)}
                    className="text-slate-400 hover:text-white font-bold ml-auto font-sans uppercase tracking-wider bg-slate-900 px-2 py-0.5 rounded cursor-pointer whitespace-nowrap"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showHapticRings && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-[calc(8.5rem+env(safe-area-inset-bottom))] lg:bottom-24 right-4 sm:right-6 z-50 bg-slate-950/90 border border-slate-800 rounded-2xl p-4 shadow-2xl flex items-center gap-3.5 max-w-[calc(100vw-2rem)] sm:max-w-xs font-sans text-xs text-slate-300 backdrop-blur"
          >
            <div className="relative w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
              <Smartphone className={`w-6 h-6 text-emerald-400 ${buzzing ? 'animate-bounce' : ''}`} />
              {buzzing && (
                <span className="absolute inset-0 rounded-xl border border-emerald-500/60 animate-ping opacity-75" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <span className="text-[9px] font-mono text-slate-500 uppercase font-bold block">POCKET HAPTIC CHANNELS</span>
              <span className="text-xs font-bold text-white flex items-center gap-1">
                Phone Buzzing (Vibrator)
              </span>
              <p className="text-[10px] text-slate-400 mt-0.5">Two short pulses sent</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {activeView === 'citizen' && citizenTab === 'overview' && (
        <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6 right-4 sm:right-6 z-50 flex flex-col items-end gap-3 font-sans">
          <AnimatePresence>
            {isQuickActionsOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="bg-slate-950/95 border border-slate-800/80 rounded-2xl p-4 shadow-2xl w-[min(18rem,calc(100vw-2rem))] max-h-[calc(100dvh-7rem)] overflow-y-auto backdrop-blur-xl flex flex-col gap-3 glow-emerald text-white"
              >
                <div className="border-b border-slate-900 pb-2 flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400">Core Quick Actions</span>
                  <span className="text-[9px] text-slate-500 font-mono">1-TAP</span>
                </div>

                <button
                  id="qa-emergency-shield-btn"
                  type="button"
                  onClick={() => {
                    if (citizenState.emergencyPrivacyActive) {
                      onDeactivateEmergencyShield();
                      setIsQuickActionsOpen(false);
                    } else {
                      onShowEmergencyConfirm();
                      setIsQuickActionsOpen(false);
                    }
                  }}
                  className={`flex items-start gap-3 p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    citizenState.emergencyPrivacyActive
                      ? 'bg-red-500/10 border-red-500/40 hover:bg-red-500/20 text-red-200'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-850/80 text-slate-300'
                  }`}
                >
                  <div className={`p-2 rounded-lg shrink-0 ${citizenState.emergencyPrivacyActive ? 'bg-red-500/20 text-red-400' : 'bg-slate-800 text-slate-400'}`}>
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Emergency Shield</span>
                      <span className={`text-[8px] font-mono px-1 py-0.2 rounded font-bold uppercase ${citizenState.emergencyPrivacyActive ? 'bg-red-500/20 text-red-400' : 'bg-slate-850 text-slate-500'}`}>
                        {citizenState.emergencyPrivacyActive ? 'ACTIVE' : 'OFF'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">Escalate local opt-out profile and strict privacy settings.</p>
                  </div>
                </button>

                <button
                  id="qa-pause-all-btn"
                  type="button"
                  onClick={() => {
                    const isCurrentlyBroadcasting = citizenState.isBroadcasting;
                    if (isCurrentlyBroadcasting) {
                      setCitizenState({
                        ...citizenState,
                        isBroadcasting: false,
                        emergencyPrivacyActive: false
                      });
                      addLog({
                        deviceModel: 'ALL_NEARBY_DEVICES',
                        action: 'ignored',
                        shieldApplied: 'NONE (PAUSED)',
                        distance: 0,
                        rotatedId: 'STANDBY_MODE_ACTIVE'
                      });
                      triggerAlert(
                        'Privacy Broadcast Paused',
                        'Localized opt-out broadcast signal paused.',
                        'battery_warning'
                      );
                    } else {
                      setCitizenState({
                        ...citizenState,
                        isBroadcasting: true
                      });
                      addLog({
                        deviceModel: 'ALL_NEARBY_DEVICES',
                        action: 'censored',
                        shieldApplied: 'STRICT BLUR',
                        distance: 0,
                        rotatedId: 'REACTIVE_BROADCAST_ACTIVE'
                      });
                      triggerAlert(
                        'Privacy Broadcast Resumed',
                        'Localized RFC-9402 opt-out profile active.',
                        'blocking'
                      );
                    }
                    setIsQuickActionsOpen(false);
                  }}
                  className={`flex items-start gap-3 p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    !citizenState.isBroadcasting
                      ? 'bg-amber-500/10 border-amber-500/40 hover:bg-amber-500/20 text-amber-200'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-850/80 text-slate-300'
                  }`}
                >
                  <div className={`p-2 rounded-lg shrink-0 ${!citizenState.isBroadcasting ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'}`}>
                    <EyeOff className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{citizenState.isBroadcasting ? 'Pause All' : 'Resume Broadcast'}</span>
                      <span className={`text-[8px] font-mono px-1 py-0.2 rounded font-bold uppercase ${!citizenState.isBroadcasting ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                        {citizenState.isBroadcasting ? 'BROADCASTING' : 'PAUSED'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">Toggle opt-out broadcasts and simulation rules.</p>
                  </div>
                </button>

                <button
                  id="qa-deep-scan-btn"
                  type="button"
                  onClick={onStartDeepScan}
                  className="flex items-start gap-3 p-2.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-850/80 text-slate-300 text-left transition cursor-pointer group/ds w-full"
                >
                  <div className="p-2 rounded-lg bg-slate-800 text-slate-400 group-hover/ds:bg-emerald-500/20 group-hover/ds:text-emerald-400 shrink-0 transition">
                    <RefreshCw className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-bold block text-white group-hover/ds:text-emerald-400 transition">Deep Scan (Sim)</span>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">Run interactive 2.4 GHz diagnostic and state integrity sweep.</p>
                  </div>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            id="quick-actions-floating-trigger"
            type="button"
            onClick={() => setIsQuickActionsOpen(!isQuickActionsOpen)}
            title="Open Quick Actions floating helper menu"
            className={`min-h-[44px] flex items-center gap-2 px-4 py-3 rounded-full font-bold text-xs border shadow-2xl transition-all duration-300 cursor-pointer whitespace-nowrap ${
              isQuickActionsOpen
                ? 'bg-emerald-500 text-slate-950 border-emerald-400 scale-105 shadow-emerald-500/20'
                : citizenState.emergencyPrivacyActive
                  ? 'bg-red-600 hover:bg-red-500 text-white border-red-500 scale-100 hover:scale-105 shadow-red-500/20'
                  : 'bg-slate-900 hover:bg-slate-850 text-white border-slate-800 hover:border-slate-700 scale-100 hover:scale-105 shadow-[0_10px_30px_rgba(0,0,0,0.6)]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>QUICK ACTIONS</span>
            {isQuickActionsOpen ? <ChevronDown className="w-3.5 h-3.5 shrink-0" /> : <ChevronUp className="w-3.5 h-3.5 shrink-0" />}
          </button>
        </div>
      )}

      <AnimatePresence>
        {isDeepScanning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-950/98 backdrop-blur-2xl p-6 font-sans select-none text-white"
          >
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full border border-emerald-500/20 flex items-center justify-center">
              <div className="absolute inset-1 rounded-full border border-emerald-500/10" />
              <div className="absolute inset-4 rounded-full border border-emerald-500/5" />
              <div className="absolute w-[2px] h-36 bg-gradient-to-t from-transparent via-emerald-500/30 to-emerald-400 origin-bottom bottom-1/2 left-1/2 animate-[spin_3s_linear_infinite]" />
              <div className="relative w-24 h-24 rounded-full border-2 border-emerald-500/40 border-dashed animate-[spin_10s_linear_infinite] flex items-center justify-center">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#10b981]" />
              </div>
              {deepScanStep >= 2 && <div className="absolute top-16 right-20 w-2 h-2 rounded-full bg-cyan-400" />}
              {deepScanStep >= 3 && <div className="absolute bottom-16 left-12 w-2.5 h-2.5 rounded-full bg-purple-400" />}
              {deepScanStep >= 4 && <div className="absolute bottom-24 right-16 w-1.5 h-1.5 rounded-full bg-amber-400" />}
              {deepScanStep >= 5 && <div className="absolute top-28 left-16 w-2 h-2 rounded-full bg-emerald-400" />}
            </div>

            <div className="mt-8 max-w-md w-full text-center space-y-4">
              <div>
                <span className="text-[10px] font-mono font-black text-emerald-400 tracking-widest bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 rounded-full uppercase">
                  SIMULATED DEEP SCAN IN PROGRESS
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-white tracking-tight">Scanning BlurBubble Shield Profile</h3>
                <p className="text-xs text-slate-400 h-5 font-mono">{deepScanStatus}</p>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 px-1 tabular-nums">
                  <span>CHANNELS 1-14 AUDIT (SIM)</span>
                  <span className="text-emerald-400 font-bold">{deepScanProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800/60 p-[1px]">
                  <motion.div
                    initial={{ width: '0%' }}
                    animate={{ width: `${deepScanProgress}%` }}
                    transition={{ duration: 0.3 }}
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
