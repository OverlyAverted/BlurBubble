import express from "express";
import { Type } from "@google/genai";
import {
  directorySubmitSchema,
  generateFirmwareSchema,
  parseWithSchema,
} from "../lib/schemas";
import {
  GEMINI_MODEL,
  generateOpaqueId,
  generateReceiptDigest,
  getGeminiClient,
  handleRouteError,
  safeParseJson,
} from "../lib/serverHelpers";

export function registerAutomationRoutes(router: express.Router): void {
  // 9. Automated Forum Scout & Community Responder API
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
- automatedRFCResponse: string (a professional, informative comment introducing the BB-BLE-v1 open draft specification and BlurBubble BLE beacon opt-outs)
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

  // 10. Automated Directory & Platform Listing Submitter
  router.post("/automation/directory-submit", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const { platformName } = parseWithSchema(directorySubmitSchema, req.body);

      const prompt = `Generate a complete, submission-ready product listing package for BlurBubble on target directory: "${platformName}".

Return JSON with:
- platformName: string
- tagline: string (max 60 chars)
- shortDescription: string (max 260 chars)
- fullDescriptionMarkdown: string (detailed breakdown of BB-BLE-v1 open draft opt-out signals, BLE beacons, and on-device media redaction)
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

  // 11. Automated Hardware Firmware & SDK Code Generator
  router.post("/automation/generate-firmware", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const { hardwareChip, beaconPowerDb } = parseWithSchema(generateFirmwareSchema, req.body);

      const prompt = `You are BlurBubble's Embedded Hardware AI Engineer. Write production-grade C++ code for microcontroller chip "${hardwareChip}" that configures a physical Bluetooth Low Energy (BLE) peripheral to broadcast BB-BLE-v1 (open draft, non-IETF) privacy opt-out beacons continuously at ${beaconPowerDb} dBm.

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

  // 12. Master Autopilot Full-Suite Engine Endpoint
  router.post("/automation/run-all-tasks", async (_req, res) => {
    try {
      const ai = getGeminiClient();

      const [competitionsRes, forumRes, directoryRes, firmwareRes] = await Promise.all([
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: "Provide top 4 smart wearable companies and privacy grants seeking BB-BLE-v1 open draft BLE opt-out beacons.",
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
          contents: "Scout recent HackerNews and Reddit threads on wearable cameras and auto-draft BB-BLE-v1 open draft privacy responses.",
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
          contents: "Draft submission listing package for ProductHunt for BlurBubble BB-BLE-v1 privacy beacon system.",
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
          contents: "Compile production ESP32 C++ BLE peripheral code for BB-BLE-v1 open draft beacon broadcasting.",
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

      const parsedTargets =
        safeParseJson<{ targets?: Array<{ name?: string }> }>(
          competitionsRes.text,
          "autopilot-targets"
        ).targets || [];
      const parsedDiscussions =
        safeParseJson<{ discussions?: unknown[] }>(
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
          dispatchId: generateOpaqueId("AUTO-DISPATCH", 4),
          timestamp: new Date().toISOString(),
          dispatchMethod: "SERVER_AUTOMATED_SIMULATION",
          recipientEmail: parsedPitch.targetEmailAddress || "partnerships@meta.com",
          targetName: firstTarget.name || "Meta Reality Labs",
          status: "QUEUED_SIMULATION",
          cryptographicReceipt: generateReceiptDigest(
            "RFC9402-AUTOPILOT",
            `${firstTarget.name || "Meta Reality Labs"}|${parsedPitch.targetEmailAddress || ""}`
          ),
          message: `Autopilot drafted pitch for ${firstTarget.name || "Meta Reality Labs"}, generated forum responses, prepared directory package, and generated ESP32 C++ firmware.`,
        },
      });
    } catch (error) {
      handleRouteError(res, "Autopilot Engine API", error);
    }
  });
}
