"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_node_fs2 = __toESM(require("node:fs"), 1);
var import_express2 = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);

// server/app.ts
var import_node_crypto4 = __toESM(require("node:crypto"), 1);
var import_express = __toESM(require("express"), 1);
var import_helmet = __toESM(require("helmet"), 1);

// server/lib/serverHelpers.ts
var import_node_crypto = __toESM(require("node:crypto"), 1);
var import_genai = require("@google/genai");
var GEMINI_MODEL = "gemini-4-hydrogen";
var MAX_IMAGE_BASE64_CHARS = 7e6;
var ApiError = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
function generateOpaqueId(prefix, byteLength = 4) {
  const token = import_node_crypto.default.randomBytes(byteLength).toString("hex").toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${token}`;
}
function generateReceiptDigest(prefix, payload) {
  const digest = import_node_crypto.default.createHash("sha256").update(`${prefix}|${Date.now()}|${payload}|${import_node_crypto.default.randomBytes(8).toString("hex")}`).digest("hex").slice(0, 24).toUpperCase();
  return `${prefix}-${digest}`;
}
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}
function parseImageDataUrl(raw) {
  if (typeof raw !== "string" || !raw.trim()) {
    throw new ApiError(400, "Missing image base64 data.");
  }
  if (raw.length > MAX_IMAGE_BASE64_CHARS) {
    throw new ApiError(413, "Image payload exceeds 5 MB limit.");
  }
  let mimeType = "image/jpeg";
  let cleanBase64 = raw.trim();
  const dataUrlMatch = cleanBase64.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i);
  if (dataUrlMatch) {
    mimeType = dataUrlMatch[1].toLowerCase() === "image/jpg" ? "image/jpeg" : dataUrlMatch[1].toLowerCase();
    cleanBase64 = dataUrlMatch[2];
  } else if (/^data:/i.test(cleanBase64)) {
    throw new ApiError(400, "Unsupported image MIME type. Use JPEG, PNG, or WebP.");
  }
  if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64) || cleanBase64.length < 16) {
    throw new ApiError(400, "Invalid base64 image encoding.");
  }
  return { mimeType, data: cleanBase64 };
}
function safeParseJson(rawText, context) {
  if (!rawText || !rawText.trim()) {
    throw new ApiError(502, `Empty AI response received for ${context}.`);
  }
  const normalized = rawText.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  try {
    return JSON.parse(normalized);
  } catch {
    throw new ApiError(502, `Malformed JSON response returned from AI model for ${context}.`);
  }
}
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(503, "GEMINI_API_KEY is not configured on the server.");
  }
  return new import_genai.GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}
function handleRouteError(res, context, error) {
  if (error instanceof ApiError) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(`${context} error:`, error);
  return res.status(500).json({ error: `Failed while processing ${context}.` });
}

// server/lib/resendClient.ts
function sanitizeHeaderLine(value, maxLen = 250) {
  return value.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, maxLen);
}
function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.OUTREACH_FROM_EMAIL?.trim();
  if (!apiKey || !fromEmail || !isValidEmail(fromEmail)) {
    return null;
  }
  return { apiKey, fromEmail };
}
async function sendResendEmail(input) {
  const config = getResendConfig();
  if (!config) return null;
  if (!isValidEmail(input.to)) {
    throw new ApiError(400, "Recipient email address format is invalid.");
  }
  const resendRes = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: config.fromEmail,
      to: [input.to],
      subject: sanitizeHeaderLine(input.subject, 250),
      text: input.text
    }),
    signal: AbortSignal.timeout(1e4)
  });
  const resendPayload = await resendRes.json().catch(() => ({}));
  if (!resendRes.ok) {
    throw new ApiError(
      502,
      resendPayload?.message || `Email provider rejected request (${resendRes.status}).`
    );
  }
  return { sent: true, id: resendPayload.id };
}

// server/middleware/rateLimiter.ts
var DEFAULT_RATE_LIMIT_WINDOW_MS = 6e4;
var DEFAULT_RATE_LIMIT_MAX_REQUESTS = 120;
var DEFAULT_RATE_LIMIT_MAX_ENTRIES = 1e4;
function createApiRateLimiter(options = {}) {
  const windowMs = options.windowMs ?? DEFAULT_RATE_LIMIT_WINDOW_MS;
  const maxRequests = options.maxRequests ?? DEFAULT_RATE_LIMIT_MAX_REQUESTS;
  const maxEntries = options.maxEntries ?? DEFAULT_RATE_LIMIT_MAX_ENTRIES;
  const rateLimitMap = /* @__PURE__ */ new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [ip, bucket] of rateLimitMap.entries()) {
      if (bucket.resetAt <= now) {
        rateLimitMap.delete(ip);
      }
    }
  }, windowMs).unref();
  return (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const existing = rateLimitMap.get(ip);
    if (!existing || existing.resetAt <= now) {
      if (!existing && rateLimitMap.size >= maxEntries) {
        const oldestKey = rateLimitMap.keys().next().value;
        if (oldestKey !== void 0) {
          rateLimitMap.delete(oldestKey);
        }
      }
      rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (existing.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1e3));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: `Rate limit exceeded. Please retry in ${retryAfterSec}s.`
      });
    }
    existing.count += 1;
    return next();
  };
}

// server/routes/geminiRoutes.ts
var import_genai2 = require("@google/genai");

// server/lib/schemas.ts
var import_zod = require("zod");
var singleLineString = (max, fallback = "") => import_zod.z.string().transform((v) => v.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, max)).catch(fallback);
var boundedString = (max, fallback = "") => import_zod.z.string().transform((v) => v.trim().slice(0, max)).catch(fallback);
var boundedNumber = (min, max, fallback) => import_zod.z.preprocess(
  (v) => typeof v === "number" ? v : typeof v === "string" ? Number(v) : fallback,
  import_zod.z.number().finite()
).transform((n) => Math.max(min, Math.min(max, n))).catch(fallback);
var threatAnalysisSchema = import_zod.z.object({
  rfEnvironment: import_zod.z.record(import_zod.z.string(), import_zod.z.unknown()).catch({}),
  detectedDevices: import_zod.z.array(import_zod.z.unknown()).transform((arr) => arr.slice(0, 20)).catch([]),
  noiseLevel: boundedNumber(0, 140, 45),
  currentShieldPower: boundedNumber(0, 100, 80)
});
var analyzeAudioSchema = import_zod.z.object({
  decibelLevel: boundedNumber(0, 160, 55),
  frequencyPeaks: import_zod.z.array(import_zod.z.unknown()).transform(
    (arr) => arr.slice(0, 32).map((n) => {
      const parsed = typeof n === "number" ? n : Number(n);
      if (!Number.isFinite(parsed)) return 1e3;
      return Math.max(1, Math.min(5e4, parsed));
    })
  ).catch([1200, 2400, 4800, 18500]),
  platformTarget: boundedString(200, "Public Streaming / Audio DB"),
  sampleContext: boundedString(400, "Wearable microphone ambient probe")
});
var complianceGeneratorSchema = import_zod.z.object({
  offenderName: boundedString(200, "Unconsented Smart Camera System"),
  violationType: boundedString(200, "Unauthorized Biometric Facial Scan"),
  beaconId: boundedString(120, "BLURBUBBLE-RFC9402-BEACON-ALPHA"),
  jurisdiction: boundedString(200, "USA California CCPA / EU GDPR"),
  timestamp: boundedString(80, "")
});
var assistantSchema = import_zod.z.object({
  message: import_zod.z.string({ error: "Message text is required." }).transform((v) => v.trim().slice(0, 4e3)).refine((v) => v.length > 0, "Message text is required."),
  systemContext: import_zod.z.record(import_zod.z.string(), import_zod.z.unknown()).catch({})
});
var generatePitchSchema = import_zod.z.object({
  targetName: boundedString(160, "Smart Wearable Tech Leader"),
  targetType: boundedString(60, "tech_giant"),
  contactEmail: boundedString(254, "executive-partnerships@techcompany.com"),
  senderName: boundedString(160, "Lead Privacy Systems Engineer, BlurBubble Project")
});
var sendPresentationSchema = import_zod.z.object({
  recipientEmail: import_zod.z.string({ error: "Recipient email, subject, and body are required." }).transform((v) => v.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, 254)).refine((v) => v.length > 0, "Recipient email, subject, and body are required.").refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Recipient email address format is invalid."),
  targetName: singleLineString(160, "Tech Executive / Competition Panel"),
  emailSubject: import_zod.z.string({ error: "Recipient email, subject, and body are required." }).transform((v) => v.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, 250)).refine((v) => v.length > 0, "Recipient email, subject, and body are required."),
  emailBody: import_zod.z.string({ error: "Recipient email, subject, and body are required." }).transform((v) => v.trim().slice(0, 12e3)).refine((v) => v.length > 0, "Recipient email, subject, and body are required.")
});
var venuePilotSchema = import_zod.z.object({
  venueName: import_zod.z.string({ error: "Venue or organization name is required (at least 2 characters)." }).transform((v) => v.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, 140)).refine((v) => v.length >= 2, "Venue or organization name is required (at least 2 characters)."),
  sectorId: singleLineString(64, "public_family"),
  contactName: import_zod.z.string({ error: "Primary contact name is required." }).transform((v) => v.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, 120)).refine((v) => v.length >= 2, "Primary contact name is required."),
  contactEmail: import_zod.z.string({ error: "Valid contact email address is required." }).transform((v) => v.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, 160)).refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Valid contact email address is required."),
  licenseTrack: singleLineString(64, "commercial_pack"),
  zoneSignerId: singleLineString(64, "LOCAL-ECDSA"),
  notes: boundedString(1200, ""),
  recommendedAnchors: boundedNumber(1, 1e3, 1),
  floorAreaSqm: boundedNumber(20, 25e4, 120),
  entryPoints: boundedNumber(1, 100, 1),
  rangeMeters: boundedNumber(5, 50, 12),
  estimatedAnnualTotalUsd: boundedNumber(0, 5e6, 0)
});
var directorySubmitSchema = import_zod.z.object({
  platformName: boundedString(100, "ProductHunt")
});
var generateFirmwareSchema = import_zod.z.object({
  hardwareChip: boundedString(80, "ESP32"),
  beaconPowerDb: boundedNumber(-20, 20, 4)
});
function parseWithSchema(schema, input) {
  const safeInput = input && typeof input === "object" ? input : {};
  const result = schema.safeParse(safeInput);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new ApiError(400, firstIssue?.message || "Invalid request payload.");
  }
  return result.data;
}

// server/routes/geminiRoutes.ts
function registerGeminiRoutes(router) {
  router.post("/gemini/threat-analysis", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const {
        rfEnvironment: rfEnv,
        detectedDevices: devices,
        noiseLevel,
        currentShieldPower
      } = parseWithSchema(threatAnalysisSchema, req.body);
      const prompt = `You are the BlurBubble AI Tactical Defense Core powered by Gemini. Analyze this privacy threat telemetry:
- RF Environment: ${JSON.stringify(rfEnv).slice(0, 1e3)}
- Detected Smart Cameras / Scanners: ${JSON.stringify(devices).slice(0, 1500)}
- Ambient RF Noise: ${noiseLevel} dBm
- Current Shield Power: ${currentShieldPower}%

Evaluate threat vectors and output JSON with:
1. threatLevel ('LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL')
2. vulnerabilityScore (number 0 to 100)
3. recommendedShieldPower (number 0 to 100)
4. recommendedPrivacyLevel ('strict_blur' | 'pixelate' | 'emoji' | 'magic_removal' | 'black_bar')
5. recommendedRangeMeters (number 5 to 50)
6. tacticalSummary (a concise 2-sentence tactical summary)
7. keyThreats (array of strings detailing detected threats)
8. suggestedCountermeasures (array of strings with recommended defense steps)`;
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai2.Type.OBJECT,
            properties: {
              threatLevel: { type: import_genai2.Type.STRING },
              vulnerabilityScore: { type: import_genai2.Type.NUMBER },
              recommendedShieldPower: { type: import_genai2.Type.NUMBER },
              recommendedPrivacyLevel: { type: import_genai2.Type.STRING },
              recommendedRangeMeters: { type: import_genai2.Type.NUMBER },
              tacticalSummary: { type: import_genai2.Type.STRING },
              keyThreats: { type: import_genai2.Type.ARRAY, items: { type: import_genai2.Type.STRING } },
              suggestedCountermeasures: { type: import_genai2.Type.ARRAY, items: { type: import_genai2.Type.STRING } }
            },
            required: [
              "threatLevel",
              "vulnerabilityScore",
              "recommendedShieldPower",
              "recommendedPrivacyLevel",
              "recommendedRangeMeters",
              "tacticalSummary",
              "keyThreats",
              "suggestedCountermeasures"
            ]
          }
        }
      });
      res.json(safeParseJson(response.text, "threat-analysis"));
    } catch (error) {
      handleRouteError(res, "Threat Analysis API", error);
    }
  });
  router.post("/gemini/analyze-frame", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const { mimeType, data } = parseImageDataUrl(body.imageBase64);
      const imagePart = {
        inlineData: {
          mimeType,
          data
        }
      };
      const textPart = {
        text: `Analyze this optical frame captured by BlurBubble Smart Glasses.
Detect all potential privacy violations (exposed human faces, license plates, smart recording badges, security cameras, visible ID cards, computer screens).
Provide a structured JSON output with:
1. privacyViolationsFound (boolean)
2. detectedSubjectsCount (number)
3. riskDescription (short text summary of optical risks)
4. blurRegions (array of objects with: label, confidence, riskLevel ('LOW'|'MEDIUM'|'HIGH'), suggestedFilter ('pixelate'|'strict_blur'|'magic_removal'|'black_bar'))
5. opticalDefenseAdvice (tactical advice for lens filters)`
      };
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: { parts: [imagePart, textPart] },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai2.Type.OBJECT,
            properties: {
              privacyViolationsFound: { type: import_genai2.Type.BOOLEAN },
              detectedSubjectsCount: { type: import_genai2.Type.NUMBER },
              riskDescription: { type: import_genai2.Type.STRING },
              blurRegions: {
                type: import_genai2.Type.ARRAY,
                items: {
                  type: import_genai2.Type.OBJECT,
                  properties: {
                    label: { type: import_genai2.Type.STRING },
                    confidence: { type: import_genai2.Type.NUMBER },
                    riskLevel: { type: import_genai2.Type.STRING },
                    suggestedFilter: { type: import_genai2.Type.STRING }
                  },
                  required: ["label", "confidence", "riskLevel", "suggestedFilter"]
                }
              },
              opticalDefenseAdvice: { type: import_genai2.Type.STRING }
            },
            required: [
              "privacyViolationsFound",
              "detectedSubjectsCount",
              "riskDescription",
              "blurRegions",
              "opticalDefenseAdvice"
            ]
          }
        }
      });
      res.json(safeParseJson(response.text, "analyze-frame"));
    } catch (error) {
      handleRouteError(res, "Frame Analysis API", error);
    }
  });
  router.post("/gemini/analyze-audio", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const {
        decibelLevel,
        frequencyPeaks,
        platformTarget,
        sampleContext
      } = parseWithSchema(analyzeAudioSchema, req.body);
      const prompt = `You are BlurBubble Acoustic Defense AI powered by Gemini. Analyze the following telemetry:
- Ambient Audio Level: ${decibelLevel} dB
- Frequency Peaks (Hz): ${JSON.stringify(frequencyPeaks)}
- Target Indexing Platform: ${platformTarget}
- Context: ${sampleContext}

Return JSON with:
1. voiceFingerprintDetected (boolean)
2. biometricCaptureRisk ('NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL')
3. suspectedDeviceType (string like "Parabolic Mic", "Platform Audio Harvester", "Smart Assistant", "Ultrasonic Tracking Beacon")
4. acousticCountermeasure (string describing phase-inversion or acoustic white-noise modulation)
5. auditNotes (string explanation)
6. rfc9402ComplianceStatus ('COMPLIANT' | 'OPT_OUT_IGNORED' | 'VIOLATION_DETECTED')`;
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai2.Type.OBJECT,
            properties: {
              voiceFingerprintDetected: { type: import_genai2.Type.BOOLEAN },
              biometricCaptureRisk: { type: import_genai2.Type.STRING },
              suspectedDeviceType: { type: import_genai2.Type.STRING },
              acousticCountermeasure: { type: import_genai2.Type.STRING },
              auditNotes: { type: import_genai2.Type.STRING },
              rfc9402ComplianceStatus: { type: import_genai2.Type.STRING }
            },
            required: [
              "voiceFingerprintDetected",
              "biometricCaptureRisk",
              "suspectedDeviceType",
              "acousticCountermeasure",
              "auditNotes",
              "rfc9402ComplianceStatus"
            ]
          }
        }
      });
      res.json(safeParseJson(response.text, "analyze-audio"));
    } catch (error) {
      handleRouteError(res, "Audio Analysis API", error);
    }
  });
  router.post("/gemini/compliance-generator", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const parsedCompliance = parseWithSchema(complianceGeneratorSchema, req.body);
      const offenderName = parsedCompliance.offenderName;
      const violationType = parsedCompliance.violationType;
      const beaconId = parsedCompliance.beaconId;
      const jurisdiction = parsedCompliance.jurisdiction;
      const timestamp = parsedCompliance.timestamp || (/* @__PURE__ */ new Date()).toISOString();
      const prompt = `You are BlurBubble Privacy Legal AI Counsel powered by Gemini. Draft a formal Legal Cease-and-Desist Notice & Opt-Out demand letter under RFC-9402, CCPA, BIPA, GDPR, and EU AI Act for:
- Offending System/Entity: ${offenderName}
- Violation Type: ${violationType}
- Broadcast Beacon Hash: ${beaconId}
- Jurisdiction: ${jurisdiction}
- Incident Timestamp: ${timestamp}

Return structured JSON with:
1. letterTitle (string)
2. noticeHeader (string)
3. legalBodyText (formal 3-paragraph legal demand letter)
4. citedRegulations (array of string legal citations)
5. mandatoryRemedies (array of strings of required compliance actions)
6. complianceHash (a cryptographic-styled verification string)`;
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai2.Type.OBJECT,
            properties: {
              letterTitle: { type: import_genai2.Type.STRING },
              noticeHeader: { type: import_genai2.Type.STRING },
              legalBodyText: { type: import_genai2.Type.STRING },
              citedRegulations: { type: import_genai2.Type.ARRAY, items: { type: import_genai2.Type.STRING } },
              mandatoryRemedies: { type: import_genai2.Type.ARRAY, items: { type: import_genai2.Type.STRING } },
              complianceHash: { type: import_genai2.Type.STRING }
            },
            required: [
              "letterTitle",
              "noticeHeader",
              "legalBodyText",
              "citedRegulations",
              "mandatoryRemedies",
              "complianceHash"
            ]
          }
        }
      });
      res.json(safeParseJson(response.text, "compliance-generator"));
    } catch (error) {
      handleRouteError(res, "Compliance Generator API", error);
    }
  });
  router.post("/gemini/assistant", async (req, res) => {
    try {
      const { message, systemContext } = parseWithSchema(assistantSchema, req.body);
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: message,
        config: {
          systemInstruction: `You are BlurBubble's AI Tactical Privacy Copilot powered by Gemini. You are an expert in RFC-9402 privacy broadcast protocols, RF shielding, optical face obfuscation, acoustic anti-recording countermeasures, and digital sovereignty.
Current system state: ${JSON.stringify(systemContext).slice(0, 1500)}
Provide concise, authoritative, tactical responses with bullet points, threat mitigations, and exact shield commands.`
        }
      });
      const reply = response.text?.trim();
      if (!reply) {
        throw new ApiError(502, "No reply received from Gemini model.");
      }
      res.json({ reply });
    } catch (error) {
      handleRouteError(res, "Tactical Copilot API", error);
    }
  });
}

// server/routes/outreachRoutes.ts
var import_genai3 = require("@google/genai");
function registerOutreachRoutes(router) {
  router.get("/outreach/find-competitions", async (_req, res) => {
    try {
      const ai = getGeminiClient();
      const prompt = `You are BlurBubble's Executive Business Development AI. Provide a JSON list of top major tech companies (smart glasses / AR / AI wearables developers) and prestigious hardware/privacy competitions, grants, and standards bodies actively seeking privacy compliance standards like RFC-9402.

Return JSON with an array "competitionsAndTechTargets" where each element has:
- id: string
- type: 'tech_giant' | 'competition' | 'grant' | 'standards_body'
- name: string
- organization: string
- contactDept: string
- targetFocus: string (e.g., "Smart Glasses Opt-Out Integration", "Tactical Hardware Innovation", "Decentralized Privacy")
- prizeOrGrantAmount: string (e.g., "$150,000 Grant", "Strategic Acquisition / Licensing Partnership", "IEEE Official Standard Adoption")
- deadline: string
- keyRelevance: string (why BlurBubble BLE/RF beacon tech fits them)
- pitchAngle: string (suggested pitch headline)`;
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai3.Type.OBJECT,
            properties: {
              competitionsAndTechTargets: {
                type: import_genai3.Type.ARRAY,
                items: {
                  type: import_genai3.Type.OBJECT,
                  properties: {
                    id: { type: import_genai3.Type.STRING },
                    type: { type: import_genai3.Type.STRING },
                    name: { type: import_genai3.Type.STRING },
                    organization: { type: import_genai3.Type.STRING },
                    contactDept: { type: import_genai3.Type.STRING },
                    targetFocus: { type: import_genai3.Type.STRING },
                    prizeOrGrantAmount: { type: import_genai3.Type.STRING },
                    deadline: { type: import_genai3.Type.STRING },
                    keyRelevance: { type: import_genai3.Type.STRING },
                    pitchAngle: { type: import_genai3.Type.STRING }
                  },
                  required: [
                    "id",
                    "type",
                    "name",
                    "organization",
                    "contactDept",
                    "targetFocus",
                    "prizeOrGrantAmount",
                    "deadline",
                    "keyRelevance",
                    "pitchAngle"
                  ]
                }
              }
            },
            required: ["competitionsAndTechTargets"]
          }
        }
      });
      res.json(safeParseJson(response.text, "find-competitions"));
    } catch (error) {
      handleRouteError(res, "Find Competitions API", error);
    }
  });
  router.post("/outreach/generate-pitch", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const { targetName, targetType, contactEmail, senderName } = parseWithSchema(
        generatePitchSchema,
        req.body
      );
      const prompt = `Draft a high-impact executive pitch presentation package for BlurBubble (Stop Recording Me) targeted at ${targetName} (${targetType}).
Sender: ${senderName}
Target Email: ${contactEmail}

Generate structured JSON with:
1. emailSubject: a compelling subject line for tech executives / competition judges
2. executiveSummary: 2-sentence executive summary of BlurBubble's BLE/RF opt-out beacon and RFC-9402 compliance architecture
3. emailBody: formal 4-paragraph technical partnership pitch email with clear call to action to review the live dashboard & RFC-9402 spec sheet
4. pitchDeckSlides: array of 4 slides (title, bulletPoints array) outlining:
   - Slide 1: The Problem (Unconsented Wearable AI & Camera Recording Risks)
   - Slide 2: The BlurBubble Solution (Tactical BLE/RF Beacon & Optical Censorship Engine)
   - Slide 3: RFC-9402 Standard & Architecture (Automated Handshake & Privacy Shield)
   - Slide 4: Strategic Partnership & Integration Roadmap
5. targetEmailAddress: string`;
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai3.Type.OBJECT,
            properties: {
              emailSubject: { type: import_genai3.Type.STRING },
              executiveSummary: { type: import_genai3.Type.STRING },
              emailBody: { type: import_genai3.Type.STRING },
              pitchDeckSlides: {
                type: import_genai3.Type.ARRAY,
                items: {
                  type: import_genai3.Type.OBJECT,
                  properties: {
                    title: { type: import_genai3.Type.STRING },
                    bulletPoints: { type: import_genai3.Type.ARRAY, items: { type: import_genai3.Type.STRING } }
                  },
                  required: ["title", "bulletPoints"]
                }
              },
              targetEmailAddress: { type: import_genai3.Type.STRING }
            },
            required: [
              "emailSubject",
              "executiveSummary",
              "emailBody",
              "pitchDeckSlides",
              "targetEmailAddress"
            ]
          }
        }
      });
      res.json(safeParseJson(response.text, "generate-pitch"));
    } catch (error) {
      handleRouteError(res, "Generate Pitch API", error);
    }
  });
  router.post("/outreach/send-presentation", async (req, res) => {
    try {
      const { recipientEmail, targetName, emailSubject, emailBody } = parseWithSchema(
        sendPresentationSchema,
        req.body
      );
      const timestamp = (/* @__PURE__ */ new Date()).toISOString();
      const dispatchId = generateOpaqueId("DISPATCH", 4);
      const cryptographicReceipt = generateReceiptDigest(
        "RFC9402-OUTREACH",
        `${recipientEmail}|${targetName}|${emailSubject}`
      );
      const appUrl = process.env.APP_URL || "https://blurbubble.local";
      const resendResult = await sendResendEmail({
        to: recipientEmail,
        subject: emailSubject,
        text: `${emailBody}

---
Target: ${targetName}
Reference Dashboard: ${appUrl}`
      });
      if (resendResult) {
        const finalId = resendResult.id || dispatchId;
        return res.json({
          success: true,
          simulated: false,
          dispatchId: finalId,
          timestamp,
          dispatchMethod: "RESEND_HTTPS_API",
          recipientEmail,
          targetName,
          status: "SENT_RESEND",
          cryptographicReceipt,
          deliveryDetails: {
            protocol: "Resend Transactional HTTPS API",
            rfc9402SpecAttached: true,
            liveDemoLinkIncluded: true,
            dashboardUrl: appUrl
          },
          message: `Dispatched live presentation email to ${recipientEmail} (${finalId}).`
        });
      }
      return res.json({
        success: true,
        simulated: true,
        dispatchId,
        timestamp,
        dispatchMethod: "SERVER_AUTOMATED_SIMULATION",
        recipientEmail,
        targetName,
        status: "QUEUED_SIMULATION",
        cryptographicReceipt,
        deliveryDetails: {
          protocol: "Simulated Outbound Queue (No External Mailer Configured)",
          rfc9402SpecAttached: true,
          liveDemoLinkIncluded: true,
          dashboardUrl: appUrl
        },
        message: `Queued simulated pitch presentation for ${recipientEmail} (${dispatchId}).`
      });
    } catch (error) {
      handleRouteError(res, "Send Presentation API", error);
    }
  });
}

// server/routes/automationRoutes.ts
var import_genai4 = require("@google/genai");
function registerAutomationRoutes(router) {
  router.get("/automation/forum-scout", async (_req, res) => {
    try {
      const ai = getGeminiClient();
      const prompt = `You are BlurBubble's Autonomous Community Outreach & Standards Advocate AI. Scan recent tech discussions across HackerNews, Reddit (/r/privacy, /r/smartglasses, /r/cybersecurity), X/Twitter, and IEEE forums regarding wearable camera recording, Ray-Ban Meta glasses, and bystander privacy.

Return JSON with an array "forumDiscussions" where each element has:
- id: string
- platform: 'HackerNews' | 'Reddit' | 'X_Twitter' | 'IEEE_Forum' | 'ProductHunt'
- threadTitle: string
- originalPostSummary: string
- topicCategory: 'bystander_privacy' | 'wearable_cameras' | 'rfc_standards' | 'anti_surveillance'
- userSentiment: 'concerned' | 'curious' | 'skeptical'
- automatedRFCResponse: string (a professional, informative comment introducing RFC-9402 and BlurBubble BLE beacon opt-outs)
- postingStatus: 'QUEUED' | 'AUTO_DRAFTED'`;
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai4.Type.OBJECT,
            properties: {
              forumDiscussions: {
                type: import_genai4.Type.ARRAY,
                items: {
                  type: import_genai4.Type.OBJECT,
                  properties: {
                    id: { type: import_genai4.Type.STRING },
                    platform: { type: import_genai4.Type.STRING },
                    threadTitle: { type: import_genai4.Type.STRING },
                    originalPostSummary: { type: import_genai4.Type.STRING },
                    topicCategory: { type: import_genai4.Type.STRING },
                    userSentiment: { type: import_genai4.Type.STRING },
                    automatedRFCResponse: { type: import_genai4.Type.STRING },
                    postingStatus: { type: import_genai4.Type.STRING }
                  },
                  required: [
                    "id",
                    "platform",
                    "threadTitle",
                    "originalPostSummary",
                    "topicCategory",
                    "userSentiment",
                    "automatedRFCResponse",
                    "postingStatus"
                  ]
                }
              }
            },
            required: ["forumDiscussions"]
          }
        }
      });
      res.json(safeParseJson(response.text, "forum-scout"));
    } catch (error) {
      handleRouteError(res, "Forum Scout API", error);
    }
  });
  router.post("/automation/directory-submit", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const { platformName } = parseWithSchema(directorySubmitSchema, req.body);
      const prompt = `Generate a complete, submission-ready product listing package for BlurBubble on target directory: "${platformName}".

Return JSON with:
- platformName: string
- tagline: string (max 60 chars)
- shortDescription: string (max 260 chars)
- fullDescriptionMarkdown: string (detailed breakdown of RFC-9402, BLE beacons, optical censorship HUD)
- targetKeywords: array of strings
- makerComment: string (first maker comment introducing the project)
- screenshotCaptions: array of strings (for 4 screenshots)
- autoSubmissionPayload: object with formatted fields for REST API submission`;
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai4.Type.OBJECT,
            properties: {
              platformName: { type: import_genai4.Type.STRING },
              tagline: { type: import_genai4.Type.STRING },
              shortDescription: { type: import_genai4.Type.STRING },
              fullDescriptionMarkdown: { type: import_genai4.Type.STRING },
              targetKeywords: { type: import_genai4.Type.ARRAY, items: { type: import_genai4.Type.STRING } },
              makerComment: { type: import_genai4.Type.STRING },
              screenshotCaptions: { type: import_genai4.Type.ARRAY, items: { type: import_genai4.Type.STRING } },
              autoSubmissionPayload: {
                type: import_genai4.Type.OBJECT,
                properties: {
                  title: { type: import_genai4.Type.STRING },
                  category: { type: import_genai4.Type.STRING },
                  license: { type: import_genai4.Type.STRING },
                  demoUrl: { type: import_genai4.Type.STRING }
                },
                required: ["title", "category", "license", "demoUrl"]
              }
            },
            required: [
              "platformName",
              "tagline",
              "shortDescription",
              "fullDescriptionMarkdown",
              "targetKeywords",
              "makerComment",
              "screenshotCaptions",
              "autoSubmissionPayload"
            ]
          }
        }
      });
      res.json(safeParseJson(response.text, "directory-submit"));
    } catch (error) {
      handleRouteError(res, "Directory Submit API", error);
    }
  });
  router.post("/automation/generate-firmware", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const { hardwareChip, beaconPowerDb } = parseWithSchema(generateFirmwareSchema, req.body);
      const prompt = `You are BlurBubble's Embedded Hardware AI Engineer. Write production-grade C++ C code for microcontroller chip "${hardwareChip}" that configures a physical Bluetooth Low Energy (BLE) peripheral to broadcast RFC-9402 encrypted privacy opt-out beacons continuously at ${beaconPowerDb} dBm.

Return JSON with:
- hardwareChip: string
- firmwareCodeC: string (full compiling Arduino / ESP-IDF C++ code)
- platformIOConfig: string (platformio.ini content)
- flashInstructions: string
- binaryHeaderHash: string`;
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai4.Type.OBJECT,
            properties: {
              hardwareChip: { type: import_genai4.Type.STRING },
              firmwareCodeC: { type: import_genai4.Type.STRING },
              platformIOConfig: { type: import_genai4.Type.STRING },
              flashInstructions: { type: import_genai4.Type.STRING },
              binaryHeaderHash: { type: import_genai4.Type.STRING }
            },
            required: [
              "hardwareChip",
              "firmwareCodeC",
              "platformIOConfig",
              "flashInstructions",
              "binaryHeaderHash"
            ]
          }
        }
      });
      res.json(safeParseJson(response.text, "generate-firmware"));
    } catch (error) {
      handleRouteError(res, "Firmware Generator API", error);
    }
  });
  router.post("/automation/run-all-tasks", async (_req, res) => {
    try {
      const ai = getGeminiClient();
      const [competitionsRes, forumRes, directoryRes, firmwareRes] = await Promise.all([
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: "Provide top 4 smart wearable companies and privacy grants seeking RFC-9402 BLE beacons.",
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: import_genai4.Type.OBJECT,
              properties: {
                targets: {
                  type: import_genai4.Type.ARRAY,
                  items: {
                    type: import_genai4.Type.OBJECT,
                    properties: {
                      id: { type: import_genai4.Type.STRING },
                      type: { type: import_genai4.Type.STRING },
                      name: { type: import_genai4.Type.STRING },
                      organization: { type: import_genai4.Type.STRING },
                      contactDept: { type: import_genai4.Type.STRING },
                      targetFocus: { type: import_genai4.Type.STRING },
                      prizeOrGrantAmount: { type: import_genai4.Type.STRING },
                      deadline: { type: import_genai4.Type.STRING },
                      keyRelevance: { type: import_genai4.Type.STRING },
                      pitchAngle: { type: import_genai4.Type.STRING }
                    },
                    required: [
                      "id",
                      "type",
                      "name",
                      "organization",
                      "contactDept",
                      "targetFocus",
                      "prizeOrGrantAmount",
                      "deadline",
                      "keyRelevance",
                      "pitchAngle"
                    ]
                  }
                }
              },
              required: ["targets"]
            }
          }
        }),
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: "Scout recent HackerNews and Reddit threads on wearable cameras and auto-draft RFC-9402 responses.",
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: import_genai4.Type.OBJECT,
              properties: {
                discussions: {
                  type: import_genai4.Type.ARRAY,
                  items: {
                    type: import_genai4.Type.OBJECT,
                    properties: {
                      id: { type: import_genai4.Type.STRING },
                      platform: { type: import_genai4.Type.STRING },
                      threadTitle: { type: import_genai4.Type.STRING },
                      originalPostSummary: { type: import_genai4.Type.STRING },
                      topicCategory: { type: import_genai4.Type.STRING },
                      userSentiment: { type: import_genai4.Type.STRING },
                      automatedRFCResponse: { type: import_genai4.Type.STRING },
                      postingStatus: { type: import_genai4.Type.STRING }
                    },
                    required: [
                      "id",
                      "platform",
                      "threadTitle",
                      "originalPostSummary",
                      "topicCategory",
                      "userSentiment",
                      "automatedRFCResponse",
                      "postingStatus"
                    ]
                  }
                }
              },
              required: ["discussions"]
            }
          }
        }),
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: "Draft submission listing package for ProductHunt for BlurBubble RFC-9402 beacon system.",
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: import_genai4.Type.OBJECT,
              properties: {
                platformName: { type: import_genai4.Type.STRING },
                tagline: { type: import_genai4.Type.STRING },
                shortDescription: { type: import_genai4.Type.STRING },
                fullDescriptionMarkdown: { type: import_genai4.Type.STRING },
                targetKeywords: { type: import_genai4.Type.ARRAY, items: { type: import_genai4.Type.STRING } },
                makerComment: { type: import_genai4.Type.STRING },
                screenshotCaptions: { type: import_genai4.Type.ARRAY, items: { type: import_genai4.Type.STRING } },
                autoSubmissionPayload: {
                  type: import_genai4.Type.OBJECT,
                  properties: {
                    title: { type: import_genai4.Type.STRING },
                    category: { type: import_genai4.Type.STRING },
                    license: { type: import_genai4.Type.STRING },
                    demoUrl: { type: import_genai4.Type.STRING }
                  },
                  required: ["title", "category", "license", "demoUrl"]
                }
              },
              required: [
                "platformName",
                "tagline",
                "shortDescription",
                "fullDescriptionMarkdown",
                "targetKeywords",
                "makerComment",
                "screenshotCaptions",
                "autoSubmissionPayload"
              ]
            }
          }
        }),
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: "Compile production ESP32 C++ BLE peripheral code for RFC-9402 beacon broadcasting.",
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: import_genai4.Type.OBJECT,
              properties: {
                hardwareChip: { type: import_genai4.Type.STRING },
                firmwareCodeC: { type: import_genai4.Type.STRING },
                platformIOConfig: { type: import_genai4.Type.STRING },
                flashInstructions: { type: import_genai4.Type.STRING },
                binaryHeaderHash: { type: import_genai4.Type.STRING }
              },
              required: [
                "hardwareChip",
                "firmwareCodeC",
                "platformIOConfig",
                "flashInstructions",
                "binaryHeaderHash"
              ]
            }
          }
        })
      ]);
      const parsedTargets = safeParseJson(
        competitionsRes.text,
        "autopilot-targets"
      ).targets || [];
      const parsedDiscussions = safeParseJson(
        forumRes.text,
        "autopilot-discussions"
      ).discussions || [];
      const parsedListing = safeParseJson(directoryRes.text, "autopilot-listing");
      const parsedFirmware = safeParseJson(firmwareRes.text, "autopilot-firmware");
      const firstTarget = parsedTargets[0] || { name: "Meta Reality Labs" };
      const pitchRes = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Draft executive pitch presentation for ${firstTarget.name || "Meta Reality Labs"}.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: import_genai4.Type.OBJECT,
            properties: {
              emailSubject: { type: import_genai4.Type.STRING },
              executiveSummary: { type: import_genai4.Type.STRING },
              emailBody: { type: import_genai4.Type.STRING },
              pitchDeckSlides: {
                type: import_genai4.Type.ARRAY,
                items: {
                  type: import_genai4.Type.OBJECT,
                  properties: {
                    title: { type: import_genai4.Type.STRING },
                    bulletPoints: { type: import_genai4.Type.ARRAY, items: { type: import_genai4.Type.STRING } }
                  },
                  required: ["title", "bulletPoints"]
                }
              },
              targetEmailAddress: { type: import_genai4.Type.STRING }
            },
            required: [
              "emailSubject",
              "executiveSummary",
              "emailBody",
              "pitchDeckSlides",
              "targetEmailAddress"
            ]
          }
        }
      });
      const parsedPitch = safeParseJson(pitchRes.text, "autopilot-pitch");
      res.json({
        success: true,
        simulated: true,
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        autopilotRunId: `AUTOPILOT-${Date.now().toString(36).toUpperCase()}`,
        competitionsAndTechTargets: parsedTargets,
        forumDiscussions: parsedDiscussions,
        directoryListing: parsedListing,
        generatedFirmware: parsedFirmware,
        generatedPitch: parsedPitch,
        dispatchReceipt: {
          dispatchId: generateOpaqueId("AUTO-DISPATCH", 4),
          timestamp: (/* @__PURE__ */ new Date()).toISOString(),
          dispatchMethod: "SERVER_AUTOMATED_SIMULATION",
          recipientEmail: parsedPitch.targetEmailAddress || "partnerships@meta.com",
          targetName: firstTarget.name || "Meta Reality Labs",
          status: "QUEUED_SIMULATION",
          cryptographicReceipt: generateReceiptDigest(
            "RFC9402-AUTOPILOT",
            `${firstTarget.name || "Meta Reality Labs"}|${parsedPitch.targetEmailAddress || ""}`
          ),
          message: `Autopilot drafted pitch for ${firstTarget.name || "Meta Reality Labs"}, generated forum responses, prepared directory package, and generated ESP32 C++ firmware.`
        }
      });
    } catch (error) {
      handleRouteError(res, "Autopilot Engine API", error);
    }
  });
}

// server/routes/venueRoutes.ts
function registerVenueRoutes(router) {
  router.post("/venue/pilot-request", async (req, res) => {
    try {
      const {
        venueName,
        sectorId,
        contactName,
        contactEmail,
        licenseTrack,
        zoneSignerId,
        notes,
        recommendedAnchors,
        floorAreaSqm,
        entryPoints,
        rangeMeters,
        estimatedAnnualTotalUsd
      } = parseWithSchema(venuePilotSchema, req.body);
      const timestamp = (/* @__PURE__ */ new Date()).toISOString();
      const pilotRefId = generateOpaqueId("PILOT", 3);
      const rfqSummary = [
        `# BlurBubble Hardware Pilot & Compliance RFQ (${pilotRefId})`,
        ``,
        `- **Venue / Organization:** ${venueName}`,
        `- **Sector Profile:** ${sectorId}`,
        `- **Primary Contact:** ${contactName} (${contactEmail})`,
        `- **License Track:** ${licenseTrack}`,
        `- **Zone Signer ID:** ${zoneSignerId}`,
        `- **Floor Area:** ${floorAreaSqm.toLocaleString()} m\xB2 across ${entryPoints} entry point(s)`,
        `- **Signal Perimeter:** ${rangeMeters}m (RFC-9402 BLE 0xFE69 / 0xFD70)`,
        `- **Recommended Anchor Batch:** ${recommendedAnchors} beacon node(s)`,
        `- **Estimated Year-1 Total:** $${estimatedAnnualTotalUsd.toLocaleString()}`,
        `- **Requested At:** ${timestamp}`,
        ``,
        `## Deployment Notes`,
        notes || "Standard doorway Safe-Zone placard & pre-flashed RFC-9402 anchor pack."
      ].join("\n");
      const resendResult = await sendResendEmail({
        to: contactEmail,
        subject: `BlurBubble Pilot Hardware RFQ [${pilotRefId}] \u2014 ${venueName}`,
        text: rfqSummary
      });
      if (resendResult) {
        return res.json({
          success: true,
          simulated: false,
          status: "SENT_RESEND",
          pilotRefId,
          dispatchId: resendResult.id || pilotRefId,
          timestamp,
          rfqSummary,
          message: `Dispatched live Hardware Pilot RFQ confirmation (${pilotRefId}) to ${contactEmail}.`
        });
      }
      return res.json({
        success: true,
        simulated: true,
        status: "LOCAL_RFQ_PACKET_READY",
        pilotRefId,
        dispatchId: pilotRefId,
        timestamp,
        rfqSummary,
        message: `Mailer keys absent \u2014 generated verified local RFQ specification (${pilotRefId}) ready for download.`
      });
    } catch (error) {
      handleRouteError(res, "Venue Pilot Request API", error);
    }
  });
}

