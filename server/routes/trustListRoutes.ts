import crypto from "node:crypto";
import express from "express";
import { z } from "zod";
import { parseWithSchema } from "../lib/schemas";

export interface TrustListIssuerEntry {
  kid: string;
  label: string;
  domain: string;
  publicKeyJwk: crypto.JsonWebKey;
  status: "active" | "revoked";
  registeredAt: string;
  revokedAt?: string;
  revocationReason?: string;
}

export interface SignedTrustListDocument {
  schemaVersion: "1.0.0";
  protocolId: "BB-BLE-v1";
  trustModel: "env_configured_pilot_ca" | "pilot_ephemeral_self_signed";
  issuer: string;
  updatedAt: string;
  sequence: number;
  signingKeyId: string;
  rootPublicKeyJwk: crypto.JsonWebKey;
  issuers: TrustListIssuerEntry[];
  canonicalPayload: string;
  signatureBase64: string;
  disclaimer: string;
}

const registerVenueSchema = z.object({
  label: z.string().trim().min(2).max(100),
  domain: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, "Domain must be a valid hostname (e.g., venue.example.org)."),
  publicKeyJwk: z
    .object({
      kty: z.literal("EC"),
      crv: z.literal("P-256"),
      x: z.string().trim().min(40).max(60),
      y: z.string().trim().min(40).max(60),
      d: z.undefined().optional(),
    })
    .strict(),
});

const revokeSchema = z.object({
  kid: z.string().trim().min(4).max(80),
  reason: z.string().trim().min(2).max(160).default("Key rotation / operator revocation"),
});

const verifySchema = z.object({
  kid: z.string().trim().min(4).max(80).optional(),
  document: z
    .object({
      canonicalPayload: z.string().min(10).max(120_000),
      signatureBase64: z.string().min(16).max(1024),
      rootPublicKeyJwk: z.record(z.string(), z.unknown()),
    })
    .optional(),
});

const MAX_PILOT_ISSUERS = 200;

