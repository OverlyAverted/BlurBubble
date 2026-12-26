import express from "express";
import { sendResendEmail } from "../lib/resendClient";
import { parseWithSchema, venuePilotSchema } from "../lib/schemas";
import {
  generateOpaqueId,
  handleRouteError,
} from "../lib/serverHelpers";

export function registerVenueRoutes(router: express.Router): void {
  // Commercial Venue Pilot & Hardware Batch RFQ Funnel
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
        estimatedAnnualTotalUsd,
      } = parseWithSchema(venuePilotSchema, req.body);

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
        `- **Signal Perimeter:** ${rangeMeters}m (BB-BLE-v1 Open Draft BLE 0xFE69 / 0xFD70)`,
        `- **Recommended Anchor Batch:** ${recommendedAnchors} beacon node(s)`,
        `- **Estimated Year-1 Total:** $${estimatedAnnualTotalUsd.toLocaleString()}`,
        `- **Requested At:** ${timestamp}`,
        ``,
        `## Deployment Notes`,
        notes || "Standard doorway Safe-Zone placard & pre-flashed BB-BLE-v1 anchor pack.",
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
