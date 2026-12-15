import React, { Suspense, lazy, useState } from 'react';
import { motion } from 'motion/react';
import {
  Building,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Globe,
  Layers,
  MapPin,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  Trees,
  Home,
  School,
  Trash2,
  Users,
  Wifi,
  Clock,
} from 'lucide-react';
import { CitizenState, PerimeterSensor } from '../../types';
import { HIERARCHY_DETAILS } from '../../data/privacyBeaconConfig';

const GoogleMapsPrivacyRadar = lazy(() => import('../GoogleMapsPrivacyRadar'));
const AppleMapsPrivacyRadar = lazy(() => import('../AppleMapsPrivacyRadar'));

interface BeaconHierarchyAndPerimeterTabsProps {
  activeTab: 'perimeter' | 'hierarchy';
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  perimeterSensors: PerimeterSensor[];
  setPerimeterSensors: React.Dispatch<React.SetStateAction<PerimeterSensor[]>>;
  onAddLog?: (log: any) => void;
  onTriggerAlert?: (title: string, body: string, type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning') => void;
}

const getHierarchyIcon = (key: string) => {
  switch (key) {
    case 'lockdown':
      return <ShieldAlert className="w-5 h-5 text-rose-400" />;
    case 'strict_rules':
      return <Shield className="w-5 h-5 text-amber-400" />;
    case 'perimeter_shields':
      return <MapPin className="w-5 h-5 text-blue-400" />;
    case 'allow_list':
      return <Users className="w-5 h-5 text-emerald-400" />;
    case 'wifi_triggers':
      return <Wifi className="w-5 h-5 text-purple-400" />;
    case 'smart_schedules':
      return <Clock className="w-5 h-5 text-indigo-400" />;
    default:
      return <Layers className="w-5 h-5 text-slate-400" />;
  }
};

const getSensorIcon = (type: PerimeterSensor['type']) => {
  switch (type) {
    case 'school':
      return <School className="w-5 h-5 text-amber-400" />;
    case 'home':
      return <Home className="w-5 h-5 text-emerald-400" />;
    case 'public':
      return <Trees className="w-5 h-5 text-cyan-400" />;
    default:
      return <Building className="w-5 h-5 text-blue-400" />;
  }
};

export const BeaconHierarchyAndPerimeterTabs: React.FC<BeaconHierarchyAndPerimeterTabsProps> = ({
  activeTab,
  state,
  onChange,
  perimeterSensors,
  setPerimeterSensors,
  onAddLog,
  onTriggerAlert,
}) => {
  const [newSensName, setNewSensName] = useState('');
  const [newSensLocation, setNewSensLocation] = useState('');
  const [newSensType, setNewSensType] = useState<'school' | 'home' | 'commercial' | 'public'>('school');
  const [newSensRange, setNewSensRange] = useState(20);
  const [selectedScenario, setSelectedScenario] = useState('scen-1');

  if (activeTab === 'perimeter') {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-400" />
              Stationary Perimeter Safeguards
            </h3>
            <span className="text-[10px] font-mono text-amber-300">Geofence Model + Map Radar</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed font-sans">
            Define geo-fenced venue boundaries (schools, homes, offices) and preview live radar zones. Physical door enforcement requires deploying a stationary BLE/WiFi doorway beacon.
          </p>
        </div>

        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400">
                <Globe className="w-4 h-4" />
              </span>
              <div>
                <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  Geofencing Visualization Map Engine
                  <span className="text-[9px] px-2 py-0.5 rounded font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 uppercase">
                    {state.preferredMapProvider === 'apple' ? 'Apple MapKit' : 'Google Maps'}
                  </span>
                </h4>
                <p className="text-[10px] font-mono text-slate-400">
                  Select your preferred mapping provider for Safe School Zones and perimeter visualizations.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChange({ ...state, preferredMapProvider: 'google' })}
              className={`p-3.5 rounded-xl border text-left transition cursor-pointer space-y-2 flex flex-col justify-between ${
                (state.preferredMapProvider || 'google') === 'google'
                  ? 'bg-emerald-950/30 border-emerald-500/80 ring-1 ring-emerald-500/50'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold text-xs font-mono">
                    G
                  </span>
                  <div>
                    <h5 className="text-xs font-mono font-bold text-white">Google Maps Platform</h5>
                    <span className="text-[9px] font-mono text-slate-400">Vector Tiles &amp; Advanced Markers</span>
                  </div>
                </div>
                {(state.preferredMapProvider || 'google') === 'google' && (
                  <span className="p-1 bg-emerald-500 text-slate-950 rounded-full shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
              <p className="text-[10px] font-mono text-slate-400 leading-relaxed">
                High-density zone overlays with real-time Haversine distance calculations and custom geofence circles.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChange({ ...state, preferredMapProvider: 'apple' })}
              className={`p-3.5 rounded-xl border text-left transition cursor-pointer space-y-2 flex flex-col justify-between ${
                state.preferredMapProvider === 'apple'
                  ? 'bg-emerald-950/30 border-emerald-500/80 ring-1 ring-emerald-500/50'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-bold text-xs font-mono">
                    A
                  </span>
                  <div>
                    <h5 className="text-xs font-mono font-bold text-white">Apple MapKit JS</h5>
                    <span className="text-[9px] font-mono text-slate-400">Cupertino Vector Style</span>
                  </div>
                </div>
                {state.preferredMapProvider === 'apple' && (
                  <span className="p-1 bg-emerald-500 text-slate-950 rounded-full shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
              <p className="text-[10px] font-mono text-slate-400 leading-relaxed">
                Dark-mode vector rendering with AirTag rotation presets and quick location switching.
              </p>
            </button>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-bold flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-emerald-400" />
                Live Geofencing Visualization ({state.preferredMapProvider === 'apple' ? 'Apple Maps Engine' : 'Google Maps Engine'})
              </span>
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 p-2">
              <Suspense fallback={<div className="h-72 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />}>
                {state.preferredMapProvider === 'apple' ? (
                  <AppleMapsPrivacyRadar citizenState={state} onChange={onChange} addLog={onAddLog} onTriggerAlert={onTriggerAlert} />
                ) : (
                  <GoogleMapsPrivacyRadar citizenState={state} onChange={onChange} addLog={onAddLog} onTriggerAlert={onTriggerAlert} />
                )}
              </Suspense>
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newSensName.trim() || !newSensLocation.trim()) return;
            const newSens: PerimeterSensor = {
              id: 'sens-' + Date.now(),
              name: newSensName,
              location: newSensLocation,
              type: newSensType,
              isActive: true,
              coverageMeters: newSensRange,
              detectionsBlocked: 0,
              status: 'active',
            };
            setPerimeterSensors((prev) => [...prev, newSens]);
            setNewSensName('');
            setNewSensLocation('');
          }}
          className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3"
        >
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Deploy Stationary Shield Zone</h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Beacon Name</label>
              <input
                id="sens-name-input"
                type="text"
                placeholder="e.g. Back Garden Dome"
                value={newSensName}
                onChange={(e) => setNewSensName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Street Address or Venue</label>
              <input
                id="sens-loc-input"
                type="text"
                placeholder="e.g. 502 Oak Lane"
                value={newSensLocation}
                onChange={(e) => setNewSensLocation(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Venue Classification</label>
              <select
                id="sens-type-select"
                value={newSensType}
                onChange={(e: any) => setNewSensType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="school">School / Kindergarten Entrance</option>
                <option value="home">Private Property / House</option>
                <option value="public">Public Park / Playground</option>
                <option value="commercial">Secure Office / Retail Shop</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1 tabular-nums">
                Shield Coverage: {newSensRange}m
              </label>
              <input
                id="sens-range-slider"
                type="range"
                min="5"
                max="150"
                value={newSensRange}
                onChange={(e) => setNewSensRange(Number(e.target.value))}
                className="w-full accent-emerald-400 mt-2 cursor-pointer"
              />
            </div>
          </div>

          <button
            id="deploy-beacon-btn"
            type="submit"
            className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Deploy Stationary Beacon Gate
          </button>
        </form>

        <div className="space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
            Active Stationary Beacons ({perimeterSensors.length})
          </span>

          <div className="space-y-3">
            {perimeterSensors.map((sensor) => (
              <div
                key={sensor.id}
                className={`border rounded-xl p-4 bg-slate-950/40 flex flex-col md:flex-row md:items-center justify-between gap-4 transition ${
                  sensor.isActive ? 'border-slate-800' : 'border-slate-900 opacity-65'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                    {getSensorIcon(sensor.type)}
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                      {sensor.name}
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-mono uppercase font-bold border ${
                          sensor.status === 'active'
                            ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/20'
                            : sensor.status === 'maintenance'
                            ? 'bg-amber-950/60 text-amber-400 border-amber-500/20'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {sensor.status}
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-500" />
                      {sensor.location}
                    </p>
                    <div className="flex flex-wrap gap-2.5 pt-1 text-[10px] text-slate-500 tabular-nums">
                      <span>
                        Coverage Radius: <strong className="text-slate-300">{sensor.coverageMeters}m</strong>
                      </span>
                      <span aria-hidden="true">/</span>
                      <span className="flex items-center gap-1">
                        <Shield className="w-3 h-3 text-emerald-400" />
                        Blocked recordings: <strong className="text-emerald-400 font-mono">{sensor.detectionsBlocked}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 self-end md:self-center shrink-0">
                  <div className="w-24 space-y-1">
                    <span className="text-[9px] text-slate-500 uppercase block font-semibold">Adjust Radius</span>
                    <input
                      id={`sensor-coverage-${sensor.id}`}
                      type="range"
                      min="5"
                      max="150"
                      value={sensor.coverageMeters}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setPerimeterSensors((prev) => prev.map((s) => (s.id === sensor.id ? { ...s, coverageMeters: val } : s)));
                      }}
                      className="w-full accent-emerald-400 h-1 cursor-pointer"
                    />
                  </div>

                  <button
                    id={`toggle-sensor-${sensor.id}`}
                    type="button"
                    onClick={() => {
                      setPerimeterSensors((prev) =>
                        prev.map((s) => {
                          if (s.id !== sensor.id) return s;
                          const nextActive = !s.isActive;
                          return { ...s, isActive: nextActive, status: nextActive ? 'active' : 'offline' };
                        })
                      );
                    }}
                    className={`text-[10px] px-2.5 py-1 rounded font-bold transition whitespace-nowrap ${
                      sensor.isActive
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                        : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-750'
                    }`}
                  >
                    {sensor.isActive ? 'ONLINE' : 'OFFLINE'}
                  </button>

                  <button
                    id={`delete-sensor-${sensor.id}`}
                    type="button"
                    onClick={() => setPerimeterSensors((prev) => prev.filter((s) => s.id !== sensor.id))}
                    className="p-1 text-slate-500 hover:text-red-400 transition"
                    title="Remove Sensor"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    );
  }

  // Hierarchy tab
  const defaultHierarchy = ['lockdown', 'strict_rules', 'perimeter_shields', 'allow_list', 'wifi_triggers', 'smart_schedules'];
  const hierarchyArr = state.governanceHierarchy || defaultHierarchy;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
              <span className="text-violet-400 font-bold uppercase">Rule Engine</span>
              <span aria-hidden="true">/</span>
              <span>6 Policy Layers</span>
            </div>
            <h3 className="text-lg font-bold text-white">Privacy Governance Hierarchy</h3>
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
              Configure precedence order for your opt-out policy rules. When geofences, family allow-lists, WiFi SSIDs, and schedules overlap, the higher layer takes precedence.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-slate-400 font-medium whitespace-nowrap">Hierarchy System:</span>
            <button
              type="button"
              id="hierarchy-system-toggle"
              onClick={() => onChange({ ...state, hierarchyRulesEnabled: !(state.hierarchyRulesEnabled !== false) })}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                state.hierarchyRulesEnabled !== false ? 'bg-violet-500' : 'bg-slate-800'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  state.hierarchyRulesEnabled !== false ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      <div
        className={`p-6 rounded-2xl border transition-all ${
          state.totalLockdownMode ? 'bg-rose-950/20 border-rose-500/40' : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center border transition-all shrink-0 ${
                state.totalLockdownMode
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                  : 'bg-slate-950/50 border-slate-800 text-slate-500'
              }`}
            >
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-white">Total Lockdown Mode</h4>
                {state.totalLockdownMode && (
                  <span className="text-[9px] font-bold text-rose-400 uppercase tracking-wider font-mono">Armed</span>
                )}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
                Overrides all whitelists, trust circles, schedules, and family exemptions, locking your local policy stack to maximum protection.
              </p>
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-4">
            <button
              type="button"
              id="total-lockdown-toggle"
              onClick={() => {
                const newLockdown = !state.totalLockdownMode;
                onChange({ ...state, totalLockdownMode: newLockdown });
                window.dispatchEvent(
                  new CustomEvent('trigger-test-alert', {
                    detail: {
                      title: newLockdown ? 'TOTAL LOCKDOWN ACTIVATED' : 'TOTAL LOCKDOWN DEACTIVATED',
                      body: newLockdown
                        ? 'All whitelists, overrides, and sharing keys suspended. Strict Censor Mode active.'
                        : 'Normal governance hierarchy restored.',
                      type: newLockdown ? 'error' : 'success',
                    },
                  })
                );
              }}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wider transition whitespace-nowrap ${
                state.totalLockdownMode
                  ? 'bg-rose-500 text-white hover:bg-rose-600'
                  : 'bg-slate-950/80 hover:bg-slate-900 border border-slate-800 text-rose-400 hover:text-rose-300'
              }`}
            >
              {state.totalLockdownMode ? 'DISABLE LOCKDOWN' : 'ACTIVATE LOCKDOWN'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Rule Precedence Chain</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">Higher elements override lower elements.</p>
            </div>
            <button
              type="button"
              onClick={() => onChange({ ...state, governanceHierarchy: defaultHierarchy })}
              className="text-[10px] text-violet-400 hover:text-violet-300 flex items-center gap-1 transition whitespace-nowrap"
            >
              <RefreshCw className="w-3 h-3" />
              Reset to Defaults
            </button>
          </div>

          <div className="space-y-2.5">
            {hierarchyArr.map((ruleId, index, arr) => {
              const ruleInfo = HIERARCHY_DETAILS[ruleId] || {
                title: ruleId,
                desc: 'No description available.',
                icon: 'Layers',
                badgeColor: 'text-slate-400 bg-slate-500/10 border-slate-500/30',
              };

              const isLockedOut = Boolean(state.totalLockdownMode && ruleId !== 'lockdown');

              const moveUp = () => {
                if (index === 0) return;
                const newArr = [...arr];
                [newArr[index - 1], newArr[index]] = [newArr[index], newArr[index - 1]];
                onChange({ ...state, governanceHierarchy: newArr });
              };

              const moveDown = () => {
                if (index === arr.length - 1) return;
                const newArr = [...arr];
                [newArr[index + 1], newArr[index]] = [newArr[index], newArr[index + 1]];
                onChange({ ...state, governanceHierarchy: newArr });
              };

              return (
                <div
                  key={ruleId}
                  className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                    isLockedOut
                      ? 'bg-slate-950/25 border-slate-900 opacity-50'
                      : ruleId === 'lockdown' && state.totalLockdownMode
                      ? 'bg-rose-950/20 border-rose-500/30'
                      : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-850'
                  }`}
                >
                  <div className="flex items-center gap-3.5 flex-1 min-w-0 pr-4">
                    <div className="flex flex-col items-center justify-center w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 shrink-0 tabular-nums">
                      <span className="text-[9px] text-slate-500 uppercase font-mono font-bold leading-none">Rank</span>
                      <span className={`text-xs font-bold leading-none mt-0.5 ${index === 0 ? 'text-violet-400' : 'text-slate-300'}`}>
                        {index + 1}
                      </span>
                    </div>

                    <div className="shrink-0">{getHierarchyIcon(ruleId)}</div>

                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-white truncate">{ruleInfo.title}</span>
                        {isLockedOut && (
                          <span className="text-[9px] text-rose-400 uppercase font-bold font-mono shrink-0">Muted by Lockdown</span>
                        )}
                      </div>
                      <p className="text-[10.5px] text-slate-400 leading-normal">{ruleInfo.desc}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={moveUp}
                      disabled={index === 0 || isLockedOut}
                      className={`p-1.5 rounded-lg border transition ${
                        index === 0 || isLockedOut
                          ? 'border-slate-900 text-slate-700 cursor-not-allowed'
                          : 'border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900'
                      }`}
                      title="Move Up"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={moveDown}
                      disabled={index === arr.length - 1 || isLockedOut}
                      className={`p-1.5 rounded-lg border transition ${
                        index === arr.length - 1 || isLockedOut
                          ? 'border-slate-900 text-slate-700 cursor-not-allowed'
                          : 'border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900'
                      }`}
                      title="Move Down"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Policy Resolution Sandbox</h4>
            <p className="text-[11px] text-slate-500 mt-0.5">Select a conflict scenario to see how your active hierarchy resolves it.</p>
          </div>

          <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-4 space-y-2">
            {[
              { id: 'scen-1', title: "Dad's Vlog Exception vs. Strict Shield", desc: 'Evaluate whitelists against active manual broadcasts.' },
              { id: 'scen-2', title: 'School Perimeter vs. Corporate WiFi Off', desc: 'Evaluate geo-fences against SSID automation parameters.' },
              { id: 'scen-3', title: 'Escrow Key Warrant vs. System State', desc: 'Evaluate court-ordered security handshakes.' },
            ].map((scen) => {
              const isActive = selectedScenario === scen.id;
              return (
                <button
                  key={scen.id}
                  type="button"
                  onClick={() => setSelectedScenario(scen.id)}
                  className={`w-full text-left p-3 rounded-lg border transition ${
                    isActive ? 'bg-violet-950/20 border-violet-500/30 shadow-sm' : 'bg-slate-900/20 border-slate-900 hover:border-slate-800'
                  }`}
                >
                  <span className={`text-xs font-bold block ${isActive ? 'text-violet-400' : 'text-slate-300'}`}>{scen.title}</span>
                  <span className="text-[10px] text-slate-400 mt-0.5 block leading-normal">{scen.desc}</span>
                </button>
              );
            })}
          </div>

          <div className="bg-black/80 rounded-xl border border-slate-900 p-4 space-y-3 shadow-inner">
            <div className="flex items-center justify-between border-b border-slate-900 pb-2">
              <span className="text-[9.5px] font-bold text-slate-400 font-mono tracking-wider">POLICY RESOLVER</span>
              <span className="text-[9px] text-violet-400 font-mono uppercase">Local Sandbox</span>
            </div>

            <div className="space-y-1.5 font-mono text-[10.5px] h-[180px] overflow-y-auto text-slate-300 leading-normal">
              {((scenId: string, arr: string[], isLockdownActive: boolean) => {
                const lines: string[] = [];
                const ts = new Date().toLocaleTimeString();
                lines.push(`[${ts}] Evaluating policy stack...`);

                if (isLockdownActive) {
                  lines.push(`[${ts}] ALERT: Total Lockdown Mode is armed.`);
                  lines.push(`[${ts}] RESOLUTION: Override requests blocked. Strict censor mode enforced.`);
                  return lines;
                }

                if (scenId === 'scen-1') {
                  const rankStrict = arr.indexOf('strict_rules');
                  const rankAllow = arr.indexOf('allow_list');
                  lines.push(`Strict Restrictions rank: #${rankStrict !== -1 ? rankStrict + 1 : 2}`);
                  lines.push(`Allow List rank: #${rankAllow !== -1 ? rankAllow + 1 : 4}`);
                  if (rankStrict < rankAllow) {
                    lines.push(`[RESOLUTION] Strict Restrictions outranks Allow List -> Observer remains blurred.`);
                  } else {
                    lines.push(`[RESOLUTION] Allow List outranks Strict Restrictions -> Family exception permitted.`);
                  }
                } else if (scenId === 'scen-2') {
                  const rankPerimeter = arr.indexOf('perimeter_shields');
                  const rankWifi = arr.indexOf('wifi_triggers');
                  lines.push(`Perimeter Zones rank: #${rankPerimeter !== -1 ? rankPerimeter + 1 : 3}`);
                  lines.push(`WiFi Automation rank: #${rankWifi !== -1 ? rankWifi + 1 : 5}`);
                  if (rankPerimeter < rankWifi) {
                    lines.push(`[RESOLUTION] Perimeter Zone outranks WiFi -> School shield remains active.`);
                  } else {
                    lines.push(`[RESOLUTION] WiFi Automation outranks Perimeter -> WiFi profile applied.`);
                  }
                } else {
                  lines.push(`[INFO] Total Lockdown is OFF.`);
                  lines.push(`[RESOLUTION] Warrant escrow inspection stays queryable under audit logging.`);
                }

                return lines;
              })(selectedScenario, hierarchyArr, !!state.totalLockdownMode).map((line, idx) => (
                <div
                  key={idx}
                  className={
                    line.includes('ALERT')
                      ? 'text-rose-400 font-semibold'
                      : line.includes('RESOLUTION')
                      ? 'text-emerald-400 font-bold'
                      : 'text-slate-400'
                  }
                >
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
