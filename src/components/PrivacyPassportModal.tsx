import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import QRCode from 'qrcode';
import {
  Shield,
  CheckCircle2,
  Copy,
  Check,
  Printer,
  X,
  Key,
  FileText,
  Lock,
  QrCode,
  Sparkles,
  Download,
  AlertCircle,
  Upload,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { CitizenState } from '../types';
import {
  generateECDSAKeyPair,
  deriveKeyFingerprint,
  signCompliancePayload,
  verifyCompliancePayload,
  verifySignedPassportEnvelope,
  SignedPassportVerificationResult,
} from '../lib/privacyCrypto';

interface PrivacyPassportModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: CitizenState;
  onAddLog?: (log: any) => void;
}

type ModalTab = 'passport' | 'verify';

export default function PrivacyPassportModal({
  isOpen,
  onClose,
  state,
  onAddLog,
}: PrivacyPassportModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('passport');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [verificationResult, setVerificationResult] = useState<{
    valid: boolean;
    durationMs: number;
    verifiedAt: string;
  } | null>(null);

  // Verifier tab state
  const [verifierInput, setVerifierInput] = useState('');
  const [thirdPartyResult, setThirdPartyResult] = useState<SignedPassportVerificationResult | null>(null);
  const [verifierBusy, setVerifierBusy] = useState(false);

  const signingArtifactRef = useRef<{
    publicKey: CryptoKey;
    signedPayload: string;
  } | null>(null);

  const [cryptoCredentials, setCryptoCredentials] = useState<{
    publicKeyBase64: string;
    signatureBase64: string;
    fullFingerprint: string;
    shortId: string;
    timestamp: string;
  }>({
    publicKeyBase64: '',
    signatureBase64: '',
    fullFingerprint: '',
    shortId: state.anonymousId || 'A8F90C12E345D8B6',
    timestamp: new Date().toISOString(),
  });

  // Generate real Web Crypto credentials & real scannable QR code on mount/state change
  useEffect(() => {
    let isMounted = true;
    const generateCredentials = async () => {
      try {
        const { privateKey, publicKey } = await generateECDSAKeyPair();
        const fingerprintData = await deriveKeyFingerprint(publicKey);

        const payloadToSign = JSON.stringify({
          protocol: 'RFC-9402',
          citizenId: state.anonymousId,
          privacyLevel: state.privacyLevel,
          facialRecognitionOptOut: state.facialRecognitionOptOut,
          rangeMeters: state.rangeMeters,
          entitiesCount: state.registeredEntities.length,
          timestamp: new Date().toISOString(),
        });

        const { signatureBase64 } = await signCompliancePayload(privateKey, payloadToSign);

        const qrEnvelope = JSON.stringify({
          protocol: 'RFC-9402',
          citizenId: fingerprintData.shortId || state.anonymousId,
          signedPayload: payloadToSign,
          ecdsaPublicKey: fingerprintData.spkiBase64,
          ecdsaSignature: signatureBase64,
        });

        const qrUrl = await QRCode.toDataURL(qrEnvelope, {
          errorCorrectionLevel: 'M',
          margin: 1,
          width: 240,
          color: {
            dark: '#020617',
            light: '#f8fafc',
          },
        });

        if (isMounted) {
          signingArtifactRef.current = {
            publicKey,
            signedPayload: payloadToSign,
          };

          setQrDataUrl(qrUrl);
          setCryptoCredentials({
            publicKeyBase64: fingerprintData.spkiBase64,
            signatureBase64,
            fullFingerprint: fingerprintData.fullFingerprint,
            shortId: fingerprintData.shortId || state.anonymousId,
            timestamp: new Date().toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            }),
          });

          const verifyRes = await verifyCompliancePayload(publicKey, payloadToSign, signatureBase64);
          setVerificationResult({
            valid: verifyRes.verified,
            durationMs: Math.round(verifyRes.durationMs * 100) / 100,
            verifiedAt: new Date().toLocaleTimeString(),
          });
        }
      } catch (e) {
        console.error('Passport crypto error:', e);
        if (isMounted) {
          signingArtifactRef.current = null;
          setQrDataUrl('');
          setVerificationResult({
            valid: false,
            durationMs: 0,
            verifiedAt: new Date().toLocaleTimeString(),
          });
        }
      }
    };

    if (isOpen) {
      generateCredentials();
    }

    return () => {
      isMounted = false;
    };
  }, [
    isOpen,
    state.anonymousId,
    state.privacyLevel,
    state.rangeMeters,
    state.facialRecognitionOptOut,
    state.registeredEntities.length,
  ]);

  const buildExportEnvelope = () => ({
    title: 'BlurBubble RFC-9402 Universal Opt-Out Passport',
    standard: 'RFC-9402 Decentralized Bystander Protection',
    citizenId: cryptoCredentials.shortId,
    fullFingerprint: cryptoCredentials.fullFingerprint,
    signedPayload: signingArtifactRef.current?.signedPayload || '',
    ecdsaPublicKey: cryptoCredentials.publicKeyBase64,
    ecdsaSignature: cryptoCredentials.signatureBase64,
    shieldLevel: state.privacyLevel,
    rangeMeters: state.rangeMeters,
    isBroadcasting: state.isBroadcasting,
    facialRecognitionOptOut: state.facialRecognitionOptOut,
    acousticWatermarking: state.acousticWatermarkingEnabled,
    ultrasonicMicSaturation: state.ultrasonicMicSaturationEnabled,
    protectedEntitiesCount: state.registeredEntities.length,
    timestamp: cryptoCredentials.timestamp,
    legalBasis: [
      'RFC-9402 Section 4.2: In-situ Radio Broadcast Opt-Out Signals',
      'EU General Data Protection Regulation (GDPR) Articles 5(1)(c), 17, and 21',
      'California Consumer Privacy Act (CCPA) Sec. 1798.120',
      'EU Artificial Intelligence Act (2026) Chapter II: Real-Time Biometric Identification Constraints',
    ],
  });

  const handleCopy = (text: string, fieldId: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(fieldId);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
    if (onAddLog) {
      onAddLog({
        deviceModel: 'PRIVACY_PASSPORT',
        action: 'censored',
        shieldApplied: 'OFFICIAL_PASSPORT_EXPORTED',
        distance: 0,
        rotatedId: cryptoCredentials.shortId,
      });
    }
  };

  const handleDownloadJSON = () => {
    const passportData = buildExportEnvelope();
    const blob = new Blob([JSON.stringify(passportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BlurBubble_Passport_${cryptoCredentials.shortId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleManualReverify = async () => {
    if (isVerifying) return;
    setIsVerifying(true);
    try {
      const artifact = signingArtifactRef.current;
      if (!artifact || !cryptoCredentials.signatureBase64) {
        setVerificationResult({
          valid: false,
          durationMs: 0,
          verifiedAt: new Date().toLocaleTimeString(),
        });
        return;
      }

      const verifyRes = await verifyCompliancePayload(
        artifact.publicKey,
        artifact.signedPayload,
        cryptoCredentials.signatureBase64
      );
      setVerificationResult({
        valid: verifyRes.verified,
        durationMs: Math.round(verifyRes.durationMs * 100) / 100,
        verifiedAt: new Date().toLocaleTimeString(),
      });
    } catch (err) {
      console.error('Manual passport verification failed:', err);
      setVerificationResult({
        valid: false,
        durationMs: 0,
        verifiedAt: new Date().toLocaleTimeString(),
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const runThirdPartyVerification = async (rawText: string) => {
    if (!rawText.trim()) return;
    setVerifierBusy(true);
    try {
      const parsed = JSON.parse(rawText);
      const res = await verifySignedPassportEnvelope(parsed);
      setThirdPartyResult(res);
    } catch {
      setThirdPartyResult({
        verified: false,
        durationMs: 0,
        parsedPayload: null,
        reason: 'Input is not valid JSON. Paste an exported BlurBubble Passport JSON or QR payload.',
      });
    } finally {
      setVerifierBusy(false);
    }
  };

  const handleVerifierFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setVerifierInput(content);
      runThirdPartyVerification(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleLoadOwnPassport = () => {
    const json = JSON.stringify(buildExportEnvelope(), null, 2);
    setVerifierInput(json);
    runThirdPartyVerification(json);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-slate-950/85 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden text-slate-100 flex flex-col my-auto max-h-[92vh]"
          >
            {/* Header */}
            <div className="px-6 py-5 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800/80 flex items-center justify-between gap-3 sticky top-0 z-20">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)] shrink-0">
                  <Shield className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-extrabold text-base sm:text-lg tracking-tight text-white">
                      Citizen Privacy Passport
                    </h3>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      RFC-9402 CERTIFIED
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate">
                    ECDSA P-256 signed universal opt-out credential & independent verifier
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition cursor-pointer shrink-0"
                aria-label="Close Privacy Passport Modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Segmented Mode Switch */}
            <div
              role="tablist"
              aria-label="Privacy Passport Views"
              className="px-6 pt-4 pb-2 bg-slate-900 border-b border-slate-800/60 flex items-center gap-2 print:hidden"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'passport'}
                onClick={() => setActiveTab('passport')}
                className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'passport'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-950/60 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                My Passport & QR
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'verify'}
                onClick={() => setActiveTab('verify')}
                className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'verify'
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                    : 'bg-slate-950/60 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Verify Any Passport
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-5 print:p-0 print:space-y-4">
              {activeTab === 'passport' ? (
                <>
                  {/* Certificate Top Banner Card */}
                  <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-950 to-slate-900 border border-emerald-500/30 shadow-[0_0_25px_rgba(16,185,129,0.08)] relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4 mb-4">
                      <div>
                        <span className="text-[10px] uppercase font-mono font-bold tracking-widest text-emerald-400 block mb-1">
                          Official Opt-Out Certificate &bull; Digital Identity
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-2xl font-black font-mono tracking-tight text-white">
                            {cryptoCredentials.shortId}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(cryptoCredentials.shortId, 'shortId')}
                            className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-emerald-300 transition cursor-pointer"
                            aria-label="Copy Anonymous Citizen ID"
                          >
                            {copiedField === 'shortId' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <span className="text-xs text-slate-400">
                          Active broadcast key rotated on {cryptoCredentials.timestamp}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-24 h-24 rounded-xl bg-white border-2 border-emerald-500/40 p-1.5 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(16,185,129,0.18)]">
                          {qrDataUrl ? (
                            <img
                              src={qrDataUrl}
                              alt={`Scannable RFC-9402 QR Code for ${cryptoCredentials.shortId}`}
                              className="w-full h-full object-contain rounded"
                            />
                          ) : (
                            <QrCode className="w-10 h-10 text-slate-700 animate-pulse" />
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] font-mono uppercase text-slate-400">Status</div>
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            {state.isBroadcasting ? 'ACTIVE SHIELD' : 'STANDBY'}
                          </span>
                          <div className="text-[10px] font-mono text-slate-500 mt-1">
                            Scan QR for signed payload
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Protection Attributes Grid */}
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

                  {/* Cryptographic Signature & Verification Card */}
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
                        <span>SHA-256 Public Key Fingerprint:</span>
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

                  {/* Legal Backing & Regulatory Framework */}
                  <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-400" />
                      <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                        International Legal Basis & Compliance Mandate
                      </span>
                    </div>
                    <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-4 leading-relaxed">
                      <li>
                        <strong className="text-slate-200">RFC-9402 Standard:</strong> Establishes radio-frequency broadcast opt-out signaling over BLE 2.4 GHz for automated camera lens masking.
                      </li>
                      <li>
                        <strong className="text-slate-200">GDPR Art. 5(1)(c) & 21:</strong> Legally binds third-party commercial recording and AI training without express consent in public environments.
                      </li>
                      <li>
                        <strong className="text-slate-200">EU AI Act (2026):</strong> Explicit prohibition on unconsented real-time biometric identification scraping by wearable sensors.
                      </li>
                      <li>
                        <strong className="text-slate-200">CCPA & Illinois BIPA:</strong> Right to statutory protection against automated biometric template extraction.
                      </li>
                    </ul>
                  </div>

                  {/* Notice for Venue / Security Personnel */}
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300/90 text-xs flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong>Notice for Venue & Security Personnel:</strong> This individual is broadcasting an active, non-interfering personal privacy beacon in accordance with international digital rights. This signal requests optical lens obscuration for their registered likeness and does not jam, disrupt, or damage recording hardware.
                    </p>
                  </div>
                </>
              ) : (
                /* Independent Signature Verifier Tab */
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-cyan-400" />
                          Independent ECDSA Passport Verifier
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Import any exported BlurBubble Passport <code className="text-slate-300">.json</code> or scanned QR payload to verify its cryptographic authenticity locally.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-200 cursor-pointer flex items-center gap-1.5 transition">
                          <Upload className="w-3.5 h-3.5 text-cyan-400" />
                          Upload JSON
                          <input
                            type="file"
                            accept=".json,application/json"
                            onChange={handleVerifierFileUpload}
                            className="sr-only"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={handleLoadOwnPassport}
                          className="px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-xs font-mono font-bold text-cyan-300 cursor-pointer transition"
                        >
                          Load Mine
                        </button>
                      </div>
                    </div>

                    <textarea
                      value={verifierInput}
                      onChange={(e) => setVerifierInput(e.target.value)}
                      rows={6}
                      placeholder='Paste exported BlurBubble Passport JSON or scanned QR payload containing {"signedPayload", "ecdsaPublicKey", "ecdsaSignature"}...'
                      className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 font-mono text-[11px] text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
                    />

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] font-mono text-slate-500">
                        Verification runs 100% offline via Web Crypto SubtleCrypto SPKI import.
                      </span>
                      <button
                        type="button"
                        disabled={!verifierInput.trim() || verifierBusy}
                        onClick={() => runThirdPartyVerification(verifierInput)}
                        className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-mono font-bold text-xs cursor-pointer transition"
                      >
                        {verifierBusy ? 'Checking...' : 'Verify ECDSA Signature'}
                      </button>
                    </div>
                  </div>

                  {thirdPartyResult && (
                    <div
                      className={`p-4 rounded-2xl border space-y-3 ${
                        thirdPartyResult.verified
                          ? 'bg-emerald-950/30 border-emerald-500/35'
                          : 'bg-rose-950/30 border-rose-500/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          {thirdPartyResult.verified ? (
                            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                          ) : (
                            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                          )}
                          <div>
                            <div
                              className={`text-sm font-bold ${
                                thirdPartyResult.verified ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {thirdPartyResult.verified
                                ? 'Cryptographic Signature Verified Authentic'
                                : 'Verification Failed — Invalid or Tampered Passport'}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              Checked in {thirdPartyResult.durationMs}ms
                              {thirdPartyResult.reason ? ` — ${thirdPartyResult.reason}` : ''}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                            thirdPartyResult.verified
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {thirdPartyResult.verified ? 'AUTHENTIC' : 'REJECTED'}
                        </span>
                      </div>

                      {thirdPartyResult.parsedPayload && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                            <span className="text-[10px] font-mono text-slate-500 block">CITIZEN ID</span>
                            <span className="font-mono font-bold text-slate-200">
                              {String(thirdPartyResult.parsedPayload.citizenId || '—')}
                            </span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                            <span className="text-[10px] font-mono text-slate-500 block">PRIVACY MODE</span>
                            <span className="font-mono font-bold text-slate-200 capitalize">
                              {String(thirdPartyResult.parsedPayload.privacyLevel || '—').replace('_', ' ')}
                            </span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                            <span className="text-[10px] font-mono text-slate-500 block">RANGE</span>
                            <span className="font-mono font-bold text-cyan-300">
                              {String(thirdPartyResult.parsedPayload.rangeMeters ?? '—')}m
                            </span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                            <span className="text-[10px] font-mono text-slate-500 block">KEY ID</span>
                            <span className="font-mono font-bold text-emerald-300">
                              {thirdPartyResult.derivedShortId || '—'}
                            </span>
                          </div>
                        </div>
                      )}

                      {thirdPartyResult.derivedFingerprint && (
                        <div className="text-[10px] font-mono text-slate-400 break-all bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                          Key Fingerprint: {thirdPartyResult.derivedFingerprint}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="p-4 sm:p-5 bg-slate-950 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
              <div className="text-[11px] text-slate-500 font-mono">
                BlurBubble Universal Opt-Out Protocol v2.4
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleDownloadJSON}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold font-mono bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Export JSON</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold font-mono bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.3)] transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Certificate</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
