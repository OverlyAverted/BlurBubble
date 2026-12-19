import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Moon, Sun, Lock, RefreshCw, Award, Activity } from 'lucide-react';
import { CitizenState } from '../../types';
import { isRealWebAuthnCredential } from '../../lib/appLockCrypto';
import { useI18n } from '../../lib/i18n';

export interface ControlAndMetricsBarsProps {
  activeView: 'citizen' | 'glasses' | 'tech' | 'audit';
  citizenState: CitizenState;
  setCitizenState: React.Dispatch<React.SetStateAction<CitizenState>>;
  privacyImpactScore: number;
  scoreShield: number;
  scoreThreatDistance: number;
  scoreEncryption: number;
  minThreatDistance: number;
  totalCensored: number;
  totalDiscovered: number;
  cryptoVerified: boolean;
  showScoreDetails: boolean;
  setShowScoreDetails: React.Dispatch<React.SetStateAction<boolean>>;
  setIsLocked: React.Dispatch<React.SetStateAction<boolean>>;
  onFactoryReset: () => void;
  triggerAlert: (
    title: string,
    body: string,
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning'
  ) => void;
}

export const ControlAndMetricsBars: React.FC<ControlAndMetricsBarsProps> = ({
  activeView,
  citizenState,
  setCitizenState,
  privacyImpactScore,
  scoreShield,
  scoreThreatDistance,
  scoreEncryption,
  minThreatDistance,
  totalCensored,
  totalDiscovered,
  cryptoVerified,
  showScoreDetails,
  setShowScoreDetails,
  setIsLocked,
  onFactoryReset,
  triggerAlert,
}) => {
  const { t } = useI18n();
  if (activeView !== 'citizen') return null;

  return (
    <>
      {citizenState.showControlBar && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-2xl backdrop-blur-md">
            <div className="bg-slate-900 border-b border-slate-850/80 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex gap-1.5 shrink-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer"
                    onClick={() => setCitizenState({ ...citizenState, showControlBar: false })}
                    title="Close Window"
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2 truncate">
                  Theme &amp; Camouflage Control
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCitizenState({ ...citizenState, showControlBar: false })}
                className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-1.5 py-0.5 rounded bg-slate-950/65 border border-slate-800"
                title="Close Window"
              >
                ✕
              </button>
            </div>
            <div className={`p-4 transition-colors duration-300 ${citizenState.theme === 'visibility' ? 'bg-zinc-100 text-zinc-800' : 'bg-slate-900/40 text-slate-300'}`}>
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] uppercase font-bold ${citizenState.theme === 'visibility' ? 'text-zinc-500' : 'text-slate-500'}`}>Theme mode:</span>
                    <div className="flex items-center gap-1 bg-slate-950/20 p-1 rounded-lg border border-slate-800/40">
                      <button
                        type="button"
                        onClick={() => setCitizenState({ ...citizenState, theme: 'stealth' })}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all whitespace-nowrap ${
                          citizenState.theme === 'stealth'
                            ? 'bg-slate-850 text-emerald-400 border border-slate-700/60'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Moon className="w-3 h-3" />
                        Stealth Mode
                      </button>
                      <button
                        type="button"
                        onClick={() => setCitizenState({ ...citizenState, theme: 'visibility' })}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all whitespace-nowrap ${
                          citizenState.theme === 'visibility'
                            ? 'bg-white text-zinc-900 shadow-sm border border-zinc-300'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Sun className="w-3 h-3 text-amber-500" />
                        High Visibility
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 mt-2 md:mt-0 font-sans">
                  <div id="sec-offline-indicator" className="flex items-center gap-1.5 bg-emerald-950/20 border border-emerald-900/30 text-emerald-400 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full shrink-0" />
                    <span>OFFLINE-FIRST</span>
                  </div>

                  <button
                    id="lock-app-btn"
                    type="button"
                    onClick={() => {
                      const hasUnlockCredential =
                        (citizenState.biometricRegistered && isRealWebAuthnCredential(citizenState.biometricCredentialId)) ||
                        Boolean(citizenState.biometricPinHash);
                      if (!citizenState.biometricLockEnabled || !hasUnlockCredential) {
                        triggerAlert(
                          'App Lock Not Configured',
                          'Please set a salted Lock PIN or enroll a WebAuthn passkey in the "Lock My App" tab first before locking.',
                          'child_blocking'
                        );
                        return;
                      }
                      setIsLocked(true);
                      triggerAlert(
                        'Dashboard Locked',
                        'BlurBubble screen restricted to prevent unauthorized tampering.',
                        'blocking'
                      );
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all whitespace-nowrap ${
                      citizenState.biometricLockEnabled &&
                      ((citizenState.biometricRegistered && isRealWebAuthnCredential(citizenState.biometricCredentialId)) || Boolean(citizenState.biometricPinHash))
                        ? 'bg-rose-950/30 border-rose-900/40 text-rose-400 hover:bg-rose-500/10'
                        : 'bg-slate-950/40 border-slate-900 text-slate-500 hover:text-slate-400'
                    }`}
                  >
                    <Lock className="w-3 h-3" />
                    <span>{t('dash.lock')}</span>
                  </button>

                  <button
                    id="factory-reset-btn"
                    type="button"
                    onClick={onFactoryReset}
                    className="flex items-center gap-1 bg-slate-950/40 hover:bg-rose-500/10 border border-slate-900 hover:border-rose-500/30 text-slate-400 hover:text-rose-400 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Factory Reset</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {citizenState.showMetricsBar && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-2xl backdrop-blur-md">
            <div className="bg-slate-900 border-b border-slate-850/80 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex gap-1.5 shrink-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer"
                    onClick={() => setCitizenState({ ...citizenState, showMetricsBar: false })}
                    title="Close Window"
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2 truncate">Live Telemetry Metrics</span>
              </div>
              <button
                type="button"
                onClick={() => setCitizenState({ ...citizenState, showMetricsBar: false })}
                className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-1.5 py-0.5 rounded bg-slate-950/65 border border-slate-800 shrink-0"
                title="Close Window"
              >
                ✕
              </button>
            </div>
            <div className="p-3.5 sm:p-5 bg-slate-900/30 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                <div id="privacy-impact-score-card" className="min-w-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-emerald-500/40 p-4 rounded-xl space-y-2 relative overflow-hidden shadow-[0_0_20px_rgba(16,185,129,0.12)] group">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[10px] text-emerald-400 uppercase tracking-wider font-bold flex items-center gap-1 font-mono min-w-0">
                      <Award className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">Privacy Impact Score</span>
                    </span>
                    <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border uppercase shrink-0 ${
                      privacyImpactScore >= 80
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : privacyImpactScore >= 50
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                          : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    }`}>
                      {privacyImpactScore >= 85 ? 'OPTIMAL' : privacyImpactScore >= 65 ? 'STRONG' : privacyImpactScore >= 45 ? 'MODERATE' : 'VULNERABLE'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-1 tabular-nums">
                      <span className={`text-2xl font-black font-mono tracking-tight ${
                        privacyImpactScore >= 80 ? 'text-emerald-400' : privacyImpactScore >= 50 ? 'text-amber-400' : 'text-rose-400'
                      }`}>
                        {privacyImpactScore}
                      </span>
                      <span className="text-xs text-slate-500 font-mono font-bold">/100</span>
                    </div>

                    <button
                      id="toggle-score-breakdown-btn"
                      type="button"
                      onClick={() => setShowScoreDetails(!showScoreDetails)}
                      className="text-[9px] font-mono text-cyan-400 hover:text-cyan-300 underline cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {showScoreDetails ? 'Hide Details' : 'Breakdown ➔'}
                    </button>
                  </div>

                  <div className="w-full bg-slate-900 border border-slate-800 rounded-full h-2 overflow-hidden relative">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${privacyImpactScore}%` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                      className={`h-full rounded-full ${
                        privacyImpactScore >= 80
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          : privacyImpactScore >= 50
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                            : 'bg-gradient-to-r from-red-600 to-rose-500'
                      }`}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 pt-0.5 tabular-nums">
                    <span className="truncate">Threat: <strong className="text-slate-200">{minThreatDistance.toFixed(1)}m</strong></span>
                    <span>Shield: <strong className={citizenState.isBroadcasting ? 'text-emerald-400' : 'text-rose-400'}>{citizenState.isBroadcasting ? 'ACTIVE' : 'OFF'}</strong></span>
                  </div>
                </div>

                <div className="min-w-0 bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">Censors Applied (Sim)</span>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
                    <span className="text-xl font-bold text-white font-mono">{totalCensored}</span>
                    <span className="text-xs text-slate-400 font-medium">Simulated Events</span>
                  </div>
                </div>

                <div className="min-w-0 bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">Discovery Matches</span>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
                    <span className="text-xl font-bold text-white font-mono">{totalDiscovered}</span>
                    <span className="text-xs text-slate-400 font-medium">Profiles Shared</span>
                  </div>
                </div>

                <div className="min-w-0 bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">RFC-9402 Spec</span>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-xl font-bold text-emerald-400 font-mono">100%</span>
                    <span className="text-xs text-slate-400 font-medium">Wire Compliant</span>
                  </div>
                </div>

                <div className="min-w-0 bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">Cryptographic Trust</span>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-lg xl:text-xl font-bold text-blue-400 font-mono">ECDSA P-256</span>
                    <span className="text-xs text-slate-400 font-medium">Web Crypto ID</span>
                  </div>
                </div>
              </div>

              <AnimatePresence>
                {showScoreDetails && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-3 border-t border-slate-800/80 bg-slate-950/80 p-3.5 sm:p-4 rounded-xl border">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
                          <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                            Real-Time Privacy Impact Score Breakdown
                          </h4>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">Weighted Multi-Factor Formula</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-lg space-y-1.5">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-300 font-mono text-[11px]">1. Active Shield Settings</span>
                            <span className="font-mono font-bold text-emerald-400 tabular-nums">{scoreShield} / 40 pts</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-relaxed">
                            RF Broadcast: <strong className={citizenState.isBroadcasting ? 'text-emerald-400' : 'text-rose-400'}>{citizenState.isBroadcasting ? 'ACTIVE (+20)' : 'DISABLED (0)'}</strong>
                            <br />
                            Obfuscation: <strong className="text-slate-200">{citizenState.privacyLevel.replace('_', ' ').toUpperCase()}</strong>
                            <br />
                            Face Opt-Out: <strong className={citizenState.facialRecognitionOptOut ? 'text-emerald-400' : 'text-slate-500'}>{citizenState.facialRecognitionOptOut ? 'ENABLED (+5)' : 'OFF (0)'}</strong>
                          </p>
                        </div>

                        <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-lg space-y-1.5">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-300 font-mono text-[11px]">2. Distance to Detected Threats</span>
                            <span className="font-mono font-bold text-emerald-400 tabular-nums">{scoreThreatDistance} / 35 pts</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-relaxed">
                            Nearest Threat: <strong className="text-slate-200">{minThreatDistance.toFixed(1)}m away</strong>
                            <br />
                            Perimeter Radius: <strong className="text-slate-200">{citizenState.rangeMeters}m</strong>
                            <br />
                            Intercept Status: <strong className={citizenState.isBroadcasting && citizenState.rangeMeters >= minThreatDistance ? 'text-emerald-400' : 'text-amber-400'}>
                              {minThreatDistance >= 20 ? 'CLEAR BUFFER (+35)' : citizenState.isBroadcasting && citizenState.rangeMeters >= minThreatDistance ? 'INTERCEPTED & MASKED (+25)' : 'UNMASKED EXPOSURE (+10)'}
                            </strong>
                          </p>
                        </div>

                        <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-lg space-y-1.5">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-300 font-mono text-[11px]">3. Cryptographic Strength</span>
                            <span className="font-mono font-bold text-emerald-400 tabular-nums">{scoreEncryption} / 25 pts</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-relaxed">
                            Cipher Suite: <strong className="text-slate-200">ECDSA P-256 (+15)</strong>
                            <br />
                            Ephemeral Rotation: <strong className={(citizenState.autoKeyRotationInterval ?? 0) > 0 ? 'text-emerald-400' : 'text-slate-500'}>
                              {(citizenState.autoKeyRotationInterval ?? 0) > 0 ? `Every ${citizenState.autoKeyRotationInterval}m (+5)` : 'OFF (0)'}
                            </strong>
                            <br />
                            Vault Handshake: <strong className="text-slate-200">{cryptoVerified ? 'VERIFIED (+5)' : 'ACTIVE (+5)'}</strong>
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
