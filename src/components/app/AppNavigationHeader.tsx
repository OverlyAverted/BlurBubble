import React from 'react';
import {
  Shield,
  EyeOff,
  FileCode,
  FileText,
  Home,
  Search,
  ChevronDown,
  Grid3X3,
  Eye,
  HelpCircle,
  Settings,
  Activity,
  Volume2,
  VolumeX,
  Mic,
  History,
  Sparkles,
  Bot,
  Award,
  Battery,
  Map,
  Rocket,
  ShieldAlert,
} from 'lucide-react';
import { CitizenState } from '../../types';
import { VIEW_GROUPS } from '../../data/appNavigation';
import { useI18n, languageNames, Language } from '../../lib/i18n';
import appLogo from '../../assets/images/app_logo.webp';

export interface AppNavigationHeaderProps {
  activeView: 'citizen' | 'glasses' | 'tech' | 'audit';
  setActiveView: (v: 'citizen' | 'glasses' | 'tech' | 'audit') => void;
  citizenTab: string;
  setCitizenTab: (tab: any) => void;
  glassesTab: string;
  setGlassesTab: (tab: any) => void;
  techTab: string;
  setTechTab: (tab: any) => void;
  citizenState: CitizenState;
  setCitizenState: React.Dispatch<React.SetStateAction<CitizenState>>;
  isViewSelectorOpen: boolean;
  setIsViewSelectorOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isCustomizerExpanded: boolean;
  setIsCustomizerExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  expandedGroups: Record<string, boolean>;
  setExpandedGroups: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  vocalAlertsEnabled: boolean;
  setVocalAlertsEnabled: (v: boolean) => void;
  showCopilot: boolean;
  setShowCopilot: React.Dispatch<React.SetStateAction<boolean>>;
  setIsSearchOpen: (open: boolean) => void;
  setIsAppStoreLaunchModalOpen: (open: boolean) => void;
  setIsVoiceCommandModalOpen: (open: boolean) => void;
  setShowHelpCenter: (open: boolean) => void;
  setShowEmergencyConfirm: (open: boolean) => void;
  onDeactivateEmergencyShield: () => void;
}

