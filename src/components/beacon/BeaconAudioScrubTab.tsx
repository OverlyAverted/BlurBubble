import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mic, MicOff, RefreshCw, Search, Sparkles } from 'lucide-react';
import { CitizenState } from '../../types';
import { DEFAULT_AUDIO_INTEGRATIONS, SocialIntegrationItem } from '../../data/privacyBeaconMocks';
import { sanitizeHttpUrl } from '../../lib/safeUrl';
import type { AudioTakedownItem } from './BeaconAudioTabs';

interface BeaconAudioScrubTabProps {
  state: CitizenState;
  audioTakedowns: AudioTakedownItem[];
  setAudioTakedowns: React.Dispatch<React.SetStateAction<AudioTakedownItem[]>>;
  allowedList: any[];
  setAllowedList: React.Dispatch<React.SetStateAction<any[]>>;
  familyMembers: Array<{ id: string; name: string; relation: string; deviceName: string; status: string; battery: number }>;
  onAddLog?: (log: any) => void;
  onTriggerAlert?: (title: string, body: string, type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning') => void;
}

export const BeaconAudioScrubTab: React.FC<BeaconAudioScrubTabProps> = ({
  state,
  audioTakedowns,
  setAudioTakedowns,
  allowedList,
  setAllowedList,
  familyMembers,
  onAddLog,
  onTriggerAlert,
}) => {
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
                          href={sanitizeHttpUrl(tk.url)}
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
  );
};

export default BeaconAudioScrubTab;
