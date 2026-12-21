import {
  Award,
  Building2,
  Camera,
  ChevronDown,
  LayoutGrid,
  Sliders,
  Smartphone,
  X,
  Zap,
} from 'lucide-react';
import type { RefObject } from 'react';
import type { SimpleWidgetKey } from '../../data/simpleCitizenPresets';
import type { CitizenState } from '../../types';

export type SimpleDropdownId = 'none' | 'preset' | 'masking' | 'radius' | 'devices' | 'widgets' | 'actions';

interface SimpleShieldMenusBarProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  activeDropdown: SimpleDropdownId;
  setActiveDropdown: (next: SimpleDropdownId) => void;
  topControlsRef: RefObject<HTMLDivElement | null>;
  widgetItems: Array<{ key: SimpleWidgetKey; label: string; desc: string }>;
  openWidgetsCount: number;
  toggleWidget: (key: SimpleWidgetKey) => void;
  showQuickStart: boolean;
  setShowQuickStart: (next: boolean) => void;
  triggerFeedback: (msg: string) => void;
  openPassportModal: () => void;
  onSwitchToProMode?: () => void;
  onNavigateToTab?: (tab: string) => void;
  onOpenWebcam?: () => void;
  onOpenCommercialKit?: () => void;
  handleTriggerEmergencyCloak: () => void;
}

