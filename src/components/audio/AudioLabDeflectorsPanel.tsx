import { Activity, CheckCircle, Lock, Radio, Settings, ShieldAlert } from 'lucide-react';
import { CitizenState, DetectionLog } from '../../types';
import { AiPrivacyModuleCard } from '../AiPrivacyModuleCard';

export type ScrambleAlgo = 'tactical_deep' | 'helium_rf' | 'spectral_blur' | 'military_anon';

interface AudioLabDeflectorsPanelProps {
  citizenState: CitizenState;
  addLog: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  scrambleAlgo: ScrambleAlgo;
  applyPreset: (algo: ScrambleAlgo) => void;
  pitchShift: number;
  setPitchShift: (value: number) => void;
  noiseLevel: number;
  setNoiseLevel: (value: number) => void;
  scrambleIntensity: number;
  setScrambleIntensity: (value: number) => void;
  complianceScore: number;
  scramblerSyncNotice: string | null;
  onDeployScrambler: () => void;
  ultrasonicActive: boolean;
  onToggleUltrasonic: () => void;
  ultrasonicFreq: number;
  setUltrasonicFreq: (value: number) => void;
  ultrasonicGain: number;
  setUltrasonicGain: (value: number) => void;
  voiceHash: string;
  voiceEscrowEnrolled: boolean;
  isComputingHash: boolean;
  onComputeVoiceHash: () => void;
  isSimulatingVoiceScan: boolean;
  onSimulateVoiceScan: () => void;
  voiceMatchDetected: boolean;
}

