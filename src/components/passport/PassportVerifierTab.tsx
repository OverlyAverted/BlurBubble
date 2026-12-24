import { Camera, CheckCircle2, ShieldAlert, ShieldCheck, Upload } from 'lucide-react';
import type React from 'react';
import type { C2paVerificationResult } from '../../lib/c2paProvenance';
import type { SignedPassportVerificationResult } from '../../lib/privacyCrypto';
import { evaluateConsentCredentialStatus } from '../../lib/w3cConsentDid';

interface PassportVerifierTabProps {
  qrScannerActive: boolean;
  qrScannerError: string | null;
  stopQrCameraScanner: () => void;
  startQrCameraScanner: () => void;
  handleVerifierFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleLoadOwnPassport: () => void;
  scanVideoRef: React.RefObject<HTMLVideoElement | null>;
  scanCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  verifierInput: string;
  setVerifierInput: (value: string) => void;
  verifierBusy: boolean;
  runThirdPartyVerification: (rawText: string) => void;
  thirdPartyResult: SignedPassportVerificationResult | null;
  c2paBusy: boolean;
  c2paFileName: string | null;
  c2paResult: C2paVerificationResult | null;
  handleC2paMediaUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function PassportVerifierTab({
  qrScannerActive,
  qrScannerError,
  stopQrCameraScanner,
  startQrCameraScanner,
  handleVerifierFileUpload,
  handleLoadOwnPassport,
  scanVideoRef,
  scanCanvasRef,
  verifierInput,
  setVerifierInput,
  verifierBusy,
  runThirdPartyVerification,
  thirdPartyResult,
  c2paBusy,
  c2paFileName,
  c2paResult,
  handleC2paMediaUpload,
}: PassportVerifierTabProps) {
  return (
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
            <video ref={scanVideoRef} playsInline muted className="w-full h-full object-cover" />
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
                    <span className="text-slate-500">BB-BLE-v1 POLICY: </span>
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
  );
}
