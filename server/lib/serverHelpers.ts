import crypto from "node:crypto";
import express from "express";
import { GoogleGenAI } from "@google/genai";

export const GEMINI_MODEL = "gemini-4-hydrogen";
export const MAX_IMAGE_BASE64_CHARS = 7_000_000; // ~5 MB decoded image ceiling

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function generateOpaqueId(prefix: string, byteLength = 4): string {
  const token = crypto.randomBytes(byteLength).toString("hex").toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${token}`;
}

export function generateReceiptDigest(prefix: string, payload: string): string {
  const digest = crypto
    .createHash("sha256")
    .update(`${prefix}|${Date.now()}|${payload}|${crypto.randomBytes(8).toString("hex")}`)
    .digest("hex")
    .slice(0, 24)
    .toUpperCase();
  return `${prefix}-${digest}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

export function parseImageDataUrl(raw: unknown): { mimeType: string; data: string } {
  if (typeof raw !== "string" || !raw.trim()) {
    throw new ApiError(400, "Missing image base64 data.");
  }
  if (raw.length > MAX_IMAGE_BASE64_CHARS) {
    throw new ApiError(413, "Image payload exceeds 5 MB limit.");
  }

  let mimeType = "image/jpeg";
  let cleanBase64 = raw.trim();
  const dataUrlMatch = cleanBase64.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i);
  if (dataUrlMatch) {
    mimeType =
      dataUrlMatch[1].toLowerCase() === "image/jpg" ? "image/jpeg" : dataUrlMatch[1].toLowerCase();
    cleanBase64 = dataUrlMatch[2];
  } else if (/^data:/i.test(cleanBase64)) {
    throw new ApiError(400, "Unsupported image MIME type. Use JPEG, PNG, or WebP.");
  }

  if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64) || cleanBase64.length < 16) {
    throw new ApiError(400, "Invalid base64 image encoding.");
  }

  return { mimeType, data: cleanBase64 };
}

export function safeParseJson<T>(rawText: string | undefined, context: string): T {
  if (!rawText || !rawText.trim()) {
    throw new ApiError(502, `Empty AI response received for ${context}.`);
  }
  const normalized = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");

  try {
    return JSON.parse(normalized) as T;
  } catch {
    throw new ApiError(502, `Malformed JSON response returned from AI model for ${context}.`);
  }
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(503, "GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

export function handleRouteError(res: express.Response, context: string, error: unknown) {
  if (error instanceof ApiError) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(`${context} error:`, error);
  return res.status(500).json({ error: `Failed while processing ${context}.` });
}
