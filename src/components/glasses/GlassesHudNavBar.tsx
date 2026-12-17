import React from 'react';
import { Camera, Map, Mic, Radio, ShieldX, Tv } from 'lucide-react';

interface GlassesHudNavBarProps {
  activeTab: 'webcam' | 'street' | 'scanner' | 'heatmap' | 'audio-lab';
  setActiveTab: (tab: 'webcam' | 'street' | 'scanner' | 'heatmap' | 'audio-lab') => void;
  showOpticsHud: boolean;
  setShowOpticsHud: (show: boolean) => void;
  showSimulatorLab: boolean;
  recordActive: boolean;
  setRecordActive: (active: boolean) => void;
  glassesTemp: number;
  confirmShutdown: boolean;
  setConfirmShutdown: (confirm: boolean) => void;
  setHardShutdownInProgress: (inProgress: boolean) => void;
  playHudSound: (type: 'beep' | 'success' | 'sweep' | 'shutdown' | 'alarm' | 'static') => void;
}

export const GlassesHudNavBar: React.FC<GlassesHudNavBarProps> = ({
  activeTab,
  setActiveTab,
  showOpticsHud,
  setShowOpticsHud,
  showSimulatorLab,
  recordActive,
  setRecordActive,
  glassesTemp,
  confirmShutdown,
  setConfirmShutdown,
  setHardShutdownInProgress,
  playHudSound,
}) => {
  return (
    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4 bg-slate-900/60 border border-slate-800 rounded-xl p-3 sm:p-4 backdrop-blur-md">
      <div className="flex overflow-x-auto sm:flex-wrap items-center justify-start gap-2 md:gap-3 w-full md:w-auto pb-1 sm:pb-0">
        <button
          id="tab-live-webcam"
          type="button"
          onClick={() => {
            setActiveTab('webcam');
            setShowOpticsHud(false);
            playHudSound('beep');
          }}
          className={`shrink-0 whitespace-nowrap min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'webcam' && !showOpticsHud
              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
              : 'text-slate-400 hover:text-white border border-transparent'
          }`}
        >
          <Camera className="w-4 h-4" />
          Photo &amp; Camera
        </button>
        <button
          id="tab-network-scanner"
          type="button"
          onClick={() => {
            setActiveTab('scanner');
            playHudSound('beep');
          }}
          className={`shrink-0 whitespace-nowrap min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'scanner'
              ? 'bg-slate-800 text-white border border-slate-700'
              : 'text-slate-400 hover:text-white border border-transparent'
          }`}
        >
          <Radio className="w-4 h-4 text-blue-400 animate-pulse" />
          Local Devices Finder
        </button>
        {showSimulatorLab && (
          <>
            <button
              type="button"
              onClick={() => {
                setActiveTab('webcam');
                setShowOpticsHud(true);
                playHudSound('beep');
              }}
              className={`shrink-0 whitespace-nowrap min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'webcam' && showOpticsHud
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Camera className="w-4 h-4 text-amber-400" />
              AR Optics HUD
            </button>
            <button
              id="tab-privacy-heatmap"
              type="button"
              onClick={() => {
                setActiveTab('heatmap');
                playHudSound('beep');
              }}
              className={`shrink-0 whitespace-nowrap min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'heatmap'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Map className="w-4 h-4 text-emerald-400" />
              Privacy Threat Map
            </button>
            <button
              id="tab-street-sim"
              type="button"
              onClick={() => {
                setActiveTab('street');
                playHudSound('beep');
              }}
              className={`shrink-0 whitespace-nowrap min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'street'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Tv className="w-4 h-4" />
              Virtual Street Sandbox
            </button>
            <button
              id="tab-audio-lab"
              type="button"
              onClick={() => {
                setActiveTab('audio-lab');
                playHudSound('beep');
              }}
              className={`shrink-0 whitespace-nowrap min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'audio-lab'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Mic className="w-4 h-4 text-purple-400 animate-pulse" />
              Vocal Scrambler Lab
            </button>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-6 font-mono text-[10px] text-slate-400 w-full md:w-auto">
        <div className="flex items-center gap-1.5 min-h-[40px]">
          <span className={`w-2 h-2 rounded-full ${recordActive ? 'bg-red-500 animate-pulse' : 'bg-slate-600'}`}></span>
          <button
            id="toggle-rec-btn"
            type="button"
            onClick={() => {
              setRecordActive(!recordActive);
              playHudSound('beep');
            }}
            className="uppercase tracking-wider hover:text-white min-h-[40px] cursor-pointer"
          >
            {recordActive ? 'REC ● AR_STREAM' : 'REC_PAUSED'}
          </button>
        </div>
        <div className="hidden sm:block">
          GLS_TEMP: <span className="text-white">{glassesTemp.toFixed(1)}°C</span>
        </div>
        <div className="hidden sm:block">
          DECENTRAL_NET: <span className="text-emerald-400 uppercase">SYNCHRONIZED</span>
        </div>

        <button
          id="hud-hard-shutdown-btn"
          type="button"
          onClick={() => {
            if (confirmShutdown) {
              setHardShutdownInProgress(true);
              setConfirmShutdown(false);
              playHudSound('shutdown');
            } else {
              setConfirmShutdown(true);
              playHudSound('alarm');
            }
          }}
          className={`min-h-[40px] sm:min-h-0 flex items-center gap-1.5 px-3 py-1.5 sm:py-1 rounded font-bold uppercase tracking-wider transition-all duration-200 hover:scale-105 active:scale-95 border cursor-pointer ${
            confirmShutdown
              ? 'bg-red-600 border-red-400 text-white animate-pulse shadow-[0_0_12px_rgba(239,68,68,0.7)]'
              : 'bg-red-950/45 border-red-900/50 text-red-400 hover:bg-red-900 hover:text-white hover:border-red-500 shadow-[0_0_8px_rgba(239,68,68,0.2)]'
          }`}
        >
          <ShieldX className={`w-3.5 h-3.5 ${confirmShutdown ? 'animate-bounce text-white' : 'text-red-500'}`} />
          {confirmShutdown ? 'CONFIRM WIPE ⚠️' : 'Hard Shutdown'}
        </button>
      </div>
    </div>
  );
};
