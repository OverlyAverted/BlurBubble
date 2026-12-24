import {
  Activity,
  Cpu,
  Download,
  Radio,
  Search,
  Video,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  OemCrawlerPlatform,
  OemCrawlersPanel,
  OemPatchesPanel,
  PATCH_ENTRIES,
} from './oem/OemCrawlersAndPatchesPanels';
import {
  OemCamerasPanel,
  OemPayloadParams,
  OemProtocolsPanel,
} from './oem/OemProtocolAndCameraPanels';
import { OemSandboxPanel, OemSandboxScenario } from './oem/OemSandboxPanel';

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

export function OemComplianceTab({ cryptoState }: OemComplianceTabProps) {
  const [oemSubTab, setOemSubTab] = useState<'protocols' | 'cameras' | 'crawlers' | 'patches' | 'sandbox'>('protocols');
  const [oemPayloadParams, setOemPayloadParams] = useState<OemPayloadParams>({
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
  const [crawlerPlatform, setCrawlerPlatform] = useState<OemCrawlerPlatform>('all');
  const [crawlerLogs, setCrawlerLogs] = useState<string[]>([]);
  const [crawlerResultsCount, setCrawlerResultsCount] = useState<number>(0);

  const [patchInstallState, setPatchInstallState] = useState<
    Record<string, 'ready' | 'downloading' | 'verifying' | 'installed'>
  >(() =>
    Object.fromEntries(PATCH_ENTRIES.map((entry) => [entry.key, 'ready' as const])),
  );
  const [patchConsoleLogs, setPatchConsoleLogs] = useState<string[]>([]);

  const [sandboxScenario, setSandboxScenario] = useState<OemSandboxScenario>('commute');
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

    const logMessages: Record<OemSandboxScenario, { progress: number; text: string }[]> = {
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
            : '[LEAK] Bystander smart camera missed the BB-BLE-v1 tag. Compliance status lost.',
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
      () => `[${new Date().toLocaleTimeString()}] Formatting JSON BB-BLE-v1 Opt-Out descriptor payload...`,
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

    const platforms: Record<OemCrawlerPlatform, string[]> = {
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
      `[${new Date().toLocaleTimeString()}] [${platform.toUpperCase()}] Downloading system header updates (BB-BLE-v1 standard conformance)...`,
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
              The developer toolkit and hardware specifications enabling vendors (Apple, Google, Sony, GoPro, DJI, Meta) to natively integrate the BlurBubble Opt-Out standard (BB-BLE-v1) into image sensors, operating systems, and public media platforms.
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
        <OemProtocolsPanel
          oemPayloadParams={oemPayloadParams}
          setOemPayloadParams={setOemPayloadParams}
          isSimulatingOemBroadcaster={isSimulatingOemBroadcaster}
          setIsSimulatingOemBroadcaster={setIsSimulatingOemBroadcaster}
          oemBroadcastLogs={oemBroadcastLogs}
          publicKeyBase64={cryptoState?.publicKeyBase64}
        />
      )}

      {oemSubTab === 'cameras' && <OemCamerasPanel />}

      {oemSubTab === 'crawlers' && (
        <OemCrawlersPanel
          crawlerPlatform={crawlerPlatform}
          setCrawlerPlatform={setCrawlerPlatform}
          crawlerScanProgress={crawlerScanProgress}
          crawlerResultsCount={crawlerResultsCount}
          crawlerScanning={crawlerScanning}
          onStartScan={() => {
            if (!crawlerScanning) setCrawlerScanning(true);
          }}
          crawlerLogs={crawlerLogs}
        />
      )}

      {oemSubTab === 'patches' && (
        <OemPatchesPanel
          patchInstallState={patchInstallState}
          patchConsoleLogs={patchConsoleLogs}
          onTriggerPatchDownload={triggerPatchDownload}
        />
      )}

      {oemSubTab === 'sandbox' && (
        <OemSandboxPanel
          sandboxScenario={sandboxScenario}
          setSandboxScenario={setSandboxScenario}
          sandboxFeaturesEnabled={sandboxFeaturesEnabled}
          setSandboxFeaturesEnabled={setSandboxFeaturesEnabled}
          sandboxIsRunning={sandboxIsRunning}
          onRunSandbox={() => setSandboxIsRunning(true)}
          sandboxProgress={sandboxProgress}
          setSandboxProgress={setSandboxProgress}
          sandboxBatteryLevel={sandboxBatteryLevel}
          sandboxLogs={sandboxLogs}
        />
      )}
    </div>
  );
}
