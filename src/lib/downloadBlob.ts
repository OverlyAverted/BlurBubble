/**
 * Shared Browser Blob & Text Download Utility.
 * Replaces 19 duplicated createObjectURL / temporary anchor snippets across components.
 */

export function downloadBlob(blob: Blob, filename: string, revokeDelayMs = 1200): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (revokeDelayMs <= 0) {
    URL.revokeObjectURL(url);
  } else {
    window.setTimeout(() => URL.revokeObjectURL(url), revokeDelayMs);
  }
}

export function downloadText(
  content: string,
  filename: string,
  mimeType = 'text/plain;charset=utf-8'
): void {
  downloadBlob(new Blob([content], { type: mimeType }), filename);
}

export function downloadJson(data: unknown, filename: string, pretty = true): void {
  const serialized = pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
  downloadBlob(new Blob([serialized], { type: 'application/json' }), filename);
}
