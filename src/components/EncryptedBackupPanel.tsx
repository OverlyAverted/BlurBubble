import React, { useState } from 'react';
import { Lock, Download, Upload, ShieldCheck, AlertCircle, KeyRound, ChevronDown, ChevronUp } from 'lucide-react';
import { CitizenState } from '../types';
import { encryptProfileBackup, decryptProfileBackup } from '../lib/privacyCrypto';
import { parseAndValidateCitizenBackup } from '../lib/backupSchema';

interface EncryptedBackupPanelProps {
  state: CitizenState;
  onRestoreState: (restored: CitizenState) => void;
  onAddLog: (log: any) => void;
  onFeedback: (msg: string) => void;
  onClose?: () => void;
}

export default function EncryptedBackupPanel({
  state,
  onRestoreState,
  onAddLog,
  onFeedback,
  onClose,
}: EncryptedBackupPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleExportEncrypted = async () => {
    setStatusMessage(null);
    if (passphrase.trim().length < 4) {
      setStatusMessage({ kind: 'err', text: 'Enter a passphrase of at least 4 characters.' });
      return;
    }
    setBusy(true);
    try {
      const payload = JSON.stringify({
        schema: 'blurbubble-citizen-profile-v1',
        exportedAt: new Date().toISOString(),
        exportedProfile: state,
      });
      const encryptedEnvelope = await encryptProfileBackup(payload, passphrase);

      const blob = new Blob([encryptedEnvelope], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `BlurBubble_Encrypted_Backup_${state.anonymousId}.json`;
      a.click();
      URL.revokeObjectURL(url);

      onAddLog({
        deviceModel: 'BACKUP_VAULT_AES256',
        action: 'censored',
        shieldApplied: 'PROFILE_BACKUP_EXPORTED',
        distance: 0,
        rotatedId: state.anonymousId,
      });
      setStatusMessage({
        kind: 'ok',
        text: 'Encrypted AES-256-GCM backup downloaded locally.',
      });
      onFeedback('Encrypted profile backup downloaded');
    } catch (err) {
      setStatusMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Encryption failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleImportEncrypted = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setStatusMessage(null);
    if (!passphrase.trim()) {
      setStatusMessage({ kind: 'err', text: 'Enter the backup passphrase first before selecting the file.' });
      return;
    }

    setBusy(true);
    try {
      const rawText = await file.text();
      const decryptedJson = await decryptProfileBackup(rawText, passphrase);
      const restoredState = parseAndValidateCitizenBackup(decryptedJson, state);
      onRestoreState(restoredState);

      onAddLog({
        deviceModel: 'BACKUP_VAULT_AES256',
        action: 'censored',
        shieldApplied: 'PROFILE_BACKUP_RESTORED',
        distance: 0,
        rotatedId: restoredState.anonymousId,
      });
      setStatusMessage({
        kind: 'ok',
        text: `Restored profile ${restoredState.anonymousId} (${restoredState.registeredEntities.length} beacons).`,
      });
      onFeedback('Encrypted profile restored successfully');
    } catch (err) {
      setStatusMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Restore failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl bg-slate-900/70 border border-slate-800 overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2 hover:bg-slate-900 transition">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="flex items-center justify-between gap-3 cursor-pointer text-left min-w-0 flex-1"
        >
          <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider break-words">
                Encrypted Profile Backup &amp; Restore (AES-256-GCM)
              </div>
              <div className="text-[11px] text-slate-400 break-words leading-snug mt-0.5">
                Move your beacons, schedules &amp; identity privately across devices — zero cloud storage.
              </div>
            </div>
          </div>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Encrypted Backup widget"
            title="Close widget"
            className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800 shrink-0 cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>

      {expanded && (
        <div className="px-5 pb-5 pt-2 border-t border-slate-800/80 space-y-3 bg-slate-950/50">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <KeyRound className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Backup passphrase (min 4 chars)..."
                aria-label="Backup encryption passphrase"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60"
              />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleExportEncrypted}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-mono font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 transition"
            >
              <Download className="w-3.5 h-3.5" />
              Export Encrypted
            </button>

            <label className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-mono font-bold flex items-center justify-center gap-1.5 cursor-pointer transition">
              <Upload className="w-3.5 h-3.5 text-cyan-400" />
              Restore File
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportEncrypted}
                disabled={busy}
                className="sr-only"
              />
            </label>
          </div>

          {statusMessage && (
            <div
              className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 ${
                statusMessage.kind === 'ok'
                  ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-950/30 border-rose-500/30 text-rose-300'
              }`}
            >
              {statusMessage.kind === 'ok' ? (
                <ShieldCheck className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
