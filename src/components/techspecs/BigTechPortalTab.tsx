import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { motion } from 'motion/react';
import { signStructuredAuditDocument } from '../../lib/identityKeyStore';
import {
  Video,
  Key,
  Server,
  Scale,
  DollarSign,
  Network,
  User,
  Radio,
  Sliders,
  ScanFace,
  RefreshCw,
  ArrowRight,
  Zap,
  Check,
  Download,
} from 'lucide-react';

const TechOutreachHub = lazy(() => import('../TechOutreachHub').then((m) => ({ default: m.TechOutreachHub })));

interface BigTechPortalTabProps {
  onAddLog?: (log: any) => void;
}

const EDGE_NODES = [
  { id: 'cam-1', shortName: 'Edge Cam #01', name: 'Edge Camera Node #01 (Gate West)', type: 'Security Dome', model: 'Nvidia Jetson Orin Nano', x: 120, y: 70 },
  { id: 'cam-2', shortName: 'Edge Cam #02', name: 'Edge Camera Node #02 (Lobby North)', type: 'Lobby Bullet', model: 'Raspberry Pi 5 TPU', x: 380, y: 90 },
  { id: 'cam-3', shortName: 'Edge Cam #03', name: 'Edge Camera Node #03 (Plaza Central)', type: 'PTZ Crowd Tracker', model: 'Ambarella CV52 AI', x: 250, y: 180 },
  { id: 'cam-4', shortName: 'Smart Glasses #09', name: 'AR Smart Glasses #09 (Patrol)', type: 'Smart Lens', model: 'Qualcomm XR2 Gen 2', x: 80, y: 250 },
  { id: 'cam-5', shortName: 'Drone Sector B', name: 'IoT Drone #04 (Sector B Aerial)', type: 'Aerial Gimbal', model: 'Edge Coral TPU', x: 400, y: 230 },
];

