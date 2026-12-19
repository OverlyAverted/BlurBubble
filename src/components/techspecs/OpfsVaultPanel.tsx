import React, { useCallback, useEffect, useState } from 'react';
import { Archive, Download, HardDrive, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import type { CitizenState } from '../../types';
import {
  clearOpfsVault,
  deleteOpfsVaultEntry,
  getOpfsStorageEstimate,
  listOpfsVaultEntries,
  readEncryptedOpfsEntry,
  saveEncryptedOpfsEntry,
  type OpfsStorageEstimate,
  type OpfsVaultEntryMeta,
} from '../../lib/opfsVault';

interface OpfsVaultPanelProps {
  citizenState?: CitizenState;
  onAddLog?: (log: {
    deviceModel: string;
    action: 'censored' | 'discovered' | 'override' | 'scrubbed' | 'opt_out';
    shieldApplied: string;
    distance: number;
    rotatedId: string;
  }) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const OpfsVaultPanel: React.FC<OpfsVaultPanelProps> = ({ citizenState, onAddLog }) => {
  const [estimate, setEstimate] = useState<OpfsStorageEstimate>({
    supported: false,
    usageBytes: 0,
    quotaBytes: 0,
    entryCount: 0,
  });
  const [entries, setEntries] = useState<OpfsVaultEntryMeta[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [est, list] = await Promise.all([getOpfsStorageEstimate(), listOpfsVaultEntries()]);
    setEstimate(est);
    setEntries(list);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleSaveSnapshot = async () => {
    if (!citizenState) return;
    setBusy(true);
    setNotice(null);
    try {
      const payload = JSON.stringify({
        schemaVersion: 1,
        savedAt: new Date().toISOString(),
        exportedProfile: citizenState,
      });
      const meta = await saveEncryptedOpfsEntry({
        label: `Shield Snapshot (${citizenState.anonymousId.slice(0, 8)})`,
        kind: 'profile_snapshot',
        mimeType: 'application/json',
        data: payload,
      });
      setNotice(`Saved encrypted snapshot "${meta.label}" (${formatBytes(meta.encryptedSizeBytes)}).`);
      onAddLog?.({
        deviceModel: 'OPFS_AES_GCM_VAULT',
        action: 'scrubbed',
        shieldApplied: 'VAULT_SNAPSHOT_ENCRYPTED',
        distance: 0,
        rotatedId: meta.id,
      });
      await refresh();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to save encrypted OPFS snapshot.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async (entry: OpfsVaultEntryMeta) => {
    setBusy(true);
    setNotice(null);
    try {
      const { bytes } = await readEncryptedOpfsEntry(entry.id);
      const blob = new Blob([new Uint8Array(bytes)], { type: entry.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `blurbubble-${entry.id}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setNotice(`Decrypted and downloaded "${entry.label}".`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to decrypt vault entry.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    setNotice(null);
    try {
      await deleteOpfsVaultEntry(id);
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleWipeVault = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await clearOpfsVault();
      setConfirmWipe(false);
      setNotice('OPFS encrypted vault wiped cleanly.');
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-emerald-400" />
            Local Encrypted Archive Vault (OPFS)
          </h3>
          <p className="text-xs text-slate-400 mt-1 font-sans">
            AES-GCM 256-bit encrypted snapshots stored in the browser&apos;s Origin Private File System beyond the 5 MB localStorage ceiling.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            id="opfs-save-snapshot-btn"
            disabled={!estimate.supported || !citizenState || busy}
            onClick={() => void handleSaveSnapshot()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 disabled:opacity-40 cursor-pointer transition"
          >
            <Archive className="w-3.5 h-3.5" />
            Save Encrypted Snapshot
          </button>
          {entries.length > 0 && !confirmWipe && (
            <button
              type="button"
              id="opfs-wipe-btn"
              disabled={busy}
              onClick={() => setConfirmWipe(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 cursor-pointer transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Wipe
            </button>
          )}
          {confirmWipe && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                id="opfs-wipe-confirm-btn"
                disabled={busy}
                onClick={() => void handleWipeVault()}
                className="px-2.5 py-2 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                Confirm Wipe
              </button>
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                className="px-2.5 py-2 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs tabular-nums">
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
          <span className="text-[10px] text-slate-500 uppercase block">Vault Status</span>
          <span className={`font-bold flex items-center gap-1.5 mt-1 ${estimate.supported ? 'text-emerald-400' : 'text-amber-400'}`}>
            <ShieldCheck className="w-3.5 h-3.5" />
            {estimate.supported ? 'OPFS + AES-GCM 256' : 'Unavailable in browser'}
          </span>
        </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
          <span className="text-[10px] text-slate-500 uppercase block">Archived Items</span>
          <span className="text-slate-100 font-bold block mt-1">{estimate.entryCount}</span>
        </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
          <span className="text-[10px] text-slate-500 uppercase block">Browser Storage Used</span>
          <span className="text-slate-100 font-bold block mt-1">
            {formatBytes(estimate.usageBytes)}
            {estimate.quotaBytes > 0 ? ` / ${formatBytes(estimate.quotaBytes)}` : ''}
          </span>
        </div>
      </div>

      {notice && (
        <div className="text-xs font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3.5 py-2">
          {notice}
        </div>
      )}

      {entries.length === 0 ? (
        <div className="text-center py-6 text-xs text-slate-500 font-mono border border-dashed border-slate-800 rounded-xl flex flex-col items-center gap-2">
          <Lock className="w-4 h-4 text-slate-600" />
          <span>No encrypted archives stored yet. Save a snapshot to store it privately on this device.</span>
        </div>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold text-slate-100 truncate">{entry.label}</div>
                <div className="font-mono text-[10px] text-slate-500">
                  {new Date(entry.createdAt).toLocaleString()} • {formatBytes(entry.encryptedSizeBytes)} encrypted
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDownload(entry)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[11px] cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Export
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDelete(entry.id)}
                  className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-800 cursor-pointer"
                  aria-label={`Delete ${entry.label}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
