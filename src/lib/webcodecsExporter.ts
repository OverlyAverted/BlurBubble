/**
 * Hardware-Accelerated WebCodecs Video Redaction Exporter (v2.5.0)
 *
 * Uses native VideoEncoder + VideoFrame piped into mp4-muxer (H.264 MP4)
 * or webm-muxer (VP9 WebM). Falls back cleanly when WebCodecs is unsupported
 * (e.g., older browsers or restricted environments).
 */

import { Muxer as Mp4Muxer, ArrayBufferTarget as Mp4ArrayBufferTarget } from 'mp4-muxer';
import { Muxer as WebmMuxer, ArrayBufferTarget as WebmArrayBufferTarget } from 'webm-muxer';

export type WebCodecsContainer = 'mp4' | 'webm';

export interface WebCodecsSupportReport {
  supported: boolean;
  preferredContainer: WebCodecsContainer | null;
  codecString: string | null;
  hardwareAccelerated: boolean;
  reason: string;
}

export async function probeWebCodecsSupport(
  width = 960,
  height = 540,
  fps = 24
): Promise<WebCodecsSupportReport> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return {
      supported: false,
      preferredContainer: null,
      codecString: null,
      hardwareAccelerated: false,
      reason: 'WebCodecs VideoEncoder not available — falling back to MediaRecorder.',
    };
  }

  const candidates: Array<{ container: WebCodecsContainer; codec: string }> = [
    { container: 'mp4', codec: 'avc1.42001f' },
    { container: 'mp4', codec: 'avc1.4d002a' },
    { container: 'webm', codec: 'vp09.00.10.08' },
    { container: 'webm', codec: 'vp8' },
  ];

  for (const candidate of candidates) {
    try {
      const hwCheck = await VideoEncoder.isConfigSupported({
        codec: candidate.codec,
        width,
        height,
        bitrate: 2_500_000,
        framerate: fps,
        hardwareAcceleration: 'prefer-hardware',
      });
      if (hwCheck.supported) {
        return {
          supported: true,
          preferredContainer: candidate.container,
          codecString: candidate.codec,
          hardwareAccelerated: hwCheck.config?.hardwareAcceleration !== 'prefer-software',
          reason: `Hardware WebCodecs ready (${candidate.container.toUpperCase()} · ${candidate.codec}).`,
        };
      }
    } catch {
      // Continue trying next codec
    }
  }

  return {
    supported: false,
    preferredContainer: null,
    codecString: null,
    hardwareAccelerated: false,
    reason: 'No supported H.264/VP9 encoder config found — using MediaRecorder.',
  };
}

export interface WebCodecsRecorderSession {
  container: WebCodecsContainer;
  codec: string;
  captureFrame(canvas: HTMLCanvasElement): void;
  finish(): Promise<{ blob: Blob; bytes: Uint8Array; filename: string; frameCount: number }>;
  abort(): void;
}

export async function startWebCodecsRecorder(options: {
  width: number;
  height: number;
  fps?: number;
  bitrate?: number;
  container?: WebCodecsContainer;
  codec?: string;
}): Promise<WebCodecsRecorderSession> {
  const fps = options.fps ?? 24;
  const bitrate = options.bitrate ?? 2_500_000;
  const width = options.width % 2 === 0 ? options.width : options.width - 1;
  const height = options.height % 2 === 0 ? options.height : options.height - 1;

  const support = await probeWebCodecsSupport(width, height, fps);
  const container: WebCodecsContainer = options.container ?? support.preferredContainer ?? 'webm';
  const codec = options.codec ?? support.codecString ?? (container === 'mp4' ? 'avc1.42001f' : 'vp09.00.10.08');

  if (!support.supported) {
    throw new Error(support.reason);
  }

  let frameCount = 0;
  let aborted = false;

  if (container === 'mp4') {
    const target = new Mp4ArrayBufferTarget();
    const muxer = new Mp4Muxer({
      target,
      video: {
        codec: 'avc',
        width,
        height,
      },
      fastStart: 'in-memory',
    });

    const encoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (err) => {
        console.error('WebCodecs MP4 encoder error:', err);
      },
    });

    encoder.configure({
      codec,
      width,
      height,
      bitrate,
      framerate: fps,
      hardwareAcceleration: 'prefer-hardware',
    });

    return {
      container: 'mp4',
      codec,
      captureFrame(canvas: HTMLCanvasElement) {
        if (aborted || encoder.state !== 'configured') return;
        const timestampUs = Math.round((frameCount * 1_000_000) / fps);
        const frame = new VideoFrame(canvas, {
          timestamp: timestampUs,
          duration: Math.round(1_000_000 / fps),
        });
        encoder.encode(frame, { keyFrame: frameCount % (fps * 2) === 0 });
        frame.close();
        frameCount += 1;
      },
      async finish() {
        if (encoder.state === 'configured') {
          await encoder.flush();
          encoder.close();
        }
        muxer.finalize();
        const bytes = new Uint8Array(target.buffer);
        const filename = `blurbubble-redacted-${Date.now()}.mp4`;
        return {
          blob: new Blob([bytes], { type: 'video/mp4' }),
          bytes,
          filename,
          frameCount,
        };
      },
      abort() {
        aborted = true;
        try {
          if (encoder.state !== 'closed') encoder.close();
        } catch {}
      },
    };
  }

  // WebM VP9/VP8 path
  const target = new WebmArrayBufferTarget();
  const muxer = new WebmMuxer({
    target,
    video: {
      codec: codec.startsWith('vp09') ? 'V_VP9' : 'V_VP8',
      width,
      height,
      frameRate: fps,
    },
  });

  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      console.error('WebCodecs WebM encoder error:', err);
    },
  });

  encoder.configure({
    codec,
    width,
    height,
    bitrate,
    framerate: fps,
    hardwareAcceleration: 'prefer-hardware',
  });

  return {
    container: 'webm',
    codec,
    captureFrame(canvas: HTMLCanvasElement) {
      if (aborted || encoder.state !== 'configured') return;
      const timestampUs = Math.round((frameCount * 1_000_000) / fps);
      const frame = new VideoFrame(canvas, {
        timestamp: timestampUs,
        duration: Math.round(1_000_000 / fps),
      });
      encoder.encode(frame, { keyFrame: frameCount % (fps * 2) === 0 });
      frame.close();
      frameCount += 1;
    },
    async finish() {
      if (encoder.state === 'configured') {
        await encoder.flush();
        encoder.close();
      }
      muxer.finalize();
      const bytes = new Uint8Array(target.buffer);
      const filename = `blurbubble-redacted-${Date.now()}.webm`;
      return {
        blob: new Blob([bytes], { type: 'video/webm' }),
        bytes,
        filename,
        frameCount,
      };
    },
    abort() {
      aborted = true;
      try {
        if (encoder.state !== 'closed') encoder.close();
      } catch {}
    },
  };
}
