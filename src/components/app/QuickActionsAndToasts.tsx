import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield,
  ShieldAlert,
  BellRing,
  CheckCircle2,
  BatteryWarning,
  Smartphone,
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
  citizenState: CitizenState;
  activeToast: AlertToastItem | null;
  setActiveToast: React.Dispatch<React.SetStateAction<AlertToastItem | null>>;
  showHapticRings: boolean;
  buzzing: boolean;
  isDeepScanning: boolean;
  deepScanProgress: number;
  deepScanStep: number;
  deepScanStatus: string;
}

export const QuickActionsAndToasts: React.FC<QuickActionsAndToastsProps> = ({
  citizenState,
  activeToast,
  setActiveToast,
  showHapticRings,
  buzzing,
  isDeepScanning,
  deepScanProgress,
  deepScanStep,
  deepScanStatus,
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
