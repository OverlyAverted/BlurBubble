import { CheckCircle2, CreditCard, KeyRound, ShieldCheck, Wallet } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  buildOpenId4VpPresentation,
  createSaltedAttributeCommitment,
  verifySaltedAttributeCommitment,
  type CommitmentClaimType,
  type SaltedAttributeCommitment,
} from '../../lib/trustStandards';

interface TrustStatus {
  caC2paConfigured: boolean;
  tsaConfigured: boolean;
  stripeConfigured: boolean;
  healthMonitoringConfigured: boolean;
}

interface TrustEcosystemPanelProps {
  venueName: string;
  signerShortId: string;
  onDownloadFile: (filename: string, content: string, mime: string) => void;
  onBanner: (msg: string) => void;
}

export const TrustEcosystemPanel: React.FC<TrustEcosystemPanelProps> = ({
  venueName,
  signerShortId,
  onDownloadFile,
  onBanner,
}) => {
  const [status, setStatus] = useState<TrustStatus | null>(null);
  const [claimType, setClaimType] = useState<CommitmentClaimType>('bystander_opt_in');
  const [proof, setProof] = useState<SaltedAttributeCommitment | null>(null);
  const [proofVerified, setProofVerified] = useState<boolean | null>(null);
  const [cosignStatus, setCosignStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetch('/api/trust/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.ok) {
          setStatus({
            caC2paConfigured: Boolean(data.caC2paConfigured),
            tsaConfigured: Boolean(data.tsaConfigured),
            stripeConfigured: Boolean(data.stripeConfigured),
            healthMonitoringConfigured: Boolean(data.healthMonitoringConfigured),
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleGenerateCommitment = async () => {
    const next = await createSaltedAttributeCommitment(claimType, true);
    const verified = await verifySaltedAttributeCommitment(next, true);
    setProof(next);
    setProofVerified(verified);
    onBanner(`Generated and verified salted SHA-256 commitment (${next.claimType}).`);
  };

  const handleExportOpenId4Vp = () => {
    const holderDid = `did:blur:${signerShortId.toLowerCase().replace(/[^a-z0-9]/g, '') || 'local'}`;
    const vp = buildOpenId4VpPresentation({
      holderDid,
      credentialPayload: {
        type: ['VerifiableCredential', 'BlurBubbleSafeZoneConsent'],
        issuer: holderDid,
        credentialSubject: {
          venueName,
          consentClaim: claimType,
          commitmentHex: proof?.commitmentHex || null,
        },
      },
    });
    onDownloadFile(
      'blurbubble-oid4vp-presentation.json',
      JSON.stringify(vp, null, 2),
      'application/json'
    );
    onBanner('Exported OpenID4VP-compatible presentation bundle.');
  };

  const handleTestCosignEndpoint = async () => {
    setCosignStatus('Checking /api/trust/c2pa-cosign...');
    const sampleDigest = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    try {
      const res = await fetch('/api/trust/c2pa-cosign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaSha256Hex: sampleDigest, maskMode: 'strict_blur' }),
      });
      const data = await res.json();
      if (res.ok && data?.signatureBase64) {
        setCosignStatus(`CA co-sign active (cert ${String(data.certSha256Hex).slice(0, 12)}...).`);
      } else {
        setCosignStatus(data?.error || 'CA cert not configured — using offline self-signed ES256.');
      }
    } catch {
      setCosignStatus('Unable to reach co-sign endpoint — offline self-signed ES256 active.');
    }
  };

  return (
    <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-white">
            Trust Standards, OpenID4VP &amp; Enterprise Readiness
          </h3>
        </div>
        <span className="text-[10px] font-mono text-slate-400">
          Offline self-signed ES256 always active
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Privacy-preserving attribute commitment */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-300">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Salted Privacy Commitment</span>
          </div>
          <select
            value={claimType}
            onChange={(e) => setClaimType(e.target.value as CommitmentClaimType)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-200"
          >
            <option value="bystander_opt_in">Bystander Opt-In</option>
            <option value="over_18_attested">Over-18 Attested</option>
            <option value="venue_authorized">Venue Authorized</option>
          </select>
          <button
            id="btn-generate-privacy-commitment"
            type="button"
            onClick={() => void handleGenerateCommitment()}
            className="w-full py-2 rounded-lg text-[11px] font-mono font-bold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 transition cursor-pointer"
          >
            Generate &amp; Verify Proof
          </button>
          {proof && (
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-[9px] font-mono space-y-1">
              <div className="text-slate-300 break-all">SHA-256: {proof.commitmentHex.slice(0, 28)}...</div>
              <div className="text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>{proofVerified ? 'Verified locally (salted hash, not zk-SNARK)' : 'Verification failed'}</span>
              </div>
            </div>
          )}
        </div>

        {/* OpenID4VP presentation & CA co-sign */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-sky-300">
            <Wallet className="w-3.5 h-3.5" />
            <span>OpenID4VP &amp; CA C2PA Hook</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Bundle consent credentials for digital wallets or test digest-only server C2PA co-signing.
          </p>
          <div className="space-y-2">
            <button
              id="btn-export-oid4vp"
              type="button"
              onClick={handleExportOpenId4Vp}
              className="w-full py-2 px-3 rounded-lg text-[11px] font-mono font-bold bg-slate-950 hover:bg-slate-800 border border-slate-700 text-sky-300 transition cursor-pointer"
            >
              Export OpenID4VP Bundle
            </button>
            <button
              id="btn-test-c2pa-cosign"
              type="button"
              onClick={() => void handleTestCosignEndpoint()}
              className="w-full py-2 px-3 rounded-lg text-[11px] font-mono font-bold bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 transition cursor-pointer"
            >
              Probe CA Co-Sign Endpoint
            </button>
          </div>
          {cosignStatus && <p className="text-[10px] font-mono text-slate-300">{cosignStatus}</p>}
        </div>

        {/* Honest Infrastructure / OEM Billing Readiness */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-amber-300">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Infrastructure &amp; OEM Status</span>
          </div>
          <div className="space-y-1.5 text-[10px] font-mono">
            {[
              ['CA-Backed C2PA', status?.caC2paConfigured],
              ['RFC 3161 TSA', status?.tsaConfigured],
              ['Stripe OEM Billing', status?.stripeConfigured],
              ['Crash Monitoring', status?.healthMonitoringConfigured],
            ].map(([label, ok]) => (
              <div key={String(label)} className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5">
                <span className="text-slate-400">{label}</span>
                <span className={ok ? 'text-emerald-400 font-bold' : 'text-amber-300'}>
                  {status === null ? '...' : ok ? 'Configured' : 'Optional / Off'}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-slate-400 leading-snug">
            Consumer PWA remains free under GPLv3; commercial SDK pilots use Request Quote until Stripe is configured.
          </p>
        </div>
      </div>
    </div>
  );
};
