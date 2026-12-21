import { Download, Globe, Search } from 'lucide-react';

export type OemCrawlerPlatform =
  | 'all'
  | 'youtube'
  | 'tiktok'
  | 'spotify'
  | 'instagram'
  | 'microsoft'
  | 'openai';

export const PATCH_ENTRIES = [
  { key: 'apple', badge: 'iOS CoreMedia SDK', title: 'Apple CoreMedia / AVFoundation Patch', desc: 'Intercept camera sessions inside UIKit/AVKit on iOS 16+. Automatically pixelates faces matching BLE Opt-Out envelopes.' },
  { key: 'google', badge: 'Android Camera2 OS', title: 'Google Android Camera2 API Extension', desc: 'Android AOSP compliant HAL filter hook operating on Pixel & Samsung mobile processors natively.' },
  { key: 'gopro', badge: 'GoPro Firmware', title: 'GoPro Hero 11/12/13 Compliant Firmware', desc: 'Firmware payload for GP2 SoC intercepting action video streams with fast mosaic redaction filters.' },
  { key: 'meta', badge: 'Meta Glasses OS', title: 'Meta Horizon Glasses / Ray-Ban Patch', desc: 'Direct integration for smart glasses camera loops applying micro-blur boundaries on opt-out wearers.' },
  { key: 'dji', badge: 'DJI SDK', title: 'DJI Drone Gimbal & Video SDK Patch', desc: 'Integrates drone flight controllers with physical opt-out boundaries during aerial capture.' },
  { key: 'microsoft', badge: 'Microsoft HoloLens', title: 'Microsoft HoloLens / Spatial SDK Patch', desc: 'Integrates Windows Holographic OS & OpenXR runtime layers with BlurBubble spatial redaction.' },
  { key: 'sony', badge: 'Sony ISP Firmware', title: 'Sony Alpha / IMX Sensor SDK Patch', desc: 'BIONZ XR microcode hook applying hardware obfuscation at IMX sensor ISP registers.' },
  { key: 'samsung', badge: 'Samsung Knox HAL', title: 'Samsung Galaxy Knox SDK Patch', desc: 'Low-level integration with Samsung Knox platform enclaves rendering system-wide opt-out blurs.' },
  { key: 'ai_vision', badge: 'AI Vision Models', title: 'Global AI Vision Compliance Hook', desc: 'Scrubs or blurs registered commitment tokens at multi-modal model gateways before visual inference.' },
  { key: 'pro_optics', badge: 'Pro Camera ISP', title: 'Canon, Nikon & RED ISP Firmware', desc: 'Low-level ISP hook enforcing raw sensor redaction before writing cinema frames to storage.' },
  { key: 'depth_sensors', badge: 'LiDAR & IR Sensors', title: 'LiDAR, ToF & Infrared Depth Patch', desc: 'Scrambles 3D point cloud coordinate grids surrounding registered opt-out beacons.' },
];

interface OemCrawlersPanelProps {
  crawlerPlatform: OemCrawlerPlatform;
  setCrawlerPlatform: (platform: OemCrawlerPlatform) => void;
  crawlerScanProgress: number;
  crawlerResultsCount: number;
  crawlerScanning: boolean;
  onStartScan: () => void;
  crawlerLogs: string[];
}

