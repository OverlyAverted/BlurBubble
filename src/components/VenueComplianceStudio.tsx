import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'motion/react';
import QRCode from 'qrcode';
import { downloadBlob } from '../lib/downloadBlob';
import {
  Building2,
  Shield,
  QrCode,
  Download,
  Printer,
  Copy,
  Check,
  Radio,
  Sparkles,
  FileText,
  FileJson,
  Eye,
  Key,
  Sliders,
  CheckCircle2,
  Users,
  Stethoscope,
  GraduationCap,
  Palette,
  Coffee,
  ScanLine,
  Volume2,
  AudioLines,
} from 'lucide-react';
import { CitizenState, PrivacyLevel } from '../types';
import { signStructuredAuditDocument } from '../lib/identityKeyStore';
import {
  VENUE_SECTOR_PRESETS,
  VenueSectorId,
  LicenseTrack,
  calculateVenueCoverage,
  buildSignedZonePayloadBody,
  buildVenueMarkdownNotice,
  buildPublicAndB2BPitchBrief,
  formatPrivacyModeLabel,
  slugifyVenueName,
} from '../lib/venueCompliance';
import { renderVenuePlacardPngBlob } from '../lib/venuePlacardCanvas';
import { buildVerifyDeepLinkUrl } from '../lib/qrDeepLink';
import { VenueW3CConsentPanel } from './venue/VenueW3CConsentPanel';
import { HardwareEcosystemPanel } from './venue/HardwareEcosystemPanel';
import { TrustEcosystemPanel } from './venue/TrustEcosystemPanel';
import { VenuePilotRfqPanel } from './venue/VenuePilotRfqPanel';

interface VenueComplianceStudioProps {
  citizenState?: CitizenState;
  onUpdateCitizenState?: React.Dispatch<React.SetStateAction<CitizenState>>;
  onAddLog?: (log: any) => void;
  onOpenGlassesDemo?: () => void;
  onOpenPassport?: () => void;
  onOpenSiliconLab?: () => void;
}

const SECTOR_ICONS: Record<VenueSectorId, React.ReactNode> = {
  public_family: <Users className="w-4 h-4 text-emerald-400" />,
  school_youth: <GraduationCap className="w-4 h-4 text-cyan-400" />,
  design_rd: <Palette className="w-4 h-4 text-purple-400" />,
  medical_clinic: <Stethoscope className="w-4 h-4 text-rose-400" />,
  cafe_gallery: <Coffee className="w-4 h-4 text-amber-400" />,
};

const PRIVACY_LEVEL_OPTIONS: { value: PrivacyLevel; label: string }[] = [
  { value: 'strict_blur', label: 'Strict Face Blur' },
  { value: 'magic_removal', label: 'Magic Removal (AI)' },
  { value: 'pixelate', label: 'Sensor Pixelation' },
  { value: 'emoji', label: 'Youth / Emoji Mask' },
  { value: 'black_bar', label: 'Blackout NDA Bar' },
  { value: 'none', label: 'Opt-In Whitelist' },
];

