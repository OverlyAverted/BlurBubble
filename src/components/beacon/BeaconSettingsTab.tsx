import {
Battery,
BatteryWarning,
Bell,
Sliders,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CitizenState,DetectionLog } from '../../types';
import { BeaconQuickPreferencesCard } from './BeaconQuickPreferencesCard';
import { BeaconVibrationCustomizer } from './BeaconVibrationCustomizer';

interface BeaconSettingsTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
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
                  {([
                    { value: 'sonar_chime', label: '🔊 Sonar Chime' },
                    { value: 'tactical_click', label: '🔊 Tactical Click' },
                    { value: 'silent_glow', label: '🔊 Silent Glow' },
                  ] as const).map((chime) => (
                    <button
                      key={chime.value}
                      type="button"
                      onClick={() => {
                        const newSound = chime.value;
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

      <BeaconVibrationCustomizer
        onAddLog={onAddLog}
        playLocalSoundTest={playLocalSoundTest}
      />

      <BeaconQuickPreferencesCard state={state} onChange={onChange} />
    </motion.div>
  );
}
