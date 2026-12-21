import fs from "node:fs";
import express from "express";
import path from "path";
import { createApiApp, injectCspNonce } from "./server/app";
import { applySeoOriginToHtml, tryServeGzippedAsset } from "./server/lib/seoMeta";
import { attachBeaconSignalingServer } from "./server/signalingServer";

async function startServer() {
  const app = createApiApp();
  const PORT = 3000;

  // Vite Middleware handling for dev and prod
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    const indexPath = path.join(distPath, "index.html");
    const cachedIndexHtml = fs.existsSync(indexPath)
      ? applySeoOriginToHtml(fs.readFileSync(indexPath, "utf8"), process.env.APP_URL)
      : "";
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
          }
        },
      })
    );
    app.get("*", (_req, res) => {
      if (cachedIndexHtml) {
        const nonce = typeof res.locals.cspNonce === "string" ? res.locals.cspNonce : "";
        const html = nonce ? injectCspNonce(cachedIndexHtml, nonce) : cachedIndexHtml;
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