// server/routes/trustRoutes.ts
var import_node_crypto2 = __toESM(require("node:crypto"), 1);
var import_zod2 = require("zod");
var c2paCosignSchema = import_zod2.z.object({
  mediaSha256Hex: import_zod2.z.string().trim().regex(/^[0-9a-fA-F]{64}$/, "mediaSha256Hex must be a 64-character SHA-256 hex digest."),
  claimGenerator: import_zod2.z.string().trim().min(1).max(80).default("BlurBubble/2.6.0"),
  maskMode: import_zod2.z.string().trim().min(1).max(40).default("strict_blur")
});
function getTrustCapabilities() {
  const certPem = process.env.C2PA_SIGNING_CERT_PEM?.trim();
  const keyPem = process.env.C2PA_SIGNING_KEY_PEM?.trim();
  return {
    caC2paConfigured: Boolean(certPem && keyPem),
    tsaConfigured: Boolean(process.env.RFC3161_TSA_URL?.trim()),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    healthMonitoringConfigured: Boolean(process.env.SENTRY_DSN?.trim())
  };
}
function registerTrustRoutes(router) {
  router.get("/trust/status", (_req, res) => {
    res.json({
      ok: true,
      ...getTrustCapabilities(),
      offlineFallback: "self_signed_es256",
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  router.post("/trust/c2pa-cosign", (req, res) => {
    let parsed;
    try {
      parsed = parseWithSchema(c2paCosignSchema, req.body);
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid C2PA co-sign request."
      });
    }
    const certPem = process.env.C2PA_SIGNING_CERT_PEM?.trim();
    const keyPem = process.env.C2PA_SIGNING_KEY_PEM?.trim();
    if (!certPem || !keyPem) {
      return res.status(503).json({
        error: "CA-backed C2PA signing certificate is not configured on this server. Continue using offline self-signed ES256 provenance.",
        code: "CA_NOT_CONFIGURED",
        offlineFallback: "self_signed_es256"
      });
    }
    try {
      const normalizedHash = parsed.mediaSha256Hex.toLowerCase();
      const signedAt = (/* @__PURE__ */ new Date()).toISOString();
      const canonicalClaim = JSON.stringify({
        action: "c2pa.redacted",
        claimGenerator: parsed.claimGenerator,
        maskMode: parsed.maskMode,
        mediaSha256Hex: normalizedHash,
        signedAt
      });
      const signature = import_node_crypto2.default.sign(
        "sha256",
        Buffer.from(canonicalClaim, "utf8"),
        keyPem.replace(/\\n/g, "\n")
      );
      const certSha256Hex = import_node_crypto2.default.createHash("sha256").update(certPem.replace(/\\n/g, "\n")).digest("hex");
      return res.json({
        ok: true,
        trustModel: "server_ca_cosigned",
        signedAt,
        mediaSha256Hex: normalizedHash,
        certSha256Hex,
        signatureBase64: signature.toString("base64"),
        tsaConfigured: Boolean(process.env.RFC3161_TSA_URL?.trim())
      });
    } catch (err) {
      console.error("[C2PA co-sign error]", err instanceof Error ? err.message : err);
      return res.status(500).json({
        error: "Server signing key could not sign the digest. Verify PEM configuration."
      });
    }
  });
  router.get("/oem/billing-status", (_req, res) => {
    const { stripeConfigured } = getTrustCapabilities();
    res.json({
      ok: true,
      consumerTier: "FREE_GPLV3",
      commercialTier: "REQUEST_QUOTE",
      stripeConfigured,
      checkoutMode: stripeConfigured ? "STRIPE_SERVER_ENABLED" : "MANUAL_QUOTE_ONLY"
    });
  });
}

// server/routes/trustListRoutes.ts
var import_node_crypto3 = __toESM(require("node:crypto"), 1);
var import_zod3 = require("zod");
var registerVenueSchema = import_zod3.z.object({
  label: import_zod3.z.string().trim().min(2).max(100),
  domain: import_zod3.z.string().trim().min(3).max(120).regex(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, "Domain must be a valid hostname (e.g., venue.example.org)."),
  publicKeyJwk: import_zod3.z.object({
    kty: import_zod3.z.literal("EC"),
    crv: import_zod3.z.literal("P-256"),
    x: import_zod3.z.string().trim().min(40).max(60),
    y: import_zod3.z.string().trim().min(40).max(60),
    d: import_zod3.z.undefined().optional()
  }).strict()
});
var revokeSchema = import_zod3.z.object({
  kid: import_zod3.z.string().trim().min(4).max(80),
  reason: import_zod3.z.string().trim().min(2).max(160).default("Key rotation / operator revocation")
});
var verifySchema = import_zod3.z.object({
  kid: import_zod3.z.string().trim().min(4).max(80).optional(),
  document: import_zod3.z.object({
    canonicalPayload: import_zod3.z.string().min(10).max(12e4),
    signatureBase64: import_zod3.z.string().min(16).max(1024),
    rootPublicKeyJwk: import_zod3.z.record(import_zod3.z.string(), import_zod3.z.unknown())
  }).optional()
});
var MAX_PILOT_ISSUERS = 200;
function createTrustListState() {
  const envKeyPem = process.env.TRUST_LIST_SIGNING_KEY_PEM?.trim();
  let privateKey;
  let publicKey;
  let trustModel = "pilot_ephemeral_self_signed";
  if (envKeyPem) {
    privateKey = import_node_crypto3.default.createPrivateKey(envKeyPem.replace(/\\n/g, "\n"));
    publicKey = import_node_crypto3.default.createPublicKey(privateKey);
    trustModel = "env_configured_pilot_ca";
  } else {
    const generated = import_node_crypto3.default.generateKeyPairSync("ec", { namedCurve: "P-256" });
    privateKey = generated.privateKey;
    publicKey = generated.publicKey;
  }
  const rootPublicKeyJwk = publicKey.export({ format: "jwk" });
  const signingKeyId = "bb-pilot-" + import_node_crypto3.default.createHash("sha256").update(JSON.stringify({ kty: rootPublicKeyJwk.kty, crv: rootPublicKeyJwk.crv, x: rootPublicKeyJwk.x, y: rootPublicKeyJwk.y })).digest("hex").slice(0, 12);
  let sequence = 1;
  let updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  const issuers = [];
  const signCurrent = () => {
    const canonicalPayload = JSON.stringify({
      schemaVersion: "1.0.0",
      protocolId: "BB-BLE-v1",
      trustModel,
      issuer: "blurbubble-pilot-registry",
      updatedAt,
      sequence,
      signingKeyId,
      issuers
    });
    const sig = import_node_crypto3.default.sign("sha256", Buffer.from(canonicalPayload, "utf8"), {
      key: privateKey,
      dsaEncoding: "ieee-p1363"
    });
    return {
      schemaVersion: "1.0.0",
      protocolId: "BB-BLE-v1",
      trustModel,
      issuer: "blurbubble-pilot-registry",
      updatedAt,
      sequence,
      signingKeyId,
      rootPublicKeyJwk,
      issuers: [...issuers],
      canonicalPayload,
      signatureBase64: sig.toString("base64"),
      disclaimer: trustModel === "env_configured_pilot_ca" ? "Signed with server-configured pilot CA key. Commercial C2PA Trust List enrollment still requires an accredited CA." : "Signed with an ephemeral in-memory pilot key (no private key committed). Configure TRUST_LIST_SIGNING_KEY_PEM or enroll a commercial CA root for production."
    };
  };
  const registerIssuer = (parsed) => {
    if (issuers.length >= MAX_PILOT_ISSUERS) {
      throw new Error("Pilot registry capacity reached (200 issuers).");
    }
    const jwk = {
      kty: parsed.publicKeyJwk.kty,
      crv: parsed.publicKeyJwk.crv,
      x: parsed.publicKeyJwk.x,
      y: parsed.publicKeyJwk.y
    };
    const keyObj = import_node_crypto3.default.createPublicKey({ key: jwk, format: "jwk" });
    const thumb = import_node_crypto3.default.createHash("sha256").update(keyObj.export({ type: "spki", format: "der" })).digest("hex").slice(0, 16);
    const kid = `bb-venue-${thumb}`;
    const existing = issuers.find((item) => item.kid === kid);
    if (existing) {
      return existing;
    }
    const entry = {
      kid,
      label: parsed.label,
      domain: parsed.domain.toLowerCase(),
      publicKeyJwk: jwk,
      status: "active",
      registeredAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    issuers.push(entry);
    sequence += 1;
    updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    return entry;
  };
  const revokeIssuer = (kid, reason) => {
    const target = issuers.find((item) => item.kid === kid);
    if (!target) return null;
    target.status = "revoked";
    target.revokedAt = (/* @__PURE__ */ new Date()).toISOString();
    target.revocationReason = reason;
    sequence += 1;
    updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    return target;
  };
  const verifyDocument = (doc) => {
    try {
      const pubKey = import_node_crypto3.default.createPublicKey({ key: doc.rootPublicKeyJwk, format: "jwk" });
      return import_node_crypto3.default.verify(
        "sha256",
        Buffer.from(doc.canonicalPayload, "utf8"),
        { key: pubKey, dsaEncoding: "ieee-p1363" },
        Buffer.from(doc.signatureBase64, "base64")
      );
    } catch {
      return false;
    }
  };
  return {
    signingKeyId,
    trustModel,
    signCurrent,
    registerIssuer,
    revokeIssuer,
    verifyDocument,
    getIssuer: (kid) => issuers.find((item) => item.kid === kid) ?? null
  };
}
function registerTrustListRoutes(app, apiRouter) {
  const state = createTrustListState();
  app.get("/.well-known/blurbubble-trust-list.json", (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60");
    res.json(state.signCurrent());
  });
  apiRouter.get("/trust-list", (_req, res) => {
    res.json(state.signCurrent());
  });
  apiRouter.get("/trust-list/openid4vp-metadata", (req, res) => {
    const baseUrl = (process.env.APP_URL?.trim() || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
    res.json({
      issuer: `${baseUrl}/api/trust-list`,
      trust_list_uri: `${baseUrl}/.well-known/blurbubble-trust-list.json`,
      credential_formats_supported: ["dc+sd-jwt", "jwt_vc_json"],
      vp_formats: {
        jwt_vp: { alg_values_supported: ["ES256"] }
      },
      signing_key_id: state.signingKeyId,
      trust_model: state.trustModel,
      status: "pilot_open_draft"
    });
  });
  apiRouter.post("/trust-list/register-venue", (req, res) => {
    let parsed;
    try {
      parsed = parseWithSchema(registerVenueSchema, req.body);
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid venue issuer payload."
      });
    }
    try {
      const entry = state.registerIssuer(parsed);
      return res.status(201).json({
        ok: true,
        entry,
        trustList: state.signCurrent()
      });
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : "Unable to register pilot issuer."
      });
    }
  });
  apiRouter.post("/trust-list/revoke", (req, res) => {
    let parsed;
    try {
      parsed = parseWithSchema(revokeSchema, req.body);
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid revocation request."
      });
    }
    const revoked = state.revokeIssuer(parsed.kid, parsed.reason);
    if (!revoked) {
      return res.status(404).json({ error: "Issuer kid not found in pilot trust list." });
    }
    return res.json({
      ok: true,
      entry: revoked,
      trustList: state.signCurrent()
    });
  });
  apiRouter.post("/trust-list/verify", (req, res) => {
    let parsed;
    try {
      parsed = parseWithSchema(verifySchema, req.body ?? {});
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid verification payload."
      });
    }
    const doc = parsed.document ? {
      canonicalPayload: parsed.document.canonicalPayload,
      signatureBase64: parsed.document.signatureBase64,
      rootPublicKeyJwk: parsed.document.rootPublicKeyJwk
    } : state.signCurrent();
    const signatureValid = state.verifyDocument(doc);
    const issuerEntry = parsed.kid ? state.getIssuer(parsed.kid) : null;
    const issuerStatus = parsed.kid ? issuerEntry?.status ?? "unknown" : "not_checked";
    res.json({
      ok: true,
      signatureValid,
      issuerStatus,
      trusted: signatureValid && (parsed.kid ? issuerStatus === "active" : true),
      signingKeyId: state.signingKeyId,
      trustModel: state.trustModel
    });
  });
}

