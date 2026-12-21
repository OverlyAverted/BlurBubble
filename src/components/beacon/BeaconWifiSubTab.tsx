import { Trash2, Wifi } from 'lucide-react';
import { motion } from 'motion/react';
import React, { useState } from 'react';
import { CitizenState, PrivacyLevel, WifiTriggerRule } from '../../types';

interface BeaconWifiSubTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
}

export const BeaconWifiSubTab: React.FC<BeaconWifiSubTabProps> = ({ state, onChange }) => {
  const [newWifiSsid, setNewWifiSsid] = useState('');
  const [newWifiLabel, setNewWifiLabel] = useState('');
  const [newWifiPrivacy, setNewWifiPrivacy] = useState<PrivacyLevel>('strict_blur');
  const [newWifiBroadcast, setNewWifiBroadcast] = useState(true);
  const [newWifiFaceOptOut, setNewWifiFaceOptOut] = useState(true);
  const [isSimulatingWifi, setIsSimulatingWifi] = useState(false);
  const [isScanningWifiNetwork, setIsScanningWifiNetwork] = useState(false);
  const [scannedWifiNetworks, setScannedWifiNetworks] = useState<
    Array<{ ssid: string; label: string; privacyLevel: PrivacyLevel; dbm: number }>
  >([]);
  const [scannedWifiSuccess, setScannedWifiSuccess] = useState<string | null>(null);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg">
            <Wifi className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-white text-sm">WiFi Recognition &amp; Automation</h3>
            <p className="text-[11px] text-slate-400">
              Simulate SSID triggers to preview automatic profile switching (browsers restrict reading live OS WiFi SSIDs).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-slate-950 border border-slate-900 rounded-xl px-3 py-1.5">
          <span className="text-[10px] uppercase font-mono font-bold text-slate-400">Auto-Triggers:</span>
          <button
            type="button"
            id="wifi-automation-toggle"
            onClick={() => onChange({ ...state, wifiRulesEnabled: !state.wifiRulesEnabled })}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              state.wifiRulesEnabled ? 'bg-emerald-500' : 'bg-slate-800'
            }`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${state.wifiRulesEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
          </button>
        </div>
      </div>

      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-[10px] text-slate-400 uppercase font-semibold font-mono">Simulate Wireless Connection</label>
          <select
            id="wifi-simulator-select"
            value={state.currentWifiSsid || ''}
            disabled={isSimulatingWifi}
            onChange={(e) => {
              const value = e.target.value;
              setIsSimulatingWifi(true);
              setTimeout(() => {
                onChange({ ...state, currentWifiSsid: value });
                setIsSimulatingWifi(false);
              }, 500);
            }}
            className="w-full bg-slate-950 border border-slate-900 rounded-lg px-3 py-2 text-xs text-slate-200"
          >
            <option value="">-- Disconnect WiFi --</option>
            <option value="Starbucks_Guest_WiFi">Starbucks_Guest_WiFi</option>
            <option value="HQ_Corporate_Secure">HQ_Corporate_Secure</option>
            <option value="Gold_Gym_Member">Gold_Gym_Member</option>
            {state.wifiRules
              ?.filter((r) => !['Starbucks_Guest_WiFi', 'HQ_Corporate_Secure', 'Gold_Gym_Member'].includes(r.ssid))
              .map((rule) => (
                <option key={rule.id} value={rule.ssid}>{rule.ssid} ({rule.label})</option>
              ))}
          </select>
        </div>
        <div className="bg-slate-950/60 border border-slate-950 rounded-xl p-3.5 text-xs space-y-1">
          <div>Shield Style: <span className="font-mono text-emerald-400 font-bold uppercase">{state.privacyLevel.replace('_', ' ')}</span></div>
          <div>Broadcast: <span className="font-mono text-emerald-400 font-bold">{state.isBroadcasting ? 'ACTIVE' : 'OFF'}</span></div>
          <div>Face Opt-Out: <span className="font-mono text-emerald-400 font-bold">{state.facialRecognitionOptOut ? 'ARMED' : 'OFF'}</span></div>
        </div>
      </div>

      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Sample SSID Presets</h4>
          <button
            type="button"
            onClick={() => {
              setIsScanningWifiNetwork(true);
              setTimeout(() => {
                setScannedWifiNetworks([
                  { ssid: 'Costa_Coffee_WPA3', label: 'Costa Coffee Shop', privacyLevel: 'strict_blur', dbm: -52 },
                  { ssid: 'Oakwood_High_Guest', label: 'Oakwood High School Zone', privacyLevel: 'magic_removal', dbm: -67 },
                  { ssid: 'Home_Secured_AX', label: 'Home Sanctuary', privacyLevel: 'none', dbm: -38 },
                ]);
                setIsScanningWifiNetwork(false);
                setScannedWifiSuccess('Sample SSID profiles loaded.');
              }, 600);
            }}
            disabled={isScanningWifiNetwork}
            className="px-3.5 py-1.5 bg-emerald-500 text-slate-950 text-[10px] font-bold uppercase rounded-lg whitespace-nowrap"
          >
            {isScanningWifiNetwork ? 'Loading...' : 'Load Sample SSIDs'}
          </button>
        </div>
        {scannedWifiSuccess && <div className="text-[10px] text-emerald-400 font-mono">{scannedWifiSuccess}</div>}
        {scannedWifiNetworks.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {scannedWifiNetworks.map((net) => (
              <div key={net.ssid} className="bg-slate-950/60 border border-slate-900 rounded-xl p-3 space-y-2">
                <div className="flex justify-between text-[10px] font-mono">
                  <span className="text-slate-300 font-bold truncate">{net.ssid}</span>
                  <span className="text-emerald-400 tabular-nums">{net.dbm} dBm</span>
                </div>
                <button
                  type="button"
                  onClick={() => { setNewWifiSsid(net.ssid); setNewWifiLabel(net.label); setNewWifiPrivacy(net.privacyLevel); }}
                  className="w-full py-1 bg-slate-900 text-emerald-400 text-[9px] font-bold uppercase rounded-lg border border-slate-800"
                >
                  Use Profile
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 space-y-4">
        <h4 className="text-xs font-bold text-white uppercase tracking-wider">Add SSID Automation Trigger</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input type="text" id="wifi-ssid-input" placeholder="WiFi SSID" value={newWifiSsid} onChange={(e) => setNewWifiSsid(e.target.value)} className="bg-slate-950 border border-slate-850 rounded-lg px-3 py-1.5 text-xs text-white" />
          <input type="text" id="wifi-label-input" placeholder="Venue Label" value={newWifiLabel} onChange={(e) => setNewWifiLabel(e.target.value)} className="bg-slate-950 border border-slate-850 rounded-lg px-3 py-1.5 text-xs text-white" />
          <select value={newWifiPrivacy} onChange={(e) => setNewWifiPrivacy(e.target.value as PrivacyLevel)} className="bg-slate-950 border border-slate-850 rounded-lg px-3 py-1.5 text-xs text-white">
            <option value="strict_blur">Gaussian Blur</option>
            <option value="magic_removal">Magic Eraser</option>
            <option value="pixelate">Mosaic Pixelation</option>
            <option value="emoji">Emoji Overlay</option>
            <option value="black_bar">Black-Bar Mask</option>
            <option value="none">None (Opt-In)</option>
          </select>
          <div className="flex items-center gap-4 text-xs text-slate-300">
            <label className="flex items-center gap-2"><input type="checkbox" checked={newWifiBroadcast} onChange={(e) => setNewWifiBroadcast(e.target.checked)} /> Broadcast</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={newWifiFaceOptOut} onChange={(e) => setNewWifiFaceOptOut(e.target.checked)} /> Face Opt-Out</label>
          </div>
        </div>
        <button
          type="button"
          id="add-wifi-rule-btn"
          disabled={!newWifiSsid.trim() || !newWifiLabel.trim()}
          onClick={() => {
            const newRule: WifiTriggerRule = {
              id: 'wifi-' + Date.now(),
              ssid: newWifiSsid.trim(),
              label: newWifiLabel.trim(),
              privacyLevel: newWifiPrivacy,
              broadcastEnabled: newWifiBroadcast,
              facialRecognitionOptOut: newWifiFaceOptOut,
              isActive: true,
            };
            onChange({ ...state, wifiRules: [...(state.wifiRules || []), newRule] });
            setNewWifiSsid('');
            setNewWifiLabel('');
          }}
          className="px-5 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold text-xs disabled:opacity-40 whitespace-nowrap"
        >
          Add WiFi Automation Rule
        </button>
      </div>

      <div className="space-y-3">
        {(state.wifiRules || []).map((rule) => (
          <div key={rule.id} id={`wifi-rule-${rule.id}`} className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-xs">{rule.label}</span>
                <span className="text-[10px] font-mono text-slate-400">{rule.ssid}</span>
              </div>
              <span className="text-[10px] text-slate-400">{rule.privacyLevel.replace('_', ' ')}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChange({ ...state, wifiRules: (state.wifiRules || []).map((r) => (r.id === rule.id ? { ...r, isActive: !r.isActive } : r)) })}
                className={`text-[10px] font-bold px-3 py-1.5 rounded-lg border whitespace-nowrap ${
                  rule.isActive ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-slate-950 border-slate-900 text-slate-500'
                }`}
              >
                {rule.isActive ? 'Trigger Armed' : 'Silenced'}
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...state, wifiRules: (state.wifiRules || []).filter((r) => r.id !== rule.id) })}
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
};
