import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useModalBehavior } from '../hooks/useModalBehavior';
import { APP_VERSION_SHORT } from '../lib/appVersion';
import { downloadJson } from '../lib/downloadBlob';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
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
  RefreshCw,
  Camera,
} from 'lucide-react';
import { CitizenState } from '../types';
import {
  signCompliancePayload,
  verifyCompliancePayload,
  verifySignedPassportEnvelope,
  SignedPassportVerificationResult,
} from '../lib/privacyCrypto';
import {
  getOrCreateIdentityKeyPair,
  rotateIdentityKeyPair,
} from '../lib/identityKeyStore';
import { evaluateConsentCredentialStatus } from '../lib/w3cConsentDid';
import {
  buildVerifyDeepLinkUrl,
  extractEnvelopeJsonFromQrOrInput,
} from '../lib/qrDeepLink';
import {
  extractAndVerifyC2paFromMedia,
  type C2paVerificationResult,
} from '../lib/c2paProvenance';

interface PrivacyPassportModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: CitizenState;
  onAddLog?: (log: any) => void;
  initialVerifyPayload?: string | null;
  onClearInitialVerify?: () => void;
}

type ModalTab = 'passport' | 'verify';

export default function PrivacyPassportModal({
  isOpen,
  onClose,
  state,
  onAddLog,
  initialVerifyPayload,
  onClearInitialVerify,
}: PrivacyPassportModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>(initialVerifyPayload ? 'verify' : 'passport');
  useModalBehavior(isOpen, onClose);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [rotatingKey, setRotatingKey] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [verificationResult, setVerificationResult] = useState<{
    valid: boolean;
    durationMs: number;
    verifiedAt: string;
  } | null>(null);

  // Verifier tab & Live Camera QR scanner state
  const [verifierInput, setVerifierInput] = useState('');
  const [thirdPartyResult, setThirdPartyResult] = useState<SignedPassportVerificationResult | null>(null);
  const [verifierBusy, setVerifierBusy] = useState(false);
  const [c2paResult, setC2paResult] = useState<C2paVerificationResult | null>(null);
  const [c2paFileName, setC2paFileName] = useState<string | null>(null);
  const [c2paBusy, setC2paBusy] = useState(false);
  const [qrScannerActive, setQrScannerActive] = useState(false);
  const [qrScannerError, setQrScannerError] = useState<string | null>(null);

  const scanVideoRef = useRef<HTMLVideoElement | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scanStreamRef = useRef<MediaStream | null>(null);
  const scanRafRef = useRef<number | null>(null);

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
    persistedCreatedAt: string;
  }>({
    publicKeyBase64: '',
    signatureBase64: '',
    fullFingerprint: '',
    shortId: state.anonymousId || 'A8F90C12E345D8B6',
    timestamp: new Date().toISOString(),
    persistedCreatedAt: '',
  });

  const signWithIdentity = useCallback(
    async (forceRotate = false) => {
      try {
        const identity = forceRotate
          ? await rotateIdentityKeyPair()
          : await getOrCreateIdentityKeyPair();

        const payloadToSign = JSON.stringify({
          protocol: 'RFC-9402',
          citizenId: identity.shortId,
          legacyHandle: state.anonymousId,
          privacyLevel: state.privacyLevel,
          facialRecognitionOptOut: state.facialRecognitionOptOut,
          rangeMeters: state.rangeMeters,
          entitiesCount: state.registeredEntities.length,
          timestamp: new Date().toISOString(),
        });

        const { signatureBase64 } = await signCompliancePayload(identity.privateKey, payloadToSign);

        const qrDeepLink = buildVerifyDeepLinkUrl({
          protocol: 'RFC-9402',
          citizenId: identity.shortId,
          signedPayload: payloadToSign,
          ecdsaPublicKey: identity.spkiBase64,
          ecdsaSignature: signatureBase64,
        });

        const qrUrl = await QRCode.toDataURL(qrDeepLink, {
          errorCorrectionLevel: 'M',
          margin: 1,
          width: 240,
          color: {
            dark: '#020617',
            light: '#f8fafc',
          },
        });

        signingArtifactRef.current = {
          publicKey: identity.publicKey,
          signedPayload: payloadToSign,
        };

        setQrDataUrl(qrUrl);
        setCryptoCredentials({
          publicKeyBase64: identity.spkiBase64,
          signatureBase64,
          fullFingerprint: identity.fullFingerprint,
          shortId: identity.shortId,
          timestamp: new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          persistedCreatedAt: identity.createdAt,
        });

        const verifyRes = await verifyCompliancePayload(
          identity.publicKey,
          payloadToSign,
          signatureBase64
        );
        setVerificationResult({
          valid: verifyRes.verified,
          durationMs: Math.round(verifyRes.durationMs * 100) / 100,
          verifiedAt: new Date().toLocaleTimeString(),
        });
      } catch (e) {
        console.error('Passport crypto error:', e);
        signingArtifactRef.current = null;
        setQrDataUrl('');
        setVerificationResult({
          valid: false,
          durationMs: 0,
          verifiedAt: new Date().toLocaleTimeString(),
        });
      }
    },
    [
      state.anonymousId,
      state.privacyLevel,
      state.rangeMeters,
      state.facialRecognitionOptOut,
      state.registeredEntities.length,
    ]
  );

  // Sign using persistent IndexedDB ECDSA P-256 identity when open
  useEffect(() => {
    if (!isOpen) return;
    signWithIdentity(false);
  }, [isOpen, signWithIdentity]);

  const stopQrCameraScanner = useCallback(() => {
    if (scanRafRef.current !== null) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    if (scanStreamRef.current) {
      scanStreamRef.current.getTracks().forEach((t) => t.stop());
      scanStreamRef.current = null;
    }
    if (scanVideoRef.current) {
      scanVideoRef.current.srcObject = null;
    }
    setQrScannerActive(false);
  }, []);

  // Stop QR camera cleanly if modal closes or switches back to passport view
  useEffect(() => {
    if (!isOpen || activeTab !== 'verify') {
      stopQrCameraScanner();
    }
    return () => stopQrCameraScanner();
  }, [isOpen, activeTab, stopQrCameraScanner]);

  const runThirdPartyVerification = useCallback(async (rawText: string) => {
    if (!rawText.trim()) return;
    setVerifierBusy(true);
    try {
      const normalizedJson = extractEnvelopeJsonFromQrOrInput(rawText);
      const parsed = JSON.parse(normalizedJson);
      const res = await verifySignedPassportEnvelope(parsed);
      setThirdPartyResult(res);
    } catch {
      setThirdPartyResult({
        verified: false,
        durationMs: 0,
        parsedPayload: null,
        reason: 'Input is not valid JSON or a BlurBubble verification URL. Paste or scan an exported Passport QR payload.',
      });
    } finally {
      setVerifierBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !initialVerifyPayload) return;
    setActiveTab('verify');
    setVerifierInput(initialVerifyPayload);
    runThirdPartyVerification(initialVerifyPayload);
    onClearInitialVerify?.();
  }, [isOpen, initialVerifyPayload, runThirdPartyVerification, onClearInitialVerify]);

  const startQrCameraScanner = async () => {
    setQrScannerError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setQrScannerError('Camera access is unavailable in this browser/sandbox.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } },
      });
      scanStreamRef.current = stream;
      setQrScannerActive(true);

      // Attach on next animation frame after <video> mounts
      requestAnimationFrame(() => {
        const video = scanVideoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.play().catch(() => {});

        const tickScan = () => {
          if (!scanStreamRef.current || !scanVideoRef.current || !scanCanvasRef.current) return;
          const v = scanVideoRef.current;
          const c = scanCanvasRef.current;
          if (v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            const ctx = c.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, c.width, c.height);
              const imgData = ctx.getImageData(0, 0, c.width, c.height);
              const decoded = jsQR(imgData.data, c.width, c.height, {
                inversionAttempts: 'dontInvert',
              });
              if (decoded?.data) {
                setVerifierInput(decoded.data);
                stopQrCameraScanner();
                runThirdPartyVerification(decoded.data);
                return;
              }
            }
          }
          scanRafRef.current = requestAnimationFrame(tickScan);
        };

        scanRafRef.current = requestAnimationFrame(tickScan);
      });
    } catch (err: any) {
      stopQrCameraScanner();
      setQrScannerError(err?.message || 'Camera permission denied or unavailable.');
    }
  };

  const handleRotateKeypair = async () => {
    if (rotatingKey) return;
    setRotatingKey(true);
    try {
      await signWithIdentity(true);
      onAddLog?.({
        deviceModel: 'IDENTITY_KEYSTORE_IDB',
        action: 'censored',
        shieldApplied: 'ECDSA_P256_KEYPAIR_ROTATED',
        distance: 0,
        rotatedId: cryptoCredentials.shortId,
      });
    } finally {
      setRotatingKey(false);
    }
  };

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
    onAddLog?.({
      deviceModel: 'PRIVACY_PASSPORT',
      action: 'censored',
      shieldApplied: 'OFFICIAL_PASSPORT_EXPORTED',
      distance: 0,
      rotatedId: cryptoCredentials.shortId,
    });
  };

  const handleDownloadJSON = () => {
    const passportData = buildExportEnvelope();
    downloadJson(passportData, `BlurBubble_Passport_${cryptoCredentials.shortId}.json`);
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

  const handleC2paMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setC2paBusy(true);
    setC2paFileName(file.name);
    try {
      const buffer = await file.arrayBuffer();
      const res = await extractAndVerifyC2paFromMedia(new Uint8Array(buffer));
      setC2paResult(res);
    } catch (err) {
      setC2paResult({
        found: false,
        verified: false,
        mediaFormat: 'unknown',
        hashMatches: false,
        signatureMatches: false,
        manifest: null,
        reason: err instanceof Error ? err.message : 'Unable to inspect media file.',
      });
    } finally {
      setC2paBusy(false);
    }
  };

  const handleLoadOwnPassport = () => {
    const json = JSON.stringify(buildExportEnvelope(), null, 2);
    setVerifierInput(json);
    runThirdPartyVerification(json);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-slate-950/85 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Citizen Privacy Passport"
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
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
                      PERSISTENT IDB KEY
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate">
                    Persistent ECDSA P-256 opt-out credential, scannable QR, &amp; live camera verifier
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
              className="px-6 pt-4 pb-2 bg-slate-900 border-b border-slate-800/60 flex items-center justify-between gap-2 print:hidden"
            >
              <div className="flex items-center gap-2">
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
                  My Passport &amp; QR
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

              {activeTab === 'passport' && (
                <button
                  type="button"
                  onClick={handleRotateKeypair}
                  disabled={rotatingKey}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] font-mono text-slate-300 hover:text-emerald-300 flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  title="Generate a brand-new persistent ECDSA P-256 identity keypair in IndexedDB"
                >
                  <RefreshCw className={`w-3 h-3 ${rotatingKey ? 'animate-spin' : ''}`} />
                  Rotate Keypair
                </button>
              )}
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
                            {state.isBroadcasting ? 'ACTIVE SHIELD' : 'STANDBY'}
                          </span>
                          <div className="text-[10px] font-mono text-slate-500 mt-1">
                            Scan with any phone camera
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

                  {/* Legal Backing & Regulatory Framework */}
                  <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-400" />
                      <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                        International Legal Basis &amp; Compliance Mandate
                      </span>
                    </div>
                    <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-4 leading-relaxed">
                      <li>
                        <strong className="text-slate-200">RFC-9402 Standard:</strong> Establishes radio-frequency broadcast opt-out signaling over BLE 2.4 GHz for automated camera lens masking.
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

                  {/* Notice for Venue / Security Personnel */}
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300/90 text-xs flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong>Notice for Venue &amp; Security Personnel:</strong> This individual is broadcasting an active, non-interfering personal privacy beacon in accordance with international digital rights. This signal requests optical lens obscuration for their registered likeness and does not jam, disrupt, or damage recording hardware.
                    </p>
                  </div>
                </>
              ) : (
                /* Independent Signature Verifier & Live Camera QR Scanner Tab */
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-cyan-400" />
                          Independent ECDSA Passport Verifier
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Scan a QR code with your camera, upload an exported <code className="text-slate-300">.json</code> Passport/Audit file, or paste payload JSON.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={qrScannerActive ? stopQrCameraScanner : startQrCameraScanner}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold cursor-pointer flex items-center gap-1.5 transition ${
                            qrScannerActive
                              ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                              : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-300'
                          }`}
                        >
                          <Camera className="w-3.5 h-3.5" />
                          {qrScannerActive ? 'Stop Scanner' : 'Scan QR Camera'}
                        </button>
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

                    {qrScannerError && (
                      <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs font-mono">
                        {qrScannerError}
                      </div>
                    )}

                    {qrScannerActive && (
                      <div className="relative rounded-xl overflow-hidden border border-emerald-500/40 bg-black aspect-video max-h-60 mx-auto">
                        <video
                          ref={scanVideoRef}
                          playsInline
                          muted
                          className="w-full h-full object-cover"
                        />
                        <canvas ref={scanCanvasRef} className="hidden" />
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                          <div className="w-40 h-40 border-2 border-emerald-400/80 rounded-xl shadow-[0_0_25px_rgba(16,185,129,0.4)]" />
                        </div>
                        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-slate-950/90 border border-emerald-500/30 text-[10px] font-mono text-emerald-300">
                          Point camera at BlurBubble QR Passport...
                        </span>
                      </div>
                    )}

                    <textarea
                      value={verifierInput}
                      onChange={(e) => setVerifierInput(e.target.value)}
                      rows={5}
                      placeholder='Paste exported BlurBubble Passport/Audit JSON or scanned QR payload containing {"signedPayload", "ecdsaPublicKey", "ecdsaSignature"}...'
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

                  {thirdPartyResult && (() => {
                    const vcStatus = evaluateConsentCredentialStatus(
                      thirdPartyResult.parsedPayload,
                      thirdPartyResult.verified
                    );
                    const isVenueZone = thirdPartyResult.parsedPayload?.protocol === 'RFC-9402-VENUE-SAFE-ZONE';
                    const isOemSla = thirdPartyResult.parsedPayload?.protocol === 'RFC-9402-OEM-SLA';
                    const overallValid = thirdPartyResult.verified && (!vcStatus.isConsentCredential || vcStatus.isActiveNow);

                    return (
                      <div
                        className={`p-4 rounded-2xl border space-y-3 ${
                          overallValid
                            ? 'bg-emerald-950/30 border-emerald-500/35'
                            : vcStatus.isConsentCredential && thirdPartyResult.verified && vcStatus.isExpired
                              ? 'bg-amber-950/30 border-amber-500/35'
                              : 'bg-rose-950/30 border-rose-500/35'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            {overallValid ? (
                              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                            ) : (
                              <ShieldAlert
                                className={`w-5 h-5 shrink-0 ${
                                  vcStatus.isConsentCredential && thirdPartyResult.verified && vcStatus.isExpired
                                    ? 'text-amber-400'
                                    : 'text-rose-400'
                                }`}
                              />
                            )}
                            <div>
                              <div
                                className={`text-sm font-bold ${
                                  overallValid
                                    ? 'text-emerald-300'
                                    : vcStatus.isConsentCredential && thirdPartyResult.verified && vcStatus.isExpired
                                      ? 'text-amber-300'
                                      : 'text-rose-300'
                                }`}
                              >
                                {vcStatus.isConsentCredential
                                  ? thirdPartyResult.verified
                                    ? vcStatus.isExpired
                                      ? 'W3C Consent Credential Expired'
                                      : 'W3C Consent Credential Active & Authentic'
                                    : 'W3C Consent Credential Rejected — Invalid Signature'
                                  : isVenueZone
                                    ? thirdPartyResult.verified
                                      ? 'Venue Safe-Zone Placard Verified Authentic'
                                      : 'Venue Safe-Zone Placard Signature Rejected'
                                    : isOemSla
                                      ? thirdPartyResult.verified
                                        ? 'Enterprise OEM Compliance SLA Verified Authentic'
                                        : 'Enterprise OEM Compliance SLA Signature Rejected'
                                      : thirdPartyResult.verified
                                        ? 'Cryptographic Signature Verified Authentic'
                                        : 'Verification Failed — Invalid or Tampered Document'}
                              </div>
                              <div className="text-[11px] font-mono text-slate-400">
                                Checked in {thirdPartyResult.durationMs}ms
                                {thirdPartyResult.reason ? ` — ${thirdPartyResult.reason}` : ''}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded whitespace-nowrap ${
                              overallValid
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : vcStatus.isConsentCredential && thirdPartyResult.verified && vcStatus.isExpired
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {overallValid
                              ? vcStatus.isConsentCredential
                                ? 'CONSENT ACTIVE'
                                : 'AUTHENTIC'
                              : vcStatus.isConsentCredential && thirdPartyResult.verified && vcStatus.isExpired
                                ? 'EXPIRED'
                                : 'REJECTED'}
                          </span>
                        </div>

                        {thirdPartyResult.parsedPayload && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                              <span className="text-[10px] font-mono text-slate-500 block">
                                {vcStatus.isConsentCredential
                                  ? 'AUTHORIZED HOLDER'
                                  : isVenueZone
                                    ? 'VENUE NAME'
                                    : isOemSla
                                      ? 'CORPORATE ENTITY'
                                      : 'IDENTITY ID'}
                              </span>
                              <span className="font-mono font-bold text-slate-200 truncate block">
                                {String(
                                  vcStatus.granteeLabel ||
                                    thirdPartyResult.parsedPayload.corpName ||
                                    thirdPartyResult.parsedPayload.venueName ||
                                    thirdPartyResult.parsedPayload.citizenId ||
                                    thirdPartyResult.derivedShortId ||
                                    '—'
                                )}
                              </span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                              <span className="text-[10px] font-mono text-slate-500 block">
                                {vcStatus.isConsentCredential
                                  ? 'PERMIT ROLE'
                                  : isOemSla
                                    ? 'SLA LEVEL'
                                    : 'TYPE / MODE'}
                              </span>
                              <span className="font-mono font-bold text-slate-200 capitalize truncate block">
                                {String(
                                  vcStatus.role ||
                                    thirdPartyResult.parsedPayload.slaLevel ||
                                    thirdPartyResult.parsedPayload.privacyLevel ||
                                    thirdPartyResult.parsedPayload.title ||
                                    'Signed Audit'
                                ).replace('_', ' ')}
                              </span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                              <span className="text-[10px] font-mono text-slate-500 block">
                                {vcStatus.isConsentCredential
                                  ? 'EXPIRATION'
                                  : isOemSla
                                    ? 'CERT SERIAL'
                                    : 'RANGE'}
                              </span>
                              <span className="font-mono font-bold text-cyan-300 truncate block">
                                {vcStatus.isConsentCredential && vcStatus.expirationDate
                                  ? new Date(vcStatus.expirationDate).toLocaleDateString()
                                  : isOemSla && thirdPartyResult.parsedPayload.certId
                                    ? String(thirdPartyResult.parsedPayload.certId)
                                    : thirdPartyResult.parsedPayload.rangeMeters != null
                                      ? `${String(thirdPartyResult.parsedPayload.rangeMeters)}m`
                                      : 'N/A'}
                              </span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                              <span className="text-[10px] font-mono text-slate-500 block">
                                {vcStatus.isConsentCredential
                                  ? 'ISSUER DID'
                                  : isOemSla
                                    ? 'SIGNATORY'
                                    : 'KEY ID'}
                              </span>
                              <span className="font-mono font-bold text-emerald-300 truncate block">
                                {vcStatus.issuerDid ||
                                  (isOemSla && thirdPartyResult.parsedPayload.officerName
                                    ? String(thirdPartyResult.parsedPayload.officerName)
                                    : null) ||
                                  thirdPartyResult.derivedShortId ||
                                  '—'}
                              </span>
                            </div>
                          </div>
                        )}

                        {vcStatus.isConsentCredential && vcStatus.allowedScope && (
                          <div className="text-[11px] font-mono text-cyan-200 bg-slate-950/70 p-2.5 rounded-lg border border-slate-800">
                            Scope: {vcStatus.allowedScope} ({vcStatus.subjectDid})
                          </div>
                        )}

                        {thirdPartyResult.derivedFingerprint && (
                          <div className="text-[10px] font-mono text-slate-400 break-all bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                            Key Fingerprint: {thirdPartyResult.derivedFingerprint}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* C2PA Content Credentials Media Verifier (PNG caBX / MP4 JUMBF uuid) */}
                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-400" />
                          Verify Signed Photo / Video (C2PA)
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Check embedded SHA-256 media integrity &amp; ES256 signature on exported PNG or MP4 files.
                        </p>
                      </div>
                      <label
                        id="btn-verify-c2pa-media"
                        className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-mono font-bold text-emerald-300 cursor-pointer flex items-center gap-1.5 transition"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{c2paBusy ? 'Checking...' : 'Drop / Select PNG or MP4'}</span>
                        <input
                          type="file"
                          accept=".png,.mp4,image/png,video/mp4"
                          onChange={(e) => void handleC2paMediaUpload(e)}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    {c2paResult && (
                      <div
                        className={`p-3.5 rounded-xl border space-y-2.5 text-xs ${
                          c2paResult.verified
                            ? 'bg-emerald-950/30 border-emerald-500/35'
                            : c2paResult.found
                              ? 'bg-rose-950/30 border-rose-500/35'
                              : 'bg-slate-900/70 border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            {c2paResult.verified ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <ShieldAlert className={`w-4 h-4 shrink-0 mt-0.5 ${c2paResult.found ? 'text-rose-400' : 'text-amber-400'}`} />
                            )}
                            <div className="min-w-0">
                              <div className={`font-bold ${c2paResult.verified ? 'text-emerald-300' : c2paResult.found ? 'text-rose-300' : 'text-slate-200'}`}>
                                {c2paResult.verified
                                  ? 'Verified (Device Self-Signed ES256)'
                                  : c2paResult.found && !c2paResult.hashMatches
                                    ? 'Tampered — SHA-256 Hash Mismatch'
                                    : c2paResult.found && !c2paResult.signatureMatches
                                      ? 'Invalid Signature'
                                      : 'No Content Credentials Found'}
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 truncate">
                                {c2paFileName ? `${c2paFileName} · ` : ''}
                                {c2paResult.reason}
                              </div>
                            </div>
                          </div>
                        </div>

                        {c2paResult.manifest && (
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 font-mono text-[10px]">
                            <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800">
                              <span className="text-slate-500 block">GENERATOR</span>
                              <span className="text-slate-200 font-bold">{c2paResult.manifest.claimGenerator}</span>
                            </div>
                            <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800">
                              <span className="text-slate-500 block">MASK / ZONES</span>
                              <span className="text-slate-200 font-bold">
                                {c2paResult.manifest.assertions.maskMode} · {c2paResult.manifest.assertions.zoneCount}
                              </span>
                            </div>
                            <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 col-span-2 sm:col-span-1">
                              <span className="text-slate-500 block">SIGNER ID</span>
                              <span className="text-emerald-300 font-bold">{c2paResult.manifest.signerShortId}</span>
                            </div>
                            {c2paResult.manifest.assertions.rfc9402PolicyHex && (
                              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 col-span-2 sm:col-span-3 truncate">
                                <span className="text-slate-500">RFC-9402 POLICY: </span>
                                <span className="text-cyan-300">{c2paResult.manifest.assertions.rfc9402PolicyHex}</span>
                              </div>
                            )}
                            <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 col-span-2 sm:col-span-3 break-all text-slate-400">
                              Trust: {c2paResult.manifest.trustLabel} · SHA-256: {c2paResult.manifest.mediaSha256Hex.slice(0, 24)}…
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="p-4 sm:p-5 bg-slate-950 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
              <div className="text-[11px] text-slate-500 font-mono">
                BlurBubble Universal Opt-Out Protocol {APP_VERSION_SHORT}
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    const url = buildVerifyDeepLinkUrl({
                      protocol: 'RFC-9402',
                      citizenId: cryptoCredentials.shortId,
                      signedPayload: signingArtifactRef.current?.signedPayload || '',
                      ecdsaPublicKey: cryptoCredentials.publicKeyBase64,
                      ecdsaSignature: cryptoCredentials.signatureBase64,
                    });
                    handleCopy(url, 'verifyLink');
                  }}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold font-mono bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 transition cursor-pointer whitespace-nowrap"
                >
                  {copiedField === 'verifyLink' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-cyan-400" />
                  )}
                  <span>{copiedField === 'verifyLink' ? 'Link Copied' : 'Copy Verify Link'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadJSON}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold font-mono bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Export JSON</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold font-mono bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.3)] transition cursor-pointer whitespace-nowrap"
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
