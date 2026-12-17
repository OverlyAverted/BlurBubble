import React from 'react';
import { motion } from 'motion/react';
import { Cpu, Mic, Radio, Zap } from 'lucide-react';
import { CitizenState } from '../../types';

interface BeaconTargetedTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: any) => void;
  onTriggerAlert?: (title: string, body: string, type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning') => void;
}

export const BeaconTargetedTab: React.FC<BeaconTargetedTabProps> = ({
  state,
  onChange,
  onAddLog,
  onTriggerAlert,
}) => {


  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
    <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md">
      <div className="bg-slate-900 border-b border-slate-850/80 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer" title="Close" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2">
            Targeted Acoustic Defenses &amp; Peripheral Console
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className={`w-2 h-2 rounded-full ${state.targetedPeripheralConnected ? 'bg-emerald-500 animate-ping' : 'bg-amber-500 animate-pulse'}`} />
          <span className={state.targetedPeripheralConnected ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
            {state.targetedPeripheralConnected ? 'COMPANION PAIRED' : 'LOCAL SIMULATOR'}
          </span>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-6 bg-slate-900/10">
        <div className="bg-gradient-to-r from-emerald-950/20 via-slate-950 to-teal-950/20 border border-emerald-500/20 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div className="space-y-1.5 max-w-xl">
            <span className="text-[9px] px-2 py-0.5 rounded-full font-bold font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-widest inline-block">
              Active Paradigm: Targeted Compliance
            </span>
            <h4 className="text-sm font-bold text-white font-sans">
              Selective Opt-Out Shielding vs. Blanket Recording Interference
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              To respect the rights of others, BlurBubble operates strictly as a <strong>targeted privacy defense</strong>. If you are standing next to an innocent friend who is being recorded, <strong>only your face is blurred</strong> and <strong>only your speech is scrambled</strong>. Complying camera systems receive your localized opt-out broadcast and apply surgical masks, keeping bystanders fully visible and clear.
            </p>
          </div>

          <div className="p-3.5 bg-slate-950/80 border border-slate-900 rounded-xl flex flex-col items-center gap-3 shrink-0 w-full md:w-56 text-center">
            <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-wider">Shield Scope Mode</span>

            <div className="grid grid-cols-2 gap-1 w-full p-0.5 bg-slate-900 rounded-lg">
              <button
                type="button"
                onClick={() => onChange({ ...state, targetedShieldingEnabled: true })}
                className={`py-1.5 text-[10px] font-bold rounded-md font-mono transition uppercase ${
                  state.targetedShieldingEnabled !== false ? 'bg-emerald-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                }`}
              >
                Targeted
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...state, targetedShieldingEnabled: false })}
                className={`py-1.5 text-[10px] font-bold rounded-md font-mono transition uppercase ${
                  state.targetedShieldingEnabled === false ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                }`}
              >
                Blanket
              </button>
            </div>

            <span className="text-[9px] text-slate-400 leading-snug">
              {state.targetedShieldingEnabled !== false
                ? '🔒 Protects your profile only. Innocent bystanders are unaffected.'
                : '⚠️ Overrides all nearby fields. Might disrupt normal recordings.'}
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-900 pb-2">
            <Radio className="w-4 h-4 text-emerald-400" />
            <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              Audio Defenses (Equivalent to Visual Blurs)
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                state.vocalScramblerEnabled ? 'bg-emerald-950/10 border-emerald-500/35 text-slate-200' : 'bg-slate-950/20 border-slate-850 text-slate-400'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span className={`inline-block w-2 h-2 rounded-full ${state.vocalScramblerEnabled ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                    Vocal Scrambler
                  </span>
                  <span className="text-[9px] font-mono text-slate-500">Audio Blur</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Applies micro-pitch fluctuation filters to your voice signature. Nearby humans understand you flawlessly, but automated speech-to-text recorders capture scrambled wave data.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChange({ ...state, vocalScramblerEnabled: !state.vocalScramblerEnabled })}
                className={`w-full py-1.5 rounded-lg text-[10px] font-extrabold font-mono uppercase border transition ${
                  state.vocalScramblerEnabled
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 cursor-pointer'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {state.vocalScramblerEnabled ? 'ACTIVE (Scrambling)' : 'STANDBY'}
              </button>
            </div>

            <div
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                state.acousticWatermarkingEnabled ? 'bg-emerald-950/10 border-emerald-500/35 text-slate-200' : 'bg-slate-950/20 border-slate-850 text-slate-400'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span className={`inline-block w-2 h-2 rounded-full ${state.acousticWatermarkingEnabled ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                    Biometric AI Watermark
                  </span>
                  <span className="text-[9px] font-mono text-slate-500">Audio Metadata</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Injects near-ultrasonic cryptographic metadata into your spoken audio, forcing automated scraper bots to trigger reject policies and auto-delete your voice clips.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChange({ ...state, acousticWatermarkingEnabled: !state.acousticWatermarkingEnabled })}
                className={`w-full py-1.5 rounded-lg text-[10px] font-extrabold font-mono uppercase border transition ${
                  state.acousticWatermarkingEnabled
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 cursor-pointer'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {state.acousticWatermarkingEnabled ? 'ACTIVE (Watermarked)' : 'STANDBY'}
              </button>
            </div>

            <div
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                state.ultrasonicMicSaturationEnabled ? 'bg-emerald-950/10 border-emerald-500/35 text-slate-200' : 'bg-slate-950/20 border-slate-850 text-slate-400'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span className={`inline-block w-2 h-2 rounded-full ${state.ultrasonicMicSaturationEnabled ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                    Ultrasonic Mic Saturation
                  </span>
                  <span className="text-[9px] font-mono text-slate-500">Hardware Jam</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Emits safe, inaudible 22kHz pressure waves that physically vibrate the capture mic diaphragm on snooping devices, distorting their records with non-destructive white noise.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChange({ ...state, ultrasonicMicSaturationEnabled: !state.ultrasonicMicSaturationEnabled })}
                className={`w-full py-1.5 rounded-lg text-[10px] font-extrabold font-mono uppercase border transition ${
                  state.ultrasonicMicSaturationEnabled
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 cursor-pointer'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {state.ultrasonicMicSaturationEnabled ? 'ACTIVE (Saturating)' : 'STANDBY'}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
          <div className="lg:col-span-2 bg-slate-950/60 border border-slate-850 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-900 pb-2">
              <div className="space-y-0.5">
                <h5 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
                  Live Acoustic Waveform Spectrograph
                </h5>
                <p className="text-[10px] text-slate-500">
                  Visual proof of targeted voice scrambling vs. bystander audio integrity.
                </p>
              </div>
              <span className="text-[8px] font-mono bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-900/30 uppercase tracking-wider animate-pulse">
                LIVE SPECTRUM MONITOR
              </span>
            </div>

            <div className="space-y-3.5 pt-1">
              <div className="bg-slate-900/40 border border-slate-900 rounded-lg p-3 space-y-2 relative overflow-hidden">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-slate-300 font-bold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Track A: Primary User (Protected Voice)
                  </span>
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider ${
                      state.vocalScramblerEnabled
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {state.vocalScramblerEnabled ? '🔒 Scrambled & Watermarked' : '⚠️ RAW & UNPROTECTED'}
                  </span>
                </div>

                <div className="h-16 flex items-center gap-[3px] px-2 bg-slate-950/80 rounded border border-slate-900/50 relative overflow-hidden">
                  {Array.from({ length: 48 }).map((_, i) => {
                    const activeHeight = state.vocalScramblerEnabled
                      ? `${20 + Math.abs(Math.sin(i * 0.65)) * 55}%`
                      : `${10 + Math.abs(Math.sin(i * 0.25)) * 22}%`;
                    return (
                      <div
                        key={i}
                        className={`flex-1 rounded-full transition-all duration-300 ${
                          state.vocalScramblerEnabled ? 'bg-gradient-to-t from-emerald-600 to-emerald-400' : 'bg-slate-700'
                        }`}
                        style={{ height: activeHeight }}
                      />
                    );
                  })}

                  <div className="absolute right-3 top-2 flex items-center gap-1.5 font-mono text-[8px] text-slate-500 bg-slate-950/90 px-1 rounded border border-slate-900">
                    <span>Mod: {state.targetedSoundAngle || 45}° Beam</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/40 border border-slate-900 rounded-lg p-3 space-y-2 relative overflow-hidden">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-slate-300 font-bold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                    Track B: Adjacent Bystander (Friend&apos;s Voice)
                  </span>
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider ${
                      state.targetedShieldingEnabled !== false
                        ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}
                  >
                    {state.targetedShieldingEnabled !== false ? '🔊 100% Crisp / Clear' : '⚠️ COLLATERAL AUDIO SCRAMBLE'}
                  </span>
                </div>

                <div className="h-16 flex items-center gap-[3px] px-2 bg-slate-950/80 rounded border border-slate-900/50 relative overflow-hidden">
                  {Array.from({ length: 48 }).map((_, i) => {
                    const isScrambled = state.targetedShieldingEnabled === false && state.vocalScramblerEnabled;
                    const activeHeight = isScrambled
                      ? `${20 + Math.abs(Math.sin(i * 0.7)) * 55}%`
                      : `${20 + Math.abs(Math.sin(i * 0.2)) * 28}%`;
                    return (
                      <div
                        key={i}
                        className={`flex-1 rounded-full transition-all duration-300 ${
                          isScrambled ? 'bg-amber-500' : 'bg-cyan-400/80'
                        }`}
                        style={{ height: activeHeight }}
                      />
                    );
                  })}

                  <div className="absolute right-3 top-2 flex items-center gap-1.5 font-mono text-[8px] text-slate-500 bg-slate-950/90 px-1 rounded border border-slate-900">
                    <span>Range: Outside Beam Arc</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 bg-slate-950 p-3.5 border border-slate-900 rounded-xl">
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-slate-300 font-semibold uppercase">Directional Beam Angle</span>
                  <span className="text-emerald-400 font-bold">{state.targetedSoundAngle || 45}° Beam</span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="180"
                  step="5"
                  value={state.targetedSoundAngle || 45}
                  onChange={(e) => onChange({ ...state, targetedSoundAngle: parseInt(e.target.value, 10) })}
                  className="w-full accent-emerald-500 h-1 bg-slate-900 cursor-pointer rounded-full"
                  title="Set the sonic cancellation beam width"
                />
                <p className="text-[8px] text-slate-500 leading-normal">
                  {(state.targetedSoundAngle || 45) <= 45
                    ? 'Extremely focused 15°-45° acoustic laser beam. Shields only you. Zero bystander interference.'
                    : (state.targetedSoundAngle || 45) <= 90
                    ? 'Medium 90° acoustic cone. Protects immediate personal workspace.'
                    : 'Wide 180° blanket wave. Shields entire table area, may affect nearby bystanders.'}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-slate-300 font-semibold uppercase">Ultrasonic Power Level</span>
                  <span className="text-emerald-400 font-bold">{state.targetedSoundIntensity || 75} dB SPL</span>
                </div>
                <input
                  type="range"
                  min="40"
                  max="110"
                  step="5"
                  value={state.targetedSoundIntensity || 75}
                  onChange={(e) => onChange({ ...state, targetedSoundIntensity: parseInt(e.target.value, 10) })}
                  className="w-full accent-emerald-500 h-1 bg-slate-900 cursor-pointer rounded-full"
                  title="Set the ultrasonic emitter volume"
                />
                <p className="text-[8px] text-slate-500 leading-normal">
                  {(state.targetedSoundIntensity || 75) <= 60
                    ? 'Eco mode. Suppresses low-gain lapel recorders up to 1.5 meters.'
                    : (state.targetedSoundIntensity || 75) <= 85
                    ? 'Nominal high-defense setting. Saturates standard smartphone mics up to 3 meters.'
                    : 'Overdrive boost. Safe ultrasonic saturation up to 5 meters against high-gain mic rigs.'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-850 rounded-xl p-4 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex justify-between items-center border-b border-slate-900 pb-2 mb-3">
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
                  BlurBubble Wearable Hardware
                </span>
                <span className="text-[9px] text-slate-500 font-mono">BLE Core</span>
              </div>

              <div className="bg-slate-950 border border-slate-900/60 rounded-xl p-4 flex flex-col items-center justify-center text-center space-y-3 relative overflow-hidden">
                {state.targetedPeripheralConnected && (
                  <div className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none">
                    <span className="animate-ping absolute inline-flex h-20 w-20 rounded-full bg-emerald-500 opacity-5" />
                    <span className="animate-pulse absolute inline-flex h-36 w-36 rounded-full bg-emerald-500 opacity-5" />
                  </div>
                )}

                <div
                  className={`p-4 rounded-2xl border transition-all relative z-10 ${
                    state.targetedPeripheralConnected
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-slate-900 border-slate-850 text-slate-500'
                  }`}
                >
                  <Cpu
                    className={`w-8 h-8 ${state.targetedPeripheralConnected ? 'animate-spin' : ''}`}
                    style={{ animationDuration: '10s' }}
                  />
                </div>

                <div className="space-y-1 relative z-10">
                  <span className="text-xs font-bold block text-white font-mono">
                    {state.targetedPeripheralConnected ? 'BlurBubble Helix Badge v1.0' : 'No Companion Hardware Paired'}
                  </span>
                  <span className="text-[9px] text-slate-400 block font-sans">
                    {state.targetedPeripheralConnected
                      ? 'Paired via Secure Bluetooth-LE mesh. Hardware sound emitters armed.'
                      : 'Using default mobile internal speaker simulation.'}
                  </span>
                </div>

                <div className="w-full relative z-10 pt-1">
                  <button
                    type="button"
                    id="toggle-hardware-pairing-btn"
                    onClick={() => {
                      const isConnected = !state.targetedPeripheralConnected;
                      onChange({ ...state, targetedPeripheralConnected: isConnected });

                      if (onTriggerAlert) {
                        onTriggerAlert(
                          isConnected ? 'Hardware Badge Bonded' : 'Companion Hardware Disconnected',
                          isConnected
                            ? 'BlurBubble Helix Badge successfully paired. Dynamic acoustic directional canceling and ultrasonic emitters are now routed to physical pocket hardware.'
                            : 'Hardware peripheral detached. Reverting acoustic shield emissions to mobile internal speaker array.',
                          isConnected ? 'video_found' : 'video_deleted'
                        );
                      }

                      if (onAddLog) {
                        onAddLog({
                          deviceModel: 'BLURBUBBLE_HARDWARE_PERIPHERAL',
                          action: isConnected ? 'discovered' : 'censored',
                          shieldApplied: isConnected ? 'SECURE_BLE_MESH_ESTABLISHED' : 'BLE_MESH_DISMANTLED_REVERT_TO_INTERNAL',
                          distance: 0,
                          rotatedId: isConnected ? 'HARDWARE_LINKED_SUITE_A2' : 'HARDWARE_UNLINKED',
                        });
                      }
                    }}
                    className={`w-full py-1.5 rounded-lg text-[9px] font-extrabold font-mono uppercase border transition cursor-pointer ${
                      state.targetedPeripheralConnected
                        ? 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/30 text-rose-400'
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                    }`}
                  >
                    {state.targetedPeripheralConnected ? '🔌 DISCONNECT BADGE' : '⚡ PAIR SECURE HELIX BADGE'}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-wider block">Diagnostics</span>
              <button
                type="button"
                id="targeted-acoustics-test-btn"
                onClick={() => {
                  const isTargeted = state.targetedShieldingEnabled !== false;

                  if (onTriggerAlert) {
                    onTriggerAlert(
                      isTargeted ? 'Surgical Privacy Test Passed' : 'Blanket Jammer Test Run',
                      isTargeted
                        ? 'Directional voice cancellation and optical overlays triggered successfully. Primary profile shielded while bystander 1m away remains untouched.'
                        : 'Room-wide blanket jamming wave emitted. All nearby audio and visual capturing elements suppressed in a 5-meter radius.',
                      'video_found'
                    );
                  }

                  if (onAddLog) {
                    onAddLog({
                      deviceModel: 'DIAGNOSTIC_VOICE_ISOLATION',
                      action: 'censored',
                      shieldApplied: isTargeted
                        ? 'TARGETED_ACOUSTIC_MASKING_VERIFIED: user_blurred_friend_clear'
                        : 'BLANKET_ROOM_JAMMING_VERIFIED: all_elements_jammed',
                      distance: 1.2,
                      rotatedId: 'ISOLATION_DIAGNOSTIC_VERIFICATION_COMPLETE',
                    });
                  }
                }}
                className="w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 hover:border-emerald-500/50 rounded-lg text-xs font-bold text-emerald-400 uppercase tracking-wide font-mono transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 animate-pulse" />
                Run Targeted Privacy Test
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </motion.div>
  );
};

export default BeaconTargetedTab;
