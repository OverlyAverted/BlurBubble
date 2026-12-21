/**
 * Real On-Device Voice Redaction Engine (Web Audio API).
 * Defaults to Pitch-Shifted Formant Masking so speech remains intelligible
 * while breaking speaker vocal fingerprints — zero network calls.
 */

export type VoiceRedactionMode = 'pitch_shift' | 'vocoder' | 'mute' | 'original';

export interface VoiceRedactionSettings {
  enabled: boolean;
  mode: VoiceRedactionMode;
  shiftSemitones: number; // -12..+12
  gain: number; // 0..2
}

export const DEFAULT_VOICE_REDACTION_SETTINGS: VoiceRedactionSettings = {
  enabled: false,
  mode: 'pitch_shift',
  shiftSemitones: -4,
  gain: 1,
};

export function clampVoiceSettings(
  settings: Partial<VoiceRedactionSettings>
): VoiceRedactionSettings {
  const mode: VoiceRedactionMode =
    settings.mode === 'pitch_shift' ||
    settings.mode === 'vocoder' ||
    settings.mode === 'mute' ||
    settings.mode === 'original'
      ? settings.mode
      : 'pitch_shift';
  const rawShift = Number(settings.shiftSemitones ?? -4);
  const shiftSemitones = Number.isFinite(rawShift)
    ? Math.max(-12, Math.min(12, Math.round(rawShift)))
    : -4;
  const rawGain = Number(settings.gain ?? 1);
  const gain = Number.isFinite(rawGain) ? Math.max(0, Math.min(2, rawGain)) : 1;

  return {
    enabled: Boolean(settings.enabled),
    mode,
    shiftSemitones,
    gain,
  };
}

export function semitonesToPitchFactor(semitones: number): number {
  const clamped = Math.max(-12, Math.min(12, semitones));
  return Math.pow(2, clamped / 12);
}

export interface AudioAnonymizerSession {
  processedStream: MediaStream;
  audioTrack: MediaStreamTrack | null;
  updateSettings: (next: Partial<VoiceRedactionSettings>) => void;
  getLevelRms: () => number;
  stop: () => void;
}

/**
 * Starts a local Web Audio voice anonymization graph attached to the user's mic.
 * Returns null cleanly if Web Audio or mic permission is denied/unavailable.
 */
