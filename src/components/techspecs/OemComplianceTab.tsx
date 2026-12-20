import {
Activity,
ArrowRight,
Battery,
Code,
Cpu,
Download,
Globe,
Lock,
Radio,
RefreshCw,
Search,
Server,
Sliders,
Video,
Volume2,
Zap,
} from 'lucide-react';
import { useEffect,useState } from 'react';

interface OemComplianceTabProps {
  cryptoState?: {
    publicKeyBase64: string;
    signatureBase64: string;
    signDurationMs: number;
    verifyDurationMs: number;
    fullFingerprint: string;
    verified: boolean;
    lastRotated: number;
  } | null;
}

const PATCH_ENTRIES = [
  { key: 'apple', badge: 'iOS CoreMedia SDK', title: 'Apple CoreMedia / AVFoundation Patch', desc: 'Intercept camera sessions inside UIKit/AVKit on iOS 16+. Automatically pixelates faces matching BLE Opt-Out envelopes.' },
  { key: 'google', badge: 'Android Camera2 OS', title: 'Google Android Camera2 API Extension', desc: 'Android AOSP compliant HAL filter hook operating on Pixel & Samsung mobile processors natively.' },
  { key: 'gopro', badge: 'GoPro Firmware', title: 'GoPro Hero 11/12/13 Compliant Firmware', desc: 'Firmware payload for GP2 SoC intercepting action video streams with fast mosaic redaction filters.' },
  { key: 'meta', badge: 'Meta Glasses OS', title: 'Meta Horizon Glasses / Ray-Ban Patch', desc: 'Direct integration for smart glasses camera loops applying micro-blur boundaries on opt-out wearers.' },
  { key: 'dji', badge: 'DJI SDK', title: 'DJI Drone Gimbal & Video SDK Patch', desc: 'Integrates drone flight controllers with physical opt-out boundaries during aerial capture.' },
  { key: 'microsoft', badge: 'Microsoft HoloLens', title: 'Microsoft HoloLens / Spatial SDK Patch', desc: 'Integrates Windows Holographic OS & OpenXR runtime layers with BlurBubble spatial redaction.' },
  { key: 'sony', badge: 'Sony ISP Firmware', title: 'Sony Alpha / IMX Sensor SDK Patch', desc: 'BIONZ XR microcode hook applying hardware obfuscation at IMX sensor ISP registers.' },
  { key: 'samsung', badge: 'Samsung Knox HAL', title: 'Samsung Galaxy Knox SDK Patch', desc: 'Low-level integration with Samsung Knox platform enclaves rendering system-wide opt-out blurs.' },
  { key: 'ai_vision', badge: 'AI Vision Models', title: 'Global AI Vision Compliance Hook', desc: 'Scrubs or blurs registered commitment tokens at multi-modal model gateways before visual inference.' },
  { key: 'pro_optics', badge: 'Pro Camera ISP', title: 'Canon, Nikon & RED ISP Firmware', desc: 'Low-level ISP hook enforcing raw sensor redaction before writing cinema frames to storage.' },
  { key: 'depth_sensors', badge: 'LiDAR & IR Sensors', title: 'LiDAR, ToF & Infrared Depth Patch', desc: 'Scrambles 3D point cloud coordinate grids surrounding registered opt-out beacons.' },
];

