import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useModalBehavior } from '../hooks/useModalBehavior';
import { APP_VERSION_SHORT } from '../lib/appVersion';
import { downloadJson } from '../lib/downloadBlob';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {
  Check,
  Copy,
  Download,
  Printer,
  QrCode,
  RefreshCw,
  Shield,
  ShieldCheck,
  X,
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
import {
  buildVerifyDeepLinkUrl,
  extractEnvelopeJsonFromQrOrInput,
} from '../lib/qrDeepLink';
import {
  extractAndVerifyC2paFromMedia,
  type C2paVerificationResult,
} from '../lib/c2paProvenance';
import { PassportCertificateTab } from './passport/PassportCertificateTab';
import { PassportVerifierTab } from './passport/PassportVerifierTab';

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
    title: 'BlurBubble BB-BLE-v1 Universal Opt-Out Passport',
    standard: 'BB-BLE-v1 Decentralized Bystander Protection',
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
      'BB-BLE-v1 Section 4.2: In-situ Radio Broadcast Opt-Out Signals',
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
                <PassportCertificateTab
                  state={state}
                  cryptoCredentials={cryptoCredentials}
                  qrDataUrl={qrDataUrl}
                  copiedField={copiedField}
                  handleCopy={handleCopy}
                  verificationResult={verificationResult}
                  isVerifying={isVerifying}
                  handleManualReverify={handleManualReverify}
                />
              ) : (
                <PassportVerifierTab
                  qrScannerActive={qrScannerActive}
                  qrScannerError={qrScannerError}
                  stopQrCameraScanner={stopQrCameraScanner}
                  startQrCameraScanner={startQrCameraScanner}
                  handleVerifierFileUpload={handleVerifierFileUpload}
                  handleLoadOwnPassport={handleLoadOwnPassport}
                  scanVideoRef={scanVideoRef}
                  scanCanvasRef={scanCanvasRef}
                  verifierInput={verifierInput}
                  setVerifierInput={setVerifierInput}
                  verifierBusy={verifierBusy}
                  runThirdPartyVerification={runThirdPartyVerification}
                  thirdPartyResult={thirdPartyResult}
                  c2paBusy={c2paBusy}
                  c2paFileName={c2paFileName}
                  c2paResult={c2paResult}
                  handleC2paMediaUpload={handleC2paMediaUpload}
                />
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
