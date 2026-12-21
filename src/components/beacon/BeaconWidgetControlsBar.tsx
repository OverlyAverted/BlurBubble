import { Sliders } from 'lucide-react';
import type React from 'react';
import type { CitizenState } from '../../types';

interface BeaconWidgetControlsBarProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  showWidgetCustomizer: boolean;
  enabledWidgetIds: string[];
  widgetViewMode: 'scroll' | 'swipe';
  setWidgetViewMode: React.Dispatch<React.SetStateAction<'scroll' | 'swipe'>>;
  activeWidgetIndex: number;
  setActiveWidgetIndex: React.Dispatch<React.SetStateAction<number>>;
}

export function BeaconWidgetControlsBar({
  state,
  onChange,
  showWidgetCustomizer,
  enabledWidgetIds,
  widgetViewMode,
  setWidgetViewMode,
  activeWidgetIndex,
  setActiveWidgetIndex,
}: BeaconWidgetControlsBarProps) {
  return (
    <>
      {showWidgetCustomizer && (
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-mono font-bold text-white uppercase">
                Choose Optional Dashboard Widgets
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 font-mono">{enabledWidgetIds.length} widgets enabled</span>
              {enabledWidgetIds.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...state,
                      showPrivacyImpactScore: false,
                      showSignalHistory: false,
                      showBatteryWidget: false,
                      showSignalMap: false,
                    })
                  }
                  className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 transition cursor-pointer"
                >
                  Close All ✕
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {[
              {
                id: 'score',
                label: 'Privacy Impact Score',
                desc: 'Live numerical defense rating gauge',
                checked: !!state.showPrivacyImpactScore,
                toggle: () => onChange({ ...state, showPrivacyImpactScore: !state.showPrivacyImpactScore }),
              },
              {
                id: 'history',
                label: 'Signal Broadcast History',
                desc: 'Telemetry trend chart',
                checked: !!state.showSignalHistory,
                toggle: () => onChange({ ...state, showSignalHistory: !state.showSignalHistory }),
              },
              {
                id: 'battery',
                label: 'Hardware Battery & Health',
                desc: 'Beacon power meter & battery saver',
                checked: !!state.showBatteryWidget,
                toggle: () => onChange({ ...state, showBatteryWidget: !state.showBatteryWidget }),
              },
              {
                id: 'map',
                label: 'Spatial D3 Signal Map',
                desc: 'Interactive canvas radar radius',
                checked: !!state.showSignalMap,
                toggle: () => onChange({ ...state, showSignalMap: !state.showSignalMap }),
              },
            ].map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={w.toggle}
                className={`p-3 rounded-lg border text-left transition flex items-start justify-between gap-2 cursor-pointer ${
                  w.checked
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-white'
                    : 'bg-slate-950/60 border-slate-850 text-slate-400 hover:border-slate-800'
                }`}
              >
                <div>
                  <span className="text-xs font-bold block">{w.label}</span>
                  <span className="text-[9px] text-slate-500 block mt-0.5">{w.desc}</span>
                </div>
                <div
                  className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] shrink-0 mt-0.5 ${
                    w.checked ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-black' : 'border-slate-700 bg-slate-900'
                  }`}
                >
                  {w.checked ? '✓' : ''}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {enabledWidgetIds.length > 0 && (
        <div className="bg-slate-950 border border-slate-900 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              {widgetViewMode === 'swipe' ? <span className="text-sm">🎴</span> : <span className="text-sm">📜</span>}
            </div>
            <div className="text-left">
              <span className="text-[10px] font-extrabold text-slate-400 font-mono tracking-wider uppercase block">
                Dashboard Widget Display Mode
              </span>
              <span className="text-[11px] text-slate-500">
                {widgetViewMode === 'swipe'
                  ? `Swipable Deck active: swipe horizontally or click arrows to switch (Card ${
                      enabledWidgetIds.length ? activeWidgetIndex + 1 : 0
                    } of ${enabledWidgetIds.length})`
                  : 'Continuous Scroll active: all selected widgets are displayed in a continuous list'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {widgetViewMode === 'swipe' && enabledWidgetIds.length > 1 && (
              <div className="flex items-center gap-1.5 mr-2">
                <button
                  type="button"
                  onClick={() =>
                    setActiveWidgetIndex((prev) => (prev - 1 + enabledWidgetIds.length) % enabledWidgetIds.length)
                  }
                  className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/30 flex items-center justify-center transition text-xs font-bold cursor-pointer"
                  title="Previous Card"
                >
                  ⟨
                </button>
                <span className="text-[10px] font-mono font-bold text-slate-400 min-w-[2.5rem] text-center bg-slate-900/60 px-1.5 py-0.5 rounded border border-slate-800">
                  {activeWidgetIndex + 1} / {enabledWidgetIds.length}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveWidgetIndex((prev) => (prev + 1) % enabledWidgetIds.length)}
                  className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/30 flex items-center justify-center transition text-xs font-bold cursor-pointer"
                  title="Next Card"
                >
                  ⟩
                </button>
              </div>
            )}
            <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-850">
              <button
                type="button"
                onClick={() => setWidgetViewMode('swipe')}
                className={`px-3 py-1 rounded text-[9px] font-mono font-extrabold tracking-wider uppercase transition cursor-pointer ${
                  widgetViewMode === 'swipe'
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                🎴 Swipe Deck
              </button>
              <button
                type="button"
                onClick={() => setWidgetViewMode('scroll')}
                className={`px-3 py-1 rounded text-[9px] font-mono font-extrabold tracking-wider uppercase transition cursor-pointer ${
                  widgetViewMode === 'scroll'
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                📜 Scroll
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...state,
                  showPrivacyImpactScore: false,
                  showSignalHistory: false,
                  showBatteryWidget: false,
                  showSignalMap: false,
                })
              }
              className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 cursor-pointer shrink-0"
              title="Close all open telemetry widgets"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}
