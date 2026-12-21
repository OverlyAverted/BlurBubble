import { Mic, MicOff, Volume2 } from 'lucide-react';
import React from 'react';
import type { VoiceRedactionMode, VoiceRedactionSettings } from '../../lib/audioAnonymizer';

interface AudioAnonymizerControlsProps {
  settings: VoiceRedactionSettings;
  micLevel: number; // 0..1
  micNotice: string | null;
  onChange: (patch: Partial<VoiceRedactionSettings>) => void;
}

const MODE_OPTIONS: Array<{ id: VoiceRedactionMode; label: string }> = [
  { id: 'pitch_shift', label: 'Pitch Shift' },
  { id: 'vocoder', label: 'Vocoder' },
  { id: 'mute', label: 'Mute' },
  { id: 'original', label: 'Original' },
];

export const AudioAnonymizerControls: React.FC<AudioAnonymizerControlsProps> = ({
  settings,
  micLevel,
  micNotice,
  onChange,
}) => {
  const levelPct = Math.round(Math.max(0, Math.min(1, micLevel)) * 100);

  return (
    <div
      id="audio-anonymizer-controls"
      className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          {settings.enabled ? (
            <Mic className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <MicOff className="w-4 h-4 text-slate-400 shrink-0" />
          )}
          <span className="font-semibold text-white">Voice Redaction (Video Clips)</span>
          <span className="text-[11px] font-mono text-slate-400">
            · On-device Web Audio
          </span>
        </div>

        <button
          id="btn-toggle-voice-redaction"
          type="button"
          onClick={() => onChange({ enabled: !settings.enabled })}
          aria-pressed={settings.enabled}
          className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border cursor-pointer transition whitespace-nowrap ${
            settings.enabled
              ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
              : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
          }`}
        >
          {settings.enabled ? 'Mic Enabled' : 'Enable Mic'}
        </button>
      </div>

      {settings.enabled && (
        <div className="space-y-2.5 pt-1 border-t border-slate-800">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {MODE_OPTIONS.map((opt) => {
              const active = settings.mode === opt.id;
              return (
                <button
                  key={opt.id}
                  id={`btn-voice-mode-${opt.id}`}
                  type="button"
                  onClick={() => onChange({ mode: opt.id })}
                  className={`min-h-[38px] rounded-lg border text-xs font-medium cursor-pointer transition whitespace-nowrap ${
                    active
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {settings.mode === 'pitch_shift' && (
            <label className="block space-y-1">
              <span className="flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                <span>Formant Pitch Shift</span>
                <span className="text-emerald-300">
                  {settings.shiftSemitones > 0 ? `+${settings.shiftSemitones}` : settings.shiftSemitones} st
                </span>
              </span>
              <input
                id="slider-voice-semitones"
                type="range"
                min={-12}
                max={12}
                step={1}
                value={settings.shiftSemitones}
                onChange={(e) => onChange({ shiftSemitones: Number(e.target.value) })}
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </label>
          )}

          <div className="flex items-center gap-2">
            <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <div className="h-2 flex-1 rounded-full bg-slate-900 overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${
                  settings.mode === 'mute' ? 'bg-slate-600' : 'bg-emerald-400'
                }`}
                style={{ width: `${settings.mode === 'mute' ? 0 : levelPct}%` }}
              />
            </div>
            <span className="w-9 text-right text-[10px] font-mono text-slate-400 tabular-nums">
              {settings.mode === 'mute' ? 'MUTE' : `${levelPct}%`}
            </span>
          </div>
        </div>
      )}

      {micNotice && (
        <p className="text-[11px] font-mono text-amber-300">{micNotice}</p>
      )}
    </div>
  );
};