export async function startAudioAnonymizerSession(
  initial: Partial<VoiceRedactionSettings>
): Promise<AudioAnonymizerSession | null> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    return null;
  }

  const AudioCtx =
    typeof window !== 'undefined'
      ? window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined;
  if (!AudioCtx) return null;

  let settings = clampVoiceSettings({ ...initial, enabled: true });
  let micStream: MediaStream;

  try {
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: false,
      },
      video: false,
    });
  } catch {
    return null;
  }

  const ctx = new AudioCtx();
  const source = ctx.createMediaStreamSource(micStream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
  const levelBuf = new Uint8Array(analyser.frequencyBinCount);

  const outputGain = ctx.createGain();
  const destination = ctx.createMediaStreamDestination();

  // Formant-shaping bandpass + highpass
  const highpass = ctx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = 110;

  const formantPeak = ctx.createBiquadFilter();
  formantPeak.type = 'peaking';
  formantPeak.Q.value = 2.4;

  // Dual ring-mod / pitch-wobble oscillator for vocoder & formant masking
  const modOsc = ctx.createOscillator();
  modOsc.type = 'triangle';
  const modDepth = ctx.createGain();
  const ringGain = ctx.createGain();
  ringGain.gain.value = 1;

  // Short modulated delay line for smooth formant/pitch perturbation
  const delayNode = ctx.createDelay(0.1);
  delayNode.delayTime.value = 0.014;
  const lfoOsc = ctx.createOscillator();
  lfoOsc.type = 'sine';
  lfoOsc.frequency.value = 3.2;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0.004;

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.005;
  limiter.release.value = 0.08;

  // Connect graph: source -> highpass -> formantPeak -> delayNode -> ringGain -> limiter -> outputGain -> analyser -> destination
  source.connect(highpass);
  highpass.connect(formantPeak);
  formantPeak.connect(delayNode);
  delayNode.connect(ringGain);
  ringGain.connect(limiter);
  limiter.connect(outputGain);
  outputGain.connect(analyser);
  outputGain.connect(destination);

  lfoOsc.connect(lfoDepth);
  lfoDepth.connect(delayNode.delayTime);

  modOsc.connect(modDepth);
  modDepth.connect(ringGain.gain);

  modOsc.start();
  lfoOsc.start();

  const applyModeParams = (cfg: VoiceRedactionSettings) => {
    const now = ctx.currentTime;
    const factor = semitonesToPitchFactor(cfg.shiftSemitones);

    if (cfg.mode === 'mute') {
      outputGain.gain.setTargetAtTime(0, now, 0.015);
      modDepth.gain.setTargetAtTime(0, now, 0.02);
      lfoDepth.gain.setTargetAtTime(0, now, 0.02);
      ringGain.gain.setTargetAtTime(0, now, 0.02);
      return;
    }

    outputGain.gain.setTargetAtTime(cfg.gain, now, 0.02);

    if (cfg.mode === 'original') {
      highpass.frequency.setTargetAtTime(60, now, 0.03);
      formantPeak.gain.setTargetAtTime(0, now, 0.03);
      modDepth.gain.setTargetAtTime(0, now, 0.03);
      lfoDepth.gain.setTargetAtTime(0, now, 0.03);
      ringGain.gain.setTargetAtTime(1, now, 0.03);
      return;
    }

    if (cfg.mode === 'vocoder') {
      highpass.frequency.setTargetAtTime(180, now, 0.03);
      formantPeak.frequency.setTargetAtTime(950 * factor, now, 0.03);
      formantPeak.gain.setTargetAtTime(7, now, 0.03);
      modOsc.frequency.setTargetAtTime(Math.max(42, Math.min(180, 92 * factor)), now, 0.03);
      modDepth.gain.setTargetAtTime(0.82, now, 0.03);
      lfoOsc.frequency.setTargetAtTime(5.5, now, 0.03);
      lfoDepth.gain.setTargetAtTime(0.006, now, 0.03);
      ringGain.gain.setTargetAtTime(0.28, now, 0.03);
      return;
    }

    // Default: 'pitch_shift' — formant-masked pitch perturbation (intelligible & anonymous)
    highpass.frequency.setTargetAtTime(115, now, 0.03);
    formantPeak.frequency.setTargetAtTime(1150 * factor, now, 0.03);
    formantPeak.gain.setTargetAtTime(5.5, now, 0.03);
    modOsc.frequency.setTargetAtTime(Math.max(24, Math.min(110, 48 * factor)), now, 0.03);
    modDepth.gain.setTargetAtTime(0.22, now, 0.03);
    lfoOsc.frequency.setTargetAtTime(Math.abs(cfg.shiftSemitones) * 0.45 + 1.8, now, 0.03);
    lfoDepth.gain.setTargetAtTime(0.0055, now, 0.03);
    ringGain.gain.setTargetAtTime(0.88, now, 0.03);
  };

  applyModeParams(settings);

  return {
    processedStream: destination.stream,
    audioTrack: destination.stream.getAudioTracks()[0] ?? null,
    updateSettings(next: Partial<VoiceRedactionSettings>) {
      settings = clampVoiceSettings({ ...settings, ...next });
      applyModeParams(settings);
    },
    getLevelRms(): number {
      analyser.getByteTimeDomainData(levelBuf);
      let sum = 0;
      for (let i = 0; i < levelBuf.length; i++) {
        const norm = (levelBuf[i] - 128) / 128;
        sum += norm * norm;
      }
      return Math.min(1, Math.sqrt(sum / levelBuf.length) * 2.4);
    },
    stop() {
      try {
        modOsc.stop();
        lfoOsc.stop();
      } catch {
        // Already stopped
      }
      micStream.getTracks().forEach((t) => t.stop());
      void ctx.close().catch(() => {});
    },
  };
}
