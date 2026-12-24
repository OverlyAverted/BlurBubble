import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Fingerprint, ShieldAlert } from 'lucide-react';
import { CitizenState } from '../../types';
import { decodeCredentialIdToBuffer, verifyAppLockPin } from '../../lib/appLockCrypto';

export interface SecurityAndStatusModalsProps {
  isLocked: boolean;
  setIsLocked: React.Dispatch<React.SetStateAction<boolean>>;
  isAuthenticating: boolean;
  setIsAuthenticating: React.Dispatch<React.SetStateAction<boolean>>;
  authError: string | null;
  setAuthError: React.Dispatch<React.SetStateAction<string | null>>;
  passcodeAttempt: string;
  setPasscodeAttempt: React.Dispatch<React.SetStateAction<string>>;
  showPasscodeOption: boolean;
  setShowPasscodeOption: React.Dispatch<React.SetStateAction<boolean>>;
  showEmergencyConfirm: boolean;
  setShowEmergencyConfirm: React.Dispatch<React.SetStateAction<boolean>>;
  onActivateEmergencyShield: () => void;
  citizenState: CitizenState;
  triggerAlert: (
    title: string,
    body: string,
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning'
  ) => void;
}

export const SecurityAndStatusModals: React.FC<SecurityAndStatusModalsProps> = ({
  isLocked,
  setIsLocked,
  isAuthenticating,
  setIsAuthenticating,
  authError,
  setAuthError,
  passcodeAttempt,
  setPasscodeAttempt,
  showPasscodeOption,
  setShowPasscodeOption,
  showEmergencyConfirm,
  setShowEmergencyConfirm,
  onActivateEmergencyShield,
  citizenState,
  triggerAlert,
}) => {
  return (
    <>
      <AnimatePresence>
        {isLocked && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/98 backdrop-blur-2xl flex items-center justify-center p-4 font-sans select-none"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-950 to-rose-950/15 opacity-80 pointer-events-none" />

            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.9)] overflow-hidden space-y-6"
            >
              <div className="absolute right-0 top-0 w-24 h-24 bg-rose-500/10 rounded-full blur-2xl -z-10" />

              <div className="text-center space-y-2">
                <div className="mx-auto w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 relative">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-bold text-white tracking-tight">BlurBubble Secure Shield</h2>
                <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
                  Dashboard restricted by WebAuthn hardware biometric &amp; PBKDF2 lock guard.
                </p>
              </div>

              {citizenState.biometricRegistered && (
                <div className="bg-slate-950/60 border border-slate-850 rounded-xl p-3 text-center space-y-1">
                  <span className="text-[9px] uppercase font-mono text-slate-500 font-bold tracking-widest block">Active Key Device</span>
                  <span className="text-xs font-semibold text-rose-300 font-mono">{citizenState.biometricRelyingParty}</span>
                </div>
              )}

              {authError && (
                <div className="bg-rose-950/30 border border-rose-900/40 text-rose-400 text-[11px] p-3 rounded-lg leading-relaxed text-center font-mono">
                  {authError}
                </div>
              )}

              <div className="space-y-4">
                <button
                  type="button"
                  id="lock-screen-verify-btn"
                  disabled={isAuthenticating}
                  onClick={async () => {
                    setIsAuthenticating(true);
                    setAuthError(null);
                    try {
                      const credBytes = decodeCredentialIdToBuffer(citizenState.biometricCredentialId);
                      if (!navigator.credentials || typeof navigator.credentials.get !== 'function') {
                        throw new Error('WebAuthn assertion API unavailable in this context.');
                      }
                      if (!credBytes) {
                        throw new Error('No hardware passkey credential registered. Please unlock using your PBKDF2 Lock PIN.');
                      }

                      const challenge = new Uint8Array(32);
                      window.crypto.getRandomValues(challenge);

                      const assertion = await navigator.credentials.get({
                        publicKey: {
                          challenge,
                          rpId: window.location.hostname || 'localhost',
                          allowCredentials: [
                            {
                              id: credBytes.buffer as ArrayBuffer,
                              type: 'public-key',
                            },
                          ],
                          userVerification: 'required',
                          timeout: 15000,
                        },
                      });

                      if (assertion) {
                        setIsLocked(false);
                        setPasscodeAttempt('');
                        setShowPasscodeOption(false);
                        setAuthError(null);
                        triggerAlert(
                          'Identity Verified',
                          'Hardware WebAuthn assertion validated. Access granted to Opt-Out Shield Protocol.',
                          'blocking'
                        );
                      }
                    } catch (err: any) {
                      console.warn('WebAuthn Assertion Error:', err);
                      setAuthError(
                        err?.message
                          ? `${err.message} Enter your salted Lock PIN below to unlock.`
                          : 'WebAuthn verification unavailable in this frame. Enter your Lock PIN below.'
                      );
                      if (citizenState.biometricPinHash) {
                        setShowPasscodeOption(true);
                      }
                    } finally {
                      setIsAuthenticating(false);
                    }
                  }}
                  className="w-full relative py-6 bg-slate-950 hover:bg-slate-950/80 border border-slate-800 rounded-2xl flex flex-col items-center justify-center gap-3 group transition-all disabled:opacity-50"
                >
                  <div className="w-14 h-14 rounded-full bg-rose-500/10 border border-rose-500/20 group-hover:border-rose-400/40 flex items-center justify-center transition-all">
                    <Fingerprint className="w-7 h-7 text-rose-400 group-hover:scale-105 transition-all" />
                  </div>
                  <span className="text-xs font-bold text-white tracking-wide">
                    {isAuthenticating ? 'Accessing Secure Enclave...' : 'Scan Passkey / Biometrics'}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Click to trigger hardware WebAuthn prompt
                  </span>
                </button>

                {showPasscodeOption ? (
                  <div className="space-y-3 bg-slate-950/50 p-4 rounded-xl border border-slate-850 transition-all">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">PBKDF2 Lock PIN</span>
                      <button
                        type="button"
                        onClick={() => setShowPasscodeOption(false)}
                        className="text-[10px] text-rose-400 hover:underline"
                      >
                        Use Biometrics
                      </button>
                    </div>

                    {citizenState.biometricPinHash ? (
                      <form
                        className="flex gap-2"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const ok = await verifyAppLockPin(passcodeAttempt, citizenState.biometricPinHash);
                          if (ok) {
                            setIsLocked(false);
                            setPasscodeAttempt('');
                            setShowPasscodeOption(false);
                            setAuthError(null);
                            triggerAlert('Access Granted', 'PBKDF2 Lock PIN verified.', 'blocking');
                          } else {
                            setAuthError('Incorrect Lock PIN. Verification denied.');
                            setPasscodeAttempt('');
                          }
                        }}
                      >
                        <input
                          id="lock-screen-pin-input"
                          type="password"
                          maxLength={16}
                          value={passcodeAttempt}
                          onChange={(e) => setPasscodeAttempt(e.target.value)}
                          placeholder="Enter your PIN"
                          className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-center text-sm font-bold tracking-widest text-white focus:outline-none focus:border-rose-500"
                        />
                        <button
                          id="lock-screen-pin-submit"
                          type="submit"
                          className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 font-bold text-xs px-3 rounded-lg whitespace-nowrap"
                        >
                          Unlock
                        </button>
                      </form>
                    ) : (
                      <p className="text-[11px] text-amber-300 font-mono">
                        No local Lock PIN has been configured. Scan your registered hardware WebAuthn passkey above to unlock.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setShowPasscodeOption(true)}
                      className="text-[10px] text-slate-500 hover:text-slate-300 font-mono underline uppercase tracking-wider"
                    >
                      Unlock With PBKDF2 PIN
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-black/50 rounded-xl p-3.5 border border-slate-950 font-mono text-[9px] text-slate-400 leading-normal space-y-1">
                <div className="text-rose-400 font-bold border-b border-slate-900 pb-1 flex justify-between uppercase">
                  <span>Vault Diagnostics</span>
                  <span>status: LOCKED</span>
                </div>
                <div>[SECURE] Host: {window.location.hostname || 'localhost'}</div>
                <div>[SECURE] Sandbox restricted: {window.parent !== window ? 'TRUE (IFRAME)' : 'FALSE'}</div>
                <div>[SECURE] Local PIN Shield: {citizenState.biometricPinHash ? 'PBKDF2-SHA256 ARMED' : 'NOT SET'}</div>
                <div>[SECURE] WebAuthn support: {window.PublicKeyCredential ? 'PRESENT' : 'NOT DETECTED'}</div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEmergencyConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="bg-slate-950 border border-red-500/40 rounded-2xl p-6 shadow-2xl w-full max-w-lg overflow-hidden relative"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-rose-500 to-red-500" />

              <div className="flex items-start gap-4">
                <div className="p-3 bg-red-500/10 text-red-400 border border-red-500/30 rounded-xl shrink-0">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-extrabold uppercase tracking-widest text-red-400 font-mono flex items-center gap-2">
                    ENGAGE EMERGENCY SHIELD PROTOCOL?
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    Engaging Emergency Shield maximizes local opt-out profile telemetry, locks zero-retention flags, and raises visual privacy obfuscation across participating recorders and on-device tools.
                  </p>
                </div>
              </div>

              <div className="mt-5 border border-slate-900 bg-slate-900/30 rounded-xl p-4 space-y-3">
                <span className="text-[9px] font-extrabold uppercase tracking-wider font-mono text-slate-500 block border-b border-slate-900 pb-1.5">
                  SYSTEMS &amp; COUNTERMEASURES IMPACT SUMMARY
                </span>

                <div className="space-y-2.5 text-left">
                  <div>
                    <span className="text-[10px] font-bold text-slate-200 block font-mono">1. Beacon Range Profile (Max 50m Simulator)</span>
                    <span className="text-[9px] text-slate-500 block leading-normal">
                      Escalates broadcast profile to maximum boundary parameters in the local simulator &amp; BLE advertiser payload.
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-200 block font-mono">2. Strict Optical Obfuscation</span>
                    <span className="text-[9px] text-slate-500 block leading-normal">
                      Enforces zero-exceptions face masking inside local webcam/photo redaction and participating compliant HUD views.
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-200 block font-mono">3. Strict Zero-Retention Policy Flag</span>
                    <span className="text-[9px] text-slate-500 block leading-normal">
                      Sets BB-BLE-v1 zero-retention &amp; opt-out headers across generated Privacy Passports and audit receipts.
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row items-center justify-end gap-2 border-t border-slate-900 pt-4">
                <button
                  type="button"
                  onClick={() => setShowEmergencyConfirm(false)}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800 transition text-[11px] font-bold font-mono text-center cursor-pointer whitespace-nowrap"
                >
                  ABORT PROTOCOL
                </button>
                <button
                  type="button"
                  onClick={onActivateEmergencyShield}
                  className="w-full sm:w-auto px-5 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-[11px] font-mono tracking-wide text-center cursor-pointer border border-red-500 shadow-lg shadow-red-500/25 transition duration-200 whitespace-nowrap"
                >
                  ENGAGE EMERGENCY PROTECTION
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
