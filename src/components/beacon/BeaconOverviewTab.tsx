import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award,
  Battery,
  BatteryWarning,
  CheckCircle2,
  ChevronDown,
  Download,
  FileText,
  Mic,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import SimpleCitizenShield from '../SimpleCitizenShield';
import { signStructuredAuditDocument } from '../../lib/identityKeyStore';
import { CitizenState, DetectionLog } from '../../types';
import appLogo from '../../assets/images/app_logo.webp';

const TacticalSignalRadar = lazy(() => import('../TacticalSignalRadar'));
const BatteryPowerAreaChart = lazy(() => import('../BatteryPowerAreaChart'));
const BeaconRssiGauge = lazy(() => import('../BeaconRssiGauge'));
const SignalHistoryAreaChart = lazy(() => import('../SignalHistoryAreaChart'));

interface ThreatIntercept {
  id: string;
  target: string;
  type: string;
  distance: number;
}

interface BeaconOverviewTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  logs: DetectionLog[];
  onAddLog?: (log: any) => void;
  onTriggerAlert?: (
    title: string,
    body: string,
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning'
  ) => void;
  alertsMuted?: boolean;
  onSetAlertsMuted?: (muted: boolean) => void;
  onOpenPassport?: () => void;
  onNavigateToTab: (tab: string) => void;
  showWidgetCustomizer: boolean;
  enabledWidgetIds: string[];
  widgetViewMode: 'scroll' | 'swipe';
  setWidgetViewMode: React.Dispatch<React.SetStateAction<'scroll' | 'swipe'>>;
  activeWidgetIndex: number;
  setActiveWidgetIndex: React.Dispatch<React.SetStateAction<number>>;
  handleSwipeDragEnd: (event: any, info: any) => void;
  activeThreatIntercept: ThreatIntercept | null;
  setActiveThreatIntercept: React.Dispatch<React.SetStateAction<ThreatIntercept | null>>;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

