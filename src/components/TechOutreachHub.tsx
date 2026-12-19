import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  FileText,
  Globe,
  Mail,
  RefreshCw,
  Send,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { DetectionLog } from '../types';

interface CompetitionTarget {
  id: string;
  type: 'tech_giant' | 'competition' | 'grant' | 'standards_body';
  name: string;
  organization: string;
  contactDept: string;
  prizeOrGrantAmount: string;
  deadline: string;
  keyRelevance: string;
  pitchAngle: string;
}

interface GeneratedPitch {
  emailSubject: string;
  emailBody: string;
  pitchDeckSlides: Array<{ title: string; bulletPoints: string[] }>;
  targetEmailAddress: string;
}

interface DispatchResult {
  dispatchId: string;
  dispatchMethod: string;
  recipientEmail: string;
  targetName: string;
  status: string;
  simulated?: boolean;
  cryptographicReceipt: string;
}

const DEFAULT_TARGETS: CompetitionTarget[] = [
  {
    id: 'meta-reality-labs',
    type: 'tech_giant',
    name: 'Meta Reality Labs - Smart Glasses',
    organization: 'Meta Platforms Inc.',
    contactDept: 'Wearables & Privacy Standards',
    prizeOrGrantAmount: 'Platform Licensing',
    deadline: 'Rolling Q3',
    keyRelevance: 'Native RFC-9402 BLE opt-out integration for smart glasses bystander redaction.',
    pitchAngle: 'Native RFC-9402 BLE Beacon Opt-Out Standard for Smart Glasses',
  },
  {
    id: 'apple-vision-wearables',
    type: 'tech_giant',
    name: 'Apple Spatial Hardware Privacy',
    organization: 'Apple Inc.',
    contactDept: 'Spatial Privacy & MFi Standards',
    prizeOrGrantAmount: 'MFi Certification Track',
    deadline: 'Rolling',
    keyRelevance: 'Hardware handshake for spatial video opt-out around registered beacons.',
    pitchAngle: 'Privacy-Preserving Spatial Capture Protocol (RFC-9402)',
  },
  {
    id: 'ieee-privacy-award',
    type: 'competition',
    name: 'IEEE Privacy Innovation Challenge',
    organization: 'IEEE Computer Society',
    contactDept: 'Wearable Privacy Standards Panel',
    prizeOrGrantAmount: '$100,000 Grant',
    deadline: 'Oct 15, 2026',
    keyRelevance: 'Open physical-layer opt-out specification with browser Web Crypto verification.',
    pitchAngle: 'BlurBubble RFC-9402: Decentralized Citizen Privacy Shield',
  },
  {
    id: 'eff-open-hardware-grant',
    type: 'grant',
    name: 'EFF Open Hardware & Anti-Surveillance Fund',
    organization: 'Electronic Frontier Foundation',
    contactDept: 'Open Hardware Fund',
    prizeOrGrantAmount: '$75,000 Open Fund',
    deadline: 'Nov 1, 2026',
    keyRelevance: 'Open-spec BLE beacon and local photo redaction defending citizens offline.',
    pitchAngle: 'Open Hardware Opt-Out Beacon & Zero-EXIF Redactor',
  },
];