export function AudioLabDeflectorsPanel({
  citizenState,
  addLog,
  scrambleAlgo,
  applyPreset,
  pitchShift,
  setPitchShift,
  noiseLevel,
  setNoiseLevel,
  scrambleIntensity,
  setScrambleIntensity,
  complianceScore,
  scramblerSyncNotice,
  onDeployScrambler,
  ultrasonicActive,
  onToggleUltrasonic,
  ultrasonicFreq,
  setUltrasonicFreq,
  ultrasonicGain,
  setUltrasonicGain,
  voiceHash,
  voiceEscrowEnrolled,
  isComputingHash,
  onComputeVoiceHash,
  isSimulatingVoiceScan,
  onSimulateVoiceScan,
  voiceMatchDetected,
}: AudioLabDeflectorsPanelProps) {
  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h4 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-1.5 font-mono">
            <Settings className="w-4 h-4 text-emerald-400" />
            Scrambler Engine
          </h4>
          <span className="text-[8px] text-slate-500 font-mono">Algorithm presets</span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: 'tactical_deep', label: 'Tactical Deep' },
            { id: 'helium_rf', label: 'Helium RF' },
            { id: 'spectral_blur', label: 'Spectral Blur' },
            { id: 'military_anon', label: 'Military Anon' },
          ].map((algo) => (
            <button
              id={`algo-preset-${algo.id}`}
              key={algo.id}
              onClick={() => applyPreset(algo.id as ScrambleAlgo)}
              className={`py-1.5 px-2 rounded-lg border text-[10px] font-mono font-bold text-center transition-all cursor-pointer ${
                scrambleAlgo === algo.id
                  ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400 font-extrabold shadow-md'
                  : 'bg-slate-950/80 border-slate-900 hover:bg-slate-900 text-slate-500 hover:text-slate-300'
              }`}
            >
              {algo.label}
            </button>
          ))}
        </div>

        <div className="space-y-3.5 bg-slate-950/30 p-3 rounded-xl border border-slate-900/60">
          <div className="space-y-1.5">
            <div className="flex justify-between items-center font-mono text-[9px]">
              <span className="text-slate-400">Sub-Harmonic Pitch-Shift</span>
              <span className={`font-bold ${pitchShift > 0 ? 'text-cyan-400' : 'text-blue-400'}`}>
                {pitchShift > 0 ? `+${pitchShift}` : pitchShift} semitones
              </span>
            </div>
            <input
              id="scrambler-pitch-slider"
              type="range"
              min="-12"
              max="12"
              step="1"
              value={pitchShift}
              onChange={(e) => setPitchShift(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-400 h-1 bg-slate-900 rounded-lg cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center font-mono text-[9px]">
              <span className="text-slate-400">White/Pink Noise Level</span>
              <span className="text-emerald-400 font-bold">{noiseLevel}%</span>
            </div>
            <input
              id="scrambler-noise-slider"
              type="range"
              min="0"
              max="100"
              step="5"
              value={noiseLevel}
              onChange={(e) => setNoiseLevel(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-400 h-1 bg-slate-900 rounded-lg cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center font-mono text-[9px]">
              <span className="text-slate-400">Ring Mod Carrier Rate</span>
              <span className="text-emerald-400 font-bold">{scrambleIntensity} Hz</span>
            </div>
            <input
              id="scrambler-intensity-slider"
              type="range"
              min="10"
              max="150"
              step="5"
              value={scrambleIntensity}
              onChange={(e) => setScrambleIntensity(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-400 h-1 bg-slate-900 rounded-lg cursor-pointer"
            />
          </div>
        </div>
      </div>

      <div className="bg-slate-950 border border-slate-900 p-3 rounded-xl space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono font-bold border-b border-slate-900 pb-1.5">
          <span className="text-slate-400">Compliance Security Indicator</span>
          <span className={`px-1.5 py-0.5 rounded uppercase ${
            complianceScore >= 80
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              : complianceScore >= 50
                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                : 'bg-red-500/10 text-red-400 border border-red-500/20'
          }`}>
            {complianceScore >= 80 ? '🔒 CLASSIFIED' : complianceScore >= 50 ? '⚠️ DEFLECTED' : '❌ RECOGNIZABLE'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-2xl font-black font-mono text-white tracking-tighter shrink-0">
            {complianceScore}%
          </div>
          <div className="text-[9px] text-slate-400 leading-normal font-sans">
            <strong>Un-identifiability Efficacy:</strong> Voice biometric hashes will fail spectral match indexing on scraping platforms.
          </div>
        </div>

        <button
          id="sync-scrambler-profile-btn"
          type="button"
          onClick={onDeployScrambler}
          className="w-full mt-1 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 hover:text-white text-slate-400 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Radio className="w-3.5 h-3.5" />
          Deploy Scrambler Parameters
        </button>
        {scramblerSyncNotice && (
          <p className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-2.5 py-1.5">
            {scramblerSyncNotice}
          </p>
        )}
      </div>

      <div className="bg-slate-950 border border-emerald-500/20 p-3.5 rounded-xl space-y-3 relative overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-900 pb-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
              Ultrasonic Boundary Sweeper
            </span>
          </div>
          <button
            id="toggle-ultrasonic-btn"
            onClick={onToggleUltrasonic}
            className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer border ${
              ultrasonicActive
                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 glow-emerald'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {ultrasonicActive ? '⚡ JAMMER ACTIVE' : 'OFF'}
          </button>
        </div>

        <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
          Emits Web Audio ultrasonic frequency sweeps (18kHz–22kHz) to jam AGC (Automatic Gain Control) hardware on ambient microphones in high-density recording zones.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-900/40 p-2.5 rounded-lg border border-slate-900">
          <div className="space-y-1">
            <div className="flex justify-between text-[9px] font-mono text-slate-400">
              <span>Sweep Frequency:</span>
              <span className="text-emerald-400 font-bold">{ultrasonicFreq} Hz</span>
            </div>
            <input
              id="ultrasonic-freq-slider"
              type="range"
              min="18000"
              max="22000"
              step="250"
              value={ultrasonicFreq}
              onChange={(e) => setUltrasonicFreq(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-400 h-1 bg-slate-950 rounded cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[9px] font-mono text-slate-400">
              <span>AGC Deflection Gain:</span>
              <span className="text-emerald-400 font-bold">{ultrasonicGain}%</span>
            </div>
            <input
              id="ultrasonic-gain-slider"
              type="range"
              min="10"
              max="100"
              step="5"
              value={ultrasonicGain}
              onChange={(e) => setUltrasonicGain(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-400 h-1 bg-slate-950 rounded cursor-pointer"
            />
          </div>
        </div>
      </div>

      <div className="bg-slate-950 border border-slate-900 p-3.5 rounded-xl space-y-3">
        <div className="flex items-center justify-between border-b border-slate-900 pb-2">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
              Voiceprint Escrow Vault
            </span>
          </div>
          <span className="text-[9px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
            {voiceEscrowEnrolled ? 'SHA256 ENROLLED' : 'NO HASH REGISTERED'}
          </span>
        </div>

        <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
          Registers your local SHA-256 voiceprint hash. When public audio crawlers detect a matching vocal spectral signature, an emergency auto-mute alert is dispatched.
        </p>

        <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span className="text-slate-400">Registered Hash:</span>
            <span className="text-cyan-400 font-bold select-all truncate max-w-[200px]">
              {voiceHash || 'Not Enrolled'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              id="compute-voice-hash-btn"
              onClick={onComputeVoiceHash}
              disabled={isComputingHash}
              className="flex-1 py-1.5 px-3 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-300 text-[10px] font-mono font-bold rounded cursor-pointer transition-all flex items-center justify-center gap-1.5"
            >
              <Activity className={`w-3.5 h-3.5 ${isComputingHash ? 'animate-spin' : ''}`} />
              {isComputingHash ? 'Computing SHA-256...' : 'Enroll Local Voice Signature'}
            </button>

            <button
              id="simulate-voice-scan-btn"
              onClick={onSimulateVoiceScan}
              disabled={!voiceEscrowEnrolled || isSimulatingVoiceScan}
              className="py-1.5 px-3 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 text-[10px] font-mono font-bold rounded cursor-pointer transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Radio className={`w-3.5 h-3.5 ${isSimulatingVoiceScan ? 'animate-pulse text-amber-400' : ''}`} />
              Simulate Public Feed Match
            </button>
          </div>

          {voiceMatchDetected && (
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/30 rounded text-[10px] font-mono text-emerald-400 flex items-center gap-2 animate-in fade-in">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Voice Match Confirmed in Feed! Auto-mute packet dispatched to regional indexers.</span>
            </div>
          )}
        </div>
      </div>

      <AiPrivacyModuleCard mode="acoustic" citizenState={citizenState} addLog={addLog} />
    </>
  );
}
