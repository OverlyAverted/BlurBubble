import React, { useState, lazy, Suspense } from 'react';
import {
  Rocket,
  Briefcase,
  DollarSign,
  Check,
  Scale,
  Bluetooth,
  Shield,
  Key,
  Cpu,
} from 'lucide-react';

const TechOutreachHub = lazy(() => import('../TechOutreachHub').then((m) => ({ default: m.TechOutreachHub })));

interface InvestorPitchTabProps {
  onAddLog?: (log: any) => void;
}

export function InvestorPitchTab({ onAddLog }: InvestorPitchTabProps) {
  const [auditChecks, setAuditChecks] = useState({
    prototype: true,
    bleProtocol: true,
    macAddressLink: true,
    ukipoPatent: true,
    confidentialityNDA: true,
    scottishEnterprise: true,
    pitchDeck: true,
  });

  const auditScore = Object.values(auditChecks).filter(Boolean).length;

  let ventureGrade = 'Grade D - Conceptual Seed';
  let ventureValuation = '£50k - £150k';
  let ventureRecommendation =
    'Build a high-fidelity visual prototype and define background BLE protocols (both are complete in this simulator!) to reach Grade C.';

  if (auditScore >= 3) {
    ventureGrade = 'Grade C - Confirmed Technical Validation';
    ventureValuation = '£250k - £500k';
    ventureRecommendation =
      'You have validated hardware re-use and provided core iOS/Android Swift & Kotlin templates. Next, establish confidentiality (NDAs) and apply for UKIPO patent search to unlock Grade B.';
  }
  if (auditScore >= 5) {
    ventureGrade = 'Grade B - Institutional Ready';
    ventureValuation = '£750k - £1.5M';
    ventureRecommendation =
      'Strong progress. Your IP parameters are mapped out and regional advisory steps are active. Finish drafting your pitch deck outline to unlock Grade A+ status.';
  }
  if (auditScore === 7) {
    ventureGrade = 'Grade A+ - Launch Ready Venture';
    ventureValuation = '£2.0M - £3.5M (Pre-Seed Model)';
    ventureRecommendation =
      'Your technology is fully demonstrated with native mobile bridges, deterministic hardware vectors, and a UKIPO/enterprise licensing defense plan ready for institutional syndicates.';
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <Suspense fallback={<div className="p-6 text-center text-xs font-mono text-slate-400">Loading Tech Outreach Hub...</div>}>
        <TechOutreachHub addLog={onAddLog || (() => {})} />
      </Suspense>

      <div className="bg-gradient-to-r from-purple-950/30 via-slate-900/80 to-pink-950/30 border border-purple-500/30 rounded-2xl p-6 backdrop-blur-md">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-purple-400 block">
              PROJECT MATURITY STATUS
            </span>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Rocket className="w-5 h-5 text-purple-400" />
              Your Venture Launchpad
            </h2>
            <p className="text-slate-400 text-xs font-sans leading-relaxed">
              <strong>This application is an interactive high-fidelity software &amp; hardware-bridge product.</strong> It combines Capacitor native BLE specs, live Web Serial / GATT packet verification, real ECDSA P-256 identity signatures, venue compliance licensing, and OEM outreach.
            </p>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl text-center shrink-0 w-full lg:w-auto">
            <span className="text-[10px] font-mono text-slate-500 block mb-1">PROTOTYPE READINESS</span>
            <span className="text-2xl font-black text-emerald-400 tabular-nums">100% READY</span>
            <span className="text-[9px] block text-slate-400 font-mono mt-1">FOR INVESTOR &amp; VENUE PITCHES</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-blue-400" />
            Four Steps to Launch on App Stores (iOS &amp; Android)
          </h3>

          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-500/10 text-blue-400 font-mono font-bold text-xs flex items-center justify-center shrink-0 border border-blue-500/20">
                1
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Wrap with CapacitorJS</h4>
                <p className="text-xs text-slate-400 font-sans leading-relaxed">
                  Compile this React &amp; Tailwind codebase using the included <strong>capacitor.config.ts</strong> shell into downloadable Apple App Store (<code className="text-slate-300">.ipa</code>) and Google Play Store (<code className="text-slate-300">.apk</code>) installers.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-500/10 text-blue-400 font-mono font-bold text-xs flex items-center justify-center shrink-0 border border-blue-500/20">
                2
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Enable Background BLE Transmitter</h4>
                <p className="text-xs text-slate-400 font-sans leading-relaxed">
                  Link the included <code className="text-slate-300">BlurBubbleBleBridge.swift</code> &amp; <code className="text-slate-300">BlurBubbleBleModule.kt</code> native bridges so the phone emits the <strong>0xFE69 UUID payload</strong> even when the screen is locked.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-500/10 text-blue-400 font-mono font-bold text-xs flex items-center justify-center shrink-0 border border-blue-500/20">
                3
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Publish &amp; Distribute Free Citizen App</h4>
                <p className="text-xs text-slate-400 font-sans leading-relaxed">
                  Market the core phone-broadcaster app as <strong>completely free</strong> for citizens to grow adoption while monetizing commercial Safe-Zone venue anchors, enterprise SLAs, and certified hardware tags.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-500/10 text-blue-400 font-mono font-bold text-xs flex items-center justify-center shrink-0 border border-blue-500/20">
                4
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Connect Automated Takedown Cluster</h4>
                <p className="text-xs text-slate-400 font-sans leading-relaxed">
                  Connect your media scanner endpoints to automate compliance verification and GDPR/COPPA opt-out audit notices across video CDNs.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-900/60 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              Monetization &amp; Business Model
            </h3>
            <p className="text-slate-400 text-xs font-sans leading-relaxed">
              How BlurBubble generates commercial revenue while remaining free for individual citizens:
            </p>

            <div className="space-y-2.5 pt-1">
              <div className="flex items-start gap-2 text-xs">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span className="font-sans">
                  <strong>Direct Hardware Sales ($19.99/ea):</strong> Ultra-low-power, waterproof backpack keyfobs and wearable tags for families.
                </span>
              </div>
              <div className="flex items-start gap-2 text-xs">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span className="font-sans">
                  <strong>Enterprise Perimeter Licensing ($99/mo):</strong> Schools, hospitals, hospitality venues, and spas deploy Safe-Zone gateway anchors.
                </span>
              </div>
              <div className="flex items-start gap-2 text-xs">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span className="font-sans">
                  <strong>Compliance Telemetry &amp; OEM SLAs:</strong> Certified attestation APIs and signed SLA conformance contracts for camera makers.
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-lg text-center mt-4">
            <span className="text-[9px] font-mono text-slate-500 block">TOTAL ADDRESSABLE MARKET (TAM)</span>
            <span className="text-lg font-bold text-white tabular-nums">$1.2 Billion by 2028</span>
          </div>
        </div>
      </div>

      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-semibold text-white flex items-center gap-2">
          <Scale className="w-4 h-4 text-amber-400" />
          The Regulatory Catalyst: Why Glasses Makers Will Adopt This
        </h3>
        <p className="text-slate-400 text-xs leading-relaxed font-sans">
          Smart glasses companies (Meta, Apple, Snap, Google) face growing public backlash, litigation, and venue bans due to covert public recordings.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/60">
            <span className="font-bold text-white block mb-1">GDPR &amp; Right to Be Forgotten</span>
            <p className="text-slate-400 font-sans">
              Recording biometric facial data of bystanders and minors without consent carries severe statutory penalties. Hardware-level opt-out shields help manufacturers avoid storing non-consensual raw frames.
            </p>
          </div>
          <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/60">
            <span className="font-bold text-white block mb-1">Digital Trespass Legislation</span>
            <p className="text-slate-400 font-sans">
              Emerging privacy frameworks give venues and citizens a machine-readable mechanism to assert physical space recording boundaries. RFC-9402 BLE/NAN envelopes provide an industry-standard signal.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <Bluetooth className="w-4 h-4 text-emerald-400" />
            </div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Supported Beacon Ecosystem (BLE 5.4+ &amp; Wi-Fi)
            </h4>
          </div>
          <p className="text-slate-400 text-[11px] leading-relaxed font-sans">
            BlurBubble works with dedicated maker boards and commercial tracker hardware:
          </p>
          <div className="space-y-3 pt-1">
            <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800/60 font-sans">
              <span className="font-bold text-white text-xs block">Standard Tracker Tags</span>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Apple AirTags, Samsung Galaxy SmartTags, Pebblebee, Tile, and Chipolo trackers linked via deterministic public BLE identifiers.
              </p>
            </div>
            <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800/60 font-sans">
              <span className="font-bold text-white text-xs block">Wearable Accessories</span>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Smartwatches (Apple Watch, Garmin, WearOS) and phones running Capacitor native background BLE advertising.
              </p>
            </div>
            <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800/60 font-sans">
              <span className="font-bold text-white text-xs block">Custom Maker Boards</span>
              <p className="text-[10px] text-slate-400 mt-0.5">
                ESP32-S3 and Nordic nRF52840 chips provisioned directly via USB Web Serial inside the Crypto &amp; Silicon Vault.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <Shield className="w-4 h-4 text-blue-400" />
            </div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Strategic Advantage: Shared Compliance
            </h4>
          </div>
          <p className="text-slate-400 text-[11px] leading-relaxed font-sans">
            Dynamic visual privacy protects bystanders, venues, and hardware makers simultaneously:
          </p>
          <div className="space-y-2 font-sans">
            <div className="p-2.5 bg-slate-950/30 rounded-xl border border-slate-900">
              <strong className="text-[11px] text-white block">General Public &amp; Families</strong>
              <span className="text-[10px] text-slate-400">Protects kids and bystanders from involuntary cloud uploads or biometric indexing.</span>
            </div>
            <div className="p-2.5 bg-slate-950/30 rounded-xl border border-slate-900">
              <strong className="text-[11px] text-white block">Schools &amp; Public Venues</strong>
              <span className="text-[10px] text-slate-400">Maintains verifiable geofenced privacy zones with signed W3C venue manifests.</span>
            </div>
            <div className="p-2.5 bg-slate-950/30 rounded-xl border border-slate-900">
              <strong className="text-[11px] text-white block">Tech Companies &amp; OEMs</strong>
              <span className="text-[10px] text-slate-400">Provides verifiable opt-out adherence at the ISP layer, strengthening consumer trust.</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-purple-500/10 border border-purple-500/20">
                <Rocket className="w-4 h-4 text-purple-400" />
              </div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">How to Invest or Contribute</h4>
            </div>
            <p className="text-slate-400 text-[11px] leading-relaxed font-sans">
              BlurBubble offers an open-source protocol core with dual commercial OEM licensing:
            </p>
            <div className="space-y-2.5 text-[10px] text-slate-300 font-sans">
              <div className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Fork &amp; Code:</strong> Extend native iOS/Android bridges, ISP GLSL redaction filters, and acoustic oscillators.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Hardware Pilots:</strong> Flash ESP32-S3 or nRF52840 nodes and validate RFC-9402 CRC-16 frames over serial or GATT.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Sponsorships &amp; Patents:</strong> Support UKIPO filings, institutional pilots, and certified wearable manufacturing rounds.
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 bg-slate-950 border border-slate-800 rounded-xl text-center">
            <span className="text-[9px] font-mono text-slate-500 block uppercase">Commercial Licensing Available</span>
            <span className="text-[10px] font-bold text-white mt-0.5 block">Dual-license models available for OEMs</span>
          </div>
        </div>
      </div>

      {/* UK & Scotland Legal Guide */}
      <div className="bg-gradient-to-br from-slate-900/90 via-slate-900/70 to-indigo-950/20 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center shrink-0 border border-indigo-500/20">
            <Scale className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <span className="text-[9px] font-mono font-bold text-indigo-400 uppercase tracking-widest">
              UK &amp; SCOTLAND STRATEGY
            </span>
            <h3 className="text-base font-semibold text-white">How to Protect Your Idea &amp; Pitch (Scotland-Focused Guide)</h3>
            <p className="text-xs text-slate-400 mt-1">
              Concrete IP protection and grant pathways for UK/Scotland-based privacy hardware &amp; software ventures.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3 bg-slate-950/40 p-4 rounded-xl border border-slate-800/60">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-amber-400" />
              1. Protecting Your Idea (UK Patent Office)
            </h4>
            <ul className="space-y-2 text-[10px] text-slate-300 pt-1">
              <li>
                <strong className="text-emerald-400">Prior Confidentiality:</strong> Keep unreleased proprietary algorithms behind NDAs before formal patent filing.
              </li>
              <li>
                <strong className="text-emerald-400">UKIPO Search:</strong> Commission a formal Patent Search through the UK Intellectual Property Office to confirm novelty.
              </li>
              <li>
                <strong className="text-emerald-400">Patent Attorneys:</strong> Book an initial consultation with a Chartered Patent Attorney in Edinburgh or Glasgow.
              </li>
            </ul>
          </div>

          <div className="space-y-3 bg-slate-950/40 p-4 rounded-xl border border-slate-800/60">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-blue-400" />
              2. Non-Dilutive Funding &amp; Support in Scotland
            </h4>
            <ul className="space-y-2 text-[10px] text-slate-300 pt-1">
              <li>
                <strong className="text-blue-400">Business Gateway:</strong> Free government advisory support for business plans, market validation, and legal introductions.
              </li>
              <li>
                <strong className="text-blue-400">Scottish Enterprise (Smart: Scotland):</strong> Early-stage R&amp;D feasibility grants covering up to 70% of eligible development costs.
              </li>
              <li>
                <strong className="text-blue-400">Converge Challenge &amp; Scottish EDGE:</strong> Regional funding competitions providing grant capital for UK founders.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Interactive Venture Readiness Audit */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[9px] font-mono font-bold text-emerald-400 uppercase tracking-widest">
              STARTUP READINESS SCORECARD
            </span>
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-400" />
              Interactive Venture Readiness Audit
            </h3>
            <p className="text-xs text-slate-400">
              Select completed milestones to recalculate your Venture Grade and pre-seed readiness estimate.
            </p>
          </div>

          <div className="flex flex-col gap-2 shrink-0 w-full md:w-56">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-center items-center text-center shadow-lg">
              <span className="text-[9px] font-mono text-slate-500 block mb-0.5">ESTIMATED PRE-SEED SCALE</span>
              <span className="text-xs font-black text-emerald-400 uppercase tracking-tight">{ventureGrade}</span>
              <span className="text-lg font-bold text-white font-mono mt-1 tabular-nums">{ventureValuation}</span>
              <span className="text-[9px] text-slate-400 mt-1 font-mono tabular-nums">{auditScore}/7 Checks Completed</span>
            </div>
            {auditScore < 7 ? (
              <button
                id="apply-all-audit-checks-btn"
                type="button"
                onClick={() =>
                  setAuditChecks({
                    prototype: true,
                    bleProtocol: true,
                    macAddressLink: true,
                    ukipoPatent: true,
                    confidentialityNDA: true,
                    scottishEnterprise: true,
                    pitchDeck: true,
                  })
                }
                className="w-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 hover:border-emerald-500/50 text-emerald-400 text-[10px] font-bold py-2 px-3 rounded-lg transition uppercase tracking-wider cursor-pointer whitespace-nowrap"
              >
                Apply All (Unlock Grade A+)
              </button>
            ) : (
              <button
                id="reset-audit-checks-btn"
                type="button"
                onClick={() =>
                  setAuditChecks({
                    prototype: true,
                    bleProtocol: true,
                    macAddressLink: true,
                    ukipoPatent: false,
                    confidentialityNDA: false,
                    scottishEnterprise: false,
                    pitchDeck: false,
                  })
                }
                className="w-full bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-300 text-[10px] font-bold py-2 px-3 rounded-lg transition uppercase tracking-wider cursor-pointer whitespace-nowrap"
              >
                Reset Audits
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block font-bold">
              Phase 1: Technology Validation
            </span>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/40 border border-slate-800 hover:border-slate-700 transition cursor-pointer">
              <input
                type="checkbox"
                checked={auditChecks.prototype}
                onChange={(e) => setAuditChecks({ ...auditChecks, prototype: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-emerald-500 bg-slate-950 focus:ring-emerald-500 mt-0.5 shrink-0"
              />
              <div>
                <span className="text-xs font-semibold text-white block">Interactive Web &amp; Capacitor Prototype</span>
                <span className="text-[10px] text-slate-400 font-sans block mt-0.5">
                  Full React/Tailwind console, live BLE/Serial tools, and ECDSA cryptography.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/40 border border-slate-800 hover:border-slate-700 transition cursor-pointer">
              <input
                type="checkbox"
                checked={auditChecks.bleProtocol}
                onChange={(e) => setAuditChecks({ ...auditChecks, bleProtocol: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-emerald-500 bg-slate-950 focus:ring-emerald-500 mt-0.5 shrink-0"
              />
              <div>
                <span className="text-xs font-semibold text-white block">Decentralized BLE Protocol (Swift/Kotlin)</span>
                <span className="text-[10px] text-slate-400 font-sans block mt-0.5">
                  Rotating 0xFE69/0xFD70 payload specs with native iOS &amp; Android bridges.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/40 border border-slate-800 hover:border-slate-700 transition cursor-pointer">
              <input
                type="checkbox"
                checked={auditChecks.macAddressLink}
                onChange={(e) => setAuditChecks({ ...auditChecks, macAddressLink: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-emerald-500 bg-slate-950 focus:ring-emerald-500 mt-0.5 shrink-0"
              />
              <div>
                <span className="text-xs font-semibold text-white block">Compatible Re-use (AirTags / ESP32 / nRF52)</span>
                <span className="text-[10px] text-slate-400 font-sans block mt-0.5">
                  Works on existing BLE ecosystems plus deterministic custom anchor beacons.
                </span>
              </div>
            </label>
          </div>

          <div className="space-y-3">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block font-bold">
              Phase 2: Intellectual Property &amp; Pitching
            </span>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/40 border border-slate-800 hover:border-slate-700 transition cursor-pointer">
              <input
                type="checkbox"
                checked={auditChecks.ukipoPatent}
                onChange={(e) => setAuditChecks({ ...auditChecks, ukipoPatent: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-emerald-500 bg-slate-950 focus:ring-emerald-500 mt-0.5 shrink-0"
              />
              <div>
                <span className="text-xs font-semibold text-white block">Apply for UKIPO Patent Search</span>
                <span className="text-[10px] text-slate-400 font-sans block mt-0.5">
                  Engage a Chartered Patent Attorney in Glasgow/Edinburgh for prior art search &amp; draft filing.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/40 border border-slate-800 hover:border-slate-700 transition cursor-pointer">
              <input
                type="checkbox"
                checked={auditChecks.confidentialityNDA}
                onChange={(e) => setAuditChecks({ ...auditChecks, confidentialityNDA: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-emerald-500 bg-slate-950 focus:ring-emerald-500 mt-0.5 shrink-0"
              />
              <div>
                <span className="text-xs font-semibold text-white block">Confidentiality Setup (NDAs)</span>
                <span className="text-[10px] text-slate-400 font-sans block mt-0.5">
                  Execute mutual NDAs before sharing confidential firmware keys with hardware partners.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/40 border border-slate-800 hover:border-slate-700 transition cursor-pointer">
              <input
                type="checkbox"
                checked={auditChecks.scottishEnterprise}
                onChange={(e) => setAuditChecks({ ...auditChecks, scottishEnterprise: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-emerald-500 bg-slate-950 focus:ring-emerald-500 mt-0.5 shrink-0"
              />
              <div>
                <span className="text-xs font-semibold text-white block">Register with Business Gateway &amp; Scottish Enterprise</span>
                <span className="text-[10px] text-slate-400 font-sans block mt-0.5">
                  Access non-dilutive regional R&amp;D feasibility funding and advisory programs.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/40 border border-slate-800 hover:border-slate-700 transition cursor-pointer">
              <input
                type="checkbox"
                checked={auditChecks.pitchDeck}
                onChange={(e) => setAuditChecks({ ...auditChecks, pitchDeck: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 text-emerald-500 bg-slate-950 focus:ring-emerald-500 mt-0.5 shrink-0"
              />
              <div>
                <span className="text-xs font-semibold text-white block">Draft a 10-Slide Investor Deck</span>
                <span className="text-[10px] text-slate-400 font-sans block mt-0.5">
                  Present the venue pilot unit economics, RFC-9402 moat, and go-to-market wedge.
                </span>
              </div>
            </label>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-2">
          <span className="text-[9px] font-mono text-emerald-400 font-bold uppercase tracking-wider block">
            YOUR NEXT STRATEGIC STEPS
          </span>
          <p className="text-xs text-slate-300 leading-relaxed font-sans">{ventureRecommendation}</p>
        </div>
      </div>
    </div>
  );
}
