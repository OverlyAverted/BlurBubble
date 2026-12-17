import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield,
  ShieldAlert,
  EyeOff,
  Zap,
  Battery,
  Radio,
  CheckCircle2,
  Sliders,
  Smartphone,
  Award,
  Sparkles,
  Coffee,
  Train,
  Footprints,
  Ghost,
  Home,
  Info,
  Check,
  ArrowRight,
  Bluetooth,
  X,
  UserCheck,
  ShieldPlus,
  Video,
  Building2,
  ChevronDown,
  Lock,
  LayoutGrid,
  Camera,
} from 'lucide-react';
import { CitizenState, PrivacyLevel, RegisteredEntity } from '../types';
const EncryptedBackupPanel = lazy(() => import('./EncryptedBackupPanel'));
const PrivacyPassportModal = lazy(() => import('./PrivacyPassportModal'));

interface SimpleCitizenShieldProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog: (log: any) => void;
  onTriggerAlert: (title: string, body: string, type: any) => void;
  alertsMuted?: boolean;
  onSetAlertsMuted?: (muted: boolean) => void;
  onOpenPassport?: () => void;
  onSwitchToProMode?: () => void;
  onNavigateToTab?: (tab: string) => void;
  onOpenWebcam?: () => void;
  onOpenCommercialKit?: () => void;
}

interface LifestylePreset {
  id: 'commuter' | 'cafe' | 'street' | 'ghost' | 'home';
  label: string;
  icon: React.ReactNode;
  tagline: string;
  rangeMeters: number;
  privacyLevel: PrivacyLevel;
  ultrasonicMicSaturation: boolean;
  acousticWatermarking: boolean;
  hapticIntensity: 'low' | 'medium' | 'high';
  alertsMuted: boolean;
  badge: string;
}

const PRESETS: LifestylePreset[] = [
  {
    id: 'commuter',
    label: 'Transit / Commute',
    icon: <Train className="w-4 h-4 text-cyan-400" />,
    tagline: 'Subway & bus crowds: Close-range strict face blur & active haptics',
    rangeMeters: 6,
    privacyLevel: 'strict_blur',
    ultrasonicMicSaturation: true,
    acousticWatermarking: true,
    hapticIntensity: 'high',
    alertsMuted: false,
    badge: 'High Crowd',
  },
  {
    id: 'cafe',
    label: 'Public Cafe & Work',
    icon: <Coffee className="w-4 h-4 text-amber-400" />,
    tagline: 'Coffee shops & coworking: Silent alerts with background removal',
    rangeMeters: 10,
    privacyLevel: 'magic_removal',
    ultrasonicMicSaturation: false,
    acousticWatermarking: true,
    hapticIntensity: 'low',
    alertsMuted: true,
    badge: 'Discreet',
  },
  {
    id: 'street',
    label: 'Street & Park Walk',
    icon: <Footprints className="w-4 h-4 text-emerald-400" />,
    tagline: 'Outdoor spaces: Broad perimeter scan for drones & smart glasses',
    rangeMeters: 20,
    privacyLevel: 'strict_blur',
    ultrasonicMicSaturation: false,
    acousticWatermarking: true,
    hapticIntensity: 'medium',
    alertsMuted: false,
    badge: 'Everyday',
  },
  {
    id: 'ghost',
    label: 'Ghost Stealth Cloak',
    icon: <Ghost className="w-4 h-4 text-rose-400" />,
    tagline: 'High threat / Protests: Full perimeter, mic jamming & randomized IDs',
    rangeMeters: 40,
    privacyLevel: 'magic_removal',
    ultrasonicMicSaturation: true,
    acousticWatermarking: true,
    hapticIntensity: 'high',
    alertsMuted: false,
    badge: 'Max Defense',
  },
  {
    id: 'home',
    label: 'Home Safe Zone',
    icon: <Home className="w-4 h-4 text-blue-400" />,
    tagline: 'Private residence: Battery saver & trusted family whitelist',
    rangeMeters: 3,
    privacyLevel: 'pixelate',
    ultrasonicMicSaturation: false,
    acousticWatermarking: false,
    hapticIntensity: 'low',
    alertsMuted: true,
    badge: 'Safe Zone',
  },
];

const MASKING_OPTIONS: Array<{
  level: PrivacyLevel;
  title: string;
  desc: string;
  badge: string;
  icon: string;
}> = [
  {
    level: 'strict_blur',
    title: 'Strict Face Blur',
    desc: 'Standard compliant Gaussian blur over face & likeness.',
    badge: 'Recommended',
    icon: '🌫️',
  },
  {
    level: 'magic_removal',
    title: 'Magic Removal',
    desc: 'AI erases you and fills in background scenery.',
    badge: 'Invisible',
    icon: '🪄',
  },
  {
    level: 'pixelate',
    title: 'Pixelate Block',
    desc: 'Retro 8-bit sensor pixelation across body outline.',
    badge: 'Classic',
    icon: '👾',
  },
  {
    level: 'none',
    title: 'Opt-In / Whitelist',
    desc: 'Allows trusted recording for family or registered creators.',
    badge: 'Open',
    icon: '🤝',
  },
];

type SimpleWidgetKey =
  | 'showSimplePresets'
  | 'showSimpleMasking'
  | 'showSimpleRadius'
  | 'showSimpleEntities'
  | 'showSimpleBackup'
  | 'showSimpleEmergency';

