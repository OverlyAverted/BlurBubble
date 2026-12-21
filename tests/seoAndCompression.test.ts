import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import zlib from "node:zlib";
import express from "express";
import { createApiApp } from "../server/app";
import {
  applySeoOriginToHtml,
  normalizeAppOrigin,
  renderRobotsTxt,
  renderSitemapXml,
  tryServeGzippedAsset,
} from "../server/lib/seoMeta";

function request(
  server: http.Server,
  reqPath: string,
  headers: Record<string, string> = {}
): Promise<{ status: number; headers: http.IncomingHttpHeaders; raw: Buffer }> {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    if (!addr || typeof addr === "string") {
      return reject(new Error("Server not listening on TCP port"));
    }
    const req = http.request(
      { hostname: "127.0.0.1", port: addr.port, path: reqPath, method: "GET", headers },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
        res.on("end", () =>
          resolve({ status: res.statusCode || 0, headers: res.headers, raw: Buffer.concat(chunks) })
        );
      }
    );
    req.on("error", reject);
    req.end();
  });
}

describe("seoMeta helpers", () => {
  it("normalizes valid HTTP(S) origins and strips paths/trailing slashes", () => {
    assert.equal(normalizeAppOrigin("https://blurbubble.org/"), "https://blurbubble.org");
    assert.equal(normalizeAppOrigin("https://blurbubble.org/app?foo=1"), "https://blurbubble.org");
    assert.equal(normalizeAppOrigin("http://localhost:3000/test"), "http://localhost:3000");
  });

  it("rejects empty, placeholder, non-HTTP, and malformed APP_URL values", () => {
    assert.equal(normalizeAppOrigin(undefined), null);
    assert.equal(normalizeAppOrigin(""), null);
    assert.equal(normalizeAppOrigin("   "), null);
    assert.equal(normalizeAppOrigin("MY_APP_URL"), null);
    assert.equal(normalizeAppOrigin("ftp://blurbubble.org"), null);
    assert.equal(normalizeAppOrigin("not-a-url"), null);
  });

  it("injects canonical, og:url, og:image, and twitter:image when APP_URL is valid", () => {
    const html = [
      "<html><head>",
      '<link rel="canonical" href="/" />',
      '<meta property="og:type" content="website" />',
      '<meta property="og:image" content="/og-banner-dark.jpg" />',
      '<meta name="twitter:image" content="/og-banner-dark.jpg" />',
      "</head><body></body></html>",
    ].join("\n");

    const updated = applySeoOriginToHtml(html, "https://blurbubble.example/prefix");
    assert.match(updated, /<link rel="canonical" href="https:\/\/blurbubble\.example\/" \/>/);
    assert.match(updated, /<meta property="og:url" content="https:\/\/blurbubble\.example\/" \/>/);
    assert.match(updated, /<meta property="og:image" content="https:\/\/blurbubble\.example\/og-banner-dark\.jpg" \/>/);
    assert.match(updated, /<meta name="twitter:image" content="https:\/\/blurbubble\.example\/og-banner-dark\.jpg" \/>/);

    // Invalid APP_URL leaves HTML untouched
    assert.equal(applySeoOriginToHtml(html, "MY_APP_URL"), html);
  });

  it("replaces an existing og:url tag without duplicating it", () => {
    const html = '<meta property="og:url" content="https://old.example/" />';
    const updated = applySeoOriginToHtml(html, "https://new.example/");
    assert.equal(updated, '<meta property="og:url" content="https://new.example/" />');
  });

  it("renders robots.txt and sitemap.xml with absolute origin or relative fallback", () => {
    assert.equal(renderRobotsTxt("https://blurbubble.org/"), "User-agent: *\nAllow: /\nSitemap: https://blurbubble.org/sitemap.xml\n");
    assert.equal(renderRobotsTxt(undefined), "User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n");

    const absMap = renderSitemapXml("https://blurbubble.org/");
    assert.match(absMap, /<loc>https:\/\/blurbubble\.org\/<\/loc>/);
    assert.match(absMap, /<loc>https:\/\/blurbubble\.org\/privacy\.html<\/loc>/);

    const relMap = renderSitemapXml("MY_APP_URL");
    assert.match(relMap, /<loc>\/<\/loc>/);
    assert.match(relMap, /<loc>\/privacy\.html<\/loc>/);
  });
});

