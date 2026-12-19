import { decodeCredentialIdToBuffer, isRealWebAuthnCredential } from './appLockCrypto';

/**
 * Hardware-Backed WebAuthn Passkey Lock Helpers
 *
 * Uses platform authenticators (Touch ID, Face ID, Windows Hello, Android
 * Biometrics, or hardware security keys) strictly locally to verify presence
 * before unlocking BlurBubble. Always degrades cleanly to PBKDF2 PIN unlock.
 */

export interface PasskeyRegistrationResult {
  credentialId: string;
  relyingParty: string;
  enrolledAt: string;
}

function bufferToBase64Url(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function isPasskeySupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.credentials?.create === 'function' &&
    typeof navigator.credentials?.get === 'function'
  );
}

export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!isPasskeySupported()) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export async function registerPasskeyLock(userLabel = 'BlurBubble Citizen'): Promise<PasskeyRegistrationResult> {
  if (!isPasskeySupported()) {
    throw new Error('WebAuthn passkeys are not supported in this browser or context.');
  }

  const challenge = new Uint8Array(32);
  crypto.getRandomValues(challenge);
  const userId = new Uint8Array(16);
  crypto.getRandomValues(userId);
  const rpId = window.location.hostname || 'localhost';

  const created = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: 'BlurBubble Privacy Shield', id: rpId },
      user: {
        id: userId,
        name: userLabel.slice(0, 64),
        displayName: userLabel.slice(0, 64),
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 }, // ES256
        { type: 'public-key', alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: 'preferred',
        userVerification: 'preferred',
      },
      timeout: 60_000,
    },
  });

  if (!created || !(created instanceof PublicKeyCredential)) {
    throw new Error('Passkey enrollment was cancelled.');
  }

  return {
    credentialId: bufferToBase64Url(created.rawId),
    relyingParty: rpId,
    enrolledAt: new Date().toISOString(),
  };
}

export async function verifyPasskeyLock(storedCredentialId?: string): Promise<boolean> {
  if (!isPasskeySupported() || !isRealWebAuthnCredential(storedCredentialId)) {
    return false;
  }
  const rawIdBytes = decodeCredentialIdToBuffer(storedCredentialId);
  if (!rawIdBytes) return false;

  const challenge = new Uint8Array(32);
  crypto.getRandomValues(challenge);
  const idCopy = new Uint8Array(rawIdBytes);

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials: [{ type: 'public-key', id: idCopy }],
      userVerification: 'preferred',
      timeout: 60_000,
    },
  });

  return assertion instanceof PublicKeyCredential;
}