export function BeaconOverviewTab({
  state,
  onChange,
  logs,
  onAddLog,
  onTriggerAlert,
  alertsMuted,
  onSetAlertsMuted,
  onOpenPassport,
  onNavigateToTab,
  showWidgetCustomizer,
  enabledWidgetIds,
  widgetViewMode,
  setWidgetViewMode,
  activeWidgetIndex,
  setActiveWidgetIndex,
  handleSwipeDragEnd,
  activeThreatIntercept,
  setActiveThreatIntercept,
  playLocalSoundTest,
}: BeaconOverviewTabProps) {
  const showSignalHistory = !!state.showSignalHistory;
  const showPrivacyImpactScore = !!state.showPrivacyImpactScore;
  const showSignalMap = !!state.showSignalMap;

  const [activeShieldDropdown, setActiveShieldDropdown] = useState<
    'none' | 'obfuscation' | 'range' | 'toggles' | 'presets'
  >('none');
  const [isShieldReinforced, setIsShieldReinforced] = useState(false);

  // Central Logo Press & Hold and Tap Interaction States
  const [isHoldingLogo, setIsHoldingLogo] = useState(false);
  const [logoHoldProgress, setLogoHoldProgress] = useState(0); // 0 to 1
  const logoHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logoHoldIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (logoHoldTimerRef.current) clearTimeout(logoHoldTimerRef.current);
      if (logoHoldIntervalRef.current) clearInterval(logoHoldIntervalRef.current);
    };
  }, []);

  const handleLogoPointerDown = (_e: React.PointerEvent) => {
    // If shield is off, quick tap to turn ON immediately
    if (!state.isBroadcasting) {
      onChange({ ...state, isBroadcasting: true });
      playLocalSoundTest('sonar_chime', 80);
      if (onAddLog) {
        onAddLog({
          deviceModel: 'SHIELD_BEACON_CONTROLLER',
          action: 'activated',
          shieldApplied: 'SHIELD BROADCAST ACTIVE',
          distance: 0,
          rotatedId: 'MANUAL_QUICK_TAP',
        });
      }
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([100]);
      }
      return;
    }

    // If shield is on, must press and hold to turn OFF
    setIsHoldingLogo(true);
    setLogoHoldProgress(0);

    const holdDuration = 1000; // 1 second press-and-hold requirement
    const intervalStep = 50;
    let elapsed = 0;

    if (logoHoldTimerRef.current) clearTimeout(logoHoldTimerRef.current);
    if (logoHoldIntervalRef.current) clearInterval(logoHoldIntervalRef.current);

    logoHoldIntervalRef.current = setInterval(() => {
      elapsed += intervalStep;
      const progress = Math.min(elapsed / holdDuration, 1);
      setLogoHoldProgress(progress);

      if (typeof navigator !== 'undefined' && navigator.vibrate && elapsed % 200 === 0 && progress < 1) {
        navigator.vibrate([30]);
      }
    }, intervalStep);

    logoHoldTimerRef.current = setTimeout(() => {
      if (logoHoldIntervalRef.current) clearInterval(logoHoldIntervalRef.current);
      setIsHoldingLogo(false);
      setLogoHoldProgress(0);

      onChange({ ...state, isBroadcasting: false });
      playLocalSoundTest('tactical_click', 80);
      if (onAddLog) {
        onAddLog({
          deviceModel: 'SHIELD_BEACON_CONTROLLER',
          action: 'deactivated',
          shieldApplied: 'SHIELD BROADCAST SILENT',
          distance: 0,
          rotatedId: 'MANUAL_PRESS_HOLD',
        });
      }

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
      }
    }, holdDuration);
  };

  const handleLogoPointerUpOrLeave = () => {
    if (logoHoldTimerRef.current) clearTimeout(logoHoldTimerRef.current);
    if (logoHoldIntervalRef.current) clearInterval(logoHoldIntervalRef.current);

    if (isHoldingLogo && state.isBroadcasting && logoHoldProgress < 1) {
      playLocalSoundTest('tactical_click', 40);
    }

    setIsHoldingLogo(false);
    setLogoHoldProgress(0);
  };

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
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Mode Switch Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between p-2 bg-slate-900/90 border border-slate-800 rounded-2xl gap-2.5 sm:gap-3 shadow-lg">
        <div className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 w-full lg:w-auto">
          <button
            type="button"
            onClick={() => onChange({ ...state, interfaceMode: 'simple' })}
            className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-bold transition cursor-pointer text-center leading-tight ${
              (state.interfaceMode || 'simple') === 'simple'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)] font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="shrink-0">🌱</span>
            <span>Simple Citizen Mode</span>
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...state, interfaceMode: 'tactical' })}
            className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-bold transition cursor-pointer text-center leading-tight ${
              state.interfaceMode === 'tactical'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)] font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="shrink-0">⚡</span>
            <span>Tactical Pro Mode</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 w-full lg:w-auto px-1 sm:px-2">
          <span className="text-[10px] font-mono text-slate-400 leading-snug">
            {(state.interfaceMode || 'simple') === 'simple'
              ? 'Streamlined essentials & 1-click presets'
              : 'Full RF telemetry, D3 gauges & hex registers'}
          </span>
          {state.interfaceMode === 'tactical' && onOpenPassport && (
            <button
              type="button"
              onClick={onOpenPassport}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 transition cursor-pointer whitespace-nowrap"
            >
              <Award className="w-3 h-3 text-emerald-400" />
              <span>Passport</span>
            </button>
          )}
        </div>
      </div>

      {(state.interfaceMode || 'simple') === 'simple' ? (
        <SimpleCitizenShield
          state={state}
          onChange={onChange}
          onAddLog={onAddLog}
          onTriggerAlert={onTriggerAlert}
          alertsMuted={alertsMuted}
          onSetAlertsMuted={onSetAlertsMuted}
          onOpenPassport={onOpenPassport}
          onSwitchToProMode={() => onChange({ ...state, interfaceMode: 'tactical' })}
          onNavigateToTab={onNavigateToTab}
        />
      ) : (
        <>
          {/* Active Threat Intercept Banner */}
          <AnimatePresence>
            {activeThreatIntercept && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div
                  className={`p-4 rounded-xl border flex flex-col md:flex-row items-center justify-between gap-3 text-xs transition duration-300 ${
                    isShieldReinforced
                      ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                      : 'bg-red-500/10 border-red-500 text-red-400 animate-pulse'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${isShieldReinforced ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <p className="font-bold uppercase tracking-wider">
                        {isShieldReinforced ? '🔒 PERIMETER DEFENSES REINFORCED' : '⚠️ SPATIAL THREAT INTERCEPTED'}
                      </p>
                      <p className="text-slate-400 font-sans mt-0.5 leading-normal text-[11px]">
                        {isShieldReinforced
                          ? `Active phase shield overload activated! Nearby ${activeThreatIntercept.target} successfully blinded.`
                          : `Targeted facial-recognition scan from nearby ${activeThreatIntercept.target} at ${activeThreatIntercept.distance}m.`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                    {!isShieldReinforced ? (
                      <button
                        type="button"
                        onClick={() => {
                          setIsShieldReinforced(true);
                          if (onAddLog) {
                            onAddLog({
                              deviceModel: activeThreatIntercept.target,
                              action: 'deflected',
                              shieldApplied: 'DEFENSIVE_SHIELD_OVERLOAD_EMERALD_REINFORCE',
                              distance: activeThreatIntercept.distance,
                              rotatedId: '0x' + Math.floor(Math.random() * 16777215).toString(16).toUpperCase(),
                            });
                          }
                          setTimeout(() => {
                            setIsShieldReinforced(false);
                            setActiveThreatIntercept(null);
                          }, 5000);
                        }}
                        className="px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white font-bold rounded-lg transition uppercase tracking-wider text-[10px] cursor-pointer shadow-md shadow-red-500/15"
                      >
                        REINFORCE SHIELD
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono text-emerald-400 font-bold tracking-widest bg-emerald-950 px-2 py-1 rounded border border-emerald-500/30">
                        SHIELD POWER: 150%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveThreatIntercept(null)}
                      className="p-1 text-slate-500 hover:text-slate-300 rounded cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Comprehensive Central Privacy Shield Widget */}
          <div className="p-4 sm:p-6 rounded-2xl bg-slate-950/70 border border-slate-800/80 shadow-2xl backdrop-blur-sm space-y-6">
            {/* Top Status & Telemetry Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900 pb-4">
              <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 bg-slate-900 px-3 py-1.5 rounded-2xl sm:rounded-full border border-slate-850 text-[10px] font-mono max-w-full">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${state.isBroadcasting ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'}`}
                  ></span>
                  <span className="text-slate-400 font-bold uppercase shrink-0">Shield Status:</span>
                  <span className={`break-words ${state.isBroadcasting ? 'text-emerald-400 font-bold' : 'text-slate-500 font-semibold'}`}>
                    {state.isBroadcasting ? 'TRANSMITTING • ENCRYPTED' : 'STANDBY • SILENT'}
                  </span>
                </div>

                <div className="hidden sm:flex items-center gap-1.5 bg-slate-900/60 px-3 py-1.5 rounded-full border border-slate-850 text-[10px] font-mono text-slate-400">
                  <span className="text-slate-500">BEACON ID:</span>
                  <span className="text-slate-200 font-bold">{state.anonymousId || '0xA8F9E13C'}</span>
                </div>
              </div>

              {/* Quick Power Toggle Button */}
              <button
                type="button"
                onClick={() => {
                  const next = !state.isBroadcasting;
                  onChange({ ...state, isBroadcasting: next });
                  playLocalSoundTest('tactical_click', 50);
                  if (onAddLog) {
                    onAddLog({
                      deviceModel: 'Privacy Beacon',
                      action: next ? 'deflected' : 'detected',
                      shieldApplied: next ? 'SHIELD_ACTIVATED' : 'SHIELD_SILENCED',
                      distance: state.rangeMeters || 12,
                      rotatedId: state.anonymousId || '0xA8F9',
                    });
                  }
                }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition border cursor-pointer ${
                  state.isBroadcasting
                    ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/30'
                    : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{state.isBroadcasting ? 'Silence Beacon' : 'Activate Shield'}</span>
              </button>
            </div>

            {/* Central Interactive Shield Emblem */}
            <div className="flex flex-col items-center text-center space-y-4 py-2">
              <div className="relative">
                <button
                  type="button"
                  id="central-privacy-shield-beacon"
                  onPointerDown={handleLogoPointerDown}
                  onPointerUp={handleLogoPointerUpOrLeave}
                  onPointerLeave={handleLogoPointerUpOrLeave}
                  className="relative block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 cursor-pointer group"
                  title={
                    state.isBroadcasting
                      ? 'Privacy Shield is ACTIVE • Press and Hold to Deactivate'
                      : 'Privacy Shield is SILENT • Quick Tap to Activate'
                  }
                >
                  {/* Glowing Shield Ring & Radiating Radar Ripples when broadcasting */}
                  {state.isBroadcasting ? (
                    <>
                      <div className="absolute inset-0 rounded-full bg-emerald-500/20 blur-xl animate-pulse"></div>
                      <div
                        className="absolute -inset-4 rounded-full border border-emerald-500/35 animate-ping opacity-75"
                        style={{ animationDuration: '3s' }}
                      ></div>
                      <div
                        className="absolute -inset-8 rounded-full border border-emerald-400/20 animate-ping opacity-50"
                        style={{ animationDuration: '3s', animationDelay: '1.2s' }}
                      ></div>
                    </>
                  ) : (
                    <div className="absolute inset-0 rounded-full bg-slate-800/10 blur-xl"></div>
                  )}

                  {/* Circular Hold Progress Ring Overlay */}
                  {isHoldingLogo && (
                    <svg className="absolute inset-0 w-28 h-28 z-20 -rotate-90 pointer-events-none scale-105">
                      <circle cx="56" cy="56" r="52" fill="transparent" stroke="rgba(244, 63, 94, 0.2)" strokeWidth="4" />
                      <circle
                        cx="56"
                        cy="56"
                        r="52"
                        fill="transparent"
                        stroke="#f43f5e"
                        strokeWidth="4"
                        strokeDasharray={2 * Math.PI * 52}
                        strokeDashoffset={2 * Math.PI * 52 * (1 - logoHoldProgress)}
                        className="transition-all duration-75"
                      />
                    </svg>
                  )}

                  <div
                    className={`w-28 h-28 rounded-full border-2 p-1.5 overflow-hidden relative z-10 transition-all duration-300 ${
                      state.isBroadcasting
                        ? isHoldingLogo
                          ? 'border-rose-500 bg-rose-950/20 shadow-[0_0_25px_rgba(244,63,94,0.5)] scale-95'
                          : 'border-emerald-500 bg-emerald-950/20 shadow-[0_0_25px_rgba(16,185,129,0.4)] scale-105 group-hover:scale-110'
                        : 'border-slate-800 bg-slate-900 scale-100 group-hover:scale-105 group-hover:border-emerald-500/50 group-hover:shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                    }`}
                  >
                    <img
                      src={appLogo}
                      alt="Privacy Beacon Logo"
                      className={`w-full h-full rounded-full object-cover transition-transform duration-500 ${
                        state.isBroadcasting && !isHoldingLogo ? 'scale-105 animate-pulse' : 'scale-100'
                      }`}
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  {/* Overlapping Broadcasting Radio Badge */}
                  <div
                    className={`absolute -bottom-1 -right-1 z-20 p-2 rounded-full border-2 border-slate-950 transition-all duration-300 ${
                      state.isBroadcasting
                        ? 'bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.8)] animate-bounce'
                        : 'bg-slate-800 text-slate-500 shadow-none'
                    }`}
                  >
                    <Radio className={`w-4 h-4 ${state.isBroadcasting && !isHoldingLogo ? 'animate-pulse' : ''}`} />
                  </div>
                </button>
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-black text-white tracking-tight">
                  {state.isBroadcasting ? 'Privacy Shield Active' : 'Privacy Shield Standby'}
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  {state.isBroadcasting
                    ? 'Broadcasting encrypted opt-out telemetry (RFC-9402). Nearby smart glasses, AI cameras, and acoustic pods are forbidden from capturing or storing your identity.'
                    : 'Beacon is in low-power standby mode. Tap the emblem or click Activate to broadcast localized privacy protection.'}
                </p>

                {/* Dynamic Gesture Hint */}
                <div className="pt-1 h-5 flex items-center justify-center">
                  {isHoldingLogo ? (
                    <span className="text-[10px] font-bold text-rose-400 tracking-wider animate-pulse font-mono uppercase">
                      Silencing Shield... {Math.round(logoHoldProgress * 100)}%
                    </span>
                  ) : state.isBroadcasting ? (
                    <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
                      Press &amp; Hold Emblem to Deactivate
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono font-bold text-emerald-400/90 tracking-wider uppercase animate-pulse">
                      Tap Emblem to Activate Shield
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Tactical Dropdown Controls Bar & Toggles Menu */}
            <div className="pt-2 border-t border-slate-900/90 space-y-3">
              {/* Dropdown Action Buttons Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {/* 1. Visual Obfuscation Dropdown Trigger */}
                <button
                  type="button"
                  id="dropdown-trigger-obfuscation"
                  onClick={() => {
                    setActiveShieldDropdown(activeShieldDropdown === 'obfuscation' ? 'none' : 'obfuscation');
                    playLocalSoundTest('tactical_click', 50);
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                    activeShieldDropdown === 'obfuscation'
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-white shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                      : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">
                        Visual Mode
                      </span>
                      <span className="text-xs font-bold text-white truncate block capitalize">
                        {state.privacyLevel === 'strict_blur' && '🛡️ Strict Blur'}
                        {state.privacyLevel === 'magic_removal' && '🪄 Magic Removal'}
                        {state.privacyLevel === 'pixelate' && '🔲 Pixelate'}
                        {state.privacyLevel === 'black_bar' && '⬛ Black Bar'}
                        {state.privacyLevel === 'emoji' && '😊 Emoji Mask'}
                        {state.privacyLevel === 'custom_avatar' && '🎭 Custom Avatar'}
                        {(!state.privacyLevel || state.privacyLevel === 'none') && '🛡️ Strict Blur'}
                      </span>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      activeShieldDropdown === 'obfuscation' ? 'rotate-180 text-emerald-400' : ''
                    }`}
                  />
                </button>

                {/* 2. Broadcast Range Dropdown Trigger */}
                <button
                  type="button"
                  id="dropdown-trigger-range"
                  onClick={() => {
                    setActiveShieldDropdown(activeShieldDropdown === 'range' ? 'none' : 'range');
                    playLocalSoundTest('tactical_click', 50);
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                    activeShieldDropdown === 'range'
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-white shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                      : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                      <Radio className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">
                        Shield Radius
                      </span>
                      <span className="text-xs font-bold text-white truncate block font-mono">
                        {state.rangeMeters || 12}m (~{Math.round((state.rangeMeters || 12) * 3.28)} ft)
                      </span>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      activeShieldDropdown === 'range' ? 'rotate-180 text-emerald-400' : ''
                    }`}
                  />
                </button>

                {/* 3. Defenses & Toggles Dropdown Trigger */}
                <button
                  type="button"
                  id="dropdown-trigger-toggles"
                  onClick={() => {
                    setActiveShieldDropdown(activeShieldDropdown === 'toggles' ? 'none' : 'toggles');
                    playLocalSoundTest('tactical_click', 50);
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                    activeShieldDropdown === 'toggles'
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-white shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                      : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                      <Sliders className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">
                        Defenses &amp; Toggles
                      </span>
                      <span className="text-xs font-bold text-white truncate block">
                        {[
                          state.vocalScramblerEnabled,
                          state.facialRecognitionOptOut,
                          state.acousticWatermarkingEnabled,
                          state.targetedShieldingEnabled,
                        ].filter(Boolean).length}{' '}
                        Active Modules
                      </span>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      activeShieldDropdown === 'toggles' ? 'rotate-180 text-emerald-400' : ''
                    }`}
                  />
                </button>

                {/* 4. Quick Defense Presets Trigger */}
                <button
                  type="button"
                  id="dropdown-trigger-presets"
                  onClick={() => {
                    setActiveShieldDropdown(activeShieldDropdown === 'presets' ? 'none' : 'presets');
                    playLocalSoundTest('tactical_click', 50);
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                    activeShieldDropdown === 'presets'
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-white shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                      : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">
                        Defense Presets
                      </span>
                      <span className="text-xs font-bold text-white truncate block">Max Cloak, Transit, Office</span>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      activeShieldDropdown === 'presets' ? 'rotate-180 text-emerald-400' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Active Dropdown Popover Menus */}
              <AnimatePresence>
                {activeShieldDropdown !== 'none' && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                    className="p-4 rounded-2xl bg-slate-950/95 border border-slate-800 shadow-2xl backdrop-blur-xl space-y-3"
                  >
                    {/* Visual Obfuscation Menu */}
                    {activeShieldDropdown === 'obfuscation' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                          <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                            Visual Obfuscation &amp; Camera Masking Mode
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveShieldDropdown('none')}
                            className="text-[11px] font-mono text-slate-500 hover:text-slate-300 cursor-pointer"
                          >
                            Close ✕
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                          {[
                            { id: 'strict_blur', label: 'Strict Blur', icon: '🛡️', desc: 'Gaussian facial & biometric blur' },
                            { id: 'magic_removal', label: 'Magic Removal', icon: '🪄', desc: 'AI content-aware inpainting erase' },
                            { id: 'pixelate', label: 'Pixelate', icon: '🔲', desc: 'Digital 8-bit mosaic censorship' },
                            { id: 'black_bar', label: 'Black Bar', icon: '⬛', desc: 'High-contrast eye censorship strip' },
                            { id: 'emoji', label: 'Emoji Mask', icon: '😊', desc: 'Dynamic friendly emoji replacement' },
                            { id: 'custom_avatar', label: 'Synthetic Avatar', icon: '🎭', desc: 'Procedural 3D avatar disguise' },
                          ].map((lvl) => {
                            const isActive = (state.privacyLevel || 'strict_blur') === lvl.id;
                            return (
                              <button
                                key={lvl.id}
                                type="button"
                                onClick={() => {
                                  onChange({ ...state, privacyLevel: lvl.id as any });
                                  playLocalSoundTest('tactical_click', 50);
                                  setActiveShieldDropdown('none');
                                }}
                                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                                  isActive
                                    ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.25)] font-bold'
                                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 hover:bg-slate-900'
                                }`}
                              >
                                <div className="flex items-start gap-2.5">
                                  <span className="text-xl shrink-0 select-none">{lvl.icon}</span>
                                  <div>
                                    <span className="text-xs font-bold block text-white">{lvl.label}</span>
                                    <span className="text-[10px] text-slate-400 block mt-0.5 leading-snug">{lvl.desc}</span>
                                  </div>
                                </div>
                                {isActive && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Shield Broadcast Range Menu */}
                    {activeShieldDropdown === 'range' && (
                      <div className="space-y-3.5">
                        <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                          <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                            <Radio className="w-3.5 h-3.5 text-emerald-400" />
                            Shield Broadcast Range &amp; Transmission Radius
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveShieldDropdown('none')}
                            className="text-[11px] font-mono text-slate-500 hover:text-slate-300 cursor-pointer"
                          >
                            Close ✕
                          </button>
                        </div>

                        {/* Range Presets */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                          {[
                            { meters: 5, label: '5m Pocket', desc: 'Personal Bluetooth aura' },
                            { meters: 10, label: '10m Bubble', desc: 'Walking perimeter' },
                            { meters: 12, label: '12m Room', desc: 'Standard indoor zone' },
                            { meters: 25, label: '25m Perimeter', desc: 'Crowded conference' },
                            { meters: 50, label: '50m Max', desc: 'High-power long range' },
                          ].map((preset) => {
                            const isActive = (state.rangeMeters || 12) === preset.meters;
                            return (
                              <button
                                key={preset.meters}
                                type="button"
                                onClick={() => {
                                  onChange({ ...state, rangeMeters: preset.meters });
                                  playLocalSoundTest('tactical_click', 50);
                                }}
                                className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-center ${
                                  isActive
                                    ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.2)] font-bold'
                                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                                }`}
                              >
                                <span className="text-xs font-mono font-bold">{preset.label}</span>
                                <span className="text-[9px] text-slate-500 block truncate mt-0.5">{preset.desc}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Continuous Precision Slider */}
                        <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-850 space-y-2">
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-slate-400">Continuous Precision Slider:</span>
                            <span className="text-emerald-400 font-bold bg-slate-950 px-2.5 py-0.5 rounded border border-slate-800">
                              {state.rangeMeters || 12} Meters ({Math.round((state.rangeMeters || 12) * 3.28)} feet)
                            </span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="50"
                            step="1"
                            value={state.rangeMeters || 12}
                            onChange={(e) => {
                              const val = parseInt(e.target.value);
                              onChange({ ...state, rangeMeters: val });
                            }}
                            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                          />
                          <div className="flex justify-between text-[10px] font-mono text-slate-500">
                            <span>1m (Pocket)</span>
                            <span>25m (Medium)</span>
                            <span>50m (Max Range)</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Defenses & Toggles Menu */}
                    {activeShieldDropdown === 'toggles' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                          <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                            <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                            Active Privacy Defenses &amp; Signal Toggles
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveShieldDropdown('none')}
                            className="text-[11px] font-mono text-slate-500 hover:text-slate-300 cursor-pointer"
                          >
                            Done ✓
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {/* Vocal Scrambler */}
                          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                            <div>
                              <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                                <Mic className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Vocal Scrambler</span>
                              </div>
                              <span className="text-[10px] text-slate-400 block mt-0.5">
                                Micro-shift harmonics against voice biometrics
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onChange({ ...state, vocalScramblerEnabled: !state.vocalScramblerEnabled });
                                playLocalSoundTest('tactical_click', 50);
                              }}
                              className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer border ${
                                state.vocalScramblerEnabled
                                  ? 'bg-emerald-500 border-emerald-400'
                                  : 'bg-slate-800 border-slate-700'
                              }`}
                            >
                              <div
                                className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                                  state.vocalScramblerEnabled ? 'translate-x-5' : 'translate-x-0'
                                }`}
                              />
                            </button>
                          </div>

                          {/* Face Opt-Out */}
                          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                            <div>
                              <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                                <ShieldAlert className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Facial Opt-Out (RFC-9402)</span>
                              </div>
                              <span className="text-[10px] text-slate-400 block mt-0.5">
                                Opt out of AI facial vision &amp; smart glasses
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onChange({ ...state, facialRecognitionOptOut: !state.facialRecognitionOptOut });
                                playLocalSoundTest('tactical_click', 50);
                              }}
                              className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer border ${
                                state.facialRecognitionOptOut
                                  ? 'bg-emerald-500 border-emerald-400'
                                  : 'bg-slate-800 border-slate-700'
                              }`}
                            >
                              <div
                                className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                                  state.facialRecognitionOptOut ? 'translate-x-5' : 'translate-x-0'
                                }`}
                              />
                            </button>
                          </div>

                          {/* Acoustic Watermark */}
                          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-850 flex items-center justify-between">
                            <div>
                              <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Acoustic Watermark</span>
                              </div>
                              <span className="text-[10px] text-slate-400 block mt-0.5">
                                Embed ultrasonic non-consent token
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onChange({ ...state, acousticWatermarkingEnabled: !state.acousticWatermarkingEnabled });
                                playLocalSoundTest('tactical_click', 50);
                              }}
                              className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer border ${
                                state.acousticWatermarkingEnabled
                                  ? 'bg-emerald-500 border-emerald-400'
                                  : 'bg-slate-800 border-slate-700'
                              }`}
                            >
                              <div
                                className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                                  state.acousticWatermarkingEnabled ? 'translate-x-5' : 'translate-x-0'
                                }`}
                              />
                            </button>
                          </div>

                          {/* Targeted Audio Shielding */}
                          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-850 flex items-center justify-between">
                            <div>
                              <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                                <Zap className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Targeted Vocal Shield</span>
                              </div>
                              <span className="text-[10px] text-slate-400 block mt-0.5">
                                Shields purely your personal vocal tract
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onChange({ ...state, targetedShieldingEnabled: !state.targetedShieldingEnabled });
                                playLocalSoundTest('tactical_click', 50);
                              }}
                              className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer border ${
                                state.targetedShieldingEnabled
                                  ? 'bg-emerald-500 border-emerald-400'
                                  : 'bg-slate-800 border-slate-700'
                              }`}
                            >
                              <div
                                className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                                  state.targetedShieldingEnabled ? 'translate-x-5' : 'translate-x-0'
                                }`}
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Defense Presets Menu */}
                    {activeShieldDropdown === 'presets' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                          <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                            <Zap className="w-3.5 h-3.5 text-emerald-400" />
                            1-Click Defense Profiles &amp; Tactical Presets
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveShieldDropdown('none')}
                            className="text-[11px] font-mono text-slate-500 hover:text-slate-300 cursor-pointer"
                          >
                            Close ✕
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                          {[
                            {
                              id: 'max_cloak',
                              title: '⚡ Max Cloak',
                              badge: '50m Range',
                              desc: 'Strict Blur + Vocal Scrambler + Acoustic Tone + 50m power',
                              apply: () =>
                                onChange({
                                  ...state,
                                  isBroadcasting: true,
                                  privacyLevel: 'strict_blur',
                                  rangeMeters: 50,
                                  vocalScramblerEnabled: true,
                                  facialRecognitionOptOut: true,
                                  acousticWatermarkingEnabled: true,
                                  ultrasonicMicSaturationEnabled: true,
                                }),
                            },
                            {
                              id: 'transit',
                              title: '🚌 Public Transit',
                              badge: '15m Range',
                              desc: 'Magic Removal + Face Opt-Out + Vocal Scrambler',
                              apply: () =>
                                onChange({
                                  ...state,
                                  isBroadcasting: true,
                                  privacyLevel: 'magic_removal',
                                  rangeMeters: 15,
                                  vocalScramblerEnabled: true,
                                  facialRecognitionOptOut: true,
                                }),
                            },
                            {
                              id: 'office',
                              title: '🏢 Office Meeting',
                              badge: '8m Range',
                              desc: 'Pixelate + Targeted Vocal Shield + Silent beacon',
                              apply: () =>
                                onChange({
                                  ...state,
                                  isBroadcasting: true,
                                  privacyLevel: 'pixelate',
                                  rangeMeters: 8,
                                  targetedShieldingEnabled: true,
                                }),
                            },
                            {
                              id: 'cafe',
                              title: '☕ Quiet Café',
                              badge: '5m Range',
                              desc: 'Emoji Mask + Low-power 5m pocket aura',
                              apply: () =>
                                onChange({
                                  ...state,
                                  isBroadcasting: true,
                                  privacyLevel: 'emoji',
                                  rangeMeters: 5,
                                  facialRecognitionOptOut: true,
                                }),
                            },
                          ].map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                p.apply();
                                playLocalSoundTest('tactical_click', 50);
                                setActiveShieldDropdown('none');
                              }}
                              className="p-3 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/50 text-left transition cursor-pointer space-y-1 group"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">
                                  {p.title}
                                </span>
                                <span className="text-[9px] font-mono bg-slate-950 text-emerald-400 px-1.5 py-0.5 rounded border border-slate-800">
                                  {p.badge}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-snug">{p.desc}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Dashboard Widgets Customizer Panel (Collapsible) */}
            {showWidgetCustomizer && (
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 animate-fadeIn">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-mono font-bold text-white uppercase">
                      Choose Optional Dashboard Widgets
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 font-mono">{enabledWidgetIds.length} widgets enabled</span>
                    {enabledWidgetIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...state,
                            showPrivacyImpactScore: false,
                            showSignalHistory: false,
                            showBatteryWidget: false,
                            showSignalMap: false,
                          })
                        }
                        className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 transition cursor-pointer"
                      >
                        Close All ✕
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {[
                    {
                      id: 'score',
                      label: 'Privacy Impact Score',
                      desc: 'Live numerical defense rating gauge',
                      checked: !!state.showPrivacyImpactScore,
                      toggle: () => onChange({ ...state, showPrivacyImpactScore: !state.showPrivacyImpactScore }),
                    },
                    {
                      id: 'history',
                      label: 'Signal Broadcast History',
                      desc: 'Telemetry trend chart',
                      checked: !!state.showSignalHistory,
                      toggle: () => onChange({ ...state, showSignalHistory: !state.showSignalHistory }),
                    },
                    {
                      id: 'battery',
                      label: 'Hardware Battery & Health',
                      desc: 'Beacon power meter & battery saver',
                      checked: !!state.showBatteryWidget,
                      toggle: () => onChange({ ...state, showBatteryWidget: !state.showBatteryWidget }),
                    },
                    {
                      id: 'map',
                      label: 'Spatial D3 Signal Map',
                      desc: 'Interactive canvas radar radius',
                      checked: !!state.showSignalMap,
                      toggle: () => onChange({ ...state, showSignalMap: !state.showSignalMap }),
                    },
                  ].map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={w.toggle}
                      className={`p-3 rounded-lg border text-left transition flex items-start justify-between gap-2 cursor-pointer ${
                        w.checked
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-white'
                          : 'bg-slate-950/60 border-slate-850 text-slate-400 hover:border-slate-800'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-bold block">{w.label}</span>
                        <span className="text-[9px] text-slate-500 block mt-0.5">{w.desc}</span>
                      </div>
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] shrink-0 mt-0.5 ${
                          w.checked ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-black' : 'border-slate-700 bg-slate-900'
                        }`}
                      >
                        {w.checked ? '✓' : ''}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Widget Layout & Swipe Deck Controller */}
          {enabledWidgetIds.length > 0 && (
            <div className="bg-slate-950 border border-slate-900 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  {widgetViewMode === 'swipe' ? <span className="text-sm">🎴</span> : <span className="text-sm">📜</span>}
                </div>
                <div className="text-left">
                  <span className="text-[10px] font-extrabold text-slate-400 font-mono tracking-wider uppercase block">
                    Dashboard Widget Display Mode
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {widgetViewMode === 'swipe'
                      ? `Swipable Deck active: swipe horizontally or click arrows to switch (Card ${
                          enabledWidgetIds.length ? activeWidgetIndex + 1 : 0
                        } of ${enabledWidgetIds.length})`
                      : 'Continuous Scroll active: all selected widgets are displayed in a continuous list'}
                  </span>
                </div>
              </div>

              {/* Switcher & Swipe Controls */}
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                {widgetViewMode === 'swipe' && enabledWidgetIds.length > 1 && (
                  <div className="flex items-center gap-1.5 mr-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveWidgetIndex((prev) => (prev - 1 + enabledWidgetIds.length) % enabledWidgetIds.length)
                      }
                      className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/30 flex items-center justify-center transition text-xs font-bold cursor-pointer"
                      title="Previous Card"
                    >
                      ⟨
                    </button>
                    <span className="text-[10px] font-mono font-bold text-slate-400 min-w-[2.5rem] text-center bg-slate-900/60 px-1.5 py-0.5 rounded border border-slate-800">
                      {activeWidgetIndex + 1} / {enabledWidgetIds.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveWidgetIndex((prev) => (prev + 1) % enabledWidgetIds.length)}
                      className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/30 flex items-center justify-center transition text-xs font-bold cursor-pointer"
                      title="Next Card"
                    >
                      ⟩
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-850">
                  <button
                    type="button"
                    onClick={() => setWidgetViewMode('swipe')}
                    className={`px-3 py-1 rounded text-[9px] font-mono font-extrabold tracking-wider uppercase transition cursor-pointer ${
                      widgetViewMode === 'swipe'
                        ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    🎴 Swipe Deck
                  </button>
                  <button
                    type="button"
                    onClick={() => setWidgetViewMode('scroll')}
                    className={`px-3 py-1 rounded text-[9px] font-mono font-extrabold tracking-wider uppercase transition cursor-pointer ${
                      widgetViewMode === 'scroll'
                        ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    📜 Scroll
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...state,
                      showPrivacyImpactScore: false,
                      showSignalHistory: false,
                      showBatteryWidget: false,
                      showSignalMap: false,
                    })
                  }
                  className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 cursor-pointer shrink-0"
                  title="Close all open telemetry widgets"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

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
      )}
    </motion.div>
  );
}
