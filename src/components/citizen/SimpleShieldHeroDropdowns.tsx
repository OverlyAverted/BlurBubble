import { Bluetooth, CheckCircle2, X } from 'lucide-react';
import { motion } from 'motion/react';
import {
  type LifestylePreset,
  MASKING_OPTIONS,
  PRESETS,
  type SimpleWidgetKey,
} from '../../data/simpleCitizenPresets';
import type { CitizenState, PrivacyLevel } from '../../types';
import type { SimpleDropdownId } from './SimpleShieldMenusBar';

interface SimpleShieldHeroDropdownsProps {
  activeDropdown: SimpleDropdownId;
  setActiveDropdown: (next: SimpleDropdownId) => void;
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  toggleWidget: (key: SimpleWidgetKey) => void;
  applyPreset: (preset: LifestylePreset) => void;
  handleSetPrivacyLevel: (level: PrivacyLevel) => void;
  handleSetRange: (range: number) => void;
  handlePairBleBeacon: () => void;
  blePairingBusy: boolean;
  bleNotice: string | null;
  setBleNotice: (msg: string | null) => void;
  activeEntitiesCount: number;
}

export function SimpleShieldHeroDropdowns({
  activeDropdown,
  setActiveDropdown,
  state,
  onChange,
  toggleWidget,
  applyPreset,
  handleSetPrivacyLevel,
  handleSetRange,
  handlePairBleBeacon,
  blePairingBusy,
  bleNotice,
  setBleNotice,
  activeEntitiesCount,
}: SimpleShieldHeroDropdownsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.16 }}
      className="p-4 rounded-2xl bg-slate-950/95 border border-slate-800 shadow-2xl space-y-3"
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
  );
}
