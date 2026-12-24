import dns from "node:dns/promises";
import net from "node:net";
import type { Router, Request, Response } from "express";
import { z } from "zod";

const inspectUrlSchema = z.object({
  url: z.string().trim().min(8).max(2048),
});

const searxngSearchSchema = z.object({
  query: z.string().trim().min(2).max(200),
  instanceUrl: z.string().trim().min(8).max(512).optional(),
});

const WALLED_GARDEN_PLATFORMS: Array<{ hostSuffix: string; label: string; reportUrl: string }> = [
  { hostSuffix: "instagram.com", label: "Instagram (Meta)", reportUrl: "https://help.instagram.com/contact/504521742987441" },
  { hostSuffix: "facebook.com", label: "Facebook (Meta)", reportUrl: "https://www.facebook.com/help/contact/144059062408922" },
  { hostSuffix: "tiktok.com", label: "TikTok", reportUrl: "https://www.tiktok.com/legal/report/privacy" },
  { hostSuffix: "youtube.com", label: "YouTube (Google)", reportUrl: "https://support.google.com/youtube/answer/2801895" },
  { hostSuffix: "youtu.be", label: "YouTube (Google)", reportUrl: "https://support.google.com/youtube/answer/2801895" },
  { hostSuffix: "x.com", label: "X / Twitter", reportUrl: "https://help.x.com/en/forms/safety-and-sensitive-content/private-information" },
  { hostSuffix: "twitter.com", label: "X / Twitter", reportUrl: "https://help.x.com/en/forms/safety-and-sensitive-content/private-information" },
  { hostSuffix: "snapchat.com", label: "Snapchat", reportUrl: "https://help.snapchat.com/hc/en-us/requests/new" },
  { hostSuffix: "reddit.com", label: "Reddit", reportUrl: "https://support.reddithelp.com/hc/en-us/requests/new" },
];

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateIp(address: string): boolean {
  const family = net.isIP(address);
  if (family === 4) return isPrivateIpv4(address);
  if (family === 6) {
    const lower = address.toLowerCase();
    if (lower === "::1" || lower === "::") return true;
    if (lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80")) return true;
    if (lower.startsWith("::ffff:")) {
      const mapped = lower.slice(7);
      if (net.isIPv4(mapped)) return isPrivateIpv4(mapped);
    }
    return false;
  }
  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<{ parsed: URL } | { error: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { error: "Please enter a valid http:// or https:// URL." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { error: "Only public http:// and https:// URLs can be inspected." };
  }

  if (parsed.username || parsed.password) {
    return { error: "URLs containing embedded credentials are not permitted." };
  }

  if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
    return { error: "Only standard web ports (80 or 443) are permitted." };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal"
  ) {
    return { error: "Private or local network addresses cannot be inspected." };
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      return { error: "Private or loopback IP addresses cannot be inspected." };
    }
    return { parsed };
  }

  try {
    const resolved = await dns.lookup(host, { all: true, verbatim: true });
    if (resolved.length === 0) {
      return { error: "Unable to resolve domain name." };
    }
    for (const entry of resolved) {
      if (isPrivateIp(entry.address)) {
        return { error: "Domain resolves to a non-public IP address and was blocked." };
      }
    }
  } catch {
    return { error: "Unable to verify public DNS records for that URL." };
  }

  return { parsed };
}

function findWalledGarden(hostname: string) {
  const lower = hostname.toLowerCase();
  return WALLED_GARDEN_PLATFORMS.find(
    (p) => lower === p.hostSuffix || lower.endsWith(`.${p.hostSuffix}`)
  );
}

function decodeBasicEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function extractSafeMeta(html: string): { title: string | null; description: string | null } {
  const titleMatch = html.match(/<title[^>]*>([^<]{1,300})<\/title>/i);
  const ogTitleMatch = html.match(
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']{1,300})["']/i
  );
  const descMatch = html.match(
    /<meta[^>]+(?:name=["']description["']|property=["']og:description["'])[^>]+content=["']([^"']{1,400})["']/i
  );
  const rawTitle = ogTitleMatch?.[1] || titleMatch?.[1] || null;
  const rawDesc = descMatch?.[1] || null;
  return {
    title: rawTitle ? decodeBasicEntities(rawTitle).slice(0, 180) : null,
    description: rawDesc ? decodeBasicEntities(rawDesc).slice(0, 280) : null,
  };
}

