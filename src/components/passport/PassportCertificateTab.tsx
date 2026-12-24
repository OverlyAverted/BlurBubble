import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Key,
  Lock,
  QrCode,
  Sparkles,
} from 'lucide-react';
import type { CitizenState } from '../../types';

interface PassportCertificateTabProps {
  state: CitizenState;
  cryptoCredentials: {
    publicKeyBase64: string;
    signatureBase64: string;
    fullFingerprint: string;
    shortId: string;
    timestamp: string;
    persistedCreatedAt: string;
  };
  qrDataUrl: string;
  copiedField: string | null;
  handleCopy: (text: string, fieldId: string) => void;
  verificationResult: {
    valid: boolean;
    durationMs: number;
    verifiedAt: string;
  } | null;
  isVerifying: boolean;
  handleManualReverify: () => void;
}

export function PassportCertificateTab({
  state,
  cryptoCredentials,
  qrDataUrl,
  copiedField,
  handleCopy,
  verificationResult,
  isVerifying,
  handleManualReverify,
}: PassportCertificateTabProps) {
  return (
    <>
      <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-950 to-slate-900 border border-emerald-500/30 shadow-[0_0_25px_rgba(16,185,129,0.08)] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4 mb-4">
          <div>
            <span className="text-[10px] uppercase font-mono font-bold tracking-widest text-emerald-400 block mb-1">
              Official Opt-Out Certificate &bull; Persistent Identity
            </span>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black font-mono tracking-tight text-white">
                {cryptoCredentials.shortId}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(cryptoCredentials.shortId, 'shortId')}
                className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-emerald-300 transition"
                aria-label="Copy Persistent Key ID"
              >
                {copiedField === 'shortId' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <span className="text-xs text-slate-400">
              Signed {cryptoCredentials.timestamp} (Key stored locally in IndexedDB)
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-24 h-24 rounded-xl bg-white border-2 border-emerald-500/40 p-1.5 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(16,185,129,0.18)]">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Scannable BB-BLE-v1 QR Code for ${cryptoCredentials.shortId}`}
                  className="w-full h-full object-contain rounded"
                />
              ) : (
                <QrCode className="w-10 h-10 text-slate-700 animate-pulse" />
              )}
            </div>
            <div className="text-right">
              <div className="text-[10px] font-mono uppercase text-slate-400">Status</div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                {state.isBroadcasting ? 'ACTIVE SHIELD' : 'STANDBY'}
              </span>
              <div className="text-[10px] font-mono text-slate-500 mt-1">
                Scan with any phone camera
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] text-slate-500 font-mono block">CENSOR STYLE</span>
            <span className="font-mono font-bold text-slate-200 capitalize">
              {state.privacyLevel.replace('_', ' ')}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] text-slate-500 font-mono block">SHIELD PERIMETER</span>
            <span className="font-mono font-bold text-cyan-400">
              {state.rangeMeters} Meters
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] text-slate-500 font-mono block">BIOMETRIC OPT-OUT</span>
            <span className="font-mono font-bold text-emerald-400">
              {state.facialRecognitionOptOut ? '100% Enforced' : 'Paused'}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] text-slate-500 font-mono block">AUDIO SCRAMBLING</span>
            <span className="font-mono font-bold text-purple-400">
              {state.ultrasonicMicSaturationEnabled ? 'Ultrasonic Active' : 'Watermark Only'}
            </span>
          </div>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
              ECDSA P-256 Web Crypto Verification Proof
            </span>
          </div>
          <button
            type="button"
            onClick={handleManualReverify}
            disabled={isVerifying}
            className="text-[10px] font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition cursor-pointer"
          >
            <Sparkles className={`w-3 h-3 ${isVerifying ? 'animate-spin' : ''}`} />
            {isVerifying ? 'Verifying...' : 'Re-verify Proof'}
          </button>
        </div>

        <div
          className={`p-3 rounded-xl border flex items-center justify-between ${
            verificationResult === null
              ? 'bg-slate-900/60 border-slate-700'
              : verificationResult.valid
                ? 'bg-emerald-950/30 border-emerald-500/25'
                : 'bg-rose-950/30 border-rose-500/30'
          }`}
        >
          <div className="flex items-center gap-2">
            {verificationResult === null ? (
              <Lock className="w-4 h-4 text-slate-400 shrink-0 animate-pulse" />
            ) : verificationResult.valid ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <div className="text-xs">
              <span
                className={`font-bold ${
                  verificationResult === null
                    ? 'text-slate-300'
                    : verificationResult.valid
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                }`}
              >
                {verificationResult === null
                  ? 'Deriving Web Crypto ECDSA Proof...'
                  : verificationResult.valid
                    ? 'Digital Signature Cryptographically Authentic'
                    : 'Signature Verification Failed'}
              </span>
              <span className="text-[10px] text-slate-400 block font-mono">
                {verificationResult === null
                  ? 'Running SubtleCrypto SHA-256 digest...'
                  : verificationResult.valid
                    ? `SubtleCrypto SHA-256 Digest verified in ${verificationResult.durationMs}ms at ${verificationResult.verifiedAt}`
                    : `Signature mismatch or WebCrypto unavailable (${verificationResult.verifiedAt})`}
              </span>
            </div>
          </div>
          <span
            className={`text-[9px] font-mono px-2 py-0.5 rounded font-bold ${
              verificationResult === null
                ? 'bg-slate-800 text-slate-300'
                : verificationResult.valid
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-rose-500/20 text-rose-300'
            }`}
          >
            {verificationResult === null ? 'PENDING' : verificationResult.valid ? 'VALID' : 'INVALID'}
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>SHA-256 Persistent Public Key Fingerprint:</span>
            <button
              type="button"
              disabled={!cryptoCredentials.fullFingerprint}
              onClick={() => handleCopy(cryptoCredentials.fullFingerprint, 'fingerprint')}
              className="hover:text-emerald-300 transition disabled:opacity-40 cursor-pointer"
            >
              {copiedField === 'fingerprint' ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[10px] text-slate-300 break-all select-all">
            {cryptoCredentials.fullFingerprint || 'Generating ECDSA P-256 SHA-256 fingerprint...'}
          </div>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-2.5">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-400" />
          <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
            International Legal Basis &amp; Compliance Mandate
          </span>
        </div>
        <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-4 leading-relaxed">
          <li>
            <strong className="text-slate-200">BB-BLE-v1 Standard:</strong> Establishes radio-frequency broadcast opt-out signaling over BLE 2.4 GHz for automated camera lens masking.
          </li>
          <li>
            <strong className="text-slate-200">GDPR Art. 5(1)(c) &amp; 21:</strong> Legally binds third-party commercial recording and AI training without express consent in public environments.
          </li>
          <li>
            <strong className="text-slate-200">EU AI Act (2026):</strong> Explicit prohibition on unconsented real-time biometric identification scraping by wearable sensors.
          </li>
          <li>
            <strong className="text-slate-200">CCPA &amp; Illinois BIPA:</strong> Right to statutory protection against automated biometric template extraction.
          </li>
        </ul>
      </div>

      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300/90 text-xs flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Notice for Venue &amp; Security Personnel:</strong> This individual is broadcasting an active, non-interfering personal privacy beacon in accordance with international digital rights. This signal requests optical lens obscuration for their registered likeness and does not jam, disrupt, or damage recording hardware.
        </p>
      </div>
    </>
  );
}