export const AppNavigationHeader: React.FC<AppNavigationHeaderProps> = ({
  activeView,
  setActiveView,
  citizenTab,
  setCitizenTab,
  glassesTab,
  setGlassesTab,
  techTab,
  setTechTab,
  citizenState,
  setCitizenState,
  isViewSelectorOpen,
  setIsViewSelectorOpen,
  isCustomizerExpanded,
  setIsCustomizerExpanded,
  expandedGroups,
  setExpandedGroups,
  vocalAlertsEnabled,
  setVocalAlertsEnabled,
  showCopilot,
  setShowCopilot,
  setIsSearchOpen,
  setIsAppStoreLaunchModalOpen,
  setIsVoiceCommandModalOpen,
  setShowHelpCenter,
  setShowEmergencyConfirm,
  onDeactivateEmergencyShield,
}) => {
  const { language, setLanguage, t } = useI18n();

  const activeFullValue = `${activeView}:${activeView === 'citizen' ? citizenTab : activeView === 'glasses' ? glassesTab : activeView === 'tech' ? techTab : 'main'}`;
  let activeOption = null as (typeof VIEW_GROUPS)[number]['options'][number] | null;
  for (const group of VIEW_GROUPS) {
    const opt = group.options.find(o => o.value === activeFullValue);
    if (opt) {
      activeOption = opt;
      break;
    }
  }

  return (
    <header className="border-b border-slate-900 bg-slate-950/80 sticky top-0 z-50 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shadow-lg shadow-emerald-500/5 overflow-hidden shrink-0">
            <img
              src={appLogo}
              alt="BlurBubble Logo"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white font-sans">BlurBubble™</h1>
              <span className="text-[9px] bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider font-mono">
                {t('app.version')}
              </span>
            </div>
            <p className="text-xs text-slate-400">{t('app.subtitle')}</p>
          </div>
        </div>

        <nav className="hidden lg:flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              setActiveView('citizen');
              setCitizenTab('overview');
              setIsViewSelectorOpen(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeView === 'citizen' && citizenTab === 'overview'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Shield</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveView('glasses');
              setGlassesTab('webcam');
              setIsViewSelectorOpen(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeView === 'glasses'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>Camera &amp; HUD</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveView('tech');
              setTechTab('safe_zone');
              setIsViewSelectorOpen(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeView === 'tech'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Safe Zone &amp; Tech</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveView('audit');
              setIsViewSelectorOpen(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeView === 'audit'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Audit</span>
          </button>
        </nav>

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-2.5 w-full sm:w-auto relative">
          <div className="flex items-center gap-2 w-full sm:w-auto z-30">
            <button
              id="back-to-home-btn"
              type="button"
              onClick={() => {
                setActiveView('citizen');
                setCitizenTab('overview');
                setIsViewSelectorOpen(false);
                setIsCustomizerExpanded(false);
              }}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all border whitespace-nowrap ${
                activeView === 'citizen' && citizenTab === 'overview'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 cursor-default'
                  : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:bg-slate-850 hover:text-white hover:border-slate-700 hover:shadow-[0_0_12px_rgba(16,185,129,0.15)] cursor-pointer'
              }`}
              title="Go back to the Main Dashboard"
            >
              <Home className={`w-3.5 h-3.5 ${activeView === 'citizen' && citizenTab === 'overview' ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span className="hidden sm:inline">{t('nav.home')}</span>
            </button>

            <button
              id="global-app-search-trigger"
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-slate-300 hover:text-white transition shadow-lg cursor-pointer group shrink-0 whitespace-nowrap"
              title="Search screens, settings, controls & tools (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
              <span className="hidden md:inline">Search...</span>
              <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-mono text-slate-400 bg-slate-950 border border-slate-800 rounded">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className={`relative w-full sm:w-64 lg:w-72 shrink-0 ${isViewSelectorOpen ? 'z-50' : 'z-30'}`}>
            <button
              id="main-view-selector-trigger"
              type="button"
              onClick={() => setIsViewSelectorOpen(!isViewSelectorOpen)}
              className="w-full flex items-center justify-between gap-2 bg-slate-900/90 hover:bg-slate-900/100 px-3.5 py-2.5 rounded-xl border border-slate-800 text-left transition shadow-lg select-none cursor-pointer group focus:outline-none"
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <span className="text-slate-500 text-[10px] font-extrabold uppercase tracking-widest shrink-0">{t('nav.screen')}</span>
                <div className="w-[1px] h-3.5 bg-slate-800 shrink-0" />
                {!activeOption ? (
                  <span className="text-slate-400 text-xs font-bold">{t('nav.selectView')}</span>
                ) : (
                  <div className="flex items-center gap-1.5 overflow-hidden">
                    <span className="text-sm shrink-0 select-none">{activeOption.icon}</span>
                    <span className="text-xs font-bold text-slate-100 truncate">{t(`view.${activeOption.value.replace(':', '.')}`)}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0 text-slate-400 group-hover:text-slate-300">
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isViewSelectorOpen ? 'rotate-180 text-emerald-400' : ''}`} />
              </div>
            </button>

            {isViewSelectorOpen && (
              <div className="fixed inset-0 z-30" onClick={() => setIsViewSelectorOpen(false)} />
            )}

            {isViewSelectorOpen && (
              <div className="absolute top-full right-0 sm:right-auto sm:left-0 mt-2 w-full min-w-[310px] sm:min-w-[380px] max-w-[calc(100vw-2rem)] bg-slate-950/98 border border-slate-800/90 rounded-2xl shadow-2xl z-40 max-h-[480px] overflow-y-auto backdrop-blur-xl animate-in fade-in duration-150 divide-y divide-slate-900 glow-emerald">
                <div className="p-2 bg-slate-900/90 border-b border-slate-800/80 flex items-center justify-between gap-2 sticky top-0 z-10 backdrop-blur-md">
                  <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800/80 flex-1">
                    <button
                      id="dropdown-tab-screens-btn"
                      type="button"
                      onClick={() => setIsCustomizerExpanded(false)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer select-none whitespace-nowrap ${
                        !isCustomizerExpanded
                          ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.15)] font-black'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>📺</span>
                      <span>Screens</span>
                    </button>
                    <button
                      id="dropdown-tab-options-btn"
                      type="button"
                      onClick={() => setIsCustomizerExpanded(true)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer select-none whitespace-nowrap ${
                        isCustomizerExpanded
                          ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.15)] font-black'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>⚙️</span>
                      <span>Interface Options</span>
                    </button>
                  </div>
                </div>

                {!isCustomizerExpanded && (
                  <div>
                    <div className="flex items-center justify-between px-3.5 py-2 bg-slate-900/50 border-b border-slate-850/60 text-[10px] font-mono font-semibold text-slate-400">
                      <span>SECTIONS (REAL vs SIMULATOR LAB)</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedGroups({ beacon: true, glasses: true, tech: true, audit: true })}
                          className="hover:text-emerald-400 transition cursor-pointer"
                        >
                          Expand All
                        </button>
                        <span className="text-slate-700">•</span>
                        <button
                          type="button"
                          onClick={() => setExpandedGroups({ beacon: false, glasses: false, tech: false, audit: false })}
                          className="hover:text-emerald-400 transition cursor-pointer"
                        >
                          Collapse All
                        </button>
                      </div>
                    </div>

                    <div className="py-1">
                      {VIEW_GROUPS.map((group) => {
                        const isExpanded = !!expandedGroups[group.id];
                        return (
                          <div key={group.id} className="flex flex-col">
                            <button
                              type="button"
                              onClick={() => setExpandedGroups(prev => ({ ...prev, [group.id]: !prev[group.id] }))}
                              className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-950 hover:bg-slate-900/40 text-slate-400 hover:text-slate-200 transition cursor-pointer select-none text-left"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-sm select-none">{group.icon}</span>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider font-sans">{t(`cat.${group.id}`)}</span>
                              </div>
                              <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-emerald-400' : ''}`} />
                            </button>

                            {isExpanded && (
                              <div className="bg-slate-950/60 py-1 border-t border-slate-900/30">
                                {group.options.map((opt) => {
                                  const isSelected = opt.value === activeFullValue;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      onClick={() => {
                                        const [view, tab] = opt.value.split(':');
                                        setActiveView(view as any);
                                        if (view === 'citizen') setCitizenTab(tab as any);
                                        else if (view === 'glasses') setGlassesTab(tab as any);
                                        else if (view === 'tech') setTechTab(tab as any);
                                        setIsViewSelectorOpen(false);
                                      }}
                                      className={`w-full flex flex-col items-start gap-0.5 px-6 py-2 hover:bg-emerald-950/10 text-left transition border-l-2 ${
                                        isSelected
                                          ? 'bg-slate-900/50 border-emerald-500 text-white font-bold'
                                          : 'border-transparent text-slate-400 hover:text-white'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2 w-full">
                                        <div className="flex items-center gap-2 min-w-0">
                                          <span className="text-xs select-none">{opt.icon}</span>
                                          <span className="text-xs font-bold leading-tight truncate">{t(`view.${opt.value.replace(':', '.')}`)}</span>
                                        </div>
                                        <span
                                          className={`text-[9px] font-mono uppercase tracking-wider shrink-0 ${
                                            opt.capabilityTier === 'real' ? 'text-emerald-400' : 'text-amber-300/80'
                                          }`}
                                        >
                                          {opt.capabilityTier === 'real' ? 'Real Today' : 'Simulator'}
                                        </span>
                                      </div>
                                      <span className="text-[9px] text-slate-500 pl-5 leading-normal truncate w-full block font-medium">
                                        {t(`desc.${opt.value.replace(':', '.')}`)}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isCustomizerExpanded && (
                  <div className="p-3 bg-slate-950/90 flex flex-col gap-3 max-h-[380px] overflow-y-auto">
                    <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5">
                      <div className="flex items-center justify-between text-[9px] font-extrabold text-slate-400 uppercase tracking-wider px-0.5">
                        <span>Dashboard Experience</span>
                        <span className="text-emerald-400 font-mono font-bold">
                          {(citizenState.interfaceMode || 'simple') === 'simple' ? 'Simple Mode' : 'Tactical Pro'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCitizenState(prev => ({ ...prev, interfaceMode: 'simple' }))}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold font-mono transition flex items-center justify-center gap-1.5 cursor-pointer ${
                            (citizenState.interfaceMode || 'simple') === 'simple'
                              ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.2)] font-black'
                              : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>🌱</span>
                          <span>Simple Mode</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCitizenState(prev => ({ ...prev, interfaceMode: 'tactical' }))}
                          className={`py-1.5 px-2 rounded-lg text-xs font-bold font-mono transition flex items-center justify-center gap-1.5 cursor-pointer ${
                            citizenState.interfaceMode === 'tactical'
                              ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.2)] font-black'
                              : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>⚡</span>
                          <span>Tactical Pro</span>
                        </button>
                      </div>
                    </div>

                    <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80">
                      <div className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider px-0.5 mb-1.5 flex items-center justify-between">
                        <span>Choose Dashboard Layout Preset</span>
                        <span className="text-[8px] font-mono text-emerald-400">PRESETS</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setCitizenState(prev => ({
                            ...prev,
                            showMetricsBar: false,
                            showControlBar: false,
                            showBatteryWidget: false,
                            showSignalMap: false,
                            showSignalHistory: false,
                            showThreatOptimizer: false,
                            showAutomationHub: false,
                            showPrivacyImpactScore: false
                          }))}
                          className="py-2 px-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Shield className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Clean Home Screen</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCitizenState(prev => ({
                            ...prev,
                            showMetricsBar: true,
                            showControlBar: true,
                            showBatteryWidget: true,
                            showSignalMap: true
                          }))}
                          className="py-2 px-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded-xl text-xs text-slate-300 font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Grid3X3 className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Show All Widgets</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider px-0.5 mb-1.5">
                        Toggle Dashboard Boxes
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {[
                          { label: 'Status Bar', active: citizenState.showTopBar !== false, icon: Eye, toggle: () => setCitizenState(prev => ({ ...prev, showTopBar: prev.showTopBar === false })) },
                          { label: 'Emergency Shield Button', active: citizenState.showEmergencyButton !== false, icon: Shield, toggle: () => setCitizenState(prev => ({ ...prev, showEmergencyButton: prev.showEmergencyButton === false })) },
                          { label: 'User Guide Button', active: citizenState.showGuideButton !== false, icon: HelpCircle, toggle: () => setCitizenState(prev => ({ ...prev, showGuideButton: prev.showGuideButton === false })) },
                          { label: 'Camouflage Control Box', active: citizenState.showControlBar !== false, icon: Settings, toggle: () => setCitizenState(prev => ({ ...prev, showControlBar: prev.showControlBar === false })) },
                          { label: 'Telemetry Metrics Box', active: citizenState.showMetricsBar !== false, icon: Activity, toggle: () => setCitizenState(prev => ({ ...prev, showMetricsBar: prev.showMetricsBar === false })) },
                          { label: 'Speech Alerts (Web Speech)', active: vocalAlertsEnabled, icon: vocalAlertsEnabled ? Volume2 : VolumeX, toggle: () => setVocalAlertsEnabled(!vocalAlertsEnabled) },
                          {
                            label: 'Voice Commands (Web Speech)',
                            active: citizenState.showVoiceCommandsBar !== false,
                            icon: Mic,
                            toggle: () => {
                              setIsVoiceCommandModalOpen(true);
                              setCitizenState(prev => ({ ...prev, showVoiceCommandsBar: prev.showVoiceCommandsBar === false }));
                            }
                          },
                          { label: 'Signal History Panel', active: !!citizenState.showSignalHistory, icon: History, toggle: () => setCitizenState(prev => ({ ...prev, showSignalHistory: !prev.showSignalHistory })) },
                          { label: 'Gemini AI Threat Optimizer', active: !!citizenState.showThreatOptimizer, icon: Sparkles, toggle: () => setCitizenState(prev => ({ ...prev, showThreatOptimizer: !prev.showThreatOptimizer })) },
                          { label: 'Automated Shield Operations Hub', active: !!citizenState.showAutomationHub, icon: Bot, toggle: () => setCitizenState(prev => ({ ...prev, showAutomationHub: !prev.showAutomationHub })) },
                          { label: 'Privacy Impact Score', active: !!citizenState.showPrivacyImpactScore, icon: Award, toggle: () => setCitizenState(prev => ({ ...prev, showPrivacyImpactScore: !prev.showPrivacyImpactScore })) },
                          { label: 'Battery Status Overview', active: citizenState.showBatteryWidget !== false, icon: Battery, toggle: () => setCitizenState(prev => ({ ...prev, showBatteryWidget: prev.showBatteryWidget === false ? true : false })) },
                          { label: 'D3 Signal Strength Map', active: citizenState.showSignalMap !== false, icon: Map, toggle: () => setCitizenState(prev => ({ ...prev, showSignalMap: prev.showSignalMap === false ? true : false })) },
                        ].map((row) => {
                          const IconComp = row.icon;
                          return (
                            <button
                              key={row.label}
                              type="button"
                              onClick={row.toggle}
                              className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                row.active
                                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                  : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <IconComp className={`w-3.5 h-3.5 ${row.active ? 'text-emerald-400' : 'text-slate-500'}`} />
                                <span>{row.label}</span>
                              </div>
                              <span className={`w-1.5 h-1.5 rounded-full ${row.active ? 'bg-emerald-500' : 'bg-slate-700'}`} />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-slate-800/80 pt-2 flex flex-col gap-1.5">
                      <div className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider px-0.5 flex items-center gap-1">
                        <span>🌐</span>
                        <span>App Language</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['en', 'fr', 'de'] as Language[]).map((lang) => {
                          const isSelected = language === lang;
                          return (
                            <button
                              key={lang}
                              type="button"
                              onClick={() => setLanguage(lang)}
                              className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer select-none ${
                                isSelected
                                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.15)] font-black'
                                  : 'bg-slate-950/50 border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                              }`}
                            >
                              <span className="uppercase font-mono text-[10px]">{lang}</span>
                              <span className="text-[10px] truncate max-w-[50px]">{languageNames[lang].split(' ')[0]}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-slate-800/80 pt-2.5">
                      <button
                        id="app-store-launch-readiness-btn"
                        type="button"
                        onClick={() => {
                          setIsViewSelectorOpen(false);
                          setIsAppStoreLaunchModalOpen(true);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold font-mono bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 hover:text-white transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Rocket className="w-3.5 h-3.5 text-cyan-400" />
                          <span>App Store &amp; PWA Launch Center</span>
                        </div>
                        <span className="text-[10px] text-cyan-400 font-bold">OPEN ➔</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {citizenState.showGuideButton && (
            <div className="flex items-center gap-1 bg-slate-900/45 p-1 rounded-xl border border-slate-800/40 shrink-0 w-full sm:w-auto">
              <button
                id="guide-toggle-btn"
                type="button"
                onClick={() => setShowHelpCenter(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all bg-blue-500/10 border border-blue-500/20 text-blue-400 hover:bg-blue-500 hover:text-slate-950 hover:border-blue-500 flex-1 justify-center whitespace-nowrap"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>USER GUIDE &amp; INFO</span>
              </button>
              <button
                type="button"
                onClick={() => setCitizenState({ ...citizenState, showGuideButton: false })}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-colors"
                title="Hide User Guide button"
              >
                ✕
              </button>
            </div>
          )}

          {citizenState.showEmergencyButton && (
            <div className="flex items-center gap-1 bg-slate-900/45 p-1 rounded-xl border border-slate-800/40 shrink-0 w-full sm:w-auto">
              <button
                id="emergency-toggle"
                type="button"
                onClick={() => {
                  if (citizenState.emergencyPrivacyActive) onDeactivateEmergencyShield();
                  else setShowEmergencyConfirm(true);
                }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-300 border flex-1 justify-center whitespace-nowrap ${
                  citizenState.emergencyPrivacyActive
                    ? 'bg-red-500/20 text-red-400 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.35)] animate-pulse'
                    : 'bg-slate-950/40 text-slate-400 border-slate-850 hover:text-red-400 hover:border-red-500/50'
                }`}
              >
                <ShieldAlert className={`w-3.5 h-3.5 ${citizenState.emergencyPrivacyActive ? 'text-red-500' : 'text-slate-400'}`} />
                <span className="tracking-wide">EMERGENCY SHIELD</span>
              </button>
              <button
                type="button"
                onClick={() => setCitizenState({ ...citizenState, showEmergencyButton: false })}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-colors"
                title="Hide Emergency Shield button"
              >
                ✕
              </button>
            </div>
          )}

          {citizenState.showVoiceCommandsBar !== false && (
            <div className="flex items-center gap-1 bg-slate-900/45 p-1 rounded-xl border border-slate-800/40 shrink-0 w-full sm:w-auto">
              <button
                id="btn-voice-command-header-trigger"
                type="button"
                onClick={() => setIsVoiceCommandModalOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all duration-300 border flex-1 justify-center bg-slate-950/40 text-slate-300 border-slate-850 hover:text-emerald-300 hover:border-emerald-500/50 cursor-pointer whitespace-nowrap"
                title="Open Voice Command Engine (Web Speech API): 'BlurBubble emergency' & 'BlurBubble silence'"
              >
                <Mic className="w-3.5 h-3.5 text-emerald-400" />
                <span className="tracking-wide text-[11px]">VOICE CMD</span>
                <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/50 font-bold">
                  SPEECH API
                </span>
              </button>
              <button
                type="button"
                onClick={() => setCitizenState({ ...citizenState, showVoiceCommandsBar: false })}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-colors"
                title="Hide Voice Command button"
              >
                ✕
              </button>
            </div>
          )}

          {citizenState.showCopilotButton && (
            <button
              id="ai-copilot-trigger-btn"
              type="button"
              onClick={() => setShowCopilot(!showCopilot)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-bold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 hover:text-white shadow-[0_0_15px_rgba(16,185,129,0.2)] transition cursor-pointer shrink-0 whitespace-nowrap"
              title="Open Gemini AI Tactical Privacy Copilot Chat"
            >
              <Bot className="w-4 h-4 text-emerald-400" />
              <span>AI COPILOT</span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-400 text-slate-950 font-black">AI</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
