import {
  Award,
  ChevronDown,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import React, { useEffect, useRef, useState } from 'react';
import appLogo from '../../assets/images/app_logo.webp';
import { CitizenState, DetectionLog } from '../../types';
import SimpleCitizenShield from '../SimpleCitizenShield';
import { BeaconOverviewWidgets } from './BeaconOverviewWidgets';
import {
  type BeaconShieldDropdownId,
  BeaconShieldDropdownPanels,
} from './BeaconShieldDropdownPanels';
import { BeaconWidgetControlsBar } from './BeaconWidgetControlsBar';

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

  const [activeShieldDropdown, setActiveShieldDropdown] = useState<BeaconShieldDropdownId>('none');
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
                    ? 'Broadcasting encrypted opt-out telemetry (BB-BLE-v1). Nearby smart glasses, AI cameras, and acoustic pods are forbidden from capturing or storing your identity.'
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

              <AnimatePresence>
                {activeShieldDropdown !== 'none' && (
                  <BeaconShieldDropdownPanels
                    activeShieldDropdown={activeShieldDropdown}
                    setActiveShieldDropdown={setActiveShieldDropdown}
                    state={state}
                    onChange={onChange}
                    playLocalSoundTest={playLocalSoundTest}
                  />
                )}
              </AnimatePresence>
            </div>

          </div>

          <BeaconWidgetControlsBar
            state={state}
            onChange={onChange}
            showWidgetCustomizer={showWidgetCustomizer}
            enabledWidgetIds={enabledWidgetIds}
            widgetViewMode={widgetViewMode}
            setWidgetViewMode={setWidgetViewMode}
            activeWidgetIndex={activeWidgetIndex}
            setActiveWidgetIndex={setActiveWidgetIndex}
          />

          <BeaconOverviewWidgets
            state={state}
            onChange={onChange}
            logs={logs}
            onAddLog={onAddLog}
            onTriggerAlert={onTriggerAlert}
            enabledWidgetIds={enabledWidgetIds}
            widgetViewMode={widgetViewMode}
            activeWidgetIndex={activeWidgetIndex}
            setActiveWidgetIndex={setActiveWidgetIndex}
            handleSwipeDragEnd={handleSwipeDragEnd}
          />
        </>
      )}
    </motion.div>
  );
}
