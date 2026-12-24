import { CheckCircle2, Mic, Radio, ShieldAlert, ShieldCheck, Sliders, Volume2, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import type { CitizenState, PrivacyLevel } from '../../types';

export type BeaconShieldDropdownId = 'none' | 'obfuscation' | 'range' | 'toggles' | 'presets';

interface BeaconShieldDropdownPanelsProps {
  activeShieldDropdown: BeaconShieldDropdownId;
  setActiveShieldDropdown: (next: BeaconShieldDropdownId) => void;
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

export function BeaconShieldDropdownPanels({
  activeShieldDropdown,
  setActiveShieldDropdown,
  state,
  onChange,
  playLocalSoundTest,
}: BeaconShieldDropdownPanelsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.18 }}
      className="p-4 rounded-2xl bg-slate-950/95 border border-slate-800 shadow-2xl backdrop-blur-xl space-y-3"
    >
      {activeShieldDropdown === 'obfuscation' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-900 pb-2">
            <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Visual Obfuscation &amp; Camera Masking Mode
            </span>
            <button
              type="button"
              onClick={() => setActiveShieldDropdown('none')}
              className="text-[11px] font-mono text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              Close ✕
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {([
              { id: 'strict_blur', label: 'Strict Blur', icon: '🛡️', desc: 'Gaussian facial & biometric blur' },
              { id: 'magic_removal', label: 'Magic Removal', icon: '🪄', desc: 'AI content-aware inpainting erase' },
              { id: 'pixelate', label: 'Pixelate', icon: '🔲', desc: 'Digital 8-bit mosaic censorship' },
              { id: 'black_bar', label: 'Black Bar', icon: '⬛', desc: 'High-contrast eye censorship strip' },
              { id: 'emoji', label: 'Emoji Mask', icon: '😊', desc: 'Dynamic friendly emoji replacement' },
              { id: 'custom_avatar', label: 'Synthetic Avatar', icon: '🎭', desc: 'Procedural 3D avatar disguise' },
            ] as const satisfies ReadonlyArray<{ id: PrivacyLevel; label: string; icon: string; desc: string }>).map((lvl) => {
              const isActive = (state.privacyLevel || 'strict_blur') === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => {
                    onChange({ ...state, privacyLevel: lvl.id });
                    playLocalSoundTest('tactical_click', 50);
                    setActiveShieldDropdown('none');
                  }}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                    isActive
                      ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.25)] font-bold'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="text-xl shrink-0 select-none">{lvl.icon}</span>
                    <div>
                      <span className="text-xs font-bold block text-white">{lvl.label}</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5 leading-snug">{lvl.desc}</span>
                    </div>
                  </div>
                  {isActive && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeShieldDropdown === 'range' && (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-900 pb-2">
            <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-emerald-400" />
              Shield Broadcast Range &amp; Transmission Radius
            </span>
            <button
              type="button"
              onClick={() => setActiveShieldDropdown('none')}
              className="text-[11px] font-mono text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              Close ✕
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { meters: 5, label: '5m Pocket', desc: 'Personal Bluetooth aura' },
              { meters: 10, label: '10m Bubble', desc: 'Walking perimeter' },
              { meters: 12, label: '12m Room', desc: 'Standard indoor zone' },
              { meters: 25, label: '25m Perimeter', desc: 'Crowded conference' },
              { meters: 50, label: '50m Max', desc: 'High-power long range' },
            ].map((preset) => {
              const isActive = (state.rangeMeters || 12) === preset.meters;
              return (
                <button
                  key={preset.meters}
                  type="button"
                  onClick={() => {
                    onChange({ ...state, rangeMeters: preset.meters });
                    playLocalSoundTest('tactical_click', 50);
                  }}
                  className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-center ${
                    isActive
                      ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.2)] font-bold'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <span className="text-xs font-mono font-bold">{preset.label}</span>
                  <span className="text-[9px] text-slate-500 block truncate mt-0.5">{preset.desc}</span>
                </button>
              );
            })}
          </div>

          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-850 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Continuous Precision Slider:</span>
              <span className="text-emerald-400 font-bold bg-slate-950 px-2.5 py-0.5 rounded border border-slate-800">
                {state.rangeMeters || 12} Meters ({Math.round((state.rangeMeters || 12) * 3.28)} feet)
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="50"
              step="1"
              value={state.rangeMeters || 12}
              onChange={(e) => onChange({ ...state, rangeMeters: parseInt(e.target.value, 10) })}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>1m (Pocket)</span>
              <span>25m (Medium)</span>
              <span>50m (Max Range)</span>
            </div>
          </div>
        </div>
      )}

      {activeShieldDropdown === 'toggles' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-900 pb-2">
            <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-emerald-400" />
              Active Privacy Defenses &amp; Signal Toggles
            </span>
            <button
              type="button"
              onClick={() => setActiveShieldDropdown('none')}
              className="text-[11px] font-mono text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              Done ✓
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              {
                key: 'vocalScramblerEnabled' as const,
                icon: <Mic className="w-3.5 h-3.5 text-emerald-400" />,
                title: 'Vocal Scrambler',
                desc: 'Micro-shift harmonics against voice biometrics',
              },
              {
                key: 'facialRecognitionOptOut' as const,
                icon: <ShieldAlert className="w-3.5 h-3.5 text-emerald-400" />,
                title: 'Facial Opt-Out (BB-BLE-v1)',
                desc: 'Opt out of AI facial vision & smart glasses',
              },
              {
                key: 'acousticWatermarkingEnabled' as const,
                icon: <Volume2 className="w-3.5 h-3.5 text-emerald-400" />,
                title: 'Acoustic Watermark',
                desc: 'Embed ultrasonic non-consent token',
              },
              {
                key: 'targetedShieldingEnabled' as const,
                icon: <Zap className="w-3.5 h-3.5 text-emerald-400" />,
                title: 'Targeted Vocal Shield',
                desc: 'Shields purely your personal vocal tract',
              },
            ].map((item) => {
              const active = Boolean(state[item.key]);
              return (
                <div key={item.key} className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      {item.icon}
                      <span>{item.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 block mt-0.5">{item.desc}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onChange({ ...state, [item.key]: !active });
                      playLocalSoundTest('tactical_click', 50);
                    }}
                    className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer border ${
                      active ? 'bg-emerald-500 border-emerald-400' : 'bg-slate-800 border-slate-700'
                    }`}
                  >
                    <div className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${active ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeShieldDropdown === 'presets' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-900 pb-2">
            <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              1-Click Defense Profiles &amp; Tactical Presets
            </span>
            <button
              type="button"
              onClick={() => setActiveShieldDropdown('none')}
              className="text-[11px] font-mono text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              Close ✕
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
            {[
              {
                id: 'max_cloak',
                title: '⚡ Max Cloak',
                badge: '50m Range',
                desc: 'Strict Blur + Vocal Scrambler + Acoustic Tone + 50m power',
                apply: () =>
                  onChange({
                    ...state,
                    isBroadcasting: true,
                    privacyLevel: 'strict_blur',
                    rangeMeters: 50,
                    vocalScramblerEnabled: true,
                    facialRecognitionOptOut: true,
                    acousticWatermarkingEnabled: true,
                    ultrasonicMicSaturationEnabled: true,
                  }),
              },
              {
                id: 'transit',
                title: '🚌 Public Transit',
                badge: '15m Range',
                desc: 'Magic Removal + Face Opt-Out + Vocal Scrambler',
                apply: () =>
                  onChange({
                    ...state,
                    isBroadcasting: true,
                    privacyLevel: 'magic_removal',
                    rangeMeters: 15,
                    vocalScramblerEnabled: true,
                    facialRecognitionOptOut: true,
                  }),
              },
              {
                id: 'office',
                title: '🏢 Office Meeting',
                badge: '8m Range',
                desc: 'Pixelate + Targeted Vocal Shield + Silent beacon',
                apply: () =>
                  onChange({
                    ...state,
                    isBroadcasting: true,
                    privacyLevel: 'pixelate',
                    rangeMeters: 8,
                    targetedShieldingEnabled: true,
                  }),
              },
              {
                id: 'cafe',
                title: '☕ Quiet Café',
                badge: '5m Range',
                desc: 'Emoji Mask + Low-power 5m pocket aura',
                apply: () =>
                  onChange({
                    ...state,
                    isBroadcasting: true,
                    privacyLevel: 'emoji',
                    rangeMeters: 5,
                    facialRecognitionOptOut: true,
                  }),
              },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  p.apply();
                  playLocalSoundTest('tactical_click', 50);
                  setActiveShieldDropdown('none');
                }}
                className="p-3 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/50 text-left transition cursor-pointer space-y-1 group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">
                    {p.title}
                  </span>
                  <span className="text-[9px] font-mono bg-slate-950 text-emerald-400 px-1.5 py-0.5 rounded border border-slate-800">
                    {p.badge}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">{p.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
