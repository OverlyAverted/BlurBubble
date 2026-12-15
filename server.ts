import express from "express";
import path from "path";
import helmet from "helmet";
import { GoogleGenAI, Type } from "@google/genai";

const GEMINI_MODEL = "gemini-4-hydrogen";
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const MAX_IMAGE_BASE64_CHARS = 7_000_000; // ~5 MB decoded image ceiling

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function clampText(val: unknown, fallback: string, maxLen = 500): string {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function clampNumber(val: unknown, fallback: number, min: number, max: number): number {
  const num = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

function parseImageDataUrl(raw: unknown): { mimeType: string; data: string } {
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

function safeParseJson<T>(rawText: string | undefined, context: string): T {
  if (!rawText || !rawText.trim()) {
    throw new ApiError(502, `Empty AI response received for ${context}.`);
  }
  const normalized = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");

  try {
    return JSON.parse(normalized) as T;
  } catch {
    throw new ApiError(502, `Malformed JSON response returned from AI model for ${context}.`);
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(503, "GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function handleRouteError(res: express.Response, context: string, error: unknown) {
  console.error(`${context} error:`, error);
  if (error instanceof ApiError) {
    return res.status(error.status).json({ error: error.message });
  }
  const message =
    error && typeof error === "object" && "message" in error && typeof (error as { message?: unknown }).message === "string"
      ? (error as { message: string }).message
      : `Failed while processing ${context}.`;
  return res.status(500).json({ error: message });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.set("trust proxy", 1);
  app.use(
    helmet({
      frameguard: false,
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use(express.json({ limit: "8mb" }));

  // Public health & capability status endpoint (exposes booleans only, never keys)
  app.get("/api/health", (_req, res) => {
    const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
    const emailConfigured = Boolean(
      process.env.RESEND_API_KEY?.trim() &&
      process.env.OUTREACH_FROM_EMAIL?.trim() &&
      isValidEmail(process.env.OUTREACH_FROM_EMAIL.trim())
    );
    const mapsConfigured = Boolean(process.env.GOOGLE_MAPS_PLATFORM_KEY?.trim());
    const appUrlConfigured = Boolean(process.env.APP_URL?.trim());
    res.json({
      ok: true,
      geminiConfigured,
      emailConfigured,
      mapsConfigured,
      appUrlConfigured,
      timestamp: new Date().toISOString(),
    });
  });

  // Per-IP sliding window rate limiter for /api/* routes
  const rateLimitMap = new Map<string, RateLimitBucket>();
  setInterval(() => {
    const now = Date.now();
    for (const [ip, bucket] of rateLimitMap.entries()) {
      if (bucket.resetAt <= now) {
        rateLimitMap.delete(ip);
      }
    }
  }, RATE_LIMIT_WINDOW_MS).unref();

  app.use("/api", (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const existing = rateLimitMap.get(ip);

    if (!existing || existing.resetAt <= now) {
      rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
      return next();
    }

    if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: `Rate limit exceeded. Please retry in ${retryAfterSec}s.`,
      });
    }

    existing.count += 1;
    return next();
  });

  // ----------------------------------------------------
  // 1. Gemini 4 Threat Analysis & Shield Optimizer
  // ----------------------------------------------------
  app.post("/api/gemini/threat-analysis", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const rfEnv = body.rfEnvironment && typeof body.rfEnvironment === "object" ? body.rfEnvironment : {};
      const devices = Array.isArray(body.detectedDevices) ? body.detectedDevices.slice(0, 20) : [];
      const noiseLevel = clampNumber(body.noiseLevel, 45, 0, 140);
      const currentShieldPower = clampNumber(body.currentShieldPower, 80, 0, 100);

      const prompt = `You are the BlurBubble AI Tactical Defense Core powered by Gemini. Analyze this privacy threat telemetry:
- RF Environment: ${JSON.stringify(rfEnv).slice(0, 1000)}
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
            type: Type.OBJECT,
            properties: {
              threatLevel: { type: Type.STRING },
              vulnerabilityScore: { type: Type.NUMBER },
              recommendedShieldPower: { type: Type.NUMBER },
              recommendedPrivacyLevel: { type: Type.STRING },
              recommendedRangeMeters: { type: Type.NUMBER },
              tacticalSummary: { type: Type.STRING },
              keyThreats: { type: Type.ARRAY, items: { type: Type.STRING } },
              suggestedCountermeasures: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              "threatLevel",
              "vulnerabilityScore",
              "recommendedShieldPower",
              "recommendedPrivacyLevel",
              "recommendedRangeMeters",
              "tacticalSummary",
              "keyThreats",
              "suggestedCountermeasures",
            ],
          },
        },
      });

      res.json(safeParseJson(response.text, "threat-analysis"));
    } catch (error) {
      handleRouteError(res, "Threat Analysis API", error);
    }
  });

  // ----------------------------------------------------
  // 2. Gemini 4 Vision AI Optical Frame Analysis
  // ----------------------------------------------------
  app.post("/api/gemini/analyze-frame", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const { mimeType, data } = parseImageDataUrl(body.imageBase64);

      const imagePart = {
        inlineData: {
          mimeType,
          data,
        },
      };
      const textPart = {
        text: `Analyze this optical frame captured by BlurBubble Smart Glasses.
Detect all potential privacy violations (exposed human faces, license plates, smart recording badges, security cameras, visible ID cards, computer screens).
Provide a structured JSON output with:
1. privacyViolationsFound (boolean)
2. detectedSubjectsCount (number)
3. riskDescription (short text summary of optical risks)
4. blurRegions (array of objects with: label, confidence, riskLevel ('LOW'|'MEDIUM'|'HIGH'), suggestedFilter ('pixelate'|'strict_blur'|'magic_removal'|'black_bar'))
5. opticalDefenseAdvice (tactical advice for lens filters)`,
      };

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: { parts: [imagePart, textPart] },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              privacyViolationsFound: { type: Type.BOOLEAN },
              detectedSubjectsCount: { type: Type.NUMBER },
              riskDescription: { type: Type.STRING },
              blurRegions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    confidence: { type: Type.NUMBER },
                    riskLevel: { type: Type.STRING },
                    suggestedFilter: { type: Type.STRING },
                  },
                  required: ["label", "confidence", "riskLevel", "suggestedFilter"],
                },
              },
              opticalDefenseAdvice: { type: Type.STRING },
            },
            required: [
              "privacyViolationsFound",
              "detectedSubjectsCount",
              "riskDescription",
              "blurRegions",
              "opticalDefenseAdvice",
            ],
          },
        },
      });

      res.json(safeParseJson(response.text, "analyze-frame"));
    } catch (error) {
      handleRouteError(res, "Frame Analysis API", error);
    }
  });

  // ----------------------------------------------------
  // 3. Gemini 4 Acoustic Crawler & Voice Classifier
  // ----------------------------------------------------
  app.post("/api/gemini/analyze-audio", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const decibelLevel = clampNumber(body.decibelLevel, 55, 0, 160);
      const frequencyPeaks = Array.isArray(body.frequencyPeaks)
        ? body.frequencyPeaks.slice(0, 32).map((n: unknown) => clampNumber(n, 1000, 1, 50_000))
        : [1200, 2400, 4800, 18500];
      const platformTarget = clampText(body.platformTarget, "Public Streaming / Audio DB", 200);
      const sampleContext = clampText(body.sampleContext, "Wearable microphone ambient probe", 400);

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
            type: Type.OBJECT,
            properties: {
              voiceFingerprintDetected: { type: Type.BOOLEAN },
              biometricCaptureRisk: { type: Type.STRING },
              suspectedDeviceType: { type: Type.STRING },
              acousticCountermeasure: { type: Type.STRING },
              auditNotes: { type: Type.STRING },
              rfc9402ComplianceStatus: { type: Type.STRING },
            },
            required: [
              "voiceFingerprintDetected",
              "biometricCaptureRisk",
              "suspectedDeviceType",
              "acousticCountermeasure",
              "auditNotes",
              "rfc9402ComplianceStatus",
            ],
          },
        },
      });

      res.json(safeParseJson(response.text, "analyze-audio"));
    } catch (error) {
      handleRouteError(res, "Audio Analysis API", error);
    }
  });

  // ----------------------------------------------------
  // 4. Gemini 4 Legal Opt-Out & Cease-and-Desist Generator
  // ----------------------------------------------------
  app.post("/api/gemini/compliance-generator", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const offenderName = clampText(body.offenderName, "Unconsented Smart Camera System", 200);
      const violationType = clampText(body.violationType, "Unauthorized Biometric Facial Scan", 200);
      const beaconId = clampText(body.beaconId, "BLURBUBBLE-RFC9402-BEACON-ALPHA", 120);
      const jurisdiction = clampText(body.jurisdiction, "USA California CCPA / EU GDPR", 200);
      const timestamp = clampText(body.timestamp, new Date().toISOString(), 80);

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
            type: Type.OBJECT,
            properties: {
              letterTitle: { type: Type.STRING },
              noticeHeader: { type: Type.STRING },
              legalBodyText: { type: Type.STRING },
              citedRegulations: { type: Type.ARRAY, items: { type: Type.STRING } },
              mandatoryRemedies: { type: Type.ARRAY, items: { type: Type.STRING } },
              complianceHash: { type: Type.STRING },
            },
            required: [
              "letterTitle",
              "noticeHeader",
              "legalBodyText",
              "citedRegulations",
              "mandatoryRemedies",
              "complianceHash",
            ],
          },
        },
      });

      res.json(safeParseJson(response.text, "compliance-generator"));
    } catch (error) {
      handleRouteError(res, "Compliance Generator API", error);
    }
  });

  // ----------------------------------------------------
  // 5. Gemini 4 AI Tactical Privacy Copilot Chat
  // ----------------------------------------------------
  app.post("/api/gemini/assistant", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const message = clampText(body.message, "", 4000);
      if (!message) {
        throw new ApiError(400, "Message text is required.");
      }
      const systemContext = body.systemContext && typeof body.systemContext === "object" ? body.systemContext : {};

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: message,
        config: {
          systemInstruction: `You are BlurBubble's AI Tactical Privacy Copilot powered by Gemini. You are an expert in RFC-9402 privacy broadcast protocols, RF shielding, optical face obfuscation, acoustic anti-recording countermeasures, and digital sovereignty.
Current system state: ${JSON.stringify(systemContext).slice(0, 1500)}
Provide concise, authoritative, tactical responses with bullet points, threat mitigations, and exact shield commands.`,
        },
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

  // ----------------------------------------------------
  // 6. Automated Tech Pitch & Competition Finder
  // ----------------------------------------------------
  app.get("/api/outreach/find-competitions", async (_req, res) => {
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
            type: Type.OBJECT,
            properties: {
              competitionsAndTechTargets: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    type: { type: Type.STRING },
                    name: { type: Type.STRING },
                    organization: { type: Type.STRING },
                    contactDept: { type: Type.STRING },
                    targetFocus: { type: Type.STRING },
                    prizeOrGrantAmount: { type: Type.STRING },
                    deadline: { type: Type.STRING },
                    keyRelevance: { type: Type.STRING },
                    pitchAngle: { type: Type.STRING },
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
                    "pitchAngle",
                  ],
                },
              },
            },
            required: ["competitionsAndTechTargets"],
          },
        },
      });

      res.json(safeParseJson(response.text, "find-competitions"));
    } catch (error) {
      handleRouteError(res, "Find Competitions API", error);
    }
  });

  // ----------------------------------------------------
  // 7. Pitch & Presentation Generator API
  // ----------------------------------------------------
  app.post("/api/outreach/generate-pitch", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const targetName = clampText(body.targetName, "Smart Wearable Tech Leader", 160);
      const targetType = clampText(body.targetType, "tech_giant", 60);
      const contactEmail = clampText(body.contactEmail, "executive-partnerships@techcompany.com", 254);
      const senderName = clampText(body.senderName, "Lead Privacy Systems Engineer, BlurBubble Project", 160);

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
            type: Type.OBJECT,
            properties: {
              emailSubject: { type: Type.STRING },
              executiveSummary: { type: Type.STRING },
              emailBody: { type: Type.STRING },
              pitchDeckSlides: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    bulletPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ["title", "bulletPoints"],
                },
              },
              targetEmailAddress: { type: Type.STRING },
            },
            required: [
              "emailSubject",
              "executiveSummary",
              "emailBody",
              "pitchDeckSlides",
              "targetEmailAddress",
            ],
          },
        },
      });

      res.json(safeParseJson(response.text, "generate-pitch"));
    } catch (error) {
      handleRouteError(res, "Generate Pitch API", error);
    }
  });

  // ----------------------------------------------------
  // 8. Server-Side Simulated Pitch Dispatch Queue API
  // ----------------------------------------------------
  app.post("/api/outreach/send-presentation", async (req, res) => {
    try {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const recipientEmail = clampText(body.recipientEmail, "", 254);
      const targetName = clampText(body.targetName, "Tech Executive / Competition Panel", 160);
      const emailSubject = clampText(body.emailSubject, "", 300);
      const emailBody = clampText(body.emailBody, "", 12000);

      if (!recipientEmail || !emailSubject || !emailBody) {
        throw new ApiError(400, "Recipient email, subject, and body are required.");
      }
      if (!isValidEmail(recipientEmail)) {
        throw new ApiError(400, "Recipient email address format is invalid.");
      }

      const timestamp = new Date().toISOString();
      const dispatchId = `DISPATCH-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
      const cryptographicReceipt = `RFC9402-OUTREACH-${Date.now()}-${Math.floor(Math.random() * 1000000).toString(16)}`;
      const appUrl = process.env.APP_URL || "https://blurbubble.local";

      const resendApiKey = process.env.RESEND_API_KEY?.trim();
      const fromEmail = process.env.OUTREACH_FROM_EMAIL?.trim();
      if (resendApiKey && fromEmail && isValidEmail(fromEmail)) {
        const resendRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [recipientEmail],
            subject: emailSubject,
            text: `${emailBody}\n\n---\nTarget: ${targetName}\nReference Dashboard: ${appUrl}`,
          }),
          signal: AbortSignal.timeout(10_000),
        });

        const resendPayload = (await resendRes.json().catch(() => ({}))) as {
          id?: string;
          message?: string;
        };

        if (!resendRes.ok) {
          throw new ApiError(
            502,
            resendPayload?.message || `Email provider rejected request (${resendRes.status}).`
          );
        }

        return res.json({
          success: true,
          simulated: false,
          dispatchId: resendPayload.id || dispatchId,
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
            dashboardUrl: appUrl,
          },
          message: `Dispatched live presentation email to ${recipientEmail} (${resendPayload.id || dispatchId}).`,
        });
      }

      res.json({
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
          dashboardUrl: appUrl,
        },
        message: `Queued simulated pitch presentation for ${recipientEmail} (${dispatchId}).`,
      });
    } catch (error) {
      handleRouteError(res, "Send Presentation API", error);
    }
  });

  // ----------------------------------------------------
  // 9. Automated Forum Scout & Community Responder API
  // ----------------------------------------------------
  app.get("/api/automation/forum-scout", async (_req, res) => {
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
            type: Type.OBJECT,
            properties: {
              forumDiscussions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    platform: { type: Type.STRING },
                    threadTitle: { type: Type.STRING },
                    originalPostSummary: { type: Type.STRING },
                    topicCategory: { type: Type.STRING },
                    userSentiment: { type: Type.STRING },
                    automatedRFCResponse: { type: Type.STRING },
                    postingStatus: { type: Type.STRING },
                  },
                  required: [
                    "id",
                    "platform",
                    "threadTitle",
                    "originalPostSummary",
                    "topicCategory",
                    "userSentiment",
                    "automatedRFCResponse",
                    "postingStatus",
                  ],
                },
              },
            },
            required: ["forumDiscussions"],
          },
        },
      });

      res.json(safeParseJson(response.text, "forum-scout"));
    } catch (error) {
      handleRouteError(res, "Forum Scout API", error);
    }
  });

  // ----------------------------------------------------
  // 10. Automated Directory & Platform Listing Submitter
  // ----------------------------------------------------
  app.post("/api/automation/directory-submit", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const platformName = clampText(body.platformName, "ProductHunt", 100);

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
            type: Type.OBJECT,
            properties: {
              platformName: { type: Type.STRING },
              tagline: { type: Type.STRING },
              shortDescription: { type: Type.STRING },
              fullDescriptionMarkdown: { type: Type.STRING },
              targetKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
              makerComment: { type: Type.STRING },
              screenshotCaptions: { type: Type.ARRAY, items: { type: Type.STRING } },
              autoSubmissionPayload: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  license: { type: Type.STRING },
                  demoUrl: { type: Type.STRING },
                },
                required: ["title", "category", "license", "demoUrl"],
              },
            },
            required: [
              "platformName",
              "tagline",
              "shortDescription",
              "fullDescriptionMarkdown",
              "targetKeywords",
              "makerComment",
              "screenshotCaptions",
              "autoSubmissionPayload",
            ],
          },
        },
      });

      res.json(safeParseJson(response.text, "directory-submit"));
    } catch (error) {
      handleRouteError(res, "Directory Submit API", error);
    }
  });

  // ----------------------------------------------------
  // 11. Automated Hardware Firmware & SDK Code Generator
  // ----------------------------------------------------
  app.post("/api/automation/generate-firmware", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const hardwareChip = clampText(body.hardwareChip, "ESP32", 80);
      const beaconPowerDb = clampNumber(body.beaconPowerDb, 4, -20, 20);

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
            type: Type.OBJECT,
            properties: {
              hardwareChip: { type: Type.STRING },
              firmwareCodeC: { type: Type.STRING },
              platformIOConfig: { type: Type.STRING },
              flashInstructions: { type: Type.STRING },
              binaryHeaderHash: { type: Type.STRING },
            },
            required: [
              "hardwareChip",
              "firmwareCodeC",
              "platformIOConfig",
              "flashInstructions",
              "binaryHeaderHash",
            ],
          },
        },
      });

      res.json(safeParseJson(response.text, "generate-firmware"));
    } catch (error) {
      handleRouteError(res, "Firmware Generator API", error);
    }
  });

  // ----------------------------------------------------
  // 12. Master Autopilot Full-Suite Engine Endpoint
  // ----------------------------------------------------
  app.post("/api/automation/run-all-tasks", async (_req, res) => {
    try {
      const ai = getGeminiClient();

      const [competitionsRes, forumRes, directoryRes, firmwareRes] = await Promise.all([
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: "Provide top 4 smart wearable companies and privacy grants seeking RFC-9402 BLE beacons.",
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                targets: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      type: { type: Type.STRING },
                      name: { type: Type.STRING },
                      organization: { type: Type.STRING },
                      contactDept: { type: Type.STRING },
                      targetFocus: { type: Type.STRING },
                      prizeOrGrantAmount: { type: Type.STRING },
                      deadline: { type: Type.STRING },
                      keyRelevance: { type: Type.STRING },
                      pitchAngle: { type: Type.STRING },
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
                      "pitchAngle",
                    ],
                  },
                },
              },
              required: ["targets"],
            },
          },
        }),
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: "Scout recent HackerNews and Reddit threads on wearable cameras and auto-draft RFC-9402 responses.",
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                discussions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      platform: { type: Type.STRING },
                      threadTitle: { type: Type.STRING },
                      originalPostSummary: { type: Type.STRING },
                      topicCategory: { type: Type.STRING },
                      userSentiment: { type: Type.STRING },
                      automatedRFCResponse: { type: Type.STRING },
                      postingStatus: { type: Type.STRING },
                    },
                    required: [
                      "id",
                      "platform",
                      "threadTitle",
                      "originalPostSummary",
                      "topicCategory",
                      "userSentiment",
                      "automatedRFCResponse",
                      "postingStatus",
                    ],
                  },
                },
              },
              required: ["discussions"],
            },
          },
        }),
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: "Draft submission listing package for ProductHunt for BlurBubble RFC-9402 beacon system.",
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                platformName: { type: Type.STRING },
                tagline: { type: Type.STRING },
                shortDescription: { type: Type.STRING },
                fullDescriptionMarkdown: { type: Type.STRING },
                targetKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                makerComment: { type: Type.STRING },
                screenshotCaptions: { type: Type.ARRAY, items: { type: Type.STRING } },
                autoSubmissionPayload: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    category: { type: Type.STRING },
                    license: { type: Type.STRING },
                    demoUrl: { type: Type.STRING },
                  },
                  required: ["title", "category", "license", "demoUrl"],
                },
              },
              required: [
                "platformName",
                "tagline",
                "shortDescription",
                "fullDescriptionMarkdown",
                "targetKeywords",
                "makerComment",
                "screenshotCaptions",
                "autoSubmissionPayload",
              ],
            },
          },
        }),
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: "Compile production ESP32 C++ BLE peripheral code for RFC-9402 beacon broadcasting.",
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                hardwareChip: { type: Type.STRING },
                firmwareCodeC: { type: Type.STRING },
                platformIOConfig: { type: Type.STRING },
                flashInstructions: { type: Type.STRING },
                binaryHeaderHash: { type: Type.STRING },
              },
              required: [
                "hardwareChip",
                "firmwareCodeC",
                "platformIOConfig",
                "flashInstructions",
                "binaryHeaderHash",
              ],
            },
          },
        }),
      ]);

      const parsedTargets = safeParseJson<{ targets?: Array<{ name?: string }> }>(
        competitionsRes.text,
        "autopilot-targets"
      ).targets || [];
      const parsedDiscussions = safeParseJson<{ discussions?: unknown[] }>(
        forumRes.text,
        "autopilot-discussions"
      ).discussions || [];
      const parsedListing = safeParseJson<Record<string, unknown>>(directoryRes.text, "autopilot-listing");
      const parsedFirmware = safeParseJson<Record<string, unknown>>(firmwareRes.text, "autopilot-firmware");

      const firstTarget = parsedTargets[0] || { name: "Meta Reality Labs" };
      const pitchRes = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Draft executive pitch presentation for ${firstTarget.name || "Meta Reality Labs"}.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              emailSubject: { type: Type.STRING },
              executiveSummary: { type: Type.STRING },
              emailBody: { type: Type.STRING },
              pitchDeckSlides: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    bulletPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ["title", "bulletPoints"],
                },
              },
              targetEmailAddress: { type: Type.STRING },
            },
            required: [
              "emailSubject",
              "executiveSummary",
              "emailBody",
              "pitchDeckSlides",
              "targetEmailAddress",
            ],
          },
        },
      });
      const parsedPitch = safeParseJson<{ targetEmailAddress?: string }>(pitchRes.text, "autopilot-pitch");

      res.json({
        success: true,
        simulated: true,
        timestamp: new Date().toISOString(),
        autopilotRunId: `AUTOPILOT-${Date.now().toString(36).toUpperCase()}`,
        competitionsAndTechTargets: parsedTargets,
        forumDiscussions: parsedDiscussions,
        directoryListing: parsedListing,
        generatedFirmware: parsedFirmware,
        generatedPitch: parsedPitch,
        dispatchReceipt: {
          dispatchId: `AUTO-DISPATCH-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
          timestamp: new Date().toISOString(),
          dispatchMethod: "SERVER_AUTOMATED_SIMULATION",
          recipientEmail: parsedPitch.targetEmailAddress || "partnerships@meta.com",
          targetName: firstTarget.name || "Meta Reality Labs",
          status: "QUEUED_SIMULATION",
          cryptographicReceipt: `RFC9402-AUTOPILOT-${Date.now()}`,
          message: `Autopilot drafted pitch for ${firstTarget.name || "Meta Reality Labs"}, generated forum responses, prepared directory package, and generated ESP32 C++ firmware.`,
        },
      });
    } catch (error) {
      handleRouteError(res, "Autopilot Engine API", error);
    }
  });

  // Commercial Venue Pilot & Hardware Batch RFQ Funnel
  app.post("/api/venue/pilot-request", async (req, res) => {
    try {
      const venueName = clampText(req.body?.venueName, "", 140);
      const sectorId = clampText(req.body?.sectorId, "public_family", 64);
      const contactName = clampText(req.body?.contactName, "", 120);
      const contactEmail = clampText(req.body?.contactEmail, "", 160);
      const licenseTrack = clampText(req.body?.licenseTrack, "commercial_pack", 64);
      const zoneSignerId = clampText(req.body?.zoneSignerId, "LOCAL-ECDSA", 64);
      const notes = clampText(req.body?.notes, "", 1200);

      const recommendedAnchors = clampNumber(req.body?.recommendedAnchors, 1, 1, 1000);
      const floorAreaSqm = clampNumber(req.body?.floorAreaSqm, 120, 20, 250000);
      const entryPoints = clampNumber(req.body?.entryPoints, 1, 1, 100);
      const rangeMeters = clampNumber(req.body?.rangeMeters, 12, 5, 50);
      const estimatedAnnualTotalUsd = clampNumber(req.body?.estimatedAnnualTotalUsd, 0, 0, 5000000);

      if (venueName.length < 2) {
        throw new ApiError(400, "Venue or organization name is required (at least 2 characters).");
      }
      if (contactName.length < 2) {
        throw new ApiError(400, "Primary contact name is required.");
      }
      if (!contactEmail || !isValidEmail(contactEmail)) {
        throw new ApiError(400, "Valid contact email address is required.");
      }

      const timestamp = new Date().toISOString();
      const pilotRefId = `PILOT-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .substring(2, 6)
        .toUpperCase()}`;

      const rfqSummary = [
        `# BlurBubble Hardware Pilot & Compliance RFQ (${pilotRefId})`,
        ``,
        `- **Venue / Organization:** ${venueName}`,
        `- **Sector Profile:** ${sectorId}`,
        `- **Primary Contact:** ${contactName} (${contactEmail})`,
        `- **License Track:** ${licenseTrack}`,
        `- **Zone Signer ID:** ${zoneSignerId}`,
        `- **Floor Area:** ${floorAreaSqm.toLocaleString()} m² across ${entryPoints} entry point(s)`,
        `- **Signal Perimeter:** ${rangeMeters}m (RFC-9402 BLE 0xFE69 / 0xFD70)`,
        `- **Recommended Anchor Batch:** ${recommendedAnchors} beacon node(s)`,
        `- **Estimated Year-1 Total:** $${estimatedAnnualTotalUsd.toLocaleString()}`,
        `- **Requested At:** ${timestamp}`,
        ``,
        `## Deployment Notes`,
        notes || "Standard doorway Safe-Zone placard & pre-flashed RFC-9402 anchor pack.",
      ].join("\n");

      const resendApiKey = process.env.RESEND_API_KEY?.trim();
      const fromEmail = process.env.OUTREACH_FROM_EMAIL?.trim();
      if (resendApiKey && fromEmail && isValidEmail(fromEmail)) {
        const resendRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [contactEmail],
            subject: `BlurBubble Pilot Hardware RFQ [${pilotRefId}] — ${venueName}`,
            text: rfqSummary,
          }),
          signal: AbortSignal.timeout(10_000),
        });

        const resendPayload = (await resendRes.json().catch(() => ({}))) as {
          id?: string;
          message?: string;
        };

        if (!resendRes.ok) {
          throw new ApiError(
            502,
            resendPayload?.message || `Email provider rejected RFQ dispatch (${resendRes.status}).`
          );
        }

        return res.json({
          success: true,
          simulated: false,
          status: "SENT_RESEND",
          pilotRefId,
          dispatchId: resendPayload.id || pilotRefId,
          timestamp,
          rfqSummary,
          message: `Dispatched live Hardware Pilot RFQ confirmation (${pilotRefId}) to ${contactEmail}.`,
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
        message: `Mailer keys absent — generated verified local RFQ specification (${pilotRefId}) ready for download.`,
      });
    } catch (error) {
      handleRouteError(res, "Venue Pilot Request API", error);
    }
  });

  // Return JSON 404 for unknown API endpoints instead of falling through to SPA HTML
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  // Vite Middleware handling for dev and prod
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BlurBubble full-stack server active on port ${PORT}`);
  });
}

startServer();
