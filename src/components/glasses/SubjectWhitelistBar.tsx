import { Eye, EyeOff, Trash2, UserCheck, UserPlus } from 'lucide-react';
import React, { useState } from 'react';
import type { TrackedCameraZone } from '../../lib/liveVisionTracker';
import type { WhitelistedFaceEntry } from '../../lib/multiPersonWhitelist';

interface SubjectWhitelistBarProps {
  trackedZones: TrackedCameraZone[];
  keptTrackIds: string[];
  whitelist: WhitelistedFaceEntry[];
  onToggleKeepTrack: (trackId: string) => void;
  onEnrollTrack: (zone: TrackedCameraZone, label: string) => void;
  onDeleteWhitelistEntry: (id: string) => void;
}

export const SubjectWhitelistBar: React.FC<SubjectWhitelistBarProps> = ({
  trackedZones,
  keptTrackIds,
  whitelist,
  onToggleKeepTrack,
  onEnrollTrack,
  onDeleteWhitelistEntry,
}) => {
  const [newLabel, setNewLabel] = useState('');
  const [enrollingTrackId, setEnrollingTrackId] = useState<string | null>(null);

  return (
    <div
      id="subject-whitelist-bar"
      className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-semibold text-white">Live Subjects &amp; Opt-In Whitelist</span>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            · {trackedZones.length} active · {whitelist.length} saved locally
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          Stored only on this device
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {trackedZones.map((zone, idx) => {
          const isKept = keptTrackIds.includes(zone.id) || Boolean(zone.matchedWhitelistId);
          const matchedEntry = zone.matchedWhitelistId
            ? whitelist.find((w) => w.id === zone.matchedWhitelistId)
            : null;
          const displayLabel = matchedEntry?.label ?? zone.label ?? `Subject ${String.fromCharCode(65 + idx)}`;

          return (
            <div
              key={zone.id}
              className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/70 p-1"
            >
              <button
                id={`btn-subject-toggle-${zone.id}`}
                type="button"
                onClick={() => onToggleKeepTrack(zone.id)}
                className={`min-h-[38px] px-2.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
                  isKept
                    ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/40'
                    : 'bg-emerald-500/10 text-emerald-200 border border-emerald-500/30'
                }`}
                aria-pressed={isKept}
              >
                {isKept ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{displayLabel}</span>
                <span className="text-[10px] font-mono opacity-80">
                  {isKept ? 'Visible' : 'Blurred'}
                </span>
              </button>

              {!matchedEntry && (
                <button
                  type="button"
                  title={`Save ${displayLabel} to local opt-in whitelist`}
                  aria-label={`Save ${displayLabel} to whitelist`}
                  onClick={() => {
                    setEnrollingTrackId(zone.id === enrollingTrackId ? null : zone.id);
                    setNewLabel(displayLabel);
                  }}
                  className="min-h-[38px] min-w-[38px] rounded-md text-slate-400 hover:text-cyan-300 hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {enrollingTrackId && (
        <form
          className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800"
          onSubmit={(e) => {
            e.preventDefault();
            const target = trackedZones.find((z) => z.id === enrollingTrackId);
            if (!target || !newLabel.trim()) return;
            onEnrollTrack(target, newLabel.trim());
            setEnrollingTrackId(null);
            setNewLabel('');
          }}
        >
          <input
            id="input-whitelist-label"
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Name (e.g. Maya - Consent OK)"
            className="flex-1 min-w-[160px] min-h-[40px] rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
          <button
            id="btn-whitelist-save"
            type="submit"
            className="min-h-[40px] px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
          >
            Save Opt-In
          </button>
          <button
            type="button"
            onClick={() => setEnrollingTrackId(null)}
            className="min-h-[40px] px-3 rounded-lg border border-slate-700 text-xs text-slate-300 hover:text-white cursor-pointer"
          >
            Cancel
          </button>
        </form>
      )}

      {whitelist.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-800/80">
          {whitelist.map((entry) => (
            <span
              key={entry.id}
              className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/30 bg-cyan-950/20 px-2 py-1 text-[11px] text-cyan-200"
            >
              <span>{entry.label}</span>
              <button
                type="button"
                aria-label={`Remove ${entry.label} from whitelist`}
                onClick={() => onDeleteWhitelistEntry(entry.id)}
                className="text-cyan-400 hover:text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
