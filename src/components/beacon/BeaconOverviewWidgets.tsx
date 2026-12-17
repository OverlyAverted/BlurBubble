import React, { lazy, Suspense, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, Battery, BatteryWarning, Download, Radio } from 'lucide-react';
import { signStructuredAuditDocument } from '../../lib/identityKeyStore';
import { CitizenState, DetectionLog } from '../../types';

const TacticalSignalRadar = lazy(() => import('../TacticalSignalRadar'));
const BatteryPowerAreaChart = lazy(() => import('../BatteryPowerAreaChart'));
const BeaconRssiGauge = lazy(() => import('../BeaconRssiGauge'));
const SignalHistoryAreaChart = lazy(() => import('../SignalHistoryAreaChart'));

interface BeaconOverviewWidgetsProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  logs: DetectionLog[];
  onAddLog?: (log: any) => void;
  onTriggerAlert?: (
    title: string,
    body: string,
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning'
  ) => void;
  enabledWidgetIds: string[];
  widgetViewMode: 'scroll' | 'swipe';
  activeWidgetIndex: number;
  setActiveWidgetIndex: React.Dispatch<React.SetStateAction<number>>;
  handleSwipeDragEnd: (event: any, info: any) => void;
}

export const BeaconOverviewWidgets: React.FC<BeaconOverviewWidgetsProps> = ({
  state,
  onChange,
  logs,
  onAddLog,
  onTriggerAlert,
  enabledWidgetIds,
  widgetViewMode,
  activeWidgetIndex,
  setActiveWidgetIndex,
  handleSwipeDragEnd,
}) => {
  const showSignalHistory = !!state.showSignalHistory;
  const showPrivacyImpactScore = !!state.showPrivacyImpactScore;
  const showSignalMap = !!state.showSignalMap;

  const calculatedScore = useMemo(() => {
    let score = 10;
    const contributors = [];

    if (state.isBroadcasting) {
      score += 30;
      contributors.push({ name: 'RF Signal Broadcasting', value: 30, active: true });
    } else {
      contributors.push({ name: 'RF Signal Broadcasting', value: 30, active: false });
    }

    const rangePoints = Math.min(15, Math.round((state.rangeMeters / 100) * 15));
    if (state.isBroadcasting && rangePoints > 0) {
      score += rangePoints;
      contributors.push({ name: `Shield Radius (${state.rangeMeters}m)`, value: rangePoints, active: true });
    } else {
      contributors.push({ name: 'Shield Radius (>0m)', value: 15, active: false });
    }

    if (state.facialRecognitionOptOut) {
      score += 10;
      contributors.push({ name: 'Biometric Opt-Out Registry', value: 10, active: true });
    } else {
      contributors.push({ name: 'Biometric Opt-Out Registry', value: 10, active: false });
    }

    let privacyLevelPoints = 0;
    let label = 'None';
    if (state.privacyLevel === 'strict_blur') {
      privacyLevelPoints = 15;
      label = 'Strict Blur';
    } else if (state.privacyLevel === 'pixelate') {
      privacyLevelPoints = 12;
      label = 'Mosaic Pixelate';
    } else if (state.privacyLevel === 'emoji') {
      privacyLevelPoints = 10;
      label = 'Dynamic Mask';
    } else if (state.privacyLevel === 'black_bar') {
      privacyLevelPoints = 10;
      label = 'Censorship Bar';
    } else if (state.privacyLevel === 'magic_removal') {
      privacyLevelPoints = 15;
      label = 'Inpainting Eraser';
    }

    if (privacyLevelPoints > 0) {
      score += privacyLevelPoints;
      contributors.push({ name: `Obscuration Mask (${label})`, value: privacyLevelPoints, active: true });
    } else {
      contributors.push({ name: 'Obscuration Mask Active', value: 15, active: false });
    }

    if (state.acousticWatermarkingEnabled) {
      score += 5;
      contributors.push({ name: 'Acoustic Audio Watermarking', value: 5, active: true });
    } else {
      contributors.push({ name: 'Acoustic Audio Watermarking', value: 5, active: false });
    }

    if (state.ultrasonicMicSaturationEnabled) {
      score += 5;
      contributors.push({ name: 'Ultrasonic Mic Saturation', value: 5, active: true });
    } else {
      contributors.push({ name: 'Ultrasonic Mic Saturation', value: 5, active: false });
    }

    if (state.vocalScramblerEnabled) {
      score += 5;
      contributors.push({ name: 'Decentralized Vocal Scrambler', value: 5, active: true });
    } else {
      contributors.push({ name: 'Decentralized Vocal Scrambler', value: 5, active: false });
    }

    if (state.irDisruptionEnabled) {
      score += 5;
      contributors.push({ name: 'Infrared (IR) Jamming', value: 5, active: true });
    } else {
      contributors.push({ name: 'Infrared (IR) Jamming', value: 5, active: false });
    }

    if (state.lidarInterferenceEnabled) {
      score += 5;
      contributors.push({ name: 'LiDAR Spatial Jammer', value: 5, active: true });
    } else {
      contributors.push({ name: 'LiDAR Spatial Jammer', value: 5, active: false });
    }

    if (state.antiLipReadingEnabled) {
      score += 5;
      contributors.push({ name: 'Holographic Lip Masking', value: 5, active: true });
    } else {
      contributors.push({ name: 'Holographic Lip Masking', value: 5, active: false });
    }

    if (state.emergencyPrivacyActive || state.totalLockdownMode) {
      score = 100;
    }

    return { score: Math.min(100, score), contributors };
  }, [state]);

  const signalHistoryData = useMemo(() => {
    const data = [];
    const now = new Date();
    for (let i = 12; i >= 0; i--) {
      const timePoint = new Date(now.getTime() - i * 5 * 60 * 1000);
      const label = `${i === 0 ? 'Now' : `-${i * 5}m`}`;
      const timeMs = timePoint.getTime();
      const waveVal = Math.sin(timeMs / (10 * 60 * 1000));
      const noise = Math.sin(timeMs / (2 * 60 * 1000)) * 0.3 + 0.5;

      let baseIntensity = 5;
      if (state.isBroadcasting) {
        baseIntensity = Math.round(15 + waveVal * 8 + noise * 4);
      } else {
        baseIntensity = Math.round(6 + waveVal * 3 + noise * 2);
      }

      const logBonus = Math.min(10, logs.length);
      const finalIntensity = Math.max(1, baseIntensity + logBonus);

      const finalShielding = state.isBroadcasting
        ? Math.max(85, Math.round(96 + waveVal * 2 + noise))
        : Math.max(0, Math.round(12 + waveVal * 5 + noise * 3));

      data.push({
        time: label,
        timestamp: timePoint.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        intensity: finalIntensity,
        shielding: finalShielding,
      });
    }
    return data;
  }, [state.isBroadcasting, logs.length]);

  const handleExportSignalHistoryAuditReport = async () => {
    try {
      const signedReport = await signStructuredAuditDocument({
        title: 'BLURBUBBLE™ SHIELD SIGNAL HISTORY & COMPLIANCE AUDIT REPORT',
        standard: 'RFC-9402 Decentralized Opt-Out Beacon Standard',
        exportTimestamp: new Date().toISOString(),
        beaconMetadata: {
          anonymousId: state.anonymousId || '0xFE69_DEFAULT',
          shieldStatus: state.isBroadcasting ? 'ACTIVE_BROADCAST' : 'SUSPENDED_STANDBY',
          privacyLevel: state.privacyLevel,
          coverageRangeMeters: state.rangeMeters,
          dataRetentionPref: state.dataRetentionPref || '24h',
        },
        analyticsSummary: {
          maxScanningIntensityUnits: Math.max(...signalHistoryData.map((d) => d.intensity)),
          avgShieldProtectionPercentage: Math.round(
            signalHistoryData.reduce((acc, d) => acc + d.shielding, 0) / signalHistoryData.length
          ),
          totalLogsRecorded: logs.length,
        },
        signalHistoryWaveforms: signalHistoryData,
        activityLogs: logs,
        certifiedBy: 'BlurBubble Decentralized Privacy Shield Core v2.4',
      });

      const jsonStr = JSON.stringify(signedReport, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `blurbubble_signal_history_audit_report_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      if (onAddLog) {
        onAddLog({
          deviceModel: 'SIGNAL_HISTORY_AUDIT_ENGINE',
          action: 'censored',
          shieldApplied: 'SIGNED_JSON_AUDIT_REPORT_EXPORTED',
          distance: state.rangeMeters,
          rotatedId: 'REPORT_' + Math.random().toString(36).substring(2, 8).toUpperCase(),
        });
      }

      if (onTriggerAlert) {
        onTriggerAlert(
          '📜 AUDIT REPORT EXPORTED',
          'Your signed signal history and shield activity logs have been saved as a cryptographically verifiable JSON report.',
          'blocking'
        );
      }
    } catch (e) {
      console.error('Failed to export signal history report:', e);
    }
  };

  return (
    <>
      {/* Privacy Impact Score Gauge Panel */}
      <AnimatePresence>
        {showPrivacyImpactScore &&
          (widgetViewMode === 'scroll' || enabledWidgetIds[activeWidgetIndex] === 'privacy-score') && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: 10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <motion.div
                {...(widgetViewMode === 'swipe'
                  ? {
                      drag: 'x',
                      dragConstraints: { left: 0, right: 0 },
                      dragElastic: 0.2,
                      onDragEnd: handleSwipeDragEnd,
                      className: 'cursor-grab active:cursor-grabbing select-none w-full',
                    }
                  : {})}
              >
                <div
                  id="privacy-impact-score-card"
                  className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md"
                >
                  {/* OS Window Title Bar */}
                  <div className="bg-slate-900 border-b border-slate-850/80 px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1.5 shrink-0">
                        <span
                          onClick={() => onChange({ ...state, showPrivacyImpactScore: false })}
                          className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer"
                          title="Close"
                        />
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                      </div>
                      <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2">
                        Privacy Impact Score Monitor
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onChange({ ...state, showPrivacyImpactScore: false })}
                      className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-1.5 py-0.5 rounded bg-slate-950/65 border border-slate-800"
                      title="Close Window"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Content Wrapper */}
                  <div className="p-6 space-y-5 text-left bg-slate-900/10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/60 pb-3">
                      <div className="space-y-0.5">
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                          <Award className="w-4 h-4 text-emerald-400 animate-pulse" />
                          Spatial Compliance &amp; Privacy Impact Score
                        </h4>
                        <p className="text-[10px] text-slate-400 leading-normal">
                          Dynamic security audit calculating real-time protection efficiency against biometric scanners,
                          acoustic recording arrays, and RF signals.
                        </p>
                      </div>
                      <span className="text-[9px] font-mono font-extrabold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/20 uppercase tracking-widest animate-pulse self-start sm:self-auto">
                        NPU ACTIVE
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                      {/* Left Column: Gauge Dial */}
                      <div className="md:col-span-5 flex flex-col items-center justify-center relative py-2 border-b md:border-b-0 md:border-r border-slate-800/40 md:pr-6">
                        <div className="relative w-44 h-24 flex items-center justify-center overflow-hidden">
                          <svg className="w-full h-full" viewBox="0 0 100 50">
                            <defs>
                              <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#ef4444" />
                                <stop offset="50%" stopColor="#eab308" />
                                <stop offset="100%" stopColor="#10b981" />
                              </linearGradient>
                              <filter id="glow">
                                <feGaussianBlur stdDeviation="1.5" result="coloredBlur" />
                                <feMerge>
                                  <feMergeNode in="coloredBlur" />
                                  <feMergeNode in="SourceGraphic" />
                                </feMerge>
                              </filter>
                            </defs>
                            <path
                              d="M 10 45 A 40 40 0 0 1 90 45"
                              fill="none"
                              stroke="#1e293b"
                              strokeWidth="8"
                              strokeLinecap="round"
                            />
                            <path
                              d="M 10 45 A 40 40 0 0 1 90 45"
                              fill="none"
                              stroke="url(#gaugeGrad)"
                              strokeWidth="8"
                              strokeLinecap="round"
                              strokeDasharray="126"
                              strokeDashoffset={126 - (126 * Math.min(100, Math.max(0, calculatedScore.score))) / 100}
                              className="transition-all duration-1000 ease-out"
                            />
                            <g
                              transform={`rotate(${(calculatedScore.score / 100) * 180 - 90} 50 45)`}
                              className="transition-transform duration-1000 ease-out origin-[50px_45px]"
                            >
                              <line
                                x1="50"
                                y1="45"
                                x2="50"
                                y2="10"
                                stroke="#ffffff"
                                strokeWidth="2"
                                strokeLinecap="round"
                                filter="url(#glow)"
                              />
                              <circle cx="50" cy="45" r="4" fill="#ffffff" />
                            </g>
                          </svg>

                          <div className="absolute bottom-0 inset-x-0 flex flex-col items-center justify-center text-center">
                            <span className="text-3xl font-extrabold text-white font-mono tracking-tighter drop-shadow-[0_0_12px_rgba(16,185,129,0.4)]">
                              {calculatedScore.score}
                            </span>
                            <span className="text-[8px] uppercase tracking-widest font-mono font-bold text-slate-500">
                              {calculatedScore.score >= 80
                                ? '🔒 MAXIMUM'
                                : calculatedScore.score >= 50
                                ? '⚠️ PARTIAL'
                                : '🚨 CRITICAL'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Column: Mitigation Vector Breakdown */}
                      <div className="md:col-span-7 space-y-3">
                        <div className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-500">
                          Active Privacy Countermeasures &amp; Audit
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[160px] overflow-y-auto pr-1">
                          {calculatedScore.contributors.map((contrib, idx) => (
                            <div
                              key={idx}
                              className={`flex items-center justify-between p-2 rounded-xl border text-[10px] font-mono font-medium transition-all duration-300 ${
                                contrib.active
                                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                  : 'bg-slate-950/40 border-slate-900/60 text-slate-600'
                              }`}
                            >
                              <span className="truncate pr-1">{contrib.name}</span>
                              <span className="font-bold shrink-0">{contrib.active ? `+${contrib.value}` : '0'} pts</span>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-start gap-1.5 bg-slate-900/30 border border-slate-850 p-2.5 rounded-xl text-[9px] font-mono text-slate-400 leading-relaxed">
                          <span className="text-emerald-400 shrink-0">💡</span>
                          <p>
                            {calculatedScore.score < 50
                              ? 'Activate the Beacon Signal Broadcaster, select a dynamic obscuration mask, and engage the sound scrambler to achieve full defense status.'
                              : calculatedScore.score < 85
                              ? 'To achieve Maximum Stealth, activate infrared optical jammers, LiDAR countermeasures, or dynamic vocal scrambling in settings.'
                              : 'Optimal shield configurations are fully active. Your local area is hardened against third-party camera and mic tracking.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Signal History Analytics Window */}
      <AnimatePresence>
        {showSignalHistory &&
          (widgetViewMode === 'scroll' || enabledWidgetIds[activeWidgetIndex] === 'signal-history') && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: 10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <motion.div
                {...(widgetViewMode === 'swipe'
                  ? {
                      drag: 'x',
                      dragConstraints: { left: 0, right: 0 },
                      dragElastic: 0.2,
                      onDragEnd: handleSwipeDragEnd,
                      className: 'cursor-grab active:cursor-grabbing select-none w-full',
                    }
                  : {})}
              >
                <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md">
                  {/* OS Window Title Bar */}
                  <div className="bg-slate-900 border-b border-slate-850/80 px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1.5 shrink-0">
                        <span
                          onClick={() => onChange({ ...state, showSignalHistory: false })}
                          className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer"
                          title="Close"
                        />
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                      </div>
                      <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2">
                        Signal History Analytics (Last 60 Minutes)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          state.isBroadcasting ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'
                        }`}
                      ></span>
                      <span>{state.isBroadcasting ? 'MONITORING' : 'SUSPENDED'}</span>
                      <button
                        type="button"
                        onClick={() => onChange({ ...state, showSignalHistory: false })}
                        className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-1.5 py-0.5 rounded bg-slate-950/65 border border-slate-800 ml-1 cursor-pointer"
                        title="Close Window"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* Window Content */}
                  <div className="p-5 space-y-4 bg-slate-900/10 text-left">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800/40 pb-3">
                      <div className="space-y-0.5">
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                          <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                          Spatial RF Waveforms &amp; Opt-Out Forcefield
                        </h4>
                        <p className="text-[10px] text-slate-400 leading-normal max-w-md">
                          Real-time visualization of scanning signals vs. current dynamic BlurBubble™ shield block
                          effectiveness.
                        </p>
                      </div>
                      {/* Right Controls: Mini Stats Pill & Export Button */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                        <div className="bg-slate-950 px-3 py-1.5 border border-slate-800 rounded-xl flex items-center gap-4 text-center">
                          <div>
                            <span className="block text-[8px] uppercase tracking-wider text-slate-500 font-bold font-mono">
                              Max Intensity
                            </span>
                            <span className="text-xs font-bold text-red-400 font-mono">
                              {Math.max(...signalHistoryData.map((d) => d.intensity))} units
                            </span>
                          </div>
                          <div className="border-l border-slate-850 h-5"></div>
                          <div>
                            <span className="block text-[8px] uppercase tracking-wider text-slate-500 font-bold font-mono">
                              Avg Protection
                            </span>
                            <span className="text-xs font-bold text-emerald-400 font-mono">
                              {Math.round(
                                signalHistoryData.reduce((acc, d) => acc + d.shielding, 0) / signalHistoryData.length
                              )}
                              %
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleExportSignalHistoryAuditReport}
                          className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-emerald-300 font-mono text-[10px] font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-[0_0_12px_rgba(16,185,129,0.15)]"
                          title="Export signed JSON audit report of shield history & waveform logs for personal record-keeping"
                        >
                          <Download className="w-3.5 h-3.5 text-emerald-400 animate-bounce" />
                          <span>Export Signed Audit JSON</span>
                        </button>
                      </div>
                    </div>

                    <Suspense
                      fallback={
                        <div className="w-full h-[240px] rounded-xl bg-slate-950/60 border border-slate-800/60 animate-pulse" />
                      }
                    >
                      <SignalHistoryAreaChart data={signalHistoryData} />
                    </Suspense>

                    <div className="pt-2 border-t border-slate-800/60">
                      <p className="text-[9px] text-slate-500 leading-relaxed max-w-xl text-left font-mono">
                        📡 Intensity represents the relative density of nearby active RF scanning packets (cameras,
                        drones, glasses) intercepted by your beacon. Shielding levels confirm localized opt-out
                        compliance performance.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Battery Status Graphical Widget */}
      <AnimatePresence>
        {state.showBatteryWidget !== false &&
          (widgetViewMode === 'scroll' || enabledWidgetIds[activeWidgetIndex] === 'battery-status') && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: 10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <motion.div
                {...(widgetViewMode === 'swipe'
                  ? {
                      drag: 'x',
                      dragConstraints: { left: 0, right: 0 },
                      dragElastic: 0.2,
                      onDragEnd: handleSwipeDragEnd,
                      className: 'cursor-grab active:cursor-grabbing select-none w-full',
                    }
                  : {})}
              >
                <div
                  id="battery-status-overview-card"
                  className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md"
                >
                  {/* OS Window Title Bar */}
                  <div className="bg-slate-900 border-b border-slate-850/80 px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1.5 shrink-0">
                        <span
                          onClick={() => onChange({ ...state, showBatteryWidget: false })}
                          className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer"
                          title="Close"
                        />
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                      </div>
                      <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2">
                        Connected Beacons &amp; Tags Battery Monitor
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onChange({ ...state, showBatteryWidget: false })}
                      className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-1.5 py-0.5 rounded bg-slate-950/65 border border-slate-800"
                      title="Close Window"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Content Wrapper */}
                  <div className="p-6 space-y-5 text-left bg-slate-900/10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/60 pb-3">
                      <div className="space-y-0.5">
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                          <Battery className="w-4 h-4 text-emerald-400 animate-pulse" />
                          Power Cell Status &amp; Signal Optimization Telemetry
                        </h4>
                        <p className="text-[10px] text-slate-400 leading-normal font-sans">
                          Real-time power levels, adaptive BLE transmission throttles, and simulated active battery cell
                          diagnostics.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[9px] font-mono font-extrabold px-2 py-0.5 rounded border uppercase tracking-widest ${
                            state.intelligentBatteryOptimization
                              ? 'text-emerald-400 bg-emerald-950/40 border-emerald-500/20 animate-pulse'
                              : 'text-slate-500 bg-slate-950 border-slate-850'
                          }`}
                        >
                          {state.intelligentBatteryOptimization ? 'OPTIMIZER ON' : 'OPTIMIZER OFF'}
                        </span>
                      </div>
                    </div>

                    {/* Battery Cells Graphical Matrix */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {(state.registeredEntities || []).map((entity) => {
                        const threshold = state.lowBatteryThreshold !== undefined ? state.lowBatteryThreshold : 20;
                        const isLow = entity.batteryPercent <= threshold;
                        const isMedium = entity.batteryPercent <= 50 && entity.batteryPercent > threshold;

                        let statusText = 'NOMINAL';
                        let statusColorClass = 'text-emerald-400 border-emerald-500/20 bg-emerald-950/40';
                        let barColorClass = 'bg-emerald-500';
                        let glowClass = 'shadow-[0_0_10px_rgba(16,185,129,0.3)]';

                        if (isLow) {
                          statusText = 'CRITICAL';
                          statusColorClass = 'text-rose-400 border-rose-500/25 bg-rose-950/40 animate-pulse';
                          barColorClass = 'bg-rose-500 animate-pulse';
                          glowClass = 'shadow-[0_0_15px_rgba(244,63,94,0.4)]';
                        } else if (isMedium) {
                          statusText = 'MODERATE';
                          statusColorClass = 'text-amber-400 border-amber-500/20 bg-amber-950/40';
                          barColorClass = 'bg-amber-400';
                          glowClass = 'shadow-[0_0_10px_rgba(230,140,10,0.2)]';
                        }

                        return (
                          <div
                            key={entity.id}
                            className={`p-4 rounded-xl border bg-slate-950/60 backdrop-blur-sm transition-all duration-300 relative ${
                              entity.isActive ? 'border-emerald-500/30 ring-1 ring-emerald-500/10' : 'border-slate-900/80'
                            }`}
                          >
                            {entity.isActive && (
                              <div className="absolute top-2.5 right-2.5 flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                              </div>
                            )}

                            <div className="space-y-3">
                              {/* Device Name and Type Badge */}
                              <div className="space-y-1 text-left">
                                <div className="flex items-center gap-1.5 w-full">
                                  <input
                                    type="text"
                                    value={entity.name}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      const updated = (state.registeredEntities || []).map((t) =>
                                        t.id === entity.id ? { ...t, name: val } : t
                                      );
                                      onChange({ ...state, registeredEntities: updated });
                                    }}
                                    className="bg-slate-900 border border-slate-800/80 focus:border-emerald-500/40 text-[11px] font-bold text-white px-2 py-1 rounded w-full focus:outline-none transition-all placeholder:text-slate-600 focus:bg-slate-950"
                                    placeholder="Device Name"
                                    title="Directly rename this connected tag"
                                  />
                                  {entity.batteryPercent < 10 && (
                                    <span title="Critical Low Battery Warning (<10%)">
                                      <BatteryWarning className="w-3.5 h-3.5 text-rose-500 animate-pulse shrink-0" />
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[8px] font-mono text-slate-500 uppercase tracking-wider">
                                    {entity.type.replace('_', ' ')}
                                  </span>
                                  <span className={`text-[8px] font-mono font-bold px-1.5 py-0.5 rounded border ${statusColorClass}`}>
                                    {statusText}
                                  </span>
                                </div>
                              </div>

                              {/* Battery graphical cell */}
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-6 rounded border border-slate-750 p-0.5 flex relative bg-slate-900/60 shrink-0">
                                  <div
                                    className={`h-full rounded-sm transition-all duration-500 ${barColorClass} ${glowClass}`}
                                    style={{ width: `${entity.batteryPercent}%` }}
                                  />
                                  <div className="absolute -right-[3px] top-1.5 w-[3px] h-3 bg-slate-750 rounded-r" />
                                </div>

                                <div className="space-y-0.5 text-left">
                                  <span className="text-sm font-extrabold text-white font-mono leading-none">
                                    {entity.batteryPercent}%
                                  </span>
                                  <span className="block text-[8px] font-mono text-slate-400 uppercase tracking-wider">
                                    Remaining
                                  </span>
                                </div>
                              </div>

                              {/* Transmit Power Capping Status */}
                              <div className="text-[9px] font-mono text-slate-500 flex justify-between items-center border-t border-slate-900/60 pt-2.5">
                                <span>Signal Range Cap:</span>
                                <span className={`font-bold ${entity.isActive ? 'text-emerald-400' : 'text-slate-400'}`}>
                                  {entity.isActive
                                    ? state.batterySaverActive
                                      ? '8m (Saver)'
                                      : state.intelligentBatteryOptimization && entity.batteryPercent < 35
                                      ? '10m (Scaled)'
                                      : `${state.rangeMeters || 12}m`
                                    : 'STANDBY'}
                                </span>
                              </div>

                              {/* Interactive Power Calibration Slider */}
                              <div className="space-y-1 mt-2 pt-2 border-t border-slate-900/40 text-left">
                                <div className="flex justify-between items-center text-[8px] text-slate-500 font-mono">
                                  <span>SIMULATE POWER level</span>
                                  <span className="text-slate-300 font-bold">{entity.batteryPercent}%</span>
                                </div>
                                <input
                                  type="range"
                                  min="1"
                                  max="100"
                                  value={entity.batteryPercent}
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value, 10);
                                    const updated = (state.registeredEntities || []).map((t) =>
                                      t.id === entity.id ? { ...t, batteryPercent: val } : t
                                    );

                                    onChange({ ...state, registeredEntities: updated });

                                    const thresholdVal = state.lowBatteryThreshold !== undefined ? state.lowBatteryThreshold : 20;
                                    if (val <= thresholdVal && entity.batteryPercent > thresholdVal) {
                                      if (onTriggerAlert) {
                                        onTriggerAlert(
                                          'Critical Battery Warning',
                                          `Companion hardware '${entity.name}' battery level dropped to ${val}% (Threshold set at ${thresholdVal}%).`,
                                          'battery_warning'
                                        );
                                      }
                                      if (onAddLog) {
                                        onAddLog({
                                          deviceModel: 'BATTERY_TELEMETRY',
                                          action: 'discovered',
                                          shieldApplied: `ALERT DISPATCHED: ${entity.name.toUpperCase()} AT ${val}%`,
                                          distance: 0,
                                          rotatedId: 'BATTERY_CRITICAL',
                                        });
                                      }
                                    }
                                  }}
                                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <Suspense fallback={<div className="h-44 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />}>
                      <BeaconRssiGauge state={state} onChange={onChange} onAddLog={onAddLog} />
                      <BatteryPowerAreaChart state={state} />
                    </Suspense>

                    {/* Interactive Optimization Controller panel */}
                    <div className="p-4 rounded-xl border border-slate-850 bg-slate-950/40 flex flex-col md:flex-row items-center justify-between gap-4">
                      <div className="space-y-1 text-left">
                        <span className="text-[10px] font-extrabold text-white font-mono uppercase tracking-wider block">
                          Intelligent Battery Optimization Engine
                        </span>
                        <p className="text-[10px] text-slate-400 font-sans leading-normal">
                          Scales signal frequency, caps transmission ranges, and enters ultra-sleep intervals as companion
                          device batteries drain.
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const active = !state.intelligentBatteryOptimization;
                            onChange({
                              ...state,
                              intelligentBatteryOptimization: active,
                            });
                            if (onAddLog) {
                              onAddLog({
                                deviceModel: 'BATTERY_TELEMETRY',
                                action: 'censored',
                                shieldApplied: active ? 'BATTERY_OPTIMIZATION_ENABLED' : 'BATTERY_OPTIMIZATION_DISABLED',
                                distance: 0,
                                rotatedId: 'BATT_ENGINE',
                              });
                            }
                          }}
                          className={`px-4 py-1.5 rounded-lg text-[10px] font-bold font-mono border uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                            state.intelligentBatteryOptimization
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-850 hover:text-slate-300'
                          }`}
                        >
                          {state.intelligentBatteryOptimization ? 'Disable Optimizer' : 'Enable Optimizer'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const updated = (state.registeredEntities || []).map((t) => ({ ...t, batteryPercent: 100 }));
                            onChange({ ...state, registeredEntities: updated });
                            if (onAddLog) {
                              onAddLog({
                                deviceModel: 'BATTERY_TELEMETRY',
                                action: 'censored',
                                shieldApplied: 'BEACON_POWER_CELLS_RECHARGED_100',
                                distance: 0,
                                rotatedId: 'BATT_RECHARGE',
                              });
                            }
                          }}
                          className="px-4 py-1.5 rounded-lg text-[10px] font-bold font-mono border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-850 hover:text-white uppercase tracking-wider transition-all duration-200 cursor-pointer"
                        >
                          Recharge All Cells
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
      </AnimatePresence>

      {/* D3 Real-Time Signal Strength Map Widget */}
      <AnimatePresence>
        {showSignalMap &&
          (widgetViewMode === 'scroll' || enabledWidgetIds[activeWidgetIndex] === 'signal-map') && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: 10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden animate-none"
            >
              <motion.div
                {...(widgetViewMode === 'swipe'
                  ? {
                      drag: 'x',
                      dragConstraints: { left: 0, right: 0 },
                      dragElastic: 0.2,
                      onDragEnd: handleSwipeDragEnd,
                      className: 'cursor-grab active:cursor-grabbing select-none w-full',
                    }
                  : {})}
              >
                <Suspense
                  fallback={<div className="h-72 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />}
                >
                  <TacticalSignalRadar variant="beacon" state={state} onChange={onChange} onAddLog={onAddLog} />
                </Suspense>
              </motion.div>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Pagination Indicators & Empty State in Swipe Mode */}
      {widgetViewMode === 'swipe' && enabledWidgetIds.length > 0 && (
        <div className="flex flex-col items-center justify-center gap-2 pt-2 pb-4">
          {enabledWidgetIds.length > 1 && (
            <div className="flex items-center gap-2">
              {enabledWidgetIds.map((widgetId, idx) => {
                const widgetNames: Record<string, string> = {
                  'privacy-score': 'Privacy Impact Score',
                  'signal-history': 'Signal History Analytics',
                  'battery-status': 'Battery Monitor',
                  'signal-map': 'D3 Spatial Map',
                };
                const isActive = idx === activeWidgetIndex;
                return (
                  <button
                    key={widgetId}
                    type="button"
                    onClick={() => setActiveWidgetIndex(idx)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'bg-emerald-400 w-6 shadow-[0_0_8px_rgba(52,211,153,0.6)]'
                        : 'bg-slate-800 hover:bg-slate-700 w-2'
                    }`}
                    title={`Switch to ${widgetNames[widgetId] || widgetId}`}
                  />
                );
              })}
            </div>
          )}
          <p className="text-[10px] text-slate-500 font-mono tracking-wide uppercase">
            ⬅️ SWIPE CARD OR CLICK DOTS TO NAVIGATE WINDOWS ➡️
          </p>
        </div>
      )}
    </>
  );
};
