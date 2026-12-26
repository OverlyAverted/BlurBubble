import React, { lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Bluetooth,
  Check,
  CheckCircle2,
  EyeOff,
  Info,
  Radio,
  ShieldAlert,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { CitizenState, PrivacyLevel } from '../../types';
import { LifestylePreset, MASKING_OPTIONS, PRESETS, SimpleWidgetKey } from '../../data/simpleCitizenPresets';

const EncryptedBackupPanel = lazy(() => import('../EncryptedBackupPanel'));

interface CitizenOptionalWidgetsSectionProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog: (log: any) => void;
  closeWidget: (key: SimpleWidgetKey, label: string) => void;
  applyPreset: (preset: LifestylePreset) => void;
  handleSetPrivacyLevel: (level: PrivacyLevel) => void;
  handleSetRange: (range: number) => void;
  handlePairBleBeacon: () => void;
  handleTriggerEmergencyCloak: () => void;
  blePairingBusy: boolean;
  bleNotice: string | null;
  setBleNotice: React.Dispatch<React.SetStateAction<string | null>>;
  activeEntitiesCount: number;
  triggerFeedback: (msg: string) => void;
  onNavigateToTab?: (tab: string) => void;
}

export const CitizenOptionalWidgetsSection: React.FC<CitizenOptionalWidgetsSectionProps> = ({
  state,
  onChange,
  onAddLog,
  closeWidget,
  applyPreset,
  handleSetPrivacyLevel,
  handleSetRange,
  handlePairBleBeacon,
  handleTriggerEmergencyCloak,
  blePairingBusy,
  bleNotice,
  setBleNotice,
  activeEntitiesCount,
  triggerFeedback,
  onNavigateToTab,
}) => {
  return (
    <>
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
                  onClick={() => onNavigateToTab('pairing')}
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
    </>
  );
};
