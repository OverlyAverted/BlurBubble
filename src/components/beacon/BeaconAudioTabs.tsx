import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Cpu,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import { CitizenState } from '../../types';
import { DEFAULT_AUDIO_INTEGRATIONS, SocialIntegrationItem } from '../../data/privacyBeaconMocks';

export interface AudioTakedownItem {
  id: string;
  platform: string;
  url: string;
  confidenceScore: number;
  status: string;
  timestamp: string;
  matchedSegment: string;
}

interface BeaconAudioTabsProps {
  activeTab: 'targeted' | 'audio_shield' | 'audio_scrub' | 'audio_map';
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  audioTakedowns: AudioTakedownItem[];
  setAudioTakedowns: React.Dispatch<React.SetStateAction<AudioTakedownItem[]>>;
  allowedList: any[];
  setAllowedList: React.Dispatch<React.SetStateAction<any[]>>;
  familyMembers: Array<{
    id: string;
    name: string;
    relation: string;
    deviceName: string;
    status: string;
    battery: number;
  }>;
  onAddLog?: (log: any) => void;
  onTriggerAlert?: (title: string, body: string, type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning') => void;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

export const BeaconAudioTabs: React.FC<BeaconAudioTabsProps> = ({
  activeTab,
  state,
  onChange,
  audioTakedowns,
  setAudioTakedowns,
  allowedList,
  setAllowedList,
  familyMembers,
  onAddLog,
  onTriggerAlert,
  playLocalSoundTest,
}) => {
  // Audio Shield Tab States
  const [selectedAudioProfileId, setSelectedAudioProfileId] = useState<string>('primary');
  const [testedPhrase, setTestedPhrase] = useState<string>('Stop recording me: law 88 compliance check.');
  const [audioModulator, setAudioModulator] = useState<number>(120);

  // Audio Scrub States
  const [newAudioScrubUrl, setNewAudioScrubUrl] = useState('');
  const [newAudioScrubPlatform, setNewAudioScrubPlatform] = useState<
    'spotify' | 'apple_podcasts' | 'soundcloud' | 'audio_archive' | 'audio_database' | 'streaming_index'
  >('spotify');
  const [audioIntegrations, setAudioIntegrations] = useState<SocialIntegrationItem[]>(DEFAULT_AUDIO_INTEGRATIONS);
  const [syncingAudioAppId, setSyncingAudioAppId] = useState<string | null>(null);
  const [isSimulatingAudioUpload, setIsSimulatingAudioUpload] = useState(false);
  const [audioSimulationMsg, setAudioSimulationMsg] = useState('');
  const [isScanningAudioCrawler, setIsScanningAudioCrawler] = useState(false);
  const [isAutoAudioSweeping, setIsAutoAudioSweeping] = useState(true);
  const [audioSweepIntensity, setAudioSweepIntensity] = useState<'weekly' | 'daily' | 'realtime'>('daily');
  const [audioUploadLogs, setAudioUploadLogs] = useState<string[]>([]);
  const [isSimulatingAudioAllowedUpload, setIsSimulatingAudioAllowedUpload] = useState(false);

  // Acoustic Map & Heat States
  const [acousticLocation, setAcousticLocation] = useState<'dining' | 'classroom' | 'city_square' | 'cafe_inside'>('dining');
  const [acousticInterference, setAcousticInterference] = useState<'none' | 'wind' | 'wall' | 'ac_hum'>('none');
  const [acousticPinging, setAcousticPinging] = useState(false);
  const [acousticMapFrequency, setAcousticMapFrequency] = useState<number>(23.2);
  const [acousticLogs, setAcousticLogs] = useState<string[]>([
    'System Initialized: Acoustic Propagation Scanner active.',
    'Beacon Mode: Active Vocal Scrambler on channel A.',
  ]);
  const [selectedAcousticThreat, setSelectedAcousticThreat] = useState<string | null>(null);

  const toggleAudioApp = (id: string) => {
    setAudioIntegrations((prev) =>
      prev.map((app) => {
        if (app.id === id) {
          const nextEnabled = !app.enabled;
          return {
            ...app,
            enabled: nextEnabled,
            status: nextEnabled ? 'connected' : 'disconnected',
            handshakeLog: nextEnabled
              ? 'Re-enabled. Secure audio API token validated.'
              : 'Integration disabled by user choice. Platform sync paused.',
          };
        }
        return app;
      })
    );
  };

  const triggerAudioHandshake = (id: string) => {
    setSyncingAudioAppId(id);
    setAudioIntegrations((prev) =>
      prev.map((app) =>
        app.id === id ? { ...app, status: 'handshake', handshakeLog: 'Initiating fresh OAuth voice handshake protocol...' } : app
      )
    );

    setTimeout(() => {
      setAudioIntegrations((prev) =>
        prev.map((app) =>
          app.id === id
            ? {
                ...app,
                status: 'connected',
                handshakeLog: 'Handshake successful. Verified 256-bit SHA acoustic template sync.',
                lastChecked: 'Just Now',
              }
            : app
        )
      );
      setSyncingAudioAppId(null);
    }, 1500);
  };

  const simulateAudioUploadDetection = () => {
    const activePlatforms = audioIntegrations.filter((app) => app.enabled);
    if (activePlatforms.length === 0) {
      setAudioSimulationMsg(
        '❌ Error: All audio API connections are disabled. Enable at least one platform to simulate automatic scanning.'
      );
      return;
    }

    setIsSimulatingAudioUpload(true);
    setAudioSimulationMsg('Uploading mock audio stream containing registered voice print to active platforms...');

    setTimeout(() => {
      const randomApp = activePlatforms[Math.floor(Math.random() * activePlatforms.length)];

      const mockUrls: Record<string, string> = {
        spotify: 'https://open.spotify.com/episode/' + Math.random().toString(36).substr(2, 8),
        apple_podcasts: 'https://podcasts.apple.com/us/podcast/id' + Math.floor(Math.random() * 900000000 + 100000000),
        soundcloud: 'https://soundcloud.com/user-' + Math.floor(Math.random() * 1000000) + '/track',
        audio_database: 'https://audiodb.org/files/leak_' + Math.floor(Math.random() * 10000) + '.wav',
        streaming_index: 'https://audiostream-index.net/stream/capture_' + Math.floor(Math.random() * 10000),
      };

      const targetUrl = mockUrls[randomApp.id] || 'https://open.spotify.com/episode/generic_scrub';

      const randomMin = Math.floor(Math.random() * 20);
      const randomSecStart = Math.floor(Math.random() * 45);
      const startStr = `${String(randomMin).padStart(2, '0')}:${String(randomSecStart).padStart(2, '0')}`;
      const endStr = `${String(randomMin).padStart(2, '0')}:${String(randomSecStart + 15).padStart(2, '0')}`;

      const newRecord: AudioTakedownItem = {
        id: 'at-' + Date.now(),
        platform: randomApp.id,
        url: targetUrl,
        confidenceScore: parseFloat((0.87 + Math.random() * 0.12).toFixed(2)),
        status: 'detected',
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
        matchedSegment: `${startStr} - ${endStr}`,
      };

      setAudioTakedowns((prev) => [newRecord, ...prev]);

      if (onAddLog) {
        onAddLog({
          id: 'log-audio-' + Date.now(),
          timestamp: new Date().toLocaleTimeString(),
          deviceModel: `${randomApp.name}`,
          action: 'discovered',
          shieldApplied: 'ACOUSTIC WATERMARK / SCRAMBLER',
          distance: 0,
          rotatedId: 'AUDIO_' + Math.random().toString(36).substring(2, 8).toUpperCase(),
        });
      }

      if (onTriggerAlert) {
        onTriggerAlert(
          'Unconsented Vocal Recording Found',
          `Acoustic crawler detected your voice template on ${randomApp.name}. Takedown requested.`,
          'video_found'
        );
      }

      setAudioSimulationMsg(
        `✅ Voice Print Flagged! ${randomApp.name} detected your acoustic fingerprint hash in a newly parsed audio stream. The API immediately logged it and dispatched a dynamic scrambling request!`
      );
      setIsSimulatingAudioUpload(false);
    }, 2000);
  };

  return (
    <>
      {/* Tab: Targeted Sound & Peripheral Console */}
      {activeTab === 'targeted' && (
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
      )}

      {/* Tab: Audio Shield Settings */}
      {activeTab === 'audio_shield' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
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
      )}

      {/* Tab: Retroactive Voice-Scrub & Cloud Mute */}
      {activeTab === 'audio_scrub' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-blue-400 font-semibold text-sm">
              <Mic className="w-4 h-4 text-blue-400 animate-pulse" />
              Request Voice Scrub &amp; Mute Online
            </div>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              What happens if someone already uploaded a voice recording or podcast of you without permission? Our online audio scanner will sweep popular digital streaming directories (like Spotify, Apple Podcasts, SoundCloud) and request they automatically scrub or mute your vocal fingerprint in their files without needing to delete the entire clip.
            </p>
            <div className="pt-2 text-[10px] text-slate-500 font-sans flex flex-wrap gap-2">
              <span className="text-emerald-400 font-semibold">✓ Complies with global privacy laws</span>
              <span>•</span>
              <span className="text-emerald-400 font-semibold">✓ Voice Print Opt-Out Protocol Ready</span>
              <span>•</span>
              <span className="text-emerald-400 font-semibold">✓ Right to Silence Compliant</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl text-center space-y-1">
              <span className="text-[9px] text-slate-500 font-sans uppercase">Scanned Audio Feeds</span>
              <span className="text-base font-bold text-white block font-sans">84,210 hrs</span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl text-center space-y-1">
              <span className="text-[9px] text-slate-500 font-sans uppercase">Supported Platforms</span>
              <span className="text-base font-bold text-blue-400 block font-sans">4 Connected APIs</span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl text-center space-y-1">
              <span className="text-[9px] text-slate-500 font-sans uppercase">Sent Requests</span>
              <span className="text-base font-bold text-amber-400 block font-sans">
                {audioTakedowns.filter((t) => t.status === 'dispatched' || t.status === 'scrub_success').length} Requests
              </span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl text-center space-y-1">
              <span className="text-[9px] text-slate-500 font-sans uppercase">Clips Scrubbed</span>
              <span className="text-base font-bold text-emerald-400 block font-sans">
                {audioTakedowns.filter((t) => t.status === 'scrub_success').length} Muted
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-white block font-sans">Continuous Audio Sweep</span>
                    <span className="text-[10px] text-slate-500 block">Autonomously crawl podcasts for vocal matches</span>
                  </div>
                  <button
                    id="toggle-auto-audio-sweep-btn"
                    type="button"
                    onClick={() => setIsAutoAudioSweeping((prev) => !prev)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      isAutoAudioSweeping ? 'bg-blue-500' : 'bg-slate-800'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        isAutoAudioSweeping ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {isAutoAudioSweeping && (
                  <div className="space-y-2">
                    <label className="block text-[10px] text-slate-500 uppercase font-bold">Sweep Intensity &amp; Frequency</label>
                    <div className="grid grid-cols-3 gap-1.5 bg-slate-900/60 p-1 rounded-lg border border-slate-850">
                      {(['weekly', 'daily', 'realtime'] as const).map((intensity) => (
                        <button
                          key={intensity}
                          id={`audio-sweep-intensity-${intensity}`}
                          type="button"
                          onClick={() => setAudioSweepIntensity(intensity)}
                          className={`text-[9px] uppercase font-mono font-bold py-1 px-2 rounded-md transition ${
                            audioSweepIntensity === intensity
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                              : 'text-slate-500 hover:text-slate-300 border border-transparent'
                          }`}
                        >
                          {intensity}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-4">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-white block">Connected Podcast &amp; Audio Directories</span>
                  <span className="text-[10px] text-slate-500 block">Secure OAuth integrations for matching acoustic hashes</span>
                </div>

                <div className="space-y-3">
                  {audioIntegrations.map((app) => {
                    const isSyncing = syncingAudioAppId === app.id;
                    return (
                      <div key={app.id} className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-base">{app.icon}</span>
                            <div>
                              <span className="font-bold text-white block text-[11px]">{app.name}</span>
                              <span className="text-[9px] text-slate-500 font-mono">
                                API Version: {app.apiVersion} • Checked: {app.lastChecked}
                              </span>
                            </div>
                          </div>

                          <button
                            id={`toggle-audio-app-btn-${app.id}`}
                            type="button"
                            onClick={() => toggleAudioApp(app.id)}
                            className={`relative inline-flex h-4.5 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                              app.enabled ? 'bg-blue-500' : 'bg-slate-800'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                                app.enabled ? 'translate-x-3.5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        {app.enabled && (
                          <div className="pt-1.5 flex flex-col gap-1.5 border-t border-slate-850/60 font-mono text-[9.5px]">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500">Sync Status:</span>
                              <span
                                className={`font-bold uppercase ${
                                  app.status === 'connected'
                                    ? 'text-emerald-400'
                                    : app.status === 'handshake'
                                    ? 'text-blue-400 animate-pulse'
                                    : 'text-rose-400'
                                }`}
                              >
                                {app.status}
                              </span>
                            </div>
                            <p className="text-slate-400 bg-slate-950 p-1.5 rounded border border-slate-900 leading-relaxed text-[9px]">
                              {app.handshakeLog}
                            </p>
                            <button
                              id={`handshake-audio-app-btn-${app.id}`}
                              type="button"
                              disabled={isSyncing}
                              onClick={() => triggerAudioHandshake(app.id)}
                              className="w-full bg-slate-850 hover:bg-slate-800 border border-slate-700 hover:border-slate-600 text-[9px] font-bold text-slate-300 py-1 rounded transition flex items-center justify-center gap-1"
                            >
                              {isSyncing ? (
                                <>
                                  <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                                  Syncing Voice Hashes...
                                </>
                              ) : (
                                'Trigger Secure OAuth Handshake'
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-4">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-white block flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
                    Voice Whitelist &amp; Priority Validator
                  </span>
                  <span className="text-[10px] text-slate-500 block">Evaluate whitelist versus priority protection rules</span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Trigger mock podcast/audio events to simulate how the privacy engine evaluates whitelisted channels (e.g. your approved family podcast) against active defensive shield parameters.
                </p>

                <div className="flex flex-col gap-2">
                  <button
                    id="audio-sandbox-family-btn"
                    type="button"
                    onClick={() => {
                      setIsSimulatingAudioAllowedUpload(true);
                      setAudioUploadLogs(["[SCANNING] Spotify API detected upload 'Weekly Family Circle Ep 12' by @family_vlogs..."]);

                      setTimeout(() => {
                        setAudioUploadLogs((prev) => [...prev, "[AI MATCH] Voice print acoustic matching: 'Primary User' matched at 98.7% confidence."]);
                      }, 400);

                      setTimeout(() => {
                        setAudioUploadLogs((prev) => [...prev, "[CHECK] Querying family whitelist database... Found! '@family_vlogs' is whitelisted."]);
                      }, 800);

                      setTimeout(() => {
                        const matchedItem = allowedList.find((a: any) => a.identifier === '@family_vlogs');
                        if (matchedItem) {
                          const logsToAdd: string[] = ["[CHECK] Evaluating Smart Exception parameters for '@family_vlogs':"];
                          if (matchedItem.timeConstraintEnabled) {
                            const simulatedHour = 20;
                            const [startH] = (matchedItem.timeStart || '09:00').split(':').map(Number);
                            const [endH] = (matchedItem.timeEnd || '17:00').split(':').map(Number);
                            logsToAdd.push(
                              `  -> [TIME CONSTRAINT] Enabled. Simulated Upload Time: 20:00 (8:00 PM). Target Window: ${matchedItem.timeStart} - ${matchedItem.timeEnd}.`
                            );
                            if (simulatedHour < startH || simulatedHour > endH) {
                              logsToAdd.push(`     ⚠️ TIME WINDOW VIOLATION: Audio upload occurred outside permitted hours!`);
                            } else {
                              logsToAdd.push(`     ✅ TIME WINDOW SATISFIED: Audio upload is within permitted daytime.`);
                            }
                          } else {
                            logsToAdd.push('  -> [TIME CONSTRAINT] Disabled. No temporal guardrails active.');
                          }

                          if (matchedItem.identityConstraintEnabled) {
                            const targetMember = familyMembers.find((f) => f.id === matchedItem.allowedIdentityId) || familyMembers[0];
                            logsToAdd.push(
                              `  -> [IDENTITY VERIFICATION] Enabled. Checking cryptographically paired device belonging to: ${targetMember.name} (${targetMember.relation}).`
                            );
                            if (targetMember.status === 'synchronized') {
                              logsToAdd.push(
                                `     ✅ CRYPTOGRAPHIC SHAKEHAND: Active secure BLE beacon detected from ${targetMember.deviceName}. Signature authentic.`
                              );
                            } else {
                              logsToAdd.push(`     ⚠️ IDENTITY VERIFICATION FAULT: Paired beacon is offline or out of range!`);
                            }
                          } else {
                            logsToAdd.push('  -> [IDENTITY VERIFICATION] Disabled. Skipping target beacon check.');
                          }
                          setAudioUploadLogs((prev) => [...prev, ...logsToAdd]);
                        }
                      }, 1200);

                      setTimeout(() => {
                        let finalVerdict = '';
                        if (state.overrideActive) {
                          finalVerdict = '[VERDICT] ❌ BLOCKED BY OVERRIDE: A judicial override/warrant is active. Whitelist bypassed. Voice print redacted!';
                        } else if (state.privacyLevel === 'strict_blur') {
                          finalVerdict = '[VERDICT] 🛑 BLOCKED BY USER MODE: Strict Mode is active. Exemption suspended. Acoustic scrambler injected!';
                        } else {
                          const matchedItem = allowedList.find((a: any) => a.identifier === '@family_vlogs');
                          let blockReason = '';
                          if (matchedItem) {
                            if (matchedItem.timeConstraintEnabled) {
                              const simulatedHour = 20;
                              const [startH] = (matchedItem.timeStart || '09:00').split(':').map(Number);
                              const [endH] = (matchedItem.timeEnd || '17:00').split(':').map(Number);
                              if (simulatedHour < startH || simulatedHour > endH) {
                                blockReason = `Upload occurred outside the safe window (${matchedItem.timeStart} to ${matchedItem.timeEnd}).`;
                              }
                            }
                            if (!blockReason && matchedItem.identityConstraintEnabled) {
                              const targetMember = familyMembers.find((f) => f.id === matchedItem.allowedIdentityId) || familyMembers[0];
                              if (targetMember.status !== 'synchronized') {
                                blockReason = `Secure BLE beacon signature from ${targetMember.name} is offline.`;
                              }
                            }
                          }

                          if (blockReason) {
                            finalVerdict = `[VERDICT-BLOCKED] 🛡️ BLOCKED BY SMART CONSTRAINT: ${blockReason} Dynamic audio-scrambling applied to segment!`;
                          } else {
                            finalVerdict = '[VERDICT-ALLOWED] ✅ PASSED: Channel is verified and smart constraints are satisfied. Your voice print remains unmuted in this file.';
                          }
                        }
                        setAudioUploadLogs((prev) => [...prev, finalVerdict]);
                        setIsSimulatingAudioAllowedUpload(false);
                      }, 2200);
                    }}
                    disabled={isSimulatingAudioAllowedUpload}
                    className="bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition text-center"
                  >
                    {isSimulatingAudioAllowedUpload ? 'Analyzing Audio Rules...' : "Simulate 'Dad' Uploading Family Podcast Episode"}
                  </button>

                  <button
                    id="audio-sandbox-stranger-btn"
                    type="button"
                    onClick={() => {
                      setIsSimulatingAudioAllowedUpload(true);
                      setAudioUploadLogs(['[SCANNING] SoundCloud stream detected upload by @stranger_host...']);

                      setTimeout(() => {
                        setAudioUploadLogs((prev) => [...prev, "[AI MATCH] Voice print acoustic matching: 'Primary User' matched at 99.4% confidence."]);
                      }, 500);

                      setTimeout(() => {
                        setAudioUploadLogs((prev) => [...prev, "[CHECK] Querying family whitelist... Not Found! '@stranger_host' is not whitelisted."]);
                      }, 1000);

                      setTimeout(() => {
                        setAudioUploadLogs((prev) => [
                          ...prev,
                          '[VERDICT-BLOCKED] 🚨 ENFORCED: Non-whitelisted audio. Automated compliance muting dispatched to SoundCloud CDN API.',
                        ]);
                        setIsSimulatingAudioAllowedUpload(false);
                      }, 1800);
                    }}
                    disabled={isSimulatingAudioAllowedUpload}
                    className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-2 rounded-lg text-xs transition text-center"
                  >
                    {isSimulatingAudioAllowedUpload ? 'Analyzing Audio Rules...' : "Simulate 'Stranger' Uploading Street Interview Clip"}
                  </button>
                </div>

                {audioUploadLogs.length > 0 && (
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-900 font-mono text-[9.5px] text-slate-300 space-y-1">
                    {audioUploadLogs.map((log, idx) => (
                      <div key={idx} className={log.includes('PASSED') ? 'text-emerald-400 font-bold' : log.includes('BLOCKED') ? 'text-red-400 font-bold' : 'text-slate-300'}>
                        {log}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4">
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="flex-1">
                    <label className="block text-[10px] text-slate-500 uppercase font-bold mb-1">Target Podcast/Audio URL</label>
                    <div className="relative">
                      <input
                        id="scrub-audio-url-input"
                        type="text"
                        placeholder="e.g. https://open.spotify.com/episode/..."
                        value={newAudioScrubUrl}
                        onChange={(e) => setNewAudioScrubUrl(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 font-sans"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                    </div>
                  </div>

                  <div className="w-full md:w-44">
                    <label className="block text-[10px] text-slate-500 uppercase font-bold mb-1">Audio Source</label>
                    <select
                      id="scrub-audio-platform-select"
                      value={newAudioScrubPlatform}
                      onChange={(e: any) => setNewAudioScrubPlatform(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
                    >
                      <option value="spotify">🎙️ Spotify Episode</option>
                      <option value="apple_podcasts">🎧 Apple Podcast</option>
                      <option value="soundcloud">🔊 SoundCloud Track</option>
                      <option value="audio_database">🗄️ Public Audio Database</option>
                      <option value="streaming_index">📈 Public Streaming Index</option>
                      <option value="audio_archive">🌐 General Audio Archive</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    id="trigger-audio-url-scan-btn"
                    type="button"
                    onClick={() => {
                      if (!newAudioScrubUrl.trim()) return;
                      const newRec: AudioTakedownItem = {
                        id: 'at-' + Date.now(),
                        platform: newAudioScrubPlatform,
                        url: newAudioScrubUrl,
                        confidenceScore: 0.86 + Math.random() * 0.13,
                        status: 'detected',
                        timestamp: 'Just Now',
                        matchedSegment: '01:05 - 01:25',
                      };
                      setAudioTakedowns((prev) => [newRec, ...prev]);

                      if (onAddLog) {
                        onAddLog({
                          id: 'log-audio-manual-' + Date.now(),
                          timestamp: new Date().toLocaleTimeString(),
                          deviceModel: `${newAudioScrubPlatform.toUpperCase().replace('_', ' ')} Scan`,
                          action: 'discovered',
                          shieldApplied: 'MANUAL RE-SCAN WATERMARK_DETECTION',
                          distance: 0,
                          rotatedId: 'AUDIO_' + Math.random().toString(36).substring(2, 8).toUpperCase(),
                        });
                      }

                      if (onTriggerAlert) {
                        onTriggerAlert(
                          'Voice Match Discovered',
                          `Manual scan located a voice print matching your template at ${newAudioScrubUrl}. Takedown requested.`,
                          'video_found'
                        );
                      }

                      setNewAudioScrubUrl('');
                    }}
                    className="flex-1 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 font-bold text-xs py-2 rounded-lg transition"
                  >
                    Scan Specific Audio URL
                  </button>

                  <button
                    id="trigger-global-audio-scan-btn"
                    type="button"
                    disabled={isScanningAudioCrawler}
                    onClick={() => {
                      setIsScanningAudioCrawler(true);
                      setTimeout(() => {
                        setIsScanningAudioCrawler(false);
                        const randomAudios = [
                          { platform: 'spotify', url: 'https://open.spotify.com/episode/podcast_guest_' + Math.floor(Math.random() * 1000) },
                          { platform: 'apple_podcasts', url: 'https://podcasts.apple.com/us/podcast/id' + Math.floor(Math.random() * 100000) },
                          { platform: 'soundcloud', url: 'https://soundcloud.com/user-' + Math.floor(Math.random() * 1000) + '/track' },
                          { platform: 'audio_database', url: 'https://audiodb.org/files/leak_' + Math.floor(Math.random() * 10000) + '.wav' },
                          { platform: 'streaming_index', url: 'https://audiostream-index.net/stream/capture_' + Math.floor(Math.random() * 10000) },
                        ];
                        const choice = randomAudios[Math.floor(Math.random() * randomAudios.length)];
                        const randomMin = Math.floor(Math.random() * 15);
                        const randomSec = Math.floor(Math.random() * 45);
                        const newRec: AudioTakedownItem = {
                          id: 'at-' + Date.now(),
                          platform: choice.platform,
                          url: choice.url,
                          confidenceScore: 0.9 + Math.random() * 0.08,
                          status: 'detected',
                          timestamp: 'Just Now',
                          matchedSegment: `${String(randomMin).padStart(2, '0')}:${String(randomSec).padStart(2, '0')} - ${String(randomMin).padStart(2, '0')}:${String(randomSec + 20).padStart(2, '0')}`,
                        };
                        setAudioTakedowns((prev) => [newRec, ...prev]);

                        if (onAddLog) {
                          onAddLog({
                            id: 'log-audio-sweep-' + Date.now(),
                            timestamp: new Date().toLocaleTimeString(),
                            deviceModel: `${choice.platform.toUpperCase().replace('_', ' ')} Crawler`,
                            action: 'discovered',
                            shieldApplied: 'ACOUSTIC WATERMARK / SCRAMBLER',
                            distance: 0,
                            rotatedId: 'AUDIO_' + Math.random().toString(36).substring(2, 8).toUpperCase(),
                          });
                        }

                        if (onTriggerAlert) {
                          onTriggerAlert(
                            'Voice Match Discovered',
                            `Global audio crawler detected an unauthorized voice recording on ${choice.platform.toUpperCase().replace('_', ' ')}. Masking applied.`,
                            'video_found'
                          );
                        }
                      }, 2000);
                    }}
                    className="flex-1 bg-slate-850 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-2 transition disabled:opacity-50"
                  >
                    {isScanningAudioCrawler ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Sweeping Web Audio Feeds...
                      </>
                    ) : (
                      <>
                        <Search className="w-3.5 h-3.5" />
                        Trigger Global Web Sweep
                      </>
                    )}
                  </button>
                </div>

                {isScanningAudioCrawler && (
                  <div className="space-y-1 bg-slate-950 p-2.5 rounded-lg border border-slate-900">
                    <div className="w-full bg-slate-850 rounded-full h-1 overflow-hidden">
                      <motion.div className="bg-blue-400 h-full" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 2 }} />
                    </div>
                    <span className="text-[9px] text-blue-400 font-mono block text-center animate-pulse">
                      ACOUSTIC ANALYSIS IN PROGRESS • MATCHING HARMONIC SPECTRAL KEYPRINTS
                    </span>
                  </div>
                )}
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-white block">Simulate Dynamic Audio Upload Detection</span>
                  <span className="text-[10px] text-slate-500 block">Trigger a mock upload to see the audio crawler act in real time</span>
                </div>

                <button
                  id="simulate-audio-upload-btn"
                  type="button"
                  disabled={isSimulatingAudioUpload}
                  onClick={simulateAudioUploadDetection}
                  className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-bold py-2 rounded-lg text-xs transition"
                >
                  {isSimulatingAudioUpload ? 'Simulating Upload...' : 'Simulate Unauthorized Voice Print Upload'}
                </button>

                {audioSimulationMsg && (
                  <div className="bg-slate-900 p-2.5 rounded border border-slate-800 text-[10px] font-mono text-emerald-400">
                    {audioSimulationMsg}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                  Acoustic Scan Results &amp; Actionable Takedowns ({audioTakedowns.length})
                </span>

                <div className="space-y-3.5">
                  {audioTakedowns.map((tk) => {
                    const waveBars = [15, 28, 42, 20, 10, 18, 35, 52, 40, 25, 30, 48, 60, 45, 20, 32, 40, 15, 25, 38, 50, 30, 12, 18, 26, 42, 35, 10, 22, 30, 45, 15];
                    return (
                      <div key={tk.id} className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-4 text-xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-base">
                              {tk.platform === 'spotify'
                                ? '🎙️'
                                : tk.platform === 'apple_podcasts'
                                ? '🎧'
                                : tk.platform === 'soundcloud'
                                ? '🔊'
                                : tk.platform === 'audio_database'
                                ? '🗄️'
                                : tk.platform === 'streaming_index'
                                ? '📈'
                                : '🌐'}
                            </span>
                            <div>
                              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">
                                {tk.platform.replace('_', ' ')} Match
                              </span>
                              <a
                                href={tk.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-white hover:text-blue-400 hover:underline block truncate font-mono text-[10px] max-w-[180px] sm:max-w-[320px]"
                              >
                                {tk.url}
                              </a>
                            </div>
                          </div>
                          <span
                            className={`text-[8px] px-2 py-0.5 rounded-full uppercase font-bold border ${
                              tk.status === 'scrub_success'
                                ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/20'
                                : tk.status === 'dispatched'
                                ? 'bg-blue-950/60 text-blue-400 border-blue-500/20 animate-pulse'
                                : 'bg-amber-950/60 text-amber-400 border-amber-500/20'
                            }`}
                          >
                            {tk.status === 'scrub_success' ? 'Acoustically Muted' : tk.status === 'dispatched' ? 'Scrubbing Queue' : 'Voice Matched'}
                          </span>
                        </div>

                        <div className="p-3 bg-slate-950 border border-slate-900/60 rounded-lg space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] text-slate-400 font-mono">
                              Matched segment: <strong className="text-white">{tk.matchedSegment}</strong>
                            </span>
                            <span className="text-[9px] text-slate-500 font-mono">Confidence: {(tk.confidenceScore * 100).toFixed(1)}%</span>
                          </div>

                          <div className="h-16 flex items-center justify-between gap-[2px] bg-slate-900/40 p-2 rounded border border-slate-850">
                            {waveBars.map((height, barIdx) => {
                              const isMatchedSegment = barIdx >= 11 && barIdx <= 19;
                              let colorClass = 'bg-slate-700';
                              let barHeight = height;

                              if (isMatchedSegment) {
                                if (tk.status === 'scrub_success') {
                                  colorClass = 'bg-emerald-500/40 border border-dashed border-emerald-500/20';
                                  barHeight = 4;
                                } else if (tk.status === 'dispatched') {
                                  colorClass = 'bg-blue-500 animate-pulse';
                                } else {
                                  colorClass = 'bg-amber-500';
                                }
                              }

                              return <div key={barIdx} className={`flex-1 rounded-full transition-all duration-300 ${colorClass}`} style={{ height: `${barHeight}%` }} />;
                            })}
                          </div>

                          <div className="flex items-center justify-between text-[8px] font-mono text-slate-500">
                            <span>00:00</span>
                            {tk.status === 'scrub_success' ? (
                              <span className="text-emerald-400 font-bold flex items-center gap-1">
                                <MicOff className="w-2.5 h-2.5" />
                                VOICE SCRUBBED &amp; ZEROED OUT BY AUTOMATED COMPLIANCE ORDER
                              </span>
                            ) : (
                              <span>Segment: {tk.matchedSegment}</span>
                            )}
                            <span>30:00</span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2 justify-between items-center bg-slate-900/30 p-2.5 rounded-lg border border-slate-850">
                          <div className="flex items-center gap-1.5">
                            <button
                              id={`audio-dispatch-btn-${tk.id}`}
                              type="button"
                              disabled={tk.status !== 'detected'}
                              onClick={() => {
                                setAudioTakedowns((prev) => prev.map((t) => (t.id === tk.id ? { ...t, status: 'dispatched' } : t)));
                                setTimeout(() => {
                                  setAudioTakedowns((prev) => prev.map((t) => (t.id === tk.id ? { ...t, status: 'scrub_success' } : t)));
                                }, 2500);
                              }}
                              className={`px-3 py-1.5 rounded-lg font-bold text-[10px] transition ${
                                tk.status === 'detected' ? 'bg-amber-500 text-slate-950 hover:bg-amber-600' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {tk.status === 'detected' ? 'Dispatch Mute Notice' : tk.status === 'dispatched' ? 'Order Processing...' : 'Acoustically Enforced'}
                            </button>

                            <button
                              id={`audio-whitelist-btn-${tk.id}`}
                              type="button"
                              onClick={() => {
                                const mockIdent = tk.url.includes('spotify') ? '@spotify_podcast' : '@audio_feed';
                                const newItem = {
                                  id: 'al-' + Date.now(),
                                  name: tk.platform.toUpperCase() + ' Host Exception',
                                  identifier: mockIdent,
                                  active: true,
                                  timeConstraintEnabled: false,
                                  timeStart: '09:00',
                                  timeEnd: '17:00',
                                  identityConstraintEnabled: false,
                                  allowedIdentityId: 'fam-1',
                                };
                                setAllowedList((prev) => [...prev, newItem]);
                                setAudioTakedowns((prev) => prev.filter((t) => t.id !== tk.id));
                              }}
                              className="px-3 py-1.5 rounded-lg bg-slate-850 hover:bg-slate-800 border border-slate-700 text-white font-bold text-[10px] transition"
                            >
                              Whitelist Host
                            </button>
                          </div>

                          <span className="text-[10px] text-slate-500 font-mono">Matched: {tk.timestamp}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Tab: Audio Map & Heat */}
      {activeTab === 'audio_map' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-slate-900 pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-400 font-semibold text-sm font-mono">
                  <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                  Acoustic Mapping &amp; Saturation Heatmap
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-sans max-w-3xl">
                  Visualize localized acoustic blind spots, sound shadow zones, and saturation coverage circles of your ultrasonic shielding. See how walls, ambient wind, and heavy background noises limit high-frequency deflection boundaries.
                </p>
              </div>
              <div className="pt-1 text-[10px] text-slate-500 font-sans flex flex-wrap gap-2">
                <span className="text-emerald-400 font-semibold">✓ OSHA Safety Compliant</span>
                <span>•</span>
                <span className="text-emerald-400 font-semibold">✓ Ultrasonic Decibel Saturation</span>
              </div>
            </div>

            {(() => {
              const locData: Record<
                string,
                {
                  name: string;
                  baseCoverage: number;
                  desc: string;
                  noiseDb: number;
                  threats: Array<{ id: string; name: string; distance: number; angle: number; x: number; y: number; status: string; label: string }>;
                  blindSectors: string[];
                }
              > = {
                dining: {
                  name: 'Family Dining Room',
                  baseCoverage: 94,
                  desc: 'Quiet indoor room with wooden partitions and minimal background hum.',
                  noiseDb: 32,
                  threats: [
                    { id: 'm1', name: 'Smart Speaker Mic', distance: 3.2, angle: 45, x: 26, y: -26, status: 'scrambled', label: 'SILENCED' },
                    { id: 'm2', name: 'Smartphone Mic (Dad)', distance: 1.8, angle: 210, x: -16, y: 18, status: 'scrambled', label: 'SILENCED' },
                  ],
                  blindSectors: [],
                },
                classroom: {
                  name: 'University Lecture Hall',
                  baseCoverage: 76,
                  desc: 'Large echoing lecture theater. Solid brick columns deflect high-frequency ultrasonic waves.',
                  noiseDb: 48,
                  threats: [
                    { id: 'm3', name: 'Podium Boundary Mic', distance: 6.8, angle: 120, x: -38, y: -18, status: 'scrambled', label: 'SILENCED' },
                    { id: 'm4', name: 'Student iPad Mic', distance: 4.5, angle: 300, x: 28, y: 32, status: 'weak', label: 'PARTIAL BLOCK' },
                    { id: 'm5', name: 'CCTV Audio Feed', distance: 11.2, angle: 10, x: 44, y: -42, status: 'unshielded', label: 'UNSHIELDED' },
                  ],
                  blindSectors: ['North-East Column Pillar Shadow'],
                },
                city_square: {
                  name: 'Urban Public Square',
                  baseCoverage: 58,
                  desc: 'Open air environment with continuous street traffic rumble and wind dissipation.',
                  noiseDb: 72,
                  threats: [
                    { id: 'm6', name: 'Traffic Surveillance Mic', distance: 9.4, angle: 80, x: 36, y: -12, status: 'weak', label: 'PARTIAL BLOCK' },
                    { id: 'm7', name: 'Stranger Smartphone', distance: 2.5, angle: 190, x: -20, y: 8, status: 'scrambled', label: 'SILENCED' },
                    { id: 'm8', name: 'News Crew Shotgun Mic', distance: 8.1, angle: 330, x: 38, y: 26, status: 'unshielded', label: 'UNSHIELDED' },
                  ],
                  blindSectors: ['Open Space Dissipation Gaps'],
                },
                cafe_inside: {
                  name: 'Busy Corner Cafe',
                  baseCoverage: 83,
                  desc: 'Moderate busy indoor chatter and background acoustic hum. Large storefront glass sheets reflect waves.',
                  noiseDb: 58,
                  threats: [
                    { id: 'm9', name: 'POS Register Mic', distance: 4.1, angle: 135, x: -26, y: -26, status: 'scrambled', label: 'SILENCED' },
                    { id: 'm10', name: 'Laptop Mic (Table 4)', distance: 3.0, angle: 260, x: -8, y: 30, status: 'scrambled', label: 'SILENCED' },
                  ],
                  blindSectors: ['Espresso Compressor shadow'],
                },
              };

              const currentLoc = locData[acousticLocation] || locData.dining;
              let activeCoverage = currentLoc.baseCoverage;
              let activeRange = state.rangeMeters || 12;
              let activeNoise = currentLoc.noiseDb;
              const activeBlindSpots = [...currentLoc.blindSectors];

              if (acousticInterference === 'wind') {
                activeCoverage = Math.max(30, Math.round(activeCoverage * 0.72));
                activeRange = Math.max(2, Math.round(activeRange * 0.7));
                activeNoise += 18;
                activeBlindSpots.push('Acoustic Wind Shear Dissipation (All Sectors)');
              } else if (acousticInterference === 'wall') {
                activeCoverage = Math.max(30, Math.round(activeCoverage * 0.65));
                activeRange = Math.max(2, Math.round(activeRange * 0.85));
                activeBlindSpots.push('Concrete Structural Pillar Shadow (East / Right Sector)');
              } else if (acousticInterference === 'ac_hum') {
                activeCoverage = Math.max(30, Math.round(activeCoverage * 0.84));
                activeNoise += 24;
                activeBlindSpots.push('Low Frequency Compressor Masking (Omnidirectional)');
              }

              return (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl space-y-1">
                      <span className="text-[9px] text-slate-500 font-sans uppercase block font-semibold">Acoustic Saturation</span>
                      <span className="text-lg font-bold font-mono text-emerald-400 flex items-center gap-1">
                        {state.isBroadcasting ? `${activeCoverage}%` : '0%'}
                        {state.isBroadcasting && <span className="text-[10px] text-slate-500 font-sans font-normal">coverage</span>}
                      </span>
                    </div>

                    <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl space-y-1">
                      <span className="text-[9px] text-slate-500 font-sans uppercase block font-semibold">Effective Shield Range</span>
                      <span className="text-lg font-bold font-mono text-white">
                        {state.isBroadcasting ? `${activeRange} Meters` : '0 M (STANDBY)'}
                      </span>
                    </div>

                    <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl space-y-1">
                      <span className="text-[9px] text-slate-500 font-sans uppercase block font-semibold">Ambient Noise Floor</span>
                      <span className="text-lg font-bold font-mono text-blue-400">{activeNoise} dB SPL</span>
                    </div>

                    <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl space-y-1">
                      <span className="text-[9px] text-slate-500 font-sans uppercase block font-semibold">Active Blind Spots</span>
                      <span className={`text-lg font-bold font-mono ${activeBlindSpots.length > 0 ? 'text-amber-400 animate-pulse' : 'text-emerald-400'}`}>
                        {activeBlindSpots.length > 0 ? `${activeBlindSpots.length} Zones` : 'NONE (CLEARED)'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 bg-slate-950 border border-slate-900 rounded-xl p-4 flex flex-col justify-between relative overflow-hidden min-h-[420px]">
                      <div className="flex items-center justify-between z-10">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-white block uppercase tracking-wider font-mono">
                            Acoustic Propagation Grid: {currentLoc.name}
                          </span>
                          <span className="text-[10px] text-slate-500 block leading-tight">{currentLoc.desc}</span>
                        </div>

                        <span className="text-[9px] text-slate-500 font-mono uppercase bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
                          Interference: {acousticInterference.toUpperCase()}
                        </span>
                      </div>

                      <div className="flex-1 flex items-center justify-center relative overflow-hidden my-4 min-h-[260px]">
                        <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-25" />

                        {acousticPinging && (
                          <div
                            className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent_35%,rgba(16,185,129,0.18))] pointer-events-none animate-spin"
                            style={{ animationDuration: '3.5s' }}
                          />
                        )}

                        <div className="absolute inset-x-0 h-[1px] bg-slate-900/60" />
                        <div className="absolute inset-y-0 w-[1px] bg-slate-900/60" />

                        <div className="absolute w-[85%] aspect-square rounded-full border border-slate-900/30 flex items-center justify-center pointer-events-none">
                          <span className="absolute top-1 text-[7px] font-mono text-slate-700">-60dB</span>
                          <div className="absolute w-[66%] aspect-square rounded-full border border-slate-900/40 flex items-center justify-center">
                            <span className="absolute top-1 text-[7px] font-mono text-slate-700">-40dB</span>
                            <div className="absolute w-[33%] aspect-square rounded-full border border-slate-900/50 flex items-center justify-center">
                              <span className="absolute top-1 text-[7px] font-mono text-slate-700">-20dB</span>
                            </div>
                          </div>
                        </div>

                        <span className="absolute top-2 left-1/2 -translate-x-1/2 text-[8px] font-mono text-slate-700 font-bold">000°</span>
                        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[8px] font-mono text-slate-700 font-bold">180°</span>
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[8px] font-mono text-slate-700 font-bold">270°</span>
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[8px] font-mono text-slate-700 font-bold">090°</span>

                        {state.isBroadcasting ? (
                          <div
                            className="absolute rounded-full bg-emerald-500/[0.04] border border-emerald-400/20 shadow-[0_0_30px_rgba(16,185,129,0.06)] animate-pulse flex items-center justify-center pointer-events-none"
                            style={{
                              width: `${Math.max(30, Math.min((activeRange / 15) * 85, 95))}%`,
                              height: `${Math.max(30, Math.min((activeRange / 15) * 85, 95))}%`,
                              transition: 'all 500ms ease-out',
                              clipPath:
                                acousticInterference === 'wall'
                                  ? 'polygon(0% 0%, 55% 0%, 55% 40%, 45% 50%, 55% 60%, 55% 100%, 0% 100%)'
                                  : 'none',
                            }}
                          >
                            <div className="absolute inset-0 rounded-full border border-emerald-500/10 animate-ping" style={{ animationDuration: '4s' }} />
                            <span className="text-[7.5px] font-mono font-bold text-emerald-500/35 uppercase tracking-widest text-center leading-tight">
                              SATURATED SHIELD:
                              <br />
                              {activeRange} METERS
                            </span>
                          </div>
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center bg-rose-950/5 border border-rose-900/10 z-10 pointer-events-none">
                            <span className="text-[9px] font-mono font-bold text-rose-500 uppercase tracking-wider bg-slate-950 border border-rose-500/35 px-2.5 py-1.5 rounded shadow-lg">
                              ⚠️ ACOUSTIC SHIELD STANDBY (NO SATURATION ACTIVE)
                            </span>
                          </div>
                        )}

                        {acousticInterference === 'wall' && (
                          <div className="absolute right-1/4 top-1/3 bottom-1/3 w-3.5 bg-rose-950/80 border border-rose-500/40 rounded flex items-center justify-center pointer-events-none z-10 shadow-lg">
                            <span className="text-[7px] font-mono text-rose-400 font-bold -rotate-90 whitespace-nowrap uppercase tracking-wider">
                              WALL BARRIER
                            </span>
                          </div>
                        )}

                        {acousticInterference === 'wall' && state.isBroadcasting && (
                          <div className="absolute right-[10%] top-[40%] text-center pointer-events-none z-10 animate-pulse">
                            <span className="text-[8px] font-mono font-bold text-rose-500 bg-slate-950 border border-rose-500/20 px-1.5 py-0.5 rounded shadow">
                              BLIND SPOT AREA
                            </span>
                            <span className="block text-[6.5px] text-slate-500 font-mono mt-0.5">100% WAVE BLOCKED</span>
                          </div>
                        )}

                        {acousticInterference === 'wind' && state.isBroadcasting && (
                          <div className="absolute inset-x-8 top-12 flex justify-between pointer-events-none text-slate-600 font-mono text-[7px] select-none">
                            <span className="animate-pulse">💨 WIND DISPERSION WAVE LOSS</span>
                            <span className="animate-pulse">💨 ATTA_DECAY: +14dB/m</span>
                          </div>
                        )}

                        <div className="relative z-20 flex flex-col items-center">
                          <span className="relative flex h-4 w-4">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-400 border border-white/25 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
                          </span>
                          <span className="text-[8px] font-mono text-white bg-slate-950 border border-slate-800 px-1.5 py-0.5 rounded mt-2 font-bold shadow-md whitespace-nowrap">
                            LOCAL NODE (BEACON)
                          </span>
                        </div>

                        {currentLoc.threats.map((threat) => {
                          const isRightSide = threat.x > 0;
                          const isWallBlocked = acousticInterference === 'wall' && isRightSide;
                          const isOutOfRange = threat.distance > activeRange;
                          const isScrambled = state.isBroadcasting && !isWallBlocked && !isOutOfRange;

                          return (
                            <div
                              key={threat.id}
                              id={`acoustic-threat-${threat.id}`}
                              onClick={() => setSelectedAcousticThreat(threat.id)}
                              className="absolute z-20 flex flex-col items-center cursor-pointer group transition-transform hover:scale-110"
                              style={{
                                left: `calc(50% + ${threat.x}%)`,
                                top: `calc(50% + ${threat.y}%)`,
                                transition: 'all 500ms ease-out',
                              }}
                            >
                              <svg className="absolute overflow-visible pointer-events-none w-px h-px origin-center">
                                <line
                                  x1={0}
                                  y1={0}
                                  x2={-threat.x * 2.8}
                                  y2={-threat.y * 2.8}
                                  stroke={isScrambled ? '#10b981' : isWallBlocked ? '#ef4444' : '#f59e0b'}
                                  strokeWidth={selectedAcousticThreat === threat.id ? '1.5' : '1'}
                                  strokeDasharray={isScrambled ? '3 3' : '1 2'}
                                  className="opacity-40"
                                />
                              </svg>

                              <span className="relative flex h-3.5 w-3.5">
                                {isScrambled ? (
                                  <>
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-40" />
                                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border border-white/10 shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
                                  </>
                                ) : isWallBlocked ? (
                                  <>
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-60" />
                                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-500 border border-white/10 shadow-[0_0_8px_rgba(239,68,68,0.9)] animate-pulse" />
                                  </>
                                ) : (
                                  <>
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-50" />
                                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-500 border border-white/10 shadow-[0_0_8px_rgba(245,158,11,0.9)]" />
                                  </>
                                )}
                              </span>

                              <div className="absolute left-4 -top-3 bg-slate-950/95 border border-slate-900 group-hover:border-slate-700 text-[8px] font-mono p-1 rounded whitespace-nowrap text-white shadow-xl pointer-events-none select-none z-30 transition-all">
                                <span className="font-semibold block">{threat.name}</span>
                                <span className="text-slate-500 block text-[6.5px]">
                                  {threat.distance}m •{' '}
                                  <span className={isScrambled ? 'text-emerald-400 font-bold' : isWallBlocked ? 'text-rose-400 font-bold animate-pulse' : 'text-amber-400 font-bold'}>
                                    {isScrambled ? 'SILENCED' : isWallBlocked ? 'BLIND SPOT' : 'UNSHIELDED'}
                                  </span>
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="bg-slate-900/40 border border-slate-900 p-2.5 rounded-lg z-10">
                        {selectedAcousticThreat ? (
                          (() => {
                            const target = currentLoc.threats.find((t) => t.id === selectedAcousticThreat);
                            if (!target) {
                              return <span className="text-[10px] text-slate-500 font-mono">Select a microphone blip on the grid to inspect details</span>;
                            }

                            const isRightSide = target.x > 0;
                            const isWallBlocked = acousticInterference === 'wall' && isRightSide;
                            const isOutOfRange = target.distance > activeRange;
                            const isScrambled = state.isBroadcasting && !isWallBlocked && !isOutOfRange;

                            return (
                              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                                <div className="space-y-1">
                                  <span className="text-[10px] text-slate-500 uppercase font-mono block">Target Microphone Inspector</span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-white font-bold">{target.name}</span>
                                    <span className="text-slate-500 font-mono">
                                      ({target.distance}m range, angle {target.angle}°)
                                    </span>
                                  </div>
                                  <p className="text-[10.5px] text-slate-400">
                                    {isScrambled
                                      ? '✅ Successfully scrambled by active ultrasonic emitter carrier. Capture is 100% white-noise blanked.'
                                      : isWallBlocked
                                      ? '🚨 BLIND SPOT: Concrete pillar completely blocks high-frequency watermarking and jamming signals in this direction. Wearer is vulnerable!'
                                      : '⚠️ UNSHIELDED: Device is either out of signal range, or the acoustic broadcast shield is currently in standby mode.'}
                                  </p>
                                </div>

                                <div className="shrink-0 flex gap-2">
                                  <button
                                    id="inspect-close-btn"
                                    type="button"
                                    onClick={() => setSelectedAcousticThreat(null)}
                                    className="text-[9px] font-bold uppercase text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-950 border border-slate-850 hover:border-slate-700 transition"
                                  >
                                    Clear Inspector
                                  </button>
                                </div>
                              </div>
                            );
                          })()
                        ) : (
                          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                            <span>💡 Select any interactive node (circle) on the grid to inspect wave attenuation.</span>
                            <span>Active Range: {activeRange}M</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-5 space-y-6">
                      <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-3">
                        <span className="text-xs font-bold text-white block">1. Select Acoustic Scenario</span>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { id: 'dining', label: '☕ Dining Room', key: 'dining' },
                            { id: 'classroom', label: '🏫 Lecture Hall', key: 'classroom' },
                            { id: 'city_square', label: '🏙️ Public Square', key: 'city_square' },
                            { id: 'cafe_inside', label: '🥤 Corner Cafe', key: 'cafe_inside' },
                          ].map((item) => (
                            <button
                              id={`acoustic-loc-btn-${item.id}`}
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setAcousticLocation(item.key as any);
                                setSelectedAcousticThreat(null);
                                playLocalSoundTest('tactical_click', 50);
                                setAcousticLogs((prev) => [
                                  `[LOCATION SWAP] Changed scan target to: ${locData[item.key].name}`,
                                  `[DIAGNOSTIC] Noise floor reset to: ${locData[item.key].noiseDb} dB SPL. Base coverage capacity: ${locData[item.key].baseCoverage}%`,
                                  ...prev,
                                ]);
                              }}
                              className={`text-[10px] font-bold py-2 px-3 rounded-lg border transition-all text-left ${
                                acousticLocation === item.key
                                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-400'
                                  : 'bg-slate-900/30 border-slate-850 text-slate-400 hover:text-white hover:bg-slate-900/60'
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-white block">2. Inject Environmental Interference</span>
                          <span className="text-[10px] text-slate-500 block">See how different variables generate sound shadow blind spots</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { id: 'none', label: '✅ No Barriers', desc: 'Optimal line of sight' },
                            { id: 'wind', label: '💨 High Wind', desc: 'Severe signal dissipation' },
                            { id: 'wall', label: '🧱 Concrete Pillar', desc: 'Symmetric shadow blocks' },
                            { id: 'ac_hum', label: '❄️ AC Comp Hum', desc: 'Acoustic background hum' },
                          ].map((item) => (
                            <button
                              id={`acoustic-interf-btn-${item.id}`}
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setAcousticInterference(item.id as any);
                                setSelectedAcousticThreat(null);
                                playLocalSoundTest('sonar_chime', 60);

                                let logMsg = '';
                                if (item.id === 'none') {
                                  logMsg = '[CLEARED] Environmental factors cleared. Standard line-of-sight propagation restored.';
                                } else if (item.id === 'wind') {
                                  logMsg = '[INJECT] Wind factor active. Attenuation penalty applied: -14dB/meter wave shear decay.';
                                } else if (item.id === 'wall') {
                                  logMsg = '[INJECT] Concrete structural barrier detected. High frequency waves deflected. 100% blind spot in East Sector.';
                                } else {
                                  logMsg = '[INJECT] Active AC hum compressor active. Saturated masking floor increased. SNR threshold margin narrowed.';
                                }

                                setAcousticLogs((prev) => [logMsg, ...prev]);
                              }}
                              className={`text-[10px] py-1.5 px-2.5 rounded-lg border transition-all text-left flex flex-col justify-between h-14 ${
                                acousticInterference === item.id
                                  ? 'bg-amber-500/10 border-amber-500/35 text-amber-400'
                                  : 'bg-slate-900/30 border-slate-850 text-slate-400 hover:text-white hover:bg-slate-900/60'
                              }`}
                            >
                              <span className="font-bold">{item.label}</span>
                              <span className="text-[8.5px] text-slate-500 font-sans block">{item.desc}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-4">
                        <span className="text-xs font-bold text-white block">3. Ultrasonic Emitter Calibration</span>

                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center text-[10px] font-mono">
                            <span className="text-slate-500 uppercase">Acoustic Carrier Frequency</span>
                            <span className="text-emerald-400 font-bold">{acousticMapFrequency.toFixed(1)} kHz (Inaudible)</span>
                          </div>
                          <input
                            id="acoustic-carrier-slider"
                            type="range"
                            min="20.0"
                            max="26.0"
                            step="0.2"
                            value={acousticMapFrequency}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              setAcousticMapFrequency(val);
                              if (Math.random() < 0.3) {
                                setAcousticLogs((prev) => [
                                  `[CALIBRATE] Adjusting ultrasonic oscillator carrier to: ${val.toFixed(1)} kHz (Operating margin)`,
                                  ...prev,
                                ]);
                              }
                            }}
                            className="w-full h-1 bg-slate-900 border border-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                          />
                          <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                            <span>20.0 kHz (OSHA Bound)</span>
                            <span>26.0 kHz (Max transducer)</span>
                          </div>
                        </div>

                        <button
                          id="trigger-acoustic-calib-btn"
                          type="button"
                          disabled={acousticPinging}
                          onClick={() => {
                            setAcousticPinging(true);
                            playLocalSoundTest('sonar_chime', 85);
                            setAcousticLogs((prev) => [
                              `[CALIBRATION] Initiating multi-sector ultrasonic wave sweep...`,
                              `[CALIBRATION] Acoustic echoing envelope measured. Processing deflection coefficients...`,
                              ...prev,
                            ]);

                            setTimeout(() => {
                              setAcousticPinging(false);
                              setAcousticLogs((prev) => [
                                `[CALIBRATION SUCCESS] Refusal boundary calibrated: range matches safe bounds. Saturated output optimized!`,
                                ...prev,
                              ]);
                            }, 2500);
                          }}
                          className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-bold py-2 rounded-lg text-xs transition flex items-center justify-center gap-1.5"
                        >
                          {acousticPinging ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              Sweeping Acoustic Spectrum...
                            </>
                          ) : (
                            <>
                              <span>🗺️</span>
                              Sweep &amp; Calibrate Acoustic Grid
                            </>
                          )}
                        </button>
                      </div>

                      <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="text-slate-500 uppercase font-semibold">Active Acoustic Telemetry Logs</span>
                          <button
                            id="clear-acoustic-logs-btn"
                            type="button"
                            onClick={() => setAcousticLogs([])}
                            className="text-slate-500 hover:text-white transition-colors uppercase text-[9px] bg-slate-900 border border-slate-850 px-1.5 py-0.5 rounded"
                          >
                            Clear Console
                          </button>
                        </div>

                        <div className="h-32 bg-black/60 p-3 rounded-lg border border-slate-900 font-mono text-[9.5px] overflow-y-auto space-y-1 scrollbar-thin">
                          {acousticLogs.length > 0 ? (
                            acousticLogs.map((log, idx) => (
                              <div
                                key={idx}
                                className={`leading-relaxed ${
                                  log.includes('INJECT') || log.includes('BLIND')
                                    ? 'text-amber-400 font-semibold'
                                    : log.includes('SWAP') || log.includes('SUCCESS')
                                    ? 'text-emerald-400'
                                    : 'text-slate-300'
                                }`}
                              >
                                <span className="text-slate-600 mr-1.5">
                                  [{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}]
                                </span>
                                {log}
                              </div>
                            ))
                          ) : (
                            <span className="text-slate-600 block text-center pt-8">
                              Console empty. Trigger a sweep or adjust parameters to view telemetry logs.
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </motion.div>
      )}
    </>
  );
};
