import { PrivacyLevel } from '../types';

export type VenueSectorId =
  | 'public_family'
  | 'school_youth'
  | 'design_rd'
  | 'medical_clinic'
  | 'cafe_gallery';

export type LicenseTrack = 'gpl_community' | 'commercial_pack';

export interface VenuePresetConfig {
  id: VenueSectorId;
  name: string;
  audienceTag: 'B2C Public & Family' | 'Education & Youth' | 'Enterprise IP' | 'Healthcare' | 'Hospitality & Retail';
  defaultVenueName: string;
  defaultFloorAreaSqm: number;
  defaultEntryPoints: number;
  rangeMeters: number;
  privacyLevel: PrivacyLevel;
  ultrasonicMicSaturation: boolean;
  acousticWatermarking: boolean;
  headlineRule: string;
  legalBasis: string;
  publicPitchSummary: string;
  recommendedTrack: LicenseTrack;
}

export interface VenueCoverageEstimate {
  effectiveCoveragePerAnchorSqm: number;
  recommendedAnchors: number;
  facilityPacksNeeded: number;
  estimatedHardwareCostUsd: number;
  estimatedMonthlyLicenseUsd: number;
  estimatedAnnualTotalUsd: number;
  pricingBreakdownLabel: string;
}

export interface VenueConfigInput {
  venueName: string;
  sectorId: VenueSectorId;
  floorAreaSqm: number;
  entryPoints: number;
  rangeMeters: number;
  privacyLevel: PrivacyLevel;
  ultrasonicMicSaturation: boolean;
  acousticWatermarking: boolean;
  licenseTrack: LicenseTrack;
  contactEmail?: string;
}

export const VENUE_SECTOR_PRESETS: VenuePresetConfig[] = [
  {
    id: 'public_family',
    name: 'Public, Creator & Family Safe Card',
    audienceTag: 'B2C Public & Family',
    defaultVenueName: 'Personal Residence & Family Bubble',
    defaultFloorAreaSqm: 120,
    defaultEntryPoints: 1,
    rangeMeters: 12,
    privacyLevel: 'strict_blur',
    ultrasonicMicSaturation: false,
    acousticWatermarking: true,
    headlineRule: 'Selective face blur on smart glasses & ambient recording opt-out while keeping everyday family memories intact.',
    legalBasis: 'RFC-9402 Personal Privacy Broadcast & GDPR Art. 6 Opt-Out Signal',
    publicPitchSummary: 'Use free on any phone/desktop or pair a $49.99 Pebble Beacon for automatic hands-free opt-out signaling.',
    recommendedTrack: 'gpl_community',
  },
  {
    id: 'school_youth',
    name: 'School & Youth Safeguarding Gate',
    audienceTag: 'Education & Youth',
    defaultVenueName: 'Oakridge Primary Safeguarding Wing',
    defaultFloorAreaSqm: 650,
    defaultEntryPoints: 3,
    rangeMeters: 15,
    privacyLevel: 'emoji',
    ultrasonicMicSaturation: false,
    acousticWatermarking: true,
    headlineRule: 'High-priority minor safeguard mask at entrances & pickup gates without disrupting school staff check-ins.',
    legalBasis: 'COPPA Minor Safeguard & GDPR Recital 38 Protection Notice',
    publicPitchSummary: 'Drop-in doorway QR notice + BLE perimeter tags alerting approaching AR glasses & visitor cameras before capture.',
    recommendedTrack: 'gpl_community',
  },
  {
    id: 'design_rd',
    name: 'Design Studio & R&D Cleanroom',
    audienceTag: 'Enterprise IP',
    defaultVenueName: 'Northside Hardware Lab — Studio B',
    defaultFloorAreaSqm: 900,
    defaultEntryPoints: 2,
    rangeMeters: 35,
    privacyLevel: 'black_bar',
    ultrasonicMicSaturation: true,
    acousticWatermarking: true,
    headlineRule: 'Zero-retention NDAs & prototype blackout shield across visitor corridors and whiteboards.',
    legalBasis: 'Corporate NDA Compliance, ISO-27001 Perimeter & Trade Secret Defense',
    publicPitchSummary: 'Eliminates accidental leaks from visitor eyewear while preserving signed cryptographic compliance receipts.',
    recommendedTrack: 'commercial_pack',
  },
  {
    id: 'medical_clinic',
    name: 'Clinic, Therapy & Patient Lounge',
    audienceTag: 'Healthcare',
    defaultVenueName: 'Harbourview Wellness & Therapy Suite',
    defaultFloorAreaSqm: 380,
    defaultEntryPoints: 2,
    rangeMeters: 15,
    privacyLevel: 'magic_removal',
    ultrasonicMicSaturation: true,
    acousticWatermarking: true,
    headlineRule: 'Full patient likeness removal in waiting bays alongside acoustic masking for confidential triage.',
    legalBasis: 'GDPR Art. 9 Special Category Health Privacy & HIPAA Waiting-Area Safeguards',
    publicPitchSummary: 'Reassures patients immediately at check-in with scannable doorway verification and zero cloud PII storage.',
    recommendedTrack: 'commercial_pack',
  },
  {
    id: 'cafe_gallery',
    name: 'Café, Gallery & Hospitality Venue',
    audienceTag: 'Hospitality & Retail',
    defaultVenueName: 'Foundry Coffee & Exhibition Space',
    defaultFloorAreaSqm: 260,
    defaultEntryPoints: 2,
    rangeMeters: 20,
    privacyLevel: 'strict_blur',
    ultrasonicMicSaturation: false,
    acousticWatermarking: false,
    headlineRule: 'Guest-friendly Safe Zone: lets guests photograph drinks or art while auto-blurring nearby tables and performers.',
    legalBasis: 'Non-Intrusive Selective Opt-Out (RFC-9402) & Venue Etiquette Charter',
    publicPitchSummary: 'Markets your venue as privacy-conscious to creators, VIP guests, and diners without banning smartphones.',
    recommendedTrack: 'commercial_pack',
  },
];