// server/routes/discoveryRoutes.ts
var import_promises = __toESM(require("node:dns/promises"), 1);
var import_node_net = __toESM(require("node:net"), 1);
var import_zod4 = require("zod");
var inspectUrlSchema = import_zod4.z.object({
  url: import_zod4.z.string().trim().min(8).max(2048)
});
var searxngSearchSchema = import_zod4.z.object({
  query: import_zod4.z.string().trim().min(2).max(200),
  instanceUrl: import_zod4.z.string().trim().min(8).max(512).optional()
});
var WALLED_GARDEN_PLATFORMS = [
  { hostSuffix: "instagram.com", label: "Instagram (Meta)", reportUrl: "https://help.instagram.com/contact/504521742987441" },
  { hostSuffix: "facebook.com", label: "Facebook (Meta)", reportUrl: "https://www.facebook.com/help/contact/144059062408922" },
  { hostSuffix: "tiktok.com", label: "TikTok", reportUrl: "https://www.tiktok.com/legal/report/privacy" },
  { hostSuffix: "youtube.com", label: "YouTube (Google)", reportUrl: "https://support.google.com/youtube/answer/2801895" },
  { hostSuffix: "youtu.be", label: "YouTube (Google)", reportUrl: "https://support.google.com/youtube/answer/2801895" },
  { hostSuffix: "x.com", label: "X / Twitter", reportUrl: "https://help.x.com/en/forms/safety-and-sensitive-content/private-information" },
  { hostSuffix: "twitter.com", label: "X / Twitter", reportUrl: "https://help.x.com/en/forms/safety-and-sensitive-content/private-information" },
  { hostSuffix: "snapchat.com", label: "Snapchat", reportUrl: "https://help.snapchat.com/hc/en-us/requests/new" },
  { hostSuffix: "reddit.com", label: "Reddit", reportUrl: "https://support.reddithelp.com/hc/en-us/requests/new" }
];
function isPrivateIpv4(ip) {
  const parts = ip.split(".").map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}
