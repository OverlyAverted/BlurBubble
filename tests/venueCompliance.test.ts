import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VENUE_SECTOR_PRESETS,
  calculateVenueCoverage,
  buildSignedZonePayloadBody,
  buildVenueMarkdownNotice,
  buildPublicAndB2BPitchBrief,
  slugifyVenueName,
} from '../src/lib/venueCompliance.ts';
import { signStructuredAuditDocument } from '../src/lib/identityKeyStore.ts';
import { verifySignedPassportEnvelope } from '../src/lib/privacyCrypto.ts';

test('calculateVenueCoverage computes entry-bounded community and commercial facility economics', () => {
  const community = calculateVenueCoverage({
    floorAreaSqm: 100,
    entryPoints: 3,
    rangeMeters: 20,
    licenseTrack: 'gpl_community',
  });

  // 20m radius indoor ~817 m2/anchor, so entryPoints=3 dominates areaAnchors=1
  assert.equal(community.recommendedAnchors, 3);
  assert.equal(community.facilityPacksNeeded, 0);
  assert.equal(community.estimatedMonthlyLicenseUsd, 0);
  assert.equal(community.estimatedHardwareCostUsd, 149.97);
  assert.equal(community.estimatedAnnualTotalUsd, 149.97);

  const commercial = calculateVenueCoverage({
    floorAreaSqm: 3500,
    entryPoints: 2,
    rangeMeters: 12,
    licenseTrack: 'commercial_pack',
  });

  // 12m radius indoor ~294 m2/anchor -> ceil(3500 / 294) = 12 anchors -> 2x 10-anchor packs
  assert.equal(commercial.recommendedAnchors, 12);
  assert.equal(commercial.facilityPacksNeeded, 2);
  assert.equal(commercial.estimatedHardwareCostUsd, 3000);
  assert.equal(commercial.estimatedMonthlyLicenseUsd, 199);
  assert.equal(commercial.estimatedAnnualTotalUsd, 3000 + 199 * 12);
});

test('Safe-Zone signed JSON envelope passes PrivacyPassport offline ECDSA verification', async () => {
  const clinic = VENUE_SECTOR_PRESETS.find((p) => p.id === 'medical_clinic')!;
  const input = {
    venueName: 'Harbourview Therapy Suite',
    sectorId: clinic.id,
    floorAreaSqm: clinic.defaultFloorAreaSqm,
    entryPoints: clinic.defaultEntryPoints,
    rangeMeters: clinic.rangeMeters,
    privacyLevel: clinic.privacyLevel,
    ultrasonicMicSaturation: true,
    acousticWatermarking: true,
    licenseTrack: clinic.recommendedTrack,
    contactEmail: 'privacy@harbourview.example',
  };

  const coverage = calculateVenueCoverage(input);
  const payloadBody = buildSignedZonePayloadBody(input, coverage);
  const signedEnvelope = await signStructuredAuditDocument(payloadBody);

  const verified = await verifySignedPassportEnvelope(signedEnvelope);
  assert.equal(verified.verified, true);
  assert.equal(verified.derivedShortId, signedEnvelope.signerShortId);
  assert.equal(verified.parsedPayload?.protocol, 'RFC-9402-VENUE-SAFE-ZONE');
  assert.equal(verified.parsedPayload?.venueName, 'Harbourview Therapy Suite');

  const tampered = await verifySignedPassportEnvelope({
    ...signedEnvelope,
    signedPayload: signedEnvelope.signedPayload.replace('Harbourview Therapy Suite', 'Forged Venue'),
  });
  assert.equal(tampered.verified, false);
});

test('buildVenueMarkdownNotice, buildPublicAndB2BPitchBrief, and slugifyVenueName output complete metadata', () => {
  const preset = VENUE_SECTOR_PRESETS[4]; // cafe_gallery
  const input = {
    venueName: 'Foundry Coffee & Gallery #1!',
    sectorId: preset.id,
    floorAreaSqm: 260,
    entryPoints: 2,
    rangeMeters: 20,
    privacyLevel: preset.privacyLevel,
    ultrasonicMicSaturation: false,
    acousticWatermarking: false,
    licenseTrack: 'commercial_pack' as const,
    contactEmail: 'hello@foundry.example',
  };
  const coverage = calculateVenueCoverage(input);
  const notice = buildVenueMarkdownNotice(input, coverage, 'ABCD1234EF567890', '2026-12-14T12:00:00.000Z');
  const pitch = buildPublicAndB2BPitchBrief(input, coverage, 'ABCD1234EF567890');

  assert.equal(slugifyVenueName(input.venueName), 'foundry-coffee-gallery-1');
  assert.match(notice, /RFC-9402 Localized Opt-Out Beacon/);
  assert.match(notice, /ABCD1234EF567890/);
  assert.match(notice, /hello@foundry\.example/);
  assert.match(pitch, /Commercial Facility & OEM|10-Anchor Facility Pack/);
});
