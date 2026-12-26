import express from "express";
import {
  analyzeAudioSchema,
  assistantSchema,
  complianceGeneratorSchema,
  explainAuditSchema,
  parseWithSchema,
  threatAnalysisSchema,
} from "../lib/schemas";
import {
  ApiError,
  GEMINI_MODEL,
  getGeminiClient,
  handleRouteError,
  parseImageDataUrl,
  safeParseJson,
} from "../lib/serverHelpers";

export function registerGeminiRoutes(router: express.Router): void {
  // 1. Stateless Threat Analysis & Shield Optimizer (store: false — zero server retention)
  router.post("/gemini/threat-analysis", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const {
        rfEnvironment: rfEnv,
        detectedDevices: devices,
        noiseLevel,
        currentShieldPower,
      } = parseWithSchema(threatAnalysisSchema, req.body);

      const prompt = `You are the BlurBubble AI Privacy Advisor. Analyze this local privacy telemetry:
- RF Environment: ${JSON.stringify(rfEnv).slice(0, 1000)}
- Detected Smart Cameras / Scanners: ${JSON.stringify(devices).slice(0, 1500)}
- Ambient RF Noise: ${noiseLevel} dBm
- Current Shield Power: ${currentShieldPower}%

Evaluate threat vectors and return structured JSON matching the schema.`;

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: prompt,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              threatLevel: { type: "string", enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
              vulnerabilityScore: { type: "number" },
              recommendedShieldPower: { type: "number" },
              recommendedPrivacyLevel: {
                type: "string",
                enum: ["strict_blur", "pixelate", "emoji", "magic_removal", "black_bar"],
              },
              recommendedRangeMeters: { type: "number" },
              tacticalSummary: { type: "string" },
              keyThreats: { type: "array", items: { type: "string" } },
              suggestedCountermeasures: { type: "array", items: { type: "string" } },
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

      res.json(safeParseJson(interaction.output_text, "threat-analysis"));
    } catch (error) {
      handleRouteError(res, "Threat Analysis API", error);
    }
  });

  // 2. Stateless Vision AI Optical Frame Analysis (store: false)
  router.post("/gemini/analyze-frame", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const { mimeType, data } = parseImageDataUrl(body.imageBase64);

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        store: false,
        input: [
          {
            type: "image",
            mime_type: mimeType,
            data,
          },
          {
            type: "text",
            text: `Analyze this optical frame for privacy risks (exposed human faces, license plates, smart recording badges, security cameras, visible ID cards, computer screens). Return structured JSON matching the schema.`,
          },
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              privacyViolationsFound: { type: "boolean" },
              detectedSubjectsCount: { type: "number" },
              riskDescription: { type: "string" },
              blurRegions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    label: { type: "string" },
                    confidence: { type: "number" },
                    riskLevel: { type: "string", enum: ["LOW", "MEDIUM", "HIGH"] },
                    suggestedFilter: {
                      type: "string",
                      enum: ["pixelate", "strict_blur", "magic_removal", "black_bar"],
                    },
                  },
                  required: ["label", "confidence", "riskLevel", "suggestedFilter"],
                },
              },
              opticalDefenseAdvice: { type: "string" },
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

      res.json(safeParseJson(interaction.output_text, "analyze-frame"));
    } catch (error) {
      handleRouteError(res, "Frame Analysis API", error);
    }
  });

  // 3. Stateless Acoustic Defense & Voice Risk Analysis (store: false)
  router.post("/gemini/analyze-audio", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const {
        decibelLevel,
        frequencyPeaks,
        platformTarget,
        sampleContext,
      } = parseWithSchema(analyzeAudioSchema, req.body);

      const prompt = `You are BlurBubble Acoustic Defense AI. Analyze this local audio summary (BB-BLE-v1 open draft, non-IETF):
- Ambient Audio Level: ${decibelLevel} dB
- Frequency Peaks (Hz): ${JSON.stringify(frequencyPeaks)}
- Target Indexing Platform: ${platformTarget}
- Context: ${sampleContext}

Return structured JSON matching the schema.`;

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: prompt,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              voiceFingerprintDetected: { type: "boolean" },
              biometricCaptureRisk: {
                type: "string",
                enum: ["NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL"],
              },
              suspectedDeviceType: { type: "string" },
              acousticCountermeasure: { type: "string" },
              auditNotes: { type: "string" },
              rfc9402ComplianceStatus: {
                type: "string",
                enum: ["COMPLIANT", "OPT_OUT_IGNORED", "VIOLATION_DETECTED"],
              },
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

      res.json(safeParseJson(interaction.output_text, "analyze-audio"));
    } catch (error) {
      handleRouteError(res, "Audio Analysis API", error);
    }
  });

  // 4. Stateless Legal Opt-Out & Cease-and-Desist Generator (store: false)
  router.post("/gemini/compliance-generator", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const parsedCompliance = parseWithSchema(complianceGeneratorSchema, req.body);
      const offenderName = parsedCompliance.offenderName;
      const violationType = parsedCompliance.violationType;
      const beaconId = parsedCompliance.beaconId;
      const jurisdiction = parsedCompliance.jurisdiction;
      const timestamp = parsedCompliance.timestamp || new Date().toISOString();

      const prompt = `Draft a formal Legal Cease-and-Desist Notice & Opt-Out demand letter referencing the BlurBubble BB-BLE-v1 (open draft, non-IETF) opt-out signal alongside statutory rights under CCPA, BIPA, GDPR, and EU AI Act for:
- Offending System/Entity: ${offenderName}
- Violation Type: ${violationType}
- Broadcast Beacon Hash: ${beaconId}
- Jurisdiction: ${jurisdiction}
- Incident Timestamp: ${timestamp}

Return structured JSON matching the schema. Include a concise 3-paragraph legalBodyText.`;

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: prompt,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              letterTitle: { type: "string" },
              noticeHeader: { type: "string" },
              legalBodyText: { type: "string" },
              citedRegulations: { type: "array", items: { type: "string" } },
              mandatoryRemedies: { type: "array", items: { type: "string" } },
              complianceHash: { type: "string" },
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

      res.json(safeParseJson(interaction.output_text, "compliance-generator"));
    } catch (error) {
      handleRouteError(res, "Compliance Generator API", error);
    }
  });

  // 5. Stateless Privacy Copilot Chat (store: false)
  router.post("/gemini/assistant", async (req, res) => {
    try {
      const { message, systemContext } = parseWithSchema(assistantSchema, req.body);
      const ai = getGeminiClient();

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: message,
        store: false,
        system_instruction: `You are BlurBubble's Privacy Assistant. You specialize in the BB-BLE-v1 open draft privacy opt-out specification (non-IETF), BLE smart-glasses/tracker detection, ultrasonic audio beacons, C2PA metadata privacy, on-device media redaction, and everyday surveillance defenses.
Current system summary: ${JSON.stringify(systemContext).slice(0, 1500)}
Respond concisely in plain English with practical bullet points and honest hardware limits.`,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        throw new ApiError(502, "No reply received from Gemini model.");
      }
      res.json({ reply });
    } catch (error) {
      handleRouteError(res, "Tactical Copilot API", error);
    }
  });

  // 6. Stateless Phone Leak Audit Explainer (receives ONLY anonymized finding titles & statuses)
  router.post("/gemini/explain-audit", async (req, res) => {
    try {
      const { findings } = parseWithSchema(explainAuditSchema, req.body);
      const ai = getGeminiClient();

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        store: false,
        system_instruction:
          "You are a calm, practical consumer privacy coach. Explain what matters most from the anonymized browser audit summary below in 4-6 short plain-English bullets, prioritizing highest-impact fixes first. Never exaggerate or invent risks not present in the list.",
        input: `Anonymized phone/browser leak audit summary:\n${JSON.stringify(findings, null, 2)}`,
      });

      const summary = interaction.output_text?.trim();
      if (!summary) {
        throw new ApiError(502, "No explanation received from Gemini model.");
      }
      res.json({ summary });
    } catch (error) {
      handleRouteError(res, "Audit Explainer API", error);
    }
  });
}