export function BigTechPortalTab({ onAddLog }: BigTechPortalTabProps) {
  const [portalSubTab, setPortalSubTab] = useState<
    'obfuscator' | 'zkp_hash' | 'api_play' | 'sla_contract' | 'consent_market' | 'edge_network'
  >('obfuscator');

  const [devSandboxFilter, setDevSandboxFilter] = useState<'gaussian' | 'pixelate' | 'emoji' | 'semantic' | 'blackbar'>('gaussian');
  const [devSandboxDist, setDevSandboxDist] = useState<number>(3);
  const [devApiQuery, setDevApiQuery] = useState<'lookup' | 'webhook' | 'signature'>('lookup');
  const [devApiResponse, setDevApiResponse] = useState<Record<string, unknown> | null>(null);
  const [devApiLoading, setDevApiLoading] = useState<boolean>(false);
  const [devApiCallCount, setDevApiCallCount] = useState<number>(142);

  const [devCorpName, setDevCorpName] = useState<string>('Meta Platforms, Inc.');
  const [devOfficerName, setDevOfficerName] = useState<string>('Compliance Counsel');
  const [devSlaLevel, setDevSlaLevel] = useState<'strict_9402' | 'standard_redact' | 'minimal_audit'>('strict_9402');
  const [devIsSLASigned, setDevIsSLASigned] = useState<boolean>(false);
  const [devSlaCertId, setDevSlaCertId] = useState<string>('');
  const [devSlaSigning, setDevSlaSigning] = useState<boolean>(false);
  const [devSignedSlaEnvelope, setDevSignedSlaEnvelope] = useState<Record<string, unknown> | null>(null);

  const [devBidThreshold, setDevBidThreshold] = useState<number>(1.5);
  const [devRevenue, setDevRevenue] = useState<number>(145.8);
  const [devHashSyncing, setDevHashSyncing] = useState<boolean>(false);
  const [devHashLogs, setDevHashLogs] = useState<string[]>([
    'Facial biometric Zero-Knowledge mapping system: STANDBY',
    'Ready to compile local 512-dimensional commitment hashes.',
  ]);
  const [activeBidsList, setActiveBidsList] = useState([
    { id: 'bid-1', bidder: 'Google StreetView SDK', details: 'Ambient 3D Spatial Lidar Scan of surrounding coordinates (Tag ID #4092)', payout: 0.85, status: 'pending' },
    { id: 'bid-2', bidder: 'OpenAI Sora v2 Core', details: '15-second ambient background video frames for spatial scene understanding (Face Blurred)', payout: 2.1, status: 'pending' },
    { id: 'bid-3', bidder: 'Meta RealityLabs AI', details: 'Casual indoor background acoustic signature calibration', payout: 1.35, status: 'pending' },
    { id: 'bid-4', bidder: 'Microsoft Azure Vision AI', details: 'Spatial LiDAR depth rendering validation with compliance filters active', payout: 1.85, status: 'pending' },
    { id: 'bid-5', bidder: 'Anthropic Claude Visual Indexer', details: 'Semantic context understanding and background safety audits', payout: 1.65, status: 'pending' },
    { id: 'bid-6', bidder: 'Midjourney v7 Spatial Texturing', details: 'Generative scenery modeling with verified bystander face-blur filters', payout: 1.45, status: 'pending' },
    { id: 'bid-7', bidder: 'Runway Gen-4 Spatial Video', details: 'Cinematic physical scenery generation with visual compliance overlays', payout: 2.5, status: 'pending' },
  ]);

  const [edgeGeofenceRadius, setEdgeGeofenceRadius] = useState<number>(12);
  const [safeZoneOverride, setSafeZoneOverride] = useState<boolean>(false);
  const [selectedEdgeNode, setSelectedEdgeNode] = useState<string | null>(null);
  const [citizens, setCitizens] = useState([
    { id: 'cit-1', name: 'Citizen #409', hasBeacon: true, x: 100, y: 150, dx: 1.8, dy: -1.2 },
    { id: 'cit-2', name: 'Citizen #128', hasBeacon: false, x: 320, y: 210, dx: -1.2, dy: 1.4 },
    { id: 'cit-3', name: 'Citizen #884', hasBeacon: false, x: 220, y: 60, dx: 1.5, dy: 1.6 },
  ]);
  const [syncProgress, setSyncProgress] = useState<number>(-1);
  const [datacenterLatency, setDatacenterLatency] = useState<number>(12);
  const [zkpHashesCount, setZkpHashesCount] = useState<number>(419825);
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Move simulated citizens smoothly across the edge sector canvas
  useEffect(() => {
    if (portalSubTab !== 'edge_network') return;
    const intervalId = setInterval(() => {
      setCitizens((prev) =>
        prev.map((cit) => {
          let newX = cit.x + cit.dx;
          let newY = cit.y + cit.dy;
          let newDx = cit.dx;
          let newDy = cit.dy;

          if (newX < 20 || newX > 480) {
            newDx = -cit.dx;
            newX = cit.x + newDx;
          }
          if (newY < 20 || newY > 280) {
            newDy = -cit.dy;
            newY = cit.y + newDy;
          }
          return { ...cit, x: newX, y: newY, dx: newDx, dy: newDy };
        }),
      );
    }, 50);

    return () => clearInterval(intervalId);
  }, [portalSubTab]);

  // Draw crisp tactical sector radar onto canvas
  useEffect(() => {
    if (portalSubTab !== 'edge_network' || !radarCanvasRef.current) return;
    const canvas = radarCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (safeZoneOverride) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.05)';
      ctx.fillRect(0, 0, w, h);
    }

    // Background Grid
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 25) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 25) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const optCitizen = citizens[0];

    // Draw Camera Nodes & Compliance Ranges
    EDGE_NODES.forEach((node) => {
      const dist = Math.hypot(node.x - optCitizen.x, node.y - optCitizen.y);
      const isCompliant = safeZoneOverride || dist <= edgeGeofenceRadius * 4;
      const isSelected = selectedEdgeNode === node.id;

      if (isCompliant && !safeZoneOverride) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.7)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.lineTo(optCitizen.x, optCitizen.y);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(node.x, node.y, edgeGeofenceRadius * 4, 0, Math.PI * 2);
      ctx.fillStyle = isCompliant ? 'rgba(16, 185, 129, 0.04)' : 'rgba(245, 158, 11, 0.02)';
      ctx.fill();
      if (!isCompliant) ctx.setLineDash([3, 3]);
      ctx.strokeStyle = isCompliant ? 'rgba(16, 185, 129, 0.45)' : 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(node.x, node.y, isSelected ? 6 : 4, 0, Math.PI * 2);
      ctx.fillStyle = isCompliant ? '#10b981' : '#f59e0b';
      ctx.fill();
      if (isSelected) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = isCompliant ? '#a7f3d0' : '#fde68a';
      ctx.fillText(node.shortName, Math.max(4, node.x - 24), Math.max(12, node.y - 10));
    });

    // Draw moving citizens
    citizens.forEach((cit) => {
      if (cit.hasBeacon) {
        ctx.beginPath();
        ctx.arc(cit.x, cit.y, 16, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cit.x, cit.y, 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cit.x, cit.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#34d399';
        ctx.fill();

        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = '#34d399';
        ctx.fillText('#409_OPT_OUT', cit.x + 8, cit.y + 4);
      } else {
        ctx.beginPath();
        ctx.arc(cit.x, cit.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#64748b';
        ctx.fill();

        ctx.font = '9px monospace';
        ctx.fillStyle = '#64748b';
        ctx.fillText(cit.name, cit.x + 8, cit.y + 4);
      }
    });
  }, [portalSubTab, citizens, edgeGeofenceRadius, safeZoneOverride, selectedEdgeNode]);

  const currentNode = EDGE_NODES.find((n) => n.id === (selectedEdgeNode || 'cam-3')) || EDGE_NODES[2];
  const distToOptOut = Math.hypot(currentNode.x - citizens[0].x, currentNode.y - citizens[0].y);
  const currentNodeCompliant = safeZoneOverride || distToOptOut <= edgeGeofenceRadius * 4;

  return (
    <div className="space-y-8 animate-fadeIn">
      <Suspense fallback={<div className="p-6 text-center text-xs font-mono text-slate-400">Loading Tech Outreach Hub...</div>}>
        <TechOutreachHub addLog={onAddLog || (() => {})} />
      </Suspense>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="font-bold text-emerald-400 uppercase tracking-wider">BigTech API Engine v4.2</span>
              <span className="text-slate-600">&middot;</span>
              <span className="text-slate-400">B2B Compliance Level: AAA</span>
            </div>
            <h3 className="text-xl font-bold text-white font-sans">Corporate Compliance &amp; Developer Sandbox</h3>
            <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
              Operations suite for hardware manufacturers, spatial computing developers, and AI platforms to query, respect, and sign RFC-9402 compliance SLAs.
            </p>
          </div>
          <div className="shrink-0 bg-slate-950/60 border border-slate-800 p-4 rounded-xl text-center md:text-right min-w-[160px]">
            <span className="text-[10px] uppercase font-mono text-slate-500 block">SLA Active Node</span>
            <span className="text-sm font-bold font-mono text-emerald-400">ONLINE [B2B_GATE]</span>
            <span className="text-[10px] font-mono text-slate-400 block mt-1 tabular-nums">Lat: 12ms</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-3">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono mb-2">
            B2B Compliance Modules
          </div>

          {[
            { id: 'obfuscator', label: '1. ISP Stream Redactor', tag: 'Censor', desc: 'Simulate native video blurring directly at the camera image sensor processor (ISP).', icon: Video },
            { id: 'zkp_hash', label: '2. Biometric Hash Syncer', tag: 'ZKP', desc: 'Deploy zero-knowledge commitment vectors for smart device edge filtering.', icon: Key },
            { id: 'api_play', label: '3. B2B REST API Sandbox', tag: 'REST', desc: 'Test mock lookups, token validation endpoints, and custom webhook payloads.', icon: Server },
            { id: 'sla_contract', label: '4. SLA Compliance Signer', tag: 'Legal', desc: 'Sign an ECDSA P-256 verifiable SLA committing to honor RFC-9402.', icon: Scale },
            { id: 'consent_market', label: '5. Consent & Bidding Market', tag: 'Micro', desc: 'Test dynamic licensing bid thresholds against incoming spatial scanner requests.', icon: DollarSign },
            { id: 'edge_network', label: '6. Edge Grid & Cloud Sync', tag: 'Enterprise', desc: 'Simulate camera grids enforcing live localized geofence zones.', icon: Network, domId: 'subtab-edge-network-btn' },
          ].map((mod) => {
            const Icon = mod.icon;
            const active = portalSubTab === mod.id;
            return (
              <button
                key={mod.id}
                id={mod.domId}
                type="button"
                onClick={() => setPortalSubTab(mod.id as typeof portalSubTab)}
                className={`w-full text-left p-4 rounded-xl border transition-all flex gap-3 cursor-pointer ${
                  active
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                    : 'bg-slate-900/30 border-slate-900 hover:border-slate-800 text-slate-400'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                <div className="space-y-1 w-full">
                  <div className="text-xs font-bold flex items-center justify-between">
                    <span>{mod.label}</span>
                    <span className="text-[9px] uppercase font-mono text-emerald-400/90">{mod.tag}</span>
                  </div>
                  <p className="text-[10.5px] leading-relaxed text-slate-400 font-sans mt-0.5">{mod.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 space-y-6">
          {portalSubTab === 'obfuscator' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Video className="w-4 h-4 text-emerald-400" />
                  ISP Camera Sensor Obfuscation Simulator
                </h4>
                <p className="text-[11px] text-slate-400 mt-1 font-sans">
                  Test image sensor post-processing capabilities. Hardware cameras parse active BlurBubble RF signals to apply instant pixelation within customizable distance triggers.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-950 border border-slate-900 p-4 rounded-2xl flex flex-col justify-between">
                  <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block mb-2">
                    Live Camera Lens Feed
                  </span>

                  <div className="relative h-48 bg-slate-900 rounded-xl overflow-hidden flex items-center justify-center border border-slate-800">
                    <div className="relative z-10 flex flex-col items-center">
                      <div
                        className={`p-1 border border-dashed transition-all duration-300 ${
                          devSandboxDist <= 5 ? 'border-rose-500' : 'border-slate-500'
                        } rounded-lg`}
                      >
                        <div className="w-16 h-16 bg-slate-800 rounded-full overflow-hidden flex items-center justify-center relative">
                          <User className="w-10 h-10 text-slate-500" />
                          {devSandboxDist <= 5 && (
                            <div className="absolute inset-0 flex items-center justify-center bg-slate-900/40 backdrop-blur-md">
                              {devSandboxFilter === 'gaussian' && (
                                <div className="absolute inset-0 bg-slate-800/80 backdrop-blur-lg" />
                              )}
                              {devSandboxFilter === 'pixelate' && (
                                <div className="absolute inset-0 flex flex-wrap" style={{ imageRendering: 'pixelated' }}>
                                  <div className="w-1/2 h-1/2 bg-slate-700 border border-slate-900" />
                                  <div className="w-1/2 h-1/2 bg-slate-600 border border-slate-900" />
                                  <div className="w-1/2 h-1/2 bg-slate-600 border border-slate-900" />
                                  <div className="w-1/2 h-1/2 bg-slate-700 border border-slate-900" />
                                </div>
                              )}
                              {devSandboxFilter === 'emoji' && (
                                <span className="font-mono text-[10px] font-bold text-amber-300">MASKED</span>
                              )}
                              {devSandboxFilter === 'semantic' && (
                                <div className="absolute inset-0 bg-slate-900 flex items-center justify-center font-mono text-[8px] text-emerald-400">
                                  [ERASED]
                                </div>
                              )}
                              {devSandboxFilter === 'blackbar' && <div className="w-full h-5 bg-black" />}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 mt-2 font-bold bg-slate-950 px-2 py-0.5 rounded-md border border-slate-800">
                        Citizen ID: #9402_B
                      </span>
                    </div>

                    <div className="absolute top-3 left-3 bg-slate-950/80 px-2 py-1 rounded-md border border-slate-800 font-mono text-[9px] text-cyan-400 flex items-center gap-1.5 tabular-nums">
                      <Radio className="w-3 h-3" />
                      {devSandboxDist <= 5 ? '-68 dBm (STRICT)' : '-92 dBm (WEAK)'}
                    </div>

                    <div className="absolute bottom-3 right-3 bg-slate-950/80 px-2.5 py-1 rounded-md border border-slate-800 font-mono text-[10px] text-white tabular-nums">
                      Est. Dist: <span className="font-bold text-amber-400">{devSandboxDist}m</span>
                    </div>

                    <div className="absolute top-3 right-3">
                      <span
                        className={`text-[9px] font-bold px-2 py-1 rounded uppercase tracking-wider font-mono border ${
                          devSandboxDist <= 5
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        {devSandboxDist <= 5 ? 'ACTIVE OBFUSCATE' : 'PASSING'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 text-[10.5px] leading-relaxed text-slate-400 text-center font-sans">
                    {devSandboxDist <= 5
                      ? `COMPLIANT: Beacon signal detected within ${devSandboxDist}m (threshold 5m). Redaction policy enforced.`
                      : `NORMAL CAPTURE: Distance is ${devSandboxDist}m (outside 5m threshold).`}
                  </div>
                </div>

                <div className="bg-slate-900/30 border border-slate-900 p-5 rounded-2xl space-y-5">
                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5 font-mono">
                      Censorship Mask Filter
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'gaussian', name: 'Gaussian Blur' },
                        { id: 'pixelate', name: 'Block Pixelate' },
                        { id: 'emoji', name: 'Graphic Cover' },
                        { id: 'semantic', name: 'AI Eraser' },
                        { id: 'blackbar', name: 'Solid Bar' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setDevSandboxFilter(f.id as typeof devSandboxFilter)}
                          className={`py-2 px-3 rounded-lg border text-[10px] font-bold transition-all text-center cursor-pointer whitespace-nowrap ${
                            devSandboxFilter === f.id
                              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                              : 'bg-slate-950 border-slate-900 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          {f.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-bold mb-1.5 font-mono">
                      <span>Simulated Distance</span>
                      <span className="text-amber-400 font-black tabular-nums">{devSandboxDist} Meters</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="15"
                      value={devSandboxDist}
                      onChange={(e) => setDevSandboxDist(parseInt(e.target.value, 10))}
                      className="w-full accent-emerald-400 bg-slate-950 h-1.5 rounded-lg appearance-none cursor-pointer border border-slate-900"
                    />
                  </div>

                  <div className="bg-slate-950 border border-slate-900 p-4 rounded-xl text-[10.5px] leading-relaxed text-slate-400 font-sans space-y-2">
                    <div className="font-bold text-white flex items-center gap-1">
                      <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                      Firmware Configuration
                    </div>
                    <div>
                      Platform triggers <code className="text-cyan-400 bg-cyan-500/5 px-1 py-0.5 rounded font-mono">ISP_BLOCK_ACTIVE = 1</code> when an RF beacon is verified within range bounds.
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {portalSubTab === 'zkp_hash' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Key className="w-4 h-4 text-emerald-400" />
                  Zero-Knowledge Biometric Vector Syncer
                </h4>
                <p className="text-[11px] text-slate-400 mt-1 font-sans">
                  Deploy SHA-256 salted commitment hashes so headset edge pipelines can redact opted-out subjects locally without storing raw photos.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-950 border border-slate-900 p-5 rounded-2xl space-y-4">
                  <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block border-b border-slate-900 pb-2">
                    ZK-Facial Coordinate Matrix
                  </span>

                  <div className="relative h-44 bg-slate-900 rounded-xl overflow-hidden flex items-center justify-center border border-slate-800">
                    <ScanFace className="w-24 h-24 text-cyan-500/25" />

                    <div className="absolute z-10 grid grid-cols-4 gap-2 font-mono text-[8px] text-cyan-400 p-2 tabular-nums">
                      {['v_01: 0.142', 'v_02: -0.952', 'v_03: 0.408', 'v_04: 0.129', 'v_05: -0.315', 'v_06: 0.008', 'v_07: 0.814', 'v_08: -0.662'].map(
                        (vec) => (
                          <div key={vec} className="bg-slate-950/90 border border-slate-900 px-1 py-0.5 rounded text-center">
                            {vec}
                          </div>
                        ),
                      )}
                    </div>

                    {devHashSyncing && (
                      <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center z-20 space-y-3">
                        <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
                        <span className="text-[11px] font-mono text-cyan-400">Syncing secure vectors...</span>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-500">
                    <span>ZKP Mode: dlib-512v</span>
                    <span>Hash Active: {devIsSLASigned ? 'VERIFIED' : 'PENDING SLA'}</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                    Deploy Vector Blocklists
                  </span>

                  <div className="space-y-2.5">
                    {[
                      { platform: 'Apple Vision SDK', endpoint: 'visionOS RealityKit Core' },
                      { platform: 'Meta Horizon Labs', endpoint: 'Quest 3 & Ray-Ban ISP' },
                      { platform: 'Snap Spectacles API', endpoint: 'Spectacles v5 OS Local Registry' },
                      { platform: 'ByteDance Media Blocklist', endpoint: 'TikTok Live Stream Filters' },
                    ].map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setDevHashSyncing(true);
                          const tempLogs = [
                            `[${new Date().toLocaleTimeString()}] Sync request dispatched to ${p.platform}`,
                            `[${new Date().toLocaleTimeString()}] Preparing Zero-Knowledge vector proof...`,
                            `[${new Date().toLocaleTimeString()}] ${p.platform} local blocklist synchronized cleanly.`,
                          ];
                          setTimeout(() => {
                            setDevHashSyncing(false);
                            setDevHashLogs((prev) => [...tempLogs, ...prev]);
                          }, 1200);
                        }}
                        className="w-full text-left p-3 rounded-xl border border-slate-900 hover:border-slate-800 bg-slate-950/40 hover:bg-slate-900/30 transition flex items-center justify-between cursor-pointer"
                      >
                        <div className="space-y-0.5">
                          <div className="text-xs font-bold text-white">{p.platform}</div>
                          <div className="text-[9px] font-mono text-slate-500">{p.endpoint}</div>
                        </div>
                        <span className="text-[10px] text-cyan-400 hover:text-cyan-300 font-bold font-mono tracking-wide flex items-center gap-1.5 whitespace-nowrap">
                          Sync Hashes
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-black border border-slate-900 p-4 rounded-xl space-y-2 shadow-inner">
                <div className="flex items-center justify-between border-b border-slate-900 pb-2 text-[10px] font-mono text-slate-500">
                  <span>Facial Coordinate Sync Logs</span>
                  <span>Rotated Every 24 hours</span>
                </div>
                <div className="h-32 overflow-y-auto font-mono text-[10px] text-slate-400 space-y-1 scrollbar-thin">
                  {devHashLogs.map((log, idx) => (
                    <div key={idx} className={log.includes('synchronized') ? 'text-emerald-400 font-bold' : ''}>
                      {log}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {portalSubTab === 'api_play' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Server className="w-4 h-4 text-emerald-400" />
                  REST API &amp; Webhook Playground
                </h4>
                <p className="text-[11px] text-slate-400 mt-1 font-sans">
                  Explore reference endpoints used by hardware SDKs to validate privacy status and beacon attestations.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-5 space-y-4">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                    1. Select Endpoint
                  </span>

                  <div className="space-y-2">
                    {[
                      { id: 'lookup', method: 'POST', path: '/v1/privacy/lookup', desc: 'Verify opt-out status by rotated hash' },
                      { id: 'webhook', method: 'POST', path: '/v1/compliance/webhook-subscribe', desc: 'Subscribe to proximity alerts' },
                      { id: 'signature', method: 'GET', path: '/v1/hardware/verify-signature', desc: 'Confirm hardware attestation' },
                    ].map((api) => (
                      <button
                        key={api.id}
                        type="button"
                        onClick={() => {
                          setDevApiQuery(api.id as typeof devApiQuery);
                          setDevApiResponse(null);
                        }}
                        className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                          devApiQuery === api.id
                            ? 'bg-violet-950/20 border-violet-500/30'
                            : 'bg-slate-950/40 border-slate-900 hover:border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[9px] font-bold font-mono px-1.5 py-0.5 rounded ${
                              api.method === 'POST' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-blue-500/10 text-blue-400'
                            }`}
                          >
                            {api.method}
                          </span>
                          <code className="text-[11px] text-white font-mono">{api.path}</code>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">{api.desc}</p>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDevApiLoading(true);
                      setDevApiCallCount((c) => c + 1);
                      setTimeout(() => {
                        setDevApiLoading(false);
                        if (devApiQuery === 'lookup') {
                          setDevApiResponse({
                            status: 'COMPLIANT_REDACT_MANDATORY',
                            citizen_opt_out: true,
                            proximity_bound_meters: 5.0,
                            visual_privacy_filter: 'gaussian_blur',
                            biometric_hash_sha256: '9af9f81ca91307ea9f5e1f1e1492b4a5323a0df4d7f59d4c1fbc',
                            acoustic_masking_enabled: true,
                          });
                        } else if (devApiQuery === 'webhook') {
                          setDevApiResponse({
                            subscription_id: 'sub_40918faf1',
                            events_subscribed: ['proximity_entry', 'proximity_exit'],
                            active_filters: ['no_record_beacons'],
                            status: 'active',
                            verified_timestamp: new Date().toISOString(),
                          });
                        } else {
                          setDevApiResponse({
                            hardware_certified: true,
                            authorized_rf_power_db: 4.0,
                            model_serial: 'BB-BEACON-PRO-1049A',
                            cryptographic_attestation_status: 'verified',
                          });
                        }
                      }, 700);
                    }}
                    disabled={devApiLoading}
                    className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-mono font-bold text-xs tracking-wider uppercase transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {devApiLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        Execute Mock API Call
                      </>
                    )}
                  </button>
                </div>

                <div className="md:col-span-7 space-y-4">
                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 uppercase font-bold">
                    <span>JSON Response Body</span>
                    <span className="text-violet-400 tabular-nums">Calls Today: {devApiCallCount}</span>
                  </div>

                  <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 h-72 overflow-y-auto scrollbar-thin flex flex-col justify-between">
                    <pre className="text-[10px] font-mono text-cyan-400 leading-normal">
                      {devApiResponse ? (
                        JSON.stringify(devApiResponse, null, 2)
                      ) : devApiLoading ? (
                        <span className="text-slate-500">// Querying api.blurbubble.org/v1...</span>
                      ) : (
                        <span className="text-slate-500">// Select an endpoint and click Execute Mock API Call</span>
                      )}
                    </pre>

                    {devApiResponse && (
                      <div className="border-t border-slate-900 pt-2 flex justify-between items-center text-[9px] font-mono text-slate-500">
                        <span className="text-emerald-400 font-bold">STATUS: 200 OK</span>
                        <span className="tabular-nums">Elapsed: 14ms</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {portalSubTab === 'sla_contract' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Scale className="w-4 h-4 text-emerald-400" />
                  Compliance SLA Contract Signer
                </h4>
                <p className="text-[11px] text-slate-400 mt-1 font-sans">
                  Execute an ECDSA P-256 signed SLA certificate binding hardware or software camera pipelines to honor RFC-9402 opt-out frames.
                </p>
              </div>

              {!devIsSLASigned ? (
                <div className="bg-slate-950 border border-slate-900 p-6 rounded-2xl space-y-5">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block border-b border-slate-900 pb-2">
                    Draft Compliance Agreement
                  </span>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                    <div className="space-y-1.5">
                      <label className="block text-[10px] text-slate-400 uppercase font-bold font-mono">
                        Company Entity Name
                      </label>
                      <input
                        type="text"
                        value={devCorpName}
                        onChange={(e) => setDevCorpName(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[10px] text-slate-400 uppercase font-bold font-mono">
                        Authorized Legal Signatory
                      </label>
                      <input
                        type="text"
                        value={devOfficerName}
                        onChange={(e) => setDevOfficerName(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] text-slate-400 uppercase font-bold font-mono">
                      Integration Commitment SLA
                    </label>
                    <select
                      value={devSlaLevel}
                      onChange={(e) => setDevSlaLevel(e.target.value as typeof devSlaLevel)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                    >
                      <option value="strict_9402">Strict Compliance: Fully redact faces under 50ms ISP latency</option>
                      <option value="standard_redact">Standard Redaction: Enforce face blur on post-upload feeds</option>
                      <option value="minimal_audit">Minimal Audit: Enforce location/metadata compliance audit log only</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={devSlaSigning || !devCorpName.trim() || !devOfficerName.trim()}
                    onClick={async () => {
                      setDevSlaSigning(true);
                      try {
                        const randomBytes = new Uint8Array(3);
                        crypto.getRandomValues(randomBytes);
                        const suffix = Array.from(randomBytes)
                          .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
                          .join('');
                        const certId = `BB-SLA-2026-${suffix}`;
                        const signedEnvelope = await signStructuredAuditDocument({
                          protocol: 'RFC-9402-OEM-SLA',
                          certId,
                          corpName: devCorpName.trim(),
                          officerName: devOfficerName.trim(),
                          slaLevel: devSlaLevel,
                          ispMaxLatencyMs: devSlaLevel === 'strict_9402' ? 50 : devSlaLevel === 'standard_redact' ? 250 : 0,
                          obligations: [
                            'Honor RFC-9402 0xFE69/0xFD70 opt-out frames',
                            'Obscure facial vectors & biometric commitments',
                            'Honor ultrasonic & watermark acoustic opt-out',
                          ],
                        });
                        setDevSlaCertId(certId);
                        setDevSignedSlaEnvelope(signedEnvelope);
                        setDevIsSLASigned(true);
                        onAddLog?.({
                          id: `sla-${Date.now()}`,
                          timestamp: new Date().toISOString(),
                          cameraSource: 'Enterprise OEM SLA Portal',
                          deviceType: 'crypto_key',
                          distance: 0,
                          actionTaken: `ECDSA P-256 Signed SLA (${certId})`,
                          severity: 'low',
                          complianceHash: String(signedEnvelope.signerShortId || certId),
                          status: 'success',
                          details: `Signed RFC-9402 OEM SLA for ${devCorpName.trim()} (${devSlaLevel})`,
                        });
                      } finally {
                        setDevSlaSigning(false);
                      }
                    }}
                    className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-mono font-extrabold text-xs tracking-wider uppercase transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    {devSlaSigning ? 'Signing via Web Crypto ECDSA P-256...' : 'Digitally Sign Compliance SLA Contract'}
                  </button>
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-slate-950 border border-emerald-500/40 p-6 rounded-2xl space-y-6"
                >
                  <div className="border border-slate-800 p-5 rounded-xl bg-slate-900/50 space-y-4">
                    <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                      <div>
                        <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider block font-bold">
                          ECDSA P-256 Sealed Certificate
                        </span>
                        <h5 className="text-base font-black text-white uppercase tracking-tight font-sans">
                          BlurBubble RFC-9402 OEM SLA Certificate
                        </h5>
                      </div>
                      <span className="text-[10px] text-emerald-400 font-mono uppercase font-bold">Signed</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-[10.5px] font-mono text-slate-400">
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase">Corporate Entity</span>
                        <span className="text-white font-bold">{devCorpName}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase">Authorized Signer</span>
                        <span className="text-white font-bold">{devOfficerName}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase">SLA Standard Level</span>
                        <span className="text-emerald-400 font-extrabold uppercase">
                          {devSlaLevel === 'strict_9402'
                            ? 'STRICT REDACTION (ISP_LOCKED)'
                            : devSlaLevel === 'standard_redact'
                              ? 'STANDARD REDACTION'
                              : 'MINIMAL AUDIT ONLY'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase">Certificate Serial</span>
                        <span className="text-white font-bold tabular-nums">{devSlaCertId}</span>
                      </div>
                    </div>

                    {devSignedSlaEnvelope && (
                      <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-3 space-y-1 text-[10px] font-mono">
                        <div className="flex items-center justify-between text-slate-400">
                          <span>Signer Key ID:</span>
                          <span className="text-emerald-300 font-bold">{String(devSignedSlaEnvelope.signerShortId || '—')}</span>
                        </div>
                        <div className="text-slate-500 truncate">
                          SHA-256 Fingerprint: {String(devSignedSlaEnvelope.fullFingerprint || '')}
                        </div>
                        <div className="text-cyan-300/90 truncate">
                          ECDSA Signature: {String(devSignedSlaEnvelope.ecdsaSignature || '').slice(0, 64)}...
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setDevIsSLASigned(false);
                        setDevSignedSlaEnvelope(null);
                      }}
                      className="flex-1 min-w-[140px] py-2 px-3 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 transition text-xs font-mono uppercase text-slate-400 hover:text-white cursor-pointer text-center whitespace-nowrap"
                    >
                      Reset Sign / Revoke
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!devSignedSlaEnvelope) return;
                        const blob = new Blob([JSON.stringify(devSignedSlaEnvelope, null, 2)], {
                          type: 'application/json;charset=utf-8',
                        });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `blurbubble-sla-${devSlaCertId}.blurbubble-sla.json`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        setTimeout(() => URL.revokeObjectURL(url), 1000);
                      }}
                      className="flex-1 min-w-[180px] py-2 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-extrabold text-xs uppercase tracking-wide transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export Verifiable (.json)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const certText = [
                          'BLURBUBBLE RFC-9402 ENTERPRISE COMPLIANCE SLA CERTIFICATE',
                          '==========================================================',
                          `Certificate ID    : ${devSlaCertId}`,
                          `Corporate Entity  : ${devCorpName}`,
                          `Authorized Signer : ${devOfficerName}`,
                          `SLA Level         : ${devSlaLevel}`,
                          `Issued Date       : ${String(devSignedSlaEnvelope?.signedAt || new Date().toISOString())}`,
                          `ECDSA Signer ID   : ${String(devSignedSlaEnvelope?.signerShortId || 'N/A')}`,
                          `Key Fingerprint   : ${String(devSignedSlaEnvelope?.fullFingerprint || 'N/A')}`,
                          `ECDSA Signature   : ${String(devSignedSlaEnvelope?.ecdsaSignature || 'N/A')}`,
                        ].join('\n');
                        const blob = new Blob([certText], { type: 'text/plain;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `blurbubble-sla-${devSlaCertId}.txt`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        setTimeout(() => URL.revokeObjectURL(url), 1000);
                      }}
                      className="flex-1 min-w-[170px] py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-extrabold text-xs uppercase tracking-wide transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Text Cert
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {portalSubTab === 'consent_market' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                    Autonomous Consent &amp; Bidding Marketplace
                  </h4>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Simulate minimum payout thresholds for optional background telemetry leasing vs. mandatory lockouts.
                  </p>
                </div>
                <div className="shrink-0 bg-slate-950 border border-slate-800 p-3.5 rounded-xl text-center md:text-right">
                  <span className="text-[10px] uppercase font-mono text-slate-500 block">Accumulated Income</span>
                  <span className="text-base font-bold font-mono text-emerald-400 tabular-nums">£{devRevenue.toFixed(2)}</span>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-900 p-4 rounded-xl space-y-3">
                <div className="flex justify-between items-center text-[10.5px] font-mono text-slate-400 uppercase font-bold">
                  <span>Minimum Licensing Bidding Threshold</span>
                  <span className="text-emerald-400 tabular-nums">£{devBidThreshold.toFixed(2)} per minute</span>
                </div>
                <input
                  type="range"
                  min="0.10"
                  max="5.00"
                  step="0.10"
                  value={devBidThreshold}
                  onChange={(e) => setDevBidThreshold(parseFloat(e.target.value))}
                  className="w-full accent-emerald-400 bg-slate-900 h-1.5 rounded-lg appearance-none cursor-pointer border border-slate-800"
                />
              </div>

              <div className="space-y-2.5">
                {activeBidsList.map((bid) => {
                  const isBelowThreshold = bid.payout < devBidThreshold;
                  return (
                    <div
                      key={bid.id}
                      className={`p-4 rounded-xl border transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                        bid.status === 'granted'
                          ? 'bg-emerald-950/15 border-emerald-500/30'
                          : isBelowThreshold
                            ? 'bg-slate-950/20 border-slate-900/60 opacity-60'
                            : 'bg-slate-900/20 border-slate-900 hover:border-slate-800'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-white font-sans">{bid.bidder}</span>
                          {isBelowThreshold && (
                            <span className="text-[9px] text-rose-400 uppercase font-bold font-mono">
                              &middot; Auto Blocked
                            </span>
                          )}
                          {bid.status === 'granted' && (
                            <span className="text-[9px] text-emerald-400 uppercase font-bold font-mono">
                              &middot; Active Lease
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-slate-400 leading-normal max-w-xl">{bid.details}</p>
                      </div>

                      <div className="shrink-0 flex items-center gap-4">
                        <div className="text-right font-mono">
                          <span className="text-[9px] uppercase font-mono text-slate-500 block">Payout Rate</span>
                          <span className="text-xs font-bold text-white tabular-nums">£{bid.payout.toFixed(2)} / min</span>
                        </div>

                        <button
                          type="button"
                          disabled={isBelowThreshold || bid.status === 'granted'}
                          onClick={() => {
                            setActiveBidsList((prev) => prev.map((b) => (b.id === bid.id ? { ...b, status: 'granted' } : b)));
                            setDevRevenue((r) => r + bid.payout);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase font-mono tracking-wider transition cursor-pointer whitespace-nowrap ${
                            bid.status === 'granted'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 cursor-not-allowed'
                              : isBelowThreshold
                                ? 'bg-slate-950 text-slate-600 border border-slate-900 cursor-not-allowed'
                                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md'
                          }`}
                        >
                          {bid.status === 'granted' ? 'Active' : 'Grant Lease'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {portalSubTab === 'edge_network' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Network className="w-4 h-4 text-emerald-400" />
                    Enterprise Edge Device Grid &amp; Cloud Sync Dashboard
                  </h4>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Central operations simulator for corporate hardware grids enforcing localized opt-out boundaries across urban camera nodes.
                  </p>
                </div>
                <div className="shrink-0 bg-slate-950 border border-slate-800 p-3.5 rounded-xl text-center md:text-right min-w-[140px]">
                  <span className="text-[10px] uppercase font-mono text-slate-500 block font-bold">Total Synced Hashes</span>
                  <span className="text-base font-bold font-mono text-cyan-400 tabular-nums">{zkpHashesCount.toLocaleString()}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-950 border border-slate-900 p-4 rounded-xl space-y-3">
                  <div className="flex justify-between items-center text-[10.5px] font-mono text-slate-400 uppercase font-bold">
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <Radio className="w-3.5 h-3.5 text-cyan-400" />
                      Local BLE Geofence Broadcast Radius
                    </span>
                    <span className="text-cyan-400 font-black tabular-nums">{edgeGeofenceRadius} meters</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="30"
                    step="1"
                    value={edgeGeofenceRadius}
                    onChange={(e) => setEdgeGeofenceRadius(parseInt(e.target.value, 10))}
                    className="w-full accent-cyan-400 bg-slate-900 h-1.5 rounded-lg appearance-none cursor-pointer border border-slate-800"
                  />
                </div>

                <div className="bg-slate-950 border border-slate-900 p-4 rounded-xl flex items-center justify-between gap-4">
                  <div className="space-y-1 text-left">
                    <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">
                      Global Safe-Zone Overwrite
                    </span>
                    <span className="text-[9.5px] text-slate-500 block">
                      Force all camera sensors into redacted mode regardless of physical range.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSafeZoneOverride(!safeZoneOverride)}
                    className={`w-12 h-6 rounded-full p-1 transition-colors cursor-pointer shrink-0 flex items-center ${
                      safeZoneOverride ? 'bg-emerald-500' : 'bg-slate-800'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full transition-transform ${
                        safeZoneOverride ? 'translate-x-6 bg-white' : 'translate-x-0 bg-slate-400'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold text-left">
                    Live Simulated Urban Sector Map (Click a node to inspect)
                  </span>
                  <div className="relative bg-slate-950 border border-slate-900 rounded-xl overflow-hidden p-1.5">
                    <canvas
                      ref={radarCanvasRef}
                      width={500}
                      height={300}
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const cx = ((e.clientX - rect.left) / rect.width) * 500;
                        const cy = ((e.clientY - rect.top) / rect.height) * 300;
                        let closest: string | null = null;
                        let bestDist = 42;
                        for (const node of EDGE_NODES) {
                          const d = Math.hypot(node.x - cx, node.y - cy);
                          if (d < bestDist) {
                            bestDist = d;
                            closest = node.id;
                          }
                        }
                        if (closest) setSelectedEdgeNode(closest);
                      }}
                      className="w-full h-auto bg-slate-950/80 rounded-lg cursor-crosshair"
                    />
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] font-mono text-slate-400">
                      <span>OPT-OUT RADAR ACTIVE &middot; EDGE SENSORS: 5/5 ONLINE</span>
                      <div className="flex flex-wrap gap-1.5">
                        {EDGE_NODES.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => setSelectedEdgeNode(n.id)}
                            className={`px-2 py-0.5 rounded border text-[9px] cursor-pointer whitespace-nowrap ${
                              (selectedEdgeNode || 'cam-3') === n.id
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            {n.shortName}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 space-y-3 text-left font-sans">
                    <span className="text-[9px] uppercase font-mono text-slate-500 block font-bold">
                      Selected Node Telemetry
                    </span>

                    <div className="space-y-3 font-sans">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h5 className="text-xs font-bold text-white leading-tight">{currentNode.name}</h5>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {currentNode.type} &middot; {currentNode.model}
                          </span>
                        </div>
                        <span
                          className={`text-[9px] uppercase font-mono font-bold whitespace-nowrap ${
                            currentNodeCompliant ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {currentNodeCompliant ? 'ACTIVE COMPLIANCE' : 'RECORDING (RAW)'}
                        </span>
                      </div>

                      <div className="border-t border-slate-900 pt-2.5 space-y-1.5 font-mono text-[10px]">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Local Vector Resolver:</span>
                          <span className={currentNodeCompliant ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                            {currentNodeCompliant ? 'REDACTING BIOMETRICS' : 'PASS-THROUGH'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Shield Proximity:</span>
                          <span className="text-slate-300 tabular-nums">{(distToOptOut / 4).toFixed(1)} meters</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">ZKP Decryption Key:</span>
                          <span className="text-slate-300 font-bold">
                            {currentNodeCompliant ? 'SHA256-RFC-ZKP' : 'OUT_OF_RANGE'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">GPU Redaction Shader:</span>
                          <span className={currentNodeCompliant ? 'text-cyan-400 font-bold' : 'text-slate-500'}>
                            {currentNodeCompliant ? 'GLSL_PIXEL_BLOCK [ACTIVE]' : 'INACTIVE'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 space-y-3.5 text-left">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] uppercase font-mono text-slate-500 block font-bold">
                        Centralized Datacenter Sync
                      </span>
                      <span className="text-[9px] uppercase font-mono text-cyan-400 font-bold">Cloud Core</span>
                    </div>

                    {syncProgress >= 0 ? (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-mono">
                          <span className="text-slate-400 flex items-center gap-1">
                            <RefreshCw className="w-3 h-3 animate-spin text-emerald-400" />
                            Synchronizing registries...
                          </span>
                          <span className="text-emerald-400 font-bold tabular-nums">{syncProgress}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                          <div className="h-full bg-emerald-400 transition-all duration-300" style={{ width: `${syncProgress}%` }} />
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSyncProgress(0);
                          let current = 0;
                          const interval = setInterval(() => {
                            current += 20;
                            setSyncProgress(current);
                            if (current >= 100) {
                              clearInterval(interval);
                              setTimeout(() => {
                                setZkpHashesCount((prev) => prev + 2500);
                                setDatacenterLatency(Math.floor(Math.random() * 5) + 8);
                                setSyncProgress(-1);
                              }, 300);
                            }
                          }, 90);
                        }}
                        className="w-full py-2 bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-slate-950 rounded-lg text-[10.5px] font-bold uppercase tracking-wider font-mono cursor-pointer text-center flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Sync Global ZKP Registries
                      </button>
                    )}

                    <div className="border-t border-slate-900 pt-2.5 space-y-1.5 font-mono text-[9px] text-slate-400 tabular-nums">
                      <div className="flex justify-between">
                        <span>Dublin Core Primary:</span>
                        <span className="text-emerald-400">ONLINE ({datacenterLatency}ms)</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Tokyo Edge Syncer:</span>
                        <span className="text-emerald-400">ONLINE ({datacenterLatency + 14}ms)</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Virginia Core Registry:</span>
                        <span className="text-emerald-400">ONLINE ({datacenterLatency + 6}ms)</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 tabular-nums">
                    <div className="bg-slate-950 border border-slate-900 p-3 rounded-xl text-left">
                      <span className="text-[8.5px] font-mono text-slate-500 uppercase block font-bold">Edge AI Core Load</span>
                      <span className="text-sm font-bold font-mono text-slate-300">42.8%</span>
                    </div>
                    <div className="bg-slate-950 border border-slate-900 p-3 rounded-xl text-left">
                      <span className="text-[8.5px] font-mono text-slate-500 uppercase block font-bold">ZKP Bandwidth Saved</span>
                      <span className="text-sm font-bold font-mono text-emerald-400">99.8%</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
