/**
 * OEM Vision Benchmark Receipt Builder & ECDSA P-256 Signer
 *
 * Packages real on-device ISP frame-budget telemetry, active detection tier/delegate,
 * and RFC-9402 policy state into a signed JSON envelope directly verifiable offline
 * by PrivacyPassportModal / verifySignedPassportEnvelope().
 */

import { signStructuredAuditDocument } from './identityKeyStore';
import { APP_VERSION } from './appVersion';
import type { PrivacyLevel } from '../types';
import type { IspTelemetrySnapshot } from './visionTelemetryProfiler';

export interface VisionBenchmarkReceiptInput {
  sourceMode: 'photo' | 'camera' | 'synthetic_scene';
  activeTier: 'mediapipe_blazeface' | 'native_face_detector' | 'offline_multi_cluster';
  activeTierLabel: string;
  telemetry: IspTelemetrySnapshot;
  policy: {
    maskMode: PrivacyLevel;
    minConfidence: number;
    paddingMarginPct: number;
    rfc9402Triggered: boolean;
    lastWireFrameHex?: string | null;
  };
  environment?: {
    userAgent?: string;
    platform?: string;
    hardwareConcurrency?: number;
  };
}

export interface VisionBenchmarkReceiptBody {
  documentType: 'BLURBUBBLE_OEM_VISION_BENCHMARK_V1';
  appVersion: typeof APP_VERSION;
  sourceMode: VisionBenchmarkReceiptInput['sourceMode'];
  activeTier: VisionBenchmarkReceiptInput['activeTier'];
  activeTierLabel: string;
  targetFps: 30 | 60;
  budgetMs: number;
  budgetStatus: IspTelemetrySnapshot['budgetStatus'];
  metrics: {
    sampleCount: number;
    avgDetectMs: number;
    avgComposeMs: number;
    avgTotalMs: number;
    medianTotalMs: number;
    p95TotalMs: number;
    effectiveFps: number;
    lastFaceCount: number;
    delegate: string;
  };
  policy: VisionBenchmarkReceiptInput['policy'];
  environment: {
    userAgent: string;
    platform: string;
    hardwareConcurrency: number;
  };
  [key: string]: unknown;
}

export function buildVisionBenchmarkReceiptBody(
  input: VisionBenchmarkReceiptInput
): VisionBenchmarkReceiptBody {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  return {
    documentType: 'BLURBUBBLE_OEM_VISION_BENCHMARK_V1',
    appVersion: APP_VERSION,
    sourceMode: input.sourceMode,
    activeTier: input.activeTier,
    activeTierLabel: input.activeTierLabel,
    targetFps: input.telemetry.targetFps,
    budgetMs: input.telemetry.budgetMs,
    budgetStatus: input.telemetry.budgetStatus,
    metrics: {
      sampleCount: input.telemetry.sampleCount,
      avgDetectMs: input.telemetry.avgDetectMs,
      avgComposeMs: input.telemetry.avgComposeMs,
      avgTotalMs: input.telemetry.avgTotalMs,
      medianTotalMs: input.telemetry.medianTotalMs,
      p95TotalMs: input.telemetry.p95TotalMs,
      effectiveFps: input.telemetry.effectiveFps,
      lastFaceCount: input.telemetry.lastFaceCount,
      delegate: input.telemetry.delegate,
    },
    policy: {
      maskMode: input.policy.maskMode,
      minConfidence: input.policy.minConfidence,
      paddingMarginPct: input.policy.paddingMarginPct,
      rfc9402Triggered: input.policy.rfc9402Triggered,
      lastWireFrameHex: input.policy.lastWireFrameHex || null,
    },
    environment: {
      userAgent: input.environment?.userAgent ?? nav?.userAgent ?? 'unknown',
      platform: input.environment?.platform ?? nav?.platform ?? 'unknown',
      hardwareConcurrency: input.environment?.hardwareConcurrency ?? nav?.hardwareConcurrency ?? 0,
    },
  };
}

export async function signVisionBenchmarkReceipt(input: VisionBenchmarkReceiptInput) {
  const body = buildVisionBenchmarkReceiptBody(input);
  return signStructuredAuditDocument(body);
}
