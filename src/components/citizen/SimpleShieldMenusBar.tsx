import { useOptionalI18n } from '../../lib/i18n';
import type { CitizenState } from '../../types';

export type SimpleDropdownId = 'none' | 'preset' | 'masking' | 'radius' | 'devices';

interface SimpleShieldMenusBarProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onSwitchToProMode?: () => void;
}

export function SimpleShieldMenusBar({
  state,
  onChange,
  onSwitchToProMode,
}: SimpleShieldMenusBarProps) {
  const { t } = useOptionalI18n();

  return (
    <div className="relative z-30 flex">
      <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-slate-900/90 rounded-2xl border border-slate-800 shadow-sm w-full sm:w-fit">
        <button
          type="button"
          onClick={() => onChange({ ...state, interfaceMode: 'simple' })}
          className="min-h-[40px] sm:min-h-[36px] flex items-center justify-center px-4 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 whitespace-nowrap"
        >
          {t('simple.modeSimple')}
        </button>
        {onSwitchToProMode && (
          <button
            type="button"
            onClick={onSwitchToProMode}
            className="min-h-[40px] sm:min-h-[36px] flex items-center justify-center px-4 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer text-slate-400 hover:text-white whitespace-nowrap"
            title="Switch to Tactical Pro Engineer Mode with full RF telemetry, charts, and hex registers"
          >
            {t('simple.modePro')}
          </button>
        )}
      </div>
    </div>
  );
}
