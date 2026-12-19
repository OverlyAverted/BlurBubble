import React, { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Cpu,
  FileJson,
  FileText,
  MailCheck,
  Send,
} from 'lucide-react';
import { PrivacyLevel } from '../../types';
import {
  LicenseTrack,
  VenueCoverageEstimate,
  VenueSectorId,
  buildVenuePilotRfqSummary,
  slugifyVenueName,
  validatePilotRequest,
} from '../../lib/venueCompliance';

interface VenuePilotRfqPanelProps {
  venueName: string;
  sectorId: VenueSectorId;
  contactEmail: string;
  onChangeContactEmail: (email: string) => void;
  floorAreaSqm: number;
  entryPoints: number;
  rangeMeters: number;
  privacyLevel: PrivacyLevel;
  licenseTrack: LicenseTrack;
  coverage: VenueCoverageEstimate;
  signerShortId: string;
  signedEnvelope: Record<string, unknown> | null;
  onOpenSiliconLab?: () => void;
  onAddLog?: (log: any) => void;
  onBanner: (msg: string) => void;
  onDownloadFile: (content: string | Blob, filename: string, mimeType: string) => void;
}

export const VenuePilotRfqPanel: React.FC<VenuePilotRfqPanelProps> = ({
  venueName,
  sectorId,
  contactEmail,
  onChangeContactEmail,
  floorAreaSqm,
  entryPoints,
  rangeMeters,
  privacyLevel,
  licenseTrack,
  coverage,
  signerShortId,
  signedEnvelope,
  onOpenSiliconLab,
  onAddLog,
  onBanner,
  onDownloadFile,
}) => {
  const [pilotContactName, setPilotContactName] = useState<string>('Operations & Privacy Lead');
  const [pilotNotes, setPilotNotes] = useState<string>('');
  const [pilotBusy, setPilotBusy] = useState<boolean>(false);
  const [pilotError, setPilotError] = useState<string | null>(null);
  const [pilotResponse, setPilotResponse] = useState<{
    pilotRefId: string;
    simulated: boolean;
    status: string;
    message: string;
    timestamp: string;
    rfqSummary: string;
  } | null>(null);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
            <Building2 className="w-4 h-4" /> Step 6 — Commercial Anchor Pilot &amp; Hardware Batch RFQ
          </div>
          <h3 className="text-lg font-bold text-white">
            Order Pre-Flashed Beacon Batches or Provision Locally
          </h3>
          <p className="text-xs text-slate-400">
            Lock in your calculated anchor batch ({coverage.recommendedAnchors} unit
            {coverage.recommendedAnchors === 1 ? '' : 's'}), generate a signed hardware RFQ spec, or jump straight to the Silicon Bench to flash beacons over USB.
          </p>
        </div>
        {onOpenSiliconLab && (
          <button
            type="button"
            id="btn-jump-silicon-lab"
            onClick={onOpenSiliconLab}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-emerald-500/35 text-emerald-300 font-mono font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer whitespace-nowrap self-start md:self-center"
          >
            <Cpu className="w-4 h-4" />
            <span>Flash Pilot Batch in Silicon Lab</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
          <div className="text-slate-400 uppercase text-[10px]">Recommended Batch</div>
          <div className="text-white font-bold text-base tabular-nums mt-0.5">
            {coverage.recommendedAnchors} Anchor{coverage.recommendedAnchors === 1 ? '' : 's'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
          <div className="text-slate-400 uppercase text-[10px]">License Track</div>
          <div className="text-emerald-300 font-bold text-sm mt-1 truncate">
            {licenseTrack === 'gpl_community' ? 'GNU GPLv3 Self-Hosted' : 'Commercial Facility Pack'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
          <div className="text-slate-400 uppercase text-[10px]">Est. Year-1 Budget</div>
          <div className="text-white font-bold text-base tabular-nums mt-0.5">
            ${coverage.estimatedAnnualTotalUsd.toLocaleString()}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
          <div className="text-slate-400 uppercase text-[10px]">Zone Signer ID</div>
          <div className="text-cyan-300 font-bold text-sm mt-1 truncate tabular-nums">
            {signerShortId}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-mono text-slate-400 uppercase">Primary Contact Name</span>
              <input
                id="input-pilot-contact-name"
                type="text"
                value={pilotContactName}
                onChange={(e) => {
                  setPilotContactName(e.target.value);
                  setPilotError(null);
                }}
                placeholder="Alex Rivera"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500/60"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-mono text-slate-400 uppercase">Pilot Quote Email</span>
              <input
                id="input-pilot-contact-email"
                type="email"
                value={contactEmail}
                onChange={(e) => {
                  onChangeContactEmail(e.target.value);
                  setPilotError(null);
                }}
                placeholder="privacy@venue.org"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500/60"
              />
            </label>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-xs font-mono text-slate-400 uppercase">
              Deployment Notes &amp; Hardware Preferences (Optional)
            </span>
            <textarea
              id="input-pilot-notes"
              rows={3}
              value={pilotNotes}
              onChange={(e) => setPilotNotes(e.target.value)}
              placeholder="e.g. PoE wall mounts at north/south entrances, nRF52840 weatherproof enclosures, pre-flashed with 15m radius..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500/60 resize-y"
            />
          </label>

          {pilotError && (
            <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{pilotError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              id="btn-submit-pilot-request"
              disabled={pilotBusy}
              onClick={async () => {
                const payload = {
                  venueName,
                  sectorId,
                  contactName: pilotContactName,
                  contactEmail,
                  floorAreaSqm,
                  entryPoints,
                  rangeMeters,
                  licenseTrack,
                  zoneSignerId: signerShortId,
                  notes: pilotNotes,
                };
                const validation = validatePilotRequest(payload);
                if (!validation.valid) {
                  setPilotError(validation.error || 'Please check required pilot request fields.');
                  return;
                }

                setPilotBusy(true);
                setPilotError(null);

                try {
                  const res = await fetch('/api/venue/pilot-request', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      ...payload,
                      recommendedAnchors: coverage.recommendedAnchors,
                      estimatedAnnualTotalUsd: coverage.estimatedAnnualTotalUsd,
                    }),
                  });

                  const data = (await res.json().catch(() => null)) as {
                    success?: boolean;
                    error?: string;
                    pilotRefId?: string;
                    simulated?: boolean;
                    status?: string;
                    message?: string;
                    timestamp?: string;
                    rfqSummary?: string;
                  } | null;

                  if (!res.ok || !data?.success || !data.pilotRefId) {
                    throw new Error(data?.error || `Pilot RFQ endpoint returned HTTP ${res.status}.`);
                  }

                  const finalSummary =
                    data.rfqSummary || buildVenuePilotRfqSummary(payload, coverage, data.pilotRefId);

                  setPilotResponse({
                    pilotRefId: data.pilotRefId,
                    simulated: Boolean(data.simulated),
                    status: data.status || 'LOCAL_RFQ_PACKET_READY',
                    message: data.message || 'Hardware pilot RFQ specification generated.',
                    timestamp: data.timestamp || new Date().toISOString(),
                    rfqSummary: finalSummary,
                  });

                  onAddLog?.({
                    id: `pilot_${Date.now()}`,
                    timestamp: new Date().toLocaleTimeString(),
                    scannerDevice: 'Commercial Pilot Desk',
                    deviceType: 'smart_glasses',
                    actionTaken: data.simulated ? 'PILOT_RFQ_LOCAL_PACKET' : 'PILOT_RFQ_SENT_LIVE',
                    privacyApplied: privacyLevel,
                    distanceMeters: rangeMeters,
                    details: `Prepared ${coverage.recommendedAnchors}-anchor RFQ ${data.pilotRefId} for "${venueName}" (${data.status}).`,
                  });

                  onBanner(
                    data.simulated
                      ? `Prepared local Hardware RFQ ${data.pilotRefId} (download .md/.json below).`
                      : `Live RFQ ${data.pilotRefId} emailed to ${contactEmail}.`
                  );
                } catch (err) {
                  setPilotError(
                    err instanceof Error ? err.message : 'Unable to submit hardware pilot request.'
                  );
                } finally {
                  setPilotBusy(false);
                }
              }}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-mono font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              <span>{pilotBusy ? 'Generating Pilot RFQ...' : 'Request Hardware Pilot & Quote'}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          {pilotResponse ? (
            <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/35 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-emerald-300 flex items-center gap-1.5">
                  <MailCheck className="w-4 h-4" />
                  {pilotResponse.pilotRefId}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md font-mono text-[10px] uppercase border ${
                    pilotResponse.simulated
                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  }`}
                >
                  {pilotResponse.simulated ? 'LOCAL RFQ MODE' : 'SENT VIA RESEND'}
                </span>
              </div>

              <p className="text-slate-300 leading-relaxed">{pilotResponse.message}</p>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  id="btn-download-pilot-rfq-md"
                  onClick={() => {
                    const slug = slugifyVenueName(venueName);
                    onDownloadFile(
                      pilotResponse.rfqSummary,
                      `${slug}-${pilotResponse.pilotRefId.toLowerCase()}.rfq.md`,
                      'text/markdown'
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-mono font-bold text-[11px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Download RFQ (.md)</span>
                </button>
                <button
                  type="button"
                  id="btn-download-pilot-rfq-json"
                  onClick={() => {
                    const slug = slugifyVenueName(venueName);
                    onDownloadFile(
                      JSON.stringify(
                        {
                          ...pilotResponse,
                          venueName,
                          sectorId,
                          licenseTrack,
                          coverage,
                          zoneSignerId: signerShortId,
                          signedEnvelope,
                        },
                        null,
                        2
                      ),
                      `${slug}-${pilotResponse.pilotRefId.toLowerCase()}.rfq.json`,
                      'application/json'
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono font-bold text-[11px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <FileJson className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Download RFQ (.json)</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400 leading-relaxed space-y-2">
              <p>
                Submit to generate an itemized <strong className="text-white">PILOT-*</strong> hardware &amp; licensing specification tied to Signer ID <code className="text-emerald-300">{signerShortId}</code>.
              </p>
              <p className="text-[11px] text-slate-500">
                When Resend API credentials are configured on the server, confirmation is emailed live; in offline/local mode, a complete RFQ packet is prepared for instant download.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
