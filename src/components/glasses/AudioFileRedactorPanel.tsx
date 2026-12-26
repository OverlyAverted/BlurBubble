import { useRef, useState } from 'react';
import { AudioLines, Download, Upload } from 'lucide-react';
import { redactAudioFileToWav } from '../../lib/audioFileRedactor';
import { downloadBlob } from '../../lib/downloadBlob';

export function AudioFileRedactorPanel() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [pitchSemitones, setPitchSemitones] = useState(-3);
  const [muteStartSec, setMuteStartSec] = useState(0);
  const [muteEndSec, setMuteEndSec] = useState(0);
  const [addSubtleMaskNoise, setAddSubtleMaskNoise] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleExport = async () => {
    if (!file) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const result = await redactAudioFileToWav(file, {
        pitchSemitones,
        muteStartSec,
        muteEndSec,
        addSubtleMaskNoise,
      });
      const outName = `${file.name.replace(/\.[^.]+$/, '')}-redacted.wav`;
      downloadBlob(result.blob, outName);
      setStatusMsg(
        `Saved ${outName} (${result.durationSec}s · ${result.sampleRate} Hz · pure PCM WAV with all tags stripped).`,
      );
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not decode or redact this audio file.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      id="offline-audio-redactor"
      className="bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="text-emerald-400 font-semibold">On-Device Tool</span>
            <span aria-hidden="true">·</span>
            <span>Metadata-free WAV export</span>
            <span aria-hidden="true">·</span>
            <span>Zero upload</span>
          </div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <AudioLines className="w-4 h-4 text-emerald-400" />
            <span>Offline Audio Clip Redactor</span>
          </h3>
          <p className="text-xs text-slate-400 max-w-2xl">
            Shift voice pitch, silence sensitive time windows, add light fingerprint-disrupting dither, and re-encode to a clean metadata-free WAV.
          </p>
        </div>
        <div className="shrink-0">
          <input
            ref={inputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const selected = e.target.files?.[0] ?? null;
              setFile(selected);
              setStatusMsg(selected ? `Loaded ${selected.name} (${(selected.size / 1024).toFixed(1)} KB).` : null);
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <span>{file ? 'Change Clip' : 'Select Audio'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <label className="p-3 rounded-xl bg-slate-900/50 border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-slate-300">
            <span>Pitch shift</span>
            <span className="font-mono tabular-nums text-white">{pitchSemitones > 0 ? `+${pitchSemitones}` : pitchSemitones} st</span>
          </div>
          <input
            type="range"
            min={-8}
            max={8}
            step={1}
            value={pitchSemitones}
            onChange={(e) => setPitchSemitones(Number(e.target.value))}
            className="w-full accent-emerald-400"
          />
        </label>

        <label className="p-3 rounded-xl bg-slate-900/50 border border-slate-800/80 space-y-1.5">
          <span className="text-slate-300">Mute window (seconds)</span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              step={0.5}
              value={muteStartSec}
              onChange={(e) => setMuteStartSec(Math.max(0, Number(e.target.value) || 0))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs font-mono tabular-nums text-white"
              aria-label="Mute start seconds"
            />
            <span className="text-slate-500">to</span>
            <input
              type="number"
              min={0}
              step={0.5}
              value={muteEndSec}
              onChange={(e) => setMuteEndSec(Math.max(0, Number(e.target.value) || 0))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs font-mono tabular-nums text-white"
              aria-label="Mute end seconds"
            />
          </div>
        </label>

        <label className="min-h-[44px] p-3 rounded-xl bg-slate-900/50 border border-slate-800/80 flex items-center gap-2.5 cursor-pointer text-slate-200">
          <input
            type="checkbox"
            checked={addSubtleMaskNoise}
            onChange={(e) => setAddSubtleMaskNoise(e.target.checked)}
            className="accent-emerald-400"
          />
          <span>Add subtle acoustic dither</span>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-900">
        <span className="text-xs text-slate-400">
          {statusMsg || 'Note: Resampling shifts pitch and playback speed together; ideal for stripping voiceprints before sharing clips.'}
        </span>
        <button
          type="button"
          disabled={!file || busy}
          onClick={() => void handleExport()}
          className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 border border-emerald-500/40 text-emerald-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{busy ? 'Encoding WAV...' : 'Export Clean WAV'}</span>
        </button>
      </div>
    </section>
  );
}
