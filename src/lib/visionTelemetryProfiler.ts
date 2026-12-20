/**
 * Fixed-Size Rolling ISP Frame-Budget Telemetry Profiler
 *
 * Tracks detection latency, mask composition latency, end-to-end frame time,
 * median/p95 percentiles, effective FPS, and 30/60 fps camera budget compliance
 * in a bounded 60-sample circular buffer (zero unbounded memory growth).
 */

export type TargetFpsBudget = 30 | 60;

export type BudgetComplianceStatus = 'idle' | 'pass' | 'marginal' | 'over_budget';

export type VisionExecutionDelegate = 'webgl2_gpu' | 'wasm_cpu' | 'native_api' | 'ts_heuristic' | 'manual';

export interface FrameTelemetrySample {
  detectMs: number;
  composeMs: number;
  totalMs: number;
  faceCount: number;
  timestampMs: number;
}

export interface IspTelemetrySnapshot {
  sampleCount: number;
  capacity: number;
  targetFps: TargetFpsBudget;
  budgetMs: number;
  avgDetectMs: number;
  avgComposeMs: number;
  avgTotalMs: number;
  medianTotalMs: number;
  p95TotalMs: number;
  lastDetectMs: number;
  lastComposeMs: number;
  lastTotalMs: number;
  effectiveFps: number;
  lastFaceCount: number;
  budgetStatus: BudgetComplianceStatus;
  delegate: VisionExecutionDelegate;
}

export const ISP_TELEMETRY_CAPACITY = 60;
const MAX_PLAUSIBLE_FRAME_MS = 2000; // Guards p95 against Safari/Chrome background-tab throttling

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function computePercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(sorted.length - 1, idx))];
}

export function getFrameBudgetMs(targetFps: TargetFpsBudget): number {
  return targetFps === 60 ? 16.67 : 33.33;
}

export class IspTelemetryProfiler {
  private readonly capacity: number;
  private readonly buffer: FrameTelemetrySample[];
  private writeIndex = 0;
  private count = 0;
  private lastTimestampMs = 0;
  private delegate: VisionExecutionDelegate = 'ts_heuristic';

  constructor(capacity = ISP_TELEMETRY_CAPACITY) {
    this.capacity = Math.max(4, Math.floor(capacity));
    this.buffer = new Array<FrameTelemetrySample>(this.capacity);
  }

  public setDelegate(delegate: VisionExecutionDelegate): void {
    this.delegate = delegate;
  }

  public record(sample: Omit<FrameTelemetrySample, 'totalMs' | 'timestampMs'> & { timestampMs?: number }): void {
    const detectMs = Number.isFinite(sample.detectMs) ? Math.max(0, sample.detectMs) : 0;
    const composeMs = Number.isFinite(sample.composeMs) ? Math.max(0, sample.composeMs) : 0;
    const totalMs = detectMs + composeMs;
    const timestampMs = sample.timestampMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now());

    // Ignore extreme spikes caused by suspended/backgrounded browser tabs
    if (totalMs > MAX_PLAUSIBLE_FRAME_MS) {
      this.lastTimestampMs = timestampMs;
      return;
    }

    this.buffer[this.writeIndex] = {
      detectMs,
      composeMs,
      totalMs,
      faceCount: Math.max(0, Math.floor(sample.faceCount)),
      timestampMs,
    };
    this.writeIndex = (this.writeIndex + 1) % this.capacity;
    if (this.count < this.capacity) {
      this.count += 1;
    }
    this.lastTimestampMs = timestampMs;
  }

  public reset(): void {
    this.writeIndex = 0;
    this.count = 0;
    this.lastTimestampMs = 0;
  }

  public getSnapshot(targetFps: TargetFpsBudget = 30): IspTelemetrySnapshot {
    const budgetMs = getFrameBudgetMs(targetFps);
    if (this.count === 0) {
      return {
        sampleCount: 0,
        capacity: this.capacity,
        targetFps,
        budgetMs,
        avgDetectMs: 0,
        avgComposeMs: 0,
        avgTotalMs: 0,
        medianTotalMs: 0,
        p95TotalMs: 0,
        lastDetectMs: 0,
        lastComposeMs: 0,
        lastTotalMs: 0,
        effectiveFps: 0,
        lastFaceCount: 0,
        budgetStatus: 'idle',
        delegate: this.delegate,
      };
    }

    let sumDetect = 0;
    let sumCompose = 0;
    let sumTotal = 0;
    const totals: number[] = [];

    for (let i = 0; i < this.count; i++) {
      const s = this.buffer[i];
      sumDetect += s.detectMs;
      sumCompose += s.composeMs;
      sumTotal += s.totalMs;
      totals.push(s.totalMs);
    }

    totals.sort((a, b) => a - b);
    const lastIdx = (this.writeIndex - 1 + this.capacity) % this.capacity;
    const last = this.buffer[lastIdx];

    const avgDetectMs = round2(sumDetect / this.count);
    const avgComposeMs = round2(sumCompose / this.count);
    const avgTotalMs = round2(sumTotal / this.count);
    const medianTotalMs = round2(computePercentile(totals, 50));
    const p95TotalMs = round2(computePercentile(totals, 95));

    // Estimate effective throughput from processing time (clamped reasonably)
    const effectiveFps = avgTotalMs > 0 ? Math.min(240, round2(1000 / Math.max(4.16, avgTotalMs))) : 0;

    let budgetStatus: BudgetComplianceStatus = 'pass';
    if (p95TotalMs > budgetMs * 1.15) {
      budgetStatus = 'over_budget';
    } else if (p95TotalMs > budgetMs) {
      budgetStatus = 'marginal';
    }

    return {
      sampleCount: this.count,
      capacity: this.capacity,
      targetFps,
      budgetMs,
      avgDetectMs,
      avgComposeMs,
      avgTotalMs,
      medianTotalMs,
      p95TotalMs,
      lastDetectMs: round2(last.detectMs),
      lastComposeMs: round2(last.composeMs),
      lastTotalMs: round2(last.totalMs),
      effectiveFps,
      lastFaceCount: last.faceCount,
      budgetStatus,
      delegate: this.delegate,
    };
  }

  public getLastTimestampMs(): number {
    return this.lastTimestampMs;
  }
}
