import { Award, Building2, Camera, CheckCircle2, ShieldPlus, UserCheck, Video } from 'lucide-react';
import React from 'react';
import { CitizenState } from '../../types';

interface QuickStartChecklistProps {
  state: CitizenState;
  onApplyTrack: (track: 'myself' | 'family' | 'creator') => void;
  onLaunchBlur: () => void;
  onLaunchPassport: () => void;
  onLaunchSafeZone: () => void;
  onDismiss: () => void;
}

export const QuickStartChecklist: React.FC<QuickStartChecklistProps> = ({
  state,
  onApplyTrack,
  onLaunchBlur,
  onLaunchPassport,
  onLaunchSafeZone,
  onDismiss,
}) => {
  const progress = state.onboardingStepsCompleted || {};
  const completedCount = [progress.blur, progress.passport, progress.safeZone].filter(Boolean).length;

  const coreActions = [
    {
      id: 'quickstart-step-blur',
      label: 'Try Live Photo Blur',
      detail: 'Zero-EXIF on-device redaction',
      done: Boolean(progress.blur),
      icon: Camera,
      onClick: onLaunchBlur,
    },
    {
      id: 'quickstart-step-passport',
      label: 'Issue Privacy Passport',
      detail: 'ECDSA P-256 verifiable pass',
      done: Boolean(progress.passport),
      icon: Award,
      onClick: onLaunchPassport,
    },
    {
      id: 'quickstart-step-safezone',
      label: 'Create Safe-Zone Sign',
      detail: 'Printable doorway QR placard',
      done: Boolean(progress.safeZone),
      icon: Building2,
      onClick: onLaunchSafeZone,
    },
  ] as const;

  return (
    <section
      id="quick-start-checklist"
      aria-label="Quick Start Privacy Setup"
      className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
            Quick Start <span aria-hidden="true">·</span> {completedCount} of 3 completed
          </p>
          <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
            Protect yourself right away or jump straight to a core tool
          </h3>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close Quick Privacy Setup"
          title="Dismiss Quick Start"
          className="text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors text-xs font-medium px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shrink-0 cursor-pointer whitespace-nowrap"
        >
          Dismiss
        </button>
      </div>

      {/* Step 1: 1-Click Preset Tracks */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => onApplyTrack('myself')}
          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 hover:bg-emerald-50/70 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 text-left transition-colors cursor-pointer flex items-center gap-3 min-h-[44px]"
        >
          <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">Protect Myself</div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">15m face blur &amp; mic defense</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => onApplyTrack('family')}
          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 hover:bg-emerald-50/70 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 text-left transition-colors cursor-pointer flex items-center gap-3 min-h-[44px]"
        >
          <ShieldPlus className="w-4 h-4 text-cyan-700 dark:text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">Family &amp; Kids Tags</div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">20m magic removal + alerts</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => onApplyTrack('creator')}
          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 hover:bg-emerald-50/70 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 text-left transition-colors cursor-pointer flex items-center gap-3 min-h-[44px]"
        >
          <Video className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">Creator / Studio</div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">8m close cloak + audio watermark</div>
          </div>
        </button>
      </div>

      {/* Step 2: Direct One-Click Launch Actions */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {coreActions.map((step, idx) => {
          const Icon = step.done ? CheckCircle2 : step.icon;
          return (
            <button
              key={step.id}
              id={step.id}
              type="button"
              onClick={step.onClick}
              className={`px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2.5 min-h-[44px] ${
                step.done
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500/40 text-emerald-900 dark:text-emerald-200'
                  : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 text-slate-800 dark:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    step.done ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">
                    {idx + 1}. {step.label}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">{step.detail}</div>
                </div>
              </div>
              <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 shrink-0 whitespace-nowrap">
                {step.done ? 'Done' : 'Open'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
