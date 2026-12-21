import crypto from "node:crypto";
import express from "express";
import { z } from "zod";
import { parseWithSchema } from "../lib/schemas";

const c2paCosignSchema = z.object({
  mediaSha256Hex: z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F]{64}$/, "mediaSha256Hex must be a 64-character SHA-256 hex digest."),
  claimGenerator: z.string().trim().min(1).max(80).default("BlurBubble/2.6.0"),
  maskMode: z.string().trim().min(1).max(40).default("strict_blur"),
});

function getTrustCapabilities() {
  const certPem = process.env.C2PA_SIGNING_CERT_PEM?.trim();
  const keyPem = process.env.C2PA_SIGNING_KEY_PEM?.trim();
  return {
    caC2paConfigured: Boolean(certPem && keyPem),
    tsaConfigured: Boolean(process.env.RFC3161_TSA_URL?.trim()),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    healthMonitoringConfigured: Boolean(process.env.SENTRY_DSN?.trim()),
  };
}

export function registerTrustRoutes(router: express.Router): void {
  // Reports honest server-side trust, TSA, billing, and monitoring availability (booleans only)
  router.get("/trust/status", (_req, res) => {
    res.json({
      ok: true,
      ...getTrustCapabilities(),
      offlineFallback: "self_signed_es256",
      timestamp: new Date().toISOString(),
    });
  });

  // Accepts ONLY a SHA-256 media digest + minimal claim metadata (never raw images/videos)
  router.post("/trust/c2pa-cosign", (req, res) => {
    let parsed: z.infer<typeof c2paCosignSchema>;
    try {
      parsed = parseWithSchema(c2paCosignSchema, req.body);
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid C2PA co-sign request.",
      });
    }

    const certPem = process.env.C2PA_SIGNING_CERT_PEM?.trim();
    const keyPem = process.env.C2PA_SIGNING_KEY_PEM?.trim();
    if (!certPem || !keyPem) {
      return res.status(503).json({
        error:
          "CA-backed C2PA signing certificate is not configured on this server. Continue using offline self-signed ES256 provenance.",
        code: "CA_NOT_CONFIGURED",
        offlineFallback: "self_signed_es256",
      });
    }

    try {
      const normalizedHash = parsed.mediaSha256Hex.toLowerCase();
      const signedAt = new Date().toISOString();
      const canonicalClaim = JSON.stringify({
        action: "c2pa.redacted",
        claimGenerator: parsed.claimGenerator,
        maskMode: parsed.maskMode,
        mediaSha256Hex: normalizedHash,
        signedAt,
      });
      const signature = crypto.sign(
        "sha256",
        Buffer.from(canonicalClaim, "utf8"),
        keyPem.replace(/\\n/g, "\n")
      );
      const certSha256Hex = crypto
        .createHash("sha256")
        .update(certPem.replace(/\\n/g, "\n"))
        .digest("hex");

      return res.json({
        ok: true,
        trustModel: "server_ca_cosigned",
        signedAt,
        mediaSha256Hex: normalizedHash,
        certSha256Hex,
        signatureBase64: signature.toString("base64"),
        tsaConfigured: Boolean(process.env.RFC3161_TSA_URL?.trim()),
      });
    } catch (err) {
      console.error("[C2PA co-sign error]", err instanceof Error ? err.message : err);
      return res.status(500).json({
        error: "Server signing key could not sign the digest. Verify PEM configuration.",
      });
    }
  });

  // Commercial OEM billing readiness endpoint (never simulates real charges)
  router.get("/oem/billing-status", (_req, res) => {
    const { stripeConfigured } = getTrustCapabilities();
    res.json({
      ok: true,
      consumerTier: "FREE_GPLV3",
      commercialTier: "REQUEST_QUOTE",
      stripeConfigured,
      checkoutMode: stripeConfigured ? "STRIPE_SERVER_ENABLED" : "MANUAL_QUOTE_ONLY",
    });
  });
}