export const TechOutreachHub: React.FC<{
  addLog: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
}> = ({ addLog }) => {
  const [targets, setTargets] = useState<CompetitionTarget[]>(DEFAULT_TARGETS);
  const [selectedTarget, setSelectedTarget] = useState<CompetitionTarget>(DEFAULT_TARGETS[0]);
  const [activeTab, setActiveTab] = useState<'targets' | 'pitch' | 'dispatch' | 'forums' | 'listings' | 'firmware'>('targets');
  const [busy, setBusy] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [serverHealth, setServerHealth] = useState<{ geminiConfigured: boolean; emailConfigured: boolean } | null>(null);

  const [customEmail, setCustomEmail] = useState('partnerships@metarealitylabs.com');
  const [customSender, setCustomSender] = useState('Lead Privacy Systems Engineer, BlurBubble');
  const [generatedPitch, setGeneratedPitch] = useState<GeneratedPitch | null>(null);
  const [dispatchResult, setDispatchResult] = useState<DispatchResult | null>(null);
  const [forumDiscussions, setForumDiscussions] = useState<any[]>([]);
  const [directoryListing, setDirectoryListing] = useState<any>(null);
  const [selectedPlatform, setSelectedPlatform] = useState('ProductHunt');
  const [generatedFirmware, setGeneratedFirmware] = useState<any>(null);
  const [selectedChip, setSelectedChip] = useState('ESP32-S3 BLE 5.0');

  useEffect(() => {
    let mounted = true;
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (mounted && d && typeof d.ok === 'boolean') {
          setServerHealth({ geminiConfigured: Boolean(d.geminiConfigured), emailConfigured: Boolean(d.emailConfigured) });
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const callEndpoint = async (key: string, url: string, init?: RequestInit) => {
    setBusy(key);
    setApiError(null);
    try {
      const res = await fetch(url, init);
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || `Request failed (${res.status})`);
      }
      return await res.json();
    } catch (e: any) {
      setApiError(e?.message || 'Request failed.');
      return null;
    } finally {
      setBusy(null);
    }
  };

  const handleScanTargets = async () => {
    const data = await callEndpoint('scan', '/api/outreach/find-competitions');
    if (data?.competitionsAndTechTargets?.length) {
      setTargets(data.competitionsAndTechTargets);
      setSelectedTarget(data.competitionsAndTechTargets[0]);
      addLog({ deviceModel: 'GEMINI_OUTREACH_AI', action: 'discovered', shieldApplied: `TARGETS_${data.competitionsAndTechTargets.length}`, distance: 0, rotatedId: 'OUTREACH_SCAN' });
    }
  };

  const handleGeneratePitch = async (target = selectedTarget) => {
    setDispatchResult(null);
    const data = await callEndpoint('pitch', '/api/outreach/generate-pitch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetName: target.name, targetType: target.type, contactEmail: customEmail, senderName: customSender }),
    });
    if (data) {
      setGeneratedPitch(data);
      setActiveTab('pitch');
      addLog({ deviceModel: 'PITCH_GENERATOR_AI', action: 'censored', shieldApplied: 'PITCH_DECK_DRAFTED', distance: 0, rotatedId: target.id });
    }
  };

  const handleDispatch = async () => {
    if (!generatedPitch) return;
    const data = await callEndpoint('dispatch', '/api/outreach/send-presentation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipientEmail: generatedPitch.targetEmailAddress || customEmail,
        targetName: selectedTarget.name,
        emailSubject: generatedPitch.emailSubject,
        emailBody: generatedPitch.emailBody,
        pitchDeckData: generatedPitch.pitchDeckSlides,
      }),
    });
    if (data) {
      setDispatchResult(data);
      setActiveTab('dispatch');
      addLog({ deviceModel: 'SERVER_AUTOMATED_OUTREACH', action: 'dispatched', shieldApplied: 'PITCH_DISPATCHED', distance: 0, rotatedId: data.cryptographicReceipt });
    }
  };

  const handleAutopilot = async () => {
    const data = await callEndpoint('autopilot', '/api/automation/run-all-tasks', { method: 'POST' });
    if (data) {
      if (data.competitionsAndTechTargets?.length) setTargets(data.competitionsAndTechTargets);
      if (data.forumDiscussions?.length) setForumDiscussions(data.forumDiscussions);
      if (data.directoryListing) setDirectoryListing(data.directoryListing);
      if (data.generatedFirmware) setGeneratedFirmware(data.generatedFirmware);
      if (data.generatedPitch) setGeneratedPitch(data.generatedPitch);
      if (data.dispatchReceipt) setDispatchResult(data.dispatchReceipt);
      setActiveTab('dispatch');
      addLog({ deviceModel: 'AUTOPILOT_SUITE', action: 'censored', shieldApplied: 'AUTOPILOT_COMPLETE', distance: 0, rotatedId: data.autopilotRunId || 'RUN_OK' });
    }
  };

  return (
    <div className="space-y-5 max-w-full overflow-hidden">
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1 text-[10px] font-mono">
              <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 uppercase">
                RFC-9402 Partnership &amp; Outreach Lab
              </span>
              {serverHealth && (
                <span className={`px-2 py-0.5 rounded border ${serverHealth.geminiConfigured ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30' : 'bg-amber-500/10 text-amber-300 border-amber-500/30'}`}>
                  {serverHealth.geminiConfigured ? 'Gemini Connected' : 'Gemini Key Unset'} &bull; {serverHealth.emailConfigured ? 'Resend Live' : 'Local Queue'}
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>OEM Outreach, Firmware &amp; Grant Hub</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              id="activate-autopilot-btn"
              type="button"
              onClick={handleAutopilot}
              disabled={busy !== null}
              className="px-3.5 py-2 rounded-xl text-xs font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Zap className="w-3.5 h-3.5" /> {busy === 'autopilot' ? 'Running...' : 'Run Full Suite'}
            </button>
            <button
              id="scan-competitions-btn"
              type="button"
              onClick={handleScanTargets}
              disabled={busy !== null}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy === 'scan' ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-slate-800 pt-3 overflow-x-auto pb-1">
          {[
            { id: 'targets', label: `Targets (${targets.length})`, Icon: Building2, onClick: () => setActiveTab('targets') },
            {
              id: 'forums',
              label: 'Forum Scout',
              Icon: Globe,
              onClick: async () => {
                const d = await callEndpoint('forums', '/api/automation/forum-scout');
                if (d?.forumDiscussions) {
                  setForumDiscussions(d.forumDiscussions);
                  setActiveTab('forums');
                }
              },
            },
            {
              id: 'listings',
              label: 'Directory Kit',
              Icon: Award,
              onClick: async () => {
                const d = await callEndpoint('listings', '/api/automation/directory-submit', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ platformName: selectedPlatform }),
                });
                if (d) {
                  setDirectoryListing(d);
                  setActiveTab('listings');
                }
              },
            },
            {
              id: 'firmware',
              label: 'BLE Firmware',
              Icon: Zap,
              onClick: async () => {
                const d = await callEndpoint('firmware', '/api/automation/generate-firmware', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ hardwareChip: selectedChip, beaconPowerDb: 4, rfcHash: 'RFC-9402-SHA256' }),
                });
                if (d) {
                  setGeneratedFirmware(d);
                  setActiveTab('firmware');
                }
              },
            },
          ].map((tab) => {
            const Icon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={tab.onClick}
                disabled={busy !== null}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer ${
                  activeTab === tab.id ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {tab.label}
              </button>
            );
          })}
          {generatedPitch && (
            <button type="button" onClick={() => setActiveTab('pitch')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer ${activeTab === 'pitch' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'text-slate-400 hover:text-white'}`}>
              <FileText className="w-3.5 h-3.5" /> Pitch Deck
            </button>
          )}
          {dispatchResult && (
            <button type="button" onClick={() => setActiveTab('dispatch')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer ${activeTab === 'dispatch' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'text-slate-400 hover:text-white'}`}>
              <Send className="w-3.5 h-3.5" /> Receipt
            </button>
          )}
        </div>
      </div>

      {apiError && (
        <div role="alert" className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-200 text-xs font-mono">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="truncate">{apiError}</span>
          </div>
          <button type="button" onClick={() => setApiError(null)} className="p-1 text-rose-300 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {activeTab === 'targets' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {targets.map((target) => (
              <div
                key={target.id}
                onClick={() => { setSelectedTarget(target); setCustomEmail(`partnerships@${target.id.replace(/-/g, '')}.com`); }}
                className={`p-4 rounded-xl border cursor-pointer flex flex-col justify-between gap-3 ${
                  selectedTarget.id === target.id ? 'bg-slate-900 border-emerald-500/60' : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 uppercase font-bold">{target.type.replace('_', ' ')}</span>
                    <span className="text-emerald-400 font-bold">{target.prizeOrGrantAmount}</span>
                  </div>
                  <h4 className="text-sm font-bold text-white">{target.name}</h4>
                  <p className="text-[11px] text-slate-400 font-mono">{target.organization} &bull; {target.deadline}</p>
                  <p className="text-xs text-slate-300 line-clamp-2">{target.keyRelevance}</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setSelectedTarget(target); handleGeneratePitch(target); }}
                  disabled={busy !== null}
                  className="self-end px-3 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" /> Draft Pitch
                </button>
              </div>
            ))}
          </div>

          <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 space-y-3 h-fit">
            <h3 className="text-xs font-mono font-bold uppercase text-slate-300">Selected Target</h3>
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1">
              <div className="text-white font-bold">{selectedTarget.name}</div>
              <div className="text-emerald-400 font-mono text-[11px]">{selectedTarget.pitchAngle}</div>
            </div>
            <input type="email" value={customEmail} onChange={(e) => setCustomEmail(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono" />
            <input type="text" value={customSender} onChange={(e) => setCustomSender(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono" />
            <button id="generate-selected-pitch-btn" type="button" onClick={() => handleGeneratePitch()} disabled={busy !== null} className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50">
              <Sparkles className="w-4 h-4" /> {busy === 'pitch' ? 'Drafting...' : 'Generate Pitch Package'}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'pitch' && generatedPitch && (
        <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h3 className="text-base font-black text-white">{generatedPitch.emailSubject}</h3>
            <span className="text-xs font-mono text-slate-400">To: {generatedPitch.targetEmailAddress}</span>
          </div>
          <p className="text-xs text-slate-300 whitespace-pre-line bg-slate-900/60 p-4 rounded-xl border border-slate-800">{generatedPitch.emailBody}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {generatedPitch.pitchDeckSlides.map((slide, idx) => (
              <div key={idx} className="bg-slate-900 p-3 rounded-xl border border-slate-800 text-xs space-y-1">
                <div className="font-bold text-white">{idx + 1}. {slide.title}</div>
                <ul className="list-disc list-inside text-slate-400 text-[11px]">
                  {slide.bulletPoints.map((pt, i) => <li key={i}>{pt}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button id="server-dispatch-pitch-btn" type="button" onClick={handleDispatch} disabled={busy !== null} className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase flex items-center gap-2 cursor-pointer">
              <Send className="w-4 h-4" /> {busy === 'dispatch' ? 'Dispatching...' : 'Send Server Dispatch'}
            </button>
            <a href={`mailto:${encodeURIComponent(generatedPitch.targetEmailAddress)}?subject=${encodeURIComponent(generatedPitch.emailSubject)}&body=${encodeURIComponent(generatedPitch.emailBody)}`} target="_blank" rel="noopener noreferrer" className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 font-bold text-xs flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-blue-400" /> Open Mail Client
            </a>
          </div>
        </div>
      )}

      {activeTab === 'dispatch' && dispatchResult && (
        <div className="bg-slate-950 border border-emerald-500/40 rounded-2xl p-5 space-y-3 text-xs font-mono">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5" /> {dispatchResult.simulated === false ? 'Delivered via Resend API' : 'Queued in Local Dispatch Mode'}
          </div>
          <div>Recipient: <strong className="text-white">{dispatchResult.recipientEmail}</strong></div>
          <div>Dispatch ID: <strong className="text-emerald-300">{dispatchResult.dispatchId}</strong></div>
          <div>Receipt: <strong className="text-cyan-300">{dispatchResult.cryptographicReceipt}</strong></div>
        </div>
      )}

      {activeTab === 'forums' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {forumDiscussions.map((d) => (
            <div key={d.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300">{d.platform}</span>
              <h4 className="font-bold text-white">{d.threadTitle}</h4>
              <p className="text-slate-400 italic">"{d.originalPostSummary}"</p>
              <p className="p-2.5 rounded-lg bg-slate-900 text-emerald-300 font-mono text-[11px]">{d.automatedRFCResponse}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'listings' && directoryListing && (
        <div className="p-5 rounded-2xl bg-slate-950 border border-amber-500/30 space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            {['ProductHunt', 'GitHub Awesome', 'AlternativeTo'].map((p) => (
              <button key={p} type="button" onClick={() => setSelectedPlatform(p)} className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${selectedPlatform === p ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-900 text-slate-400'}`}>{p}</button>
            ))}
          </div>
          <h4 className="text-base font-black text-white">{directoryListing.tagline}</h4>
          <p className="text-slate-400">{directoryListing.shortDescription}</p>
          <p className="p-3 rounded-xl bg-slate-900 text-slate-300 font-mono">{directoryListing.makerComment}</p>
        </div>
      )}

      {activeTab === 'firmware' && generatedFirmware && (
        <div className="p-5 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            {['ESP32-S3 BLE 5.0', 'Nordic nRF52840', 'Raspberry Pi Pico W'].map((chip) => (
              <button key={chip} type="button" onClick={() => setSelectedChip(chip)} className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${selectedChip === chip ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-900 text-slate-400'}`}>{chip}</button>
            ))}
          </div>
          <h4 className="font-black text-white">{generatedFirmware.hardwareChip} Firmware ({generatedFirmware.binaryHeaderHash})</h4>
          <pre className="p-3 rounded-xl bg-slate-900 text-emerald-300 font-mono overflow-x-auto">{generatedFirmware.firmwareCodeC}</pre>
          <p className="text-slate-400 font-mono">{generatedFirmware.flashInstructions}</p>
        </div>
      )}
    </div>
  );
};
