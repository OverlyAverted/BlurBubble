/**
 * Offline Audio File Redactor & Metadata Scrubber (100% client-side)
 *
 * Decodes uploaded audio clips via Web Audio API, applies optional pitch/formant
 * masking and time-range muting, and re-encodes to pure 16-bit PCM WAV with ZERO
 * ID3 / EXIF / GPS / encoder metadata tags preserved.
 */

export interface AudioRedactionOptions {
  pitchSemitones: number; // -8..+8 (0 = unchanged)
  muteStartSec: number;
  muteEndSec: number;
  addSubtleMaskNoise: boolean;
}

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

/**
 * Pure 16-bit PCM mono/stereo WAV encoder with zero extra metadata chunks.
 */
export function encodePcm16Wav(channels: Float32Array[], sampleRate: number): Uint8Array {
  const numChannels = Math.max(1, Math.min(2, channels.length));
  const frameCount = channels[0]?.length ?? 0;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataBytes = frameCount * blockAlign;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM linear format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // 16-bit
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < frameCount; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const s = Math.max(-1, Math.min(1, channels[ch][i] ?? 0));
      view.setInt16(offset, s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff), true);
      offset += 2;
    }
  }
  return new Uint8Array(buffer);
}

/**
 * Pure sample-buffer redactor: muting a time window + optional soft noise bed
 * + resampling-based pitch/speed shift. Usable in browsers and Node tests.
 */
export function redactPcmSamples(
  input: Float32Array,
  sampleRate: number,
  options: AudioRedactionOptions,
): Float32Array {
  const clampedSemi = Math.max(-8, Math.min(8, options.pitchSemitones));
  const rateFactor = clampedSemi === 0 ? 1 : Math.pow(2, clampedSemi / 12);
  const muteStartIdx = Math.max(0, Math.floor(Math.min(options.muteStartSec, options.muteEndSec) * sampleRate));
  const muteEndIdx = Math.min(input.length, Math.floor(Math.max(options.muteStartSec, options.muteEndSec) * sampleRate));

  const outLen = Math.max(1, Math.floor(input.length / rateFactor));
  const out = new Float32Array(outLen);

  for (let i = 0; i < outLen; i++) {
    const srcPos = i * rateFactor;
    const idx0 = Math.floor(srcPos);
    const frac = srcPos - idx0;

    if (idx0 >= muteStartIdx && idx0 < muteEndIdx && muteEndIdx > muteStartIdx) {
      out[i] = 0;
      continue;
    }

    const s0 = input[idx0] ?? 0;
    const s1 = input[idx0 + 1] ?? s0;
    let sample = s0 + (s1 - s0) * frac;

    if (options.addSubtleMaskNoise) {
      // Very light deterministic dithering noise to disrupt acoustic fingerprint hashes
      const jitter = Math.sin(i * 12.9898) * 43758.5453;
      const noise = (jitter - Math.floor(jitter)) * 2 - 1;
      sample += noise * 0.008;
    }

    out[i] = Math.max(-1, Math.min(1, sample));
  }

  return out;
}

export async function redactAudioFileToWav(
  file: File,
  options: AudioRedactionOptions,
): Promise<{ blob: Blob; durationSec: number; sampleRate: number }> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API is unavailable in this browser.');
  }

  const arrayBuffer = await file.arrayBuffer();
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channels: Float32Array[] = [];
    const maxChannels = Math.min(2, decoded.numberOfChannels);
    for (let ch = 0; ch < maxChannels; ch++) {
      channels.push(redactPcmSamples(decoded.getChannelData(ch), decoded.sampleRate, options));
    }
    const wavBytes = encodePcm16Wav(channels, decoded.sampleRate);
    const wavBuffer = new ArrayBuffer(wavBytes.byteLength);
    new Uint8Array(wavBuffer).set(wavBytes);
    const blob = new Blob([wavBuffer], { type: 'audio/wav' });
    return {
      blob,
      durationSec: Number(((channels[0]?.length ?? 0) / decoded.sampleRate).toFixed(2)),
      sampleRate: decoded.sampleRate,
    };
  } finally {
    await ctx.close().catch(() => {});
  }
}
