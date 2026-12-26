/**
 * Pure Ultrasonic Audio Beacon Detector (18–22 kHz)
 *
 * Uses raw Web Audio API FFT analysis with echoCancellation, noiseSuppression,
 * and autoGainControl explicitly disabled so high-frequency tones are not filtered out.
 * Never records, stores, or uploads raw audio samples.
 */

export const ULTRASONIC_BAND_MIN_HZ = 18_000;
export const ULTRASONIC_BAND_MAX_HZ = 22_000;

export interface UltrasonicAnalysisFrame {
  sampleRateHz: number;
  nyquistHz: number;
  canHearUltrasonic: boolean;
  bandFloorDb: number;
  peakFreqHz: number;
  peakDb: number;
  snrDb: number;
  isSpike: boolean;
  bandBins: Array<{ freqHz: number; db: number }>;
}

export interface UltrasonicEventRecord {
  id: string;
  detectedAt: string;
  peakFreqHz: number;
  peakDb: number;
  snrDb: number;
  durationMs: number;
  micSampleRateHz: number;
  classification: 'possible_beacon' | 'ambient_harmonic' | 'inconclusive';
}

export function getNyquistCeilingHz(sampleRateHz: number): number {
  if (!Number.isFinite(sampleRateHz) || sampleRateHz <= 0) return 0;
  return sampleRateHz / 2;
}

export function canSampleRateCaptureBand(sampleRateHz: number, minTargetHz = ULTRASONIC_BAND_MIN_HZ): boolean {
  return getNyquistCeilingHz(sampleRateHz) > minTargetHz + 500;
}

export function classifyUltrasonicEvent(durationMs: number, snrDb: number): UltrasonicEventRecord['classification'] {
  if (durationMs >= 1_800 && snrDb >= 14) return 'possible_beacon';
  if (durationMs >= 500 && snrDb >= 10) return 'inconclusive';
  return 'ambient_harmonic';
}

/**
 * Pure FFT spectrum analyzer usable in browsers and Node unit tests.
 */
export function analyzeUltrasonicSpectrum(
  magnitudesDb: Float32Array | number[],
  sampleRateHz: number,
  options?: {
    bandMinHz?: number;
    bandMaxHz?: number;
    displayMinHz?: number;
    displayMaxHz?: number;
    snrThresholdDb?: number;
    minDb?: number;
  },
): UltrasonicAnalysisFrame {
  const bandMinHz = options?.bandMinHz ?? ULTRASONIC_BAND_MIN_HZ;
  const bandMaxHz = options?.bandMaxHz ?? ULTRASONIC_BAND_MAX_HZ;
  const displayMinHz = options?.displayMinHz ?? 16_000;
  const displayMaxHz = options?.displayMaxHz ?? 23_500;
  const snrThresholdDb = options?.snrThresholdDb ?? 12;
  const minDb = options?.minDb ?? -88;

  const nyquistHz = getNyquistCeilingHz(sampleRateHz);
  const canHearUltrasonic = canSampleRateCaptureBand(sampleRateHz, bandMinHz);
  const binCount = magnitudesDb.length;
  const hzPerBin = binCount > 0 ? nyquistHz / binCount : 0;

  if (!binCount || hzPerBin <= 0) {
    return {
      sampleRateHz,
      nyquistHz,
      canHearUltrasonic: false,
      bandFloorDb: -100,
      peakFreqHz: 0,
      peakDb: -100,
      snrDb: 0,
      isSpike: false,
      bandBins: [],
    };
  }

  const bandValues: number[] = [];
  let peakDb = -Infinity;
  let peakFreqHz = 0;
  const bandBins: Array<{ freqHz: number; db: number }> = [];

  for (let i = 0; i < binCount; i++) {
    const freqHz = i * hzPerBin;
    const raw = magnitudesDb[i];
    const db = Number.isFinite(raw) ? raw : -100;

    if (freqHz >= displayMinHz && freqHz <= displayMaxHz) {
      bandBins.push({ freqHz: Math.round(freqHz), db });
    }
    if (freqHz >= bandMinHz && freqHz <= Math.min(bandMaxHz, nyquistHz - 200)) {
      bandValues.push(db);
      if (db > peakDb) {
        peakDb = db;
        peakFreqHz = freqHz;
      }
    }
  }

  if (bandValues.length === 0) {
    return {
      sampleRateHz,
      nyquistHz,
      canHearUltrasonic: false,
      bandFloorDb: -100,
      peakFreqHz: 0,
      peakDb: -100,
      snrDb: 0,
      isSpike: false,
      bandBins,
    };
  }

  // Median approximates noise floor without being skewed by narrowband beacons.
  const sorted = [...bandValues].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const bandFloorDb = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const snrDb = Math.max(0, peakDb - bandFloorDb);
  const isSpike = peakDb >= minDb && snrDb >= snrThresholdDb;

  return {
    sampleRateHz,
    nyquistHz,
    canHearUltrasonic,
    bandFloorDb: Number(bandFloorDb.toFixed(1)),
    peakFreqHz: Math.round(peakFreqHz),
    peakDb: Number(peakDb.toFixed(1)),
    snrDb: Number(snrDb.toFixed(1)),
    isSpike,
    bandBins,
  };
}

/**
 * Plays a quiet, short 19.2 kHz test chirp (0.6s) so users can check whether
 * their phone speaker/microphone chain can actually pass ultrasonic frequencies.
 */
export async function playUltrasonicSelfTestTone(freqHz = 19_200, durationMs = 600): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return false;

  const ctx = new AudioCtx();
  try {
    if (ctx.state === 'suspended') await ctx.resume();
    if (getNyquistCeilingHz(ctx.sampleRate) <= freqHz + 300) {
      await ctx.close();
      return false;
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqHz, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.04, ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.04, ctx.currentTime + durationMs / 1000 - 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
    await new Promise((resolve) => window.setTimeout(resolve, durationMs + 80));
    await ctx.close();
    return true;
  } catch {
    try {
      await ctx.close();
    } catch {
      // ignore close errors
    }
    return false;
  }
}
