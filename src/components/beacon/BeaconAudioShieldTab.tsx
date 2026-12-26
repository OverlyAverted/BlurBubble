import { Volume2,Zap } from 'lucide-react';
import { motion } from 'motion/react';
import React,{ useState } from 'react';
import { CitizenState } from '../../types';
import { UltrasonicBeaconDetector } from '../glasses/UltrasonicBeaconDetector';

interface BeaconAudioShieldTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: any) => void;
  onTriggerAlert?: (title: string, body: string, type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning') => void;
}

export const BeaconAudioShieldTab: React.FC<BeaconAudioShieldTabProps> = ({
  state,
  onChange,
  onAddLog,
  onTriggerAlert,
}) => {
  // Audio Shield Tab States
  const [selectedAudioProfileId, setSelectedAudioProfileId] = useState<string>('primary');
  const [testedPhrase, setTestedPhrase] = useState<string>('Stop recording me: law 88 compliance check.');
  const [audioModulator, setAudioModulator] = useState<number>(120);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
    <UltrasonicBeaconDetector
      onEventLogged={(ev) =>
        onAddLog?.({
          level: ev.classification === 'possible_beacon' ? 'warning' : 'info',
          message: `Ultrasonic tone (${(ev.peakFreqHz / 1000).toFixed(2)} kHz, +${ev.snrDb} dB, ${(ev.durationMs / 1000).toFixed(1)}s) — ${ev.classification.replace('_', ' ')}`,
          category: 'acoustic',
        })
      }
    />
    <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md">
      <div className="bg-slate-900 border-b border-slate-850/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer" title="Close" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2">
            Acoustic Shield Console &amp; Profile Matrix
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-emerald-400 font-semibold uppercase tracking-wider">Acoustic Armor Armed</span>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        <div className="bg-gradient-to-r from-emerald-950/20 via-slate-950 to-teal-950/20 border border-emerald-500/20 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <span className="text-[9px] px-2 py-0.5 rounded-full font-bold font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-widest inline-block">
              Acoustic Sensory Refusal Domain
            </span>
            <h4 className="text-sm font-bold text-white font-sans">Multi-Layered Spatial Voice &amp; Mic Refusal System</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Just like visual shields blur facial details and proprietary objects, the <strong>Acoustic Shield Settings</strong> scramble vocal waves, tag voice clip metadata, and block physical microphones. Manage individual audio defense policies for your main voice profile or each paired hardware device.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-slate-900/60 px-3 py-1.5 rounded-lg border border-slate-850 shrink-0">
            <Volume2 className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span className="text-[10px] font-mono text-slate-300 font-bold uppercase">3 Shield Classes</span>
          </div>
        </div>

        <div className="bg-slate-900/40 border border-slate-850 rounded-xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-3">
            <div>
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider font-mono">
                Select Target Profile or Companion Device
              </h4>
              <p className="text-[10px] text-slate-500">Configure independent acoustic properties for this profile</p>
            </div>

            <select
              id="audio-profile-select"
              value={selectedAudioProfileId}
              onChange={(e) => setSelectedAudioProfileId(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-lg p-2 font-mono font-medium focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 max-w-[280px]"
            >
              <option value="primary">👤 Primary User Profile</option>
              {state.registeredEntities.map((ent) => (
                <option key={ent.id} value={ent.id}>
                  {ent.type === 'phone' ? '📱' : '🎒'} {ent.name} ({ent.isActive ? 'ACTIVE' : 'STANDBY'})
                </option>
              ))}
            </select>
          </div>

          {(() => {
            const isPrimary = selectedAudioProfileId === 'primary';
            const entity = !isPrimary ? state.registeredEntities.find((ent) => ent.id === selectedAudioProfileId) : null;

            const scramblerActive = isPrimary ? !!state.vocalScramblerEnabled : !!entity?.vocalScramblerEnabled;
            const watermarkingActive = isPrimary ? !!state.acousticWatermarkingEnabled : !!entity?.acousticWatermarkingEnabled;
            const saturationActive = isPrimary ? !!state.ultrasonicMicSaturationEnabled : !!entity?.ultrasonicMicSaturationEnabled;

            const toggleProperty = (prop: 'vocalScramblerEnabled' | 'acousticWatermarkingEnabled' | 'ultrasonicMicSaturationEnabled') => {
              if (isPrimary) {
                onChange({ ...state, [prop]: !state[prop] });
                if (onTriggerAlert) {
                  onTriggerAlert(
                    'Primary Audio Armor Updated',
                    `Acoustic shield parameter '${prop.replace('Enabled', '').replace(/([A-Z])/g, ' $1')}' has been updated on your primary profile.`,
                    'video_found'
                  );
                }
              } else if (entity) {
                const updatedEntities = state.registeredEntities.map((ent) =>
                  ent.id === entity.id ? { ...ent, [prop]: !ent[prop] } : ent
                );
                onChange({ ...state, registeredEntities: updatedEntities });
                if (onTriggerAlert) {
                  onTriggerAlert(
                    `${entity.name} Parameter Shifted`,
                    `Acoustic shield parameter '${prop.replace('Enabled', '').replace(/([A-Z])/g, ' $1')}' has been toggled to ${!entity[prop] ? 'ACTIVE' : 'STANDBY'} on the device profile.`,
                    'video_found'
                  );
                }
              }
            };

            return (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div
                    className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                      scramblerActive ? 'bg-emerald-950/15 border-emerald-500/40 text-slate-200' : 'bg-slate-950/20 border-slate-850 text-slate-400'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span className={`inline-block w-2 h-2 rounded-full ${scramblerActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                          Vocal Scrambler
                        </span>
                        <span className="text-[9px] font-mono text-slate-500">Audio Blur</span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed">
                        Modulates voice waves using live pseudo-noise carriers. Surrounding bystanders hear you clearly, but smart microphones/analyzers receive chaotic scrambled spectrographs.
                      </p>
                    </div>
                    <button
                      type="button"
                      id={`toggle-vocal-scrambler-${selectedAudioProfileId}`}
                      onClick={() => toggleProperty('vocalScramblerEnabled')}
                      className={`w-full py-2 rounded-lg text-[10px] font-bold font-mono uppercase border transition cursor-pointer ${
                        scramblerActive ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {scramblerActive ? '🔒 SCRAMBLER ACTIVE' : '⚠️ STANDBY'}
                    </button>
                  </div>

                  <div
                    className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                      watermarkingActive ? 'bg-emerald-950/15 border-emerald-500/40 text-slate-200' : 'bg-slate-950/20 border-slate-850 text-slate-400'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span className={`inline-block w-2 h-2 rounded-full ${watermarkingActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                          Acoustic Watermarking
                        </span>
                        <span className="text-[9px] font-mono text-slate-500">Signature Tag</span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed">
                        Embeds sub-audible high-frequency metadata codes directly into your speech wave. Recording systems decode an &ldquo;opt-out&rdquo; flag, forcing compliant bots to purge or skip storing your voice.
                      </p>
                    </div>
                    <button
                      type="button"
                      id={`toggle-watermarking-${selectedAudioProfileId}`}
                      onClick={() => toggleProperty('acousticWatermarkingEnabled')}
                      className={`w-full py-2 rounded-lg text-[10px] font-bold font-mono uppercase border transition cursor-pointer ${
                        watermarkingActive ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {watermarkingActive ? '🔒 WATERMARK ACTIVE' : '⚠️ STANDBY'}
                    </button>
                  </div>

                  <div
                    className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                      saturationActive ? 'bg-emerald-950/15 border-emerald-500/40 text-slate-200' : 'bg-slate-950/20 border-slate-850 text-slate-400'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span className={`inline-block w-2 h-2 rounded-full ${saturationActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                          Ultrasonic Mic Saturation
                        </span>
                        <span className="text-[9px] font-mono text-slate-500">Hardware Block</span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed">
                        Emits micro-vibrational pressure pulses focused in the 22kHz-25kHz spectrum. Overloads adjacent lapel/smart mics to physically block local recordings from gaining legible audio.
                      </p>
                    </div>
                    <button
                      type="button"
                      id={`toggle-saturation-${selectedAudioProfileId}`}
                      onClick={() => toggleProperty('ultrasonicMicSaturationEnabled')}
                      className={`w-full py-2 rounded-lg text-[10px] font-bold font-mono uppercase border transition cursor-pointer ${
                        saturationActive ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {saturationActive ? '🔒 SATURATOR ENFORCED' : '⚠️ STANDBY'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
                  <div className="lg:col-span-2 bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                      <div className="space-y-0.5">
                        <h5 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
                          Live Acoustic Demodulator &amp; Scrambling Waveform
                        </h5>
                        <p className="text-[9px] text-slate-500">
                          Simulating the effect of live audio processing for {isPrimary ? 'Primary Profile' : entity?.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[8px] font-mono px-2 py-0.5 rounded border uppercase tracking-wider ${
                            scramblerActive
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 animate-pulse'
                              : 'bg-slate-900 text-slate-500 border-slate-800'
                          }`}
                        >
                          {scramblerActive ? 'SCRAMBLING ON' : 'RAW STREAM'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[9px] font-mono uppercase text-slate-500 font-bold">Try Spoken Phrases:</span>
                        {[
                          'Initializing BlurBubble spatial envelope.',
                          'Requesting secure biometric exclusion.',
                          'Stop recording me: law 88 compliance check.',
                          'Innocent bystanders remain fully untouched.',
                        ].map((phrase, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setTestedPhrase(phrase);
                              if (onTriggerAlert) {
                                onTriggerAlert(
                                  'Scrambler Audio Analyzed',
                                  `Vocal scrambler processed '${phrase}' through a 2.4kHz acoustic filter. Bystanders hear normal sound, raw recording yields encrypted noise.`,
                                  'video_deleted'
                                );
                              }
                            }}
                            className={`px-2 py-1 text-[8px] font-mono rounded border transition ${
                              testedPhrase === phrase
                                ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-400 font-bold'
                                : 'bg-slate-900/60 border-slate-850 text-slate-400 hover:text-white'
                            }`}
                          >
                            Phrase {idx + 1}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-900/30 p-3 rounded-lg border border-slate-900">
                        <div className="space-y-1">
                          <span className="text-[8px] font-mono uppercase text-slate-500 font-bold block">Spoken (Bystanders Hear)</span>
                          <p className="text-xs text-slate-200 font-medium italic">&ldquo;{testedPhrase}&rdquo;</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[8px] font-mono uppercase text-slate-500 font-bold block">Intercepted (Bots Capture)</span>
                          <p className="text-xs text-emerald-400 font-mono font-bold leading-relaxed tracking-wide">
                            {scramblerActive
                              ? testedPhrase
                                  .split(' ')
                                  .map((w) => w.split('').map(() => '■').join(''))
                                  .join(' ') +
                                ' [X-' +
                                (state.targetedSoundAngle || 45) +
                                ']'
                              : `"${testedPhrase}" [UNPROTECTED]`}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="h-20 flex items-center gap-[3px] px-3.5 bg-slate-950 rounded-xl border border-slate-900 relative overflow-hidden">
                      {Array.from({ length: 55 }).map((_, i) => {
                        let heightFactor = 20;
                        if (scramblerActive) heightFactor += 35;
                        if (watermarkingActive) heightFactor += 12;
                        if (saturationActive) heightFactor += 15;
                        const barHeight = scramblerActive
                          ? `${18 + Math.abs(Math.sin(i * 0.4 + audioModulator / 12)) * heightFactor}%`
                          : `${10 + Math.abs(Math.sin(i * 0.2)) * 18}%`;
                        return (
                          <div
                            key={i}
                            className={`flex-1 rounded-full transition-all duration-300 ${
                              scramblerActive
                                ? 'bg-gradient-to-t from-emerald-600 to-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.3)]'
                                : 'bg-slate-700'
                            }`}
                            style={{ height: barHeight }}
                          />
                        );
                      })}

                      <div className="absolute left-3 top-2 flex items-center gap-1 text-[8px] font-mono text-slate-500 bg-slate-950/90 px-1.5 py-0.5 rounded border border-slate-900">
                        <span>FREQ: {scramblerActive ? `${440 + audioModulator * 12}Hz (Vocal Shift)` : '44.1kHz Bypass'}</span>
                      </div>

                      <div className="absolute right-3 top-2 flex items-center gap-1 text-[8px] font-mono text-slate-500 bg-slate-950/90 px-1.5 py-0.5 rounded border border-slate-900">
                        <span>AMPLITUDE: {scramblerActive ? `${state.targetedSoundIntensity || 75} dB` : 'Ambient'}</span>
                      </div>
                    </div>

                    <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-850 space-y-2">
                      <div className="flex justify-between items-center text-[10px] font-mono">
                        <span className="text-slate-300 font-semibold uppercase">Modulation Carrier Shift</span>
                        <span className="text-emerald-400 font-bold">+{audioModulator} Hz Modulation</span>
                      </div>
                      <input
                        type="range"
                        min="20"
                        max="300"
                        step="10"
                        value={audioModulator}
                        onChange={(e) => setAudioModulator(parseInt(e.target.value, 10))}
                        className="w-full accent-emerald-500 h-1 bg-slate-950 cursor-pointer rounded-full"
                        title="Adjust simulated scramble modulation speed/carrier shift"
                      />
                      <div className="flex justify-between items-center text-[8px] text-slate-500 font-mono">
                        <span>20 Hz (Deep Low-Frequency Scramble)</span>
                        <span>300 Hz (High-Frequency Laser Scatter)</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between space-y-4">
                    <div className="space-y-3.5">
                      <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                        <span className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">Profile Summary</span>
                        <span className="text-[9px] text-slate-500 font-mono">Audit State</span>
                      </div>

                      <div className="space-y-2.5 font-mono text-[10px]">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Target Type:</span>
                          <span className="text-slate-300 uppercase font-bold">{isPrimary ? 'Primary User' : entity?.type}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Device Power:</span>
                          <span className="text-emerald-400 font-bold">{isPrimary ? '100% (Plugged)' : `${entity?.batteryPercent}%`}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Signal Range:</span>
                          <span className="text-slate-300">{state.rangeMeters} Meters</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Visual Censor Style:</span>
                          <span className="text-emerald-400 uppercase font-bold">
                            {isPrimary ? state.privacyLevel.replace('_', ' ') : entity?.privacyLevel.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      <div className="border-t border-slate-900 pt-3 space-y-2">
                        <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest block">Active Defense Logs</span>
                        <div className="bg-slate-900/30 p-2.5 rounded border border-slate-900 text-[8px] font-mono text-slate-400 h-20 overflow-y-auto space-y-1">
                          <div>[00:01:03] PAIRED: {isPrimary ? 'Primary User HUD' : entity?.name} synchronized.</div>
                          {scramblerActive && <div className="text-emerald-400">[00:01:14] BROADCAST: Vocal scrambler carrier shift active.</div>}
                          {watermarkingActive && <div className="text-emerald-400">[00:01:21] WATERMARK: Embedded cryptotags injected.</div>}
                          {saturationActive && <div className="text-rose-400 font-semibold">[00:01:29] MICROPHONE SATURATION: Emitting 22kHz pressure.</div>}
                          {!scramblerActive && !watermarkingActive && !saturationActive && (
                            <div className="text-slate-500">[00:01:00] STANDBY: All acoustic shields disabled.</div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-wider block">Diagnostics Check</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (onTriggerAlert) {
                            onTriggerAlert(
                              'Acoustic Shield Audit Run',
                              `Audio defense diagnostic finished with zero critical failures. Scrambling wave carrier shifted at ${audioModulator}Hz correctly, ultrasonic mic saturation emitter tuned at 22.4kHz, biometric watermark active.`,
                              'video_found'
                            );
                          }
                          if (onAddLog) {
                            onAddLog({
                              deviceModel: isPrimary ? 'PRIMARY_USER_PROFILE' : `DEVICE_${entity?.id}`,
                              action: 'discovered',
                              shieldApplied: scramblerActive ? `ACOUSTIC_SCRAMBLER_MOD_${audioModulator}HZ` : 'ACOUSTIC_STANDBY',
                              distance: isPrimary ? 0 : 1.5,
                              rotatedId: isPrimary ? 'PRIMARY_AUDIT_LOG' : `DEVICE_AUDIT_${entity?.id}`,
                            });
                          }
                        }}
                        className="w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 hover:border-emerald-500/50 rounded-lg text-xs font-bold text-emerald-400 uppercase tracking-wide font-mono transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5 animate-pulse" />
                        Test Acoustic Shielding
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        <div className="space-y-3.5">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider font-mono">
              Acoustic Shield Directories ({state.registeredEntities.length + 1})
            </h4>
            <span className="text-[9px] font-mono text-slate-500">Click a card above to toggle, or select profile here</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div
              className={`p-4 rounded-xl border bg-slate-950/40 space-y-3 transition-all ${
                selectedAudioProfileId === 'primary' ? 'border-emerald-500 bg-slate-950/80 shadow-[0_0_15px_rgba(16,185,129,0.1)]' : 'border-slate-850'
              }`}
            >
              <div className="flex justify-between items-start">
                <div className="flex gap-2.5 items-start">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-sm">👤</div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Primary User Profile</h5>
                    <span className="text-[8px] font-mono text-slate-500">USER PROFILE</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAudioProfileId('primary')}
                  className="text-[9px] font-mono text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded hover:bg-emerald-500/10 transition cursor-pointer"
                >
                  SELECT
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded uppercase ${state.vocalScramblerEnabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-900 text-slate-500'}`}>
                  Scrambler: {state.vocalScramblerEnabled ? 'ON' : 'OFF'}
                </span>
                <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded uppercase ${state.acousticWatermarkingEnabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-900 text-slate-500'}`}>
                  Watermark: {state.acousticWatermarkingEnabled ? 'ON' : 'OFF'}
                </span>
                <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded uppercase ${state.ultrasonicMicSaturationEnabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-900 text-slate-500'}`}>
                  Saturation: {state.ultrasonicMicSaturationEnabled ? 'ON' : 'OFF'}
                </span>
              </div>
            </div>

            {state.registeredEntities.map((ent) => (
              <div
                key={ent.id}
                className={`p-4 rounded-xl border bg-slate-950/40 space-y-3 transition-all ${
                  selectedAudioProfileId === ent.id ? 'border-emerald-500 bg-slate-950/80 shadow-[0_0_15px_rgba(16,185,129,0.1)]' : 'border-slate-850'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex gap-2.5 items-start">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-sm">
                      {ent.type === 'phone' ? '📱' : '🎒'}
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-white truncate max-w-[120px]">{ent.name}</h5>
                      <span className="text-[8px] font-mono text-slate-500 uppercase">{ent.type}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedAudioProfileId(ent.id)}
                    className="text-[9px] font-mono text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded hover:bg-emerald-500/10 transition cursor-pointer"
                  >
                    SELECT
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded uppercase ${ent.vocalScramblerEnabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-900 text-slate-500'}`}>
                    Scrambler: {ent.vocalScramblerEnabled ? 'ON' : 'OFF'}
                  </span>
                  <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded uppercase ${ent.acousticWatermarkingEnabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-900 text-slate-500'}`}>
                    Watermark: {ent.acousticWatermarkingEnabled ? 'ON' : 'OFF'}
                  </span>
                  <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded uppercase ${ent.ultrasonicMicSaturationEnabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-900 text-slate-500'}`}>
                    Saturation: {ent.ultrasonicMicSaturationEnabled ? 'ON' : 'OFF'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </motion.div>
  );
};

export default BeaconAudioShieldTab;
