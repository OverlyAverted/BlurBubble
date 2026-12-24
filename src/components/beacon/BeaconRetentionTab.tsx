import React from 'react';
import { motion } from 'motion/react';
import {
  Info,
  Lock,
} from 'lucide-react';
import { CitizenState } from '../../types';

interface BeaconRetentionTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
}

export const BeaconRetentionTab: React.FC<BeaconRetentionTabProps> = ({
  state,
  onChange,
}) => {


  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
    <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2">
      <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
        <Lock className="w-4 h-4 text-emerald-400" />
        How Long My Data is Kept
      </h3>
      <p className="text-xs text-slate-400 leading-relaxed">
        Select your preferred data-retention preference stored inside your local opt-out policy profile and signed compliance exports.
      </p>
    </div>

    <div className="space-y-2.5">
      {([
        {
          value: 'zero_retention',
          label: 'Keep Absolutely No Records (Recommended)',
          desc: 'Instructs compliant receivers to process your opt-out token ephemerally and discard frames immediately.',
        },
        {
          value: 'encrypted_cache',
          label: 'Encrypted Count Only',
          desc: 'Permits anonymized tallying of blurred requests without storing raw imagery or identity attributes.',
        },
        {
          value: 'bystander_anonymous',
          label: 'Anonymous General Statistics',
          desc: 'Allows aggregate area privacy metrics to measure how many shields are active in a venue.',
        },
      ] as Array<{ value: CitizenState['dataRetentionPref']; label: string; desc: string }>).map((pref) => {
        const isActive = state.dataRetentionPref === pref.value;
        return (
          <button
            id={`retention-pref-${pref.value}`}
            key={pref.value}
            type="button"
            onClick={() => onChange({ ...state, dataRetentionPref: pref.value })}
            className={`w-full flex flex-col p-4 rounded-xl border text-left transition cursor-pointer ${
              isActive
                ? 'border-emerald-500/60 bg-emerald-950/10 text-white'
                : 'border-slate-800 bg-slate-950/10 hover:bg-slate-900/40 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-2">
              <div
                className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                  isActive ? 'border-emerald-400 bg-emerald-400' : 'border-slate-600'
                }`}
              >
                {isActive && <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />}
              </div>
              <span className="text-xs font-bold">{pref.label}</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1.5 pl-5 leading-normal">{pref.desc}</p>
          </button>
        );
      })}
    </div>

    <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl flex items-start gap-3 mt-4 text-xs text-slate-400">
      <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
      <p className="leading-relaxed font-sans">
        <strong>Capability Note:</strong> Your selection is saved locally in your browser and included in generated BB-BLE-v1 protocol declarations. External camera compliance depends on device adoption of the standard.
      </p>
    </div>
  </motion.div>
  );
};

export default BeaconRetentionTab;