export function VenueComplianceStudio({
  citizenState,
  onUpdateCitizenState,
  onAddLog,
  onOpenGlassesDemo,
  onOpenPassport,
  onOpenSiliconLab,
}: VenueComplianceStudioProps) {
  const initialPreset = VENUE_SECTOR_PRESETS[0];

  const [sectorId, setSectorId] = useState<VenueSectorId>(initialPreset.id);
  const [venueName, setVenueName] = useState<string>(
    citizenState?.activeGeofenceZoneName || initialPreset.defaultVenueName
  );
  const [contactEmail, setContactEmail] = useState<string>('overly.averted@icloud.com');
  const [floorAreaSqm, setFloorAreaSqm] = useState<number>(initialPreset.defaultFloorAreaSqm);
  const [entryPoints, setEntryPoints] = useState<number>(initialPreset.defaultEntryPoints);
  const [rangeMeters, setRangeMeters] = useState<number>(
    citizenState?.rangeMeters || initialPreset.rangeMeters
  );
  const [privacyLevel, setPrivacyLevel] = useState<PrivacyLevel>(
    citizenState?.privacyLevel || initialPreset.privacyLevel
  );
  const [ultrasonicMicSaturation, setUltrasonicMicSaturation] = useState<boolean>(
    Boolean(citizenState?.ultrasonicMicSaturationEnabled)
  );
  const [acousticWatermarking, setAcousticWatermarking] = useState<boolean>(
    citizenState?.acousticWatermarkingEnabled ?? initialPreset.acousticWatermarking
  );
  const [licenseTrack, setLicenseTrack] = useState<LicenseTrack>(initialPreset.recommendedTrack);

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [signedEnvelope, setSignedEnvelope] = useState<Record<string, unknown> | null>(null);
  const [signerShortId, setSignerShortId] = useState<string>(
    citizenState?.anonymousId || 'LOCAL-ECDSA'
  );
  const [signedAtIso, setSignedAtIso] = useState<string>(new Date().toISOString());
  const [signingBusy, setSigningBusy] = useState<boolean>(false);

  const [shieldAppliedFlash, setShieldAppliedFlash] = useState<boolean>(false);
  const [copiedPitch, setCopiedPitch] = useState<boolean>(false);
  const [posterBusy, setPosterBusy] = useState<boolean>(false);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  const activePreset = useMemo(
    () => VENUE_SECTOR_PRESETS.find((p) => p.id === sectorId) || VENUE_SECTOR_PRESETS[0],
    [sectorId]
  );

  const coverage = useMemo(
    () =>
      calculateVenueCoverage({
        floorAreaSqm,
        entryPoints,
        rangeMeters,
        licenseTrack,
      }),
    [floorAreaSqm, entryPoints, rangeMeters, licenseTrack]
  );

  const selectSectorPreset = (id: VenueSectorId) => {
    const preset = VENUE_SECTOR_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setSectorId(preset.id);
    setVenueName(preset.defaultVenueName);
    setFloorAreaSqm(preset.defaultFloorAreaSqm);
    setEntryPoints(preset.defaultEntryPoints);
    setRangeMeters(preset.rangeMeters);
    setPrivacyLevel(preset.privacyLevel);
    setUltrasonicMicSaturation(preset.ultrasonicMicSaturation);
    setAcousticWatermarking(preset.acousticWatermarking);
    setLicenseTrack(preset.recommendedTrack);
    setActionBanner(`Loaded "${preset.name}" deployment template.`);
  };

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSigningBusy(true);
      try {
        const body = buildSignedZonePayloadBody(
          {
            venueName,
            sectorId,
            floorAreaSqm,
            entryPoints,
            rangeMeters,
            privacyLevel,
            ultrasonicMicSaturation,
            acousticWatermarking,
            licenseTrack,
            contactEmail,
          },
          coverage
        );
        const signed = await signStructuredAuditDocument(body);
        if (cancelled) return;

        // Encode scannable URL deep-link so native phone cameras launch verification automatically
        const qrDeepLink = buildVerifyDeepLinkUrl({
          protocol: 'RFC-9402-VENUE-SAFE-ZONE',
          venueName: signed.venueName,
          signerShortId: signed.signerShortId,
          signedPayload: signed.signedPayload,
          ecdsaPublicKey: signed.ecdsaPublicKey,
          ecdsaSignature: signed.ecdsaSignature,
        });

        const dataUrl = await QRCode.toDataURL(qrDeepLink, {
          errorCorrectionLevel: 'M',
          margin: 2,
          width: 440,
          color: {
            dark: '#020617',
            light: '#f8fafc',
          },
        });

        if (cancelled) return;
        setSignedEnvelope(signed);
        setSignerShortId(signed.signerShortId);
        setSignedAtIso(signed.signedAt);
        setQrDataUrl(dataUrl);
      } catch (err) {
        console.error('Safe zone placard signing failed:', err);
      } finally {
        if (!cancelled) setSigningBusy(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    venueName,
    sectorId,
    floorAreaSqm,
    entryPoints,
    rangeMeters,
    privacyLevel,
    ultrasonicMicSaturation,
    acousticWatermarking,
    licenseTrack,
    contactEmail,
    coverage,
  ]);

  const handleApplyToActiveShield = () => {
    if (!onUpdateCitizenState) return;
    onUpdateCitizenState((prev) => ({
      ...prev,
      isBroadcasting: true,
      privacyLevel,
      rangeMeters,
      facialRecognitionOptOut: privacyLevel !== 'none',
      ultrasonicMicSaturationEnabled: ultrasonicMicSaturation,
      acousticWatermarkingEnabled: acousticWatermarking,
      activeGeofenceZoneName: venueName.trim() || activePreset.defaultVenueName,
      rfc9402ComplianceEnabled: true,
    }));

    if (onAddLog) {
      onAddLog({
        id: `safezone_${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        scannerDevice: 'Safe-Zone Studio',
        deviceType: 'smart_glasses',
        actionTaken: 'SAFE_ZONE_APPLIED',
        privacyApplied: privacyLevel,
        distanceMeters: rangeMeters,
        details: `Applied "${venueName.trim() || activePreset.defaultVenueName}" (${activePreset.audienceTag}, ${coverage.recommendedAnchors} anchor(s), signer ${signerShortId}).`,
      });
    }

    setShieldAppliedFlash(true);
    setActionBanner(`Live Shield updated to "${venueName.trim() || activePreset.defaultVenueName}" (${rangeMeters}m radius).`);
    window.setTimeout(() => setShieldAppliedFlash(false), 2600);
  };

  const downloadFile = (content: string | Blob, filename: string, mimeType: string) => {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
    downloadBlob(blob, filename);
  };

  const handleDownloadSignedJson = () => {
    if (!signedEnvelope) return;
    const slug = slugifyVenueName(venueName);
    downloadFile(
      JSON.stringify(signedEnvelope, null, 2),
      `${slug}.blurbubble-zone.json`,
      'application/json'
    );
    setActionBanner(`Downloaded verifiable ECDSA config: ${slug}.blurbubble-zone.json`);
  };

  const handleDownloadPolicyMarkdown = () => {
    const slug = slugifyVenueName(venueName);
    const md = buildVenueMarkdownNotice(
      {
        venueName,
        sectorId,
        floorAreaSqm,
        entryPoints,
        rangeMeters,
        privacyLevel,
        ultrasonicMicSaturation,
        acousticWatermarking,
        licenseTrack,
        contactEmail,
      },
      coverage,
      signerShortId,
      signedAtIso
    );
    downloadFile(md, `${slug}-privacy-notice.md`, 'text/markdown');
    setActionBanner(`Downloaded Guest & Staff Notice: ${slug}-privacy-notice.md`);
  };

  const handleCopyLaunchPitch = async () => {
    const text = buildPublicAndB2BPitchBrief(
      {
        venueName,
        sectorId,
        floorAreaSqm,
        entryPoints,
        rangeMeters,
        privacyLevel,
        ultrasonicMicSaturation,
        acousticWatermarking,
        licenseTrack,
        contactEmail,
      },
      coverage,
      signerShortId
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPitch(true);
      setActionBanner('Copied signed public / B2B deployment brief to clipboard.');
      window.setTimeout(() => setCopiedPitch(false), 2200);
    } catch {
      setActionBanner('Clipboard access unavailable — use Download Policy (.md) instead.');
    }
  };

  const handleDownloadPosterPng = useCallback(async () => {
    if (!qrDataUrl) return;
    setPosterBusy(true);
    try {
      const blob = await renderVenuePlacardPngBlob({
        qrDataUrl,
        audienceTag: activePreset.audienceTag,
        venueTitle: venueName.trim() || activePreset.defaultVenueName,
        privacyLevel,
        rangeMeters,
        recommendedAnchors: coverage.recommendedAnchors,
        signerShortId,
        signedAtIso,
        contactEmail,
        licenseTrack,
      });
      if (blob) {
        const slug = slugifyVenueName(venueName);
        downloadFile(blob, `blurbubble-safezone-${slug}.png`, 'image/png');
        setActionBanner(`Downloaded printable high-DPI placard: blurbubble-safezone-${slug}.png`);
      }
    } catch (err) {
      console.error('Poster generation failed:', err);
      setActionBanner('Could not render poster PNG in this browser.');
    } finally {
      setPosterBusy(false);
    }
  }, [
    qrDataUrl,
    activePreset,
    venueName,
    privacyLevel,
    rangeMeters,
    coverage.recommendedAnchors,
    signerShortId,
    signedAtIso,
    contactEmail,
    licenseTrack,
  ]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 text-slate-300"
    >
      {/* Header Banner */}
      <div className="bg-slate-900/80 border border-emerald-500/30 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
              <Building2 className="w-4 h-4" />
              <span>Public &amp; Commercial Deployment Kit • BB-BLE-v1</span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Safe-Zone &amp; Commercial Launch Studio
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Configure a home bubble, school gate, clinic waiting room, studio cleanroom, or café safe zone—then apply it live to your shield and export cryptographically signed QR doorway placards, verifier configs, and guest privacy notices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onUpdateCitizenState && (
              <button
                type="button"
                id="btn-apply-safe-zone-shield"
                onClick={handleApplyToActiveShield}
                className={`px-4 py-2.5 rounded-xl font-mono font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer whitespace-nowrap ${
                  shieldAppliedFlash
                    ? 'bg-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg'
                }`}
              >
                {shieldAppliedFlash ? <CheckCircle2 className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                <span>{shieldAppliedFlash ? 'Active on Shield' : 'Apply Zone to Active Shield'}</span>
              </button>
            )}
            {onOpenGlassesDemo && (
              <button
                type="button"
                id="btn-preview-zone-hud"
                onClick={onOpenGlassesDemo}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-cyan-300 text-xs font-mono font-bold flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-4 h-4 text-cyan-400" />
                <span>Preview Live Blur HUD</span>
              </button>
            )}
          </div>
        </div>

        {actionBanner && (
          <div
            role="status"
            className="mt-4 px-4 py-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-xs font-mono text-emerald-300 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{actionBanner}</span>
          </div>
        )}
      </div>

      {/* Step 1: 5 Public & Commercial Sector Presets */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>1. Select Citizen or Business Deployment Profile</span>
          </h3>
          <span className="text-xs font-mono text-slate-500">
            Grounded in BB-BLE-v1, GDPR &amp; COPPA safe-zone specs
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {VENUE_SECTOR_PRESETS.map((preset) => {
            const active = sectorId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                id={`sector-preset-${preset.id}`}
                onClick={() => selectSectorPreset(preset.id)}
                className={`p-4 rounded-xl border text-left transition flex flex-col justify-between gap-3 cursor-pointer ${
                  active
                    ? 'bg-emerald-950/35 border-emerald-500/50 text-white shadow-[0_0_18px_rgba(16,185,129,0.14)]'
                    : 'bg-slate-900/70 hover:bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                      {SECTOR_ICONS[preset.id]}
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">
                      {preset.rangeMeters}m
                    </span>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                      {preset.audienceTag}
                    </div>
                    <div className="text-sm font-bold text-white leading-snug mt-0.5">
                      {preset.name}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-400 leading-snug border-t border-slate-800/80 pt-2">
                  {formatPrivacyModeLabel(preset.privacyLevel)}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2 & 3 Split Grid: Zone Builder + Estimator on Left, Live Signed QR Placard on Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Configuration & Hardware Estimator */}
        <div className="xl:col-span-7 space-y-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" />
                <span>2. Zone Parameters &amp; Coverage Calculator</span>
              </h3>
              <span className="text-xs font-mono text-slate-400">
                BLE UUID: 0xFE69 / 0xFD70
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1.5 block">
                <span className="text-xs font-mono text-slate-400 uppercase">
                  Venue / Household Display Name
                </span>
                <input
                  id="input-venue-name"
                  type="text"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  maxLength={72}
                  placeholder="e.g. Foundry Coffee & Gallery"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500/60 focus:outline-none text-sm text-white"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-mono text-slate-400 uppercase">
                  Privacy Desk / Contact Email
                </span>
                <input
                  id="input-venue-contact"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="privacy@yourvenue.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500/60 focus:outline-none text-sm text-white font-mono"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="space-y-1.5 block">
                <span className="text-xs font-mono text-slate-400 uppercase">
                  Floor Area (m²)
                </span>
                <input
                  id="input-floor-area"
                  type="number"
                  min={20}
                  max={250000}
                  step={10}
                  value={floorAreaSqm}
                  onChange={(e) => setFloorAreaSqm(Math.max(20, Number(e.target.value) || 20))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500/60 focus:outline-none text-sm text-white font-mono tabular-nums"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-mono text-slate-400 uppercase">
                  Entry Checkpoints
                </span>
                <input
                  id="input-entry-points"
                  type="number"
                  min={1}
                  max={100}
                  value={entryPoints}
                  onChange={(e) => setEntryPoints(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500/60 focus:outline-none text-sm text-white font-mono tabular-nums"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-mono text-slate-400 uppercase">
                  Optical Filter Policy
                </span>
                <select
                  id="select-zone-privacy-level"
                  value={privacyLevel}
                  onChange={(e) => setPrivacyLevel(e.target.value as PrivacyLevel)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500/60 focus:outline-none text-sm text-white"
                >
                  {PRIVACY_LEVEL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Signal Radius Slider */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400 uppercase flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Beacon Broadcast Radius</span>
                </span>
                <span className="text-cyan-400 font-bold tabular-nums">{rangeMeters} meters</span>
              </div>
              <input
                id="slider-zone-radius"
                type="range"
                min={5}
                max={50}
                value={rangeMeters}
                aria-label="Safe zone beacon radius in meters"
                onChange={(e) => setRangeMeters(Number(e.target.value))}
                className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-emerald-400 border border-slate-800"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-500">
                <span>5m (Doorway / Booth)</span>
                <span>20m (Café / Classroom)</span>
                <span>50m (Hall / Lab Perimeter)</span>
              </div>
            </div>

            {/* Acoustic Safeguards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setUltrasonicMicSaturation((v) => !v)}
                className={`p-3 rounded-xl border text-left transition flex items-center justify-between gap-3 cursor-pointer ${
                  ultrasonicMicSaturation
                    ? 'bg-emerald-950/35 border-emerald-500/40 text-white'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">Ultrasonic Mic Guard</div>
                    <div className="text-[11px] text-slate-400">Request acoustic scrub</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-slate-950 border border-slate-800">
                  {ultrasonicMicSaturation ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAcousticWatermarking((v) => !v)}
                className={`p-3 rounded-xl border text-left transition flex items-center justify-between gap-3 cursor-pointer ${
                  acousticWatermarking
                    ? 'bg-emerald-950/35 border-emerald-500/40 text-white'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <AudioLines className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">Voice Opt-Out Watermark</div>
                    <div className="text-[11px] text-slate-400">Tag ambient speech</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-slate-950 border border-slate-800">
                  {acousticWatermarking ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

            {/* Dual Licensing & Commercial Hardware Estimator */}
            <div className="border-t border-slate-800 pt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  3. Open-Source vs. Commercial Venue Track
                </span>
                <div className="inline-flex rounded-xl bg-slate-950 border border-slate-800 p-1 gap-1">
                  <button
                    type="button"
                    id="track-gpl-community"
                    onClick={() => setLicenseTrack('gpl_community')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer whitespace-nowrap ${
                      licenseTrack === 'gpl_community'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    Community GPLv3 ($0 Software)
                  </button>
                  <button
                    type="button"
                    id="track-commercial-pack"
                    onClick={() => setLicenseTrack('commercial_pack')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer whitespace-nowrap ${
                      licenseTrack === 'commercial_pack'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    Commercial Pack ($1,500 + $199/mo)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Anchors Needed</div>
                  <div className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                    {coverage.recommendedAnchors}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    ~{coverage.effectiveCoveragePerAnchorSqm} m²/node
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Hardware Est.</div>
                  <div className="text-lg font-bold text-emerald-400 font-mono tabular-nums mt-0.5">
                    ${coverage.estimatedHardwareCostUsd.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    {licenseTrack === 'gpl_community'
                      ? `${coverage.recommendedAnchors}× Pebble`
                      : `${coverage.facilityPacksNeeded}× 10-Pack`}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Monthly License</div>
                  <div className="text-lg font-bold text-cyan-400 font-mono tabular-nums mt-0.5">
                    ${coverage.estimatedMonthlyLicenseUsd}/mo
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    {licenseTrack === 'gpl_community' ? 'Self-hosted' : 'Venue SLA'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Est. Year-1 Total</div>
                  <div className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                    ${coverage.estimatedAnnualTotalUsd.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    All-in budget
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                <span className="font-mono font-bold text-emerald-400 uppercase mr-2">Plan Summary:</span>
                {coverage.pricingBreakdownLabel}. {activePreset.publicPitchSummary}
              </div>
            </div>
          </div>

          {/* Ready-to-Share Documents & Actions */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
              4. Publish &amp; Share Compliance Kit
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <button
                type="button"
                id="btn-download-poster-png"
                onClick={handleDownloadPosterPng}
                disabled={!qrDataUrl || posterBusy}
                className="px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-mono font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>{posterBusy ? 'Rendering...' : 'Poster PNG'}</span>
              </button>

              <button
                type="button"
                id="btn-download-zone-json"
                onClick={handleDownloadSignedJson}
                disabled={!signedEnvelope}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-50 border border-slate-700 text-slate-200 font-mono font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap"
              >
                <FileJson className="w-4 h-4 text-cyan-400" />
                <span>Signed JSON</span>
              </button>

              <button
                type="button"
                id="btn-download-policy-md"
                onClick={handleDownloadPolicyMarkdown}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>Policy Notice (.md)</span>
              </button>

              <button
                type="button"
                id="btn-copy-launch-pitch"
                onClick={handleCopyLaunchPitch}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap"
              >
                {copiedPitch ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4 text-slate-400" />
                )}
                <span>{copiedPitch ? 'Pitch Copied' : 'Copy Pitch Brief'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Live ECDSA-Signed Doorway Placard Preview */}
        <div className="xl:col-span-5 space-y-4">
          <div className="bg-slate-950 border-2 border-emerald-500/40 rounded-2xl p-6 shadow-[0_0_30px_rgba(16,185,129,0.12)] space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-emerald-400">
                  Doorway Safe-Zone Placard
                </div>
                <div className="text-xs font-mono text-slate-400">
                  BB-BLE-v1 Signed Opt-Out Checkpoint
                </div>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-400" />
                <span>Print</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-400">
                {activePreset.audienceTag}
              </div>
              <h4 className="text-xl font-bold text-white leading-tight break-words">
                {venueName.trim() || activePreset.defaultVenueName}
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                {activePreset.headlineRule}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase">Default Filter</div>
                <div className="text-emerald-300 font-bold truncate">
                  {formatPrivacyModeLabel(privacyLevel)}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase">Shield Perimeter</div>
                <div className="text-white font-bold tabular-nums">
                  {rangeMeters}m ({coverage.recommendedAnchors} node{coverage.recommendedAnchors === 1 ? '' : 's'})
                </div>
              </div>
            </div>

            {/* Real Scannable ECDSA QR Box */}
            <div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Verifiable BlurBubble BB-BLE-v1 Safe Zone QR code for ${venueName}`}
                  className="w-48 h-48 rounded-xl bg-slate-50 p-2 border border-emerald-500/40 shadow-lg"
                />
              ) : (
                <div className="w-48 h-48 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-xs font-mono text-slate-500">
                  <QrCode className="w-8 h-8 opacity-40" />
                </div>
              )}

              <div className="text-center space-y-1">
                <div className="text-xs font-mono font-bold text-emerald-400 flex items-center justify-center gap-1.5">
                  <Key className="w-3.5 h-3.5" />
                  <span>{signingBusy ? 'Signing ECDSA P-256...' : `ECDSA Signer: ${signerShortId}`}</span>
                </div>
                <p className="text-[11px] text-slate-400 max-w-xs leading-snug">
                  Scan this QR code or drop the downloaded <code className="text-slate-200">.blurbubble-zone.json</code> into BlurBubble Passport Verifier to confirm authenticity offline.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80 text-[11px] font-mono text-slate-400">
              <span>Legal: {activePreset.legalBasis.split('&')[0].trim()}</span>
              {onOpenPassport && (
                <button
                  type="button"
                  id="btn-verify-zone-in-passport"
                  onClick={onOpenPassport}
                  className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Open Passport Verifier</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Step 5: W3C Decentralized Consent Pass (did:blur Verifiable Credential) Issuer */}
      <VenueW3CConsentPanel
        signerShortId={signerShortId}
        venueName={venueName}
        defaultVenueName={activePreset.defaultVenueName}
        rangeMeters={rangeMeters}
        onAddLog={onAddLog}
        onOpenPassport={onOpenPassport}
        onBanner={setActionBanner}
        onDownloadFile={downloadFile}
      />

      {/* Step 6: Commercial Anchor Pilot & Hardware Batch RFQ */}
      <VenuePilotRfqPanel
        venueName={venueName}
        sectorId={sectorId}
        contactEmail={contactEmail}
        onChangeContactEmail={setContactEmail}
        floorAreaSqm={floorAreaSqm}
        entryPoints={entryPoints}
        rangeMeters={rangeMeters}
        privacyLevel={privacyLevel}
        licenseTrack={licenseTrack}
        coverage={coverage}
        signerShortId={signerShortId}
        signedEnvelope={signedEnvelope}
        onOpenSiliconLab={onOpenSiliconLab}
        onAddLog={onAddLog}
        onBanner={setActionBanner}
        onDownloadFile={downloadFile}
      />

      {/* Step 7: Hardware Ecosystem (Web NFC, UWB Ranging, Matter/ESP32-C6 & Glasses SDK) */}
      <HardwareEcosystemPanel
        venueName={venueName}
        presetId={sectorId}
        rangeMeters={rangeMeters}
        privacyLevel={privacyLevel}
        onDownloadFile={downloadFile}
        onBanner={setActionBanner}
      />

      {/* Step 8: Trust Standards (Salted Commitments, OpenID4VP, CA C2PA Hook & OEM Status) */}
      <TrustEcosystemPanel
        venueName={venueName}
        signerShortId={signerShortId}
        onDownloadFile={downloadFile}
        onBanner={setActionBanner}
      />
    </motion.div>
  );
}

export default VenueComplianceStudio;
