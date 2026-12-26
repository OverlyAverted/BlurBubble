import fs from "node:fs";
import express from "express";
import path from "path";
import { createApiApp, injectCspNonce } from "./server/app";
import { applySeoOriginToHtml, tryServeGzippedAsset } from "./server/lib/seoMeta";
import { attachBeaconSignalingServer } from "./server/signalingServer";

async function startServer() {
  const app = createApiApp();
  const PORT = 3000;

  const isProduction = process.env.NODE_ENV === "production";
  const distPath = path.join(process.cwd(), "dist");
  const indexPath = path.join(distPath, "index.html");
  let hasDist = fs.existsSync(indexPath);

  if (!isProduction && process.env.DISABLE_HMR === "true" && !hasDist) {
    try {
      const { build } = await import("vite");
      console.log("Building compact preview bundle for HMR-disabled environment...");
      await build();
      hasDist = fs.existsSync(indexPath);
    } catch (err) {
      console.warn("Preview bundle build failed; falling back to Vite middleware.", err);
    }
  }

  const useDistBundle = isProduction || (process.env.DISABLE_HMR === "true" && hasDist);

  // Vite Middleware handling for local HMR dev, bundled dist/ for prod and HMR-disabled previews
  if (!useDistBundle) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const cachedIndexHtml =
      isProduction && fs.existsSync(indexPath)
        ? applySeoOriginToHtml(fs.readFileSync(indexPath, "utf8"), process.env.APP_URL)
        : "";
    if (!isProduction) {
      // Avoid 70+ background Workbox precache bursts on rate-limited dev preview proxies
      app.get("/sw.js", (_req, res) => {
        res.setHeader("Cache-Control", "no-store");
        res
          .type("application/javascript")
          .send(
            "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',()=>self.registration.unregister());"
          );
      });
    }
    app.use((req, res, next) => {
      if (tryServeGzippedAsset(req, res, distPath)) return;
      next();
    });
    app.use(
      express.static(distPath, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".wasm")) {
            res.setHeader("Content-Type", "application/wasm");
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          } else if (filePath.endsWith(".tflite")) {
            res.setHeader("Content-Type", "application/octet-stream");
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          } else if (
            filePath.includes(`${path.sep}assets${path.sep}`) &&
            /\.(?:js|css)$/.test(filePath)
          ) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          }
        },
      })
    );
    app.get("*", (_req, res) => {
      const htmlSource =
        cachedIndexHtml ||
        (fs.existsSync(indexPath)
          ? applySeoOriginToHtml(fs.readFileSync(indexPath, "utf8"), process.env.APP_URL)
          : "");
      if (htmlSource) {
        const nonce = typeof res.locals.cspNonce === "string" ? res.locals.cspNonce : "";
        const html = nonce ? injectCspNonce(htmlSource, nonce) : htmlSource;
        return res.type("html").send(html);
      }
      return res.sendFile(indexPath);
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`BlurBubble full-stack server active on port ${PORT}`);
  });
  const signaling = attachBeaconSignalingServer(server);

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}; shutting down BlurBubble server gracefully.`);
    signaling.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5_000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

startServer();
