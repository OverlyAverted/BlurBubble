import crypto from "node:crypto";
import express from "express";
import helmet from "helmet";
import { getResendConfig } from "./lib/resendClient";
import { createApiRateLimiter, RateLimiterOptions } from "./middleware/rateLimiter";
import { registerGeminiRoutes } from "./routes/geminiRoutes";
import { registerOutreachRoutes } from "./routes/outreachRoutes";
import { registerAutomationRoutes } from "./routes/automationRoutes";
import { registerVenueRoutes } from "./routes/venueRoutes";
import { registerTrustRoutes } from "./routes/trustRoutes";
import { registerTrustListRoutes } from "./routes/trustListRoutes";
import { registerDiscoveryRoutes } from "./routes/discoveryRoutes";
import { renderRobotsTxt, renderSitemapXml } from "./lib/seoMeta";

export interface ApiAppOptions {
  rateLimiter?: RateLimiterOptions;
}

export function generateCspNonce(): string {
  return crypto.randomBytes(16).toString("base64");
}

export function injectCspNonce(html: string, nonce: string): string {
  // Attach CSP nonce to inline script tags without modifying external module scripts
  return html.replace(/<script(?![^>]*\bsrc=)/gi, `<script nonce="${nonce}"`);
}

export function createApiApp(options: ApiAppOptions = {}): express.Express {
  const app = express();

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
    helmet({
      frameguard: useStandaloneCsp ? { action: "sameorigin" } : false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: useStandaloneCsp ? { policy: "same-origin" } : false,
      crossOriginResourcePolicy: useStandaloneCsp ? { policy: "same-origin" } : false,
      originAgentCluster: useStandaloneCsp,
      hsts: isProduction ? undefined : false,
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      contentSecurityPolicy: isProduction
        ? {
            useDefaults: false,
            directives: {
              defaultSrc: ["'self'"],
              baseUri: ["'self'"],
              objectSrc: ["'none'"],
              formAction: ["'self'"],
              ...(useStandaloneCsp ? { frameAncestors: ["'self'"] } : {}),
              scriptSrc: useStandaloneCsp
                ? [
                    "'self'",
                    (_req, res) => `'nonce-${String((res as express.Response).locals.cspNonce)}'`,
                    "'wasm-unsafe-eval'",
                    "https://maps.googleapis.com",
                  ]
                : ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", "https://maps.googleapis.com"],
              styleSrc: ["'self'", "'unsafe-inline'"],
              imgSrc: [
                "'self'",
                "data:",
                "blob:",
                "https://*.googleapis.com",
                "https://*.gstatic.com",
              ],
              fontSrc: ["'self'", "data:"],
              connectSrc: [
                "'self'",
                "blob:",
                "data:",
                "https://maps.googleapis.com",
                "https://*.googleapis.com",
              ],
              mediaSrc: ["'self'", "blob:", "mediastream:"],
              workerSrc: ["'self'", "blob:"],
              manifestSrc: ["'self'"],
            },
          }
        : false,
    })
  );

  // Explicit browser capability boundaries & Safari-safe WASM MIME headers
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

  // Scoped body limits: 8 MB only on optical frame upload; 256 KB everywhere else
  app.use("/api/gemini/analyze-frame", express.json({ limit: "8mb" }));
  app.use(express.json({ limit: "256kb" }));

  // Public health & capability status endpoint (exposes booleans only, never keys)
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
      timestamp: new Date().toISOString(),
    });
  });

  // Dynamic APP_URL-aware robots.txt and sitemap.xml (falls back cleanly to relative paths)
  app.get("/robots.txt", (_req, res) => {
    res.type("text/plain").send(renderRobotsTxt(process.env.APP_URL));
  });

  app.get("/sitemap.xml", (_req, res) => {
    res.type("application/xml").send(renderSitemapXml(process.env.APP_URL));
  });

  // Per-IP sliding window rate limiters for /api/* routes (stricter on AI, automation & email)
  const strictLimit = (maxRequests: number) =>
    createApiRateLimiter({
      windowMs: options.rateLimiter?.windowMs,
      maxRequests: options.rateLimiter?.maxRequests
        ? Math.min(options.rateLimiter.maxRequests, maxRequests)
        : maxRequests,
      maxEntries: options.rateLimiter?.maxEntries,
    });

  app.use("/api", createApiRateLimiter(options.rateLimiter));
  app.use("/api/gemini", strictLimit(20));
  app.use("/api/automation", strictLimit(10));
  app.use("/api/outreach/send-presentation", strictLimit(5));
  app.use("/api/venue/pilot-request", strictLimit(10));

  const apiRouter = express.Router();
  registerGeminiRoutes(apiRouter);
  registerOutreachRoutes(apiRouter);
  registerAutomationRoutes(apiRouter);
  registerVenueRoutes(apiRouter);
  registerTrustRoutes(apiRouter);
  registerDiscoveryRoutes(apiRouter);
  registerTrustListRoutes(app, apiRouter);
  app.use("/api", apiRouter);

  // Return JSON 404 for unknown API endpoints instead of falling through to SPA HTML
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  // Convert malformed/oversized JSON body-parser errors into clean JSON responses
  app.use(
    (
      err: { status?: number; type?: string },
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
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
