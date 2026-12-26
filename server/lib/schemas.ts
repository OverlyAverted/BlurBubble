import { z } from "zod";
import { ApiError } from "./serverHelpers";

/**
 * Shared runtime request validation schemas for all mutating /api/* endpoints (Zod v4).
 * Ensures single-source bounds, strict typing, and consistent 400 error messages.
 */

const singleLineString = (max: number, fallback = "") =>
  z
    .string()
    .transform((v) => v.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, max))
    .catch(fallback);

const boundedString = (max: number, fallback = "") =>
  z
    .string()
    .transform((v) => v.trim().slice(0, max))
    .catch(fallback);

const boundedNumber = (min: number, max: number, fallback: number) =>
  z
    .preprocess(
      (v) => (typeof v === "number" ? v : typeof v === "string" ? Number(v) : fallback),
      z.number().finite()
    )
    .transform((n) => Math.max(min, Math.min(max, n)))
    .catch(fallback);

export const threatAnalysisSchema = z.object({
  rfEnvironment: z.record(z.string(), z.unknown()).catch({}),
  detectedDevices: z.array(z.unknown()).transform((arr) => arr.slice(0, 20)).catch([]),
  noiseLevel: boundedNumber(0, 140, 45),
  currentShieldPower: boundedNumber(0, 100, 80),
});

export const analyzeAudioSchema = z.object({
  decibelLevel: boundedNumber(0, 160, 55),
  frequencyPeaks: z
    .array(z.unknown())
    .transform((arr) =>
      arr.slice(0, 32).map((n) => {
        const parsed = typeof n === "number" ? n : Number(n);
        if (!Number.isFinite(parsed)) return 1000;
        return Math.max(1, Math.min(50_000, parsed));
      })
    )
    .catch([1200, 2400, 4800, 18500]),
  platformTarget: boundedString(200, "Public Streaming / Audio DB"),
  sampleContext: boundedString(400, "Wearable microphone ambient probe"),
});

export const complianceGeneratorSchema = z.object({
  offenderName: boundedString(200, "Unconsented Smart Camera System"),
  violationType: boundedString(200, "Unauthorized Biometric Facial Scan"),
  beaconId: boundedString(120, "BLURBUBBLE-RFC9402-BEACON-ALPHA"),
  jurisdiction: boundedString(200, "USA California CCPA / EU GDPR"),
  timestamp: boundedString(80, ""),
});

export const assistantSchema = z.object({
  message: z
    .string({ error: "Message text is required." })
    .transform((v) => v.trim().slice(0, 4000))
    .refine((v) => v.length > 0, "Message text is required."),
  systemContext: z.record(z.string(), z.unknown()).catch({}),
});

export const generatePitchSchema = z.object({
  targetName: boundedString(160, "Smart Wearable Tech Leader"),
  targetType: boundedString(60, "tech_giant"),
  contactEmail: boundedString(254, "executive-partnerships@techcompany.com"),
  senderName: boundedString(160, "Lead Privacy Systems Engineer, BlurBubble Project"),
});

export const sendPresentationSchema = z.object({
  recipientEmail: z
    .string({ error: "Recipient email, subject, and body are required." })
    .transform((v) => v.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, 254))
    .refine((v) => v.length > 0, "Recipient email, subject, and body are required.")
    .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Recipient email address format is invalid."),
  targetName: singleLineString(160, "Tech Executive / Competition Panel"),
  emailSubject: z
    .string({ error: "Recipient email, subject, and body are required." })
    .transform((v) => v.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, 250))
    .refine((v) => v.length > 0, "Recipient email, subject, and body are required."),
  emailBody: z
    .string({ error: "Recipient email, subject, and body are required." })
    .transform((v) => v.trim().slice(0, 12000))
    .refine((v) => v.length > 0, "Recipient email, subject, and body are required."),
});

export const venuePilotSchema = z.object({
  venueName: z
    .string({ error: "Venue or organization name is required (at least 2 characters)." })
    .transform((v) => v.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, 140))
    .refine((v) => v.length >= 2, "Venue or organization name is required (at least 2 characters)."),
  sectorId: singleLineString(64, "public_family"),
  contactName: z
    .string({ error: "Primary contact name is required." })
    .transform((v) => v.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, 120))
    .refine((v) => v.length >= 2, "Primary contact name is required."),
  contactEmail: z
    .string({ error: "Valid contact email address is required." })
    .transform((v) => v.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, 160))
    .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Valid contact email address is required."),
  licenseTrack: singleLineString(64, "commercial_pack"),
  zoneSignerId: singleLineString(64, "LOCAL-ECDSA"),
  notes: boundedString(1200, ""),
  recommendedAnchors: boundedNumber(1, 1000, 1),
  floorAreaSqm: boundedNumber(20, 250000, 120),
  entryPoints: boundedNumber(1, 100, 1),
  rangeMeters: boundedNumber(5, 50, 12),
  estimatedAnnualTotalUsd: boundedNumber(0, 5000000, 0),
});

export const directorySubmitSchema = z.object({
  platformName: boundedString(100, "ProductHunt"),
});

export const generateFirmwareSchema = z.object({
  hardwareChip: boundedString(80, "ESP32"),
  beaconPowerDb: boundedNumber(-20, 20, 4),
});

export const explainAuditSchema = z.object({
  findings: z
    .array(
      z.object({
        title: boundedString(120, "Finding"),
        group: boundedString(40, "general"),
        status: z.enum(["exposure", "caution", "protected", "unavailable"]).catch("caution"),
      })
    )
    .max(30)
    .catch([]),
});

export function parseWithSchema<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const safeInput = input && typeof input === "object" ? input : {};
  const result = schema.safeParse(safeInput);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new ApiError(400, firstIssue?.message || "Invalid request payload.");
  }
  return result.data;
}