export default function SimpleCitizenShield({
  state,
  onChange,
  onAddLog,
  onTriggerAlert,
  onSetAlertsMuted,
  onOpenPassport,
  onSwitchToProMode,
  onNavigateToTab,
  onOpenWebcam,
  onOpenCommercialKit,
}: SimpleCitizenShieldProps) {
  const [localPassportOpen, setLocalPassportOpen] = useState(false);
  const [notificationBanner, setNotificationBanner] = useState<string | null>(null);
  const [blePairingBusy, setBlePairingBusy] = useState(false);
  const [bleNotice, setBleNotice] = useState<string | null>(null);
  const [activeDropdown, setActiveDropdown] = useState<
    'none' | 'preset' | 'masking' | 'radius' | 'devices' | 'widgets' | 'actions'
  >('none');
  const topControlsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeDropdown === 'none') return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (topControlsRef.current && target && !topControlsRef.current.contains(target)) {
        setActiveDropdown('none');
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveDropdown('none');
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeDropdown]);

  const [showQuickStart, setShowQuickStart] = useState<boolean>(() => {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem('bb_quickstart_done') !== '1';
    } catch {
      return false;
    }
  });

  const dismissQuickStart = () => {
    setShowQuickStart(false);
    try {
      localStorage.setItem('bb_quickstart_done', '1');
    } catch {
      // ignore storage errors
    }
  };

  const triggerFeedback = (msg: string) => {
    setNotificationBanner(msg);
    setTimeout(() => setNotificationBanner(null), 3000);
  };

  const closeWidget = (key: SimpleWidgetKey, label: string) => {
    onChange({
      ...state,
      [key]: false,
    });
    triggerFeedback(`Closed "${label}" — reopen anytime from Widgets`);
  };

  const toggleWidget = (key: SimpleWidgetKey) => {
    onChange({
      ...state,
      [key]: !state[key],
    });
  };

  const applyQuickStartTrack = (track: 'myself' | 'family' | 'creator') => {
    if (track === 'myself') {
      onChange({
        ...state,
        isBroadcasting: true,
        activePreset: 'street',
        rangeMeters: 15,
        privacyLevel: 'strict_blur',
        facialRecognitionOptOut: true,
        ultrasonicMicSaturationEnabled: true,
        acousticWatermarkingEnabled: true,
      });
      triggerFeedback('Quick Setup applied: Personal Shield armed at 15m');
    } else if (track === 'family') {
      onChange({
        ...state,
        isBroadcasting: true,
        activePreset: 'commuter',
        rangeMeters: 20,
        privacyLevel: 'magic_removal',
        notifyOnChildEngaged: true,
        enablePhoneBuzz: true,
        registeredEntities: state.registeredEntities.map((ent) =>
          ent.type === 'smart_tag' || ent.type === 'airtag'
            ? { ...ent, isActive: true, privacyLevel: 'magic_removal' }
            : ent
        ),
      });
      triggerFeedback('Quick Setup applied: Family & Kids tags prioritized');
    } else {
      onChange({
        ...state,
        isBroadcasting: true,
        activePreset: 'cafe',
        rangeMeters: 8,
        privacyLevel: 'pixelate',
        acousticWatermarkingEnabled: true,
        ultrasonicMicSaturationEnabled: false,
      });
      triggerFeedback('Quick Setup applied: Creator / Studio shield active');
    }

    onAddLog({
      deviceModel: 'QUICKSTART_WIZARD',
      action: 'censored',
      shieldApplied: `QUICKSTART_${track.toUpperCase()}`,
      distance: 0,
      rotatedId: state.anonymousId,
    });
    dismissQuickStart();
  };

  const handlePairBleBeacon = async () => {
    setBleNotice(null);
    const nav = typeof navigator !== 'undefined' ? (navigator as any) : null;
    if (!nav?.bluetooth?.requestDevice) {
      setBleNotice(
        'Web Bluetooth hardware scanning requires a Chromium desktop/Android secure context outside restricted iframes — keeping virtual RF beacon active.'
      );
      return;
    }

    setBlePairingBusy(true);
    try {
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [0xfe69, 0xfd23, 'battery_service', 'device_information'],
      });
      const deviceId = `ble-${String(device.id || Date.now()).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12)}`;
      const deviceName = device.name ? `${device.name} (Paired BLE)` : `Hardware Beacon (${deviceId.slice(-4)})`;

      const existingIdx = state.registeredEntities.findIndex((e) => e.id === deviceId);
      let nextEntities: RegisteredEntity[];
      if (existingIdx >= 0) {
        nextEntities = state.registeredEntities.map((e, i) =>
          i === existingIdx ? { ...e, name: deviceName, isActive: true } : e
        );
      } else {
        const newEntity: RegisteredEntity = {
          id: deviceId,
          name: deviceName,
          type: 'smart_tag',
          isActive: true,
          privacyLevel: state.privacyLevel,
          batteryPercent: 100,
          acousticWatermarkingEnabled: state.acousticWatermarkingEnabled,
          ultrasonicMicSaturationEnabled: state.ultrasonicMicSaturationEnabled,
          vocalScramblerEnabled: state.vocalScramblerEnabled,
        };
        nextEntities = [newEntity, ...state.registeredEntities];
      }

      onChange({
        ...state,
        registeredEntities: nextEntities,
      });
      onAddLog({
        deviceModel: 'WEB_BLUETOOTH_RADIO',
        action: 'censored',
        shieldApplied: `PAIRED_${deviceName.toUpperCase().replace(/\s+/g, '_')}`,
        distance: 1,
        rotatedId: deviceId,
      });
      triggerFeedback(`Paired physical BLE beacon: ${deviceName}`);
    } catch (err: any) {
      if (err?.name === 'NotFoundError') {
        setBleNotice('Bluetooth chooser closed without selecting a beacon.');
      } else {
        setBleNotice(err?.message || 'Bluetooth pairing failed or was blocked by browser permissions.');
      }
    } finally {
      setBlePairingBusy(false);
    }
  };

  const openPassportModal = () => {
    if (onOpenPassport) {
      onOpenPassport();
    } else {
      setLocalPassportOpen(true);
    }
  };

  const toggleShieldBroadcast = () => {
    const nextState = !state.isBroadcasting;
    onChange({
      ...state,
      isBroadcasting: nextState,
    });

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(nextState ? [30, 50, 30] : [50]);
    }

    onAddLog({
      deviceModel: 'CITIZEN_SIMPLE_UI',
      action: nextState ? 'censored' : 'ignored',
      shieldApplied: nextState ? 'SHIELD_ACTIVATED_SIMPLE_MODE' : 'SHIELD_PAUSED_SIMPLE_MODE',
      distance: 0,
      rotatedId: state.anonymousId,
    });

    triggerFeedback(nextState ? 'Privacy Shield is now ACTIVE' : 'Privacy Shield PAUSED');
  };

  const applyPreset = (preset: LifestylePreset) => {
    onChange({
      ...state,
      activePreset: preset.id,
      rangeMeters: preset.rangeMeters,
      privacyLevel: preset.privacyLevel,
      ultrasonicMicSaturationEnabled: preset.ultrasonicMicSaturation,
      acousticWatermarkingEnabled: preset.acousticWatermarking,
      hapticIntensity: preset.hapticIntensity,
      isBroadcasting: true,
    });
    onSetAlertsMuted?.(preset.alertsMuted);

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([20, 30, 20]);
    }

    onAddLog({
      deviceModel: 'LIFESTYLE_PRESET',
      action: 'censored',
      shieldApplied: `APPLIED_PRESET_${preset.id.toUpperCase()}`,
      distance: 0,
      rotatedId: `PRESET_${preset.label.toUpperCase()}`,
    });

    const audioLabel = preset.alertsMuted ? 'alerts muted' : 'alerts active';
    triggerFeedback(`Applied "${preset.label}": ${preset.rangeMeters}m, ${preset.privacyLevel.replace('_', ' ')} (${audioLabel})`);
  };

  const handleSetPrivacyLevel = (level: PrivacyLevel) => {
    onChange({
      ...state,
      activePreset: 'custom',
      privacyLevel: level,
    });

    onAddLog({
      deviceModel: 'PRIVACY_STYLE_SELECTOR',
      action: 'censored',
      shieldApplied: `SET_STYLE_${level.toUpperCase()}`,
      distance: 0,
      rotatedId: state.anonymousId,
    });

    triggerFeedback(`Masking style changed to: ${level.replace('_', ' ').toUpperCase()}`);
  };

  const handleSetRange = (range: number) => {
    onChange({
      ...state,
      activePreset: 'custom',
      rangeMeters: range,
    });
  };

  const handleTriggerEmergencyCloak = () => {
    onChange({
      ...state,
      isBroadcasting: true,
      rangeMeters: 50,
      privacyLevel: 'magic_removal',
      ultrasonicMicSaturationEnabled: true,
      acousticWatermarkingEnabled: true,
      irDisruptionEnabled: true,
      emergencyPrivacyActive: true,
    });

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([80, 50, 80, 50, 100]);
    }

    onAddLog({
      deviceModel: 'EMERGENCY_PANIC_CLOAK',
      action: 'censored',
      shieldApplied: 'FULL_CLOAK_ENGAGED_MAX_DEFENSE',
      distance: 0,
      rotatedId: 'PANIC_MAX_OVERRIDE',
    });

    onTriggerAlert(
      'Ghost Cloak Panic Engaged!',
      'Maximum protection activated: 50m broadcast range, Magic Removal, and active ultrasonic microphone saturation.',
      'blocking'
    );
  };

  const activeEntitiesCount = state.registeredEntities.filter((e) => e.isActive).length;
  const avgBattery = Math.round(
    state.registeredEntities.reduce((sum, e) => sum + e.batteryPercent, 0) / (state.registeredEntities.length || 1)
  );

  const activePresetObj = PRESETS.find((p) => p.id === state.activePreset);
  const activeMaskingObj = MASKING_OPTIONS.find((m) => m.level === state.privacyLevel) || MASKING_OPTIONS[0];

  const widgetItems: Array<{ key: SimpleWidgetKey; label: string; desc: string }> = [
    { key: 'showSimplePresets', label: '1-Click Lifestyle Presets', desc: '5 quick environment cards' },
    { key: 'showSimpleMasking', label: 'Masking Style Card', desc: 'Blur, Magic Removal, Pixelate' },
    { key: 'showSimpleRadius', label: 'Protection Radius Card', desc: 'Precision meter slider' },
    { key: 'showSimpleEntities', label: 'Family & Belongings', desc: 'Devices & BLE tag toggles' },
    { key: 'showSimpleBackup', label: 'Encrypted Backup Vault', desc: 'AES-256 export & restore' },
    { key: 'showSimpleEmergency', label: 'Emergency Cloak Bar', desc: 'Bottom max-lockdown bar' },
  ];

  const openWidgetsCount = widgetItems.filter((w) => !!state[w.key]).length;

  return (
    <div className="space-y-5 text-slate-100 font-sans pb-6 relative">
      {/* Top Banner Notice: Feedback Toast */}
      <AnimatePresence>
        {notificationBanner && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-[calc(4.25rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-1.5rem)] w-max px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs shadow-xl flex items-center gap-2 border border-emerald-400"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="break-words">{notificationBanner}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Backdrop for active dropdowns */}
      {activeDropdown !== 'none' && (
        <div className="fixed inset-0 z-20" onClick={() => setActiveDropdown('none')} />
      )}

      {/* Single Unified Compact Mode & Actions Header Bar */}
      <div className="relative z-30 flex flex-col lg:flex-row lg:items-center justify-between p-2.5 bg-slate-900/90 border border-slate-800 rounded-2xl gap-2.5 shadow-lg">
        <div className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 w-full lg:w-auto">
          <button
            type="button"
            onClick={() => onChange({ ...state, interfaceMode: 'simple' })}
            className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-black transition cursor-pointer bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-center leading-tight"
          >
            <span className="shrink-0">🌱</span>
            <span>Simple Citizen Mode</span>
          </button>
          {onSwitchToProMode && (
            <button
              type="button"
              onClick={onSwitchToProMode}
              className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-bold transition cursor-pointer text-slate-400 hover:text-white text-center leading-tight"
              title="Switch to Tactical Pro Engineer Mode with full RF telemetry, charts, and hex registers"
            >
              <span className="shrink-0">⚡</span>
              <span>Pro &amp; Simulator Lab</span>
            </button>
          )}
        </div>

        <div ref={topControlsRef} className="flex flex-wrap items-center justify-between lg:justify-end gap-2 w-full lg:w-auto px-0.5">
          {/* Widgets Visibility Dropdown */}
          <div className="relative">
            <button
              id="simple-widgets-dropdown-btn"
              type="button"
              onClick={() => setActiveDropdown(activeDropdown === 'widgets' ? 'none' : 'widgets')}
              className={`flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl text-xs font-mono font-bold border transition cursor-pointer whitespace-nowrap ${
                activeDropdown === 'widgets'
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-300'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Widgets</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-800 text-emerald-400">
                {openWidgetsCount}/{widgetItems.length}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${activeDropdown === 'widgets' ? 'rotate-180' : ''}`} />
            </button>

            {activeDropdown === 'widgets' && (
              <div className="absolute left-0 lg:left-auto lg:right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] max-h-[min(420px,calc(100dvh-10rem))] overflow-y-auto bg-slate-950 border border-slate-700/90 rounded-2xl shadow-[0_24px_50px_rgba(0,0,0,0.85)] z-50 p-3 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                  <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-slate-400">
                    Home Screen Widgets
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveDropdown('none')}
                    className="text-slate-500 hover:text-white cursor-pointer"
                    aria-label="Close widgets menu"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onChange({
                        ...state,
                        showSimplePresets: false,
                        showSimpleMasking: false,
                        showSimpleRadius: false,
                        showSimpleEntities: false,
                        showSimpleBackup: false,
                        showSimpleEmergency: false,
                        showControlBar: false,
                        showMetricsBar: false,
                      });
                      setActiveDropdown('none');
                      triggerFeedback('Minimal home screen enabled');
                    }}
                    className="py-1.5 px-2 rounded-lg text-[10px] font-mono font-bold bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 cursor-pointer"
                  >
                    Clean View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChange({
                        ...state,
                        showSimplePresets: true,
                        showSimpleMasking: true,
                        showSimpleRadius: true,
                        showSimpleEntities: true,
                        showSimpleBackup: true,
                        showSimpleEmergency: true,
                      });
                      setActiveDropdown('none');
                      triggerFeedback('All home cards opened');
                    }}
                    className="py-1.5 px-2 rounded-lg text-[10px] font-mono font-bold bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
                  >
                    Show All Cards
                  </button>
                </div>

                <div className="space-y-1 max-h-64 overflow-y-auto pr-0.5">
                  {widgetItems.map((item) => {
                    const enabled = !!state[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleWidget(item.key)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left border transition cursor-pointer ${
                          enabled
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                            : 'bg-slate-900/50 border-slate-850 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{item.label}</div>
                          <div className="text-[10px] text-slate-500 truncate">{item.desc}</div>
                        </div>
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center text-[10px] shrink-0 border ${
                            enabled
                              ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-black'
                              : 'border-slate-700 bg-slate-950'
                          }`}
                        >
                          {enabled ? '✓' : ''}
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      const next = !showQuickStart;
                      setShowQuickStart(next);
                      try {
                        localStorage.setItem('bb_quickstart_done', next ? '0' : '1');
                      } catch {}
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left border transition cursor-pointer ${
                      showQuickStart
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                        : 'bg-slate-900/50 border-slate-850 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">Quick Privacy Setup</div>
                      <div className="text-[10px] text-slate-500 truncate">3-choice setup wizard</div>
                    </div>
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center text-[10px] shrink-0 border ${
                        showQuickStart
                          ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-black'
                          : 'border-slate-700 bg-slate-950'
                      }`}
                    >
                      {showQuickStart ? '✓' : ''}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions Dropdown (Passport, Safe Zone Kit, Camera Redactor, Emergency Cloak) */}
          <div className="relative">
            <button
              id="simple-actions-dropdown-btn"
              type="button"
              onClick={() => setActiveDropdown(activeDropdown === 'actions' ? 'none' : 'actions')}
              className={`flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl text-xs font-mono font-bold border transition cursor-pointer whitespace-nowrap ${
                activeDropdown === 'actions'
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 text-emerald-300'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Actions</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${activeDropdown === 'actions' ? 'rotate-180' : ''}`} />
            </button>

            {activeDropdown === 'actions' && (
              <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] max-h-[min(420px,calc(100dvh-10rem))] overflow-y-auto bg-slate-950 border border-slate-700/90 rounded-2xl shadow-[0_24px_50px_rgba(0,0,0,0.85)] z-50 p-2 space-y-1">
                <div className="px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 border-b border-slate-900 flex items-center justify-between">
                  <span>Quick Tools &amp; Kits</span>
                  <button
                    type="button"
                    onClick={() => setActiveDropdown('none')}
                    className="text-slate-500 hover:text-white cursor-pointer"
                    aria-label="Close actions menu"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveDropdown('none');
                    openPassportModal();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-emerald-300 hover:bg-slate-900 transition text-left cursor-pointer"
                >
                  <Award className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>My Privacy Passport</span>
                </button>

                {onOpenWebcam && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDropdown('none');
                      onOpenWebcam();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 hover:text-emerald-300 transition text-left cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Blur Photo / Camera</span>
                  </button>
                )}

                {onOpenCommercialKit && (
                  <button
                    type="button"
                    id="btn-simple-open-safe-zone-kit"
                    onClick={() => {
                      setActiveDropdown('none');
                      onOpenCommercialKit();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-cyan-300 hover:bg-slate-900 transition text-left cursor-pointer"
                  >
                    <Building2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Safe Zone Placard Kit</span>
                  </button>
                )}

                {onNavigateToTab && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDropdown('none');
                      onNavigateToTab('tags');
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 transition text-left cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4 text-blue-400 shrink-0" />
                    <span>Manage All Devices &amp; Tags</span>
                  </button>
                )}

                {onSwitchToProMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDropdown('none');
                      onSwitchToProMode();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 transition text-left cursor-pointer"
                  >
                    <Sliders className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Pro Tools (20+ Modules)</span>
                  </button>
                )}

                <div className="pt-1 border-t border-slate-900">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDropdown('none');
                      handleTriggerEmergencyCloak();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-bold text-rose-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 transition text-left cursor-pointer"
                  >
                    <Zap className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Emergency Ghost Cloak (50m)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dismissible 10-Second Quick Privacy Setup */}
      {showQuickStart && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/35 via-slate-900 to-cyan-950/30 border border-emerald-500/30 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-emerald-400">
                10-Second Quick Privacy Setup
              </span>
              <h3 className="text-sm font-bold text-white break-words">
                Who are you protecting right now? Pick one setup to configure everything automatically:
              </h3>
            </div>
            <button
              type="button"
              onClick={dismissQuickStart}
              aria-label="Close Quick Privacy Setup"
              title="Close widget"
              className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800 shrink-0 cursor-pointer"
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => applyQuickStartTrack('myself')}
              className="p-3 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-left transition cursor-pointer flex items-center gap-3"
            >
              <UserCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">Protect Myself</div>
                <div className="text-[11px] text-slate-400">15m face blur &amp; mic defense</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => applyQuickStartTrack('family')}
              className="p-3 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 text-left transition cursor-pointer flex items-center gap-3"
            >
              <ShieldPlus className="w-5 h-5 text-cyan-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">Family &amp; Kids Tags</div>
                <div className="text-[11px] text-slate-400">20m magic removal + alerts</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => applyQuickStartTrack('creator')}
              className="p-3 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-left transition cursor-pointer flex items-center gap-3"
            >
              <Video className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">Creator / Studio</div>
                <div className="text-[11px] text-slate-400">8m close cloak + audio watermark</div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Hero Master Shield Control Card with Integrated Streamlined Option Dropdowns */}
      <div
        className={`p-4 sm:p-7 rounded-3xl border transition-all duration-300 relative ${
          state.isBroadcasting
            ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950/20 border-emerald-500/40 shadow-[0_0_35px_rgba(16,185,129,0.15)]'
            : 'bg-slate-900/80 border-slate-800 shadow-xl'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6 relative z-10">
          {/* Status Text & Indicators */}
          <div className="space-y-3 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] sm:text-xs font-mono font-bold border tracking-wider uppercase backdrop-blur-md shadow-sm max-w-full">
              <span className={`w-2 h-2 rounded-full shrink-0 ${state.isBroadcasting ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
              <span className={`truncate ${state.isBroadcasting ? 'text-emerald-400' : 'text-rose-400'}`}>
                {state.isBroadcasting ? 'SHIELD ARMED • PROTECTED' : 'SHIELD MUTED • EXPOSED'}
              </span>
            </div>

            <div className="min-w-0">
              <h1 className="text-xl sm:text-3xl font-black tracking-tight text-white break-words">
                {state.isBroadcasting ? 'Your Privacy Shield is Active' : 'Privacy Broadcast is Currently Paused'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl leading-relaxed break-words">
                {state.isBroadcasting
                  ? `Broadcasting continuous RFC-9402 opt-out signal. Nearby smart glasses, drones, and AI cameras are requested to apply ${state.privacyLevel.replace('_', ' ')} within ${state.rangeMeters} meters.`
                  : 'Your device is silent. Smart cameras and facial recognition systems will not receive automated blur or opt-out requests.'}
              </p>
            </div>

            {/* Quick Metrics Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-300">
                <Radio className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>
                  Radius: <strong className="text-cyan-400 font-mono">{state.rangeMeters}m</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-300">
                <Smartphone className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>
                  Devices: <strong className="text-white font-mono">{activeEntitiesCount} active</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-300">
                <Battery className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  Battery: <strong className="text-white font-mono">{avgBattery}% avg</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Master Toggle Button */}
          <div className="flex flex-col items-stretch sm:items-center md:items-end justify-center shrink-0">
            <button
              type="button"
              onClick={toggleShieldBroadcast}
              className={`w-full sm:w-auto px-5 sm:px-8 py-4 sm:py-5 rounded-2xl font-black text-sm uppercase tracking-wider font-mono flex items-center justify-center gap-3 transition-all cursor-pointer shadow-2xl active:scale-95 ${
                state.isBroadcasting
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_30px_rgba(16,185,129,0.4)]'
                  : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
              }`}
            >
              <Shield className={`w-6 h-6 shrink-0 ${state.isBroadcasting ? 'fill-current animate-pulse' : ''}`} />
              <div className="text-left min-w-0">
                <div className="text-xs opacity-75 font-medium leading-none">
                  {state.isBroadcasting ? 'Click to pause' : 'Click to arm'}
                </div>
                <div className="text-sm sm:text-base font-black leading-tight">
                  {state.isBroadcasting ? 'TURN SHIELD OFF' : 'ACTIVATE SHIELD'}
                </div>
              </div>
            </button>
            <span className="text-[10px] text-slate-500 font-mono mt-2 text-center md:text-right">
              100% On-Device &bull; No Internet Required
            </span>
            {onOpenWebcam && (
              <button
                id="hero-open-photo-redactor-btn"
                type="button"
                onClick={onOpenWebcam}
                className="mt-2.5 w-full sm:w-auto px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-mono font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>Blur Photo / Camera (Zero EXIF)</span>
              </button>
            )}
          </div>
        </div>

        {/* Streamlined Options Dropdown Controls Bar */}
        <div className="relative z-30 mt-5 pt-4 border-t border-slate-800/80 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Dropdown 1: Lifestyle Preset */}
            <button
              type="button"
              id="simple-dropdown-preset"
              onClick={() => setActiveDropdown(activeDropdown === 'preset' ? 'none' : 'preset')}
              className={`w-full p-3 rounded-xl border text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                activeDropdown === 'preset'
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                  : 'bg-slate-950/70 hover:bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">
                    Environment Preset
                  </span>
                  <span className="text-xs font-bold text-white truncate block">
                    {activePresetObj ? activePresetObj.label : 'Custom Profile'}
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${activeDropdown === 'preset' ? 'rotate-180 text-emerald-400' : ''}`}
              />
            </button>

            {/* Dropdown 2: Masking Style */}
            <button
              type="button"
              id="simple-dropdown-masking"
              onClick={() => setActiveDropdown(activeDropdown === 'masking' ? 'none' : 'masking')}
              className={`w-full p-3 rounded-xl border text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                activeDropdown === 'masking'
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                  : 'bg-slate-950/70 hover:bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
                  <EyeOff className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">
                    Masking Style
                  </span>
                  <span className="text-xs font-bold text-white truncate block">
                    {activeMaskingObj.icon} {activeMaskingObj.title}
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${activeDropdown === 'masking' ? 'rotate-180 text-emerald-400' : ''}`}
              />
            </button>

            {/* Dropdown 3: Protection Radius */}
            <button
              type="button"
              id="simple-dropdown-radius"
              onClick={() => setActiveDropdown(activeDropdown === 'radius' ? 'none' : 'radius')}
              className={`w-full p-3 rounded-xl border text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                activeDropdown === 'radius'
                  ? 'bg-cyan-500/15 border-cyan-500/50 text-white'
                  : 'bg-slate-950/70 hover:bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 shrink-0">
                  <Radio className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">
                    Bubble Radius
                  </span>
                  <span className="text-xs font-bold font-mono text-white truncate block">
                    {state.rangeMeters}m (~{Math.round(state.rangeMeters * 3.28)} ft)
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${activeDropdown === 'radius' ? 'rotate-180 text-cyan-400' : ''}`}
              />
            </button>

            {/* Dropdown 4: Protected Devices & Quick Pairing */}
            <button
              type="button"
              id="simple-dropdown-devices"
              onClick={() => setActiveDropdown(activeDropdown === 'devices' ? 'none' : 'devices')}
              className={`w-full p-3 rounded-xl border text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                activeDropdown === 'devices'
                  ? 'bg-blue-500/15 border-blue-500/50 text-white'
                  : 'bg-slate-950/70 hover:bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">
                    Family &amp; Tags
                  </span>
                  <span className="text-xs font-bold text-white truncate block">
                    {activeEntitiesCount} of {state.registeredEntities.length} Online
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${activeDropdown === 'devices' ? 'rotate-180 text-blue-400' : ''}`}
              />
            </button>
          </div>

          {/* Active Hero Dropdown Popover */}
          <AnimatePresence>
            {(activeDropdown === 'preset' ||
              activeDropdown === 'masking' ||
              activeDropdown === 'radius' ||
              activeDropdown === 'devices') && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="p-4 rounded-2xl bg-slate-950/98 border border-slate-800 shadow-2xl space-y-3"
              >
                {activeDropdown === 'preset' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900 pb-2">
                      <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                        Choose Environment Preset
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleWidget('showSimplePresets')}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-emerald-400 hover:border-emerald-500/40 cursor-pointer"
                        >
                          {state.showSimplePresets ? 'Unpin Card' : 'Pin as Widget'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveDropdown('none')}
                          className="text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
                        >
                          Close ✕
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                      {PRESETS.map((preset) => {
                        const isSelected = state.activePreset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              applyPreset(preset);
                              setActiveDropdown('none');
                            }}
                            className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                              isSelected
                                ? 'bg-emerald-950/35 border-emerald-500/50 text-white'
                                : 'bg-slate-900/70 hover:bg-slate-900 border-slate-800 text-slate-300'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                {preset.icon}
                                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                                  {preset.rangeMeters}m
                                </span>
                              </div>
                              <div className="text-xs font-bold text-white">{preset.label}</div>
                              <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">{preset.tagline}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeDropdown === 'masking' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900 pb-2">
                      <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                        Choose Camouflage Masking Style
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleWidget('showSimpleMasking')}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-emerald-400 hover:border-emerald-500/40 cursor-pointer"
                        >
                          {state.showSimpleMasking ? 'Unpin Card' : 'Pin as Widget'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveDropdown('none')}
                          className="text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
                        >
                          Close ✕
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {MASKING_OPTIONS.map((opt) => {
                        const isSelected = state.privacyLevel === opt.level;
                        return (
                          <button
                            key={opt.level}
                            type="button"
                            onClick={() => {
                              handleSetPrivacyLevel(opt.level);
                              setActiveDropdown('none');
                            }}
                            className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start justify-between gap-2 ${
                              isSelected
                                ? 'bg-emerald-950/40 border-emerald-500/50 text-white'
                                : 'bg-slate-900/70 hover:bg-slate-900 border-slate-800 text-slate-300'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white flex items-center gap-1.5">
                                <span>{opt.icon}</span>
                                <span className="text-xs">{opt.title}</span>
                              </div>
                              <p className="text-[10px] text-slate-400 mt-1 leading-snug">{opt.desc}</p>
                            </div>
                            {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeDropdown === 'radius' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900 pb-2">
                      <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                        Protection Bubble Radius ({state.rangeMeters}m)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleWidget('showSimpleRadius')}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-400 hover:border-cyan-500/40 cursor-pointer"
                        >
                          {state.showSimpleRadius ? 'Unpin Card' : 'Pin as Widget'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveDropdown('none')}
                          className="text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
                        >
                          Close ✕
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { m: 5, label: '5m', desc: 'Personal' },
                        { m: 12, label: '12m', desc: 'Room' },
                        { m: 25, label: '25m', desc: 'Street' },
                        { m: 50, label: '50m', desc: 'Max' },
                      ].map((item) => (
                        <button
                          key={item.m}
                          type="button"
                          onClick={() => handleSetRange(item.m)}
                          className={`py-2 px-2 rounded-xl border text-center transition cursor-pointer ${
                            state.rangeMeters === item.m
                              ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300 font-bold'
                              : 'bg-slate-900/70 hover:bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          <div className="text-xs font-mono font-bold">{item.label}</div>
                          <div className="text-[9px] text-slate-500">{item.desc}</div>
                        </button>
                      ))}
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="50"
                      value={state.rangeMeters}
                      aria-label="Protection bubble radius in meters"
                      onChange={(e) => handleSetRange(parseInt(e.target.value, 10))}
                      className="w-full h-2 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-cyan-400 border border-slate-800"
                    />
                  </div>
                )}

                {activeDropdown === 'devices' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900 pb-2">
                      <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                        Protected Family &amp; Belongings ({activeEntitiesCount} Online)
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handlePairBleBeacon}
                          disabled={blePairingBusy}
                          className="text-[10px] font-mono px-2.5 py-1 rounded bg-blue-500/15 border border-blue-500/30 text-blue-300 hover:bg-blue-500/25 cursor-pointer flex items-center gap-1"
                        >
                          <Bluetooth className="w-3 h-3" />
                          {blePairingBusy ? 'Scanning...' : 'Pair BLE'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleWidget('showSimpleEntities')}
                          className="text-[10px] font-mono px-2 py-1 rounded bg-slate-900 border border-slate-800 text-emerald-400 hover:border-emerald-500/40 cursor-pointer"
                        >
                          {state.showSimpleEntities ? 'Unpin Card' : 'Pin as Widget'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveDropdown('none')}
                          className="text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
                        >
                          Close ✕
                        </button>
                      </div>
                    </div>

                    {bleNotice && (
                      <div className="px-3 py-2 rounded-xl bg-slate-900 border border-blue-500/30 text-[11px] font-mono text-blue-200 flex items-center justify-between gap-2">
                        <span className="min-w-0 flex-1 break-words">{bleNotice}</span>
                        <button type="button" onClick={() => setBleNotice(null)} className="text-slate-400 hover:text-white shrink-0">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {state.registeredEntities.map((entity) => (
                        <div
                          key={entity.id}
                          className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 min-w-0 ${
                            entity.isActive
                              ? 'bg-slate-900/80 border-slate-800 text-slate-200'
                              : 'bg-slate-950/40 border-slate-900 text-slate-500 opacity-60'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-xs truncate block text-white">{entity.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono block truncate">
                              {entity.batteryPercent}% &bull; {entity.privacyLevel.replace('_', ' ')}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onChange({
                                ...state,
                                registeredEntities: state.registeredEntities.map((e) =>
                                  e.id === entity.id ? { ...e, isActive: !e.isActive } : e
                                ),
                              });
                            }}
                            className={`px-2 py-1 rounded text-[9px] font-mono font-bold transition cursor-pointer shrink-0 ${
                              entity.isActive
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'bg-slate-900 text-slate-500 border border-slate-800'
                            }`}
                          >
                            {entity.isActive ? 'ACTIVE' : 'OFF'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Expandable / Closeable Optional Home Widgets */}
      <AnimatePresence>
        {state.showSimplePresets && (
          <motion.div
            key="widget-presets"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono truncate">
                  1-Click Privacy Presets
                </h3>
              </div>
              <button
                type="button"
                onClick={() => closeWidget('showSimplePresets', '1-Click Privacy Presets')}
                aria-label="Close 1-Click Privacy Presets widget"
                title="Close widget"
                className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800 shrink-0 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {PRESETS.map((preset) => {
                const isSelected = state.activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between group ${
                      isSelected
                        ? 'bg-emerald-950/30 border-emerald-500/50 text-white shadow-[0_0_15px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/40'
                        : 'bg-slate-950/60 hover:bg-slate-850 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 group-hover:border-slate-700 transition">
                          {preset.icon}
                        </div>
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-slate-950 text-slate-400 border border-slate-800">
                          {preset.badge}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-white group-hover:text-emerald-300 transition">{preset.label}</h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-snug line-clamp-2">{preset.tagline}</p>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono">
                      <span className="text-cyan-400 font-bold">{preset.rangeMeters}m range</span>
                      {isSelected ? (
                        <span className="flex items-center gap-1 text-emerald-400 font-bold">
                          <Check className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <span className="text-slate-500 group-hover:text-slate-300 transition">Select &rarr;</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {(state.showSimpleMasking || state.showSimpleRadius) && (
        <div
          className={`grid grid-cols-1 ${
            state.showSimpleMasking && state.showSimpleRadius ? 'md:grid-cols-2' : ''
          } gap-6`}
        >
          {state.showSimpleMasking && (
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <EyeOff className="w-4 h-4 text-emerald-400 shrink-0" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono break-words">
                    Camouflage Masking Style
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => closeWidget('showSimpleMasking', 'Camouflage Masking Style')}
                  aria-label="Close Masking Style widget"
                  title="Close widget"
                  className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800 shrink-0 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MASKING_OPTIONS.map((opt) => {
                  const isSelected = state.privacyLevel === opt.level;
                  return (
                    <button
                      key={opt.level}
                      type="button"
                      onClick={() => handleSetPrivacyLevel(opt.level)}
                      className={`min-h-[44px] p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-emerald-950/40 border-emerald-500/50 text-white shadow-[0_0_12px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/30'
                          : 'bg-slate-950/60 hover:bg-slate-950 border-slate-850 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-lg">{opt.icon}</span>
                          <span
                            className={`text-[8.5px] font-mono px-1.5 py-0.5 rounded ${
                              isSelected ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'bg-slate-900 text-slate-500'
                            }`}
                          >
                            {opt.badge}
                          </span>
                        </div>
                        <div className="font-bold text-xs text-white">{opt.title}</div>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{opt.desc}</p>
                      </div>
                      <div className="mt-2 pt-1.5 border-t border-slate-900 flex items-center justify-between">
                        <span className="text-[9px] font-mono uppercase text-slate-500">Selection</span>
                        {isSelected ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <span className="w-3 h-3 rounded-full border border-slate-700" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {state.showSimpleRadius && (
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Radio className="w-4 h-4 text-cyan-400 shrink-0" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono break-words">
                    Protection Bubble Radius
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono font-bold text-cyan-400">{state.rangeMeters}m</span>
                  <button
                    type="button"
                    onClick={() => closeWidget('showSimpleRadius', 'Protection Bubble Radius')}
                    aria-label="Close Protection Bubble Radius widget"
                    title="Close widget"
                    className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { m: 5, label: '5m', desc: 'Personal' },
                    { m: 12, label: '12m', desc: 'Room' },
                    { m: 25, label: '25m', desc: 'Street' },
                    { m: 50, label: '50m', desc: 'Max' },
                  ].map((item) => (
                    <button
                      key={item.m}
                      type="button"
                      onClick={() => handleSetRange(item.m)}
                      className={`py-2 px-2 rounded-xl border text-center transition cursor-pointer ${
                        state.rangeMeters === item.m
                          ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300 font-bold shadow-[0_0_10px_rgba(6,182,212,0.15)]'
                          : 'bg-slate-950/60 hover:bg-slate-950 border-slate-850 text-slate-400'
                      }`}
                    >
                      <div className="text-xs font-mono font-bold">{item.label}</div>
                      <div className="text-[9px] text-slate-500">{item.desc}</div>
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-400 font-mono">
                    <span>1m (Tactical Close)</span>
                    <span>50m (Max Power)</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="50"
                    value={state.rangeMeters}
                    aria-label="Protection bubble radius in meters"
                    onChange={(e) => handleSetRange(parseInt(e.target.value, 10))}
                    className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-400 border border-slate-800"
                  />
                </div>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-850 text-xs text-slate-400 flex items-start gap-2">
                  <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <p className="leading-snug">
                    BLE beacons transmit a localized radio envelope. Any complying camera entering this {state.rangeMeters}m radius receives your anonymous signature and auto-censors your profile.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {state.showSimpleEntities && (
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Smartphone className="w-4 h-4 text-blue-400 shrink-0" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono break-words">
                Protected Family &amp; Belongings ({activeEntitiesCount} Online)
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePairBleBeacon}
                disabled={blePairingBusy}
                className="px-2.5 py-1.5 sm:py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-300 text-[11px] font-mono font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                <Bluetooth className="w-3.5 h-3.5 shrink-0" />
                {blePairingBusy ? 'Scanning BLE...' : 'Pair BLE Beacon'}
              </button>
              {onNavigateToTab && (
                <button
                  type="button"
                  onClick={() => onNavigateToTab('tags')}
                  className="text-xs font-mono text-emerald-400 hover:text-emerald-300 transition cursor-pointer flex items-center gap-1"
                >
                  <span>Manage All Tags</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => closeWidget('showSimpleEntities', 'Protected Family & Belongings')}
                aria-label="Close Protected Family and Belongings widget"
                title="Close widget"
                className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>

          {bleNotice && (
            <div className="px-3 py-2 rounded-xl bg-slate-950/80 border border-blue-500/30 text-[11px] font-mono text-blue-200 flex items-center justify-between gap-2">
              <span className="min-w-0 flex-1 break-words">{bleNotice}</span>
              <button
                type="button"
                onClick={() => setBleNotice(null)}
                aria-label="Dismiss Bluetooth notice"
                className="text-slate-400 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {state.registeredEntities.map((entity) => (
              <div
                key={entity.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 min-w-0 ${
                  entity.isActive
                    ? 'bg-slate-950/80 border-slate-800 text-slate-200'
                    : 'bg-slate-950/30 border-slate-900 text-slate-600 opacity-60'
                }`}
              >
                <div className="overflow-hidden min-w-0 flex-1">
                  <span className="font-bold text-xs truncate block text-white">{entity.name}</span>
                  <span className="text-[10px] text-slate-400 font-mono block truncate">
                    {entity.batteryPercent}% &bull; {entity.privacyLevel.replace('_', ' ')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onChange({
                      ...state,
                      registeredEntities: state.registeredEntities.map((e) =>
                        e.id === entity.id ? { ...e, isActive: !e.isActive } : e
                      ),
                    });
                  }}
                  className={`px-2 py-1 rounded text-[9px] font-mono font-bold transition cursor-pointer shrink-0 ${
                    entity.isActive
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'bg-slate-900 text-slate-500 border border-slate-800'
                  }`}
                >
                  {entity.isActive ? 'ACTIVE' : 'OFF'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {state.showSimpleBackup && (
        <Suspense fallback={<div className="h-32 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse" />}>
          <EncryptedBackupPanel
            state={state}
            onRestoreState={onChange}
            onAddLog={onAddLog}
            onFeedback={triggerFeedback}
            onClose={() => closeWidget('showSimpleBackup', 'Encrypted Backup Vault')}
          />
        </Suspense>
      )}

      {state.showSimpleEmergency && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-red-950/40 via-slate-900 to-slate-950 border border-red-500/30 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 relative">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1 pr-8 sm:pr-0">
            <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 shrink-0">
              <ShieldAlert className="w-5 h-5 animate-pulse" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="font-bold text-sm text-white break-words">Emergency Ghost Cloak Panic</h4>
              <p className="text-xs text-slate-400 break-words leading-snug">
                Instantly expands shield to maximum 50 meters, engages full AI removal and ultrasonic jamming.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTriggerEmergencyCloak}
              className="flex-1 sm:flex-initial px-5 py-2.5 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-mono font-bold text-xs rounded-xl shadow-[0_0_15px_rgba(239,68,68,0.3)] transition cursor-pointer flex items-center justify-center gap-2 uppercase tracking-wider"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Engage Max Lockdown</span>
            </button>
            <button
              type="button"
              onClick={() => closeWidget('showSimpleEmergency', 'Emergency Ghost Cloak Panic')}
              aria-label="Close Emergency Ghost Cloak bar"
              title="Close widget"
              className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-2 py-2 rounded-lg bg-slate-950/70 border border-slate-800 shrink-0 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Official Passport Modal fallback when rendered standalone */}
      {!onOpenPassport && localPassportOpen && (
        <Suspense fallback={null}>
          <PrivacyPassportModal
            isOpen={localPassportOpen}
            onClose={() => setLocalPassportOpen(false)}
            state={state}
            onAddLog={onAddLog}
          />
        </Suspense>
      )}
    </div>
  );
}
