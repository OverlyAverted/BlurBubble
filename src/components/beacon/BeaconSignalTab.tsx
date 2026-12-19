import { BellRing, HelpCircle, Lock, ShieldAlert, Users, Zap } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import React, { useState } from 'react';
import { DetectionLog, CitizenState, PrivacyLevel } from '../../types';
import { BeaconSignalAcousticSection } from './BeaconSignalAcousticSection';
import { BeaconSignalMatrixSection } from './BeaconSignalMatrixSection';
import { BeaconSignalOpticalSection } from './BeaconSignalOpticalSection';
import { BeaconSignalRadarSection } from './BeaconSignalRadarSection';
import { BeaconSignalScheduleSection } from './BeaconSignalScheduleSection';

interface BeaconSignalTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  setActiveTab: (tab: string) => void;
  setHelpTopic: (topic: string | null) => void;
  handleCoercionPurge: () => void;
  isHoldingWipe: boolean;
  setIsHoldingWipe: React.Dispatch<React.SetStateAction<boolean>>;
  wipeHoldSeconds: number;
  timeLeft: number;
  uuidTimeLeft: number;
  signalNoise: Record<string, number>;
  privacyOptions: {
    value: PrivacyLevel;
    label: string;
    desc: string;
    icon: React.ReactNode;
    colorClass: string;
  }[];
  familyMembers: Array<{
    id: string;
    name: string;
    relation: string;
    deviceName: string;
    status: string;
    battery: number;
  }>;
  simulationMode: 'real' | 'simulated';
  setSimulationMode: React.Dispatch<React.SetStateAction<'real' | 'simulated'>>;
  simulatedTime: string;
  setSimulatedTime: React.Dispatch<React.SetStateAction<string>>;
  simulatedDay: string;
  setSimulatedDay: React.Dispatch<React.SetStateAction<string>>;
  activeScheduledSlotName: string;
}

