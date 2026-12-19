import express from "express";
import { sendResendEmail } from "../lib/resendClient";
import {
  ApiError,
  clampNumber,
  clampSingleLine,
  clampText,
  generateOpaqueId,
  handleRouteError,
  isValidEmail,
} from "../lib/serverHelpers";

export function registerVenueRoutes(router: express.Router): void {
  // Commercial Venue Pilot & Hardware Batch RFQ Funnel
  router.post("/venue/pilot-request", async (req, res) => {
    try {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const venueName = clampSingleLine(body.venueName, "", 140);
      const sectorId = clampSingleLine(body.sectorId, "public_family", 64);
      const contactName = clampSingleLine(body.contactName, "", 120);
      const contactEmail = clampSingleLine(body.contactEmail, "", 160);
      const licenseTrack = clampSingleLine(body.licenseTrack, "commercial_pack", 64);
      const zoneSignerId = clampSingleLine(body.zoneSignerId, "LOCAL-ECDSA", 64);
      const notes = clampText(body.notes, "", 1200);

      const recommendedAnchors = clampNumber(body.recommendedAnchors, 1, 1, 1000);
      const floorAreaSqm = clampNumber(body.floorAreaSqm, 120, 20, 250000);
      const entryPoints = clampNumber(body.entryPoints, 1, 1, 100);
      const rangeMeters = clampNumber(body.rangeMeters, 12, 5, 50);
      const estimatedAnnualTotalUsd = clampNumber(body.estimatedAnnualTotalUsd, 0, 0, 5000000);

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
      const pilotRefId = generateOpaqueId("PILOT", 3);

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

      const resendResult = await sendResendEmail({
        to: contactEmail,
        subject: `BlurBubble Pilot Hardware RFQ [${pilotRefId}] — ${venueName}`,
        text: rfqSummary,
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
}