export function createTrustListState() {
  const envKeyPem = process.env.TRUST_LIST_SIGNING_KEY_PEM?.trim();
  let privateKey: crypto.KeyObject;
  let publicKey: crypto.KeyObject;
  let trustModel: SignedTrustListDocument["trustModel"] = "pilot_ephemeral_self_signed";

  if (envKeyPem) {
    privateKey = crypto.createPrivateKey(envKeyPem.replace(/\\n/g, "\n"));
    publicKey = crypto.createPublicKey(privateKey);
    trustModel = "env_configured_pilot_ca";
  } else {
    const generated = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
    privateKey = generated.privateKey;
    publicKey = generated.publicKey;
  }

  const rootPublicKeyJwk = publicKey.export({ format: "jwk" }) as crypto.JsonWebKey;
  const signingKeyId =
    "bb-pilot-" +
    crypto
      .createHash("sha256")
      .update(JSON.stringify({ kty: rootPublicKeyJwk.kty, crv: rootPublicKeyJwk.crv, x: rootPublicKeyJwk.x, y: rootPublicKeyJwk.y }))
      .digest("hex")
      .slice(0, 12);

  let sequence = 1;
  let updatedAt = new Date().toISOString();
  const issuers: TrustListIssuerEntry[] = [];

  const signCurrent = (): SignedTrustListDocument => {
    const canonicalPayload = JSON.stringify({
      schemaVersion: "1.0.0",
      protocolId: "BB-BLE-v1",
      trustModel,
      issuer: "blurbubble-pilot-registry",
      updatedAt,
      sequence,
      signingKeyId,
      issuers,
    });
    const sig = crypto.sign("sha256", Buffer.from(canonicalPayload, "utf8"), {
      key: privateKey,
      dsaEncoding: "ieee-p1363",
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
      disclaimer:
        trustModel === "env_configured_pilot_ca"
          ? "Signed with server-configured pilot CA key. Commercial C2PA Trust List enrollment still requires an accredited CA."
          : "Signed with an ephemeral in-memory pilot key (no private key committed). Configure TRUST_LIST_SIGNING_KEY_PEM or enroll a commercial CA root for production.",
    };
  };

  const registerIssuer = (parsed: z.infer<typeof registerVenueSchema>): TrustListIssuerEntry => {
    if (issuers.length >= MAX_PILOT_ISSUERS) {
      throw new Error("Pilot registry capacity reached (200 issuers).");
    }
    // Double-check no private coordinate 'd' sneaks in
    const jwk: crypto.JsonWebKey = {
      kty: parsed.publicKeyJwk.kty,
      crv: parsed.publicKeyJwk.crv,
      x: parsed.publicKeyJwk.x,
      y: parsed.publicKeyJwk.y,
    };
    const keyObj = crypto.createPublicKey({ key: jwk, format: "jwk" });
    const thumb = crypto
      .createHash("sha256")
      .update(keyObj.export({ type: "spki", format: "der" }))
      .digest("hex")
      .slice(0, 16);
    const kid = `bb-venue-${thumb}`;
    const existing = issuers.find((item) => item.kid === kid);
    if (existing) {
      return existing;
    }
    const entry: TrustListIssuerEntry = {
      kid,
      label: parsed.label,
      domain: parsed.domain.toLowerCase(),
      publicKeyJwk: jwk,
      status: "active",
      registeredAt: new Date().toISOString(),
    };
    issuers.push(entry);
    sequence += 1;
    updatedAt = new Date().toISOString();
    return entry;
  };

  const revokeIssuer = (kid: string, reason: string): TrustListIssuerEntry | null => {
    const target = issuers.find((item) => item.kid === kid);
    if (!target) return null;
    target.status = "revoked";
    target.revokedAt = new Date().toISOString();
    target.revocationReason = reason;
    sequence += 1;
    updatedAt = new Date().toISOString();
    return target;
  };

  const verifyDocument = (doc: {
    canonicalPayload: string;
    signatureBase64: string;
    rootPublicKeyJwk: crypto.JsonWebKey;
  }): boolean => {
    try {
      const pubKey = crypto.createPublicKey({ key: doc.rootPublicKeyJwk, format: "jwk" });
      return crypto.verify(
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
    getIssuer: (kid: string) => issuers.find((item) => item.kid === kid) ?? null,
  };
}

export function registerTrustListRoutes(
  app: express.Express,
  apiRouter: express.Router
): void {
  const state = createTrustListState();

  // Standard well-known discovery path for OEMs, verifiers, and pilot venue wallets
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
        jwt_vp: { alg_values_supported: ["ES256"] },
      },
      signing_key_id: state.signingKeyId,
      trust_model: state.trustModel,
      status: "pilot_open_draft",
    });
  });

  apiRouter.post("/trust-list/register-venue", (req, res) => {
    let parsed: z.infer<typeof registerVenueSchema>;
    try {
      parsed = parseWithSchema(registerVenueSchema, req.body);
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid venue issuer payload.",
      });
    }
    try {
      const entry = state.registerIssuer(parsed);
      return res.status(201).json({
        ok: true,
        entry,
        trustList: state.signCurrent(),
      });
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : "Unable to register pilot issuer.",
      });
    }
  });

  apiRouter.post("/trust-list/revoke", (req, res) => {
    let parsed: z.infer<typeof revokeSchema>;
    try {
      parsed = parseWithSchema(revokeSchema, req.body);
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid revocation request.",
      });
    }
    const revoked = state.revokeIssuer(parsed.kid, parsed.reason);
    if (!revoked) {
      return res.status(404).json({ error: "Issuer kid not found in pilot trust list." });
    }
    return res.json({
      ok: true,
      entry: revoked,
      trustList: state.signCurrent(),
    });
  });

  apiRouter.post("/trust-list/verify", (req, res) => {
    let parsed: z.infer<typeof verifySchema>;
    try {
      parsed = parseWithSchema(verifySchema, req.body ?? {});
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid verification payload.",
      });
    }
    const doc = parsed.document
      ? {
          canonicalPayload: parsed.document.canonicalPayload,
          signatureBase64: parsed.document.signatureBase64,
          rootPublicKeyJwk: parsed.document.rootPublicKeyJwk as crypto.JsonWebKey,
        }
      : state.signCurrent();
    const signatureValid = state.verifyDocument(doc);
    const issuerEntry = parsed.kid ? state.getIssuer(parsed.kid) : null;
    const issuerStatus = parsed.kid ? (issuerEntry?.status ?? "unknown") : "not_checked";
    res.json({
      ok: true,
      signatureValid,
      issuerStatus,
      trusted: signatureValid && (parsed.kid ? issuerStatus === "active" : true),
      signingKeyId: state.signingKeyId,
      trustModel: state.trustModel,
    });
  });
}