export const PEBBLE_CONSUMER_PRICE_USD = 49.99;
export const FACILITY_PACK_ANCHORS = 10;
export const FACILITY_PACK_PRICE_USD = 1500;
export const FACILITY_MONTHLY_LICENSE_USD = 199;

/**
 * Estimates BLE perimeter anchor hardware coverage & open-source vs. commercial licensing economics.
 * Accounts for realistic 65% indoor attenuation efficiency (drywall/shelving/body absorption).
 */
export function calculateVenueCoverage(input: Pick<
  VenueConfigInput,
  'floorAreaSqm' | 'entryPoints' | 'rangeMeters' | 'licenseTrack'
>): VenueCoverageEstimate {
  const safeArea = Math.max(20, Math.min(250_000, Math.round(input.floorAreaSqm || 20)));
  const safeEntries = Math.max(1, Math.min(100, Math.round(input.entryPoints || 1)));
  const safeRadius = Math.max(5, Math.min(50, Math.round(input.rangeMeters || 10)));

  // Indoor attenuation factor (0.65) reflects drywall/furniture multipath margin from BLE link budget
  const effectiveCoveragePerAnchorSqm = Math.max(
    45,
    Math.round(Math.PI * safeRadius * safeRadius * 0.65)
  );
  const areaAnchors = Math.ceil(safeArea / effectiveCoveragePerAnchorSqm);
  const recommendedAnchors = Math.max(safeEntries, areaAnchors);

  if (input.licenseTrack === 'gpl_community') {
    const pebbleCount = recommendedAnchors;
    const estimatedHardwareCostUsd = Number((pebbleCount * PEBBLE_CONSUMER_PRICE_USD).toFixed(2));
    return {
      effectiveCoveragePerAnchorSqm,
      recommendedAnchors,
      facilityPacksNeeded: 0,
      estimatedHardwareCostUsd,
      estimatedMonthlyLicenseUsd: 0,
      estimatedAnnualTotalUsd: estimatedHardwareCostUsd,
      pricingBreakdownLabel: `${pebbleCount}× Consumer Pebble Hardware ($${PEBBLE_CONSUMER_PRICE_USD} ea) + GPLv3 Self-Hosted Software ($0/mo)`,
    };
  }

  const facilityPacksNeeded = Math.max(1, Math.ceil(recommendedAnchors / FACILITY_PACK_ANCHORS));
  const estimatedHardwareCostUsd = facilityPacksNeeded * FACILITY_PACK_PRICE_USD;
  const estimatedMonthlyLicenseUsd = FACILITY_MONTHLY_LICENSE_USD;
  const estimatedAnnualTotalUsd = estimatedHardwareCostUsd + estimatedMonthlyLicenseUsd * 12;

  return {
    effectiveCoveragePerAnchorSqm,
    recommendedAnchors,
    facilityPacksNeeded,
    estimatedHardwareCostUsd,
    estimatedMonthlyLicenseUsd,
    estimatedAnnualTotalUsd,
    pricingBreakdownLabel: `${facilityPacksNeeded}× 10-Anchor Facility Pack ($${FACILITY_PACK_PRICE_USD.toLocaleString()} ea) + Commercial OEM License ($${FACILITY_MONTHLY_LICENSE_USD}/mo)`,
  };
}

