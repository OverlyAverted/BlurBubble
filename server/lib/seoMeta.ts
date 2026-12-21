import type { Request, Response } from "express";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

export function normalizeAppOrigin(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "MY_APP_URL") return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function applySeoOriginToHtml(html: string, rawAppUrl?: string): string {
  const origin = normalizeAppOrigin(rawAppUrl);
  if (!origin) return html;

  let out = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${origin}/" />`
  );

  if (/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i.test(out)) {
    out = out.replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${origin}/" />`
    );
  } else {
    out = out.replace(
      /<meta\s+property="og:type"\s+content="website"\s*\/?>/i,
      `<meta property="og:type" content="website" />\n    <meta property="og:url" content="${origin}/" />`
    );
  }

  out = out.replace(
    /(<meta\s+property="og:image"\s+content=")\/([^"]*")/i,
    `$1${origin}/$2`
  );
  out = out.replace(
    /(<meta\s+name="twitter:image"\s+content=")\/([^"]*")/i,
    `$1${origin}/$2`
  );

  return out;
}

export function renderRobotsTxt(rawAppUrl?: string): string {
  const origin = normalizeAppOrigin(rawAppUrl);
  const sitemapLine = origin ? `${origin}/sitemap.xml` : "/sitemap.xml";
  return `User-agent: *\nAllow: /\nSitemap: ${sitemapLine}\n`;
}

export function renderSitemapXml(rawAppUrl?: string): string {
  const origin = normalizeAppOrigin(rawAppUrl);
  const homeUrl = origin ? `${origin}/` : "/";
  const privacyUrl = origin ? `${origin}/privacy.html` : "/privacy.html";
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    "  <url>",
    `    <loc>${homeUrl}</loc>`,
    "    <changefreq>weekly</changefreq>",
    "    <priority>1.0</priority>",
    "  </url>",
    "  <url>",
    `    <loc>${privacyUrl}</loc>`,
    "    <changefreq>monthly</changefreq>",
    "    <priority>0.5</priority>",
    "  </url>",
    "</urlset>",
    "",
  ].join("\n");
}

const COMPRESSIBLE_EXT_MIME: Readonly<Record<string, string>> = {
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".wasm": "application/wasm",
  ".tflite": "application/octet-stream",
};

export function tryServeGzippedAsset(req: Request, res: Response, distPath: string): boolean {
  if (req.method !== "GET") return false;
  if (req.headers.range) return false;
  const acceptEncoding = String(req.headers["accept-encoding"] || "");
  if (!/\bgzip\b/i.test(acceptEncoding)) return false;

  const decodedPath = (() => {
    try {
      return decodeURIComponent(req.path);
    } catch {
      return null;
    }
  })();
  if (!decodedPath || decodedPath.includes("\0")) return false;

  const ext = path.extname(decodedPath).toLowerCase();
  const contentType = COMPRESSIBLE_EXT_MIME[ext];
  if (!contentType) return false;

  const resolvedDist = path.resolve(distPath);
  const candidate = path.resolve(resolvedDist, `.${decodedPath}`);
  if (!candidate.startsWith(`${resolvedDist}${path.sep}`)) return false;

  let stat: fs.Stats;
  try {
    stat = fs.statSync(candidate);
  } catch {
    return false;
  }
  if (!stat.isFile() || stat.size < 1024) return false;

  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Encoding", "gzip");
  res.setHeader("Vary", "Accept-Encoding");
  if (ext === ".wasm" || ext === ".tflite") {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  }

  const fileStream = fs.createReadStream(candidate);
  const gzipStream = zlib.createGzip({ level: 6 });
  fileStream.on("error", () => {
    if (!res.headersSent) res.status(404).end();
    else res.destroy();
  });
  gzipStream.on("error", () => res.destroy());
  fileStream.pipe(gzipStream).pipe(res);
  return true;
}
