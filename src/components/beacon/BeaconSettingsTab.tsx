import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Battery,
  BatteryWarning,
  Bell,
  Check,
  CheckCircle2,
  Sliders,
  Zap,
} from 'lucide-react';
import { DEFAULT_VIBRATION_PATTERNS, VibrationPatternPreset } from '../../data/privacyBeaconMocks';
import { CitizenState, PrivacyLevel } from '../../types';

interface BeaconSettingsTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: any) => void;
  onTriggerAlert?: (
    title: string,
    body: string,
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning'
  ) => void;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

export function BeaconSettingsTab({
  state,
  onChange,
  onAddLog,
  onTriggerAlert,
  playLocalSoundTest,
}: BeaconSettingsTabProps) {
  const [vibrationPatterns, setVibrationPatterns] = useState<Record<string, VibrationPatternPreset>>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_custom_vibrations');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_VIBRATION_PATTERNS;
  });

  const [activeTestingPatternId, setActiveTestingPatternId] = useState<string | null>(null);
  const [visualVibrationTicks, setVisualVibrationTicks] = useState<boolean>(false);
  const [editingPatternId, setEditingPatternId] = useState<string>('critical_battery');
  const [patternInputText, setPatternInputText] = useState<string>('400, 100, 100, 100, 400');
  const [customizerSuccessMsg, setCustomizerSuccessMsg] = useState<string>('');

  const testVibrationPattern = (id: string, pattern: number[]) => {
    if (activeTestingPatternId) return;

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(pattern);
    }

    setActiveTestingPatternId(id);
    playLocalSoundTest('sonar_chime', 40);

    let currentDelay = 0;

    pattern.forEach((duration, idx) => {
      const isVibrate = idx % 2 === 0;

      if (isVibrate) {
        window.setTimeout(() => {
          setVisualVibrationTicks(true);
        }, currentDelay);

        window.setTimeout(() => {
          setVisualVibrationTicks(false);
        }, currentDelay + duration);
      }

      currentDelay += duration;
    });

    window.setTimeout(() => {
      setActiveTestingPatternId(null);
      setVisualVibrationTicks(false);
    }, currentDelay + 100);
  };

  useEffect(() => {
    if (vibrationPatterns[editingPatternId]) {
      setPatternInputText(vibrationPatterns[editingPatternId].pattern.join(', '));
    }
  }, [editingPatternId, vibrationPatterns]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* OS Window 1: Alerts & Notifications Configurator */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md">
        {/* OS Window Title Bar */}
        <div className="bg-slate-900 border-b border-slate-850/80 px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5 shrink-0">
              <span
                className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer"
                title="Close"
              />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
            </div>
            <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2">
              Alerts &amp; Notifications Configurator
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>ONLINE</span>
          </div>
        </div>

        {/* Window Content */}
        <div className="p-5 sm:p-6 space-y-6 bg-slate-900/10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Column A: Delivery Toggles */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono border-b border-slate-800/80 pb-2">
                Alert Triggers &amp; Delivery Channels
              </h4>

              <div className="space-y-3">
                {/* Master Push */}
                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                    state.enablePushNotifications
                      ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                      : 'bg-slate-950/20 border-slate-850/80 text-slate-400 hover:border-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={!!state.enablePushNotifications}
                    onChange={(e) => onChange({ ...state, enablePushNotifications: e.target.checked })}
                    className="mt-0.5 rounded border-slate-800 text-emerald-500 focus:ring-emerald-500 bg-slate-950"
                  />
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold block text-white flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                      Push Notification Banners
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      Deliver real-time high-priority floating toast banners whenever a nearby camera scans your beacon.
                    </span>
                  </div>
                </label>

                {/* Master Haptic Buzz */}
                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                    state.enablePhoneBuzz
                      ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                      : 'bg-slate-950/20 border-slate-850/80 text-slate-400 hover:border-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={!!state.enablePhoneBuzz}
                    onChange={(e) => onChange({ ...state, enablePhoneBuzz: e.target.checked })}
                    className="mt-0.5 rounded border-slate-800 text-emerald-500 focus:ring-emerald-500 bg-slate-950"
                  />
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold block text-white flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                      Pocket Haptic Vibrations
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      Simulate immediate physical vibration ticks on your smartphone when recording handshakes trigger.
                    </span>
                  </div>
                </label>
              </div>

              <div className="pt-2 space-y-3">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Trigger on Specific Events
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-950/40 border border-slate-850/80 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={!!state.notifyOnChildEngaged}
                      onChange={(e) => onChange({ ...state, notifyOnChildEngaged: e.target.checked })}
                      className="rounded border-slate-800 text-emerald-500 bg-slate-950"
                    />
                    <span className="text-slate-300">Child Tag Scans</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-950/40 border border-slate-850/80 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={!!state.notifyOnVideoFound}
                      onChange={(e) => onChange({ ...state, notifyOnVideoFound: e.target.checked })}
                      className="rounded border-slate-800 text-emerald-500 bg-slate-950"
                    />
                    <span className="text-slate-300">Online Video Matches</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-950/40 border border-slate-850/80 cursor-pointer text-xs sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={!!state.notifyOnVideoDeleted}
                      onChange={(e) => onChange({ ...state, notifyOnVideoDeleted: e.target.checked })}
                      className="rounded border-slate-800 text-emerald-500 bg-slate-950"
                    />
                    <span className="text-slate-300">Retroactive Takedown Success Confirmations</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Column B: Alert Details Customizer & Sound Selection */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono border-b border-slate-800/80 pb-2">
                Display Filter &amp; Sound Chimes
              </h4>

              <div className="space-y-3">
                {/* Toggle Distance */}
                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                    state.notificationShowDistance !== false
                      ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                      : 'bg-slate-950/20 border-slate-850/80 text-slate-400 hover:border-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={state.notificationShowDistance !== false}
                    onChange={(e) => onChange({ ...state, notificationShowDistance: e.target.checked })}
                    className="mt-0.5 rounded border-slate-800 text-emerald-500 focus:ring-emerald-500 bg-slate-950"
                  />
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold block text-white">Display Device Distance</span>
                    <span className="text-[10px] text-slate-400 block">
                      Include simulated distance estimates (e.g. &quot;1.8m away&quot;) inside your banner alert
                      descriptions.
                    </span>
                  </div>
                </label>

                {/* Toggle Model */}
                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                    state.notificationShowModel !== false
                      ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                      : 'bg-slate-950/20 border-slate-850/80 text-slate-400 hover:border-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={state.notificationShowModel !== false}
                    onChange={(e) => onChange({ ...state, notificationShowModel: e.target.checked })}
                    className="mt-0.5 rounded border-slate-800 text-emerald-500 focus:ring-emerald-500 bg-slate-950"
                  />
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold block text-white">Display Smart Glasses / Device Model</span>
                    <span className="text-[10px] text-slate-400 block">
                      Show specific camera models (e.g. &quot;Meta Ray-Ban v3&quot;) or restrict display to generic labels
                      (e.g. &quot;a smart device&quot;).
                    </span>
                  </div>
                </label>
              </div>

              {/* Sound Selection Dropdown */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-850 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-300">Alert Chime Sound</span>
                  <span className="text-[10px] text-emerald-400 font-mono">Synthesizer Mode</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'sonar_chime', label: '🔊 Sonar Chime' },
                    { value: 'tactical_click', label: '🔊 Tactical Click' },
                    { value: 'silent_glow', label: '🔊 Silent Glow' },
                  ].map((chime) => (
                    <button
                      key={chime.value}
                      type="button"
                      onClick={() => {
                        const newSound = chime.value as any;
                        onChange({ ...state, notificationSound: newSound });
                        playLocalSoundTest(newSound, state.notificationSoundVolume || 80);
                      }}
                      className={`p-2 rounded-lg border text-xs text-center font-semibold transition-all ${
                        state.notificationSound === chime.value
                          ? 'bg-emerald-950/30 border-emerald-500 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {chime.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      playLocalSoundTest(state.notificationSound || 'sonar_chime', state.notificationSoundVolume || 80)
                    }
                    className="p-2 rounded-lg border text-xs text-center font-bold bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white"
                  >
                    ⚡ Test Chime
                  </button>
                </div>

                {/* Volume Slider */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between items-center text-[10px] text-slate-400">
                    <span>Chime Volume</span>
                    <span className="font-bold text-slate-200">
                      {state.notificationSoundVolume !== undefined ? state.notificationSoundVolume : 80}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={state.notificationSoundVolume !== undefined ? state.notificationSoundVolume : 80}
                    onChange={(e) => onChange({ ...state, notificationSoundVolume: parseInt(e.target.value) })}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Custom Configuration Section for Battery Percentage Threshold */}
          <div className="border-t border-slate-800/80 pt-6 mt-6 space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                <Battery className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
                  Hardware Battery Telemetry Alerts
                </h4>
                <p className="text-[10px] text-slate-400">
                  Configure personalized battery percentage thresholds for instant alert dispatches on all registered active
                  companion devices.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 bg-slate-950/40 p-4 border border-slate-850 rounded-xl">
              {/* Left: Custom Control Panel */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200">Enable Low-Battery Alerts</span>
                    <button
                      type="button"
                      id="toggle-low-battery-notifications-btn"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onChange({
                          ...state,
                          enableLowBatteryNotifications: !state.enableLowBatteryNotifications,
                        });
                      }}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        state.enableLowBatteryNotifications !== false ? 'bg-emerald-500/85' : 'bg-slate-800'
                      }`}
                      title={
                        state.enableLowBatteryNotifications !== false
                          ? 'Disable Low Battery Notifications'
                          : 'Enable Low Battery Notifications'
                      }
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          state.enableLowBatteryNotifications !== false ? 'translate-x-4' : 'translate-x-0 bg-slate-400'
                        }`}
                      />
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Deliver urgent push notifications and fire synchronized pocket haptics when wearable device batteries drop
                    below safety levels.
                  </p>
                </div>

                {/* Slider Control */}
                <div className="space-y-2 pt-2 border-t border-slate-900">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-slate-300">Custom Alert Threshold</span>
                    <span
                      className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${
                        (state.lowBatteryThreshold !== undefined ? state.lowBatteryThreshold : 20) <= 15
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : (state.lowBatteryThreshold !== undefined ? state.lowBatteryThreshold : 20) <= 25
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}
                    >
                      {state.lowBatteryThreshold !== undefined ? state.lowBatteryThreshold : 20}%
                    </span>
                  </div>
                  <input
                    type="range"
                    id="low-battery-threshold-input-slider"
                    min="5"
                    max="50"
                    step="1"
                    value={state.lowBatteryThreshold !== undefined ? state.lowBatteryThreshold : 20}
                    onChange={(e) => {
                      onChange({
                        ...state,
                        lowBatteryThreshold: parseInt(e.target.value),
                      });
                    }}
                    className="w-full accent-emerald-500 bg-slate-900 h-1.5 rounded-lg cursor-pointer"
                    title="Set custom battery threshold (5% - 50%)"
                  />
                  <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                    <span>5% (Critical)</span>
                    <span>20% (Default)</span>
                    <span>50% (High)</span>
                  </div>
                </div>

                {/* Simulate / Trigger Test Alert Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    id="test-battery-alert-btn"
                    disabled={state.enableLowBatteryNotifications === false}
                    onClick={() => {
                      const threshold = state.lowBatteryThreshold !== undefined ? state.lowBatteryThreshold : 20;
                      const entities = state.registeredEntities || [];
                      const targetDevice = entities.find((e) => e.isActive) || entities[0];
                      const deviceName = targetDevice ? targetDevice.name : 'Companion Beacon Tag';

                      if (onTriggerAlert) {
                        onTriggerAlert(
                          'Critical Battery Warning',
                          `Companion hardware '${deviceName}' battery drops below safe threshold (currently at ${Math.min(
                            targetDevice ? targetDevice.batteryPercent : 15,
                            threshold - 2
                          )}%, threshold set at ${threshold}%).`,
                          'battery_warning'
                        );
                      }

                      if (onAddLog) {
                        onAddLog({
                          deviceModel: 'BATTERY_TELEMETRY',
                          action: 'discovered',
                          shieldApplied: `ALERT DISPATCHED: ${deviceName.toUpperCase()} DROPPED BELOW ${threshold}%`,
                          distance: 0,
                          rotatedId: 'BATTERY_CRITICAL',
                        });
                      }
                    }}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-bold font-mono transition flex items-center justify-center gap-2 border ${
                      state.enableLowBatteryNotifications !== false
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20 cursor-pointer'
                        : 'bg-slate-900/40 border-slate-900 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <BatteryWarning className="w-3.5 h-3.5" />
                    Dispatch Test Low-Battery Alert
                  </button>
                </div>
              </div>

              {/* Right: Live Telemetry Preview */}
              <div className="space-y-3 bg-slate-950/65 p-3 rounded-lg border border-slate-900/60 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center border-b border-slate-900 pb-1.5 mb-2.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                      Registered Devices
                    </span>
                    <span className="text-[9px] text-slate-500 font-mono">Live Simulation</span>
                  </div>

                  <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-1">
                    {(state.registeredEntities || []).map((entity) => {
                      const threshold = state.lowBatteryThreshold !== undefined ? state.lowBatteryThreshold : 20;
                      const isLow = entity.batteryPercent <= threshold;

                      return (
                        <div key={entity.id} className="space-y-1">
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="text-slate-300 truncate max-w-[150px] font-medium">{entity.name}</span>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`font-mono font-bold ${isLow ? 'text-rose-400 animate-pulse' : 'text-slate-400'}`}
                              >
                                {entity.batteryPercent}%
                              </span>
                              {isLow ? (
                                <span className="text-[8px] px-1.5 py-0.5 rounded font-bold font-mono bg-rose-500/15 text-rose-400 border border-rose-500/25 animate-pulse">
                                  WARNING
                                </span>
                              ) : (
                                <span className="text-[8px] px-1.5 py-0.5 rounded font-bold font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                                  NOMINAL
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isLow ? 'bg-rose-500' : 'bg-emerald-400/80'
                              }`}
                              style={{ width: `${entity.batteryPercent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic Status summary footer */}
                <div className="text-[9px] text-slate-500 bg-slate-900/40 p-2 rounded border border-slate-900/50 font-mono flex items-center gap-2 mt-2">
                  <div className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </div>
                  <span>
                    {(() => {
                      const threshold = state.lowBatteryThreshold !== undefined ? state.lowBatteryThreshold : 20;
                      const lowDevices = (state.registeredEntities || []).filter((e) => e.batteryPercent <= threshold);
                      if (lowDevices.length > 0) {
                        return `Detected ${lowDevices.length} device(s) below custom threshold. ${
                          state.enableLowBatteryNotifications !== false ? 'Notifications will trigger.' : 'Notifications muted.'
                        }`;
                      }
                      return 'All companion devices operating above critical battery threshold.';
                    })()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* OS Window: Alert Customizer & Vibration Pattern Configurator */}
      <div
        id="vibration-alert-customizer"
        className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md"
      >
        {/* OS Window Title Bar */}
        <div className="bg-slate-900 border-b border-slate-850/80 px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5 shrink-0">
              <span
                className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer"
                title="Close"
              />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
            </div>
            <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2">
              Alert Customizer &amp; Vibration Pattern Configurator
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>HAPTIC ENGINE ACTIVE</span>
          </div>
        </div>

        {/* Window Content */}
        <div className="p-5 sm:p-6 bg-slate-900/10 space-y-6">
          <p className="text-xs text-slate-400 leading-relaxed">
            Personalize physical haptic feedback pulses transmitted to your smartphone or companion badge. This leverages the
            browser&apos;s native{' '}
            <code className="text-emerald-400 bg-slate-950 px-1 py-0.5 rounded font-mono font-bold">Vibration API</code> with
            custom millisecond sequences.
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Panel: Alert Type Selector */}
            <div className="lg:col-span-4 space-y-3">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block font-mono">
                Select Target Event Alert
              </span>
              <div className="space-y-2">
                {Object.entries(vibrationPatterns).map(([id, item]) => {
                  const isEditing = editingPatternId === id;
                  const isTesting = activeTestingPatternId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setEditingPatternId(id);
                        setCustomizerSuccessMsg('');
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer flex justify-between items-center ${
                        isEditing
                          ? 'bg-emerald-950/20 border-emerald-500 text-slate-200 shadow-[0_0_12px_rgba(16,185,129,0.1)]'
                          : 'bg-slate-950/30 border-slate-850 text-slate-400 hover:border-slate-800 hover:text-slate-300'
                      }`}
                    >
                      <div className="space-y-1">
                        <span className="text-xs font-bold block">{item.name}</span>
                        <span className="text-[9px] text-slate-500 block truncate max-w-[170px]">{item.desc}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        <span className="text-[9px] bg-slate-900 px-1.5 py-0.5 rounded font-mono text-slate-400 border border-slate-800">
                          {item.pattern.length} pulses
                        </span>
                        {isTesting && (
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Panel: Pattern Editor & Real-Time Test */}
            <div className="lg:col-span-8 bg-slate-950/40 p-5 border border-slate-850 rounded-xl space-y-5 flex flex-col justify-between">
              {(() => {
                const currentItem = vibrationPatterns[editingPatternId];
                if (!currentItem)
                  return <div className="text-slate-500 text-xs font-mono">Select an alert type above.</div>;

                const parsedArr = patternInputText
                  .split(',')
                  .map((x) => parseInt(x.trim()))
                  .filter((x) => !isNaN(x));
                const isValid = parsedArr.length > 0 && parsedArr.every((x) => x >= 0);
                const totalDuration = parsedArr.reduce((a, b) => a + b, 0);

                return (
                  <div className="space-y-4">
                    {/* Heading */}
                    <div className="flex justify-between items-start border-b border-slate-900 pb-3">
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                          <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                          Edit Pattern: {currentItem.name}
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">{currentItem.desc}</p>
                      </div>
                      <span className="text-[9px] bg-slate-900 text-emerald-400 border border-slate-850 px-2 py-0.5 rounded font-mono font-bold uppercase">
                        Active Customizer
                      </span>
                    </div>

                    {/* Live Pattern Testing & Fallback Visualizer */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-slate-950/60 p-4 border border-slate-900 rounded-lg">
                      <div className="md:col-span-4 flex flex-col items-center justify-center p-2">
                        <motion.div
                          animate={
                            visualVibrationTicks
                              ? {
                                  scale: [1, 1.15, 0.95, 1.1, 1],
                                  rotate: [0, -4, 4, -4, 0],
                                  x: [0, -3, 3, -3, 0],
                                }
                              : { scale: 1 }
                          }
                          transition={visualVibrationTicks ? { repeat: Infinity, duration: 0.15 } : {}}
                          className={`w-16 h-16 rounded-full flex items-center justify-center border transition-all duration-100 ${
                            visualVibrationTicks
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.4)]'
                              : 'bg-slate-900 border-slate-850 text-slate-500'
                          }`}
                        >
                          <Activity className={`w-7 h-7 ${visualVibrationTicks ? 'text-emerald-400' : 'text-slate-500'}`} />
                        </motion.div>
                        <span
                          className={`text-[8px] font-mono mt-2 block font-extrabold uppercase ${
                            visualVibrationTicks ? 'text-emerald-400 animate-pulse' : 'text-slate-500'
                          }`}
                        >
                          {visualVibrationTicks ? '⚡ Buzzing Device ⚡' : 'Standby / Idle'}
                        </span>
                      </div>

                      <div className="md:col-span-8 space-y-2">
                        <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block">
                          Dynamic Simulated Signal Stream
                        </span>
                        <div className="p-3 bg-slate-950 border border-slate-900 rounded-lg font-mono text-[10px] text-slate-300 space-y-1.5 relative overflow-hidden">
                          <div className="flex gap-0.5 items-end h-8 overflow-hidden">
                            {parsedArr.map((duration, index) => {
                              const isVibrate = index % 2 === 0;
                              const heightPct = isVibrate
                                ? 'h-full bg-emerald-500/80 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                                : 'h-1 bg-slate-800';
                              const widthPx = Math.min(Math.max(duration / 10, 8), 100);
                              return (
                                <div
                                  key={index}
                                  style={{ width: `${widthPx}px` }}
                                  className={`rounded-t transition-all ${heightPct}`}
                                  title={`${isVibrate ? 'Vibrate' : 'Delay'}: ${duration}ms`}
                                />
                              );
                            })}
                            {parsedArr.length === 0 && (
                              <div className="text-slate-500 text-xs italic flex items-center h-full">Empty sequence graph</div>
                            )}
                          </div>
                          <div className="flex justify-between text-[8px] text-slate-500 pt-1 border-t border-slate-900">
                            <span>T = 0ms</span>
                            <span>Total: {totalDuration}ms</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* User Custom Input Form */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="font-semibold text-slate-300">Custom Sequence (Milliseconds)</span>
                        <span
                          className={`font-mono font-bold px-1.5 py-0.5 rounded text-[9px] ${
                            isValid
                              ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                              : 'text-rose-400 bg-rose-500/10 border border-rose-500/20'
                          }`}
                        >
                          {isValid ? '✅ Formatted Correctly' : '❌ Needs integers (e.g. 200, 100)'}
                        </span>
                      </div>

                      <input
                        type="text"
                        value={patternInputText}
                        onChange={(e) => {
                          setPatternInputText(e.target.value);
                          setCustomizerSuccessMsg('');
                        }}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
                        placeholder="e.g. 200, 100, 200, 100, 400"
                      />
                      <p className="text-[9px] text-slate-500">
                        Enter comma-separated millisecond values. Even slots index vibration intervals, odd slots represent idle
                        pause gaps. E.g. <strong className="text-slate-400 font-mono">400, 100, 100</strong> translates to 400ms
                        buzz, 100ms silence, 100ms buzz.
                      </p>
                    </div>

                    {/* Quick Preset Selector */}
                    <div className="space-y-1.5">
                      <span className="text-[9px] font-mono font-bold text-slate-500 uppercase block">
                        Quick Presets / Inspiration Library
                      </span>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {[
                          { name: 'Long-Short-Long Pulse', pattern: [400, 100, 100, 100, 400] },
                          { name: 'Double Fast Tap', pattern: [100, 50, 100] },
                          { name: 'SOS Urgent Beacon', pattern: [100, 100, 100, 200, 200, 200, 100, 100, 100] },
                          { name: 'Rhythmic Heartbeat', pattern: [80, 80, 80, 300, 80, 80, 80] },
                          { name: 'Single Solid Alert', pattern: [500] },
                        ].map((preset, index) => (
                          <button
                            key={index}
                            type="button"
                            onClick={() => {
                              setPatternInputText(preset.pattern.join(', '));
                              playLocalSoundTest('tactical_click', 50);
                              setCustomizerSuccessMsg('');
                            }}
                            className="p-1.5 bg-slate-900 border border-slate-850 hover:border-slate-700 text-[10px] font-semibold text-slate-400 hover:text-slate-200 rounded text-left transition truncate block"
                          >
                            💡 {preset.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Success feedback line */}
                    {customizerSuccessMsg && (
                      <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-2.5 rounded-lg text-[10px] font-mono flex items-center gap-1.5 animate-fadeIn">
                        <Check className="w-3.5 h-3.5" />
                        {customizerSuccessMsg}
                      </div>
                    )}

                    {/* Save and Test Buttons */}
                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        disabled={activeTestingPatternId !== null}
                        onClick={() => testVibrationPattern(editingPatternId, parsedArr)}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold font-mono transition flex items-center justify-center gap-1.5 border ${
                          activeTestingPatternId !== null
                            ? 'bg-slate-900/40 border-slate-900 text-slate-600 cursor-not-allowed'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 cursor-pointer'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" />
                        {activeTestingPatternId === editingPatternId ? 'Simulating Pattern...' : 'Test Pattern'}
                      </button>

                      <button
                        type="button"
                        disabled={!isValid}
                        onClick={() => {
                          if (!isValid) return;
                          const updated = {
                            ...vibrationPatterns,
                            [editingPatternId]: {
                              ...currentItem,
                              pattern: parsedArr,
                            },
                          };
                          setVibrationPatterns(updated);
                          localStorage.setItem('blurbubble_custom_vibrations', JSON.stringify(updated));
                          setCustomizerSuccessMsg(
                            `Successfully saved updated pattern for '${currentItem.name}'! Persistent browser storage active.`
                          );
                          playLocalSoundTest('tactical_click', 80);

                          if (onAddLog) {
                            onAddLog({
                              deviceModel: 'HAPTIC_ENGINE',
                              action: 'discovered',
                              shieldApplied: `VIBRATION PATTERN RECONFIGURED: ${currentItem.name.toUpperCase()} => [${parsedArr.join(
                                ', '
                              )}]`,
                              distance: 0,
                              rotatedId: 'HAPTIC_CONFIG',
                            });
                          }
                        }}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                          isValid
                            ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-600 cursor-pointer shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                            : 'bg-slate-900 text-slate-600 border border-slate-950 cursor-not-allowed'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Save Updated Pattern
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* OS Window 2: Quick-Access System Preferences */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md">
        {/* OS Window Title Bar */}
        <div className="bg-slate-900 border-b border-slate-850/80 px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5 shrink-0">
              <span
                className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer"
                title="Close"
              />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
            </div>
            <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2">
              Quick-Access System Preferences
            </span>
          </div>
          <div className="text-[9px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-900/30 px-2 py-0.5 rounded">
            ACTIVE MODULES
          </div>
        </div>

        {/* Window Content */}
        <div className="p-5 sm:p-6 bg-slate-900/10 space-y-6">
          <p className="text-xs text-slate-400">
            A centralized control center to quickly tweak active shield levels, broadcast power range, connected SSI automaton
            triggers, and main theme styles.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Preference Item 1: Broadcast Switch */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-850 space-y-3">
              <div className="flex justify-between items-start">
                <span className="text-xs font-bold text-white block">Signal Transmission</span>
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold font-mono ${
                    state.isBroadcasting ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-900 text-slate-500'
                  }`}
                >
                  {state.isBroadcasting ? 'Broadcasting' : 'Silent'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">
                Main toggle for local BLE and WiFi-NAN opt-out packets.
              </p>
              <button
                type="button"
                onClick={() => onChange({ ...state, isBroadcasting: !state.isBroadcasting })}
                className={`w-full py-2 rounded-lg text-xs font-bold transition ${
                  state.isBroadcasting
                    ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                    : 'bg-emerald-500 text-slate-950 hover:bg-emerald-600'
                }`}
              >
                {state.isBroadcasting ? 'Disable Broadcast' : 'Enable Broadcast'}
              </button>
            </div>

            {/* Preference Item 2: Range Meters */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-850 space-y-3">
              <div className="flex justify-between items-start">
                <span className="text-xs font-bold text-white block">Signal Range</span>
                <span className="text-[10px] text-emerald-400 font-mono font-bold">{state.rangeMeters} Meters</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">Power consumption level for signal bubble radius.</p>
              <div className="space-y-1.5 pt-1">
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={state.rangeMeters}
                  onChange={(e) => onChange({ ...state, rangeMeters: parseInt(e.target.value) })}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
                <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                  <span>1m (Close)</span>
                  <span>50m (Max)</span>
                </div>
              </div>
            </div>

            {/* Preference Item 3: Shield Privacy Level */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-850 space-y-3">
              <div className="flex justify-between items-start">
                <span className="text-xs font-bold text-white block">Default Privacy Level</span>
                <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase">
                  {state.privacyLevel.replace('_', ' ')}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">Blur style requested during nearby device handshakes.</p>
              <select
                value={state.privacyLevel}
                onChange={(e) => onChange({ ...state, privacyLevel: e.target.value as PrivacyLevel })}
                className="w-full p-2 bg-slate-900 border border-slate-800 text-xs rounded-lg text-slate-200 focus:ring-emerald-500 focus:border-emerald-500 font-medium"
              >
                <option value="strict_blur">Gaussian Blur</option>
                <option value="pixelate">Pixelate Matrix</option>
                <option value="emoji">Emoji Overlay Mask</option>
                <option value="black_bar">Black Bar Censored</option>
                <option value="magic_removal">AI Magic Eraser</option>
              </select>
            </div>

            {/* Preference Item 4: SSID Automate Rule */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-850 space-y-3">
              <div className="flex justify-between items-start">
                <span className="text-xs font-bold text-white block">SSID Automation</span>
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold font-mono ${
                    state.wifiRulesEnabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-900 text-slate-500'
                  }`}
                >
                  {state.wifiRulesEnabled ? 'Auto SSID' : 'Disabled'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">
                Auto-broadcast rules triggered by Wi-Fi connections.
              </p>
              <button
                type="button"
                onClick={() => onChange({ ...state, wifiRulesEnabled: !state.wifiRulesEnabled })}
                className={`w-full py-2 rounded-lg text-xs font-bold border transition ${
                  state.wifiRulesEnabled
                    ? 'bg-emerald-950/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-950/20'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {state.wifiRulesEnabled ? 'SSID Rules On' : 'SSID Rules Off'}
              </button>
            </div>

            {/* Preference Item 5: Biometric Pin */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-850 space-y-3">
              <div className="flex justify-between items-start">
                <span className="text-xs font-bold text-white block">Security Lock</span>
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold font-mono ${
                    state.biometricLockEnabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-900 text-slate-500'
                  }`}
                >
                  {state.biometricLockEnabled ? 'Locked' : 'Open'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">PIN or fingerprint challenge for access control.</p>
              <button
                type="button"
                onClick={() => onChange({ ...state, biometricLockEnabled: !state.biometricLockEnabled })}
                className={`w-full py-2 rounded-lg text-xs font-bold border transition ${
                  state.biometricLockEnabled
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {state.biometricLockEnabled ? 'Disable Lock' : 'Enable Security Lock'}
              </button>
            </div>

            {/* Preference Item 6: Layout Reset */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-850 space-y-3">
              <div className="flex justify-between items-start">
                <span className="text-xs font-bold text-white block">Factory Defaults</span>
                <span className="text-[10px] text-slate-500 font-mono">STEALTH</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">
                Reset configuration profiles, clears counters and saved keys.
              </p>
              <button
                type="button"
                onClick={() => {
                  onChange({
                    ...state,
                    isBroadcasting: true,
                    privacyLevel: 'strict_blur',
                    rangeMeters: 12,
                    facialRecognitionOptOut: true,
                    dataRetentionPref: 'zero_retention',
                    enablePhoneBuzz: true,
                    enablePushNotifications: true,
                    notifyOnChildEngaged: true,
                    notifyOnVideoFound: true,
                    notifyOnVideoDeleted: true,
                    notificationSound: 'sonar_chime',
                    notificationMinDistance: 15,
                    notificationShowDistance: true,
                    notificationShowModel: true,
                    notificationSoundVolume: 80,
                    irDisruptionEnabled: true,
                    lidarInterferenceEnabled: true,
                    antiLipReadingEnabled: true,
                    acousticWatermarkingEnabled: true,
                    ultrasonicMicSaturationEnabled: true,
                    vocalScramblerEnabled: true,
                    theme: 'stealth',
                    biometricLockEnabled: false,
                    wifiRulesEnabled: true,
                    showMetricsBar: true,
                    showControlBar: true,
                    showAuditLogs: true,
                    showEmergencyButton: true,
                    showGuideButton: true,
                  });
                }}
                className="w-full py-2 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 hover:text-white transition"
              >
                Reset All Settings
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