function isPrivateIp(address) {
  const family = import_node_net.default.isIP(address);
  if (family === 4) return isPrivateIpv4(address);
  if (family === 6) {
    const lower = address.toLowerCase();
    if (lower === "::1" || lower === "::") return true;
    if (lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80")) return true;
    if (lower.startsWith("::ffff:")) {
      const mapped = lower.slice(7);
      if (import_node_net.default.isIPv4(mapped)) return isPrivateIpv4(mapped);
    }
    return false;
  }
  return true;
}
async function assertSafePublicUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { error: "Please enter a valid http:// or https:// URL." };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { error: "Only public http:// and https:// URLs can be inspected." };
  }
  if (parsed.username || parsed.password) {
    return { error: "URLs containing embedded credentials are not permitted." };
  }
  if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
    return { error: "Only standard web ports (80 or 443) are permitted." };
  }
  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host === "metadata.google.internal") {
    return { error: "Private or local network addresses cannot be inspected." };
  }
  if (import_node_net.default.isIP(host)) {
    if (isPrivateIp(host)) {
      return { error: "Private or loopback IP addresses cannot be inspected." };
    }
    return { parsed };
  }
  try {
    const resolved = await import_promises.default.lookup(host, { all: true, verbatim: true });
    if (resolved.length === 0) {
      return { error: "Unable to resolve domain name." };
    }
    for (const entry of resolved) {
      if (isPrivateIp(entry.address)) {
        return { error: "Domain resolves to a non-public IP address and was blocked." };
      }
    }
  } catch {
    return { error: "Unable to verify public DNS records for that URL." };
  }
  return { parsed };
}
function findWalledGarden(hostname) {
  const lower = hostname.toLowerCase();
  return WALLED_GARDEN_PLATFORMS.find(
    (p) => lower === p.hostSuffix || lower.endsWith(`.${p.hostSuffix}`)
  );
}
function decodeBasicEntities(input) {
  return input.replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/\s+/g, " ").trim();
}
function extractSafeMeta(html) {
  const titleMatch = html.match(/<title[^>]*>([^<]{1,300})<\/title>/i);
  const ogTitleMatch = html.match(
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']{1,300})["']/i
  );
  const descMatch = html.match(
    /<meta[^>]+(?:name=["']description["']|property=["']og:description["'])[^>]+content=["']([^"']{1,400})["']/i
  );
  const rawTitle = ogTitleMatch?.[1] || titleMatch?.[1] || null;
  const rawDesc = descMatch?.[1] || null;
  return {
    title: rawTitle ? decodeBasicEntities(rawTitle).slice(0, 180) : null,
    description: rawDesc ? decodeBasicEntities(rawDesc).slice(0, 280) : null
  };
}
function registerDiscoveryRoutes(router) {
  router.get("/discovery/status", (_req, res) => {
    const searchApiConfigured = Boolean(process.env.WEB_SEARCH_API_KEY?.trim());
    const searxngConfigured = Boolean(process.env.SEARXNG_BASE_URL?.trim());
    res.json({
      ok: true,
      urlInspectionAvailable: true,
      localPerceptualMatchAvailable: true,
      searchApiConfigured,
      searxngConfigured,
      walledGardenScrapingEnabled: false,
      note: searxngConfigured ? "Self-hosted SearXNG open meta-search relay is configured." : searchApiConfigured ? "Public search indexing key is configured." : "No external web search key configured; paste a self-hosted SearXNG URL, inspect public URLs directly, match frames locally, or draft takedown notices."
    });
  });
  router.post("/discovery/searxng-search", async (req, res) => {
    const parsedBody = searxngSearchSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ ok: false, error: "Provide a search query (2-200 characters)." });
      return;
    }
    const baseRaw = (parsedBody.data.instanceUrl || process.env.SEARXNG_BASE_URL || "").trim();
    if (!baseRaw) {
      res.status(503).json({
        ok: false,
        error: "No SearXNG instance configured. Enter your public self-hosted SearXNG URL or set SEARXNG_BASE_URL on the server."
      });
      return;
    }
    let searchUrl;
    try {
      const normalizedBase = new URL(baseRaw);
      if (normalizedBase.protocol !== "https:") {
        res.status(400).json({ ok: false, error: "SearXNG relay requires an https:// public instance URL." });
        return;
      }
      searchUrl = new URL("/search", normalizedBase.origin);
      searchUrl.searchParams.set("q", parsedBody.data.query);
      searchUrl.searchParams.set("format", "json");
      searchUrl.searchParams.set("safesearch", "1");
    } catch {
      res.status(400).json({ ok: false, error: "Invalid SearXNG instance URL." });
      return;
    }
    const check = await assertSafePublicUrl(searchUrl.toString());
    if ("error" in check) {
      res.status(400).json({ ok: false, error: check.error });
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5e3);
    try {
      const upstream = await fetch(check.parsed.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "BlurBubblePrivacyCheck/1.0 (+searxng-json-relay)",
          Accept: "application/json"
        }
      });
      if (!upstream.ok) {
        res.status(502).json({
          ok: false,
          error: `SearXNG instance responded with HTTP ${upstream.status}. Ensure JSON output is enabled on that instance.`
        });
        return;
      }
      const reader = upstream.body?.getReader();
      if (!reader) {
        res.status(502).json({ ok: false, error: "Empty response from SearXNG instance." });
        return;
      }
      const chunks = [];
      let total = 0;
      const MAX_BYTES = 65536;
      while (total < MAX_BYTES) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        chunks.push(value);
        total += value.byteLength;
      }
      await reader.cancel().catch(() => {
      });
      const parsedJson = JSON.parse(new TextDecoder().decode(Buffer.concat(chunks)));
      const rawResults = Array.isArray(parsedJson.results) ? parsedJson.results : [];
      const results = rawResults.slice(0, 12).map((item) => {
        const rawUrl = typeof item.url === "string" ? item.url.trim() : "";
        let safeUrl = "";
        try {
          const u = new URL(rawUrl);
          if (u.protocol === "https:" || u.protocol === "http:") safeUrl = u.toString();
        } catch {
          safeUrl = "";
        }
        if (!safeUrl) return null;
        return {
          title: String(item.title ?? safeUrl).replace(/\s+/g, " ").trim().slice(0, 140),
          url: safeUrl,
          snippet: String(item.content ?? "").replace(/\s+/g, " ").trim().slice(0, 220),
          engine: String(item.engine ?? "searxng").slice(0, 40)
        };
      }).filter((entry) => entry !== null);
      res.json({
        ok: true,
        query: parsedBody.data.query,
        instanceOrigin: check.parsed.origin,
        results,
        checkedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: "Unable to fetch JSON results from that SearXNG instance within 5 seconds."
      });
    } finally {
      clearTimeout(timeout);
    }
  });
  router.post("/discovery/inspect-url", async (req, res) => {
    const parsedBody = inspectUrlSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ ok: false, error: "Invalid URL request body." });
      return;
    }
    const check = await assertSafePublicUrl(parsedBody.data.url);
    if ("error" in check) {
      res.status(400).json({ ok: false, error: check.error });
      return;
    }
    const target = check.parsed;
    const platform = findWalledGarden(target.hostname);
    if (platform) {
      res.json({
        ok: true,
        url: target.toString(),
        hostname: target.hostname,
        sourceType: "walled_garden_manual",
        platformLabel: platform.label,
        officialReportUrl: platform.reportUrl,
        title: null,
        description: null,
        httpStatus: null,
        message: `${platform.label} restricts automated scraping. Use the official privacy reporting form or create a takedown packet below.`,
        checkedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5e3);
    try {
      const upstream = await fetch(target.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "BlurBubblePrivacyCheck/1.0 (+public-url-check)",
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5"
        }
      });
      const contentType = upstream.headers.get("content-type") || "";
      let title = null;
      let description = null;
      if (upstream.status >= 200 && upstream.status < 300 && contentType.includes("text/html")) {
        const reader = upstream.body?.getReader();
        if (reader) {
          const chunks = [];
          let total = 0;
          const MAX_BYTES = 65536;
          while (total < MAX_BYTES) {
            const { done, value } = await reader.read();
            if (done || !value) break;
            chunks.push(value);
            total += value.byteLength;
          }
          await reader.cancel().catch(() => {
          });
          const html = new TextDecoder().decode(Buffer.concat(chunks));
          const meta = extractSafeMeta(html);
          title = meta.title;
          description = meta.description;
        }
      }
      res.json({
        ok: true,
        url: target.toString(),
        hostname: target.hostname,
        sourceType: upstream.status >= 300 && upstream.status < 400 ? "public_redirect" : "public_metadata",
        platformLabel: target.hostname,
        officialReportUrl: null,
        title,
        description,
        httpStatus: upstream.status,
        message: upstream.status >= 300 && upstream.status < 400 ? `URL responded with redirect status ${upstream.status}. Open manually in a browser before submitting a takedown.` : `Fetched public page headers safely (HTTP ${upstream.status}). No scraping or account bypass performed.`,
        checkedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: "Could not reach that public URL within the 5-second timeout. You can still log it as a manual takedown case."
      });
    } finally {
      clearTimeout(timeout);
    }
  });
}

