import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Radio, Trash2, Volume2 } from 'lucide-react';
import {
  analyzeUltrasonicSpectrum,
  classifyUltrasonicEvent,
  playUltrasonicSelfTestTone,
  ULTRASONIC_BAND_MAX_HZ,
  ULTRASONIC_BAND_MIN_HZ,
  type UltrasonicAnalysisFrame,
  type UltrasonicEventRecord,
} from '../../lib/ultrasonicDetector';

export interface UltrasonicBeaconDetectorProps {
  onEventLogged?: (event: UltrasonicEventRecord) => void;
}

export function UltrasonicBeaconDetector({ onEventLogged }: UltrasonicBeaconDetectorProps) {
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sensitivityDb, setSensitivityDb] = useState(12);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [testNote, setTestNote] = useState<string | null>(null);
  const [frame, setFrame] = useState<UltrasonicAnalysisFrame | null>(null);
  const [events, setEvents] = useState<UltrasonicEventRecord[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const activeSpikeRef = useRef<{ startMs: number; peakFreqHz: number; peakDb: number; maxSnrDb: number } | null>(null);
  const sensitivityRef = useRef(sensitivityDb);

  useEffect(() => {
    sensitivityRef.current = sensitivityDb;
  }, [sensitivityDb]);

  const stopListening = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    activeSpikeRef.current = null;
    setListening(false);
  }, []);

  useEffect(() => () => stopListening(), [stopListening]);

  const drawSpectrum = useCallback((analysis: UltrasonicAnalysisFrame) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, width, height);

    const bins = analysis.bandBins;
    if (bins.length === 0) return;

    // Highlight 18–22 kHz ultrasonic target band
    const minFreq = bins[0].freqHz;
    const maxFreq = bins[bins.length - 1].freqHz;
    const span = Math.max(1, maxFreq - minFreq);
    const bandStartX = ((ULTRASONIC_BAND_MIN_HZ - minFreq) / span) * width;
    const bandEndX = ((ULTRASONIC_BAND_MAX_HZ - minFreq) / span) * width;
    ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
    ctx.fillRect(bandStartX, 0, Math.max(2, bandEndX - bandStartX), height);

    // Draw FFT bars
    const barW = Math.max(1, width / bins.length);
    for (let i = 0; i < bins.length; i++) {
      const bin = bins[i];
      const norm = Math.max(0, Math.min(1, (bin.db + 100) / 75));
      const barH = norm * (height - 18);
      const inTarget = bin.freqHz >= ULTRASONIC_BAND_MIN_HZ && bin.freqHz <= ULTRASONIC_BAND_MAX_HZ;
      const isPeak = analysis.isSpike && inTarget && Math.abs(bin.freqHz - analysis.peakFreqHz) < 180;
      ctx.fillStyle = isPeak
        ? '#f43f5e'
        : inTarget
          ? 'rgba(251, 191, 36, 0.72)'
          : 'rgba(100, 116, 139, 0.45)';
      ctx.fillRect(i * barW, height - barH, Math.max(1, barW - 0.5), barH);
    }

    // Frequency labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText('16 kHz', 6, 13);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('18–22 kHz watch band', Math.max(60, bandStartX + 4), 13);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`${(analysis.nyquistHz / 1000).toFixed(1)} kHz cap`, width - 82, 13);
  }, []);

  const startListening = async () => {
    setErrorMsg(null);
    setTestNote(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setErrorMsg('Microphone API is unavailable in this browser.');
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      setErrorMsg('Web Audio API is unavailable in this browser.');
      return;
    }

    setBusy(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });

      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') await ctx.resume();

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0.65;
      source.connect(analyser);

      const bins = new Float32Array(analyser.frequencyBinCount);
      streamRef.current = stream;
      audioCtxRef.current = ctx;
      setListening(true);

      let lastUiUpdate = 0;

      const loop = () => {
        if (!audioCtxRef.current) return;
        analyser.getFloatFrequencyData(bins);
        const analysis = analyzeUltrasonicSpectrum(bins, ctx.sampleRate, {
          snrThresholdDb: sensitivityRef.current,
        });
        drawSpectrum(analysis);

        const now = performance.now();
        if (analysis.isSpike) {
          if (!activeSpikeRef.current) {
            activeSpikeRef.current = {
              startMs: now,
              peakFreqHz: analysis.peakFreqHz,
              peakDb: analysis.peakDb,
              maxSnrDb: analysis.snrDb,
            };
          } else {
            if (analysis.snrDb > activeSpikeRef.current.maxSnrDb) {
              activeSpikeRef.current.maxSnrDb = analysis.snrDb;
              activeSpikeRef.current.peakFreqHz = analysis.peakFreqHz;
              activeSpikeRef.current.peakDb = analysis.peakDb;
            }
          }
        } else if (activeSpikeRef.current) {
          const durationMs = Math.round(now - activeSpikeRef.current.startMs);
          if (durationMs >= 450) {
            const classification = classifyUltrasonicEvent(durationMs, activeSpikeRef.current.maxSnrDb);
            const record: UltrasonicEventRecord = {
              id: `us-${Date.now().toString(36)}`,
              detectedAt: new Date().toLocaleTimeString(),
              peakFreqHz: activeSpikeRef.current.peakFreqHz,
              peakDb: activeSpikeRef.current.peakDb,
              snrDb: Number(activeSpikeRef.current.maxSnrDb.toFixed(1)),
              durationMs,
              micSampleRateHz: ctx.sampleRate,
              classification,
            };
            setEvents((prev) => [record, ...prev].slice(0, 20));
            onEventLogged?.(record);
          }
          activeSpikeRef.current = null;
        }

        if (now - lastUiUpdate > 120) {
          lastUiUpdate = now;
          setFrame(analysis);
        }
        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      stopListening();
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Microphone access was denied. Enable mic permission to sweep for ultrasonic beacons.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSelfTest = async () => {
    setTestNote('Playing quiet 19.2 kHz check tone...');
    const ok = await playUltrasonicSelfTestTone(19_200, 650);
    setTestNote(
      ok
        ? '19.2 kHz test tone sent. If listening is active and your hardware mic supports >19 kHz, you will see a spike.'
        : 'This audio output hardware sample rate cannot emit 19.2 kHz.',
    );
  };

  return (
    <section
      id="ultrasonic-beacon-detector"
      className="bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="text-emerald-400 font-semibold">Live Sensor</span>
            <span aria-hidden="true">·</span>
            <span>On-device FFT</span>
            <span aria-hidden="true">·</span>
            <span>Zero audio saved</span>
          </div>
          <h3 className="text-base font-semibold text-white">Ultrasonic Beacon Listener (18–22 kHz)</h3>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Checks raw microphone frequencies above human hearing for possible cross-device TV, retail, or ad-tracking audio beacons. Processing stays in RAM only.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSelfTest}
            className="min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5 text-amber-300" />
            <span>Test 19.2 kHz</span>
          </button>
          <button
            id="ultrasonic-listen-toggle-btn"
            type="button"
            disabled={busy}
            onClick={() => (listening ? stopListening() : void startListening())}
            className={`min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
              listening
                ? 'bg-rose-500/20 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30'
                : 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
            }`}
          >
            {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            <span>{busy ? 'Starting...' : listening ? 'Stop Listening' : 'Start Sweep'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}
      {testNote && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
          {testNote}
        </div>
      )}

      <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
        <canvas
          ref={canvasRef}
          width={680}
          height={140}
          className="w-full h-[140px] block"
          aria-label="Live 16 to 23.5 kHz ultrasonic frequency spectrum"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <div className="text-slate-400">Mic Nyquist Cap</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-white mt-0.5">
            {frame ? `${(frame.nyquistHz / 1000).toFixed(1)} kHz` : '—'}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <div className="text-slate-400">Watch-Band Peak</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-white mt-0.5">
            {frame && frame.peakFreqHz > 0 ? `${(frame.peakFreqHz / 1000).toFixed(2)} kHz` : '—'}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <div className="text-slate-400">Signal Over Floor</div>
          <div
            className={`font-mono tabular-nums text-sm font-semibold mt-0.5 ${
              frame?.isSpike ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {frame ? `+${frame.snrDb.toFixed(1)} dB` : '—'}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <div className="text-slate-400">Status</div>
          <div className="text-sm font-semibold text-white mt-0.5">
            {!listening
              ? 'Standby'
              : frame && !frame.canHearUltrasonic
                ? 'Mic band limited'
                : frame?.isSpike
                  ? 'Tone spike'
                  : 'Clear'}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
        <label className="flex items-center gap-3 flex-1 max-w-sm">
          <span className="whitespace-nowrap">Spike threshold:</span>
          <input
            type="range"
            min={8}
            max={26}
            step={1}
            value={sensitivityDb}
            onChange={(e) => setSensitivityDb(Number(e.target.value))}
            className="flex-1 accent-emerald-400"
          />
          <span className="font-mono tabular-nums text-slate-200 w-12 text-right">+{sensitivityDb} dB</span>
        </label>
        <p className="text-slate-400">
          Note: Phone speakers, charging bricks, and LED dimmers can also emit faint tones near 18–20 kHz.
        </p>
      </div>

      <div className="border-t border-slate-900 pt-3 space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-amber-300" />
            <span>Sustained Tone Events ({events.length})</span>
          </h4>
          {events.length > 0 && (
            <button
              type="button"
              onClick={() => setEvents([])}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
        {events.length === 0 ? (
          <p className="text-xs text-slate-500">
            No sustained ultrasonic tones detected yet. Tap Start Sweep to monitor your current room.
          </p>
        ) : (
          <ul className="divide-y divide-slate-900 text-xs">
            {events.map((ev) => (
              <li key={ev.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono tabular-nums text-slate-200">
                  <span>{ev.detectedAt}</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>{(ev.peakFreqHz / 1000).toFixed(2)} kHz</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>+{ev.snrDb} dB</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>{(ev.durationMs / 1000).toFixed(1)}s</span>
                </div>
                <span
                  className={
                    ev.classification === 'possible_beacon'
                      ? 'text-rose-400 font-semibold'
                      : ev.classification === 'inconclusive'
                        ? 'text-amber-300'
                        : 'text-slate-400'
                  }
                >
                  {ev.classification === 'possible_beacon'
                    ? 'Possible beacon'
                    : ev.classification === 'inconclusive'
                      ? 'Inconclusive'
                      : 'Brief harmonic'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
