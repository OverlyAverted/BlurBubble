import express from "express";

export const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;
export const DEFAULT_RATE_LIMIT_MAX_REQUESTS = 120;
export const DEFAULT_RATE_LIMIT_MAX_ENTRIES = 10_000;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimiterOptions {
  windowMs?: number;
  maxRequests?: number;
  maxEntries?: number;
}

export function createApiRateLimiter(options: RateLimiterOptions = {}): express.RequestHandler {
  const windowMs = options.windowMs ?? DEFAULT_RATE_LIMIT_WINDOW_MS;
  const maxRequests = options.maxRequests ?? DEFAULT_RATE_LIMIT_MAX_REQUESTS;
  const maxEntries = options.maxEntries ?? DEFAULT_RATE_LIMIT_MAX_ENTRIES;
  const rateLimitMap = new Map<string, RateLimitBucket>();

  setInterval(() => {
    const now = Date.now();
    for (const [ip, bucket] of rateLimitMap.entries()) {
      if (bucket.resetAt <= now) {
        rateLimitMap.delete(ip);
      }
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const existing = rateLimitMap.get(ip);

    if (!existing || existing.resetAt <= now) {
      if (!existing && rateLimitMap.size >= maxEntries) {
        // Evict the oldest bucket first so memory remains bounded under burst IP churn
        const oldestKey = rateLimitMap.keys().next().value;
        if (oldestKey !== undefined) {
          rateLimitMap.delete(oldestKey);
        }
      }
      rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (existing.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: `Rate limit exceeded. Please retry in ${retryAfterSec}s.`,
      });
    }

    existing.count += 1;
    return next();
  };
}