// server/lib/seoMeta.ts
var import_node_fs = __toESM(require("node:fs"), 1);
var import_node_path = __toESM(require("node:path"), 1);
var import_node_zlib = __toESM(require("node:zlib"), 1);
function normalizeAppOrigin(raw) {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "MY_APP_URL") return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}
function applySeoOriginToHtml(html, rawAppUrl) {
  const origin = normalizeAppOrigin(rawAppUrl);
  if (!origin) return html;
  let out = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${origin}/" />`
  );
  if (/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i.test(out)) {
    out = out.replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${origin}/" />`
    );
  } else {
    out = out.replace(
      /<meta\s+property="og:type"\s+content="website"\s*\/?>/i,
      `<meta property="og:type" content="website" />
    <meta property="og:url" content="${origin}/" />`
    );
  }
  out = out.replace(
    /(<meta\s+property="og:image"\s+content=")\/([^"]*")/i,
    `$1${origin}/$2`
  );
  out = out.replace(
    /(<meta\s+name="twitter:image"\s+content=")\/([^"]*")/i,
    `$1${origin}/$2`
  );
  return out;
}
function renderRobotsTxt(rawAppUrl) {
  const origin = normalizeAppOrigin(rawAppUrl);
  const sitemapLine = origin ? `${origin}/sitemap.xml` : "/sitemap.xml";
  return `User-agent: *
Allow: /
Sitemap: ${sitemapLine}
`;
}
function renderSitemapXml(rawAppUrl) {
  const origin = normalizeAppOrigin(rawAppUrl);
  const homeUrl = origin ? `${origin}/` : "/";
  const privacyUrl = origin ? `${origin}/privacy.html` : "/privacy.html";
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    "  <url>",
    `    <loc>${homeUrl}</loc>`,
    "    <changefreq>weekly</changefreq>",
    "    <priority>1.0</priority>",
    "  </url>",
    "  <url>",
    `    <loc>${privacyUrl}</loc>`,
    "    <changefreq>monthly</changefreq>",
    "    <priority>0.5</priority>",
    "  </url>",
    "</urlset>",
    ""
  ].join("\n");
}
var COMPRESSIBLE_EXT_MIME = {
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".wasm": "application/wasm",
  ".tflite": "application/octet-stream"
};
function tryServeGzippedAsset(req, res, distPath) {
  if (req.method !== "GET") return false;
  if (req.headers.range) return false;
  const acceptEncoding = String(req.headers["accept-encoding"] || "");
  if (!/\bgzip\b/i.test(acceptEncoding)) return false;
  const decodedPath = (() => {
    try {
      return decodeURIComponent(req.path);
    } catch {
      return null;
    }
  })();
  if (!decodedPath || decodedPath.includes("\0")) return false;
  const ext = import_node_path.default.extname(decodedPath).toLowerCase();
  const contentType = COMPRESSIBLE_EXT_MIME[ext];
  if (!contentType) return false;
  const resolvedDist = import_node_path.default.resolve(distPath);
  const candidate = import_node_path.default.resolve(resolvedDist, `.${decodedPath}`);
  if (!candidate.startsWith(`${resolvedDist}${import_node_path.default.sep}`)) return false;
  let stat;
  try {
    stat = import_node_fs.default.statSync(candidate);
  } catch {
    return false;
  }
  if (!stat.isFile() || stat.size < 1024) return false;
  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Encoding", "gzip");
  res.setHeader("Vary", "Accept-Encoding");
  if (ext === ".wasm" || ext === ".tflite") {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  }
  const fileStream = import_node_fs.default.createReadStream(candidate);
  const gzipStream = import_node_zlib.default.createGzip({ level: 6 });
  fileStream.on("error", () => {
    if (!res.headersSent) res.status(404).end();
    else res.destroy();
  });
  gzipStream.on("error", () => res.destroy());
  fileStream.pipe(gzipStream).pipe(res);
  return true;
}

