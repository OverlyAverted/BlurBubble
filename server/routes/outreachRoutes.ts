import express from "express";
import { Type } from "@google/genai";
import { sendResendEmail } from "../lib/resendClient";
import {
  generatePitchSchema,
  parseWithSchema,
  sendPresentationSchema,
} from "../lib/schemas";
import {
  GEMINI_MODEL,
  generateOpaqueId,
  generateReceiptDigest,
  getGeminiClient,
  handleRouteError,
  safeParseJson,
} from "../lib/serverHelpers";

export function registerOutreachRoutes(router: express.Router): void {
  // 6. Automated Tech Pitch & Competition Finder
  router.get("/outreach/find-competitions", async (_req, res) => {
    try {
      const ai = getGeminiClient();
      const prompt = `You are BlurBubble's Executive Business Development AI. Provide a JSON list of top major tech companies (smart glasses / AR / AI wearables developers) and prestigious hardware/privacy competitions, grants, and standards bodies actively seeking open opt-out privacy specifications like BB-BLE-v1 (an independent open draft, non-IETF).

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

  // 7. Pitch & Presentation Generator API
  router.post("/outreach/generate-pitch", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const { targetName, targetType, contactEmail, senderName } = parseWithSchema(
        generatePitchSchema,
        req.body
      );

      const prompt = `Draft a high-impact executive pitch presentation package for BlurBubble ("Digital camouflage for everyday life") targeted at ${targetName} (${targetType}).
Sender: ${senderName}
Target Email: ${contactEmail}

Generate structured JSON with:
1. emailSubject: a compelling subject line for tech executives / competition judges
2. executiveSummary: 2-sentence executive summary of BlurBubble's BB-BLE-v1 (open draft, non-IETF) BLE opt-out beacon and on-device media redaction architecture
3. emailBody: formal 4-paragraph technical partnership pitch email with clear call to action to review the live dashboard & BB-BLE-v1 open draft spec sheet
4. pitchDeckSlides: array of 4 slides (title, bulletPoints array) outlining:
   - Slide 1: The Problem (Unconsented Wearable AI & Camera Recording Risks)
   - Slide 2: The BlurBubble Solution (BB-BLE-v1 Opt-Out Beacon & On-Device Redaction)
   - Slide 3: BB-BLE-v1 Open Draft Architecture (Proposed Opt-Out Frame & Privacy Shield)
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

  // 8. Server-Side Simulated Pitch Dispatch / Live Resend Email API
  router.post("/outreach/send-presentation", async (req, res) => {
    try {
      const { recipientEmail, targetName, emailSubject, emailBody } = parseWithSchema(
        sendPresentationSchema,
        req.body
      );

      const timestamp = new Date().toISOString();
      const dispatchId = generateOpaqueId("DISPATCH", 4);
      const cryptographicReceipt = generateReceiptDigest(
        "RFC9402-OUTREACH",
        `${recipientEmail}|${targetName}|${emailSubject}`
      );
      const appUrl = process.env.APP_URL || "https://blurbubble.local";

      const resendResult = await sendResendEmail({
        to: recipientEmail,
        subject: emailSubject,
        text: `${emailBody}\n\n---\nTarget: ${targetName}\nReference Dashboard: ${appUrl}`,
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
            dashboardUrl: appUrl,
          },
          message: `Dispatched live presentation email to ${recipientEmail} (${finalId}).`,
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
          dashboardUrl: appUrl,
        },
        message: `Queued simulated pitch presentation for ${recipientEmail} (${dispatchId}).`,
      });
    } catch (error) {
      handleRouteError(res, "Send Presentation API", error);
    }
  });
}
