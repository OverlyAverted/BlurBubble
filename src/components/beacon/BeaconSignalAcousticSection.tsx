import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, MicOff, Sliders, User, Volume2, VolumeX } from 'lucide-react';
import { CitizenState } from '../../types';

interface BeaconSignalAcousticSectionProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: any) => void;
}

export const BeaconSignalAcousticSection: React.FC<BeaconSignalAcousticSectionProps> = ({
  state,
  onChange,
  onAddLog,
}) => {
  const [acousticWaveType, setAcousticWaveType] = useState<'sine' | 'triangle' | 'square' | 'noise'>('sine');
  const [acousticFrequency, setAcousticFrequency] = useState<number>(850);
  const [acousticMode, setAcousticMode] = useState<'beamforming' | 'voice_isolation' | 'wide_jamming'>('beamforming');
  const [beamformingAngle, setBeamformingAngle] = useState(12);
  const [voicePrintOnly, setVoicePrintOnly] = useState(true);
  const [bystanderPass, setBystanderPass] = useState(true);

  return (
    <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-sans">
            <Volume2 className="w-4 h-4 text-emerald-400" />
            Ethical Acoustic Shielding &amp; Bystander Safety Core
          </h3>
          <p className="text-[11px] text-slate-400 font-sans">
            Models audio privacy without disrupting innocent bystander conversations.
          </p>
        </div>
        <span className="text-[10px] bg-blue-500/10 border border-blue-500/25 text-blue-400 px-2 py-0.5 rounded-full font-mono uppercase font-semibold">
          FCC Part 15 / CE RED Model
        </span>
      </div>

      <div className="space-y-4">
        <div className="bg-slate-900/40 border border-slate-850 p-3.5 rounded-lg text-xs leading-relaxed text-slate-300 font-sans">
          🚫 <strong className="text-white">Anti-Intrusive Protocol:</strong> Broad-spectrum omnidirectional jamming is locked. BlurBubble models <span className="text-emerald-400 font-semibold">Focused Acoustic Beamforming</span> and <span className="text-emerald-400 font-semibold">Phase Cancellation</span> targeting only recording sensors pointed at you.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setAcousticMode('beamforming')}
            className={`p-3 rounded-lg border text-left transition flex flex-col gap-1.5 ${
              acousticMode === 'beamforming'
                ? 'bg-emerald-950/15 border-emerald-500/50 text-white'
                : 'bg-slate-900/30 border-slate-800 hover:bg-slate-900/60 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold text-xs">
              <Volume2 className={`w-3.5 h-3.5 ${acousticMode === 'beamforming' ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span>Focused Beamforming</span>
            </div>
            <p className="text-[10px] text-slate-500 leading-snug">
              Targets the recording lens directly (±{beamformingAngle}°). Surrounding bystanders are unaffected.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setAcousticMode('voice_isolation')}
            className={`p-3 rounded-lg border text-left transition flex flex-col gap-1.5 ${
              acousticMode === 'voice_isolation'
                ? 'bg-emerald-950/15 border-emerald-500/50 text-white'
                : 'bg-slate-900/30 border-slate-800 hover:bg-slate-900/60 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold text-xs">
              <User className={`w-3.5 h-3.5 ${acousticMode === 'voice_isolation' ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span>Personal Voice Eraser</span>
            </div>
            <p className="text-[10px] text-slate-500 leading-snug">
              Calculates phase cancellation for your voice-print signature only. Ambient sounds pass clearly.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent('trigger-test-alert', {
                  detail: {
                    title: 'Access Restricted',
                    body: 'Wide-Area Jamming is hard-locked to prevent illegal ambient audio interference.',
                    type: 'restricted',
                  },
                })
              );
            }}
            className="p-3 rounded-lg border border-slate-800/80 bg-slate-900/20 text-slate-500 cursor-not-allowed opacity-60 text-left flex flex-col gap-1.5 relative overflow-hidden group"
          >
            <div className="absolute top-1.5 right-1.5">
              <Lock className="w-3 h-3 text-red-500" />
            </div>
            <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-500">
              <VolumeX className="w-3.5 h-3.5 text-slate-600" />
              <span>Wide-Area Jamming</span>
            </div>
            <p className="text-[10px] text-slate-600 leading-snug">
              Omnidirectional ultrasound. Hard-locked to avoid interfering with bystanders.
            </p>
          </button>
        </div>

        {acousticMode === 'beamforming' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="bg-slate-900/20 border border-slate-850 p-4 rounded-xl space-y-2"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-semibold flex items-center gap-1">
                <Sliders className="w-3.5 h-3.5 text-slate-500" />
                Acoustic Targeting Dispersion Angle
              </span>
              <span className="text-emerald-400 font-bold font-mono">±{beamformingAngle}° Directional Cone</span>
            </div>
            <input
              type="range"
              min="5"
              max="45"
              value={beamformingAngle}
              onChange={(e) => setBeamformingAngle(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span>Narrow Beam (Pinpoint)</span>
              <span>Wide Protection (Slight spill)</span>
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-xs">
          <label className="flex items-start gap-3 p-3 bg-slate-900/20 border border-slate-850 rounded-xl cursor-pointer group">
            <input
              type="checkbox"
              checked={bystanderPass}
              onChange={(e) => setBystanderPass(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
            />
            <div className="space-y-0.5">
              <span className="text-slate-300 font-semibold group-hover:text-white transition">Bystander Ambient Bypass</span>
              <p className="text-[10px] text-slate-500 leading-snug">
                Allows adjacent bystander voices not facing you to record without distortion.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 bg-slate-900/20 border border-slate-850 rounded-xl cursor-pointer group">
            <input
              type="checkbox"
              checked={voicePrintOnly}
              onChange={(e) => setVoicePrintOnly(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
            />
            <div className="space-y-0.5">
              <span className="text-slate-300 font-semibold group-hover:text-white transition">Biometric Voice-Print Only</span>
              <p className="text-[10px] text-slate-500 leading-snug">
                Matches your dynamic vocal signature while preserving environmental sounds.
              </p>
            </div>
          </label>
        </div>

        {/* Waveform Visualizer */}
        <div className="bg-slate-950/80 border border-slate-900 p-4 rounded-xl space-y-4 relative overflow-hidden">
          <div className="flex items-center justify-between text-[10px] uppercase font-bold tracking-wider text-slate-500">
            <span>Live Acoustic Protection Beam Visualizer &amp; Phase Modulator</span>
            <span className="text-emerald-400 flex items-center gap-1.5 font-mono animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Targeted Beam Active
            </span>
          </div>

          <div className="h-28 bg-slate-950 rounded border border-slate-900/50 relative flex items-center justify-between px-4 overflow-hidden">
            <div className="flex flex-col items-center gap-1 z-10">
              <User className="w-5 h-5 text-slate-500" />
              <span className="text-[9px] font-semibold text-slate-400 font-sans">Bystander</span>
              <span className="text-[8px] font-mono bg-blue-950 text-blue-400 px-1 rounded border border-blue-900/30">100% Crisp Audio</span>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center relative px-2">
              <div className="w-full relative flex items-center justify-center">
                <svg viewBox="0 0 120 40" className="w-full h-10 overflow-visible text-emerald-400">
                  <path
                    d={(() => {
                      const points: string[] = [];
                      const width = 120;
                      const centerY = 20;
                      const freqFactor = (acousticFrequency / 500) * 2.5;
                      for (let x = 0; x <= width; x += 1.5) {
                        let y = 0;
                        const radians = (x / width) * Math.PI * 2 * freqFactor;
                        if (acousticWaveType === 'sine') y = Math.sin(radians) * 8;
                        else if (acousticWaveType === 'triangle') y = (Math.abs((radians % (Math.PI * 2)) - Math.PI) / Math.PI - 0.5) * 16;
                        else if (acousticWaveType === 'square') y = Math.sin(radians) >= 0 ? 8 : -8;
                        else y = (Math.random() - 0.5) * 14;
                        points.push(`${x},${centerY + y}`);
                      }
                      return `M ${points.join(' L ')}`;
                    })()}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    className={acousticWaveType !== 'noise' ? 'animate-pulse' : ''}
                  />
                </svg>
              </div>
              <span className="text-[8px] text-slate-500 font-mono mt-2 uppercase tracking-widest bg-slate-900/60 px-1.5 py-0.5 rounded border border-slate-800">
                {acousticWaveType.toUpperCase()} MODE: {acousticFrequency}Hz
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 z-10">
              <div className="relative">
                <User className="w-5 h-5 text-emerald-400" />
                <div className="absolute -inset-1 rounded-full border border-emerald-500/30 animate-ping" style={{ animationDuration: '3s' }} />
              </div>
              <span className="text-[9px] font-semibold text-emerald-400 font-sans">You (User)</span>
              <span className="text-[8px] font-mono bg-emerald-950 text-emerald-400 px-1 rounded border border-emerald-900/30 uppercase tracking-wide">
                Blurred Vocal Wave
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 bg-slate-950/40 p-3 rounded-lg border border-slate-900">
            <div className="space-y-1.5">
              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider font-bold">Encrypted Mask Waveform</span>
              <div className="grid grid-cols-4 gap-1">
                {(['sine', 'triangle', 'square', 'noise'] as const).map((wt) => (
                  <button
                    key={wt}
                    type="button"
                    onClick={() => setAcousticWaveType(wt)}
                    className={`py-1 text-[9px] rounded font-mono uppercase font-bold border transition ${
                      acousticWaveType === wt
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {wt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[9px] font-mono text-slate-500 uppercase tracking-wider font-bold">
                <span>Modulation Frequency</span>
                <span className="text-emerald-400">{acousticFrequency} Hz</span>
              </div>
              <input
                type="range"
                min="200"
                max="2200"
                step="50"
                value={acousticFrequency}
                onChange={(e) => setAcousticFrequency(Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer h-1 bg-slate-900 rounded-lg appearance-none"
              />
            </div>
          </div>
        </div>

        {/* Vocal Signature Defense */}
        <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
            <MicOff className="w-4 h-4 text-emerald-400 animate-pulse" />
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Vocal Signature Defense &amp; Machine-Learning Countermeasures
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div
              className={`p-3 rounded-lg border transition-all flex flex-col justify-between gap-2 ${
                state.ultrasonicMicSaturationEnabled
                  ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                  : 'bg-slate-950/20 border-slate-850/80 text-slate-400'
              }`}
            >
              <div className="space-y-1">
                <span className="text-[11px] font-bold block text-white flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Ultrasonic Mic Saturation
                </span>
                <span className="text-[10px] text-slate-400 block leading-normal">
                  Emits a simulated 22kHz–25kHz wave model to reject unauthorized voice transcription.
                </span>
              </div>
              <button
                type="button"
                onClick={() => onChange({ ...state, ultrasonicMicSaturationEnabled: !state.ultrasonicMicSaturationEnabled })}
                className={`w-full py-1 rounded text-[9px] font-bold font-mono uppercase border transition ${
                  state.ultrasonicMicSaturationEnabled
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                {state.ultrasonicMicSaturationEnabled ? 'ACTIVE (Saturating)' : 'STANDBY'}
              </button>
            </div>

            <div
              className={`p-3 rounded-lg border transition-all flex flex-col justify-between gap-2 ${
                state.acousticWatermarkingEnabled
                  ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                  : 'bg-slate-950/20 border-slate-850/80 text-slate-400'
              }`}
            >
              <div className="space-y-1">
                <span className="text-[11px] font-bold block text-white flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Biometric AI Watermarking
                </span>
                <span className="text-[10px] text-slate-400 block leading-normal">
                  Tags audio streams with crawler opt-out metadata to signal AI voice-cloners.
                </span>
              </div>
              <button
                type="button"
                onClick={() => onChange({ ...state, acousticWatermarkingEnabled: !state.acousticWatermarkingEnabled })}
                className={`w-full py-1 rounded text-[9px] font-bold font-mono uppercase border transition ${
                  state.acousticWatermarkingEnabled
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                {state.acousticWatermarkingEnabled ? 'ACTIVE (Watermarked)' : 'STANDBY'}
              </button>
            </div>

            <div
              className={`p-3 rounded-lg border transition-all flex flex-col justify-between gap-2 ${
                state.vocalScramblerEnabled
                  ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                  : 'bg-slate-950/20 border-slate-850/80 text-slate-400'
              }`}
            >
              <div className="space-y-1">
                <span className="text-[11px] font-bold block text-white flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Vocal Resonance Scrambler
                </span>
                <span className="text-[10px] text-slate-400 block leading-normal">
                  Models micro-pitch perturbations that scramble automated speech-to-text biometrics.
                </span>
              </div>
              <button
                type="button"
                onClick={() => onChange({ ...state, vocalScramblerEnabled: !state.vocalScramblerEnabled })}
                className={`w-full py-1 rounded text-[9px] font-bold font-mono uppercase border transition ${
                  state.vocalScramblerEnabled
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                {state.vocalScramblerEnabled ? 'ACTIVE (Scrambling)' : 'STANDBY'}
              </button>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-900 p-3 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="space-y-0.5 text-left">
              <span className="text-[11px] font-bold text-slate-200 block">Biometric Voice Harvester Repelled Test</span>
              <p className="text-[10px] text-slate-500 leading-snug">
                Simulates a nearby smart-assistant attempting to harvest your voice conversation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!state.isBroadcasting) {
                  window.dispatchEvent(
                    new CustomEvent('trigger-test-alert', {
                      detail: {
                        title: 'Signal Offline',
                        body: 'You must activate your Signal Beacon before simulating an active acoustic harvest attempt.',
                        type: 'restricted',
                      },
                    })
                  );
                  return;
                }
                window.dispatchEvent(
                  new CustomEvent('trigger-test-alert', {
                    detail: {
                      title: 'Vocal Ingestion Blocked',
                      body: 'Simulated voice harvesting attempt rejected by acoustic watermark policy.',
                      type: 'success',
                    },
                  })
                );
                onAddLog?.({
                  deviceModel: 'ACOUSTIC_VOICE_HARVESTER',
                  action: 'censored',
                  shieldApplied: 'ACOUSTIC_WATERMARK_INJECT_&_ULTRASONIC_SATURATION',
                  distance: 2.5,
                  rotatedId: 'BLOCKLIST_SIGNAL_DEPLOYED_FOR_VOICE_INGEST',
                });
              }}
              className="px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 hover:border-emerald-500/60 rounded text-xs font-bold text-emerald-400 transition font-mono uppercase tracking-wide cursor-pointer shrink-0"
            >
              ⚡ Simulate Voice Harvest
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