// server/app.ts
function generateCspNonce() {
  return import_node_crypto4.default.randomBytes(16).toString("base64");
}
function injectCspNonce(html, nonce) {
  return html.replace(/<script(?![^>]*\bsrc=)/gi, `<script nonce="${nonce}"`);
}
function createApiApp(options = {}) {
  const app = (0, import_express.default)();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  const isProduction = process.env.NODE_ENV === "production";
  const useStandaloneCsp = isProduction && process.env.STANDALONE_CSP === "true";
  if (useStandaloneCsp) {
    app.use((_req, res, next) => {
      res.locals.cspNonce = generateCspNonce();
      next();
    });
  }
  app.use(
    (0, import_helmet.default)({
      frameguard: useStandaloneCsp ? { action: "sameorigin" } : false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: useStandaloneCsp ? { policy: "same-origin" } : false,
      crossOriginResourcePolicy: useStandaloneCsp ? { policy: "same-origin" } : false,
      originAgentCluster: useStandaloneCsp,
      hsts: isProduction ? void 0 : false,
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      contentSecurityPolicy: isProduction ? {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          objectSrc: ["'none'"],
          formAction: ["'self'"],
          ...useStandaloneCsp ? { frameAncestors: ["'self'"] } : {},
          scriptSrc: useStandaloneCsp ? [
            "'self'",
            (_req, res) => `'nonce-${String(res.locals.cspNonce)}'`,
            "'wasm-unsafe-eval'",
            "https://maps.googleapis.com"
          ] : ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", "https://maps.googleapis.com"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: [
            "'self'",
            "data:",
            "blob:",
            "https://*.googleapis.com",
            "https://*.gstatic.com"
          ],
          fontSrc: ["'self'", "data:"],
          connectSrc: [
            "'self'",
            "blob:",
            "data:",
            "https://maps.googleapis.com",
            "https://*.googleapis.com"
          ],
          mediaSrc: ["'self'", "blob:", "mediastream:"],
          workerSrc: ["'self'", "blob:"],
          manifestSrc: ["'self'"]
        }
      } : false
    })
  );
  app.use((req, res, next) => {
    res.setHeader(
      "Permissions-Policy",
      "camera=(self), microphone=(self), geolocation=(self), serial=(self), payment=()"
    );
    if (req.path.endsWith(".wasm")) {
      res.setHeader("Content-Type", "application/wasm");
    }
    next();
  });
  app.use("/api/gemini/analyze-frame", import_express.default.json({ limit: "8mb" }));
  app.use(import_express.default.json({ limit: "256kb" }));
  app.get("/api/health", (_req, res) => {
    const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
    const emailConfigured = Boolean(getResendConfig());
    const mapsConfigured = Boolean(
      process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || process.env.GOOGLE_MAPS_PLATFORM_KEY?.trim()
    );
    const appUrlConfigured = Boolean(process.env.APP_URL?.trim());
    res.json({
      ok: true,
      geminiConfigured,
      emailConfigured,
      mapsConfigured,
      appUrlConfigured,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app.get("/robots.txt", (_req, res) => {
    res.type("text/plain").send(renderRobotsTxt(process.env.APP_URL));
  });
  app.get("/sitemap.xml", (_req, res) => {
    res.type("application/xml").send(renderSitemapXml(process.env.APP_URL));
  });
  app.use("/api", createApiRateLimiter(options.rateLimiter));
  const apiRouter = import_express.default.Router();
  registerGeminiRoutes(apiRouter);
  registerOutreachRoutes(apiRouter);
  registerAutomationRoutes(apiRouter);
  registerVenueRoutes(apiRouter);
  registerTrustRoutes(apiRouter);
  registerDiscoveryRoutes(apiRouter);
  registerTrustListRoutes(app, apiRouter);
  app.use("/api", apiRouter);
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
  app.use(
    (err, req, res, next) => {
      if (req.path.startsWith("/api/")) {
        if (err?.type === "entity.too.large" || err?.status === 413) {
          return res.status(413).json({ error: "Request payload exceeds allowed size limit." });
        }
        if (err instanceof SyntaxError && err?.status === 400) {
          return res.status(400).json({ error: "Invalid JSON payload." });
        }
      }
      return next(err);
    }
  );
  return app;
}

// server/signalingServer.ts
var import_node_crypto5 = __toESM(require("node:crypto"), 1);
var import_ws = require("ws");
var SIGNAL_PATH = "/ws/beacon-signal";
var MAX_PAYLOAD_BYTES = 16 * 1024;
var MAX_PEERS_PER_ROOM = 4;
var MAX_ROOMS = 256;
var ROOM_IDLE_TTL_MS = 15 * 60 * 1e3;
var RATE_WINDOW_MS = 1e4;
var MAX_MESSAGES_PER_WINDOW = 60;
var ROOM_CODE_REGEX = /^[A-Z0-9]{6}$/;
function safeSend(socket, payload) {
  if (socket.readyState === import_ws.WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}
function sanitizeLabel(raw) {
  if (typeof raw !== "string") return "BlurBubble Peer";
  return raw.replace(/[^\w\s.\-()]/g, "").trim().slice(0, 32) || "BlurBubble Peer";
}
function attachBeaconSignalingServer(httpServer) {
  const rooms = /* @__PURE__ */ new Map();
  const wss = new import_ws.WebSocketServer({
    server: httpServer,
    path: SIGNAL_PATH,
    maxPayload: MAX_PAYLOAD_BYTES
  });
  const leaveRoom = (peer) => {
    if (!peer.roomCode) return;
    const room = rooms.get(peer.roomCode);
    const code = peer.roomCode;
    peer.roomCode = null;
    if (!room) return;
    room.peers.delete(peer.id);
    room.lastActivityAt = Date.now();
    for (const other of room.peers.values()) {
      safeSend(other.socket, { type: "peer-left", peerId: peer.id, roomCode: code });
    }
    if (room.peers.size === 0) {
      rooms.delete(code);
    }
  };
  const sweepTimer = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      if (room.peers.size === 0 || now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
        for (const peer of room.peers.values()) {
          try {
            peer.socket.close(1e3, "Room expired");
          } catch {
          }
        }
        rooms.delete(code);
      }
    }
  }, 6e4);
  sweepTimer.unref?.();
  wss.on("connection", (socket) => {
    const peer = {
      id: import_node_crypto5.default.randomBytes(6).toString("hex"),
      label: "BlurBubble Peer",
      socket,
      roomCode: null,
      windowStart: Date.now(),
      msgCount: 0
    };
    socket.on("message", (rawData) => {
      const now = Date.now();
      if (now - peer.windowStart > RATE_WINDOW_MS) {
        peer.windowStart = now;
        peer.msgCount = 0;
      }
      peer.msgCount += 1;
      if (peer.msgCount > MAX_MESSAGES_PER_WINDOW) {
        safeSend(socket, { type: "error", message: "Rate limit exceeded. Slow down signaling requests." });
        return;
      }
      let message;
      try {
        const text = typeof rawData === "string" ? rawData : rawData.toString("utf8");
        if (text.length > MAX_PAYLOAD_BYTES) {
          safeSend(socket, { type: "error", message: "Message exceeds 16 KB limit." });
          return;
        }
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return;
        }
        message = parsed;
      } catch {
        safeSend(socket, { type: "error", message: "Invalid JSON signaling frame." });
        return;
      }
      const type = typeof message.type === "string" ? message.type : "";
      if (type === "ping") {
        safeSend(socket, { type: "pong", ts: now });
        return;
      }
      if (type === "join") {
        const roomCode = typeof message.roomCode === "string" ? message.roomCode.toUpperCase().trim() : "";
        if (!ROOM_CODE_REGEX.test(roomCode)) {
          safeSend(socket, { type: "error", message: "Room code must be 6 uppercase letters or digits." });
          return;
        }
        if (peer.roomCode && peer.roomCode !== roomCode) {
          leaveRoom(peer);
        }
        let room = rooms.get(roomCode);
        if (!room) {
          if (rooms.size >= MAX_ROOMS) {
            safeSend(socket, { type: "error", message: "Signaling server room capacity reached." });
            return;
          }
          room = { code: roomCode, peers: /* @__PURE__ */ new Map(), lastActivityAt: now };
          rooms.set(roomCode, room);
        }
        if (!room.peers.has(peer.id) && room.peers.size >= MAX_PEERS_PER_ROOM) {
          safeSend(socket, { type: "error", message: "Room is full (max 4 peers)." });
          return;
        }
        peer.label = sanitizeLabel(message.label);
        peer.roomCode = roomCode;
        room.peers.set(peer.id, peer);
        room.lastActivityAt = now;
        const existingPeers = Array.from(room.peers.values()).filter((p) => p.id !== peer.id).map((p) => ({ peerId: p.id, label: p.label }));
        safeSend(socket, {
          type: "joined",
          peerId: peer.id,
          roomCode,
          peers: existingPeers
        });
        for (const other of room.peers.values()) {
          if (other.id !== peer.id) {
            safeSend(other.socket, {
              type: "peer-joined",
              peerId: peer.id,
              label: peer.label,
              roomCode
            });
          }
        }
        return;
      }
      if (type === "leave") {
        leaveRoom(peer);
        return;
      }
      if (type === "offer" || type === "answer" || type === "ice") {
        if (!peer.roomCode) {
          safeSend(socket, { type: "error", message: "Join a room before sending signaling frames." });
          return;
        }
        const room = rooms.get(peer.roomCode);
        if (!room) return;
        room.lastActivityAt = now;
        const targetId = typeof message.targetId === "string" ? message.targetId : null;
        const relayPayload = {
          type,
          fromId: peer.id,
          fromLabel: peer.label,
          data: message.data ?? null
        };
        if (targetId) {
          const target = room.peers.get(targetId);
          if (target) safeSend(target.socket, relayPayload);
        } else {
          for (const other of room.peers.values()) {
            if (other.id !== peer.id) safeSend(other.socket, relayPayload);
          }
        }
      }
    });
    socket.on("close", () => leaveRoom(peer));
    socket.on("error", () => leaveRoom(peer));
  });
  return {
    wss,
    getRoomCount: () => rooms.size,
    close: () => {
      clearInterval(sweepTimer);
      for (const room of rooms.values()) {
        for (const peer of room.peers.values()) {
          try {
            peer.socket.close(1001, "Server shutting down");
          } catch {
          }
        }
      }
      rooms.clear();
      wss.close();
    }
  };
}

