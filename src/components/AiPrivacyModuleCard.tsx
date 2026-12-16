import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  EyeOff,
  Gavel,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Scale,
  Shield,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { CitizenState, PrivacyLevel } from '../types';

export interface CapturedOpticalFrame {
  dataUrl: string;
  source: 'live-camera' | 'synthetic-canvas';
}

export type AiPrivacyModuleMode = 'threat' | 'vision' | 'compliance' | 'acoustic';

interface AiPrivacyModuleCardProps {
  mode: AiPrivacyModuleMode;
  citizenState?: CitizenState;
  onChange?: (newState: CitizenState) => void;
  addLog?: (log: any) => void;
  onCaptureLiveFrame?: () => CapturedOpticalFrame | null;
}

interface ThreatAnalysisResult {
  threatLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  vulnerabilityScore: number;
  recommendedPrivacyLevel: 'strict_blur' | 'pixelate' | 'emoji' | 'magic_removal' | 'black_bar';
  recommendedRangeMeters: number;
  tacticalSummary: string;
  keyThreats: string[];
  suggestedCountermeasures: string[];
}

interface FrameAnalysisResult {
  privacyViolationsFound: boolean;
  detectedSubjectsCount: number;
  riskDescription: string;
  blurRegions: Array<{
    label: string;
    confidence: number;
    riskLevel: string;
    suggestedFilter: string;
  }>;
  opticalDefenseAdvice: string;
}

interface ComplianceResult {
  letterTitle: string;
  noticeHeader: string;
  legalBodyText: string;
  citedRegulations: string[];
  mandatoryRemedies: string[];
  complianceHash: string;
}

interface AudioAnalysisResult {
  biometricCaptureRisk: string;
  suspectedDeviceType: string;
  acousticCountermeasure: string;
  auditNotes: string;
  rfc9402ComplianceStatus: string;
}

interface AcousticSample {
  decibelLevel: number;
  frequencyPeaks: number[];
  sourceLabel: 'Live Microphone FFT (1.2s)' | 'Simulated Acoustic Baseline';
}

function buildSyntheticTestFrame(): CapturedOpticalFrame {
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 200;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 300, 200);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(150, 100, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(40, 40, 30, 30);
  }
  return { dataUrl: canvas.toDataURL('image/jpeg', 0.8), source: 'synthetic-canvas' };
}

async function sampleLiveMicrophoneFft(): Promise<AcousticSample> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Microphone API unavailable in this browser context.');
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);

    const freqData = new Uint8Array(analyser.frequencyBinCount);
    const timeData = new Uint8Array(analyser.fftSize);
    await new Promise((resolve) => setTimeout(resolve, 1200));
    analyser.getByteFrequencyData(freqData);
    analyser.getByteTimeDomainData(timeData);

    let sumSq = 0;
    for (let i = 0; i < timeData.length; i++) {
      const normalized = (timeData[i] - 128) / 128;
      sumSq += normalized * normalized;
    }
    const rms = Math.sqrt(sumSq / timeData.length);
    const decibelLevel = Math.max(30, Math.min(105, Math.round(85 + 20 * Math.log10(Math.max(rms, 0.002)))));
    const hzPerBin = ctx.sampleRate / analyser.fftSize;
    const bins: Array<{ hz: number; mag: number }> = [];
    for (let i = 2; i < freqData.length; i++) {
      bins.push({ hz: Math.round(i * hzPerBin), mag: freqData[i] });
    }
    bins.sort((a, b) => b.mag - a.mag);
    const peaks: number[] = [];
    for (const bin of bins) {
      if (peaks.length >= 5) break;
      if (peaks.every((existing) => Math.abs(existing - bin.hz) > 120)) peaks.push(bin.hz);
    }
    return {
      decibelLevel,
      frequencyPeaks: peaks.length ? peaks.sort((a, b) => a - b) : [440, 1200, 2800],
      sourceLabel: 'Live Microphone FFT (1.2s)',
    };
  } finally {
    stream.getTracks().forEach((track) => track.stop());
    await ctx.close().catch(() => {});
  }
}

