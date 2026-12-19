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
  Sliders,
  X,
  Radio,
  Lock,
  Zap,
  FlaskConical,
} from 'lucide-react';
import { AppView, CitizenState, CitizenTabId, GlassesTabId, TechTabId } from '../../types';
import {
  getFilteredViewGroups,
  isAppView,
  isCitizenTab,
  isGlassesTab,
  isTechTab,
  VIEW_GROUPS,
} from '../../data/appViewGroups';
import { useI18n, languageNames, Language } from '../../lib/i18n';
import appLogo from '../../assets/images/app_logo.webp';

export interface AppNavigationHeaderProps {
  activeView: AppView;
  setActiveView: (v: AppView) => void;
  citizenTab: CitizenTabId;
  setCitizenTab: (tab: CitizenTabId) => void;
  glassesTab: GlassesTabId;
  setGlassesTab: (tab: GlassesTabId) => void;
  techTab: TechTabId;
  setTechTab: (tab: TechTabId) => void;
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
  const [isQuickToolsOpen, setIsQuickToolsOpen] = React.useState(false);
  const controlsContainerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!isViewSelectorOpen && !isQuickToolsOpen) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (controlsContainerRef.current && target && !controlsContainerRef.current.contains(target)) {
        setIsViewSelectorOpen(false);
        setIsQuickToolsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsViewSelectorOpen(false);
        setIsQuickToolsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isViewSelectorOpen, isQuickToolsOpen, setIsViewSelectorOpen]);

  const activeFullValue = `${activeView}:${activeView === 'citizen' ? citizenTab : activeView === 'glasses' ? glassesTab : activeView === 'tech' ? techTab : 'main'}`;
  let activeOption = null as (typeof VIEW_GROUPS)[number]['options'][number] | null;
  for (const group of VIEW_GROUPS) {
    const opt = group.options.find(o => o.value === activeFullValue);
    if (opt) {
      activeOption = opt;
      break;
    }
  }

  const hasPinnedHeaderShortcuts = Boolean(
    citizenState.showGuideButton ||
    citizenState.showEmergencyButton ||
    citizenState.showVoiceCommandsBar ||
    citizenState.showCopilotButton
  );

  return (
    <header className="border-b border-slate-900 bg-slate-950/85 sticky top-0 z-50 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex flex-col gap-2">
        <div className="flex flex-col sm:flex-row sm:flex-wrap xl:flex-nowrap items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shadow-lg shadow-emerald-500/5 overflow-hidden shrink-0">
              <img
                src={appLogo}
                alt="BlurBubble Logo"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-white font-sans truncate">BlurBubble™</h1>
                <span className="text-[9px] bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider font-mono shrink-0">
                  {t('app.version')}
                </span>
              </div>
              <p className="hidden xl:block text-[11px] text-slate-400 truncate max-w-[220px] leading-snug" title={t('app.subtitle')}>
                {t('app.subtitle')}
              </p>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800/80 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveView('citizen');
                setCitizenTab('overview');
                setIsViewSelectorOpen(false);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeView === 'citizen' && citizenTab === 'overview'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>Shield</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('glasses');
                setGlassesTab('webcam');
                setIsViewSelectorOpen(false);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeView === 'glasses'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5 shrink-0" />
              <span>Photo &amp; Camera</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('tech');
                setTechTab('safe_zone');
                setIsViewSelectorOpen(false);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeView === 'tech'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FileCode className="w-3.5 h-3.5 shrink-0" />
              <span>Safe Zone &amp; Vault</span>
            </button>

            {!!citizenState.showSimulatorLab && (
              <button
                type="button"
                onClick={() => {
                  setActiveView('audit');
                  setIsViewSelectorOpen(false);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeView === 'audit'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>Simulator Audit</span>
              </button>
            )}
          </nav>

          <div ref={controlsContainerRef} className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 w-full sm:w-auto sm:ml-auto min-w-0 relative">
            <div className="flex items-center gap-2 w-full sm:w-auto z-30">
              <button
                id="back-to-home-btn"
                type="button"
                onClick={() => {
                  setActiveView('citizen');
                  setCitizenTab('overview');
                  setIsViewSelectorOpen(false);
                  setIsQuickToolsOpen(false);
                  setIsCustomizerExpanded(false);
                }}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold transition-all border whitespace-nowrap ${
                  activeView === 'citizen' && citizenTab === 'overview'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 cursor-default'
                    : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:bg-slate-850 hover:text-white hover:border-slate-700 hover:shadow-[0_0_12px_rgba(16,185,129,0.15)] cursor-pointer'
                }`}
                title="Go back to the Main Dashboard"
              >
                <Home className={`w-3.5 h-3.5 shrink-0 ${activeView === 'citizen' && citizenTab === 'overview' ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span className="hidden xl:inline">{t('nav.home')}</span>
              </button>

              <button
                id="global-app-search-trigger"
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-slate-300 hover:text-white transition shadow-lg cursor-pointer group shrink-0 whitespace-nowrap"
                title="Search screens, settings, controls & tools (Ctrl+K)"
              >
                <Search className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform shrink-0" />
                <span className="hidden xl:inline">Search...</span>
                <kbd className="hidden xl:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-mono text-slate-400 bg-slate-950 border border-slate-800 rounded">
                  ⌘K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
              <div className={`relative flex-1 sm:flex-initial sm:w-44 md:w-48 xl:w-56 min-w-0 ${isViewSelectorOpen ? 'z-50' : 'z-30'}`}>
                <button
                  id="main-view-selector-trigger"
                  type="button"
                  onClick={() => {
                    setIsQuickToolsOpen(false);
                    setIsViewSelectorOpen(prev => !prev);
                  }}
                  className="w-full flex items-center justify-between gap-2 bg-slate-900/90 hover:bg-slate-900/100 px-3 py-2 rounded-xl border border-slate-800 text-left transition shadow-lg select-none cursor-pointer group focus:outline-none"
                >
                  <div className="flex items-center gap-2 overflow-hidden min-w-0">
                    <span className="text-slate-500 text-[10px] font-extrabold uppercase tracking-widest shrink-0">{t('nav.screen')}</span>
                    <div className="w-[1px] h-3.5 bg-slate-800 shrink-0" />
                    {!activeOption ? (
                      <span className="text-slate-400 text-xs font-bold truncate">{t('nav.selectView')}</span>
                    ) : (
                      <div className="flex items-center gap-1.5 overflow-hidden min-w-0">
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
                  <div className="absolute top-full left-0 right-0 sm:left-auto sm:right-0 mt-2 w-full sm:w-[min(390px,calc(100vw-2rem))] max-w-[calc(100vw-1.5rem)] bg-slate-950 border border-slate-700/90 rounded-2xl shadow-[0_24px_50px_rgba(0,0,0,0.85)] z-50 max-h-[min(480px,calc(100dvh-7.5rem))] overflow-y-auto animate-in fade-in duration-150 divide-y divide-slate-900 glow-emerald">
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
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-900/70 border-b border-slate-800/70">
                      <button
                        id="toggle-simulator-lab-screens-btn"
                        type="button"
                        onClick={() => setCitizenState(prev => ({ ...prev, showSimulatorLab: !prev.showSimulatorLab }))}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                          citizenState.showSimulatorLab
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        <FlaskConical className="w-3.5 h-3.5 text-amber-400" />
                        <span>Simulator Lab: {citizenState.showSimulatorLab ? 'ON' : 'OFF'}</span>
                      </button>
                      <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                        <button
                          type="button"
                          onClick={() => setExpandedGroups({ beacon: true, glasses: true, tech: true, simulator_lab: true })}
                          className="hover:text-emerald-400 transition cursor-pointer"
                        >
                          Expand All
                        </button>
                        <span className="text-slate-700">•</span>
                        <button
                          type="button"
                          onClick={() => setExpandedGroups({ beacon: false, glasses: false, tech: false, simulator_lab: false })}
                          className="hover:text-emerald-400 transition cursor-pointer"
                        >
                          Collapse
                        </button>
                      </div>
                    </div>

                    <div className="py-1">
                      {getFilteredViewGroups(!!citizenState.showSimulatorLab).map((group) => {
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
                                <span className="text-[10px] font-extrabold uppercase tracking-wider font-sans">
                                  {group.id === 'simulator_lab' ? group.label : t(`cat.${group.id}`)}
                                </span>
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
                                        if (isAppView(view)) {
                                          setActiveView(view);
                                          if (view === 'citizen' && tab && isCitizenTab(tab)) setCitizenTab(tab);
                                          else if (view === 'glasses' && tab && isGlassesTab(tab)) setGlassesTab(tab);
                                          else if (view === 'tech' && tab && isTechTab(tab)) setTechTab(tab);
                                        }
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
                                          {opt.capabilityTier === 'real' ? 'Core' : 'Lab'}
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
                  <div className="p-3 bg-slate-950 flex flex-col gap-3">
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

                    <button
                      id="toggle-simulator-lab-options-btn"
                      type="button"
                      onClick={() => setCitizenState(prev => ({ ...prev, showSimulatorLab: !prev.showSimulatorLab }))}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                        citizenState.showSimulatorLab
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                          : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2 text-xs font-bold">
                          <FlaskConical className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>Simulator Lab</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          RF propagation, AR street walk, audio crawler &amp; OEM tabs
                        </p>
                      </div>
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded shrink-0 ${
                        citizenState.showSimulatorLab ? 'bg-amber-400 text-slate-950' : 'bg-slate-950 text-slate-500 border border-slate-800'
                      }`}>
                        {citizenState.showSimulatorLab ? 'ON' : 'OFF'}
                      </span>
                    </button>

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
                            showPrivacyImpactScore: false,
                            showAuditLogs: false,
                            showVoiceCommandsBar: false,
                            showEmergencyButton: false,
                            showGuideButton: false,
                            showCopilotButton: false,
                            showSimplePresets: false,
                            showSimpleMasking: false,
                            showSimpleRadius: false,
                            showSimpleEntities: false,
                            showSimpleBackup: false,
                            showSimpleEmergency: false,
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
                            showSignalMap: true,
                            showSimplePresets: true,
                            showSimpleMasking: true,
                            showSimpleRadius: true,
                            showSimpleEntities: true,
                            showSimpleBackup: true,
                            showSimpleEmergency: true,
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
                        Home Cards &amp; Widgets
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 mb-3">
                        {[
                          { label: '1-Click Lifestyle Presets', active: !!citizenState.showSimplePresets, icon: Sparkles, toggle: () => setCitizenState(prev => ({ ...prev, showSimplePresets: !prev.showSimplePresets })) },
                          { label: 'Masking Style Card', active: !!citizenState.showSimpleMasking, icon: EyeOff, toggle: () => setCitizenState(prev => ({ ...prev, showSimpleMasking: !prev.showSimpleMasking })) },
                          { label: 'Protection Radius Card', active: !!citizenState.showSimpleRadius, icon: Radio, toggle: () => setCitizenState(prev => ({ ...prev, showSimpleRadius: !prev.showSimpleRadius })) },
                          { label: 'Protected Devices Strip', active: !!citizenState.showSimpleEntities, icon: Shield, toggle: () => setCitizenState(prev => ({ ...prev, showSimpleEntities: !prev.showSimpleEntities })) },
                          { label: 'Encrypted Backup Vault', active: !!citizenState.showSimpleBackup, icon: Lock, toggle: () => setCitizenState(prev => ({ ...prev, showSimpleBackup: !prev.showSimpleBackup })) },
                          { label: 'Emergency Cloak Bar', active: !!citizenState.showSimpleEmergency, icon: Zap, toggle: () => setCitizenState(prev => ({ ...prev, showSimpleEmergency: !prev.showSimpleEmergency })) },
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

                      <div className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider px-0.5 mb-1.5">
                        Header Shortcuts &amp; Telemetry Boxes
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {[
                          { label: 'Status Bar', active: citizenState.showTopBar !== false, icon: Eye, toggle: () => setCitizenState(prev => ({ ...prev, showTopBar: prev.showTopBar === false })) },
                          { label: 'Emergency Shield Button', active: !!citizenState.showEmergencyButton, icon: Shield, toggle: () => setCitizenState(prev => ({ ...prev, showEmergencyButton: !prev.showEmergencyButton })) },
                          { label: 'User Guide Button', active: !!citizenState.showGuideButton, icon: HelpCircle, toggle: () => setCitizenState(prev => ({ ...prev, showGuideButton: !prev.showGuideButton })) },
                          { label: 'AI Privacy Copilot Button', active: !!citizenState.showCopilotButton, icon: Bot, toggle: () => setCitizenState(prev => ({ ...prev, showCopilotButton: !prev.showCopilotButton })) },
                          { label: 'Camouflage Control Box', active: !!citizenState.showControlBar, icon: Settings, toggle: () => setCitizenState(prev => ({ ...prev, showControlBar: !prev.showControlBar })) },
                          { label: 'Telemetry Metrics Box', active: !!citizenState.showMetricsBar, icon: Activity, toggle: () => setCitizenState(prev => ({ ...prev, showMetricsBar: !prev.showMetricsBar })) },
                          { label: 'Privacy Audit Log Sidebar', active: !!citizenState.showAuditLogs, icon: FileText, toggle: () => setCitizenState(prev => ({ ...prev, showAuditLogs: !prev.showAuditLogs })) },
                          { label: 'Speech Alerts (Web Speech)', active: vocalAlertsEnabled, icon: vocalAlertsEnabled ? Volume2 : VolumeX, toggle: () => setVocalAlertsEnabled(!vocalAlertsEnabled) },
                          {
                            label: 'Voice Commands (Web Speech)',
                            active: !!citizenState.showVoiceCommandsBar,
                            icon: Mic,
                            toggle: () => setCitizenState(prev => ({ ...prev, showVoiceCommandsBar: !prev.showVoiceCommandsBar }))
                          },
                          { label: 'Signal History Panel', active: !!citizenState.showSignalHistory, icon: History, toggle: () => setCitizenState(prev => ({ ...prev, showSignalHistory: !prev.showSignalHistory })) },
                          { label: 'Gemini AI Threat Optimizer', active: !!citizenState.showThreatOptimizer, icon: Sparkles, toggle: () => setCitizenState(prev => ({ ...prev, showThreatOptimizer: !prev.showThreatOptimizer })) },
                          { label: 'Automated Shield Operations Hub', active: !!citizenState.showAutomationHub, icon: Bot, toggle: () => setCitizenState(prev => ({ ...prev, showAutomationHub: !prev.showAutomationHub })) },
                          { label: 'Privacy Impact Score', active: !!citizenState.showPrivacyImpactScore, icon: Award, toggle: () => setCitizenState(prev => ({ ...prev, showPrivacyImpactScore: !prev.showPrivacyImpactScore })) },
                          { label: 'Battery Status Overview', active: !!citizenState.showBatteryWidget, icon: Battery, toggle: () => setCitizenState(prev => ({ ...prev, showBatteryWidget: !prev.showBatteryWidget })) },
                          { label: 'D3 Signal Strength Map', active: !!citizenState.showSignalMap, icon: Map, toggle: () => setCitizenState(prev => ({ ...prev, showSignalMap: !prev.showSignalMap })) },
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

              {/* Streamlined Quick Menu Dropdown containing header shortcuts */}
              <div className={`relative shrink-0 ${isQuickToolsOpen ? 'z-50' : 'z-30'}`}>
                <button
                  id="header-quick-tools-dropdown-btn"
                  type="button"
                  onClick={() => {
                    setIsQuickToolsOpen(v => !v);
                    setIsViewSelectorOpen(false);
                  }}
                  className="min-h-[38px] sm:min-h-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-slate-300 hover:text-white transition cursor-pointer whitespace-nowrap"
                  title="Open Quick Tools, Emergency Shield, Guide, Voice & Widget Controls"
                >
                  <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Tools</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isQuickToolsOpen ? 'rotate-180 text-emerald-400' : ''}`} />
                </button>

                {isQuickToolsOpen && (
                  <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] bg-slate-950 border border-slate-700/90 rounded-2xl shadow-[0_24px_50px_rgba(0,0,0,0.85)] z-50 p-2 space-y-1 max-h-[min(440px,calc(100dvh-7.5rem))] overflow-y-auto">
                    <div className="px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 border-b border-slate-900 flex items-center justify-between">
                      <span>Quick Tools &amp; Shortcuts</span>
                      <button
                        type="button"
                        onClick={() => setIsQuickToolsOpen(false)}
                        aria-label="Close Quick Tools menu"
                        className="text-slate-500 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsQuickToolsOpen(false);
                        setShowHelpCenter(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 hover:text-blue-300 transition text-left cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span>User Guide &amp; Info</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsQuickToolsOpen(false);
                        if (citizenState.emergencyPrivacyActive) onDeactivateEmergencyShield();
                        else setShowEmergencyConfirm(true);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold transition text-left cursor-pointer ${
                        citizenState.emergencyPrivacyActive
                          ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                          : 'text-slate-200 hover:bg-slate-900 hover:text-red-300'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        <span>{citizenState.emergencyPrivacyActive ? 'Disarm Emergency Shield' : 'Emergency Shield'}</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsQuickToolsOpen(false);
                        setIsVoiceCommandModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 hover:text-emerald-300 transition text-left cursor-pointer"
                    >
                      <Mic className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Voice Commands</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsQuickToolsOpen(false);
                        setShowCopilot(!showCopilot);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 hover:text-emerald-300 transition text-left cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>AI Privacy Copilot</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setVocalAlertsEnabled(!vocalAlertsEnabled)}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 transition text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        {vocalAlertsEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
                        <span>Speech Alerts</span>
                      </span>
                      <span className={`text-[10px] font-mono ${vocalAlertsEnabled ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {vocalAlertsEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <button
                      id="tools-toggle-simulator-lab-btn"
                      type="button"
                      onClick={() => setCitizenState(prev => ({ ...prev, showSimulatorLab: !prev.showSimulatorLab }))}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold transition text-left cursor-pointer ${
                        citizenState.showSimulatorLab
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : 'text-slate-200 hover:bg-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <FlaskConical className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>Simulator Lab</span>
                      </span>
                      <span className={`text-[10px] font-mono ${citizenState.showSimulatorLab ? 'text-amber-300' : 'text-slate-500'}`}>
                        {citizenState.showSimulatorLab ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <div className="pt-1 border-t border-slate-900">
                      <button
                        type="button"
                        onClick={() => {
                          setIsQuickToolsOpen(false);
                          setIsCustomizerExpanded(true);
                          setIsViewSelectorOpen(true);
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 transition cursor-pointer"
                      >
                        <span>Customize Boxes &amp; Widgets</span>
                        <span>→</span>
                      </button>
                    </div>
                </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {hasPinnedHeaderShortcuts && (
          <div className="flex flex-wrap items-center justify-start sm:justify-end gap-2 pt-2 border-t border-slate-900/80">
          {citizenState.showGuideButton && (
            <div className="flex items-center gap-1 bg-slate-900/45 p-1 rounded-xl border border-slate-800/40 shrink-0">
              <button
                id="guide-toggle-btn"
                type="button"
                onClick={() => setShowHelpCenter(true)}
                className="min-h-[38px] sm:min-h-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all bg-blue-500/10 border border-blue-500/20 text-blue-400 hover:bg-blue-500 hover:text-slate-950 hover:border-blue-500 justify-center whitespace-nowrap cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>USER GUIDE &amp; INFO</span>
              </button>
              <button
                type="button"
                onClick={() => setCitizenState({ ...citizenState, showGuideButton: false })}
                className="min-h-[38px] min-w-[32px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                title="Hide User Guide button"
              >
                ✕
              </button>
            </div>
          )}

          {citizenState.showEmergencyButton && (
            <div className="flex items-center gap-1 bg-slate-900/45 p-1 rounded-xl border border-slate-800/40 shrink-0">
              <button
                id="emergency-toggle"
                type="button"
                onClick={() => {
                  if (citizenState.emergencyPrivacyActive) onDeactivateEmergencyShield();
                  else setShowEmergencyConfirm(true);
                }}
                className={`min-h-[38px] sm:min-h-0 flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-300 border justify-center whitespace-nowrap cursor-pointer ${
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
                className="min-h-[38px] min-w-[32px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                title="Hide Emergency Shield button"
              >
                ✕
              </button>
            </div>
          )}

          {!!citizenState.showVoiceCommandsBar && (
            <div className="flex items-center gap-1 bg-slate-900/45 p-1 rounded-xl border border-slate-800/40 shrink-0">
              <button
                id="btn-voice-command-header-trigger"
                type="button"
                onClick={() => setIsVoiceCommandModalOpen(true)}
                className="min-h-[38px] sm:min-h-0 flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all duration-300 border justify-center bg-slate-950/40 text-slate-300 border-slate-850 hover:text-emerald-300 hover:border-emerald-500/50 cursor-pointer whitespace-nowrap"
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
                className="min-h-[38px] min-w-[32px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                title="Hide Voice Command button"
              >
                ✕
              </button>
            </div>
          )}

          {citizenState.showCopilotButton && (
            <div className="flex items-center gap-1 bg-slate-900/45 p-1 rounded-xl border border-slate-800/40 shrink-0">
              <button
                id="ai-copilot-trigger-btn"
                type="button"
                onClick={() => setShowCopilot(!showCopilot)}
                className="min-h-[38px] sm:min-h-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 hover:text-white shadow-[0_0_15px_rgba(16,185,129,0.2)] transition cursor-pointer shrink-0 whitespace-nowrap"
                title="Open Gemini AI Tactical Privacy Copilot Chat"
              >
                <Bot className="w-4 h-4 text-emerald-400" />
                <span>AI COPILOT</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-400 text-slate-950 font-black">AI</span>
              </button>
              <button
                type="button"
                onClick={() => setCitizenState({ ...citizenState, showCopilotButton: false })}
                className="min-h-[38px] min-w-[32px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                title="Hide AI Copilot button"
              >
                ✕
              </button>
            </div>
          )}
          </div>
        )}
      </div>
    </header>
  );
};