describe("dynamic SEO routes and gzip asset serving", () => {
  const savedAppUrl = process.env.APP_URL;
  let apiServer: http.Server;
  let assetServer: http.Server;
  let tmpDist: string;

  const largeJsPayload = `export const blurBubbleTest = "${"A".repeat(2048)}";\n`;
  const largeWasmPayload = Buffer.alloc(2048, 0x42);

  before(async () => {
    tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), "bb-seo-dist-"));
    fs.writeFileSync(path.join(tmpDist, "app.js"), largeJsPayload, "utf8");
    fs.writeFileSync(path.join(tmpDist, "tiny.js"), "export const x=1;", "utf8");
    fs.writeFileSync(path.join(tmpDist, "vision_wasm_internal.wasm"), largeWasmPayload);

    const apiApp = createApiApp();
    apiServer = http.createServer(apiApp);
    await new Promise<void>((resolve) => apiServer.listen(0, "127.0.0.1", resolve));

    const assetApp = express();
    assetApp.use((req, res, next) => {
      if (tryServeGzippedAsset(req, res, tmpDist)) return;
      next();
    });
    assetApp.use((_req, res) => res.status(204).end());
    assetServer = http.createServer(assetApp);
    await new Promise<void>((resolve) => assetServer.listen(0, "127.0.0.1", resolve));
  });

  after(async () => {
    if (savedAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = savedAppUrl;
    await new Promise<void>((resolve) => apiServer.close(() => resolve()));
    await new Promise<void>((resolve) => assetServer.close(() => resolve()));
    fs.rmSync(tmpDist, { recursive: true, force: true });
  });

  it("serves dynamic /robots.txt and /sitemap.xml reflecting APP_URL", async () => {
    delete process.env.APP_URL;
    const relRobots = await request(apiServer, "/robots.txt");
    assert.equal(relRobots.status, 200);
    assert.match(String(relRobots.headers["content-type"]), /text\/plain/);
    assert.match(relRobots.raw.toString("utf8"), /Sitemap: \/sitemap\.xml/);

    process.env.APP_URL = "https://launch.blurbubble.org/";
    const absRobots = await request(apiServer, "/robots.txt");
    assert.equal(absRobots.status, 200);
    assert.match(absRobots.raw.toString("utf8"), /Sitemap: https:\/\/launch\.blurbubble\.org\/sitemap\.xml/);

    const absSitemap = await request(apiServer, "/sitemap.xml");
    assert.equal(absSitemap.status, 200);
    assert.match(String(absSitemap.headers["content-type"]), /xml/);
    assert.match(absSitemap.raw.toString("utf8"), /<loc>https:\/\/launch\.blurbubble\.org\/<\/loc>/);
  });

  it("gzips JS and WASM assets over 1 KB with proper headers and round-trip integrity", async () => {
    const jsRes = await request(assetServer, "/app.js", { "Accept-Encoding": "gzip, br" });
    assert.equal(jsRes.status, 200);
    assert.equal(jsRes.headers["content-encoding"], "gzip");
    assert.equal(jsRes.headers.vary, "Accept-Encoding");
    assert.match(String(jsRes.headers["content-type"]), /application\/javascript/);
    assert.equal(zlib.gunzipSync(jsRes.raw).toString("utf8"), largeJsPayload);

    const wasmRes = await request(assetServer, "/vision_wasm_internal.wasm", { "Accept-Encoding": "gzip" });
    assert.equal(wasmRes.status, 200);
    assert.equal(wasmRes.headers["content-encoding"], "gzip");
    assert.equal(wasmRes.headers["content-type"], "application/wasm");
    assert.equal(wasmRes.headers["cache-control"], "public, max-age=31536000, immutable");
    assert.deepEqual(zlib.gunzipSync(wasmRes.raw), largeWasmPayload);
  });

  it("skips gzip for tiny files, Range requests, clients without gzip, and path traversal", async () => {
    const tinyRes = await request(assetServer, "/tiny.js", { "Accept-Encoding": "gzip" });
    assert.equal(tinyRes.status, 204);

    const rangeRes = await request(assetServer, "/app.js", { "Accept-Encoding": "gzip", Range: "bytes=0-100" });
    assert.equal(rangeRes.status, 204);

    const noGzipRes = await request(assetServer, "/app.js", { "Accept-Encoding": "identity" });
    assert.equal(noGzipRes.status, 204);

    const traversalRes = await request(assetServer, "/%2e%2e/package.json", { "Accept-Encoding": "gzip" });
    assert.equal(traversalRes.status, 204);
  });
});
