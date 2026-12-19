import { BellRing, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import React from 'react';
import { HELP_TOPICS } from '../../data/privacyBeaconConfig';
import { CitizenState } from '../../types';

interface BeaconModalsProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  coercionWipeActive: boolean;
  activeHelpAlert: { tagId: string; tagName: string; time: string } | null;
  setActiveHelpAlert: React.Dispatch<React.SetStateAction<{ tagId: string; tagName: string; time: string } | null>>;
  helpTopic: string | null;
  setHelpTopic: (topic: string | null) => void;
}

export const BeaconModals: React.FC<BeaconModalsProps> = ({
  state,
  onChange,
  coercionWipeActive,
  activeHelpAlert,
  setActiveHelpAlert,
  helpTopic,
  setHelpTopic,
}) => {
  return (
    <>
      <AnimatePresence>
        {coercionWipeActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/98 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-center select-none"
          >
            <div className="max-w-md space-y-6">
              <div className="relative flex h-16 w-16 mx-auto items-center justify-center bg-red-500/10 border-2 border-red-500 rounded-full animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.5)]">
                <ShieldAlert className="w-8 h-8 text-red-500" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-black tracking-widest text-red-500 uppercase font-mono">COERCION DEFENSE PROTOCOL ACTIVE</h3>
                <p className="text-xs text-slate-400 font-mono leading-relaxed">
                  Zero-delay panic gesture recognized. Local storage sanitization algorithm executed at level zero.
                </p>
              </div>

              <div className="w-64 bg-slate-900 border border-slate-800 rounded-full h-2.5 mx-auto overflow-hidden relative">
                <div className="bg-red-500 h-full animate-pulse" style={{ width: '100%' }}></div>
              </div>

              <div className="bg-slate-900/50 border border-slate-850 p-4 rounded-xl text-left font-mono text-[9px] text-red-400/80 space-y-1 max-h-40 overflow-y-auto leading-normal">
                <p>&gt; [SYS_PANIC] G-Force shake or manual override detected...</p>
                <p className="text-white">&gt; [OK] Wiping private key material from RAM...</p>
                <p className="text-white">&gt; [OK] Nullifying all face hashes (state.registeredFaces)...</p>
                <p className="text-white">&gt; [OK] Sanitizing SSID automation rules...</p>
                <p className="text-white">&gt; [OK] Overwriting 100% of audit logs with cryptographic garbage...</p>
                <p className="text-white">&gt; [OK] Unbonding nearby Bluetooth beacons...</p>
                <p className="text-red-500 font-bold">&gt; [SECURE] DEVICE RETURNING TO ABSOLUTE STEALTH STATE ZERO.</p>
              </div>
            </div>
          </motion.div>
        )}

        {activeHelpAlert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-[100] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-md bg-slate-900 border-2 border-amber-500 rounded-2xl p-6 shadow-[0_0_50px_rgba(245,158,11,0.35)] relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-amber-500/10 via-transparent to-red-500/10 animate-pulse pointer-events-none" />

              <div className="flex flex-col items-center text-center space-y-5">
                <div className="relative flex h-16 w-16 items-center justify-center bg-amber-500/10 border border-amber-500/30 rounded-full animate-bounce">
                  <BellRing className="w-8 h-8 text-amber-400 animate-pulse" />
                  <span className="absolute inset-0 rounded-full border border-amber-500 animate-ping opacity-60" />
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-black tracking-widest text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full inline-block">
                    🚨 SOS Beacon Triggered
                  </span>
                  <h3 className="text-xl font-extrabold text-white">Active Assistance Request</h3>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                    A physical alert button was pressed on one of your family tags. Your son needs help!
                  </p>
                </div>

                <div className="w-full bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 text-left space-y-2 font-sans text-xs">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-900">
                    <span className="text-slate-500 font-semibold uppercase text-[10px]">Active Beacon</span>
                    <span className="text-amber-400 font-bold font-mono">In Range</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Tag Name:</span>
                    <span className="font-bold text-white">{activeHelpAlert.tagName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Time Logged:</span>
                    <span className="font-mono text-slate-300 font-bold">{activeHelpAlert.time}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Alert Priority:</span>
                    <span className="text-rose-400 font-bold uppercase animate-pulse">Critical High</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Action:</span>
                    <span className="text-emerald-400 font-semibold font-mono">Broadcasting Max Obfuscation</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      onChange({
                        ...state,
                        privacyLevel: 'strict_blur',
                        emergencyPrivacyActive: true,
                        isBroadcasting: true,
                      });
                      setActiveHelpAlert(null);
                      window.dispatchEvent(
                        new CustomEvent('trigger-test-alert', {
                          detail: {
                            title: '🛡️ MAXIMUM OBFUSCATION ENGAGED',
                            body: `Emergency response active! Applied forced strict blur to safeguard surrounding vicinity of ${activeHelpAlert.tagName}.`,
                            type: 'child_blocking',
                          },
                        })
                      );
                    }}
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white font-black text-xs py-3 rounded-xl transition shadow-[0_0_20px_rgba(225,29,72,0.4)] flex items-center justify-center gap-2"
                  >
                    <ShieldAlert className="w-4 h-4" />
                    Engage Maximum Privacy Shield
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveHelpAlert(null)}
                    className="w-full bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 font-bold text-xs py-2.5 rounded-xl transition"
                  >
                    Silence &amp; Dismiss Alarm
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {helpTopic && HELP_TOPICS[helpTopic] && (() => {
          const topic = HELP_TOPICS[helpTopic];
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
              onClick={() => setHelpTopic(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6 border-b border-slate-800 bg-slate-950/50 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-full">
                      {topic.category} Guide
                    </span>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2 mt-1">
                      <HelpCircle className="w-4 h-4 text-blue-400 animate-pulse" />
                      {topic.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHelpTopic(null)}
                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white transition text-xs"
                    title="Close help guide"
                  >
                    ✕
                  </button>
                </div>

                <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Overview</h4>
                    <p className="text-xs text-slate-300 leading-relaxed font-medium bg-slate-950/40 p-3.5 border border-slate-800/60 rounded-xl">
                      {topic.summary}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">How It Works</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">{topic.whatItDoes}</p>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Operation &amp; Usage Instructions</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">{topic.howToUse}</p>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Key Privacy Protections</h4>
                    <div className="space-y-2">
                      {topic.benefits.map((benefit, index) => (
                        <div key={index} className="flex items-start gap-2 text-xs text-slate-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{benefit}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-4 border-t border-slate-800 bg-slate-950/40 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setHelpTopic(null)}
                    className="w-full sm:w-auto px-5 py-2 rounded-xl bg-blue-500 hover:bg-blue-600 text-slate-950 font-bold transition text-xs shadow-lg shadow-blue-500/10"
                  >
                    Acknowledge &amp; Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </>
  );
};