export function SimpleShieldMenusBar({
  state,
  onChange,
  activeDropdown,
  setActiveDropdown,
  topControlsRef,
  widgetItems,
  openWidgetsCount,
  toggleWidget,
  showQuickStart,
  setShowQuickStart,
  triggerFeedback,
  openPassportModal,
  onSwitchToProMode,
  onNavigateToTab,
  onOpenWebcam,
  onOpenCommercialKit,
  handleTriggerEmergencyCloak,
}: SimpleShieldMenusBarProps) {
  return (
    <div className="relative z-30 flex flex-col lg:flex-row lg:items-center justify-between p-2.5 bg-slate-900/90 border border-slate-800 rounded-2xl gap-2.5 shadow-lg">
      <div className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 w-full lg:w-auto">
        <button
          type="button"
          onClick={() => onChange({ ...state, interfaceMode: 'simple' })}
          className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-black transition cursor-pointer bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-center leading-tight"
        >
          <span className="shrink-0">🌱</span>
          <span>Simple Citizen Mode</span>
        </button>
        {onSwitchToProMode && (
          <button
            type="button"
            onClick={onSwitchToProMode}
            className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono font-bold transition cursor-pointer text-slate-400 hover:text-white text-center leading-tight"
            title="Switch to Tactical Pro Engineer Mode with full RF telemetry, charts, and hex registers"
          >
            <span className="shrink-0">⚡</span>
            <span>Pro &amp; Simulator Lab</span>
          </button>
        )}
      </div>

      <div ref={topControlsRef} className="flex flex-wrap items-center justify-between lg:justify-end gap-2 w-full lg:w-auto px-0.5">
        <div className="relative">
          <button
            id="simple-widgets-dropdown-btn"
            type="button"
            onClick={() => setActiveDropdown(activeDropdown === 'widgets' ? 'none' : 'widgets')}
            className={`flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl text-xs font-mono font-bold border transition cursor-pointer whitespace-nowrap ${
              activeDropdown === 'widgets'
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-300'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Widgets</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-800 text-emerald-400">
              {openWidgetsCount}/{widgetItems.length}
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${activeDropdown === 'widgets' ? 'rotate-180' : ''}`} />
          </button>

          {activeDropdown === 'widgets' && (
            <div className="absolute left-0 lg:left-auto lg:right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] max-h-[min(420px,calc(100dvh-10rem))] overflow-y-auto bg-slate-950 border border-slate-700/90 rounded-2xl shadow-[0_24px_50px_rgba(0,0,0,0.85)] z-50 p-3 space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-slate-400">
                  Home Screen Widgets
                </span>
                <button
                  type="button"
                  onClick={() => setActiveDropdown('none')}
                  className="text-slate-500 hover:text-white cursor-pointer"
                  aria-label="Close widgets menu"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onChange({
                      ...state,
                      showSimplePresets: false,
                      showSimpleMasking: false,
                      showSimpleRadius: false,
                      showSimpleEntities: false,
                      showSimpleBackup: false,
                      showSimpleEmergency: false,
                      showControlBar: false,
                      showMetricsBar: false,
                    });
                    setActiveDropdown('none');
                    triggerFeedback('Minimal home screen enabled');
                  }}
                  className="py-1.5 px-2 rounded-lg text-[10px] font-mono font-bold bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 cursor-pointer"
                >
                  Clean View
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange({
                      ...state,
                      showSimplePresets: true,
                      showSimpleMasking: true,
                      showSimpleRadius: true,
                      showSimpleEntities: true,
                      showSimpleBackup: true,
                      showSimpleEmergency: true,
                    });
                    setActiveDropdown('none');
                    triggerFeedback('All home cards opened');
                  }}
                  className="py-1.5 px-2 rounded-lg text-[10px] font-mono font-bold bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
                >
                  Show All Cards
                </button>
              </div>

              <div className="space-y-1 max-h-64 overflow-y-auto pr-0.5">
                {widgetItems.map((item) => {
                  const enabled = !!state[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleWidget(item.key)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left border transition cursor-pointer ${
                        enabled
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                          : 'bg-slate-900/50 border-slate-850 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{item.label}</div>
                        <div className="text-[10px] text-slate-500 truncate">{item.desc}</div>
                      </div>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center text-[10px] shrink-0 border ${
                          enabled
                            ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-black'
                            : 'border-slate-700 bg-slate-950'
                        }`}
                      >
                        {enabled ? '✓' : ''}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    const next = !showQuickStart;
                    setShowQuickStart(next);
                    try {
                      localStorage.setItem('bb_quickstart_done', next ? '0' : '1');
                    } catch {}
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left border transition cursor-pointer ${
                    showQuickStart
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                      : 'bg-slate-900/50 border-slate-850 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">Quick Privacy Setup</div>
                    <div className="text-[10px] text-slate-500 truncate">3-choice setup wizard</div>
                  </div>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center text-[10px] shrink-0 border ${
                      showQuickStart
                        ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-black'
                        : 'border-slate-700 bg-slate-950'
                    }`}
                  >
                    {showQuickStart ? '✓' : ''}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            id="simple-actions-dropdown-btn"
            type="button"
            onClick={() => setActiveDropdown(activeDropdown === 'actions' ? 'none' : 'actions')}
            className={`flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl text-xs font-mono font-bold border transition cursor-pointer whitespace-nowrap ${
              activeDropdown === 'actions'
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 text-emerald-300'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Actions</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${activeDropdown === 'actions' ? 'rotate-180' : ''}`} />
          </button>

          {activeDropdown === 'actions' && (
            <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] max-h-[min(420px,calc(100dvh-10rem))] overflow-y-auto bg-slate-950 border border-slate-700/90 rounded-2xl shadow-[0_24px_50px_rgba(0,0,0,0.85)] z-50 p-2 space-y-1">
              <div className="px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 border-b border-slate-900 flex items-center justify-between">
                <span>Quick Tools &amp; Kits</span>
                <button
                  type="button"
                  onClick={() => setActiveDropdown('none')}
                  className="text-slate-500 hover:text-white cursor-pointer"
                  aria-label="Close actions menu"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveDropdown('none');
                  openPassportModal();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-emerald-300 hover:bg-slate-900 transition text-left cursor-pointer"
              >
                <Award className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>My Privacy Passport</span>
              </button>

              {onOpenWebcam && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveDropdown('none');
                    onOpenWebcam();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 hover:text-emerald-300 transition text-left cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Blur Photo / Camera</span>
                </button>
              )}

              {onOpenCommercialKit && (
                <button
                  type="button"
                  id="btn-simple-open-safe-zone-kit"
                  onClick={() => {
                    setActiveDropdown('none');
                    onOpenCommercialKit();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-cyan-300 hover:bg-slate-900 transition text-left cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Safe Zone Placard Kit</span>
                </button>
              )}

              {onNavigateToTab && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveDropdown('none');
                    onNavigateToTab('tags');
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 transition text-left cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>Manage All Devices &amp; Tags</span>
                </button>
              )}

              {onSwitchToProMode && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveDropdown('none');
                    onSwitchToProMode();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-900 transition text-left cursor-pointer"
                >
                  <Sliders className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Pro Tools (20+ Modules)</span>
                </button>
              )}

              <div className="pt-1 border-t border-slate-900">
                <button
                  type="button"
                  onClick={() => {
                    setActiveDropdown('none');
                    handleTriggerEmergencyCloak();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-bold text-rose-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 transition text-left cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Emergency Ghost Cloak (50m)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
