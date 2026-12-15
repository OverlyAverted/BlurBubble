import React, { useState } from 'react';
import {
  Shield,
  Radio,
  Key,
  EyeOff,
  Sparkles,
  Layers,
  ArrowRight,
  Cpu,
  Smartphone,
  Store,
} from 'lucide-react';

export function TimelineSpecsTab() {
  const [activeStep, setActiveStep] = useState(1);

  const steps = [
    {
      id: 1,
      title: '1. Setup & Smart Tag Pairing',
      subtitle: 'The Family & Asset Setup',
      icon: <Smartphone className="w-5 h-5 text-emerald-400" />,
      description:
        'You download the BlurBubble app on your phone. To protect yourself, a child, or private assets, you register biometric or item hashes and link any compatible beacon. This includes Apple AirTags, Samsung SmartTags, Tile keyfobs, standard Pebblebees, custom ESP32/NRF52 firmware boards, or any device broadcasting Bluetooth 5.4, Wi-Fi probe requests, or Wi-Fi Neighbor Awareness Networking (NAN) signals.',
      technical:
        'The beacon continuously broadcasts an encrypted, rolling Bluetooth Low Energy (BLE 5.4) or Wi-Fi beacon envelope. Under BLE 5.4, it leverages Periodic Advertising with Responses (PAwR) and Channel Sounding to establish ultra-low-power, sub-meter spatial telemetry without cellular/internet dependencies.',
    },
    {
      id: 2,
      title: '2. Silent Broadcast',
      subtitle: 'Smart Geofence Detection',
      icon: <Radio className="w-5 h-5 text-blue-400" />,
      description:
        'When walking past a boundary, entering a school, or joining a private event, your wearable tag silently broadcasts an opt-out preference in a 25-meter range. If a child in a pre-registered school uniform enters a school geofence zone, nearby compliant glasses or phone cameras immediately catch the signal at the entrance, establishing an automated spatial shield.',
      technical:
        'The protocol rotates asymmetric ephemeral signatures every 30 seconds locally, securing the user against physical tracking/stalking. Geofenced AC-anchors broadcast localized encryption parameters, automatically declaring uniform-wearers or company assets as strict opt-out targets.',
    },
    {
      id: 3,
      title: '3. Glasses & Camera Intercept',
      subtitle: 'Hardware-Level Recognition',
      icon: <Store className="w-5 h-5 text-purple-400" />,
      description:
        "An unfamiliar patron wearing smart glasses, holding an action camera, or flying a drone starts recording video. The camera device's compliant background operating system scans for Bluetooth 5.4 and Wi-Fi probe alerts, identifying the opt-out signal within microseconds.",
      technical:
        'Compliant hardware processors (Meta, Apple, Google, DJI, GoPro) register standard background listeners. Upon intercepting the RFC-9402 Manufacturer Specific flag (UUID 0xFE69), the device computes signal strength and pairs the metadata with local neural mesh models.',
    },
    {
      id: 4,
      title: '4. Onboard Blurring',
      subtitle: 'On-Chip Redaction Layer',
      icon: <EyeOff className="w-5 h-5 text-amber-400" />,
      description:
        "Before a single frame is committed to memory or broadcasted to a live stream, the camera's onboard Image Signal Processor (ISP) applies real-time facial and item redaction. Faces of kids, company displays, or private belongings appear as a dynamic, high-fidelity blur silhouette, keeping raw data completely unsaved.",
      technical:
        'Enforces a hardware-level Gaussian or pixelation mask at the ISP layer. This legally immunizes tech companies from data collection penalties (GDPR/COPPA) as raw, un-redacted video footage is never stored, processed, or cached.',
    },
    {
      id: 5,
      title: '5. Fail-Safe Web Scrubber',
      subtitle: 'Retroactive AI Protection',
      icon: <Sparkles className="w-5 h-5 text-rose-400" />,
      description:
        "If a user records with non-compliant devices, our AI-driven crawler automatically sweeps platforms like YouTube, TikTok, Instagram, Facebook, and major audio streaming indexes (Spotify, SoundCloud). If registered biometrics, items, or children's uniform hashes are matched in the uploaded media, the system triggers retroactive automated blurring and legally-compliant takedowns.",
      technical:
        'Maintains a cloud crawler executing deep facial and audio spectral scans. Upon detection of raw exposures, the system issues API-driven retrospective blurring requests to video networks, providing full-coverage protection from all public and corporate sides.',
    },
  ];

  const currentStep = steps[activeStep - 1] || steps[0];

  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
        <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-4">
          <Shield className="w-5 h-5 text-emerald-400" />
          The &ldquo;BlurBubble&rdquo; Open Protocol
        </h2>
        <p className="text-slate-400 text-sm leading-relaxed mb-6 font-sans">
          The BlurBubble framework is a decentralized, open-source protocol designed to bridge the gap between wearable AI recording tech (smart glasses, AR visors) and personal privacy rights. Rather than relying on central tracking, it creates a localized digital boundary.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/60">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-3">
              <Radio className="w-4 h-4 text-emerald-400" />
            </div>
            <h3 className="text-sm font-semibold text-white mb-2">1. Localized Beacon</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              Your phone or smart accessory broadcasts an encrypted Bluetooth Low Energy (BLE) &amp; WiFi-NAN signal with your current opt-out preference. No internet connection is required.
            </p>
          </div>

          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/60">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center mb-3">
              <Key className="w-4 h-4 text-amber-400" />
            </div>
            <h3 className="text-sm font-semibold text-white mb-2">2. Rolling Anon IDs</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              To prevent tracking your whereabouts, your broadcasted ID rotates cryptographically every 30 seconds, using a zero-knowledge key system similar to Find My protocols.
            </p>
          </div>

          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/60">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center mb-3">
              <EyeOff className="w-4 h-4 text-blue-400" />
            </div>
            <h3 className="text-sm font-semibold text-white mb-2">3. Hardware-Level Blur</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              Hardware manufacturers (like Meta, Apple, or Google) implement the standard parser in their device&apos;s onboard neural core. If a beacon is near, the local camera stream is auto-blurred before saving.
            </p>
          </div>

          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/60">
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center mb-3">
              <Sparkles className="w-4 h-4 text-rose-400" />
            </div>
            <h3 className="text-sm font-semibold text-white mb-2">4. Fail-Safe AI Scrubber</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              If bypass hardware or non-compliant cameras record you, an AI-powered crawler automatically sweeps social streams and submits API blur/redaction requests directly to video networks.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Scenario Walkthrough Section */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-6">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold block mb-1">
            REAL-WORLD DEMONSTRATION
          </span>
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-400" />
            Interactive Scenario Walkthrough: A Day at McDonald&apos;s
          </h3>
          <p className="text-slate-400 text-xs leading-relaxed font-sans mt-1">
            Let&apos;s trace exactly how your family setup prevents unwanted recording step-by-step when your child enters a local venue. Click through the timeline steps below to see the mechanics in action.
          </p>
        </div>

        {/* Timeline Step Indicators */}
        <div className="flex flex-wrap gap-2 pb-2 border-b border-slate-800">
          {steps.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveStep(st.id)}
              className={`flex-1 min-w-[120px] text-left px-3 py-2 rounded-lg border text-xs transition-all cursor-pointer ${
                activeStep === st.id
                  ? 'bg-blue-500/10 border-blue-500/50 text-white'
                  : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-0.5">
                {st.icon}
                <span className="font-mono text-[10px] font-bold">STEP {st.id}</span>
              </div>
              <p className="font-semibold truncate">{st.title.replace(/^\d\.\s/, '')}</p>
            </button>
          ))}
        </div>

        {/* Selected Step Display */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-950/50 rounded-xl border border-slate-800/60 p-5 items-stretch">
          <div className="lg:col-span-8 space-y-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Scenario Timeline Point</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                <span className="text-xs font-semibold text-blue-400 uppercase font-mono">{currentStep.subtitle}</span>
              </div>
              <h4 className="text-base font-bold text-white flex items-center gap-2">{currentStep.title}</h4>
              <p className="text-sm text-slate-300 leading-relaxed font-sans">{currentStep.description}</p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5 space-y-1.5">
              <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
                Under The Hood Protocol Layer
              </span>
              <p className="text-xs leading-normal font-mono text-emerald-400/90">
                {currentStep.technical}
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 bg-slate-900/40 rounded-xl border border-slate-800/80 p-4 flex flex-col justify-between items-center text-center relative overflow-hidden min-h-[220px]">
            <div className="space-y-2 my-auto">
              {activeStep === 1 && (
                <>
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto">
                    <Smartphone className="w-5 h-5 text-emerald-400" />
                  </div>
                  <h5 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Beacon Provisioned</h5>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Smart Tag synced to app coordinates. Face vector template locked on hardware memory keys.
                  </p>
                </>
              )}
              {activeStep === 2 && (
                <>
                  <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto">
                    <Radio className="w-5 h-5 text-blue-400" />
                  </div>
                  <h5 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Silent 2.4GHz Wave</h5>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Silent BLE broadcast extends 25 meters across the dining tables, rotating security tokens anonymously.
                  </p>
                </>
              )}
              {activeStep === 3 && (
                <>
                  <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto">
                    <Store className="w-5 h-5 text-purple-400" />
                  </div>
                  <h5 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Protocol Interception</h5>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Patron&apos;s smart glasses read the localized signal. Handshake protocols are confirmed instantly.
                  </p>
                </>
              )}
              {activeStep === 4 && (
                <>
                  <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto">
                    <EyeOff className="w-5 h-5 text-amber-400" />
                  </div>
                  <h5 className="text-xs font-bold text-white uppercase tracking-wider font-mono">ISP-Level Scrubbing</h5>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Onboard neural processors in glasses automatically isolate the child&apos;s coordinate and apply dynamic blurring.
                  </p>
                </>
              )}
              {activeStep === 5 && (
                <>
                  <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto">
                    <Sparkles className="w-5 h-5 text-rose-400" />
                  </div>
                  <h5 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Web Face Scrubber</h5>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Crawler scans YouTube &amp; TikTok indices using vector templates, protecting identity retroactively.
                  </p>
                </>
              )}
            </div>

            <div className="w-full flex gap-1.5 pt-2 border-t border-slate-900 justify-between text-[11px] text-slate-500 font-mono">
              <span>ACTIVE MODEL</span>
              <span className="text-blue-400 font-bold">compliance_v2</span>
            </div>
          </div>
        </div>
      </div>

      {/* School & Playground Zones */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-6">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2 mb-1.5">
            <Cpu className="w-4 h-4 text-emerald-400" />
            School &amp; Playground Zone Enforcement: How It Works
          </h3>
          <p className="text-slate-400 text-xs leading-relaxed font-sans">
            Protecting sensitive zones like primary schools and playgrounds requires a multi-layered security shield. Instead of single points of failure, the protocol blends three distinct detection technologies:
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-slate-950/40 p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs font-bold">
                <span className="text-blue-400">MODE 1</span>
                <span className="text-slate-600">&middot;</span>
                <span className="text-slate-400">SOFTWARE</span>
              </div>
              <h4 className="text-sm font-semibold text-white">1. Map Geofencing (Zero Hardware)</h4>
              <p className="text-xs text-slate-400 leading-relaxed font-sans">
                The school registers its boundary coordinates on an open global <strong>No-Record Registry</strong>. When smart glasses enter this GPS polygon, the device&apos;s operating system automatically enforces localized blurring.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-900 flex items-center justify-between text-[11px] font-sans">
              <span className="text-slate-500">School Cost:</span>
              <span className="text-emerald-400 font-bold tabular-nums">FREE ($0)</span>
            </div>
          </div>

          <div className="bg-slate-950/40 p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs font-bold">
                <span className="text-emerald-400">MODE 2</span>
                <span className="text-slate-600">&middot;</span>
                <span className="text-slate-400">HARDWARE</span>
              </div>
              <h4 className="text-sm font-semibold text-white">2. Local Radio Beacons (RF Gateways)</h4>
              <p className="text-xs text-slate-400 leading-relaxed font-sans">
                The school plugs in small wireless beacons at entrances and playgrounds. These broadcast localized <strong>BLE &amp; UWB tokens</strong>. Any glasses within range immediately parse the token and enforce privacy, regardless of GPS signal strength.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-900 flex items-center justify-between text-[11px] font-sans">
              <span className="text-slate-500">School Cost:</span>
              <span className="text-blue-400 font-bold tabular-nums">Minimal (~$35/Beacon)</span>
            </div>
          </div>

          <div className="bg-slate-950/40 p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs font-bold">
                <span className="text-purple-400">MODE 3</span>
                <span className="text-slate-600">&middot;</span>
                <span className="text-slate-400">AI VISION</span>
              </div>
              <h4 className="text-sm font-semibold text-white">3. On-Device Vision AI (Automatic)</h4>
              <p className="text-xs text-slate-400 leading-relaxed font-sans">
                Even without maps or beacons, the glasses&apos; local vision chip runs <strong>real-time landmark classification</strong>. If the camera views specialized classroom environments, playground toys, or school crests, it immediately redacts faces.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-900 flex items-center justify-between text-[11px] font-sans">
              <span className="text-slate-500">School Cost:</span>
              <span className="text-purple-400 font-bold">Onboard Wearable Core</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
