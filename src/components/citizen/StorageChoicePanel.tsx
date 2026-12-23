import { useEffect, useState } from 'react';
import { Cloud, Download, HardDrive, Lock, ShieldCheck, Upload } from 'lucide-react';
import type { CitizenState } from '../../types';
import {
  decryptBackupPayload,
  encryptBackupPayload,
  type EncryptedVaultEnvelope,
} from '../../lib/encryptedBackup';
import { downloadJson } from '../../lib/downloadBlob';
import { readLocalJson, writeLocalJson } from '../../lib/persistenceAdapter';

type StorageMode = 'local' | 'encrypted_backup' | 'opt_in_cloud';

const STORAGE_MODE_KEY = 'bb_storage_mode_v1';

interface StorageChoicePanelProps {
  state: CitizenState;
  onRestoreState: (restored: CitizenState) => void;
}

export function StorageChoicePanel({ state, onRestoreState }: StorageChoicePanelProps) {
  const [mode, setMode] = useState<StorageMode>(() =>
    readLocalJson<StorageMode>(STORAGE_MODE_KEY, 'local')
  );
  const [passphrase, setPassphrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [cloudCaps, setCloudCaps] = useState<{
    emailConfigured: boolean;
    caC2paConfigured: boolean;
    searchApiConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    writeLocalJson(STORAGE_MODE_KEY, mode);
  }, [mode]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/health').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/trust/status').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/discovery/status').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([health, trust, disc]) => {
      if (!active) return;
      setCloudCaps({
        emailConfigured: Boolean(health?.emailConfigured),
        caC2paConfigured: Boolean(trust?.caC2paConfigured),
        searchApiConfigured: Boolean(disc?.searchApiConfigured),
      });
    });
    return () => {
      active = false;
    };
  }, []);

  const handleExportEncrypted = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const snapshot = {
        exportedAt: new Date().toISOString(),
        citizenState: state,
        fieldTests: readLocalJson('bb_field_tests_v1', []),
        discoveryCases: readLocalJson('bb_discovery_cases_v1', []),
      };
      const envelope = await encryptBackupPayload(snapshot, passphrase);
      downloadJson(envelope, `blurbubble-backup-${new Date().toISOString().slice(0, 10)}.bbvault.json`);
      setFeedback({ kind: 'ok', text: 'Encrypted backup downloaded (AES-256-GCM + PBKDF2 150k).' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to create encrypted backup.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreEncrypted = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setFeedback(null);
    try {
      const text = await file.text();
      const envelope = JSON.parse(text) as EncryptedVaultEnvelope;
      const decrypted = await decryptBackupPayload<{
        citizenState?: CitizenState;
        fieldTests?: unknown[];
        discoveryCases?: unknown[];
      }>(envelope, passphrase);
      if (decrypted.citizenState) {
        onRestoreState(decrypted.citizenState);
      }
      if (Array.isArray(decrypted.fieldTests)) {
        writeLocalJson('bb_field_tests_v1', decrypted.fieldTests);
      }
      if (Array.isArray(decrypted.discoveryCases)) {
        writeLocalJson('bb_discovery_cases_v1', decrypted.discoveryCases);
      }
      setFeedback({ kind: 'ok', text: 'Encrypted backup restored locally.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to decrypt backup file.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Choose Where Your Data Lives</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Nothing uploads automatically. Pick local-only privacy, manage encrypted portable files yourself, or review what requires an opt-in cloud service.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              id: 'local' as const,
              icon: HardDrive,
              title: 'This Device Only',
              subtitle: 'Default · Zero cloud',
              desc: 'Tag presets, field-test logs, and takedown drafts stay inside this browser.',
            },
            {
              id: 'encrypted_backup' as const,
              icon: Lock,
              title: 'Encrypted Portable File',
              subtitle: 'AES-256-GCM Vault',
              desc: 'Lock your settings into a passphrase-encrypted .bbvault.json file you store anywhere.',
            },
            {
              id: 'opt_in_cloud' as const,
              icon: Cloud,
              title: 'Opt-In Cloud Sync',
              subtitle: 'Optional future sync',
              desc: 'Only needed for multi-device sync, scheduled upload alerts, push notices, and CA signing.',
            },
          ].map((option) => {
            const Icon = option.icon;
            const active = mode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                id={`storage-mode-${option.id}`}
                onClick={() => setMode(option.id)}
                className={`text-left rounded-xl border p-4 space-y-1.5 transition cursor-pointer ${
                  active
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-white'
                    : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${active ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span className="text-xs font-bold">{option.title}</span>
                </div>
                <div className="text-[10px] font-mono text-emerald-400">{option.subtitle}</div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{option.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Encrypted Backup Action Controls */}
        <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-3">
          <div className="text-xs font-bold text-white flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Encrypted Backup / Restore (.bbvault.json)</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Passphrase (min 8 characters)"
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              id="btn-export-encrypted-backup"
              disabled={busy || passphrase.length < 8}
              onClick={handleExportEncrypted}
              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Encrypted</span>
            </button>
            <label className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>Restore File</span>
              <input
                type="file"
                accept=".json"
                className="sr-only"
                onChange={(e) => handleRestoreEncrypted(e.target.files?.[0])}
              />
            </label>
          </div>
          {feedback && (
            <div
              className={`text-xs font-mono ${
                feedback.kind === 'ok' ? 'text-emerald-400' : 'text-rose-300'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>

        {/* Honest Cloud Service Readiness Matrix */}
        <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-2 text-xs">
          <div className="font-bold text-white">Server &amp; Cloud Feature Readiness</div>
          <p className="text-[11px] text-slate-400">
            Account-based cloud sync is intentionally not turned on yet so you stay in control. Here is what runs locally today versus optional server features:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-mono text-[10px]">
            <div className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-slate-300">
              Takedown Email:{' '}
              <span className={cloudCaps?.emailConfigured ? 'text-emerald-400' : 'text-amber-300'}>
                {cloudCaps?.emailConfigured ? 'Configured' : 'Draft mode'}
              </span>
            </div>
            <div className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-slate-300">
              Public Search API:{' '}
              <span className={cloudCaps?.searchApiConfigured ? 'text-emerald-400' : 'text-amber-300'}>
                {cloudCaps?.searchApiConfigured ? 'Configured' : 'URL check mode'}
              </span>
            </div>
            <div className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-slate-300">
              CA-Backed C2PA:{' '}
              <span className={cloudCaps?.caC2paConfigured ? 'text-emerald-400' : 'text-amber-300'}>
                {cloudCaps?.caC2paConfigured ? 'Configured' : 'Self-signed ES256'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
