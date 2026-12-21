import { CheckCircle2, Fingerprint, Key, Lock, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import React, { useState } from 'react';
import { hashAppLockPin, isRealWebAuthnCredential } from '../../lib/appLockCrypto';
import { registerPasskeyLock } from '../../lib/passkeyAuth';
import { CitizenState } from '../../types';

interface BeaconBiometricSubTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
}

export const BeaconBiometricSubTab: React.FC<BeaconBiometricSubTabProps> = ({ state, onChange }) => {
  const [isRegisteringBiometric, setIsRegisteringBiometric] = useState(false);
  const [customPasskeyName, setCustomPasskeyName] = useState('My Secure Touch ID');
  const [customLockPin, setCustomLockPin] = useState('');
  const [confirmLockPin, setConfirmLockPin] = useState('');
  const [pinSetupError, setPinSetupError] = useState<string | null>(null);
  const [isSavingLockPin, setIsSavingLockPin] = useState(false);
  const [biometricLogs, setBiometricLogs] = useState<string[]>([
    'System Ready. WebAuthn + PBKDF2-SHA256 local lock engine initialized.',
  ]);
  const [biometricStep, setBiometricStep] = useState<number>(-1);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-rose-500/10 text-rose-400 rounded-lg shrink-0">
            <Fingerprint className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-white text-sm">Biometric &amp; PBKDF2-SHA256 App Lock</h3>
            <p className="text-[11px] text-slate-400">Real on-device WebAuthn passkeys and 100,000-iteration salted PBKDF2 PIN locking.</p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-950 border border-slate-900 rounded-xl px-3 py-1.5 shrink-0">
          <span className="text-[10px] uppercase font-mono font-bold text-slate-400">App Lock Shield:</span>
          <button
            type="button"
            id="biometric-lock-toggle"
            onClick={() => {
              const hasRealPasskey = Boolean(state.biometricRegistered && isRealWebAuthnCredential(state.biometricCredentialId));
              const hasPin = Boolean(state.biometricPinHash);
              if (!hasRealPasskey && !hasPin) {
                window.dispatchEvent(new CustomEvent('trigger-test-alert', { detail: { title: 'Unlock Credential Required', body: 'Set a local Lock PIN or enroll a hardware WebAuthn passkey first.', type: 'child_blocking' } }));
                return;
              }
              const updatedVal = !state.biometricLockEnabled;
              onChange({ ...state, biometricLockEnabled: updatedVal });
              setBiometricLogs((prev) => [`[CONFIG] App Lock ${updatedVal ? 'ARMED' : 'DISARMED'}.`, ...prev]);
            }}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              state.biometricLockEnabled ? 'bg-rose-500' : 'bg-slate-800'
            }`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${state.biometricLockEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-slate-950 pb-2 flex items-center gap-1.5">
              <Key className="w-4 h-4 text-rose-400" />
              WebAuthn Passkey Setup
            </h4>
            {state.biometricRegistered && isRealWebAuthnCredential(state.biometricCredentialId) ? (
              <div className="bg-emerald-950/20 border border-emerald-900/40 rounded-xl p-3 space-y-1 text-[10px] font-mono text-slate-300">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 font-sans">
                  <CheckCircle2 className="w-4 h-4" /> Hardware Passkey Enrolled
                </div>
                <div>Name: {state.biometricRelyingParty || 'My Biometric Key'}</div>
                <div>Cred ID: {state.biometricCredentialId?.substring(0, 20)}...</div>
              </div>
            ) : (
              <div className="bg-slate-950/60 border border-slate-900 rounded-xl p-3 text-center text-slate-500 text-xs">
                No hardware passkey enrolled yet. Set a Lock PIN beside this card if WebAuthn is restricted inside an iframe.
              </div>
            )}
            <input
              type="text"
              value={customPasskeyName}
              onChange={(e) => setCustomPasskeyName(e.target.value)}
              placeholder="Passkey Nickname"
              className="w-full bg-slate-950 border border-slate-850 rounded-lg px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="pt-4 border-t border-slate-950 flex gap-2">
            <button
              type="button"
              disabled={isRegisteringBiometric}
              onClick={async () => {
                setIsRegisteringBiometric(true);
                setBiometricStep(0);
                try {
                  setBiometricStep(1);
                  const reg = await registerPasskeyLock(
                    customPasskeyName.trim() || `blur_${state.anonymousId.slice(0, 8)}`
                  );
                  onChange({
                    ...state,
                    biometricRegistered: true,
                    biometricRelyingParty: customPasskeyName.trim() || reg.relyingParty,
                    biometricEnrollmentDate: new Date(reg.enrolledAt).toLocaleString(),
                    biometricCredentialId: reg.credentialId,
                  });
                  setBiometricStep(3);
                  setBiometricLogs((prev) => [`[SUCCESS] Hardware WebAuthn passkey bound.`, ...prev]);
                } catch (err: unknown) {
                  setBiometricStep(-1);
                  const msg = err instanceof Error ? err.message : 'Blocked';
                  setBiometricLogs((prev) => [`[WARN] WebAuthn unavailable (${msg}).`, ...prev]);
                } finally {
                  setIsRegisteringBiometric(false);
                }
              }}
              className="flex-1 bg-slate-950 text-white border border-slate-900 hover:border-rose-500/40 text-xs py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Fingerprint className="w-3.5 h-3.5" />
              Enroll Passkey
            </button>

            {(state.biometricRegistered || state.biometricPinHash) && (
              <button
                type="button"
                onClick={() => {
                  onChange({
                    ...state,
                    biometricRegistered: false,
                    biometricLockEnabled: false,
                    biometricEnrollmentDate: undefined,
                    biometricCredentialId: undefined,
                    biometricRelyingParty: undefined,
                    biometricPinHash: undefined,
                  });
                  setBiometricStep(-1);
                  setBiometricLogs((prev) => [`[CONFIG] Cleared passkey & PIN hash.`, ...prev]);
                }}
                className="px-3 bg-slate-950 border border-slate-900 text-slate-400 hover:text-rose-400 text-xs py-2 rounded-lg font-bold whitespace-nowrap"
              >
                Purge All
              </button>
            )}
          </div>
        </div>

        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-slate-950 pb-2 flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-emerald-400" />
              Salted PBKDF2 Lock PIN
            </h4>
            {state.biometricPinHash ? (
              <div className="bg-emerald-950/20 border border-emerald-900/40 rounded-xl p-3 text-xs font-bold text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Salted PBKDF2 PIN Active
              </div>
            ) : (
              <div className="bg-amber-950/20 border border-amber-900/40 rounded-xl p-3 text-[11px] text-amber-300">
                No Lock PIN set yet. Create a 4–16 character PIN below.
              </div>
            )}
            <input
              id="setup-lock-pin-input"
              type="password"
              maxLength={16}
              value={customLockPin}
              onChange={(e) => { setCustomLockPin(e.target.value); setPinSetupError(null); }}
              placeholder="New Lock PIN (4–16 chars)"
              className="w-full bg-slate-950 border border-slate-850 rounded-lg px-3 py-2 text-xs text-white font-mono"
            />
            <input
              id="confirm-lock-pin-input"
              type="password"
              maxLength={16}
              value={confirmLockPin}
              onChange={(e) => { setConfirmLockPin(e.target.value); setPinSetupError(null); }}
              placeholder="Confirm PIN"
              className="w-full bg-slate-950 border border-slate-850 rounded-lg px-3 py-2 text-xs text-white font-mono"
            />
            {pinSetupError && <p className="text-[11px] text-rose-400">{pinSetupError}</p>}
          </div>

          <button
            id="save-lock-pin-btn"
            type="button"
            disabled={isSavingLockPin}
            onClick={async () => {
              const trimmed = customLockPin.trim();
              if (trimmed.length < 4) { setPinSetupError('PIN must be at least 4 characters.'); return; }
              if (trimmed !== confirmLockPin.trim()) { setPinSetupError('PIN entries do not match.'); return; }
              setIsSavingLockPin(true);
              try {
                const pinHash = await hashAppLockPin(trimmed);
                onChange({ ...state, biometricPinHash: pinHash });
                setCustomLockPin('');
                setConfirmLockPin('');
                setBiometricLogs((prev) => [`[SUCCESS] PBKDF2-SHA256 Lock PIN saved.`, ...prev]);
              } catch (err: unknown) {
                setPinSetupError(err instanceof Error ? err.message : 'Failed to hash PIN.');
              } finally {
                setIsSavingLockPin(false);
              }
            }}
            className="w-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {state.biometricPinHash ? 'Update Lock PIN' : 'Save Salted Lock PIN'}
          </button>
        </div>

        <div className="bg-slate-950/70 border border-slate-900 rounded-xl p-5 flex flex-col justify-between space-y-3">
          <h4 className="text-xs font-bold text-slate-400 uppercase font-mono tracking-widest border-b border-slate-900 pb-2">
            Security Vault Logs
          </h4>
          <div className="grid grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((step) => (
              <div key={step} className={`h-1.5 rounded-full ${biometricStep >= step ? (step === 3 ? 'bg-emerald-500' : 'bg-rose-500') : 'bg-slate-900'}`} />
            ))}
          </div>
          <div className="bg-black/40 rounded-lg p-3 border border-slate-950 text-[10px] font-mono text-slate-400 h-[175px] overflow-y-auto space-y-1.5">
            {biometricLogs.map((logStr, idx) => (
              <div key={idx} className={logStr.includes('[WARN]') ? 'text-rose-400 font-bold' : logStr.includes('[SUCCESS]') ? 'text-emerald-400' : 'text-slate-400'}>
                {logStr}
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