export function slugifyVenueName(name: string): string {
  const cleaned = (name || 'blurbubble-safe-zone')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'blurbubble-safe-zone';
}

export function formatPrivacyModeLabel(level: PrivacyLevel): string {
  switch (level) {
    case 'strict_blur':
      return 'Strict Face & Likeness Blur';
    case 'pixelate':
      return 'Pixelation Sensor Mask';
    case 'emoji':
      return 'Youth / Emoji Safeguard Mask';
    case 'black_bar':
      return 'High-Contrast Blackout Bar';
    case 'magic_removal':
      return 'AI Background Removal';
    case 'custom_avatar':
      return 'Custom Synthetic Avatar';
    case 'none':
      return 'Open Opt-In / Whitelist';
    default:
      return 'Strict Face Blur';
  }
}

export function buildSignedZonePayloadBody(input: VenueConfigInput, coverage: VenueCoverageEstimate) {
  const preset = VENUE_SECTOR_PRESETS.find(p => p.id === input.sectorId) || VENUE_SECTOR_PRESETS[0];
  return {
    protocol: 'RFC-9402-VENUE-SAFE-ZONE',
    bleServiceUuid: '0xFE69',
    bleManufacturerUuid: '0xFD70',
    venueName: input.venueName.trim() || preset.defaultVenueName,
    sector: preset.name,
    audienceTrack: preset.audienceTag,
    privacyLevel: input.privacyLevel,
    rangeMeters: input.rangeMeters,
    floorAreaSqm: input.floorAreaSqm,
    entryPoints: input.entryPoints,
    recommendedAnchors: coverage.recommendedAnchors,
    ultrasonicMicSaturation: input.ultrasonicMicSaturation,
    acousticWatermarking: input.acousticWatermarking,
    licenseTrack: input.licenseTrack === 'gpl_community' ? 'GNU GPLv3 Community' : 'Commercial Facility & OEM Dual-License',
    legalBasis: preset.legalBasis,
    selectiveCaptureGuarantee: 'Non-intrusive: compliant smart cameras apply selective opt-out masking without blanket photography bans.',
    contactEmail: input.contactEmail?.trim() || 'overly.averted@icloud.com',
  };
}

export function buildVenueMarkdownNotice(
  input: VenueConfigInput,
  coverage: VenueCoverageEstimate,
  signerShortId: string,
  signedAtIso: string
): string {
  const preset = VENUE_SECTOR_PRESETS.find(p => p.id === input.sectorId) || VENUE_SECTOR_PRESETS[0];
  const venueTitle = input.venueName.trim() || preset.defaultVenueName;
  const modeLabel = formatPrivacyModeLabel(input.privacyLevel);
  const contact = input.contactEmail?.trim() || 'overly.averted@icloud.com';

  return `# ${venueTitle} — BlurBubble Privacy Safe-Zone Notice

**Protocol Standard:** RFC-9402 Localized Opt-Out Beacon (\`BLE 0xFE69 / 0xFD70\`)
**Deployment Category:** ${preset.name} (${preset.audienceTag})
**Cryptographic Signer ID:** \`${signerShortId}\`
**Issued:** ${signedAtIso}

---

## 1. Welcome Notice to Guests, Families & Creators

This location operates as a **BlurBubble Privacy Safe Zone**.

* **Selective Protection Active:** ${preset.headlineRule}
* **Default Automated Filter:** **${modeLabel}**
* **Effective Signal Radius:** **${input.rangeMeters} meters** across **${input.entryPoints} entrance checkpoint(s)** (${input.floorAreaSqm.toLocaleString()} m², estimated ${coverage.recommendedAnchors} anchor node(s))
* **Audio Safeguards:** Ultrasonic Mic Guard: **${input.ultrasonicMicSaturation ? 'Enabled' : 'Standby'}** | Acoustic Watermark Opt-Out: **${input.acousticWatermarking ? 'Enabled' : 'Standby'}**

Compliant smart glasses, AR headsets, and edge cameras automatically honor visitors' ephemeral opt-out tokens on-device without uploading bystander faces to third-party servers.

---

## 2. How Visitors Verify This Zone

1. Scan the doorway QR code using the **BlurBubble App → Official Privacy Passport → Verify Any Passport**.
2. Confirm the ECDSA P-256 signature matches Signer ID \`${signerShortId}\`.
3. Pair or enable your personal citizen shield in **Simple Mode** for individualized opt-out overrides.

---

## 3. Compliance & Licensing Summary

* **Regulatory Reference:** ${preset.legalBasis}
* **Licensing Track:** ${input.licenseTrack === 'gpl_community' ? 'GNU GPLv3 Open-Source Community Self-Hosted' : 'BlurBubble Commercial Venue Pack & Dual-License'}
* **Estimated Coverage Spec:** ~${coverage.effectiveCoveragePerAnchorSqm} m² effective indoor link budget per anchor
* **Privacy Officer / Inquiries:** ${contact}
`;
}

