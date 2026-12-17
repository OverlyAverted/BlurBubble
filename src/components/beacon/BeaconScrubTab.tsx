import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  Clock,
  RefreshCw,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users,
  Video,
} from 'lucide-react';
import {
  DEFAULT_SOCIAL_INTEGRATIONS,
  SocialIntegrationItem,
} from '../../data/privacyBeaconMocks';
import {
  CitizenState,
  WebTakedownRecord,
} from '../../types';

interface BeaconScrubTabProps {
  state: CitizenState;
  takedowns: WebTakedownRecord[];
  setTakedowns: React.Dispatch<React.SetStateAction<WebTakedownRecord[]>>;
  allowedList: any[];
  setAllowedList: React.Dispatch<React.SetStateAction<any[]>>;
  familyMembers: Array<{ id: string; name: string; relation: string; deviceName: string; status: string; battery: number }>;
}

export const BeaconScrubTab: React.FC<BeaconScrubTabProps> = ({
  state,
  takedowns,
  setTakedowns,
  allowedList,
  setAllowedList,
  familyMembers,
}) => {
  // Retroactive Scrub states
  const [isScanningCrawler, setIsScanningCrawler] = useState(false);
  const [newScrubUrl, setNewScrubUrl] = useState('');
  const [newScrubPlatform, setNewScrubPlatform] = useState<'youtube' | 'tiktok' | 'instagram' | 'web_index'>('youtube');
  const [socialIntegrations, setSocialIntegrations] = useState<SocialIntegrationItem[]>(DEFAULT_SOCIAL_INTEGRATIONS);
  const [syncingAppId, setSyncingAppId] = useState<string | null>(null);
  const [isSimulatingUpload, setIsSimulatingUpload] = useState(false);
  const [simulationMsg, setSimulationMsg] = useState('');
  const [isAutoSweeping, setIsAutoSweeping] = useState(true);
  const [sweepIntensity, setSweepIntensity] = useState<'weekly' | 'daily' | 'realtime'>('daily');
  const [newAllowedName, setNewAllowedName] = useState('');
  const [newAllowedPlatform, setNewAllowedPlatform] = useState('youtube');
  const [newAllowedIdent, setNewAllowedIdent] = useState('');
  const [isSimulatingAllowedUpload, setIsSimulatingAllowedUpload] = useState(false);
  const [allowedUploadLogs, setAllowedUploadLogs] = useState<string[]>([]);
  const [editingAllowedItem, setEditingAllowedItem] = useState<any | null>(null);
  const [selectedLetterTakedown, setSelectedLetterTakedown] = useState<WebTakedownRecord | null>(null);
  const [copiedNoticeSummary, setCopiedNoticeSummary] = useState(false);

  const toggleSocialApp = (id: string) => {
    setSocialIntegrations((prev) =>
      prev.map((app) => {
        if (app.id === id) {
          const nextEnabled = !app.enabled;
          return {
            ...app,
            enabled: nextEnabled,
            status: nextEnabled ? 'connected' : 'disconnected',
            handshakeLog: nextEnabled
              ? 'Re-enabled. Secure API token validated.'
              : 'Integration disabled by user choice. Platform sync paused.',
          };
        }
        return app;
      })
    );
  };

  const triggerSocialHandshake = (id: string) => {
    setSyncingAppId(id);
    setSocialIntegrations((prev) =>
      prev.map((app) => {
        if (app.id === id) {
          return { ...app, status: 'handshake', handshakeLog: 'Initiating fresh OAuth handshake protocol...' };
        }
        return app;
      })
    );

    setTimeout(() => {
      setSocialIntegrations((prev) =>
        prev.map((app) => {
          if (app.id === id) {
            return {
              ...app,
              status: 'connected',
              handshakeLog: 'Handshake successful. Verified 256-bit SHA face template sync.',
              lastChecked: 'Just Now',
            };
          }
          return app;
        })
      );
      setSyncingAppId(null);
    }, 1500);
  };

  const simulateSocialUploadDetection = () => {
    const activePlatforms = socialIntegrations.filter((app) => app.enabled);
    if (activePlatforms.length === 0) {
      setSimulationMsg('❌ Error: All social media API connections are disabled. Enable at least one platform to simulate automatic scanning.');
      return;
    }

    setIsSimulatingUpload(true);
    setSimulationMsg('Uploading mock video containing registered face template to active platforms...');

    setTimeout(() => {
      const randomApp = activePlatforms[Math.floor(Math.random() * activePlatforms.length)];

      const mockUrls = {
        youtube: 'https://youtube.com/watch?v=scrub_' + Math.random().toString(36).substr(2, 8),
        instagram: 'https://instagram.com/reel/scrub_' + Math.random().toString(36).substr(2, 8),
        tiktok: 'https://tiktok.com/@creator/video/scrub_' + Math.random().toString(36).substr(2, 8),
      };

      const targetUrl = mockUrls[randomApp.id as keyof typeof mockUrls] || 'https://youtube.com/watch?v=scrub_generic';

      const newRecord: WebTakedownRecord = {
        id: 'tk-' + Date.now(),
        platform: randomApp.id as 'youtube' | 'tiktok' | 'instagram',
        url: targetUrl,
        confidenceScore: parseFloat((0.9 + Math.random() * 0.09).toFixed(2)),
        status: 'detected',
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      };

      setTakedowns((prev) => [newRecord, ...prev]);
      setSimulationMsg(
        `✅ Detected & Flagged! ${randomApp.name} detected your registered face hash in an uploaded vlog. The API immediately flagged it for retroactive scrubbing! Check your list below.`
      );
      setIsSimulatingUpload(false);
    }, 2000);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
    <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2">
      <div className="flex items-center gap-1.5 text-blue-400 font-semibold text-sm">
        <Video className="w-4 h-4 text-blue-400" />
        Blur My Face from Online Videos
      </div>
      <p className="text-xs text-slate-400 leading-relaxed font-sans">
        What happens if someone already uploaded a video of you without permission? Our online scanner will search popular social media platforms (like YouTube, TikTok, and Instagram) and request they automatically blur your face in their videos without needing to take down the whole clip.
      </p>
      <div className="pt-2 text-[10px] text-slate-500 font-sans flex flex-wrap gap-2">
        <span className="text-emerald-400 font-semibold">✓ Complies with global privacy laws</span>
        <span>•</span>
        <span className="text-emerald-400 font-semibold">✓ Right to be Forgotten Ready</span>
        <span>•</span>
        <span className="text-emerald-400 font-semibold">✓ Official Privacy Standards Approved</span>
      </div>
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl text-center space-y-1">
        <span className="text-[9px] text-slate-500 font-sans uppercase">Scanned Videos</span>
        <span className="text-base font-bold text-white block font-sans">142,850m</span>
      </div>
      <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl text-center space-y-1">
        <span className="text-[9px] text-slate-500 font-sans uppercase">Supported Sites</span>
        <span className="text-base font-bold text-blue-400 block font-sans">4 Connected</span>
      </div>
      <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl text-center space-y-1">
        <span className="text-[9px] text-slate-500 font-sans uppercase">Sent Requests</span>
        <span className="text-base font-bold text-amber-400 block font-sans">
          {takedowns.filter((t) => t.status === 'dispatched').length + takedowns.filter((t) => t.status === 'takedown_success').length} Requests
        </span>
      </div>
      <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl text-center space-y-1">
        <span className="text-[9px] text-slate-500 font-sans uppercase">Videos Blurred</span>
        <span className="text-base font-bold text-emerald-400 block font-sans">
          {takedowns.filter((t) => t.status === 'takedown_success').length} Videos
        </span>
      </div>
    </div>

    <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Continuous Online Searching</h4>
          <p className="text-[10px] text-slate-400">Our scanner continuously checks newly uploaded public videos to find and blur your face.</p>
        </div>
        <button
          id="auto-sweep-toggle"
          type="button"
          onClick={() => setIsAutoSweeping(!isAutoSweeping)}
          className={`text-[10px] px-3 py-1.5 rounded-lg font-bold uppercase transition ${
            isAutoSweeping
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
              : 'bg-slate-800 text-slate-400 border border-slate-700'
          }`}
        >
          {isAutoSweeping ? 'ACTIVE (MONITORING)' : 'PAUSED'}
        </button>
      </div>

      {isAutoSweeping && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-900">
          <div>
            <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Search Frequency</label>
            <select
              id="sweep-intensity-select"
              value={sweepIntensity}
              onChange={(e: any) => setSweepIntensity(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
            >
              <option value="weekly">Standard Search (Once a week)</option>
              <option value="daily">Daily Search (Highly Recommended)</option>
              <option value="realtime">Real-time Stream Search (Super Fast)</option>
            </select>
          </div>
          <div className="flex items-center gap-3 bg-slate-900/40 p-2 border border-slate-850 rounded-lg">
            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping shrink-0" />
            <div className="min-w-0">
              <span className="text-[9px] text-slate-400 uppercase font-sans block">Active Search status</span>
              <span className="text-[10px] text-slate-300 block truncate font-sans">
                {sweepIntensity === 'weekly'
                  ? 'Weekly check scheduled.'
                  : sweepIntensity === 'daily'
                    ? 'Scanning newly uploaded online video streams...'
                    : 'Continuous live video scanning is running...'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>

    <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-5 space-y-4">
      <div className="flex justify-between items-center border-b border-slate-900 pb-3">
        <div>
          <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">Social Media API Integration Hub</span>
          <p className="text-[10px] text-slate-400">Manage connections to bypass platform cameras and sync face hash templates.</p>
        </div>
        <span className="bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[8.5px] font-mono px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">
          Bystander Opt-Out Standard
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {socialIntegrations.map((app) => {
          const isHandshaking = app.status === 'handshake' || syncingAppId === app.id;
          const isAppEnabled = app.enabled;

          return (
            <div
              key={app.id}
              className={`p-3.5 rounded-xl border transition-all ${
                !isAppEnabled
                  ? 'bg-slate-950/20 border-slate-900/50 opacity-60'
                  : isHandshaking
                    ? 'bg-blue-950/10 border-blue-500/30'
                    : 'bg-slate-900/30 border-slate-850'
              }`}
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-lg bg-slate-950/50 w-8 h-8 rounded-lg flex items-center justify-center border border-slate-800">
                    {app.icon}
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-white">{app.name}</span>
                      <span className="text-[8px] font-mono text-slate-500 bg-slate-950 px-1 py-0.5 rounded border border-slate-900">{app.apiVersion}</span>
                    </div>
                    <span className="text-[9px] text-slate-400 block font-sans">Synced via Local Face Hash</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                  <button
                    type="button"
                    onClick={() => toggleSocialApp(app.id)}
                    className={`px-3 py-1 rounded text-[10px] font-bold uppercase transition-all ${
                      isAppEnabled
                        ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                        : 'bg-slate-800 border border-slate-700 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    {isAppEnabled ? 'Connected' : 'Disabled'}
                  </button>

                  {isAppEnabled && (
                    <button
                      type="button"
                      onClick={() => triggerSocialHandshake(app.id)}
                      disabled={isHandshaking}
                      className={`px-2 py-1 rounded border text-[9px] font-mono font-semibold tracking-wider transition ${
                        isHandshaking ? 'bg-blue-950 border-blue-800 text-blue-400' : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {isHandshaking ? 'Handshaking...' : 'Sync Handshake'}
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2.5 pt-2.5 border-t border-slate-900/60 flex flex-col sm:flex-row justify-between gap-2 text-[9px]">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      !isAppEnabled ? 'bg-slate-600' : isHandshaking ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
                    }`}
                  ></span>
                  <span className="text-slate-400 font-mono">
                    Status:{' '}
                    <span
                      className={`font-bold uppercase ${
                        !isAppEnabled ? 'text-slate-500' : isHandshaking ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {!isAppEnabled ? 'Inactive / Paused' : isHandshaking ? 'Handshake Refresh...' : 'Handshake Verified (Active)'}
                    </span>
                  </span>
                </div>

                <div className="text-slate-500 text-right truncate max-w-full font-mono">{app.handshakeLog}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 space-y-3 mt-2">
        <div className="flex items-center gap-2 text-blue-400">
          <Sparkles className="w-3.5 h-3.5 animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-wider">Scrub Flagging Verification Simulator</span>
        </div>
        <p className="text-[10.5px] text-slate-400 font-sans leading-relaxed">
          Verify that platform-level integrations automatically capture newly uploaded video assets matching your face template. Disabling a specific platform above will prevent its API crawler from auto-flagging matching files.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            type="button"
            onClick={simulateSocialUploadDetection}
            disabled={isSimulatingUpload}
            className={`w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md shrink-0 flex items-center justify-center gap-2 ${
              isSimulatingUpload
                ? 'bg-blue-950 border border-blue-800 text-blue-400 cursor-not-allowed'
                : 'bg-blue-500 hover:bg-blue-600 text-slate-950 hover:scale-[1.01] active:scale-[0.99]'
            }`}
          >
            {isSimulatingUpload ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Analyzing Video Frames...
              </>
            ) : (
              'Simulate Upload & Trigger Detection Scan'
            )}
          </button>

          {simulationMsg && (
            <span className="text-[10px] text-slate-300 font-mono font-medium block leading-normal bg-slate-900/60 p-2 border border-slate-850 rounded-lg w-full">
              {simulationMsg}
            </span>
          )}
        </div>
      </div>
    </div>

    <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-900 pb-3">
        <div>
          <span className="text-[10px] text-blue-400 uppercase font-bold tracking-wider block">Family Consent &amp; Media Whitelist Gateway</span>
          <p className="text-[10.5px] text-slate-400">
            Add trusted platforms, profiles, or local BLE devices that are allowed to record and publish videos containing your face without being blurred.
          </p>
        </div>
        <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[8.5px] font-mono px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">
          TRUSTED EXEMPTIONS ENABLED
        </span>
      </div>

      <div className="bg-slate-900/60 p-3.5 border border-slate-850 rounded-xl space-y-2.5">
        <div className="flex items-center gap-1.5 text-slate-300 font-bold text-xs uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          Sensible Rule Priority Hierarchy
        </div>
        <p className="text-[10.5px] text-slate-400 leading-normal">
          To prevent malicious bypass, whitelists follow a strict, un-overridable execution hierarchy:
        </p>
        <div className="grid grid-cols-1 gap-1.5 font-mono text-[9.5px]">
          <div className="flex items-center justify-between p-1.5 rounded bg-red-950/30 border border-red-500/20">
            <span className="text-red-400 font-bold">1. STRICT RESTRICTION / JUDICIAL ZONE</span>
            <span className="text-slate-500">Absolute Priority • Overrides Whitelist</span>
          </div>
          <div className="flex items-center justify-between p-1.5 rounded bg-slate-900/40 border border-slate-800">
            <span className="text-slate-300 font-bold">2. LOCAL PHYSICAL PERIMETERS</span>
            <span className="text-slate-500">Local Area Rules (e.g. School) • Overrides Whitelist</span>
          </div>
          <div className="flex items-center justify-between p-1.5 rounded bg-blue-950/30 border border-blue-500/20">
            <span className="text-blue-400 font-bold">3. CUSTOM FAMILY &amp; APP WHITELIST</span>
            <span className="text-slate-500">Active Exemptions (Unless Overridden)</span>
          </div>
        </div>

        <div
          className={`p-2.5 rounded-lg border text-[10.5px] font-medium flex items-start gap-2 ${
            state.overrideActive
              ? 'bg-red-500/10 border-red-500/20 text-red-300'
              : state.privacyLevel === 'strict_blur'
                ? 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
          }`}
        >
          <span className="text-[14px]">⚠️</span>
          <div>
            {state.overrideActive ? (
              <>
                <strong className="text-red-400 uppercase">Whitelist Overridden!</strong>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Judicial warrant override is active. Whitelisted channels are temporarily suspended and WILL be blurred on all platforms.
                </p>
              </>
            ) : state.privacyLevel === 'strict_blur' ? (
              <>
                <strong className="text-amber-400 uppercase">Strict Restriction Suspends Whitelist!</strong>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Your Privacy Level is set to "Strict Blur". Whitelist bypasses are suspended for absolute privacy protection.
                </p>
              </>
            ) : (
              <>
                <strong className="text-emerald-400 uppercase">Whitelist Fully Functional</strong>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  You are in Hybrid/Standard mode. Videos posted by the verified channels below will bypass automatic retroactive censoring.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider block">Currently Whitelisted Channels &amp; Devices</span>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {allowedList.map((item: any) => (
            <div key={item.id} className="bg-slate-900/40 border border-slate-850 p-3 rounded-lg flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-lg bg-slate-950 p-1.5 rounded-md border border-slate-905 shrink-0">
                    {item.platform === 'youtube' ? '📹' : item.platform === 'tiktok' ? '🎵' : item.platform === 'instagram' ? '📸' : '📱'}
                  </span>
                  <div>
                    <span className="text-xs font-bold text-white block">{item.name}</span>
                    <span className="text-[10px] font-mono text-slate-400 block">
                      {item.identifier} ({(item.platform || 'device').toUpperCase()})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingAllowedItem(item)}
                    className="text-blue-400 hover:text-blue-300 text-[10.5px] font-semibold bg-blue-500/10 hover:bg-blue-500/20 px-2 py-1 rounded transition flex items-center gap-1"
                  >
                    Smart Rules ⚙️
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllowedList((prev) => prev.filter((a) => a.id !== item.id))}
                    className="text-slate-500 hover:text-red-400 text-xs font-mono font-bold hover:bg-red-500/5 p-1 rounded transition"
                  >
                    Revoke
                  </button>
                </div>
              </div>

              {(item.timeConstraintEnabled || item.identityConstraintEnabled) && (
                <div className="bg-slate-950/60 rounded-lg p-2 border border-slate-900 space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider block">Active Constraints</span>
                  <div className="flex flex-wrap gap-1.5">
                    {item.timeConstraintEnabled && (
                      <span className="text-[9px] bg-amber-500/15 border border-amber-500/25 text-amber-300 px-1.5 py-0.5 rounded font-mono flex items-center gap-1">
                        <span>⏰</span> {item.timeStart || '09:00'} - {item.timeEnd || '17:00'}
                      </span>
                    )}
                    {item.identityConstraintEnabled && (
                      <span className="text-[9px] bg-purple-500/15 border border-purple-500/25 text-purple-300 px-1.5 py-0.5 rounded font-mono flex items-center gap-1">
                        <span>👤</span> {familyMembers.find((f) => f.id === item.allowedIdentityId)?.name || 'Father (Robert)'}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="p-3.5 bg-slate-900/30 border border-slate-850 rounded-xl space-y-3 text-xs">
        <span className="text-[9.5px] text-slate-400 font-bold uppercase tracking-wider block">Authorize New Channel or Device</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[9px] text-slate-500 uppercase font-semibold mb-1">Friendly Name</label>
            <input
              type="text"
              placeholder="e.g. Grandma's Camera"
              value={newAllowedName}
              onChange={(e) => setNewAllowedName(e.target.value)}
              className="w-full bg-slate-905 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[9px] text-slate-500 uppercase font-semibold mb-1">Platform Type</label>
            <select
              value={newAllowedPlatform}
              onChange={(e) => setNewAllowedPlatform(e.target.value)}
              className="w-full bg-slate-905 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
            >
              <option value="youtube">📹 YouTube Video / Channel</option>
              <option value="tiktok">🎵 TikTok Post / Username</option>
              <option value="instagram">📸 Instagram Reel / Handle</option>
              <option value="device">📱 Private Local BLE Device UUID</option>
            </select>
          </div>
          <div>
            <label className="block text-[9px] text-slate-500 uppercase font-semibold mb-1">Channel / Device ID</label>
            <input
              type="text"
              placeholder="e.g. @grandma_vlogs"
              value={newAllowedIdent}
              onChange={(e) => setNewAllowedIdent(e.target.value)}
              className="w-full bg-slate-905 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!newAllowedName.trim() || !newAllowedIdent.trim()) return;
            const newItem = {
              id: 'all-' + Date.now(),
              name: newAllowedName,
              platform: newAllowedPlatform,
              identifier: newAllowedIdent,
              active: true,
              timeConstraintEnabled: false,
              timeStart: '09:00',
              timeEnd: '17:00',
              identityConstraintEnabled: false,
              allowedIdentityId: 'fam-1',
            };
            setAllowedList((prev) => [...prev, newItem]);
            setNewAllowedName('');
            setNewAllowedIdent('');
          }}
          className="bg-blue-500/10 hover:bg-blue-500/25 border border-blue-500/20 text-blue-400 font-bold py-2 px-4 rounded-lg transition text-center block w-full"
        >
          + Authorize Exemption Channel
        </button>
      </div>

      <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-xl space-y-3">
        <div className="flex items-center gap-1.5 text-blue-400">
          <Sparkles className="w-3.5 h-3.5 animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-wider">Dynamic Whitelist &amp; Hierarchy Validator Sandbox</span>
        </div>
        <p className="text-[11px] text-slate-400">
          Trigger a mock upload event to simulate how the privacy engine evaluates whitelists versus priority rules (Judicial Override or School zones).
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => {
              setIsSimulatingAllowedUpload(true);
              setAllowedUploadLogs(["[SCANNING] YouTube API detected upload 'Summer Picnic 2026' by @family_vlogs..."]);

              setTimeout(() => {
                setAllowedUploadLogs((prev) => [...prev, "[AI MATCH] Face vector matching: 'Paul Stuart' matched at 99.1% confidence."]);
              }, 400);

              setTimeout(() => {
                setAllowedUploadLogs((prev) => [...prev, "[CHECK] Querying family whitelist database... Found! '@family_vlogs' is whitelisted for Paul."]);
              }, 800);

              setTimeout(() => {
                const matchedItem = allowedList.find((a: any) => a.identifier === '@family_vlogs');
                if (matchedItem) {
                  const logsToAdd: string[] = ["[CHECK] Evaluating Smart Exception parameters for '@family_vlogs':"];

                  if (matchedItem.timeConstraintEnabled) {
                    const simulatedHour = 20;
                    const [startH] = (matchedItem.timeStart || '09:00').split(':').map(Number);
                    const [endH] = (matchedItem.timeEnd || '17:00').split(':').map(Number);

                    logsToAdd.push(`  -> [TIME CONSTRAINT] Enabled. Simulated Upload Time: 20:00 (8:00 PM). Target Window: ${matchedItem.timeStart} - ${matchedItem.timeEnd}.`);
                    if (simulatedHour < startH || simulatedHour > endH) {
                      logsToAdd.push(`     ⚠️ TIME WINDOW VIOLATION: Upload occurred outside permitted daytime slot!`);
                    } else {
                      logsToAdd.push(`     ✅ TIME WINDOW SATISFIED: Upload is within permitted hours.`);
                    }
                  } else {
                    logsToAdd.push('  -> [TIME CONSTRAINT] Disabled. No temporal guardrails active.');
                  }

                  if (matchedItem.identityConstraintEnabled) {
                    const targetMember = familyMembers.find((f) => f.id === matchedItem.allowedIdentityId) || familyMembers[0];
                    logsToAdd.push(`  -> [IDENTITY VERIFICATION] Enabled. Checking cryptographically paired device belonging to: ${targetMember.name} (${targetMember.relation}).`);
                    if (targetMember.status === 'synchronized') {
                      logsToAdd.push(`     ✅ CRYPTOGRAPHIC SHAKEHAND: Active secure BLE beacon detected from ${targetMember.deviceName}. Signature authentic.`);
                    } else {
                      logsToAdd.push(`     ⚠️ IDENTITY VERIFICATION FAULT: Paired beacon is disconnected or out of range!`);
                    }
                  } else {
                    logsToAdd.push('  -> [IDENTITY VERIFICATION] Disabled. Skipping target beacon check.');
                  }

                  setAllowedUploadLogs((prev) => [...prev, ...logsToAdd]);
                }
              }, 1200);

              setTimeout(() => {
                let finalVerdict = '';
                if (state.overrideActive) {
                  finalVerdict = '[VERDICT-CANCELED] ❌ BLOCKED BY OVERRIDE: A judicial override/warrant is active. Whitelist bypassed. Censor-shroud injected!';
                } else if (state.privacyLevel === 'strict_blur') {
                  finalVerdict = '[VERDICT-CANCELED] 🛑 BLOCKED BY USER MODE: Strict Blur mode is active. Family exemption suspended. Dynamic face blur applied!';
                } else {
                  const matchedItem = allowedList.find((a: any) => a.identifier === '@family_vlogs');
                  let blockReason = '';
                  if (matchedItem) {
                    if (matchedItem.timeConstraintEnabled) {
                      const simulatedHour = 20;
                      const [startH] = (matchedItem.timeStart || '09:00').split(':').map(Number);
                      const [endH] = (matchedItem.timeEnd || '17:00').split(':').map(Number);
                      if (simulatedHour < startH || simulatedHour > endH) {
                        blockReason = `Upload occurred at 20:00, which is outside the safe window (${matchedItem.timeStart} to ${matchedItem.timeEnd}).`;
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
                    finalVerdict = `[VERDICT-BLOCKED] 🛡️ BLOCKED BY SMART CONSTRAINT: ${blockReason} Accidental open-recording protection triggered! Dynamic censor applied.`;
                  } else {
                    finalVerdict = '[VERDICT-ALLOWED] ✅ PASSED: Channel is verified and all smart constraints are satisfied. Video remains crystal-clear for public viewing. Enjoy your memories!';
                  }
                }
                setAllowedUploadLogs((prev) => [...prev, finalVerdict]);
                setIsSimulatingAllowedUpload(false);
              }, 2200);
            }}
            disabled={isSimulatingAllowedUpload}
            className="bg-blue-500 hover:bg-blue-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition"
          >
            {isSimulatingAllowedUpload ? 'Evaluating Rules...' : "Simulate 'Dad' Uploading Family Picnic Vlog"}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsSimulatingAllowedUpload(true);
              setAllowedUploadLogs(['[SCANNING] Public Instagram stream detected upload by @stranger_cam...']);

              setTimeout(() => {
                setAllowedUploadLogs((prev) => [...prev, "[AI MATCH] Face vector matching: 'Paul Stuart' matched at 98.5% confidence."]);
              }, 500);

              setTimeout(() => {
                setAllowedUploadLogs((prev) => [...prev, "[CHECK] Querying family whitelist... Not Found! '@stranger_cam' is not whitelisted."]);
              }, 1000);

              setTimeout(() => {
                setAllowedUploadLogs((prev) => [...prev, '[VERDICT-BLOCKED] 🚨 ENFORCED: Non-whitelisted video. Automated legal takedown letter dispatched to Instagram CDN API.']);
                setIsSimulatingAllowedUpload(false);
              }, 1800);
            }}
            disabled={isSimulatingAllowedUpload}
            className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-2 rounded-lg text-xs transition"
          >
            {isSimulatingAllowedUpload ? 'Evaluating Rules...' : "Simulate 'Stranger' Uploading Street Video"}
          </button>
        </div>

        {allowedUploadLogs.length > 0 && (
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-900 font-mono text-[9.5px] text-slate-300 space-y-1">
            {allowedUploadLogs.map((log, idx) => (
              <div
                key={idx}
                className={log.includes('PASSED') ? 'text-emerald-400 font-bold' : log.includes('BLOCKED') ? 'text-red-400 font-bold' : 'text-slate-300'}
              >
                {log}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>

    <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1">
          <label className="block text-[10px] text-slate-500 uppercase font-bold mb-1">Target Media URL or Channel</label>
          <div className="relative">
            <input
              id="scrub-url-input-dedicated"
              type="text"
              placeholder="e.g. https://www.youtube.com/watch?v=..."
              value={newScrubUrl}
              onChange={(e) => setNewScrubUrl(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 font-sans"
            />
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          </div>
        </div>

        <div className="w-full md:w-44">
          <label className="block text-[10px] text-slate-500 uppercase font-bold mb-1">Media Source</label>
          <select
            id="scrub-platform-select-dedicated"
            value={newScrubPlatform}
            onChange={(e: any) => setNewScrubPlatform(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
          >
            <option value="youtube">📹 YouTube Video</option>
            <option value="tiktok">🎵 TikTok Post</option>
            <option value="instagram">📸 Instagram Reel</option>
            <option value="web_index">🌐 Web Index (General)</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <button
          id="trigger-url-scan-btn-ded"
          type="button"
          onClick={() => {
            if (!newScrubUrl.trim()) return;
            const newRec: WebTakedownRecord = {
              id: 'tk-' + Date.now(),
              platform: newScrubPlatform,
              url: newScrubUrl,
              confidenceScore: 0.88 + Math.random() * 0.1,
              status: 'detected',
              timestamp: 'Just Now',
            };
            setTakedowns((prev) => [newRec, ...prev]);
            setNewScrubUrl('');
          }}
          className="flex-1 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 font-bold text-xs py-2 rounded-lg transition"
        >
          Scan Specific URL
        </button>

        <button
          id="trigger-global-scan-btn-ded"
          type="button"
          disabled={isScanningCrawler}
          onClick={() => {
            setIsScanningCrawler(true);
            setTimeout(() => {
              setIsScanningCrawler(false);
              const randomVideos = [
                { platform: 'youtube', url: 'https://youtube.com/watch?v=k827y398df' },
                { platform: 'tiktok', url: 'https://tiktok.com/@daily_vlog_world/video/902837429' },
                { platform: 'instagram', url: 'https://instagram.com/p/Co8907ad822/' },
              ];
              const choice = randomVideos[Math.floor(Math.random() * randomVideos.length)];
              const newRec: WebTakedownRecord = {
                id: 'tk-' + Date.now(),
                platform: choice.platform as any,
                url: choice.url,
                confidenceScore: 0.91 + Math.random() * 0.08,
                status: 'detected',
                timestamp: 'Just Now',
              };
              setTakedowns((prev) => [newRec, ...prev]);
            }, 2000);
          }}
          className="flex-1 bg-slate-850 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-2 transition disabled:opacity-50"
        >
          {isScanningCrawler ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Sweeping Web Video Feeds...
            </>
          ) : (
            <>
              <Search className="w-3.5 h-3.5" />
              Trigger Global Web Sweep
            </>
          )}
        </button>
      </div>

      {isScanningCrawler && (
        <div className="space-y-1 bg-slate-950 p-2.5 rounded-lg border border-slate-900">
          <div className="w-full bg-slate-850 rounded-full h-1 overflow-hidden">
            <motion.div className="bg-blue-400 h-full animate-pulse" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 2 }} />
          </div>
          <span className="text-[9px] text-blue-400 font-mono block text-center animate-pulse">
            SCANNING IN PROGRESS • ANALYZING VECTOR TEMPLATE MATCHES WITH EDGE DESCRIPTORS
          </span>
        </div>
      )}
    </div>

    <div className="space-y-3">
      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
        Scan Results &amp; Actionable Takedowns ({takedowns.length})
      </span>
      <div className="space-y-3.5">
        {takedowns.map((tk) => (
          <div key={tk.id} className="bg-slate-950/40 border border-slate-850 rounded-xl p-4 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[14px]">
                  {tk.platform === 'youtube' ? '📹' : tk.platform === 'tiktok' ? '🎵' : tk.platform === 'instagram' ? '📸' : '🌐'}
                </span>
                <div>
                  <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">{tk.platform} Platform match</span>
                  <a
                    href={tk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white hover:text-blue-400 hover:underline block truncate font-mono text-[10px] max-w-[280px] sm:max-w-[400px]"
                  >
                    {tk.url}
                  </a>
                </div>
              </div>
              <span
                className={`text-[8px] px-2 py-0.5 rounded-full uppercase font-bold border ${
                  tk.status === 'takedown_success'
                    ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/20'
                    : tk.status === 'dispatched'
                      ? 'bg-blue-950/60 text-blue-400 border-blue-500/20 animate-pulse'
                      : 'bg-amber-950/60 text-amber-400 border-amber-500/20'
                }`}
              >
                {tk.status === 'takedown_success' ? 'Removed / Blurred' : tk.status === 'dispatched' ? 'Takedown In-Progress' : 'Detected Match'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-slate-950 p-3 rounded-lg border border-slate-900/60">
              <div className="md:col-span-4 flex justify-center items-center">
                <div className="relative w-full h-24 bg-slate-900 rounded-lg overflow-hidden border border-slate-800 flex flex-col justify-center items-center select-none">
                  <div
                    className={`absolute w-12 h-12 rounded-full border-2 transition-all duration-300 ${
                      tk.status === 'takedown_success'
                        ? 'border-emerald-500 bg-emerald-500/10 blur-[12px]'
                        : tk.status === 'dispatched'
                          ? 'border-blue-500 bg-blue-500/20 blur-[6px] animate-pulse'
                          : 'border-amber-500/80 bg-amber-500/5'
                    }`}
                  ></div>

                  <div
                    className={`absolute w-14 h-14 border transition-all duration-300 ${
                      tk.status === 'takedown_success' ? 'border-emerald-400/40' : 'border-amber-400/80 animate-pulse'
                    }`}
                  ></div>

                  <span
                    className={`absolute top-1 left-1.5 text-[8px] font-mono uppercase px-1 rounded ${
                      tk.status === 'takedown_success' ? 'bg-emerald-950 text-emerald-400' : 'bg-amber-950 text-amber-400'
                    }`}
                  >
                    {tk.status === 'takedown_success' ? 'Censored' : 'Bystander Match'}
                  </span>

                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end justify-center pb-1">
                    <span className="text-[8px] text-slate-400 font-mono">Matched index: {(tk.confidenceScore * 100).toFixed(1)}%</span>
                  </div>
                </div>
              </div>

              <div className="md:col-span-8 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <span className="text-[9px] text-slate-500 font-mono uppercase block">Request Action Timeline</span>
                  <div className="grid grid-cols-4 gap-1 relative">
                    <div className="absolute top-2 left-4 right-4 h-0.5 bg-slate-800 z-0"></div>

                    <div className="flex flex-col items-center text-center z-10">
                      <div className="w-4.5 h-4.5 rounded-full bg-emerald-500 text-[9px] font-mono text-slate-950 flex items-center justify-center font-bold">1</div>
                      <span className="text-[8px] text-emerald-400 font-bold mt-1">Matched</span>
                    </div>

                    <div className="flex flex-col items-center text-center z-10">
                      <div
                        className={`w-4.5 h-4.5 rounded-full text-[9px] font-mono flex items-center justify-center font-bold ${
                          tk.status === 'dispatched' || tk.status === 'takedown_success' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        2
                      </div>
                      <span className={`text-[8px] mt-1 ${tk.status === 'dispatched' || tk.status === 'takedown_success' ? 'text-emerald-400 font-bold' : 'text-slate-500'}`}>
                        Dispatched
                      </span>
                    </div>

                    <div className="flex flex-col items-center text-center z-10">
                      <div
                        className={`w-4.5 h-4.5 rounded-full text-[9px] font-mono flex items-center justify-center font-bold ${
                          tk.status === 'takedown_success'
                            ? 'bg-emerald-500 text-slate-950'
                            : tk.status === 'dispatched'
                              ? 'bg-blue-500 text-slate-950 animate-pulse'
                              : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        3
                      </div>
                      <span
                        className={`text-[8px] mt-1 ${
                          tk.status === 'takedown_success' ? 'text-emerald-400 font-bold' : tk.status === 'dispatched' ? 'text-blue-400 font-bold' : 'text-slate-500'
                        }`}
                      >
                        Processing
                      </span>
                    </div>

                    <div className="flex flex-col items-center text-center z-10">
                      <div
                        className={`w-4.5 h-4.5 rounded-full text-[9px] font-mono flex items-center justify-center font-bold ${
                          tk.status === 'takedown_success' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        4
                      </div>
                      <span className={`text-[8px] mt-1 ${tk.status === 'takedown_success' ? 'text-emerald-400 font-bold' : 'text-slate-500'}`}>
                        Clean ✅
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400">
                  {tk.status === 'detected' && 'Biometric match located. No legal erasure notice has been dispatched yet.'}
                  {tk.status === 'dispatched' && 'Erasure claim active. Coordinated Partner API is requesting frame coordinate blur re-rendering.'}
                  {tk.status === 'takedown_success' && 'Success! Platform CDN confirms dynamic blur coordinates injected into player video source.'}
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-900 justify-end">
              <button
                id={`draft-letter-btn-${tk.id}`}
                type="button"
                onClick={() => setSelectedLetterTakedown(tk)}
                className="text-[10px] bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 font-bold px-2.5 py-1 rounded transition"
              >
                Draft Legal Letter
              </button>

              {tk.status === 'detected' && (
                <button
                  id={`action-scrub-${tk.id}`}
                  type="button"
                  onClick={() => setTakedowns((prev) => prev.map((item) => (item.id === tk.id ? { ...item, status: 'dispatched' } : item)))}
                  className="bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold px-2.5 py-1 rounded transition"
                >
                  Dispatch Legal Takedown
                </button>
              )}
              {tk.status === 'dispatched' && (
                <button
                  id={`verify-scrub-${tk.id}`}
                  type="button"
                  onClick={() => setTakedowns((prev) => prev.map((item) => (item.id === tk.id ? { ...item, status: 'takedown_success' } : item)))}
                  className="bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 text-[10px] font-bold px-2.5 py-1 rounded transition"
                >
                  Confirm Removal Verify
                </button>
              )}
              <button
                id={`remove-scrub-log-${tk.id}`}
                type="button"
                onClick={() => setTakedowns((prev) => prev.filter((item) => item.id !== tk.id))}
                className="text-[10px] text-slate-500 hover:text-red-400 font-semibold px-1.5 py-1 transition"
              >
                Dismiss Log
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>

    <AnimatePresence>
      {selectedLetterTakedown && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.95, y: 15 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 15 }}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-xl w-full max-h-[85vh] overflow-y-auto space-y-4"
          >
            <div className="flex justify-between items-start">
              <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider font-sans">Legal Notice Generation</h4>
                <span className="text-[9px] font-mono text-slate-500">GDPR ARTICLE 17 &amp; UK DPA 2018 BYSTANDER COMPLIANCE</span>
              </div>
              <button
                onClick={() => setSelectedLetterTakedown(null)}
                className="text-slate-400 hover:text-white text-xs font-bold font-mono bg-slate-950/40 p-1 rounded px-2"
              >
                ✕ Close
              </button>
            </div>

            <div className="bg-slate-50 text-slate-900 p-5 rounded-xl border border-slate-300 font-serif text-xs leading-relaxed space-y-3 relative overflow-hidden shadow-inner">
              <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rotate-45 pointer-events-none"></div>
              <p className="font-sans font-bold text-[9px] uppercase tracking-widest text-indigo-900 border-b border-indigo-100 pb-1.5">
                OFFICIAL DEMAND FOR COORDINATED BIOMETRIC OBFUSCATION
              </p>

              <div>
                <p className="font-sans font-bold text-[9px] text-slate-500">TO:</p>
                <p className="font-sans font-semibold">Legal &amp; Privacy Compliance Operations Office ({selectedLetterTakedown.platform.toUpperCase()})</p>
              </div>

              <div>
                <p className="font-sans font-bold text-[9px] text-slate-500">SUBJECT:</p>
                <p className="font-semibold underline">Statutory Request for Face Coordinate Obfuscation under GDPR Article 17 &amp; DPA 2018</p>
              </div>

              <p className="pt-2">
                I am writing to formally exercise my statutory rights under <strong>GDPR Article 17 (Right to Erasure)</strong> and{' '}
                <strong>Section 47 of the United Kingdom Data Protection Act 2018 (DPA)</strong>.
              </p>

              <p>
                The BlurBubble Opt-Out indexer has matched my unique local biometric face vector templates with newly uploaded public media hosted on your server platform. No consent, authorization, or license was granted to record or transmit my physical identity.
              </p>

              <div className="bg-slate-100 p-2.5 rounded border border-slate-200 font-mono text-[10px] space-y-1 text-slate-700">
                <p>
                  <strong>Platform:</strong> {selectedLetterTakedown.platform.toUpperCase()}
                </p>
                <p className="truncate">
                  <strong>Media URL:</strong> {selectedLetterTakedown.url}
                </p>
                <p>
                  <strong>Matched Identity:</strong> Paul Stuart
                </p>
                <p>
                  <strong>Vector Hash:</strong> {selectedLetterTakedown.id}
                </p>
                <p>
                  <strong>Action Mandated:</strong> Coordinated Dynamic Face/Body Blur
                </p>
              </div>

              <p>
                I do not request complete removal of the creator's video. Instead, you are required to utilize the{' '}
                <strong>BlurBubble Bystander API protocol</strong> to automatically inject dynamic blur coordinates into your player CDN streams for the corresponding timestamps.
              </p>

              <p className="border-t border-slate-200 pt-3">
                Failure to apply the appropriate obfuscation filters within the statutory 30-day window will result in a formal escalation to the{' '}
                <strong>United Kingdom Information Commissioner's Office (ICO)</strong> and legal courts for civil digital trespass.
              </p>

              <div className="pt-3 font-sans text-[10px] text-slate-500 flex justify-between">
                <span>Signed: Paul Stuart (@paul_stuart)</span>
                <span>Dated: July 1, 2026</span>
              </div>
            </div>

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `GDPR Article 17 & UK DPA 2018 Demand Notice:\nPlatform: ${selectedLetterTakedown.platform.toUpperCase()}\nURL: ${selectedLetterTakedown.url}\nIdent: Paul Stuart\nAction: Coordinate facial coordinate blur at platform CDN.`
                  );
                  setCopiedNoticeSummary(true);
                  setTimeout(() => setCopiedNoticeSummary(false), 2500);
                }}
                className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg transition cursor-pointer"
              >
                {copiedNoticeSummary ? 'Copied Notice Summary ✓' : 'Copy Notice Summary'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCopiedNoticeSummary(false);
                  setSelectedLetterTakedown(null);
                }}
                className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs px-4 py-2 rounded-lg transition cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    <AnimatePresence>
      {editingAllowedItem && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.95, y: 15 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 15 }}
            className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-2xl space-y-5"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-blue-400" />
                  <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider font-mono">Smart Exemption Settings</span>
                </div>
                <h4 className="text-md font-bold text-white font-sans">{editingAllowedItem.name}</h4>
              </div>
              <button
                type="button"
                onClick={() => setEditingAllowedItem(null)}
                className="text-slate-400 hover:text-white text-sm bg-slate-950/80 border border-slate-800 px-2.5 py-1 rounded-lg font-mono transition"
              >
                [Close]
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <p className="text-[11px] text-slate-400 leading-normal">
                Establish conditional parameters and guardrails on this whitelist bypass to prevent accidental open-recording scenarios or unwanted exposure.
              </p>

              <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <div>
                      <span className="font-bold text-white block">Time-Window Constraint</span>
                      <span className="text-[10px] text-slate-500 font-medium">Only allow recording bypass within specific hours</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingAllowedItem({
                        ...editingAllowedItem,
                        timeConstraintEnabled: !editingAllowedItem.timeConstraintEnabled,
                      })
                    }
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      editingAllowedItem.timeConstraintEnabled ? 'bg-amber-500' : 'bg-slate-800'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        editingAllowedItem.timeConstraintEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {editingAllowedItem.timeConstraintEnabled && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Start Time</label>
                      <input
                        type="time"
                        value={editingAllowedItem.timeStart || '09:00'}
                        onChange={(e) =>
                          setEditingAllowedItem({
                            ...editingAllowedItem,
                            timeStart: e.target.value,
                          })
                        }
                        className="w-full bg-slate-905 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">End Time</label>
                      <input
                        type="time"
                        value={editingAllowedItem.timeEnd || '17:00'}
                        onChange={(e) =>
                          setEditingAllowedItem({
                            ...editingAllowedItem,
                            timeEnd: e.target.value,
                          })
                        }
                        className="w-full bg-slate-905 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-purple-400" />
                    <div>
                      <span className="font-bold text-white block">Identity Verification Lock</span>
                      <span className="text-[10px] text-slate-500 font-medium">Only allow if a specific registered identity is present</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingAllowedItem({
                        ...editingAllowedItem,
                        identityConstraintEnabled: !editingAllowedItem.identityConstraintEnabled,
                      })
                    }
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      editingAllowedItem.identityConstraintEnabled ? 'bg-purple-500' : 'bg-slate-800'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        editingAllowedItem.identityConstraintEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {editingAllowedItem.identityConstraintEnabled && (
                  <div className="pt-2">
                    <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Verify Against Family Member</label>
                    <select
                      value={editingAllowedItem.allowedIdentityId || 'fam-1'}
                      onChange={(e) =>
                        setEditingAllowedItem({
                          ...editingAllowedItem,
                          allowedIdentityId: e.target.value,
                        })
                      }
                      className="w-full bg-slate-905 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                    >
                      {familyMembers.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name} ({member.relation})
                        </option>
                      ))}
                    </select>
                    <p className="text-[10px] text-slate-500 mt-1.5 leading-normal">
                      Note: Secure peer-to-peer verification checks will continuously ping the chosen family member's active node beacon. If they are not nearby, bypass is auto-revoked.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setEditingAllowedItem(null)}
                className="flex-1 bg-slate-950 border border-slate-800 text-slate-400 hover:text-white font-bold py-2 rounded-xl transition text-center"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setAllowedList((prev) => prev.map((item) => (item.id === editingAllowedItem.id ? editingAllowedItem : item)));
                  setEditingAllowedItem(null);

                  window.dispatchEvent(
                    new CustomEvent('trigger-test-alert', {
                      detail: {
                        title: 'CONSTRAINTS UPDATED',
                        body: `Smart parameters configured successfully for ${editingAllowedItem.name}.`,
                        type: 'success',
                      },
                    })
                  );
                }}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-slate-950 font-bold py-2 rounded-xl transition text-center"
              >
                Save Parameters
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  </motion.div>
  );
};

export default BeaconScrubTab;
