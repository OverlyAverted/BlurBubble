/**
 * Validates untrusted URLs before binding them to anchor href attributes.
 * Permits only explicit http: and https: schemes to prevent javascript:/data: injection.
 */
export function sanitizeHttpUrl(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '#';
  const trimmed = raw.trim();
  if (!trimmed) return '#';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '#';
  } catch {
    return '#';
  }
}