export function OemComplianceTab({ cryptoState }: OemComplianceTabProps) {
  const [oemSubTab, setOemSubTab] = useState<'protocols' | 'cameras' | 'crawlers' | 'patches' | 'sandbox'>('protocols');
  const [oemPayloadParams, setOemPayloadParams] = useState({
    scope: 'opt-out-global',
    format: 'ECDSA-P256-SHA256',
    enableVideoBlur: true,
    enableAudioScramble: true,
    minDistance: 15,
    keyRotInterval: 15,
    vibrationPulsePattern: '200-100-200',
  });
  const [isSimulatingOemBroadcaster, setIsSimulatingOemBroadcaster] = useState<boolean>(false);
  const [oemBroadcastLogs, setOemBroadcastLogs] = useState<string[]>([
    'System offline. Awaiting activation signal...',
  ]);
  const [crawlerScanning, setCrawlerScanning] = useState<boolean>(false);
  const [crawlerScanProgress, setCrawlerScanProgress] = useState<number>(0);
  const [crawlerPlatform, setCrawlerPlatform] = useState<
    'all' | 'youtube' | 'tiktok' | 'spotify' | 'instagram' | 'microsoft' | 'openai'
  >('all');
  const [crawlerLogs, setCrawlerLogs] = useState<string[]>([]);
  const [crawlerResultsCount, setCrawlerResultsCount] = useState<number>(0);

  const [patchInstallState, setPatchInstallState] = useState<
    Record<string, 'ready' | 'downloading' | 'verifying' | 'installed'>
  >({
    apple: 'ready',
    google: 'ready',
    gopro: 'ready',
    meta: 'ready',
    dji: 'ready',
    microsoft: 'ready',
    sony: 'ready',
    samsung: 'ready',
    ai_vision: 'ready',
    pro_optics: 'ready',
    depth_sensors: 'ready',
  });
  const [patchConsoleLogs, setPatchConsoleLogs] = useState<string[]>([]);

  const [sandboxScenario, setSandboxScenario] = useState<'commute' | 'office' | 'cafe' | 'concert'>('commute');
  const [sandboxFeaturesEnabled, setSandboxFeaturesEnabled] = useState<boolean>(false);
  const [sandboxIsRunning, setSandboxIsRunning] = useState<boolean>(false);
  const [sandboxProgress, setSandboxProgress] = useState<number>(0);
  const [sandboxLogs, setSandboxLogs] = useState<string[]>([
    "Sandbox diagnostics engine ready. Select a scenario and press 'Trigger Run'.",
  ]);
  const [sandboxBatteryLevel, setSandboxBatteryLevel] = useState<number>(100);

  useEffect(() => {
    if (!sandboxIsRunning) return;

    let isMounted = true;
    let currentProgress = 0;
    setSandboxProgress(0);
    setSandboxBatteryLevel(100);

    const logMessages: Record<'commute' | 'office' | 'cafe' | 'concert', { progress: number; text: string }[]> = {
      commute: [
        { progress: 0, text: '[SYSTEM] Triggering Real-World Test Scenario: Morning Commute (Subway Station)' },
        { progress: 10, text: 'Detecting active BLE node density: 140 devices broadcasting in proximity.' },
        {
          progress: 20,
          text: sandboxFeaturesEnabled
            ? '[COLLISION RISK] 42% packet collision threshold exceeded. Activating Decentralized Slot Allocation (Annex B).'
            : '[CRITICAL] 42% packet collision on 2.4 GHz. Packets dropping from congested queue.',
        },
        {
          progress: 40,
          text: sandboxFeaturesEnabled
            ? '[RESOLVED] Shield allocated to dynamic, non-colliding TSCH slot. Packet Delivery Rate: 99.8%.'
            : '[LEAK] Bystander smart camera missed the RFC-9402 tag. Compliance status lost.',
        },
        { progress: 60, text: 'Citizen boarding train. Physical concrete and metal walls attenuating signals by -15dB.' },
        {
          progress: 80,
          text: sandboxFeaturesEnabled
            ? '[RESOLVED] TX Power boosted dynamically to +8dBm. Overcoming structural physical blockage.'
            : '[FAIL] Signal level dropped below minimum receiver sensitivity (-95dBm). Zero protection radius.',
        },
        {
          progress: 100,
          text: sandboxFeaturesEnabled
            ? '[SUCCESS] Morning commute test completed. Final Compliance Score: 100% SECURED.'
            : '[FAIL] Morning commute test completed. Final Compliance Score: 58% CRITICAL LEAKS.',
        },
      ],
      office: [
        { progress: 0, text: '[SYSTEM] Triggering Real-World Test Scenario: Boardroom Meeting' },
        { progress: 15, text: 'Entering enterprise headquarters. Videoconference camera active.' },
        { progress: 35, text: 'Synchronization audit. Device clock drift offset detected: +95 seconds.' },
        {
          progress: 55,
          text: sandboxFeaturesEnabled
            ? '[RESOLVED] Sliding-Time-Window Validator verified dynamic decoy token in (t+1) offset frame.'
            : '[FAIL] Camera server rejected decoy signature as EXPIRED (requires strictly locked clocks).',
        },
        {
          progress: 75,
          text: sandboxFeaturesEnabled
            ? '[SECURED] Cryptographic agreement established. Video-blur filter applied on conference screen.'
            : '[LEAK] Videoconference feed streamed unredacted boardroom faces directly to public cloud.',
        },
        {
          progress: 100,
          text: sandboxFeaturesEnabled
            ? '[SUCCESS] Office meeting test completed. Final Compliance Score: 100% SECURED.'
            : '[FAIL] Office meeting test completed. Final Compliance Score: 40% EXPOSED.',
        },
      ],
      cafe: [
        { progress: 0, text: '[SYSTEM] Triggering Real-World Test Scenario: Outdoor Cafe Workspace' },
        { progress: 15, text: 'Sitting at patio table. Standard shield configured at 100% scanning cycle.' },
        {
          progress: 40,
          text: sandboxFeaturesEnabled
            ? '[RESOLVED] Proximity Hook detects no nearby active cameras. Throttling scan rate to 1% (Low Power Mode).'
            : '[WARNING] Continuous 50Hz BLE scan active. High thermal output and accelerated battery drain.',
        },
        {
          progress: 70,
          text: sandboxFeaturesEnabled
            ? '[OPTIMIZED] Power drainage minimized. Device temperature dropped by 8°C. Simulated battery: 92%.'
            : '[CRITICAL] Battery exhausted (0%). Hardware controller shutdown initiated.',
        },
        {
          progress: 85,
          text: sandboxFeaturesEnabled
            ? '[SECURED] Motion sensor wakes scanning instantly upon detecting local camera focus signals.'
            : '[FAIL] Compliance shield dead. Citizen exposed to surrounding smartphone cameras.',
        },
        {
          progress: 100,
          text: sandboxFeaturesEnabled
            ? '[SUCCESS] Cafe workspace test completed. Final Compliance Score: 100% SECURED.'
            : '[FAIL] Cafe workspace test completed. Final Compliance Score: 0% EXPOSED.',
        },
      ],
      concert: [
        { progress: 0, text: '[SYSTEM] Triggering Real-World Test Scenario: Crowded Music Concert' },
        { progress: 15, text: 'Entering open-air stadium. Ambient Sound Pressure Level: 104 dBA.' },
        { progress: 35, text: 'Acoustic interference: Infrasound / subwoofer pulses overloading standard micro-scrambler.' },
        {
          progress: 55,
          text: sandboxFeaturesEnabled
            ? '[RESOLVED] Injected robust, high-frequency psychoacoustic spread-spectrum audio watermark.'
            : '[FAIL] Audio acoustic guard pulses drowned by concert subwoofers.',
        },
        {
          progress: 75,
          text: sandboxFeaturesEnabled
            ? '[RESOLVED] Body-loss compensation algorithm enabled. BLE TX power active at +10dBm.'
            : '[FAIL] Human body tissue blocking 2.4 GHz BLE signal. Packet delivery dropped to 15%.',
        },
        {
          progress: 100,
          text: sandboxFeaturesEnabled
            ? '[SUCCESS] Concert stadium test completed. Final Compliance Score: 100% SECURED.'
            : '[FAIL] Concert stadium test completed. Final Compliance Score: 48% CRITICAL LEAKS.',
        },
      ],
    };

    setSandboxLogs([`[${new Date().toLocaleTimeString()}] Diagnostics initialized...`]);

    const interval = setInterval(() => {
      if (!isMounted) return;
      currentProgress += 5;

      if (currentProgress <= 100) {
        setSandboxProgress(currentProgress);

        if (sandboxScenario === 'cafe') {
          setSandboxBatteryLevel(
            sandboxFeaturesEnabled ? Math.max(90, Math.round(100 - currentProgress * 0.1)) : Math.max(0, Math.round(100 - currentProgress)),
          );
        } else {
          setSandboxBatteryLevel(Math.max(85, Math.round(100 - currentProgress * 0.15)));
        }

        const match = logMessages[sandboxScenario].find((m) => m.progress === currentProgress);
        if (match) {
          setSandboxLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${match.text}`]);
        }
      } else {
        setSandboxIsRunning(false);
        clearInterval(interval);
      }
    }, 200);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [sandboxIsRunning, sandboxScenario, sandboxFeaturesEnabled]);

  useEffect(() => {
    if (!isSimulatingOemBroadcaster) return;

    let isMounted = true;
    let step = 0;
    const steps = [
      () => `[${new Date().toLocaleTimeString()}] Initializing OEM Broadcast Assembly Buffer...`,
      () => `[${new Date().toLocaleTimeString()}] Resolving local secure element key material (ECDSA P-256)...`,
      () => `[${new Date().toLocaleTimeString()}] Formatting JSON RFC-9402 Opt-Out descriptor payload...`,
      () =>
        `[${new Date().toLocaleTimeString()}] Signed successfully. Signature Base64: ${cryptoState?.signatureBase64?.slice(0, 24) || 'MEQCIDYn3msqHw8P...'}...`,
      () => `[${new Date().toLocaleTimeString()}] Structuring BLE Advertising AD Type 0xFF (Manufacturer Specific)...`,
      () =>
        `[${new Date().toLocaleTimeString()}] BLE ADV Data compiled: [0x1E, 0xFF, 0x99, 0x04, 0x02, ${oemPayloadParams.enableVideoBlur ? '0x01' : '0x00'}, ${oemPayloadParams.enableAudioScramble ? '0x01' : '0x00'}, ${oemPayloadParams.minDistance.toString(16).padStart(2, '0')}]`,
      () => `[${new Date().toLocaleTimeString()}] Active TX: Broadcasting at +4dBm TxPower (Radius ~${oemPayloadParams.minDistance}m)...`,
      () => `[${new Date().toLocaleTimeString()}] [HANDSHAKE] Intercepted by nearby compliant smart camera service.`,
      () => `[${new Date().toLocaleTimeString()}] Camera pipeline validated signature chain. Applying real-time YUV Pixelation.`,
      () => `[${new Date().toLocaleTimeString()}] [HANDSHAKE] Intercepted by nearby aerial gimbal tracker. Applying target mask.`,
      () => `[${new Date().toLocaleTimeString()}] Broadcaster renewable hash rotated. Refreshing ADV buffer.`,
    ];

    setOemBroadcastLogs([`[${new Date().toLocaleTimeString()}] Broadcaster Core Initialized.`]);

    const interval = setInterval(() => {
      if (!isMounted) return;
      if (step < steps.length) {
        const text = steps[step]();
        setOemBroadcastLogs((prev) => [...prev, text]);
        step++;
      } else {
        const rotTime = new Date().toLocaleTimeString();
        setOemBroadcastLogs((prev) => [
          ...prev,
          `[${rotTime}] Rotation triggered. New dynamic broadcast token signed.`,
          `[${rotTime}] Active TX: Broadcasting current cryptographic shield status.`,
        ]);
      }
    }, 1500);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isSimulatingOemBroadcaster, oemPayloadParams, cryptoState]);

  useEffect(() => {
    if (!crawlerScanning) return;

    let isMounted = true;
    let progress = 0;

    const platforms = {
      all: ['YouTube', 'TikTok', 'Spotify', 'Apple Podcasts', 'Instagram', 'Microsoft Azure Video Indexer', 'OpenAI GPT-4o Vision API'],
      youtube: ['YouTube'],
      tiktok: ['TikTok'],
      spotify: ['Spotify'],
      instagram: ['Instagram'],
      microsoft: ['Microsoft Azure Video Indexer'],
      openai: ['OpenAI GPT-4o Vision API'],
    };

    const targetPlats = platforms[crawlerPlatform] || platforms.all;
    setCrawlerLogs([`[${new Date().toLocaleTimeString()}] Launching compliance audit spiders to inspect public directory indexes...`]);
    setCrawlerResultsCount(0);

    const logsList = [
      (p: string) => `[${new Date().toLocaleTimeString()}] Connecting to ${p} Compliance Metadata Hook API...`,
      (p: string) => `[${new Date().toLocaleTimeString()}] Scanning recent upload indices in this region...`,
      (p: string) => `[${new Date().toLocaleTimeString()}] Running face-hash verification and voice-watermark spectral scanner on ${p}...`,
      (p: string) =>
        `[${new Date().toLocaleTimeString()}] ALERT: Detected matching commitment on ${p} video ID #${Math.floor(Math.random() * 9000000 + 1000000)} without opt-out validation.`,
      (p: string) => `[${new Date().toLocaleTimeString()}] Dispatched Redaction Command to ${p} Server. Applying retrospective YUV blurring...`,
      (p: string) => `[${new Date().toLocaleTimeString()}] REDACTED: Compliance applied retrospectively on ${p} node.`,
    ];

    let logIdx = 0;
    let platIdx = 0;

    const interval = setInterval(() => {
      if (!isMounted) return;
      progress += 5;
      if (progress >= 100) {
        setCrawlerScanProgress(100);
        setCrawlerScanning(false);
        setCrawlerLogs((prev) => [
          ...prev,
          `[${new Date().toLocaleTimeString()}] COMPLIANCE CRAWL COMPLETED. All discovered public nodes audited.`,
        ]);
        clearInterval(interval);
        return;
      }

      setCrawlerScanProgress(progress);
      const activePlatform = targetPlats[platIdx % targetPlats.length];
      if (logIdx < logsList.length) {
        setCrawlerLogs((prev) => [...prev, logsList[logIdx](activePlatform)]);
        if (logIdx === 3) {
          setCrawlerResultsCount((c) => c + 1);
        }
        logIdx++;
      } else {
        logIdx = 0;
        platIdx++;
      }
    }, 1200);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [crawlerScanning, crawlerPlatform]);

  const triggerPatchDownload = (platform: string) => {
    setPatchInstallState((prev) => ({ ...prev, [platform]: 'downloading' }));
    setPatchConsoleLogs((prev) => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] [${platform.toUpperCase()}] Fetching compliant OEM SDK repository...`,
      `[${new Date().toLocaleTimeString()}] [${platform.toUpperCase()}] Downloading system header updates (RFC-9402 standard conformance)...`,
    ]);

    setTimeout(() => {
      setPatchInstallState((prev) => ({ ...prev, [platform]: 'verifying' }));
      setPatchConsoleLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] [${platform.toUpperCase()}] Verifying image signature with OEM master key...`,
        `[${new Date().toLocaleTimeString()}] [${platform.toUpperCase()}] Compiling dynamic ISP hardware filter hook...`,
      ]);

      setTimeout(() => {
        setPatchInstallState((prev) => ({ ...prev, [platform]: 'installed' }));
        setPatchConsoleLogs((prev) => [
          ...prev,
          `[${new Date().toLocaleTimeString()}] [${platform.toUpperCase()}] SDK PATCH INSTALLED. Device now honors BlurBubble beacons.`,
        ]);
      }, 1800);
    }, 1800);
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-cyan-400" />
              Global OS &amp; OEM Compliance Portal
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed mt-1 font-sans">
              The developer toolkit and hardware specifications enabling vendors (Apple, Google, Sony, GoPro, DJI, Meta) to natively integrate the BlurBubble Opt-Out standard (RFC-9402) into image sensors, operating systems, and public media platforms.
            </p>
          </div>
          <span className="text-cyan-400 text-xs font-mono font-bold whitespace-nowrap">SDK v4.1.0-RC3</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-6">
          {[
            { id: 'protocols', label: '1. Beacon Protocol', icon: Radio },
            { id: 'cameras', label: '2. Device ISP Integration', icon: Video },
            { id: 'crawlers', label: '3. Post-Upload Redaction', icon: Search },
            { id: 'patches', label: '4. OEM Firmware Patches', icon: Download },
            { id: 'sandbox', label: '5. Real-World Sandbox', icon: Activity },
          ].map((item) => {
            const Icon = item.icon;
            const active = oemSubTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setOemSubTab(item.id as typeof oemSubTab)}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 border cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 font-extrabold'
                    : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {oemSubTab === 'protocols' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-slate-900/40 border border-slate-800 p-6 rounded-2xl space-y-6">
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                Configure Beacon Broadcast
              </h3>
              <p className="text-xs text-slate-400 mt-1 font-sans">
                Adjust parameters of your hardware shield or soft-beacon to inspect raw compliance packets assembled in real-time.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase font-bold block">Protocol Scope</label>
                <select
                  value={oemPayloadParams.scope}
                  onChange={(e) => setOemPayloadParams((prev) => ({ ...prev, scope: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                >
                  <option value="opt-out-global">opt-out-global (Default RFC-9402)</option>
                  <option value="opt-out-school">opt-out-school (Zone Restricted)</option>
                  <option value="opt-out-high-privacy">opt-out-high-privacy (Lockdown)</option>
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-500 uppercase font-bold">Signal Radius (Power)</span>
                  <span className="text-cyan-400 font-bold font-mono tabular-nums">{oemPayloadParams.minDistance} Meters</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="50"
                  step="5"
                  value={oemPayloadParams.minDistance}
                  onChange={(e) => setOemPayloadParams((prev) => ({ ...prev, minDistance: parseInt(e.target.value, 10) }))}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <label className="flex items-center gap-2 cursor-pointer bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 hover:border-slate-700">
                  <input
                    type="checkbox"
                    checked={oemPayloadParams.enableVideoBlur}
                    onChange={(e) => setOemPayloadParams((prev) => ({ ...prev, enableVideoBlur: e.target.checked }))}
                    className="rounded accent-cyan-400 w-3.5 h-3.5"
                  />
                  <div className="text-[10px]">
                    <span className="font-bold text-slate-300 block">Apply Blur</span>
                    <span className="text-slate-500">Real-time YUV</span>
                  </div>
                </label>

                <label className="flex items-center gap-2 cursor-pointer bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 hover:border-slate-700">
                  <input
                    type="checkbox"
                    checked={oemPayloadParams.enableAudioScramble}
                    onChange={(e) => setOemPayloadParams((prev) => ({ ...prev, enableAudioScramble: e.target.checked }))}
                    className="rounded accent-cyan-400 w-3.5 h-3.5"
                  />
                  <div className="text-[10px]">
                    <span className="font-bold text-slate-300 block">Scramble Voice</span>
                    <span className="text-slate-500">Watermark payload</span>
                  </div>
                </label>
              </div>

              <button
                type="button"
                onClick={() => setIsSimulatingOemBroadcaster(!isSimulatingOemBroadcaster)}
                className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 border cursor-pointer whitespace-nowrap ${
                  isSimulatingOemBroadcaster
                    ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                    : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20'
                }`}
              >
                <Radio className="w-4 h-4" />
                {isSimulatingOemBroadcaster ? 'Stop Local Compliance Broadcaster' : 'Start Local Compliance Broadcaster'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-slate-900/40 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between space-y-6">
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Code className="w-4 h-4 text-cyan-400" />
                BLE ADV Packet Assembly &amp; Log Output
              </h3>
              <p className="text-xs text-slate-400 mt-1 font-sans">
                Inspect the low-level Bluetooth Low Energy Manufacturer-Specific AD data structure parsed by compliant receivers.
              </p>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-[9px] text-slate-500 uppercase font-bold font-mono">AD structure payload (HEX dump)</span>
                <div className="flex flex-wrap gap-1.5 mt-2 font-mono text-xs tabular-nums">
                  <span className="bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded">1E</span>
                  <span className="bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded">FF</span>
                  <span className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-1.5 py-0.5 rounded font-bold">99 04</span>
                  <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded font-bold">02</span>
                  <span className="bg-slate-900 text-slate-300 px-1.5 py-0.5 rounded">
                    {oemPayloadParams.enableVideoBlur ? '01' : '00'}
                  </span>
                  <span className="bg-slate-900 text-slate-300 px-1.5 py-0.5 rounded">
                    {oemPayloadParams.enableAudioScramble ? '01' : '00'}
                  </span>
                  <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 px-1.5 py-0.5 rounded font-bold">
                    {oemPayloadParams.minDistance.toString(16).padStart(2, '0').toUpperCase()}
                  </span>
                  {cryptoState?.publicKeyBase64 ? (
                    <>
                      <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded">7A</span>
                      <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded">F3</span>
                      <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded">11</span>
                      <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded">DE</span>
                    </>
                  ) : (
                    <span className="text-slate-600 italic">No signature</span>
                  )}
                  <span className="bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded">00</span>
                  <span className="bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded">00</span>
                  <span className="bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded">EA</span>
                  <span className="bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded">82</span>
                </div>
              </div>

              <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 font-mono text-[10px] text-slate-400 space-y-1.5 h-48 overflow-y-auto">
                {oemBroadcastLogs.map((log, idx) => (
                  <div key={idx} className="border-l-2 border-slate-800 pl-2 leading-relaxed">
                    {log}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {oemSubTab === 'cameras' && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row items-center gap-6 backdrop-blur-md">
            <div className="bg-cyan-500/10 p-4 rounded-xl border border-cyan-500/20 shrink-0">
              <Cpu className="w-10 h-10 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Natively Baked Image Signal Processor (ISP) Censorship</h3>
              <p className="text-sm text-slate-400 mt-1 font-sans leading-relaxed">
                Rather than relying on post-processing, compliant hardware (Apple/Google lenses, GoPro firmware) intercepts raw pixel arrays directly within the camera pipeline (ISP). Before data is saved to flash, a low-latency detector verifies nearby BLE opt-out signatures and pixelates YUV frames.
              </p>
              <p className="text-xs font-mono text-emerald-300 mt-2.5">
                Live Browser Reference: BlazeFace (WebGL2 → XNNPACK WASM CPU) · Native FaceDetector · Offline Cluster · Zero-CDN SHA-256 Cache · ECDSA P-256 Benchmark Receipts
              </p>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-6 border-b border-slate-900 pb-2">
              ON-DEVICE SECURE MEDIA FLOW
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
              <div className="md:col-span-3 bg-slate-900/50 border border-slate-800 p-4 rounded-xl text-center space-y-2">
                <div className="w-8 h-8 rounded-full bg-slate-950 flex items-center justify-center mx-auto border border-slate-800 text-slate-500 text-xs font-bold">
                  1
                </div>
                <h5 className="text-xs font-bold text-white">RAW Optical Feed</h5>
                <p className="text-[10px] text-slate-500 font-sans leading-normal">
                  Full-resolution RGB/YUV data streamed directly from Sony/OmniVision sensor nodes.
                </p>
              </div>

              <div className="md:col-span-1 text-center hidden md:block">
                <ArrowRight className="w-5 h-5 mx-auto text-cyan-400" />
              </div>

              <div className="md:col-span-3 bg-cyan-500/5 border border-cyan-500/30 p-5 rounded-xl text-center space-y-3 relative overflow-hidden">
                <span className="text-[9px] font-mono font-black uppercase text-cyan-400">FILTER ACTIVE</span>
                <div className="w-8 h-8 rounded-full bg-cyan-950 flex items-center justify-center mx-auto border border-cyan-500/30 text-cyan-400 text-xs font-bold">
                  2
                </div>
                <h5 className="text-xs font-bold text-cyan-400">BlurBubble ISP Filter</h5>
                <p className="text-[10px] text-slate-300 font-sans leading-normal">
                  Detects P-256 beacon tags, checks registered biometric commitments in the local BLE envelope, and pixelates YUV matrices.
                </p>
              </div>

              <div className="md:col-span-1 text-center hidden md:block">
                <ArrowRight className="w-5 h-5 mx-auto text-cyan-400" />
              </div>

              <div className="md:col-span-3 bg-slate-900/50 border border-slate-800 p-4 rounded-xl text-center space-y-2">
                <div className="w-8 h-8 rounded-full bg-slate-950 flex items-center justify-center mx-auto border border-slate-800 text-slate-500 text-xs font-bold">
                  3
                </div>
                <h5 className="text-xs font-bold text-emerald-400">Compliant Encoded File</h5>
                <p className="text-[10px] text-slate-500 font-sans leading-normal">
                  MP4, H.265, or AAC output committed to flash storage with visual and acoustic redaction applied.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
            <div className="flex justify-between items-center border-b border-slate-800 pb-4 mb-4">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono">
                ISP PIPELINE REGISTER IMPLEMENTATION (C++)
              </h4>
              <span className="bg-slate-950 text-slate-500 text-[10px] font-mono px-2 py-0.5 rounded border border-slate-800">
                core_camera_filter.cpp
              </span>
            </div>

            <pre className="bg-slate-950 p-5 rounded-xl border border-slate-900 text-cyan-400/90 text-xs font-mono overflow-x-auto leading-relaxed max-h-72">
{`#include <blur_bubble_oem_sdk.h>
#include <image_signal_processor.h>

void OnRawFrameCaptured(YUVFrame* frame, BLEScannerEnvelope* envelope) {
    if (!envelope->HasActiveOptOutSignals()) return;
    for (const auto& signal : envelope->GetActiveSignals()) {
        if (BlurBubble::VerifyOptOutSignature(signal.publicKey, signal.signedToken)) {
            for (auto& face : CoreML::DetectFaces(frame)) {
                if (BlurBubble::MatchesPrivacySignature(face, signal.biometricFingerprint)) {
                    ISP::ApplyPixelationFilter(frame, face, FILTER_LEVEL_PIXELATE);
                }
            }
            if (signal.requestAudioScramble) {
                ISP::InjectAcousticWatermark(frame->audioBuffer, WATERMARK_RFC9402_COMPLIANT);
            }
        }
    }
}`}
            </pre>
          </div>
        </div>
      )}

      {oemSubTab === 'crawlers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-slate-900/40 border border-slate-800 p-6 rounded-2xl space-y-6">
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Search className="w-4 h-4 text-cyan-400" />
                Compliance Audit Spider
              </h3>
              <p className="text-xs text-slate-400 mt-1 font-sans">
                Simulated retroactive audit flow showing how platform upload indices trigger retrospective redaction when unredacted media is spotted.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 uppercase font-bold block">Target Platform Directory</label>
                <select
                  value={crawlerPlatform}
                  onChange={(e) => setCrawlerPlatform(e.target.value as typeof crawlerPlatform)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                >
                  <option value="all">Global (YouTube, TikTok, Spotify, Apple Podcasts, Instagram, Azure, OpenAI)</option>
                  <option value="youtube">YouTube Video Directory only</option>
                  <option value="tiktok">TikTok Video Feed only</option>
                  <option value="spotify">Spotify Streaming Directory</option>
                  <option value="instagram">Instagram Reels feed</option>
                  <option value="microsoft">Microsoft Azure Cognitive Indexer</option>
                  <option value="openai">OpenAI GPT-4o Vision API</option>
                </select>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-slate-500">Scan Progress:</span>
                  <span className="text-white font-bold tabular-nums">{crawlerScanProgress}%</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div
                    className="bg-gradient-to-r from-cyan-400 to-blue-500 h-full transition-all duration-300"
                    style={{ width: `${crawlerScanProgress}%` }}
                  />
                </div>

                <div className="flex justify-between items-center text-xs font-mono pt-1">
                  <span className="text-slate-500">Compliance Breaches Found:</span>
                  <span className={`font-bold font-mono tabular-nums ${crawlerResultsCount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {crawlerResultsCount} videos/podcasts
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!crawlerScanning) setCrawlerScanning(true);
                }}
                disabled={crawlerScanning}
                className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 border cursor-pointer whitespace-nowrap ${
                  crawlerScanning
                    ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20'
                }`}
              >
                <Search className="w-4 h-4" />
                {crawlerScanning ? 'Auditing Public Nodes...' : 'Launch Decentralized Crawler Sweep'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-slate-900/40 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between space-y-6">
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-cyan-400" />
                Distributed Scraper Audit Feed
              </h3>
              <p className="text-xs text-slate-400 mt-1 font-sans">
                Simulated compliance trace as the crawler audits streaming indices and dispatches retrospective redaction hooks.
              </p>
            </div>

            <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 font-mono text-[10px] text-slate-400 space-y-2 h-64 overflow-y-auto">
              {crawlerLogs.length > 0 ? (
                crawlerLogs.map((log, idx) => (
                  <div key={idx} className="border-l-2 border-cyan-900 pl-2.5 leading-relaxed">
                    {log}
                  </div>
                ))
              ) : (
                <div className="text-slate-600 italic text-center py-16">
                  No active crawl running. Trigger the crawler to scan streaming indices.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {oemSubTab === 'patches' && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-cyan-400" />
              OEM Device Firmware &amp; Micro-Code Distribution
            </h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed font-sans">
              Select a hardware model or OS framework to simulate applying the compliant BlurBubble firmware micro-code hook.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {PATCH_ENTRIES.map((entry) => {
              const state = patchInstallState[entry.key] || 'ready';
              return (
                <div
                  key={entry.key}
                  className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono font-bold text-slate-500 uppercase">{entry.badge}</span>
                      <span className={`text-[9px] font-mono font-bold uppercase ${state === 'installed' ? 'text-emerald-400' : 'text-slate-400'}`}>
                        {state}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white">{entry.title}</h4>
                    <p className="text-[11px] text-slate-400 leading-normal font-sans">{entry.desc}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => triggerPatchDownload(entry.key)}
                    disabled={state !== 'ready'}
                    className={`w-full py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      state === 'ready'
                        ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20'
                        : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    {state === 'ready' ? 'Apply Compliant Patch' : state}
                  </button>
                </div>
              );
            })}

            <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <span className="text-[9px] font-mono text-slate-500 uppercase block">OEM Patch Server Output</span>
                <div className="bg-slate-950 h-24 overflow-y-auto font-mono text-[9px] text-cyan-400/80 leading-relaxed pt-1.5">
                  {patchConsoleLogs.length > 0 ? (
                    patchConsoleLogs.slice(-4).map((log, i) => <div key={i}>{log}</div>)
                  ) : (
                    <div className="text-slate-600 italic">No patches compiled yet. Select an OEM target to run verification.</div>
                  )}
                </div>
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono pt-1.5 border-t border-slate-900 shrink-0">
                <span>Server: compliant.blurbubble.org</span>
                <span className="text-emerald-400 font-bold">ONLINE</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {oemSubTab === 'sandbox' && (
        <div className="space-y-8 animate-fadeIn">
          <div className="bg-slate-900/40 border border-slate-800 p-6 rounded-2xl">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              Real-World Deployment Stress Testing &amp; Diagnostics
            </h3>
            <p className="text-xs text-slate-400 mt-1 font-sans">
              Simulate challenging environmental RF conditions (congestion, clock drift, duty-cycle battery drain, high SPL noise) and compare baseline vs. hardened BlurBubble mitigations.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl space-y-4">
                <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider block">
                  1. Select Simulation Environment
                </span>

                <div className="space-y-2.5">
                  {[
                    { id: 'commute', title: 'Morning Commute (Subway)', tag: 'Congestion', desc: 'High density crowd causing BLE packet collisions and metal signal attenuation.', icon: Radio },
                    { id: 'office', title: 'Boardroom Meeting (Clock Drift)', tag: 'Out of Sync', desc: 'Camera hub clock offset from rotating token by over 90 seconds.', icon: Lock },
                    { id: 'cafe', title: 'Outdoor Cafe (Battery Drain)', tag: 'Power', desc: 'Continuous active 50Hz BLE scanning exhausts wearable battery reserves.', icon: Battery },
                    { id: 'concert', title: 'Concert Arena (Acoustic Pressure)', tag: 'Noise', desc: '104 dBA subwoofer SPL and human body attenuation along 2.4GHz paths.', icon: Volume2 },
                  ].map((s) => {
                    const Icon = s.icon;
                    const active = sandboxScenario === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSandboxScenario(s.id as typeof sandboxScenario);
                          setSandboxProgress(0);
                        }}
                        disabled={sandboxIsRunning}
                        className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                          active
                            ? 'bg-cyan-950/20 border-cyan-500/30 text-white'
                            : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:bg-slate-900/30 hover:border-slate-800'
                        }`}
                      >
                        <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                        <div className="space-y-1">
                          <div className="text-xs font-bold flex items-center gap-2">
                            <span>{s.title}</span>
                            <span className="text-[9px] font-mono uppercase text-cyan-400/80">&middot; {s.tag}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 font-sans leading-normal">{s.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl space-y-4">
                <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider block">
                  2. Configure Software Protections
                </span>

                <div className="bg-slate-950 border border-slate-900 p-4 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <label className="text-xs font-bold text-white block">Production Firmware Features</label>
                      <span className="text-[9px] text-slate-400 block font-sans">
                        {sandboxFeaturesEnabled ? 'All production mitigations active.' : 'Testing raw baseline implementation.'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSandboxFeaturesEnabled(!sandboxFeaturesEnabled)}
                      disabled={sandboxIsRunning}
                      className={`w-10 h-6 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                        sandboxFeaturesEnabled ? 'bg-cyan-500' : 'bg-slate-800'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white transition-transform ${
                          sandboxFeaturesEnabled ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="border-t border-slate-900 pt-3 space-y-2 text-[10px] font-mono">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Decentralized TDMA slotting:</span>
                      <span className={sandboxFeaturesEnabled ? 'text-cyan-400' : 'text-slate-600'}>
                        {sandboxFeaturesEnabled ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Sliding Time-Window Buffer:</span>
                      <span className={sandboxFeaturesEnabled ? 'text-cyan-400' : 'text-slate-600'}>
                        {sandboxFeaturesEnabled ? 'ACTIVE (+/-5m)' : 'INACTIVE'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Camera-API Duty Cycling:</span>
                      <span className={sandboxFeaturesEnabled ? 'text-cyan-400' : 'text-slate-600'}>
                        {sandboxFeaturesEnabled ? 'ACTIVE (1%)' : 'INACTIVE'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Spread-Spectrum Acoustic:</span>
                      <span className={sandboxFeaturesEnabled ? 'text-cyan-400' : 'text-slate-600'}>
                        {sandboxFeaturesEnabled ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSandboxIsRunning(true)}
                  disabled={sandboxIsRunning}
                  className={`w-full py-3 rounded-xl text-xs font-bold transition-all border cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap ${
                    sandboxIsRunning
                      ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 border-transparent text-white shadow-lg'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  {sandboxIsRunning ? `Simulating Run... (${sandboxProgress}%)` : 'Trigger Simulated Day Test Run'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-900/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between h-28">
                  <span className="text-[9px] text-slate-500 font-bold uppercase font-mono">Compliance Score</span>
                  <div className="space-y-1">
                    <span
                      className={`text-2xl font-black font-mono tracking-tight tabular-nums ${
                        sandboxProgress === 0 ? 'text-slate-400' : sandboxFeaturesEnabled ? 'text-emerald-400' : 'text-rose-500'
                      }`}
                    >
                      {sandboxProgress === 0
                        ? '---'
                        : sandboxFeaturesEnabled
                          ? '100%'
                          : sandboxScenario === 'commute'
                            ? '58%'
                            : sandboxScenario === 'office'
                              ? '40%'
                              : sandboxScenario === 'cafe'
                                ? '0%'
                                : '48%'}
                    </span>
                    <span
                      className={`text-[9px] font-mono font-bold uppercase block ${
                        sandboxProgress === 0 ? 'text-slate-500' : sandboxFeaturesEnabled ? 'text-emerald-500/80' : 'text-rose-500'
                      }`}
                    >
                      {sandboxProgress === 0 ? 'Awaiting Test' : sandboxFeaturesEnabled ? 'SECURED (PASS)' : 'CRITICAL LEAK'}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-900/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between h-28">
                  <span className="text-[9px] text-slate-500 font-bold uppercase font-mono">Packet Delivery</span>
                  <div className="space-y-1">
                    <div className="flex items-baseline gap-0.5 tabular-nums">
                      <span className="text-2xl font-bold text-white font-mono">
                        {sandboxProgress === 0
                          ? '99.8'
                          : sandboxFeaturesEnabled
                            ? '99.8'
                            : sandboxScenario === 'commute'
                              ? '55'
                              : sandboxScenario === 'office'
                                ? '4'
                                : sandboxScenario === 'cafe'
                                  ? '0'
                                  : '15'}
                      </span>
                      <span className="text-[9px] text-slate-500 font-mono">%</span>
                    </div>
                    <span className="text-[9px] text-slate-400 font-sans block">
                      {sandboxProgress === 0 ? 'System Idle' : sandboxFeaturesEnabled ? 'Optimal reception' : 'Heavily dropped'}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-900/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between h-28">
                  <span className="text-[9px] text-slate-500 font-bold uppercase font-mono">Battery Live</span>
                  <div className="space-y-1">
                    <div className="flex items-baseline gap-0.5 tabular-nums">
                      <span className="text-2xl font-bold text-white font-mono">{sandboxBatteryLevel}</span>
                      <span className="text-[9px] text-slate-500 font-mono">%</span>
                    </div>
                    <span className="text-[9px] text-slate-400 font-sans block">
                      {sandboxFeaturesEnabled ? 'Power save active' : 'Scanning drain'}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-900/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between h-28">
                  <span className="text-[9px] text-slate-500 font-bold uppercase font-mono">Signal Attenuation</span>
                  <div className="space-y-1">
                    <div className="flex items-baseline gap-0.5 tabular-nums">
                      <span className="text-2xl font-bold text-white font-mono">
                        {sandboxProgress === 0
                          ? '-2'
                          : sandboxFeaturesEnabled
                            ? '-2'
                            : sandboxScenario === 'commute'
                              ? '-15'
                              : sandboxScenario === 'office'
                                ? '-1'
                                : sandboxScenario === 'cafe'
                                  ? '-3'
                                  : '-22'}
                      </span>
                      <span className="text-[9px] text-slate-500 font-mono">dBm</span>
                    </div>
                    <span className="text-[9px] text-slate-400 font-sans block">
                      {sandboxScenario === 'commute' ? 'Metal structure' : sandboxScenario === 'concert' ? 'Body block' : 'Clear sight'}
                    </span>
                  </div>
                </div>
              </div>

              {sandboxIsRunning && (
                <div className="bg-slate-900/60 border border-slate-800/80 p-4 rounded-2xl space-y-2">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-slate-400 flex items-center gap-1.5 tabular-nums">
                      <RefreshCw className="w-3 h-3 text-cyan-400 animate-spin" />
                      Testing scenario progression: {sandboxProgress}%
                    </span>
                    <span className="text-slate-500 font-bold">{sandboxScenario.toUpperCase()} RUNNING</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-900">
                    <div
                      className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full transition-all duration-200"
                      style={{ width: `${sandboxProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-4">
                <div className="flex justify-between items-center border-b border-slate-900 pb-3">
                  <span className="text-[10px] text-slate-500 font-bold uppercase font-mono flex items-center gap-1.5">
                    <Server className="w-3.5 h-3.5 text-cyan-500" />
                    Real-World Stress-Test Log
                  </span>
                  <span className="text-[9px] font-mono text-slate-500">STABILITY_DIAG_OK</span>
                </div>

                <div className="bg-slate-950 h-64 overflow-y-auto font-mono text-xs space-y-2.5 pt-1 scrollbar-thin">
                  {sandboxLogs.map((log, i) => (
                    <div
                      key={i}
                      className={`leading-relaxed border-l-2 pl-3.5 ${
                        log.includes('[FAIL]') || log.includes('[CRITICAL]')
                          ? 'border-rose-500 text-rose-400/90'
                          : log.includes('[WARNING]')
                            ? 'border-amber-500 text-amber-400/90'
                            : log.includes('[SUCCESS]') || log.includes('[RESOLVED]') || log.includes('[SECURED]')
                              ? 'border-emerald-500 text-emerald-400/90'
                              : 'border-slate-800 text-slate-300'
                      }`}
                    >
                      {log}
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono pt-3 border-t border-slate-900">
                  <span>Telemetry Feed: 115200 bps</span>
                  <span className="text-slate-600">UTC TIMESTAMP REFERENCE</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