export function registerDiscoveryRoutes(router: Router): void {
  router.get("/discovery/status", (_req: Request, res: Response) => {
    const searchApiConfigured = Boolean(process.env.WEB_SEARCH_API_KEY?.trim());
    const searxngConfigured = Boolean(process.env.SEARXNG_BASE_URL?.trim());
    res.json({
      ok: true,
      urlInspectionAvailable: true,
      localPerceptualMatchAvailable: true,
      searchApiConfigured,
      searxngConfigured,
      walledGardenScrapingEnabled: false,
      note: searxngConfigured
        ? "Self-hosted SearXNG open meta-search relay is configured."
        : searchApiConfigured
          ? "Public search indexing key is configured."
          : "No external web search key configured; paste a self-hosted SearXNG URL, inspect public URLs directly, match frames locally, or draft takedown notices.",
    });
  });

  router.post("/discovery/searxng-search", async (req: Request, res: Response) => {
    const parsedBody = searxngSearchSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ ok: false, error: "Provide a search query (2-200 characters)." });
      return;
    }

    const baseRaw = (parsedBody.data.instanceUrl || process.env.SEARXNG_BASE_URL || "").trim();
    if (!baseRaw) {
      res.status(503).json({
        ok: false,
        error: "No SearXNG instance configured. Enter your public self-hosted SearXNG URL or set SEARXNG_BASE_URL on the server.",
      });
      return;
    }

    let searchUrl: URL;
    try {
      const normalizedBase = new URL(baseRaw);
      if (normalizedBase.protocol !== "https:") {
        res.status(400).json({ ok: false, error: "SearXNG relay requires an https:// public instance URL." });
        return;
      }
      searchUrl = new URL("/search", normalizedBase.origin);
      searchUrl.searchParams.set("q", parsedBody.data.query);
      searchUrl.searchParams.set("format", "json");
      searchUrl.searchParams.set("safesearch", "1");
    } catch {
      res.status(400).json({ ok: false, error: "Invalid SearXNG instance URL." });
      return;
    }

    const check = await assertSafePublicUrl(searchUrl.toString());
    if ("error" in check) {
      res.status(400).json({ ok: false, error: check.error });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const upstream = await fetch(check.parsed.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "BlurBubblePrivacyCheck/1.0 (+searxng-json-relay)",
          Accept: "application/json",
        },
      });

      if (!upstream.ok) {
        res.status(502).json({
          ok: false,
          error: `SearXNG instance responded with HTTP ${upstream.status}. Ensure JSON output is enabled on that instance.`,
        });
        return;
      }

      const reader = upstream.body?.getReader();
      if (!reader) {
        res.status(502).json({ ok: false, error: "Empty response from SearXNG instance." });
        return;
      }
      const chunks: Uint8Array[] = [];
      let total = 0;
      const MAX_BYTES = 65_536;
      while (total < MAX_BYTES) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        chunks.push(value);
        total += value.byteLength;
      }
      await reader.cancel().catch(() => {});

      const parsedJson = JSON.parse(new TextDecoder().decode(Buffer.concat(chunks))) as {
        results?: Array<{ title?: unknown; url?: unknown; content?: unknown; engine?: unknown }>;
      };
      const rawResults = Array.isArray(parsedJson.results) ? parsedJson.results : [];
      const results = rawResults
        .slice(0, 12)
        .map((item) => {
          const rawUrl = typeof item.url === "string" ? item.url.trim() : "";
          let safeUrl = "";
          try {
            const u = new URL(rawUrl);
            if (u.protocol === "https:" || u.protocol === "http:") safeUrl = u.toString();
          } catch {
            safeUrl = "";
          }
          if (!safeUrl) return null;
          return {
            title: String(item.title ?? safeUrl).replace(/\s+/g, " ").trim().slice(0, 140),
            url: safeUrl,
            snippet: String(item.content ?? "").replace(/\s+/g, " ").trim().slice(0, 220),
            engine: String(item.engine ?? "searxng").slice(0, 40),
          };
        })
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

      res.json({
        ok: true,
        query: parsedBody.data.query,
        instanceOrigin: check.parsed.origin,
        results,
        checkedAt: new Date().toISOString(),
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: "Unable to fetch JSON results from that SearXNG instance within 5 seconds.",
      });
    } finally {
      clearTimeout(timeout);
    }
  });

  router.post("/discovery/inspect-url", async (req: Request, res: Response) => {
    const parsedBody = inspectUrlSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ ok: false, error: "Invalid URL request body." });
      return;
    }

    const check = await assertSafePublicUrl(parsedBody.data.url);
    if ("error" in check) {
      res.status(400).json({ ok: false, error: check.error });
      return;
    }

    const target = check.parsed;
    const platform = findWalledGarden(target.hostname);
    if (platform) {
      res.json({
        ok: true,
        url: target.toString(),
        hostname: target.hostname,
        sourceType: "walled_garden_manual",
        platformLabel: platform.label,
        officialReportUrl: platform.reportUrl,
        title: null,
        description: null,
        httpStatus: null,
        message: `${platform.label} restricts automated scraping. Use the official privacy reporting form or create a takedown packet below.`,
        checkedAt: new Date().toISOString(),
      });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const upstream = await fetch(target.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "BlurBubblePrivacyCheck/1.0 (+public-url-check)",
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
        },
      });

      const contentType = upstream.headers.get("content-type") || "";
      let title: string | null = null;
      let description: string | null = null;

      if (upstream.status >= 200 && upstream.status < 300 && contentType.includes("text/html")) {
        const reader = upstream.body?.getReader();
        if (reader) {
          const chunks: Uint8Array[] = [];
          let total = 0;
          const MAX_BYTES = 65_536;
          while (total < MAX_BYTES) {
            const { done, value } = await reader.read();
            if (done || !value) break;
            chunks.push(value);
            total += value.byteLength;
          }
          await reader.cancel().catch(() => {});
          const html = new TextDecoder().decode(Buffer.concat(chunks));
          const meta = extractSafeMeta(html);
          title = meta.title;
          description = meta.description;
        }
      }

      res.json({
        ok: true,
        url: target.toString(),
        hostname: target.hostname,
        sourceType: upstream.status >= 300 && upstream.status < 400 ? "public_redirect" : "public_metadata",
        platformLabel: target.hostname,
        officialReportUrl: null,
        title,
        description,
        httpStatus: upstream.status,
        message:
          upstream.status >= 300 && upstream.status < 400
            ? `URL responded with redirect status ${upstream.status}. Open manually in a browser before submitting a takedown.`
            : `Fetched public page headers safely (HTTP ${upstream.status}). No scraping or account bypass performed.`,
        checkedAt: new Date().toISOString(),
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: "Could not reach that public URL within the 5-second timeout. You can still log it as a manual takedown case.",
      });
    } finally {
      clearTimeout(timeout);
    }
  });
}
