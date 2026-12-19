import { RefreshCw, Search, Sparkles, Video } from 'lucide-react';
import { motion } from 'motion/react';
import React, { useState } from 'react';
import { DEFAULT_SOCIAL_INTEGRATIONS, SocialIntegrationItem } from '../../data/privacyBeaconMocks';
import { sanitizeHttpUrl } from '../../lib/safeUrl';
import { CitizenState, WebTakedownRecord } from '../../types';
import { BeaconScrubModals } from './BeaconScrubModals';
import { AllowedListItem, BeaconScrubWhitelistSection } from './BeaconScrubWhitelistSection';

interface BeaconScrubTabProps {
  state: CitizenState;
  takedowns: WebTakedownRecord[];
  setTakedowns: React.Dispatch<React.SetStateAction<WebTakedownRecord[]>>;
  allowedList: AllowedListItem[];
  setAllowedList: React.Dispatch<React.SetStateAction<AllowedListItem[]>>;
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
  const [isScanningCrawler, setIsScanningCrawler] = useState(false);
  const [newScrubUrl, setNewScrubUrl] = useState('');
  const [newScrubPlatform, setNewScrubPlatform] = useState<'youtube' | 'tiktok' | 'instagram' | 'web_index'>('youtube');
  const [socialIntegrations, setSocialIntegrations] = useState<SocialIntegrationItem[]>(DEFAULT_SOCIAL_INTEGRATIONS);
  const [syncingAppId, setSyncingAppId] = useState<string | null>(null);
  const [isSimulatingUpload, setIsSimulatingUpload] = useState(false);
  const [simulationMsg, setSimulationMsg] = useState('');
  const [isAutoSweeping, setIsAutoSweeping] = useState(true);
  const [sweepIntensity, setSweepIntensity] = useState<'weekly' | 'daily' | 'realtime'>('daily');
  const [editingAllowedItem, setEditingAllowedItem] = useState<AllowedListItem | null>(null);
  const [selectedLetterTakedown, setSelectedLetterTakedown] = useState<WebTakedownRecord | null>(null);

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
      prev.map((app) =>
        app.id === id ? { ...app, status: 'handshake', handshakeLog: 'Initiating fresh OAuth handshake protocol...' } : app
      )
    );

    setTimeout(() => {
      setSocialIntegrations((prev) =>
        prev.map((app) =>
          app.id === id
            ? {
                ...app,
                status: 'connected',
                handshakeLog: 'Handshake successful. Verified 256-bit SHA face template sync.',
                lastChecked: 'Just Now',
              }
            : app
        )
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
      const mockUrls: Record<string, string> = {
        youtube: 'https://youtube.com/watch?v=scrub_' + Math.random().toString(36).substr(2, 8),
        instagram: 'https://instagram.com/reel/scrub_' + Math.random().toString(36).substr(2, 8),
        tiktok: 'https://tiktok.com/@creator/video/scrub_' + Math.random().toString(36).substr(2, 8),
      };

      const targetUrl = mockUrls[randomApp.id] || 'https://youtube.com/watch?v=scrub_generic';
      const newRecord: WebTakedownRecord = {
        id: 'tk-' + Date.now(),
        platform: (randomApp.id === 'youtube' || randomApp.id === 'tiktok' || randomApp.id === 'instagram'
          ? randomApp.id
          : 'web_index'),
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
                onChange={(e) => setSweepIntensity(e.target.value as 'weekly' | 'daily' | 'realtime')}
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

      <BeaconScrubWhitelistSection
        state={state}
        allowedList={allowedList}
        setAllowedList={setAllowedList}
        familyMembers={familyMembers}
        onEditItem={(item) => setEditingAllowedItem(item)}
      />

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
              onChange={(e) => setNewScrubPlatform(e.target.value as WebTakedownRecord['platform'])}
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
                const randomVideos: Array<{ platform: WebTakedownRecord['platform']; url: string }> = [
                  { platform: 'youtube', url: 'https://youtube.com/watch?v=k827y398df' },
                  { platform: 'tiktok', url: 'https://tiktok.com/@daily_vlog_world/video/902837429' },
                  { platform: 'instagram', url: 'https://instagram.com/p/Co8907ad822/' },
                ];
                const choice = randomVideos[Math.floor(Math.random() * randomVideos.length)];
                const newRec: WebTakedownRecord = {
                  id: 'tk-' + Date.now(),
                  platform: choice.platform,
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
                      href={sanitizeHttpUrl(tk.url)}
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

      <BeaconScrubModals
        selectedLetterTakedown={selectedLetterTakedown}
        setSelectedLetterTakedown={setSelectedLetterTakedown}
        editingAllowedItem={editingAllowedItem}
        setEditingAllowedItem={setEditingAllowedItem}
        setAllowedList={setAllowedList}
        familyMembers={familyMembers}
      />
    </motion.div>
  );
};

export default BeaconScrubTab;