export const AiPrivacyModuleCard: React.FC<AiPrivacyModuleCardProps> = ({
  mode,
  citizenState,
  onChange,
  addLog,
  onCaptureLiveFrame,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Threat state
  const [threatResult, setThreatResult] = useState<ThreatAnalysisResult | null>(null);
  const [lockdownTriggered, setLockdownTriggered] = useState(false);
  const [autoDeployShield, setAutoDeployShield] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_auto_deploy_shield');
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  // Vision state
  const [visionResult, setVisionResult] = useState<FrameAnalysisResult | null>(null);
  const [frameSource, setFrameSource] = useState<'live-camera' | 'synthetic-canvas' | null>(null);

  // Compliance state
  const [offenderName, setOffenderName] = useState('Unconsented Facial Recognition System #842');
  const [violationType, setViolationType] = useState('Biometric Facial Scan & Data Storage');
  const [jurisdiction, setJurisdiction] = useState('California CCPA / EU GDPR / BIPA');
  const [complianceResult, setComplianceResult] = useState<ComplianceResult | null>(null);
  const [copied, setCopied] = useState(false);

  // Acoustic state
  const [useLiveMic, setUseLiveMic] = useState(false);
  const [sampleMeta, setSampleMeta] = useState<AcousticSample | null>(null);
  const [audioResult, setAudioResult] = useState<AudioAnalysisResult | null>(null);
  const [jammingActive, setJammingActive] = useState(false);

  const postGemini = async <T,>(url: string, payload: Record<string, unknown>): Promise<T> => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      throw new Error(errData?.error || `Server returned status ${res.status}`);
    }
    return res.json();
  };

  const runAction = async () => {
    setLoading(true);
    setError(null);
    setLockdownTriggered(false);
    try {
      if (mode === 'threat' && citizenState) {
        const data = await postGemini<ThreatAnalysisResult>('/api/gemini/threat-analysis', {
          rfEnvironment: {
            bleBeaconsDetected: citizenState.registeredEntities.length + 3,
            wifiNetworksScanned: 12,
            activeShielding: citizenState.isBroadcasting,
          },
          detectedDevices: [
            { type: 'Smart Camera (4K)', distanceMeters: 4.2 },
            { type: 'Parabolic Mic Array', distanceMeters: 8.5 },
            { type: 'Platform BLE Crawler', distanceMeters: 2.1 },
          ],
          noiseLevel: 58,
          currentShieldPower: citizenState.rangeMeters * 2,
        });
        setThreatResult(data);
        if (autoDeployShield && (data.threatLevel === 'HIGH' || data.threatLevel === 'CRITICAL' || data.vulnerabilityScore >= 60)) {
          setLockdownTriggered(true);
          onChange?.({
            ...citizenState,
            isBroadcasting: true,
            privacyLevel: 'strict_blur',
            rangeMeters: 50,
            emergencyPrivacyActive: true,
            disguiseUiActive: true,
          });
          if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([100, 50, 100, 50, 250]);
          addLog?.({
            deviceModel: 'GEMINI_AUTO_LOCKDOWN_ENGINE',
            action: 'censored',
            shieldApplied: `TOTAL_LOCKDOWN_AUTO_DEPLOYED_${data.threatLevel}`,
            distance: 50,
            rotatedId: 'EMERGENCY_50M_STRICT_BLUR',
          });
        } else {
          addLog?.({
            deviceModel: 'GEMINI_AI_THREAT_CORE',
            action: 'censored',
            shieldApplied: `AI_ANALYSIS_${data.threatLevel}`,
            distance: 0,
            rotatedId: `VULN_SCORE_${data.vulnerabilityScore}`,
          });
        }
      } else if (mode === 'vision') {
        const frame = onCaptureLiveFrame?.() ?? buildSyntheticTestFrame();
        setFrameSource(frame.source);
        const data = await postGemini<FrameAnalysisResult>('/api/gemini/analyze-frame', {
          imageBase64: frame.dataUrl,
          mode: frame.source,
        });
        setVisionResult(data);
        addLog?.({
          deviceModel: frame.source === 'live-camera' ? 'LIVE_CAMERA_VISION_AI' : 'GEMINI_OPTICAL_AI',
          action: 'censored',
          shieldApplied: `FRAME_ANALYSIS_${data.privacyViolationsFound ? 'VIOLATIONS' : 'CLEAN'}`,
          distance: 1.5,
          rotatedId: `SUBJECTS_${data.detectedSubjectsCount}`,
        });
      } else if (mode === 'compliance') {
        const data = await postGemini<ComplianceResult>('/api/gemini/compliance-generator', {
          offenderName,
          violationType,
          beaconId: 'BLURBUBBLE-RFC9402-BEACON-ALPHA',
          jurisdiction,
          timestamp: new Date().toISOString(),
        });
        setComplianceResult(data);
        addLog?.({
          deviceModel: 'GEMINI_LEGAL_COUNSEL',
          action: 'censored',
          shieldApplied: 'LEGAL_NOTICE_GENERATED',
          distance: 0,
          rotatedId: data.complianceHash,
        });
      } else if (mode === 'acoustic') {
        let sample: AcousticSample = {
          decibelLevel: 62,
          frequencyPeaks: [440, 1200, 2800, 8500, 18500],
          sourceLabel: 'Simulated Acoustic Baseline',
        };
        if (useLiveMic) {
          try {
            sample = await sampleLiveMicrophoneFft();
          } catch (micErr: any) {
            setError(`Live mic fallback: ${micErr?.message || 'Permission denied'} — using simulated baseline.`);
          }
        }
        setSampleMeta(sample);
        const data = await postGemini<AudioAnalysisResult>('/api/gemini/analyze-audio', {
          decibelLevel: sample.decibelLevel,
          frequencyPeaks: sample.frequencyPeaks,
          platformTarget: 'Public Streaming & Platform Audio Harvesters',
          sampleContext: `${sample.sourceLabel} (Shield ${citizenState?.isBroadcasting ? 'ON' : 'OFF'})`,
        });
        setAudioResult(data);
        addLog?.({
          deviceModel: useLiveMic ? 'LIVE_MIC_ACOUSTIC_AI' : 'GEMINI_ACOUSTIC_AI',
          action: 'censored',
          shieldApplied: `AUDIO_SCAN_${data.biometricCaptureRisk}`,
          distance: 1.0,
          rotatedId: data.suspectedDeviceType,
        });
      }
    } catch (err: any) {
      setError(err?.message || 'Gemini request failed.');
    } finally {
      setLoading(false);
    }
  };

  const theme = {
    threat: {
      border: 'border-emerald-500/30',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      iconBox: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
      btn: 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/60 text-emerald-300',
      title: 'Gemini AI Threat Optimizer',
      tag: 'AI CORE',
      sub: 'RF density, optical exposure & acoustic vulnerability analyzer',
      actionLabel: loading ? 'Analyzing...' : 'Run AI Scan',
      Icon: Sparkles,
    },
    vision: {
      border: 'border-cyan-500/30',
      badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
      iconBox: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400',
      btn: 'bg-cyan-500/20 hover:bg-cyan-500/30 border-cyan-400 text-cyan-300',
      title: 'Gemini Vision Optical Assistant',
      tag: 'LENS AI',
      sub: 'Scans live camera frames or synthetic test scene for biometric leaks',
      actionLabel: loading ? 'Scanning Frame...' : 'Analyze Glasses Frame',
      Icon: Camera,
    },
    compliance: {
      border: 'border-amber-500/30',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      iconBox: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
      btn: 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400 text-amber-300',
      title: 'Gemini AI Legal Opt-Out Notice Generator',
      tag: 'LEGAL AI',
      sub: 'Generates RFC-9402 legal opt-out demands under BIPA, CCPA, GDPR & EU AI Act',
      actionLabel: loading ? 'Drafting Notice...' : 'Draft Cease-and-Desist Notice',
      Icon: Scale,
    },
    acoustic: {
      border: 'border-purple-500/30',
      badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
      iconBox: 'bg-purple-500/10 border-purple-500/30 text-purple-400',
      btn: 'bg-purple-500/20 hover:bg-purple-500/30 border-purple-400 text-purple-300',
      title: 'Gemini AI Acoustic Crawler Classifier',
      tag: 'AUDIO AI',
      sub: 'Samples live microphone FFT (opt-in) or baseline spectrum to classify voice harvesters',
      actionLabel: loading ? (useLiveMic ? 'Sampling Mic...' : 'Analyzing...') : 'Run Acoustic AI Scan',
      Icon: Mic,
    },
  }[mode];

  const HeaderIcon = theme.Icon;

  return (
    <div className={`bg-slate-900/95 border ${theme.border} rounded-2xl p-4 sm:p-5 shadow-xl my-4 text-slate-100 font-sans space-y-4`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`p-2 rounded-xl border shrink-0 ${theme.iconBox}`}>
            <HeaderIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xs sm:text-sm font-extrabold uppercase font-mono text-white tracking-wider">
                {theme.title}
              </h3>
              <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${theme.badge}`}>{theme.tag}</span>
            </div>
            <p className="text-[10px] sm:text-[11px] font-mono text-slate-400 mt-0.5">{theme.sub}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {mode === 'threat' && citizenState && onChange && (
            <>
              <button
                type="button"
                onClick={() => {
                  const next = !autoDeployShield;
                  setAutoDeployShield(next);
                  try { localStorage.setItem('blurbubble_auto_deploy_shield', JSON.stringify(next)); } catch {}
                }}
                className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-mono font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  autoDeployShield
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>AUTO-DEPLOY: {autoDeployShield ? 'ON' : 'OFF'}</span>
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...citizenState, showThreatOptimizer: false })}
                aria-label="Close AI Threat Optimizer widget"
                className="text-slate-400 hover:text-rose-400 text-xs font-bold font-mono px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer"
              >
                ✕
              </button>
            </>
          )}

          {mode === 'acoustic' && (
            <button
              type="button"
              onClick={() => setUseLiveMic((v) => !v)}
              aria-pressed={useLiveMic}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer ${
                useLiveMic
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {useLiveMic ? <Mic className="w-3.5 h-3.5 text-emerald-400" /> : <MicOff className="w-3.5 h-3.5" />}
              {useLiveMic ? 'Live Mic: ON' : 'Live Mic: OFF'}
            </button>
          )}

          {mode !== 'compliance' && (
            <button
              type="button"
              onClick={runAction}
              disabled={loading}
              className={`px-3 py-1.5 border rounded-xl text-[11px] font-mono font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 ${theme.btn}`}
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Cpu className="w-3.5 h-3.5" />}
              <span>{theme.actionLabel}</span>
            </button>
          )}
        </div>
      </div>

      {mode === 'compliance' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400 uppercase block">Offending System / Operator</span>
              <input
                type="text"
                value={offenderName}
                onChange={(e) => setOffenderName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:border-amber-400 outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400 uppercase block">Violation Type</span>
              <input
                type="text"
                value={violationType}
                onChange={(e) => setViolationType(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:border-amber-400 outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400 uppercase block">Jurisdiction / Framework</span>
              <input
                type="text"
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:border-amber-400 outline-none"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={runAction}
            disabled={loading}
            className={`w-full py-2.5 border rounded-xl text-xs font-mono font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 ${theme.btn}`}
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Gavel className="w-4 h-4" />}
            <span>{theme.actionLabel}</span>
          </button>
        </div>
      )}

      {lockdownTriggered && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-3 bg-rose-500/20 border border-rose-500/40 text-rose-200 font-mono text-xs rounded-xl flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>High-threat scan detected — deployed maximum 50m Strict Blur shield.</span>
        </motion.div>
      )}

      {error && (
        <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono rounded-xl">
          {error}
        </div>
      )}

      {/* Mode 1: Threat Result */}
      {mode === 'threat' && threatResult && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono">
            <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-xl">
              <span className="text-[9px] text-slate-400 uppercase block mb-0.5">Threat Level</span>
              <span className={`text-xs font-extrabold uppercase px-2 py-0.5 rounded inline-block ${
                threatResult.threatLevel === 'CRITICAL' ? 'bg-rose-500/20 text-rose-400' :
                threatResult.threatLevel === 'HIGH' ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
              }`}>{threatResult.threatLevel}</span>
            </div>
            <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] text-slate-400 uppercase">Vulnerability</span>
                <span className="text-xs font-bold text-cyan-400">{threatResult.vulnerabilityScore}/100</span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-400 transition-all" style={{ width: `${threatResult.vulnerabilityScore}%` }} />
              </div>
            </div>
            <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-xl">
              <span className="text-[9px] text-slate-400 uppercase block mb-0.5">Recommended Defense</span>
              <span className="text-xs font-bold text-emerald-300 uppercase truncate block">
                {threatResult.recommendedPrivacyLevel.replace('_', ' ')} ({threatResult.recommendedRangeMeters}m)
              </span>
            </div>
          </div>
          <div className="p-3 bg-slate-950/90 border border-emerald-500/20 rounded-xl text-xs text-slate-200 space-y-1">
            <span className="text-[9px] font-bold font-mono text-emerald-400 uppercase flex items-center gap-1.5">
              <Activity className="w-3 h-3" /> Tactical Assessment
            </span>
            <p>{threatResult.tacticalSummary}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs font-mono">
            <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
              <span className="text-[9px] text-rose-400 font-bold uppercase flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Threat Vectors</span>
              {threatResult.keyThreats.map((t, i) => <div key={i} className="text-[10px] text-slate-300">• {t}</div>)}
            </div>
            <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
              <span className="text-[9px] text-emerald-400 font-bold uppercase flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Countermeasures</span>
              {threatResult.suggestedCountermeasures.map((c, i) => <div key={i} className="text-[10px] text-slate-300">✓ {c}</div>)}
            </div>
          </div>
          {citizenState && onChange && (
            <button
              type="button"
              onClick={() => {
                onChange({
                  ...citizenState,
                  isBroadcasting: true,
                  privacyLevel: threatResult.recommendedPrivacyLevel,
                  rangeMeters: threatResult.recommendedRangeMeters,
                  emergencyPrivacyActive: threatResult.threatLevel === 'CRITICAL',
                });
                addLog?.({
                  deviceModel: 'GEMINI_AUTO_OPTIMIZER',
                  action: 'censored',
                  shieldApplied: `APPLIED_${threatResult.recommendedPrivacyLevel.toUpperCase()}`,
                  distance: threatResult.recommendedRangeMeters,
                  rotatedId: 'COUNTERMEASURES_ENGAGED',
                });
              }}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold font-mono text-xs uppercase rounded-xl flex items-center justify-center gap-2 cursor-pointer transition"
            >
              <Zap className="w-3.5 h-3.5" />
              Apply Countermeasures ({threatResult.recommendedPrivacyLevel.replace('_', ' ').toUpperCase()}, {threatResult.recommendedRangeMeters}m)
            </button>
          )}
        </motion.div>
      )}

      {/* Mode 2: Vision Result */}
      {mode === 'vision' && (
        <>
          {frameSource && (
            <div className="px-3 py-1.5 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
              <span>Input Frame Source:</span>
              <span className={frameSource === 'live-camera' ? 'text-emerald-300 font-bold' : 'text-cyan-300 font-bold'}>
                {frameSource === 'live-camera' ? 'LIVE CAMERA FEED' : 'SYNTHETIC TEST CANVAS'}
              </span>
            </div>
          )}
          {visionResult && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center gap-3">
                <div className={`p-2 rounded-lg ${visionResult.privacyViolationsFound ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                  {visionResult.privacyViolationsFound ? <EyeOff className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
                </div>
                <div>
                  <span className="text-xs font-bold font-mono uppercase text-white block">
                    {visionResult.privacyViolationsFound ? `${visionResult.detectedSubjectsCount} Privacy Violations Detected` : 'Optical Frame Clean'}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">{visionResult.riskDescription}</span>
                </div>
              </div>
              {visionResult.blurRegions.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {visionResult.blurRegions.map((region, idx) => (
                    <div key={idx} className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-xs font-bold font-mono text-slate-200 block truncate">{region.label}</span>
                        <span className="text-[9px] font-mono text-slate-400">
                          {(region.confidence * 100).toFixed(0)}% &bull; {region.riskLevel}
                        </span>
                      </div>
                      {citizenState && onChange && (
                        <button
                          type="button"
                          onClick={() => {
                            const allowed: PrivacyLevel[] = ['strict_blur', 'pixelate', 'emoji', 'magic_removal', 'black_bar'];
                            const valid = allowed.includes(region.suggestedFilter as PrivacyLevel) ? (region.suggestedFilter as PrivacyLevel) : 'strict_blur';
                            onChange({ ...citizenState, privacyLevel: valid });
                          }}
                          className="px-2 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400 text-cyan-300 text-[9px] font-mono font-bold uppercase rounded cursor-pointer shrink-0"
                        >
                          Apply {region.suggestedFilter.replace('_', ' ')}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <div className="p-3 bg-slate-950/80 border border-cyan-500/20 rounded-xl text-xs text-slate-300">
                <span className="text-[10px] font-bold font-mono uppercase text-cyan-400 block mb-1">Optical Defense Advice</span>
                {visionResult.opticalDefenseAdvice}
              </div>
            </motion.div>
          )}
        </>
      )}

      {/* Mode 3: Compliance Result */}
      {mode === 'compliance' && complianceResult && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-slate-950 border border-amber-500/30 rounded-xl font-mono text-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <span className="font-extrabold text-amber-400 uppercase">{complianceResult.letterTitle}</span>
            <span className="text-[9px] text-slate-500">Hash: {complianceResult.complianceHash}</span>
          </div>
          <div className="text-[11px] text-slate-300 font-sans leading-relaxed whitespace-pre-line">
            <strong className="block font-mono text-amber-300 mb-1">{complianceResult.noticeHeader}</strong>
            {complianceResult.legalBodyText}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[10px]">
            <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
              <span className="font-bold text-amber-400 uppercase block mb-1">Cited Regulations</span>
              {complianceResult.citedRegulations.map((r, i) => <div key={i} className="text-slate-300">• {r}</div>)}
            </div>
            <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
              <span className="font-bold text-emerald-400 uppercase block mb-1">Mandatory Remedies</span>
              {complianceResult.mandatoryRemedies.map((m, i) => <div key={i} className="text-slate-300">✓ {m}</div>)}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                const text = `${complianceResult.letterTitle}\n${complianceResult.noticeHeader}\n\n${complianceResult.legalBodyText}\n\nCITED REGULATIONS:\n${complianceResult.citedRegulations.join('\n')}\n\nMANDATORY REMEDIES:\n${complianceResult.mandatoryRemedies.join('\n')}\n\nHASH: ${complianceResult.complianceHash}`;
                navigator.clipboard.writeText(text);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Notice'}
            </button>
            <button
              type="button"
              onClick={() => {
                const text = `${complianceResult.letterTitle}\n${complianceResult.noticeHeader}\n\n${complianceResult.legalBodyText}\n\nCITED REGULATIONS:\n${complianceResult.citedRegulations.join('\n')}\n\nMANDATORY REMEDIES:\n${complianceResult.mandatoryRemedies.join('\n')}\n\nHASH: ${complianceResult.complianceHash}`;
                const blob = new Blob([text], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `BlurBubble_Legal_Notice_${Date.now()}.txt`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export (.txt)
            </button>
          </div>
        </motion.div>
      )}

      {/* Mode 4: Acoustic Result */}
      {mode === 'acoustic' && (
        <>
          {sampleMeta && (
            <div className="px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
              <span className="flex items-center gap-1.5 text-purple-300"><Radio className="w-3.5 h-3.5" /> {sampleMeta.sourceLabel}</span>
              <span>Level: <strong className="text-white">{sampleMeta.decibelLevel} dB</strong> &bull; Peaks: <strong className="text-cyan-300">{sampleMeta.frequencyPeaks.join(', ')} Hz</strong></span>
            </div>
          )}
          {audioResult && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono text-xs">
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                  <span className="text-[10px] text-slate-400 uppercase block mb-1">Capture Risk</span>
                  <span className="font-bold text-purple-300">{audioResult.biometricCaptureRisk}</span>
                </div>
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                  <span className="text-[10px] text-slate-400 uppercase block mb-1">Suspected Scanner</span>
                  <span className="font-bold text-white truncate block">{audioResult.suspectedDeviceType}</span>
                </div>
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                  <span className="text-[10px] text-slate-400 uppercase block mb-1">RFC-9402 Status</span>
                  <span className="font-bold text-cyan-300">{audioResult.rfc9402ComplianceStatus}</span>
                </div>
              </div>
              <div className="p-3 bg-slate-950 border border-purple-500/30 rounded-xl flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold font-mono text-white block">Ultrasonic Phase-Inversion Jammer</span>
                  <span className="text-[10px] font-mono text-slate-400">{audioResult.acousticCountermeasure}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !jammingActive;
                    setJammingActive(next);
                    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([40, 30, 40]);
                    addLog?.({
                      deviceModel: 'ULTRASONIC_ACOUSTIC_JAMMER',
                      action: next ? 'censored' : 'ignored',
                      shieldApplied: next ? '18.5KHZ_PHASE_INVERTED' : 'ACOUSTIC_JAMMER_OFF',
                      distance: 0,
                      rotatedId: 'NOISE_MASK_ACTIVE',
                    });
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold uppercase cursor-pointer ${
                    jammingActive ? 'bg-purple-500 text-white border-purple-400' : 'bg-slate-900 border-slate-800 text-purple-300'
                  }`}
                >
                  {jammingActive ? 'JAMMER ACTIVE' : 'ENABLE JAMMER'}
                </button>
              </div>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
};

export default AiPrivacyModuleCard;
