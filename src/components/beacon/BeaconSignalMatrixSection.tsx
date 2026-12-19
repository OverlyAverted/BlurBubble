import { Bluetooth, Fingerprint, Lock, Radio, Tag, Volume2, Wifi, Zap } from 'lucide-react';
import React from 'react';
import { DetectionLog, CitizenState, RegisteredEntity } from '../../types';

interface BeaconSignalMatrixSectionProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  activeEntities: RegisteredEntity[];
}

export const BeaconSignalMatrixSection: React.FC<BeaconSignalMatrixSectionProps> = ({
  state,
  onChange,
  onAddLog,
  activeEntities,
}) => {
  const allMasterActive =
    state.isBroadcasting &&
    state.wifiRulesEnabled &&
    state.acousticWatermarkingEnabled &&
    state.registeredEntities.every((e) => e.isActive) &&
    state.irDisruptionEnabled &&
    state.wifi7MacOptOutEnabled &&
    state.auracastSquelchEnabled &&
    state.uwbDistanceScramblerEnabled;

  const channels = [
    {
      id: 'btn-beacon-toggle-ble',
      title: 'BLE (RFC-9402)',
      desc: '12-byte rotating ephemeral tokens on BLE UUID 0xFE69.',
      checked: state.isBroadcasting,
      onLabel: 'TRANSMITTING',
      icon: Bluetooth,
      toggle: () => {
        onChange({ ...state, isBroadcasting: !state.isBroadcasting });
        onAddLog?.({
          deviceModel: 'BLE_TRANSMITTER (RFC-9402)',
          action: state.isBroadcasting ? 'muted' : 'broadcast_changed',
          shieldApplied: state.isBroadcasting ? 'BEACON_SUSPENDED' : 'BEACON_ARMED_ROTATING_UUID',
          distance: 0,
          rotatedId: '0xFE69_ACTIVE',
        });
      },
    },
    {
      id: 'btn-beacon-toggle-wifi',
      title: 'WiFi SSID Opt-Out',
      desc: 'Ad-hoc opt-out SSID markers for wireless camera scanning.',
      checked: state.wifiRulesEnabled,
      onLabel: 'WIFI OPT-OUT ON',
      icon: Wifi,
      toggle: () => {
        onChange({ ...state, wifiRulesEnabled: !state.wifiRulesEnabled });
        onAddLog?.({
          deviceModel: 'WIFI_SSID_BEACON',
          action: state.wifiRulesEnabled ? 'muted' : 'broadcast_changed',
          shieldApplied: state.wifiRulesEnabled ? 'SSID_OPT_OUT_SUSPENDED' : 'SSID_OPT_OUT_BROADCASTING',
          distance: 0,
          rotatedId: 'WIFI-OPT-OUT_ACTIVE',
        });
      },
    },
    {
      id: 'btn-beacon-toggle-acoustic',
      title: 'Acoustic Beacon',
      desc: 'High-frequency (19.2kHz) audio opt-out watermark keys.',
      checked: state.acousticWatermarkingEnabled,
      onLabel: 'ULTRASONIC ON',
      icon: Volume2,
      toggle: () => {
        onChange({ ...state, acousticWatermarkingEnabled: !state.acousticWatermarkingEnabled });
        onAddLog?.({
          deviceModel: 'ULTRASONIC_ACOUSTIC_BEACON',
          action: state.acousticWatermarkingEnabled ? 'muted' : 'broadcast_changed',
          shieldApplied: state.acousticWatermarkingEnabled ? 'ACOUSTIC_WATERMARK_SUSPENDED' : 'ACOUSTIC_WATERMARK_BROADCASTING',
          distance: 0,
          rotatedId: 'ACOUSTIC-9402_ACTIVE',
        });
      },
    },
    {
      id: 'btn-beacon-toggle-commercial',
      title: 'Commercial Mappings',
      desc: 'Maps existing Apple AirTags & Tile signals as opt-out anchors.',
      checked: state.registeredEntities.length > 0 && state.registeredEntities.every((e) => e.isActive),
      onLabel: `${activeEntities.length} ACTIVE`,
      icon: Tag,
      toggle: () => {
        const allOn = state.registeredEntities.every((e) => e.isActive);
        onChange({
          ...state,
          registeredEntities: state.registeredEntities.map((e) => ({ ...e, isActive: !allOn })),
        });
        onAddLog?.({
          deviceModel: 'COMMERCIAL_BEACON_MAPPER',
          action: allOn ? 'muted' : 'broadcast_changed',
          shieldApplied: allOn ? 'COMMERCIAL_TRACKER_OPT_OUT_UNMAPPED' : 'COMMERCIAL_TRACKER_OPT_OUT_MAPPED_ACTIVE',
          distance: 0,
          rotatedId: 'COMPAT-TAGS_CYCLE',
        });
      },
    },
    {
      id: 'btn-beacon-toggle-ir',
      title: 'Optical IR Pulse',
      desc: 'Models 940nm pulsed IR illumination against depth lenses.',
      checked: state.irDisruptionEnabled,
      onLabel: 'IR PULSING ON',
      icon: Zap,
      toggle: () => {
        onChange({ ...state, irDisruptionEnabled: !state.irDisruptionEnabled });
        onAddLog?.({
          deviceModel: 'OPTICAL_IR_EMITTER',
          action: state.irDisruptionEnabled ? 'muted' : 'broadcast_changed',
          shieldApplied: state.irDisruptionEnabled ? '940nm_IR_LED_PULSER_DEACTIVATED' : '940nm_IR_LED_PULSER_ACTIVE',
          distance: 0,
          rotatedId: 'LED-PULSE_ACTIVE',
        });
      },
    },
    {
      id: 'btn-beacon-toggle-wifi7',
      title: 'Wi-Fi 7 MAC',
      desc: 'Randomized MAC headers with opt-out tagging over Wi-Fi 7 bands.',
      checked: state.wifi7MacOptOutEnabled,
      onLabel: 'RANDOM MAC ON',
      icon: Fingerprint,
      toggle: () => {
        onChange({ ...state, wifi7MacOptOutEnabled: !state.wifi7MacOptOutEnabled });
        onAddLog?.({
          deviceModel: 'WIFI7_MAC_RANDOMIZER',
          action: state.wifi7MacOptOutEnabled ? 'muted' : 'broadcast_changed',
          shieldApplied: state.wifi7MacOptOutEnabled ? 'WIFI7_MAC_RAND_DISABLED' : 'WIFI7_MAC_RANDOMIZATION_ACTIVE_WITH_OPTOUT',
          distance: 0,
          rotatedId: 'WIFI7_MAC_RAND_ON',
        });
      },
    },
    {
      id: 'btn-beacon-toggle-auracast',
      title: 'Auracast Squelch',
      desc: 'Models encrypted squelch blocks on nearby broadcast channels.',
      checked: state.auracastSquelchEnabled,
      onLabel: 'SQUELCH ACTIVE',
      icon: Radio,
      toggle: () => {
        onChange({ ...state, auracastSquelchEnabled: !state.auracastSquelchEnabled });
        onAddLog?.({
          deviceModel: 'AURACAST_SQUELCH_BEACON',
          action: state.auracastSquelchEnabled ? 'muted' : 'broadcast_changed',
          shieldApplied: state.auracastSquelchEnabled ? 'AURACAST_SQUELCH_DISABLED' : 'AURACAST_SQUELCH_ACTIVE_WHITE_NOISE',
          distance: 0,
          rotatedId: 'AURACAST_SQUELCH_ACTIVE',
        });
      },
    },
    {
      id: 'btn-beacon-toggle-uwb',
      title: 'UWB Scrambler',
      desc: 'Perturbs UWB time-of-flight ranges against micro-triangulation.',
      checked: state.uwbDistanceScramblerEnabled,
      onLabel: 'SCRAMBLING',
      icon: Lock,
      toggle: () => {
        onChange({ ...state, uwbDistanceScramblerEnabled: !state.uwbDistanceScramblerEnabled });
        onAddLog?.({
          deviceModel: 'UWB_DISTANCE_SCRAMBLER',
          action: state.uwbDistanceScramblerEnabled ? 'muted' : 'broadcast_changed',
          shieldApplied: state.uwbDistanceScramblerEnabled ? 'UWB_SCRAMBLER_DISABLED' : 'UWB_TIME_OF_FLIGHT_PERTURBED',
          distance: 0,
          rotatedId: 'UWB_SCRAMBLER_ACTIVE',
        });
      },
    },
  ];

  return (
    <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-sans">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            Universal Privacy Beacon Suite (Multi-Channel Matrix)
          </h3>
          <p className="text-[11px] text-slate-400 font-sans">
            Configure modeled spatial opt-out channels across RF, acoustic, WiFi-7, and UWB protocols.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-slate-900/50 px-3 py-1.5 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">Master Switch</span>
          <button
            id="btn-master-beacon-toggle"
            type="button"
            role="switch"
            aria-checked={allMasterActive}
            onClick={() => {
              const targetState = !allMasterActive;
              onChange({
                ...state,
                isBroadcasting: targetState,
                wifiRulesEnabled: targetState,
                acousticWatermarkingEnabled: targetState,
                irDisruptionEnabled: targetState,
                wifi7MacOptOutEnabled: targetState,
                auracastSquelchEnabled: targetState,
                uwbDistanceScramblerEnabled: targetState,
                registeredEntities: state.registeredEntities.map((e) => ({ ...e, isActive: targetState })),
              });
              onAddLog?.({
                deviceModel: 'COORDINATED_BEACON_SUITE',
                action: targetState ? 'broadcast_changed' : 'muted',
                shieldApplied: targetState ? 'ALL_BEACONS_ACTIVE_8_CHANNEL' : 'ALL_BEACONS_SUSPENDED',
                distance: 0,
                rotatedId: 'MASTER_SUITE_SWEEP',
              });
            }}
            className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              allMasterActive ? 'bg-emerald-500' : 'bg-slate-800'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                allMasterActive ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        {channels.map((ch) => {
          const IconComp = ch.icon;
          return (
            <div
              key={ch.id}
              className={`p-4 rounded-xl border text-left transition flex flex-col justify-between gap-4 ${
                ch.checked ? 'bg-emerald-950/10 border-emerald-500/30 text-white' : 'bg-slate-900/10 border-slate-850 text-slate-500'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <IconComp className={`w-4 h-4 ${ch.checked ? 'text-emerald-400' : 'text-slate-500'}`} />
                    <span className="text-xs font-bold block text-slate-200">{ch.title}</span>
                  </div>
                  <button
                    id={ch.id}
                    type="button"
                    role="switch"
                    aria-checked={ch.checked}
                    onClick={ch.toggle}
                    className={`relative inline-flex h-4.5 w-8.5 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      ch.checked ? 'bg-emerald-500' : 'bg-slate-800'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                        ch.checked ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 leading-normal">{ch.desc}</p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-900/80 pt-2.5 mt-1">
                <span className="text-[9px] font-mono text-slate-500 uppercase">Status</span>
                <span
                  className={`text-[9px] font-bold font-mono px-1.5 py-0.5 rounded ${
                    ch.checked ? 'bg-emerald-500/10 text-emerald-400 animate-pulse' : 'bg-slate-900 text-slate-600'
                  }`}
                >
                  {ch.checked ? ch.onLabel : 'OFF'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
