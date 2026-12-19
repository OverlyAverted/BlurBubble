import React, { useState } from 'react';
import QRCode from 'qrcode';
import { BadgeCheck, Clock, Download, ScanLine } from 'lucide-react';
import {
  ConsentSubjectRole,
  SignedW3CConsentCredential,
  issueSignedConsentCredential,
  formatBlurDid,
} from '../../lib/w3cConsentDid';
import { slugifyVenueName } from '../../lib/venueCompliance';
import { buildVerifyDeepLinkUrl } from '../../lib/qrDeepLink';

interface VenueW3CConsentPanelProps {
  signerShortId: string;
  venueName: string;
  defaultVenueName: string;
  rangeMeters: number;
  onAddLog?: (log: any) => void;
  onOpenPassport?: () => void;
  onBanner: (msg: string) => void;
  onDownloadFile: (content: string | Blob, filename: string, mimeType: string) => void;
}

export const VenueW3CConsentPanel: React.FC<VenueW3CConsentPanelProps> = ({
  signerShortId,
  venueName,
  defaultVenueName,
  rangeMeters,
  onAddLog,
  onOpenPassport,
  onBanner,
  onDownloadFile,
}) => {
  const [vcGranteeName, setVcGranteeName] = useState<string>('Alex Rivera (Official Photographer)');
  const [vcRole, setVcRole] = useState<ConsentSubjectRole>('Venue Accredited Media');
  const [vcValidHours, setVcValidHours] = useState<number>(24);
  const [vcScope, setVcScope] = useState<string>('Event stage & portrait capture — zero facial indexing');
  const [vcIssuedCred, setVcIssuedCred] = useState<SignedW3CConsentCredential | null>(null);
  const [vcQrUrl, setVcQrUrl] = useState<string>('');
  const [vcBusy, setVcBusy] = useState<boolean>(false);

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <BadgeCheck className="w-4 h-4" />
            <span>W3C Decentralized Consent Pass • {formatBlurDid(signerShortId)}</span>
          </div>
          <h3 className="text-lg font-bold text-white">
            Authorized Creator &amp; Family Photographer Whitelist Issuer
          </h3>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Issue time-limited, cryptographically signed W3C Verifiable Credentials (<code className="text-cyan-300">W3C-DID-CONSENT-VC</code>) so approved family photographers, school staff, or event creators can film safely inside your Safe Zone without triggering blanket redaction.
          </p>
        </div>

        <button
          type="button"
          id="btn-issue-w3c-consent-pass"
          disabled={vcBusy}
          onClick={async () => {
            setVcBusy(true);
            try {
              const issued = await issueSignedConsentCredential({
                granteeLabel: vcGranteeName,
                role: vcRole,
                allowedScope: vcScope,
                venueOrHousehold: venueName.trim() || defaultVenueName,
                validHours: vcValidHours,
              });
              const compactVcQr = buildVerifyDeepLinkUrl({
                protocol: 'W3C-DID-CONSENT-VC',
                issuer: issued.issuer,
                granteeDid: issued.credentialSubject.id,
                signedPayload: issued.signedPayload,
                ecdsaPublicKey: issued.ecdsaPublicKey,
                ecdsaSignature: issued.ecdsaSignature,
              });
              const qr = await QRCode.toDataURL(compactVcQr, {
                errorCorrectionLevel: 'M',
                margin: 1,
                width: 300,
                color: { dark: '#020617', light: '#f8fafc' },
              });
              setVcIssuedCred(issued);
              setVcQrUrl(qr);
              onAddLog?.({
                id: `vc_${Date.now()}`,
                timestamp: new Date().toLocaleTimeString(),
                scannerDevice: 'W3C DID Consent Issuer',
                deviceType: 'smartphone',
                actionTaken: 'W3C_CONSENT_ISSUED',
                privacyApplied: 'none',
                distanceMeters: rangeMeters,
                details: `Issued ${vcValidHours}h W3C Consent Pass to ${issued.credentialSubject.label} (${issued.credentialSubject.id}).`,
              });
              onBanner(`Issued signed W3C Consent Credential for "${issued.credentialSubject.label}".`);
            } catch (err) {
              console.error('Failed issuing W3C Consent VC:', err);
            } finally {
              setVcBusy(false);
            }
          }}
          className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-mono font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer whitespace-nowrap self-start md:self-center"
        >
          <BadgeCheck className="w-4 h-4" />
          <span>{vcBusy ? 'Signing Credential...' : 'Issue Signed Consent Pass'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 block">
            <span className="text-xs font-mono text-slate-400 uppercase">Authorized Grantee Name</span>
            <input
              id="input-vc-grantee"
              type="text"
              value={vcGranteeName}
              onChange={(e) => setVcGranteeName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500/60"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-mono text-slate-400 uppercase">Permit Role</span>
            <select
              id="select-vc-role"
              value={vcRole}
              onChange={(e) => setVcRole(e.target.value as ConsentSubjectRole)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500/60"
            >
              <option value="Venue Accredited Media">Venue Accredited Media</option>
              <option value="Family Photographer">Family Photographer</option>
              <option value="School Event Staff">School Event Staff</option>
              <option value="Caregiver / Guardian">Caregiver / Guardian</option>
            </select>
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-mono text-slate-400 uppercase">Allowed Capture Scope</span>
            <input
              id="input-vc-scope"
              type="text"
              value={vcScope}
              onChange={(e) => setVcScope(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500/60"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-mono text-slate-400 uppercase flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400" /> Expiration Window
            </span>
            <select
              id="select-vc-hours"
              value={vcValidHours}
              onChange={(e) => setVcValidHours(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white font-mono focus:outline-none focus:border-cyan-500/60"
            >
              <option value={2}>2 Hours (Short Event)</option>
              <option value={24}>24 Hours (Day Pass)</option>
              <option value={168}>7 Days (Weekly Press)</option>
              <option value={720}>30 Days (Monthly Staff)</option>
            </select>
          </label>
        </div>

        <div className="lg:col-span-5">
          {vcIssuedCred ? (
            <div className="p-4 rounded-2xl bg-slate-950 border border-cyan-500/35 flex flex-col sm:flex-row items-center gap-4">
              {vcQrUrl && (
                <img
                  src={vcQrUrl}
                  alt={`W3C Consent QR Pass for ${vcIssuedCred.credentialSubject.label}`}
                  className="w-28 h-28 rounded-xl bg-slate-50 p-1.5 shrink-0 border border-cyan-500/40"
                />
              )}
              <div className="space-y-2 min-w-0 flex-1 text-xs">
                <div className="font-bold text-white truncate">
                  {vcIssuedCred.credentialSubject.label}
                </div>
                <div className="font-mono text-[11px] text-cyan-300 truncate">
                  {vcIssuedCred.credentialSubject.id}
                </div>
                <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                  Expires: {new Date(vcIssuedCred.expirationDate).toLocaleString()}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    id="btn-download-w3c-vc-json"
                    onClick={() => {
                      const slug = slugifyVenueName(vcIssuedCred.credentialSubject.label);
                      onDownloadFile(
                        JSON.stringify(vcIssuedCred, null, 2),
                        `${slug}.blurbubble-consent-vc.json`,
                        'application/json'
                      );
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 font-mono font-bold text-[11px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .json</span>
                  </button>
                  {onOpenPassport && (
                    <button
                      type="button"
                      onClick={onOpenPassport}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <ScanLine className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Verify</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400 leading-relaxed">
              Click <strong className="text-white">Issue Signed Consent Pass</strong> to mint an offline-verifiable W3C ECDSA P-256 credential QR code and JSON file for authorized filming.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
