import { CitizenState, PrivacyLevel } from '../../types';

interface BeaconQuickPreferencesCardProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
}

export function BeaconQuickPreferencesCard({
  state,
  onChange,
}: BeaconQuickPreferencesCardProps) {
  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md">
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

      <div className="p-5 sm:p-6 bg-slate-900/10 space-y-6">
        <p className="text-xs text-slate-400">
          A centralized control center to quickly tweak active shield levels, broadcast power range, connected SSI automaton
          triggers, and main theme styles.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                onChange={(e) => onChange({ ...state, rangeMeters: parseInt(e.target.value, 10) })}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
              <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                <span>1m (Close)</span>
                <span>50m (Max)</span>
              </div>
            </div>
          </div>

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
  );
}