export function buildPublicAndB2BPitchBrief(
  input: VenueConfigInput,
  coverage: VenueCoverageEstimate,
  signerShortId: string
): string {
  const preset = VENUE_SECTOR_PRESETS.find(p => p.id === input.sectorId) || VENUE_SECTOR_PRESETS[0];
  const venueTitle = input.venueName.trim() || preset.defaultVenueName;

  return [
    `BlurBubble Safe-Zone Deployment Brief — ${venueTitle}`,
    `Sector: ${preset.name} (${preset.audienceTag})`,
    `Protection Rule: ${formatPrivacyModeLabel(input.privacyLevel)} @ ${input.rangeMeters}m perimeter`,
    `Coverage Plan: ${input.floorAreaSqm.toLocaleString()} m² | ${input.entryPoints} entries | ${coverage.recommendedAnchors} BLE anchor(s)`,
    `Economics: ${coverage.pricingBreakdownLabel} (Est. Year-1 Total: $${coverage.estimatedAnnualTotalUsd.toLocaleString()})`,
    `Cryptographic Verification: ECDSA P-256 Signer ${signerShortId} (RFC-9402 BLE 0xFE69 / 0xFD70)`,
    `Key Value Prop: ${preset.publicPitchSummary}`,
  ].join('\n');
}

export interface PilotRequestInput {
  venueName: string;
  sectorId: VenueSectorId;
  contactName: string;
  contactEmail: string;
  floorAreaSqm: number;
  entryPoints: number;
  rangeMeters: number;
  licenseTrack: LicenseTrack;
  zoneSignerId: string;
  notes?: string;
}

export interface PilotRequestValidationResult {
  valid: boolean;
  error?: string;
}

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validatePilotRequest(input: Partial<PilotRequestInput>): PilotRequestValidationResult {
  const venue = (input.venueName || '').trim();
  const contact = (input.contactName || '').trim();
  const email = (input.contactEmail || '').trim();

  if (venue.length < 2) {
    return { valid: false, error: 'Please enter a venue or organization name (at least 2 characters).' };
  }
  if (contact.length < 2) {
    return { valid: false, error: 'Please enter a primary contact name for the pilot batch.' };
  }
  if (!SIMPLE_EMAIL_REGEX.test(email)) {
    return { valid: false, error: 'Please provide a valid contact email address.' };
  }
  return { valid: true };
}

export function buildVenuePilotRfqSummary(
  input: PilotRequestInput,
  coverage: VenueCoverageEstimate,
  pilotRefId: string
): string {
  const preset = VENUE_SECTOR_PRESETS.find((p) => p.id === input.sectorId) || VENUE_SECTOR_PRESETS[0];
  const trackLabel =
    input.licenseTrack === 'gpl_community'
      ? 'GNU GPLv3 Community + Pebble Hardware'
      : 'Commercial Facility Pack & OEM Dual-License';

  return `# BlurBubble Commercial Anchor Pilot & Hardware RFQ

- **RFQ Reference ID:** \`${pilotRefId}\`
- **Venue / Organization:** ${input.venueName.trim()}
- **Sector Template:** ${preset.name} (${preset.audienceTag})
- **Primary Contact:** ${input.contactName.trim()} (${input.contactEmail.trim()})
- **Zone Signer ID (ECDSA P-256):** \`${input.zoneSignerId || 'LOCAL-ECDSA'}\`

## Hardware & Coverage Specification
- **Floor Area:** ${Math.round(input.floorAreaSqm).toLocaleString()} m²
- **Entry Checkpoints:** ${Math.round(input.entryPoints)}
- **Perimeter Radius:** ${Math.round(input.rangeMeters)} meters (RFC-9402 BLE \`0xFE69\` / \`0xFD70\`)
- **Recommended Anchors:** ${coverage.recommendedAnchors} beacon node(s) (~${coverage.effectiveCoveragePerAnchorSqm} m² indoor coverage/anchor)
- **License Track:** ${trackLabel}
- **Estimated Hardware:** $${coverage.estimatedHardwareCostUsd.toLocaleString()}
- **Estimated Monthly License:** $${coverage.estimatedMonthlyLicenseUsd.toLocaleString()}/mo
- **Estimated Year-1 Total:** $${coverage.estimatedAnnualTotalUsd.toLocaleString()}

## Deployment Notes
${(input.notes || '').trim() || 'Standard doorway placard + USB/BLE pre-flashed RFC-9402 anchor provisioning.'}
`;
}