// server.ts
async function startServer() {
  const app = createApiApp();
  const PORT = 3e3;
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    const indexPath = import_path.default.join(distPath, "index.html");
    const cachedIndexHtml = import_node_fs2.default.existsSync(indexPath) ? applySeoOriginToHtml(import_node_fs2.default.readFileSync(indexPath, "utf8"), process.env.APP_URL) : "";
    app.use((req, res, next) => {
      if (tryServeGzippedAsset(req, res, distPath)) return;
      next();
    });
    app.use(
      import_express2.default.static(distPath, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".wasm")) {
            res.setHeader("Content-Type", "application/wasm");
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          } else if (filePath.endsWith(".tflite")) {
            res.setHeader("Content-Type", "application/octet-stream");
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          }
        }
      })
    );
    app.get("*", (_req, res) => {
      if (cachedIndexHtml) {
        const nonce = typeof res.locals.cspNonce === "string" ? res.locals.cspNonce : "";
        const html = nonce ? injectCspNonce(cachedIndexHtml, nonce) : cachedIndexHtml;
        return res.type("html").send(html);
      }
      return res.sendFile(indexPath);
    });
  }
  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`BlurBubble full-stack server active on port ${PORT}`);
  });
  const signaling = attachBeaconSignalingServer(server);
  const shutdown = (signal) => {
    console.log(`Received ${signal}; shutting down BlurBubble server gracefully.`);
    signaling.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5e3).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
startServer();
//# sourceMappingURL=server.cjs.map
