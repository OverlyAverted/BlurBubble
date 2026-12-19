import express from "express";
import { Type } from "@google/genai";
import {
  ApiError,
  GEMINI_MODEL,
  clampNumber,
  clampText,
  getGeminiClient,
  handleRouteError,
  parseImageDataUrl,
  safeParseJson,
} from "../lib/serverHelpers";

export function registerGeminiRoutes(router: express.Router): void {
  // 1. Gemini 4 Threat Analysis & Shield Optimizer
  router.post("/gemini/threat-analysis", async (req, res) => {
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

  // 2. Gemini 4 Vision AI Optical Frame Analysis
  router.post("/gemini/analyze-frame", async (req, res) => {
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

  // 3. Gemini 4 Acoustic Crawler & Voice Classifier
  router.post("/gemini/analyze-audio", async (req, res) => {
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

  // 4. Gemini 4 Legal Opt-Out & Cease-and-Desist Generator
  router.post("/gemini/compliance-generator", async (req, res) => {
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

  // 5. Gemini 4 AI Tactical Privacy Copilot Chat
  router.post("/gemini/assistant", async (req, res) => {
    try {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const message = clampText(body.message, "", 4000);
      if (!message) {
        throw new ApiError(400, "Message text is required.");
      }
      const ai = getGeminiClient();
      const systemContext =
        body.systemContext && typeof body.systemContext === "object" ? body.systemContext : {};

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
}