export function OemCrawlersPanel({
  crawlerPlatform,
  setCrawlerPlatform,
  crawlerScanProgress,
  crawlerResultsCount,
  crawlerScanning,
  onStartScan,
  crawlerLogs,
}: OemCrawlersPanelProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5 bg-slate-900/40 border border-slate-800 p-6 rounded-2xl space-y-6">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Search className="w-4 h-4 text-cyan-400" />
            Compliance Audit Spider
          </h3>
          <p className="text-xs text-slate-400 mt-1 font-sans">
            Simulated retroactive audit flow showing how platform upload indices trigger retrospective redaction when unredacted media is spotted.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] text-slate-500 uppercase font-bold block">Target Platform Directory</label>
            <select
              value={crawlerPlatform}
              onChange={(e) => setCrawlerPlatform(e.target.value as OemCrawlerPlatform)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
            >
              <option value="all">Global (YouTube, TikTok, Spotify, Apple Podcasts, Instagram, Azure, OpenAI)</option>
              <option value="youtube">YouTube Video Directory only</option>
              <option value="tiktok">TikTok Video Feed only</option>
              <option value="spotify">Spotify Streaming Directory</option>
              <option value="instagram">Instagram Reels feed</option>
              <option value="microsoft">Microsoft Azure Cognitive Indexer</option>
              <option value="openai">OpenAI GPT-4o Vision API</option>
            </select>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-slate-500">Scan Progress:</span>
              <span className="text-white font-bold tabular-nums">{crawlerScanProgress}%</span>
            </div>
            <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
              <div
                className="bg-gradient-to-r from-cyan-400 to-blue-500 h-full transition-all duration-300"
                style={{ width: `${crawlerScanProgress}%` }}
              />
            </div>

            <div className="flex justify-between items-center text-xs font-mono pt-1">
              <span className="text-slate-500">Compliance Breaches Found:</span>
              <span className={`font-bold font-mono tabular-nums ${crawlerResultsCount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {crawlerResultsCount} videos/podcasts
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartScan}
            disabled={crawlerScanning}
            className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 border cursor-pointer whitespace-nowrap ${
              crawlerScanning
                ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20'
            }`}
          >
            <Search className="w-4 h-4" />
            {crawlerScanning ? 'Auditing Public Nodes...' : 'Launch Decentralized Crawler Sweep'}
          </button>
        </div>
      </div>

      <div className="lg:col-span-7 bg-slate-900/40 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between space-y-6">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-cyan-400" />
            Distributed Scraper Audit Feed
          </h3>
          <p className="text-xs text-slate-400 mt-1 font-sans">
            Simulated compliance trace as the crawler audits streaming indices and dispatches retrospective redaction hooks.
          </p>
        </div>

        <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 font-mono text-[10px] text-slate-400 space-y-2 h-64 overflow-y-auto">
          {crawlerLogs.length > 0 ? (
            crawlerLogs.map((log, idx) => (
              <div key={idx} className="border-l-2 border-cyan-900 pl-2.5 leading-relaxed">
                {log}
              </div>
            ))
          ) : (
            <div className="text-slate-600 italic text-center py-16">
              No active crawl running. Trigger the crawler to scan streaming indices.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface OemPatchesPanelProps {
  patchInstallState: Record<string, 'ready' | 'downloading' | 'verifying' | 'installed'>;
  patchConsoleLogs: string[];
  onTriggerPatchDownload: (platform: string) => void;
}

export function OemPatchesPanel({
  patchInstallState,
  patchConsoleLogs,
  onTriggerPatchDownload,
}: OemPatchesPanelProps) {
  return (
    <div className="space-y-6">
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
        <h3 className="text-base font-semibold text-white flex items-center gap-2">
          <Download className="w-4 h-4 text-cyan-400" />
          OEM Device Firmware &amp; Micro-Code Distribution
        </h3>
        <p className="text-xs text-slate-400 mt-1 leading-relaxed font-sans">
          Select a hardware model or OS framework to simulate applying the compliant BlurBubble firmware micro-code hook.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {PATCH_ENTRIES.map((entry) => {
          const state = patchInstallState[entry.key] || 'ready';
          return (
            <div
              key={entry.key}
              className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-mono font-bold text-slate-500 uppercase">{entry.badge}</span>
                  <span className={`text-[9px] font-mono font-bold uppercase ${state === 'installed' ? 'text-emerald-400' : 'text-slate-400'}`}>
                    {state}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white">{entry.title}</h4>
                <p className="text-[11px] text-slate-400 leading-normal font-sans">{entry.desc}</p>
              </div>

              <button
                type="button"
                onClick={() => onTriggerPatchDownload(entry.key)}
                disabled={state !== 'ready'}
                className={`w-full py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  state === 'ready'
                    ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20'
                    : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                {state === 'ready' ? 'Apply Compliant Patch' : state}
              </button>
            </div>
          );
        })}

        <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl flex flex-col justify-between space-y-3">
          <div className="space-y-1">
            <span className="text-[9px] font-mono text-slate-500 uppercase block">OEM Patch Server Output</span>
            <div className="bg-slate-950 h-24 overflow-y-auto font-mono text-[9px] text-cyan-400/80 leading-relaxed pt-1.5">
              {patchConsoleLogs.length > 0 ? (
                patchConsoleLogs.slice(-4).map((log, i) => <div key={i}>{log}</div>)
              ) : (
                <div className="text-slate-600 italic">No patches compiled yet. Select an OEM target to run verification.</div>
              )}
            </div>
          </div>
          <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono pt-1.5 border-t border-slate-900 shrink-0">
            <span>Server: compliant.blurbubble.org</span>
            <span className="text-emerald-400 font-bold">ONLINE</span>
          </div>
        </div>
      </div>
    </div>
  );
}
