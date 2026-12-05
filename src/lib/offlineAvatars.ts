/**
 * Self-contained offline SVG portrait avatars (zero external CDN requests).
 */

function makeSvgAvatar(bgA: string, bgB: string, accent: string, label: string, shieldBadge: boolean): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgA}"/>
      <stop offset="100%" stop-color="${bgB}"/>
    </linearGradient>
  </defs>
  <rect width="120" height="120" rx="24" fill="url(#bg)"/>
  <circle cx="60" cy="46" r="20" fill="${accent}" fill-opacity="0.22" stroke="${accent}" stroke-width="2.5"/>
  <path d="M24 106c4-22 18-32 36-32s32 10 36 32" fill="${accent}" fill-opacity="0.18" stroke="${accent}" stroke-width="2.5" stroke-linecap="round"/>
  ${shieldBadge ? `<circle cx="94" cy="26" r="11" fill="#020617" stroke="${accent}" stroke-width="2"/><path d="M90 26l3 3 5-6" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
  <text x="60" y="52" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, monospace" font-size="14" font-weight="700" fill="#f8fafc">${label}</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const AVATAR_CITIZEN_PRIMARY = makeSvgAvatar('#0f172a', '#064e3b', '#34d399', 'P', true);
export const AVATAR_CHILD_GUARD = makeSvgAvatar('#0f172a', '#164e63', '#22d3ee', 'L', true);
export const AVATAR_GUARDIAN_FEMALE = makeSvgAvatar('#0f172a', '#312e81', '#818cf8', 'F', true);
export const AVATAR_GUARDIAN_MALE = makeSvgAvatar('#0f172a', '#1e293b', '#38bdf8', 'M', true);
export const AVATAR_CHILD_ALT = makeSvgAvatar('#0f172a', '#065f46', '#6ee7b7', 'C', true);
