import { CitizenState } from '../types';

const VALID_PRIVACY_LEVELS = new Set(['strict_blur', 'magic_removal', 'pixelate', 'emoji', 'none']);

/**
 * Validates and safely extracts a CitizenState object from a decrypted profile backup JSON string.
 */
export function parseAndValidateCitizenBackup(decryptedJson: string, fallbackState: CitizenState): CitizenState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(decryptedJson);
  } catch {
    throw new Error('Decrypted backup payload is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Backup payload root must be a profile object.');
  }

  const candidate = parsed as Partial<CitizenState> & { exportedProfile?: Partial<CitizenState> };
  const profile =
    candidate.exportedProfile && typeof candidate.exportedProfile === 'object'
      ? candidate.exportedProfile
      : candidate;

  if (
    typeof profile.anonymousId !== 'string' ||
    !profile.anonymousId.trim() ||
    typeof profile.rangeMeters !== 'number' ||
    !Array.isArray(profile.registeredEntities)
  ) {
    throw new Error('Backup file is missing required CitizenState fields (anonymousId, rangeMeters, registeredEntities).');
  }

  const safeRange = Math.max(1, Math.min(100, Math.round(profile.rangeMeters)));
  const safeLevel = VALID_PRIVACY_LEVELS.has(String(profile.privacyLevel))
    ? (profile.privacyLevel as CitizenState['privacyLevel'])
    : fallbackState.privacyLevel;

  return {
    ...fallbackState,
    ...profile,
    rangeMeters: safeRange,
    privacyLevel: safeLevel,
  };
}
