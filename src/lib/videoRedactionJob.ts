export interface VideoRedactionJobProgress {
  processedFrames: number;
  totalFrames: number;
  percent: number;
  measuredFps: number;
  etaSeconds: number | null;
  status: 'idle' | 'running' | 'cancelled' | 'completed' | 'error';
  message?: string;
}

export function computeJobProgress(
  processedFrames: number,
  totalFrames: number,
  elapsedMs: number,
  status: VideoRedactionJobProgress['status'] = 'running'
): VideoRedactionJobProgress {
  const safeTotal = Math.max(1, Math.floor(totalFrames));
  const safeDone = Math.max(0, Math.min(safeTotal, Math.floor(processedFrames)));
  const elapsedSec = Math.max(0.001, elapsedMs / 1000);
  const measuredFps = safeDone > 0 ? Number((safeDone / elapsedSec).toFixed(1)) : 0;
  const remainingFrames = Math.max(0, safeTotal - safeDone);
  const etaSeconds =
    measuredFps > 0 && status === 'running' ? Math.ceil(remainingFrames / measuredFps) : status === 'completed' ? 0 : null;
  return {
    processedFrames: safeDone,
    totalFrames: safeTotal,
    percent: Math.round((safeDone / safeTotal) * 100),
    measuredFps,
    etaSeconds,
    status,
  };
}

export function formatEtaSeconds(etaSeconds: number | null): string {
  if (etaSeconds === null || !Number.isFinite(etaSeconds)) return 'Calculating...';
  if (etaSeconds <= 0) return 'Done';
  if (etaSeconds < 60) return `${etaSeconds}s left`;
  const m = Math.floor(etaSeconds / 60);
  const s = etaSeconds % 60;
  return `${m}m ${s}s left`;
}

/**
 * Cancelable frame-stepping coordinator for local batch/video redaction tasks.
 * Checks AbortSignal before every frame so users can halt heavy clips immediately.
 */
export async function runCancelableFrameJob(params: {
  totalFrames: number;
  signal: AbortSignal;
  onFrame: (frameIndex: number) => Promise<void> | void;
  onProgress?: (progress: VideoRedactionJobProgress) => void;
}): Promise<VideoRedactionJobProgress> {
  const startedAt = Date.now();
  const total = Math.max(1, Math.floor(params.totalFrames));

  for (let i = 0; i < total; i++) {
    if (params.signal.aborted) {
      const cancelled = computeJobProgress(i, total, Date.now() - startedAt, 'cancelled');
      params.onProgress?.(cancelled);
      return cancelled;
    }
    await params.onFrame(i);
    params.onProgress?.(computeJobProgress(i + 1, total, Date.now() - startedAt, i + 1 === total ? 'completed' : 'running'));
  }

  return computeJobProgress(total, total, Date.now() - startedAt, 'completed');
}
