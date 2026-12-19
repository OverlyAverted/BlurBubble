import { z } from 'zod';
import { CitizenState } from '../types';

const privacyLevelSchema = z.enum(['strict_blur', 'magic_removal', 'pixelate', 'emoji', 'none']);

const citizenBackupProfileSchema = z
  .object({
    anonymousId: z.string().trim().min(1),
    rangeMeters: z.number().finite(),
    registeredEntities: z.array(z.unknown()),
    privacyLevel: z.string().optional(),
  })
  .passthrough();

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

  const candidate = parsed as { exportedProfile?: unknown };
  const rawProfile =
    candidate.exportedProfile && typeof candidate.exportedProfile === 'object' && !Array.isArray(candidate.exportedProfile)
      ? candidate.exportedProfile
      : parsed;

  const validated = citizenBackupProfileSchema.safeParse(rawProfile);
  if (!validated.success) {
    throw new Error('Backup file is missing required CitizenState fields (anonymousId, rangeMeters, registeredEntities).');
  }

  const profile = validated.data as Partial<CitizenState> & { rangeMeters: number };
  const safeRange = Math.max(1, Math.min(100, Math.round(profile.rangeMeters)));
  const safeLevelParse = privacyLevelSchema.safeParse(profile.privacyLevel);
  const safeLevel: CitizenState['privacyLevel'] = safeLevelParse.success
    ? (safeLevelParse.data as CitizenState['privacyLevel'])
    : fallbackState.privacyLevel;

  return {
    ...fallbackState,
    ...profile,
    rangeMeters: safeRange,
    privacyLevel: safeLevel,
  };
}
