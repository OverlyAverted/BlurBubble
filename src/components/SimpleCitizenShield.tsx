import {
  Battery,
  Camera,
  CheckCircle2,
  ChevronDown,
  EyeOff,
  Radio,
  Shield,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  LifestylePreset,
  MASKING_OPTIONS,
  PRESETS,
  SimpleWidgetKey,
} from '../data/simpleCitizenPresets';
import { CitizenState, PrivacyLevel, RegisteredEntity } from '../types';
import { CitizenOptionalWidgetsSection } from './app/CitizenOptionalWidgetsSection';
import { QuickStartChecklist } from './app/QuickStartChecklist';
import { SimpleShieldHeroDropdowns } from './citizen/SimpleShieldHeroDropdowns';
import { type SimpleDropdownId, SimpleShieldMenusBar } from './citizen/SimpleShieldMenusBar';
const PrivacyPassportModal = lazy(() => import('./PrivacyPassportModal'));
const HardwareReceiverBenchPanel = lazy(() =>
  import('./citizen/HardwareReceiverBenchPanel').then((m) => ({ default: m.HardwareReceiverBenchPanel })),
);
const UploadDiscoveryPanel = lazy(() =>
  import('./citizen/UploadDiscoveryPanel').then((m) => ({ default: m.UploadDiscoveryPanel })),
);
const StorageChoicePanel = lazy(() =>
  import('./citizen/StorageChoicePanel').then((m) => ({ default: m.StorageChoicePanel })),
);

interface SimpleCitizenShieldProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: any) => void;
  onTriggerAlert?: (title: string, body: string, type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning') => void;
  alertsMuted?: boolean;
  onSetAlertsMuted?: (muted: boolean) => void;
  onOpenPassport?: () => void;
  onSwitchToProMode?: () => void;
  onNavigateToTab?: (tab: string) => void;
  onOpenWebcam?: () => void;
  onOpenCommercialKit?: () => void;
}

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
  const [activeDropdown, setActiveDropdown] = useState<SimpleDropdownId>('none');
  const [missionPanel, setMissionPanel] = useState<'none' | 'receiver' | 'discovery' | 'storage'>('none');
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

    onAddLog?.({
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
    const nav = typeof navigator !== 'undefined' ? navigator : null;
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
      onAddLog?.({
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

    onAddLog?.({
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

    onAddLog?.({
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

    onAddLog?.({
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

    onAddLog?.({
      deviceModel: 'EMERGENCY_PANIC_CLOAK',
      action: 'censored',
      shieldApplied: 'FULL_CLOAK_ENGAGED_MAX_DEFENSE',
      distance: 0,
      rotatedId: 'PANIC_MAX_OVERRIDE',
    });

    onTriggerAlert?.(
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

      <SimpleShieldMenusBar
        state={state}
        onChange={onChange}
        activeDropdown={activeDropdown}
        setActiveDropdown={setActiveDropdown}
        topControlsRef={topControlsRef}
        widgetItems={widgetItems}
        openWidgetsCount={openWidgetsCount}
        toggleWidget={toggleWidget}
        showQuickStart={showQuickStart}
        setShowQuickStart={setShowQuickStart}
        triggerFeedback={triggerFeedback}
        openPassportModal={openPassportModal}
        onSwitchToProMode={onSwitchToProMode}
        onNavigateToTab={onNavigateToTab}
        onOpenWebcam={onOpenWebcam}
        onOpenCommercialKit={onOpenCommercialKit}
        handleTriggerEmergencyCloak={handleTriggerEmergencyCloak}
      />

      {/* Dismissible Quick Start Setup & 3-Step Core Tool Launch Checklist */}
      {showQuickStart && (
        <QuickStartChecklist
          state={state}
          onApplyTrack={applyQuickStartTrack}
          onLaunchBlur={() => {
            onChange({
              ...state,
              onboardingStepsCompleted: { ...state.onboardingStepsCompleted, blur: true },
            });
            if (onOpenWebcam) onOpenWebcam();
          }}
          onLaunchPassport={() => {
            onChange({
              ...state,
              onboardingStepsCompleted: { ...state.onboardingStepsCompleted, passport: true },
            });
            openPassportModal();
          }}
          onLaunchSafeZone={() => {
            onChange({
              ...state,
              onboardingStepsCompleted: { ...state.onboardingStepsCompleted, safeZone: true },
            });
            if (onOpenCommercialKit) onOpenCommercialKit();
          }}
          onDismiss={dismissQuickStart}
        />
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
                  ? `Broadcasting continuous BB-BLE-v1 open opt-out signal. Compatible smart glasses, drones, and cameras are requested to apply ${state.privacyLevel.replace('_', ' ')} within ${state.rangeMeters} meters.`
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
              <SimpleShieldHeroDropdowns
                activeDropdown={activeDropdown}
                setActiveDropdown={setActiveDropdown}
                state={state}
                onChange={onChange}
                toggleWidget={toggleWidget}
                applyPreset={applyPreset}
                handleSetPrivacyLevel={handleSetPrivacyLevel}
                handleSetRange={handleSetRange}
                handlePairBleBeacon={handlePairBleBeacon}
                blePairingBusy={blePairingBusy}
                bleNotice={bleNotice}
                setBleNotice={setBleNotice}
                activeEntitiesCount={activeEntitiesCount}
              />
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Focused Street Mission Tools Bar (Two Clean Doors: Citizen Core vs Developers & Venues) */}
      <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold">
              Street Shield Mission Tools
            </span>
            {onOpenCommercialKit && (
              <button
                type="button"
                onClick={onOpenCommercialKit}
                className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 underline underline-offset-4 cursor-pointer"
              >
                Developers &amp; Venues →
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'receiver', label: 'My Tags & Receiver' },
                { id: 'discovery', label: 'Uploads & Takedowns' },
                { id: 'storage', label: 'Data & Storage' },
              ] as const
            ).map((item) => {
              const active = missionPanel === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  id={`btn-mission-panel-${item.id}`}
                  onClick={() => setMissionPanel((prev) => (prev === item.id ? 'none' : item.id))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {missionPanel !== 'none' && (
          <Suspense
            fallback={
              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 text-xs font-mono text-slate-400">
                Loading tool module...
              </div>
            }
          >
            {missionPanel === 'receiver' && (
              <HardwareReceiverBenchPanel
                state={state}
                onAddLog={onAddLog}
                onOpenWebcam={onOpenWebcam}
              />
            )}
            {missionPanel === 'discovery' && <UploadDiscoveryPanel />}
            {missionPanel === 'storage' && (
              <StorageChoicePanel
                state={state}
                onRestoreState={(restored) => {
                  onChange(restored);
                  triggerFeedback('Encrypted backup restored to this device.');
                }}
              />
            )}
          </Suspense>
        )}
      </div>

      <CitizenOptionalWidgetsSection
        state={state}
        onChange={onChange}
        onAddLog={onAddLog ?? (() => {})}
        closeWidget={closeWidget}
        applyPreset={applyPreset}
        handleSetPrivacyLevel={handleSetPrivacyLevel}
        handleSetRange={handleSetRange}
        handlePairBleBeacon={handlePairBleBeacon}
        handleTriggerEmergencyCloak={handleTriggerEmergencyCloak}
        blePairingBusy={blePairingBusy}
        bleNotice={bleNotice}
        setBleNotice={setBleNotice}
        activeEntitiesCount={activeEntitiesCount}
        triggerFeedback={triggerFeedback}
        onNavigateToTab={onNavigateToTab}
      />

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
