import { ApiError, isValidEmail } from "./serverHelpers";

export interface SendResendEmailInput {
  to: string;
  subject: string;
  text: string;
}

export interface SendResendEmailResult {
  sent: true;
  id?: string;
}

function sanitizeHeaderLine(value: string, maxLen = 250): string {
  return value.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim().slice(0, maxLen);
}

/**
 * Returns configured Resend credentials when both key and valid sender address are present.
 */
export function getResendConfig(): { apiKey: string; fromEmail: string } | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.OUTREACH_FROM_EMAIL?.trim();
  if (!apiKey || !fromEmail || !isValidEmail(fromEmail)) {
    return null;
  }
  return { apiKey, fromEmail };
}

/**
 * Dispatches a transactional plaintext email via Resend HTTPS API.
 * Returns null when Resend is not configured so callers can fall back to local simulation.
 */
export async function sendResendEmail(
  input: SendResendEmailInput
): Promise<SendResendEmailResult | null> {
  const config = getResendConfig();
  if (!config) return null;

  if (!isValidEmail(input.to)) {
    throw new ApiError(400, "Recipient email address format is invalid.");
  }

  const resendRes = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.fromEmail,
      to: [input.to],
      subject: sanitizeHeaderLine(input.subject, 250),
      text: input.text,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  const resendPayload = (await resendRes.json().catch(() => ({}))) as {
    id?: string;
    message?: string;
  };

  if (!resendRes.ok) {
    throw new ApiError(
      502,
      resendPayload?.message || `Email provider rejected request (${resendRes.status}).`
    );
  }

  return { sent: true, id: resendPayload.id };
}