export const BeaconSignalTab: React.FC<BeaconSignalTabProps> = ({
  state,
  onChange,
  onAddLog,
  setActiveTab,
  setHelpTopic,
  handleCoercionPurge,
  isHoldingWipe,
  setIsHoldingWipe,
  wipeHoldSeconds,
  timeLeft,
  uuidTimeLeft,
  signalNoise,
  privacyOptions,
  familyMembers,
  simulationMode,
  setSimulationMode,
  simulatedTime,
  setSimulatedTime,
  simulatedDay,
  setSimulatedDay,
  activeScheduledSlotName,
}) => {
  const [isSyncingFamily, setIsSyncingFamily] = useState(false);

  const activeEntities = state.registeredEntities?.filter((e) => e.isActive) || [];
  const trackedBatteryEntity =
    activeEntities.find((e) => e.type === 'phone') || activeEntities[0] || state.registeredEntities?.[0];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center justify-between p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
        <div className="space-y-1 pr-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Do Not Record Status (Signal Beacon)
          </span>
          <p className="text-sm font-semibold text-white">
            {state.isBroadcasting ? 'Broadcasting "Do Not Record" Signal' : 'Signal Offline / Hidden Mode'}
          </p>
          <p className="text-[10px] text-slate-400">
            Models RFC-9402 BLE/WiFi-NAN opt-out packets instructing nearby cameras and glasses to mask your coordinates.
          </p>
        </div>
        <button
          id="beacon-toggle-btn"
          type="button"
          onClick={() => onChange({ ...state, isBroadcasting: !state.isBroadcasting })}
          className={`px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wide transition shadow-lg shrink-0 ${
            state.isBroadcasting
              ? 'bg-emerald-500 hover:bg-emerald-600 text-slate-950'
              : 'bg-slate-850 hover:bg-slate-800 border border-slate-700 text-slate-300'
          }`}
        >
          {state.isBroadcasting ? 'Broadcasting ON' : 'Broadcasting OFF'}
        </button>
      </div>

      <BeaconSignalRadarSection
        state={state}
        onChange={onChange}
        onAddLog={onAddLog}
        timeLeft={timeLeft}
        uuidTimeLeft={uuidTimeLeft}
        signalNoise={signalNoise}
        activeEntities={activeEntities}
      />

      {/* Censor Shield Mode */}
      <div className="space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          Censor Shield Mode
          <button
            type="button"
            onClick={() => setHelpTopic('privacy-levels')}
            className="p-0.5 rounded-full text-slate-500 hover:text-blue-400 hover:bg-slate-800 transition"
            title="What are the shield modes?"
          >
            <HelpCircle className="w-3.5 h-3.5 text-blue-400/80 animate-pulse" />
          </button>
        </span>

        <div className="grid grid-cols-1 gap-2.5">
          {privacyOptions.map((opt) => {
            const isActive = state.privacyLevel === opt.value;
            return (
              <button
                id={`shield-option-${opt.value}`}
                key={opt.value}
                type="button"
                onClick={() => onChange({ ...state, privacyLevel: opt.value })}
                disabled={!state.isBroadcasting}
                className={`flex items-start gap-4 p-3.5 rounded-xl border text-left transition ${
                  isActive
                    ? opt.value === 'magic_removal'
                      ? 'border-emerald-500 bg-emerald-950/20 text-white'
                      : 'border-slate-300 bg-slate-850 text-white'
                    : 'border-slate-800 bg-slate-950/20 hover:bg-slate-900/40 text-slate-400'
                } ${!state.isBroadcasting ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <div className={`p-2 rounded-lg ${isActive ? 'bg-slate-850' : 'bg-slate-900'}`}>{opt.icon}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{opt.label}</span>
                    {isActive && (
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded-full uppercase font-bold ${
                          opt.value === 'magic_removal' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-white'
                        }`}
                      >
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-normal">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <BeaconSignalAcousticSection state={state} onChange={onChange} onAddLog={onAddLog} />

      <BeaconSignalScheduleSection
        state={state}
        onChange={onChange}
        simulationMode={simulationMode}
        setSimulationMode={setSimulationMode}
        simulatedTime={simulatedTime}
        setSimulatedTime={setSimulatedTime}
        simulatedDay={simulatedDay}
        setSimulatedDay={setSimulatedDay}
        activeScheduledSlotName={activeScheduledSlotName}
      />

      {/* Haptic Alert & Push Notification Core */}
      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4 pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-emerald-400 animate-pulse" />
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Haptic Alert &amp; Push Notification Core</h4>
          </div>
          <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded text-[9px] font-mono">
            ACTIVE SENSORS SYNCED
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Configure pocket phone vibration feedback and alert notifications when nearby AI devices or trackers interact with your profile.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-900 text-xs">
          <div className="space-y-3.5">
            <label className="flex items-center justify-between cursor-pointer group">
              <div className="space-y-0.5 pr-2">
                <span className="text-slate-300 font-semibold group-hover:text-white transition">Pocket Phone Vibration Buzz</span>
                <p className="text-[10px] text-slate-500 leading-snug">Vibrates phone via Vibration API when shielding triggers.</p>
              </div>
              <input
                type="checkbox"
                checked={state.enablePhoneBuzz ?? true}
                onChange={(e) => onChange({ ...state, enablePhoneBuzz: e.target.checked })}
                className="w-4 h-4 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer group">
              <div className="space-y-0.5 pr-2">
                <span className="text-slate-300 font-semibold group-hover:text-white transition">In-App Push Notifications</span>
                <p className="text-[10px] text-slate-500 leading-snug">Displays pop-up banners for real-time compliance events.</p>
              </div>
              <input
                type="checkbox"
                checked={state.enablePushNotifications ?? true}
                onChange={(e) => onChange({ ...state, enablePushNotifications: e.target.checked })}
                className="w-4 h-4 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer group">
              <div className="space-y-0.5 pr-2">
                <span className="text-slate-300 font-semibold group-hover:text-white transition">Child &amp; Asset Protection Alerts</span>
                <p className="text-[10px] text-slate-500 leading-snug">Notifies you if protected dependent tags are targeted.</p>
              </div>
              <input
                type="checkbox"
                checked={state.notifyOnChildEngaged ?? true}
                onChange={(e) => onChange({ ...state, notifyOnChildEngaged: e.target.checked })}
                className="w-4 h-4 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
              />
            </label>
          </div>

          <div className="space-y-3.5 border-t md:border-t-0 md:border-l border-slate-900 pt-3.5 md:pt-0 md:pl-4">
            <label className="flex items-center justify-between cursor-pointer group">
              <div className="space-y-0.5 pr-2">
                <span className="text-slate-300 font-semibold group-hover:text-white transition">Online Video Discovery Alerts</span>
                <p className="text-[10px] text-slate-500 leading-snug">Alerts when the crawler simulator flags matching media.</p>
              </div>
              <input
                type="checkbox"
                checked={state.notifyOnVideoFound ?? true}
                onChange={(e) => onChange({ ...state, notifyOnVideoFound: e.target.checked })}
                className="w-4 h-4 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer group">
              <div className="space-y-0.5 pr-2">
                <span className="text-slate-300 font-semibold group-hover:text-white transition">Online Video Deletion/Blur Success</span>
                <p className="text-[10px] text-slate-500 leading-snug">Confirms when a simulated online match is blurred.</p>
              </div>
              <input
                type="checkbox"
                checked={state.notifyOnVideoDeleted ?? true}
                onChange={(e) => onChange({ ...state, notifyOnVideoDeleted: e.target.checked })}
                className="w-4 h-4 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
              />
            </label>

            <div className="pt-2">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block mb-1.5">Simulation Playground</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const testModels = ['Meta Ray-Ban v3', 'Snap Spectacles Pro', 'Apple Vision Wear v2'];
                    const selectedModel = testModels[Math.floor(Math.random() * testModels.length)];
                    const distance = parseFloat((Math.random() * 5 + 1).toFixed(1));
                    window.dispatchEvent(
                      new CustomEvent('trigger-test-alert', {
                        detail: {
                          title: 'Bystander Alert (Mock)',
                          body: `Intercepted scanning by ${selectedModel} at ${distance}m. Active blur filter enforced.`,
                          type: 'blocking',
                        },
                      })
                    );
                  }}
                  className="bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 font-bold py-1.5 rounded text-[10px] transition text-center"
                >
                  Test Shield Alert
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const tagLabel = activeEntities.length > 0 ? activeEntities[0].name : "Lily's Backpack";
                    window.dispatchEvent(
                      new CustomEvent('trigger-test-alert', {
                        detail: {
                          title: 'Child Tag Security Event',
                          body: `Sensor detected nearby scan targeting "${tagLabel}". Active blurring engaged!`,
                          type: 'child_blocking',
                        },
                      })
                    );
                  }}
                  className="bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 text-purple-400 font-bold py-1.5 rounded text-[10px] transition text-center"
                >
                  Test Child Tag Alert
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Battery Saver & Family Shield Sync Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Battery Saver Mode */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4 relative overflow-hidden flex flex-col justify-between">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className={`w-4 h-4 ${state.batterySaverActive ? 'text-amber-400 animate-bounce' : 'text-slate-400'}`} />
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Battery Saver Mode</h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const active = !state.batterySaverActive;
                    const updatedMeters = active ? Math.min(state.rangeMeters, 8) : state.rangeMeters;
                    onChange({ ...state, batterySaverActive: active, rangeMeters: updatedMeters });
                    window.dispatchEvent(
                      new CustomEvent('trigger-test-alert', {
                        detail: {
                          title: active ? 'Battery Saver Active' : 'Battery Saver Disengaged',
                          body: active
                            ? 'Signal transmission interval throttled to 1.2s. Range capped to 8m to conserve active battery.'
                            : 'High-fidelity real-time scans re-established. Full signal range active.',
                          type: 'schedule_update',
                        },
                      })
                    );
                  }}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    state.batterySaverActive ? 'bg-amber-400' : 'bg-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                      state.batterySaverActive ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Optimizes modeled transmit interval and caps simulated broadcast radius to extend wearable runtime.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-850 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider transition-all duration-300 ${
                        state.intelligentBatteryOptimization ? 'text-emerald-400 font-extrabold' : 'text-slate-300 font-bold'
                      }`}
                    >
                      Battery Optimization
                    </span>
                    <AnimatePresence>
                      {state.intelligentBatteryOptimization && (
                        <motion.span
                          initial={{ opacity: 0, scale: 0.8, x: -5 }}
                          animate={{ opacity: 1, scale: 1, x: 0 }}
                          exit={{ opacity: 0, scale: 0.8, x: -5 }}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] font-mono font-black bg-emerald-500/15 border border-emerald-500/30 text-emerald-400"
                        >
                          ENERGY SAVING
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                  <span className="text-[9px] text-slate-500">
                    Scales modeled BLE broadcast frequency dynamically as device charge drops.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ ...state, intelligentBatteryOptimization: !state.intelligentBatteryOptimization })}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    state.intelligentBatteryOptimization ? 'bg-emerald-500' : 'bg-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                      state.intelligentBatteryOptimization ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {(() => {
                const battery = trackedBatteryEntity ? trackedBatteryEntity.batteryPercent : 88;
                const deviceName = trackedBatteryEntity ? trackedBatteryEntity.name : 'Companion Device';
                let frequency = '10.0 Hz';
                let intervalMs = '100 ms';
                let desc = 'Standard broadcast rate. Absolute coverage fidelity.';
                let colorClass = 'text-slate-300';

                if (state.intelligentBatteryOptimization && trackedBatteryEntity) {
                  if (battery >= 80) {
                    frequency = '10.0 Hz';
                    intervalMs = '100 ms';
                    desc = 'Optimal level. Peak transmit fidelity active.';
                    colorClass = 'text-emerald-400';
                  } else if (battery >= 60) {
                    frequency = '7.5 Hz';
                    intervalMs = '133 ms';
                    desc = 'High level. Adaptive frequency control active.';
                    colorClass = 'text-emerald-400/90';
                  } else if (battery >= 35) {
                    frequency = '5.0 Hz';
                    intervalMs = '200 ms';
                    desc = 'Moderate level. Throttling frequency to preserve battery.';
                    colorClass = 'text-emerald-500/80';
                  } else if (battery >= 15) {
                    frequency = '2.5 Hz';
                    intervalMs = '400 ms';
                    desc = 'Low battery. Extended sleep cycle active.';
                    colorClass = 'text-amber-400';
                  } else if (battery >= 10) {
                    frequency = '1.0 Hz';
                    intervalMs = '1000 ms';
                    desc = 'Battery warning. Emergency low pulse enabled.';
                    colorClass = 'text-rose-400 animate-pulse';
                  } else {
                    frequency = '0.2 Hz';
                    intervalMs = '5000 ms';
                    desc = 'Deep battery saver. Extreme standby preservation.';
                    colorClass = 'text-rose-500 font-bold animate-pulse';
                  }
                } else if (state.batterySaverActive) {
                  frequency = '1.2 Hz';
                  intervalMs = '830 ms';
                  desc = 'Eco-Pulse mode active (fixed throttle).';
                  colorClass = 'text-amber-400';
                }

                return (
                  <div className="p-3 bg-slate-950/70 border border-slate-900 rounded-lg space-y-1.5">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-500">TRACKED DEVICE</span>
                      <span className="text-white font-semibold truncate max-w-[150px]">
                        {deviceName} ({battery}%)
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-500">BLE TX FREQUENCY</span>
                      <span className={`font-bold ${colorClass}`}>
                        {frequency} ({intervalMs} interval)
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-400 italic pt-1 border-t border-slate-900/40">{desc}</p>
                  </div>
                );
              })()}
            </div>

            <div className="pt-3 border-t border-slate-900 space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-slate-500 uppercase font-mono">SIMULATE ACTIVE DEVICE BATTERY</span>
                <span className="text-white font-bold font-mono">
                  {trackedBatteryEntity ? `${trackedBatteryEntity.batteryPercent}%` : 'No Active Device'}
                </span>
              </div>
              {trackedBatteryEntity ? (
                <div className="space-y-1">
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={trackedBatteryEntity.batteryPercent}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onChange({
                        ...state,
                        registeredEntities: state.registeredEntities.map((t) =>
                          t.id === trackedBatteryEntity.id ? { ...t, batteryPercent: val } : t
                        ),
                      });
                    }}
                    className="w-full accent-emerald-500 bg-slate-950 h-1.5 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                    <span className="text-rose-500">1%</span>
                    <span className="text-rose-400 font-bold">10% Crit Alert</span>
                    <span className="text-amber-400 font-bold">15% Low Alert</span>
                    <span>100%</span>
                  </div>
                </div>
              ) : (
                <p className="text-[9px] text-slate-500 italic">No devices found. Add a smart tag or active phone in the Directory.</p>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-950 space-y-2">
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-slate-500">TAG DISCHARGE RATE</span>
              <span className={state.batterySaverActive ? 'text-emerald-400' : 'text-amber-400'}>
                {state.batterySaverActive ? '0.38%/hr (Eco-Pulse)' : '1.25%/hr (High-Fidelity)'}
              </span>
            </div>
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-slate-500">ESTIMATED RUNTIME</span>
              <span className="text-white font-bold">
                {state.batterySaverActive ? '48.5 Hours (+18h Saved)' : '14.8 Hours (Peak power)'}
              </span>
            </div>
          </div>
        </div>

        {/* Family Shield Sync & Coercion & Optical IR/LiDAR */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className={`w-4 h-4 ${state.familyShieldSync ? 'text-blue-400 animate-pulse' : 'text-slate-400'}`} />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Family Shield Sync</h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  const active = !state.familyShieldSync;
                  onChange({
                    ...state,
                    familyShieldSync: active,
                    familyShieldSyncStatus: active ? 'synchronized' : 'disabled',
                  });
                  if (active) {
                    setIsSyncingFamily(true);
                    setTimeout(() => setIsSyncingFamily(false), 1600);
                  }
                }}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  state.familyShieldSync ? 'bg-blue-500' : 'bg-slate-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                    state.familyShieldSync ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Coordinated family mesh model sharing privacy rule profiles across linked household tags.
            </p>
          </div>

          {state.familyShieldSync ? (
            <div className="space-y-2.5 pt-3 border-t border-slate-950 text-[10px]">
              {isSyncingFamily ? (
                <div className="space-y-1 bg-slate-950 p-2.5 rounded border border-slate-900/80">
                  <div className="w-full bg-slate-850 h-1 rounded-full overflow-hidden">
                    <div className="bg-blue-400 h-full w-2/3 animate-pulse" />
                  </div>
                  <span className="text-[9px] font-mono text-blue-400 block text-center animate-pulse">
                    SYNCING FAMILY MESH PROFILES...
                  </span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 uppercase font-bold text-[9px]">Mesh Sync Group</span>
                    <span className="text-blue-400 font-mono font-bold">{familyMembers.length} Active Members</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 font-sans">
                    {familyMembers.map((member) => (
                      <div key={member.id} className="flex items-center justify-between p-1.5 bg-slate-900/40 border border-slate-800 rounded">
                        <div className="flex items-center gap-1.5">
                          <span>👤</span>
                          <span className="text-white font-semibold">
                            {member.name} ({member.relation})
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[9px] font-mono text-slate-400">
                          <span>{member.deviceName}</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span className="text-emerald-400 uppercase font-bold">Synced</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-2 text-slate-600 text-[10px] italic pt-3 border-t border-slate-950">
              Family synchronization is disabled. Engage toggle above to synchronize.
            </div>
          )}

          {/* Emergency Coercion Defense */}
          <div className="bg-red-950/10 border border-red-900/30 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-red-500">
              <ShieldAlert className="w-4 h-4 animate-pulse text-red-500" />
              <h4 className="text-xs font-black tracking-wider uppercase font-mono">Emergency Coercion Defense</h4>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
              Triggers a <strong>Local Sanitization Purge</strong> clearing registered face profiles, WiFi rules, synced tags, and logs from this device.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                id="simulate-shake-btn"
                onClick={handleCoercionPurge}
                className="flex-1 bg-red-950/40 hover:bg-red-950/75 border border-red-900/40 hover:border-red-500 text-red-400 font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition"
              >
                📳 Simulate Phone Shake (4.5G)
              </button>
              <button
                type="button"
                id="hold-purge-btn"
                onMouseDown={() => setIsHoldingWipe(true)}
                onMouseUp={() => setIsHoldingWipe(false)}
                onMouseLeave={() => setIsHoldingWipe(false)}
                onTouchStart={() => setIsHoldingWipe(true)}
                onTouchEnd={() => setIsHoldingWipe(false)}
                className={`flex-1 relative border font-extrabold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition overflow-hidden select-none ${
                  isHoldingWipe
                    ? 'bg-red-600 text-white border-red-500'
                    : 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/20'
                }`}
              >
                {isHoldingWipe ? (
                  <>
                    <div
                      className="absolute left-0 top-0 h-full bg-red-800 transition-all duration-1000"
                      style={{ width: `${(wipeHoldSeconds / 2) * 100}%`, zIndex: 0 }}
                    />
                    <span className="relative z-10 animate-pulse">HOLDING... {2 - wipeHoldSeconds}s</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Hold 2s to Wipe Device</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <BeaconSignalOpticalSection
            state={state}
            onChange={onChange}
            onAddLog={onAddLog}
            onOpenExperimentalLab={() => setActiveTab('experimental')}
          />
        </div>

        <BeaconSignalMatrixSection
          state={state}
          onChange={onChange}
          onAddLog={onAddLog}
          activeEntities={activeEntities}
        />
      </div>
    </motion.div>
  );
};
