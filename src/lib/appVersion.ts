/**
 * Single Source of Truth for BlurBubble Version Identifiers.
 * Import these constants everywhere instead of hardcoding version strings.
 */

export const APP_VERSION = '2.6.0' as const;
export const APP_VERSION_TAG = 'v2.6.0' as const;
export const APP_VERSION_SHORT = 'v2.6' as const;
export const APP_BUILD_LABEL = `BlurBubble Build ${APP_VERSION_TAG} (PWA & Native Container Compatible)` as const;
