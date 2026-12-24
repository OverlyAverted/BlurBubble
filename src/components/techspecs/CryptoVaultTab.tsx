import React, { lazy, Suspense } from 'react';
import type { CitizenState } from '../../types';
import {
  Key,
  Volume2,
  VolumeX,
  CheckCircle2,
  Shield,
  RefreshCw,
} from 'lucide-react';
import { OpfsVaultPanel } from './OpfsVaultPanel';

const ProtocolSiliconLab = lazy(() =>
  import('../ProtocolSiliconLab').then((m) => ({ default: m.ProtocolSiliconLab })),
);

interface CryptoVaultTabProps {
  cryptoState?: {
    publicKeyBase64: string;
    signatureBase64: string;
    signDurationMs: number;
    verifyDurationMs: number;
    fullFingerprint: string;
    verified: boolean;
    lastRotated: number;
  } | null;
  vocalAlertsEnabled?: boolean;
  onToggleVocalAlerts?: () => void;
  citizenState?: CitizenState;
  onUpdateCitizenState?: React.Dispatch<React.SetStateAction<CitizenState>>;
  onAddLog?: (log: any) => void;
}

export function CryptoVaultTab({
  cryptoState,
  vocalAlertsEnabled = true,
  onToggleVocalAlerts,
  citizenState,
  onUpdateCitizenState,
  onAddLog,
}: CryptoVaultTabProps) {
  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <Key className="w-5 h-5 text-emerald-400 font-bold" />
              Web Crypto Identity &amp; Signature Vault
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed mt-1 font-sans">
              BlurBubble operates standard browser Web Crypto APIs to continuously rotate ECDSA P-256 keys, signing compliance tokens without centralized tracking.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 bg-slate-950/80 p-1.5 rounded-xl border border-slate-800">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase px-2">Voice Alerts</span>
            <button
              type="button"
              id="vocal-alerts-toggle-btn"
              onClick={onToggleVocalAlerts}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border cursor-pointer whitespace-nowrap ${
                vocalAlertsEnabled
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title="Toggle synthesised speech notifications"
            >
              {vocalAlertsEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>ON (Web Speech API)</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>OFF (Muted)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {cryptoState ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-slate-500 uppercase font-bold flex items-center gap-1">
                    <Key className="w-3 h-3 text-emerald-400" />
                    ECDSA P-256 SPKI Public Key (Base64)
                  </span>
                  <span className="text-emerald-400 font-black">ACTIVE</span>
                </div>
                <div className="bg-slate-950/85 border border-slate-800 p-4 rounded-xl font-mono text-[10px] text-emerald-400/90 break-all leading-normal max-h-48 overflow-y-auto">
                  {cryptoState.publicKeyBase64}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-slate-500 uppercase font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-blue-400" />
                    ECDSA SHA-256 Digital Signature (Base64)
                  </span>
                  <span className="text-slate-400 font-mono">verified</span>
                </div>
                <div className="bg-slate-950/85 border border-slate-800 p-4 rounded-xl font-mono text-[10px] text-blue-400/90 break-all leading-normal max-h-32 overflow-y-auto">
                  {cryptoState.signatureBase64}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="bg-slate-950/40 border border-slate-800/80 p-5 rounded-2xl space-y-4">
                <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider block border-b border-slate-900 pb-2">
                  CRYPTO HARDWARE BENCHMARKS
                </span>

                <div className="grid grid-cols-2 gap-4 tabular-nums">
                  <div className="bg-slate-950/80 border border-slate-900 p-3 rounded-xl">
                    <span className="text-[9px] text-slate-500 uppercase font-bold block">Sign Latency</span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-lg font-bold text-white font-mono">{cryptoState.signDurationMs.toFixed(2)}</span>
                      <span className="text-[9px] text-emerald-400 font-bold font-mono">ms</span>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-900 p-3 rounded-xl">
                    <span className="text-[9px] text-slate-500 uppercase font-bold block">Verify Latency</span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-lg font-bold text-white font-mono">{cryptoState.verifyDurationMs.toFixed(2)}</span>
                      <span className="text-[9px] text-emerald-400 font-bold font-mono">ms</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-2 text-xs font-mono tabular-nums">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Key Rotation:</span>
                    <span className="text-slate-300 font-bold">Every 15s</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Security Curve:</span>
                    <span className="text-slate-300 font-bold">P-256 (prime256v1)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Key Fingerprint:</span>
                    <span className="text-slate-300 font-bold max-w-[150px] truncate" title={cryptoState.fullFingerprint}>
                      {cryptoState.fullFingerprint.slice(0, 16)}...
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Last Renewed:</span>
                    <span className="text-emerald-400 font-bold">
                      {new Date(cryptoState.lastRotated).toTimeString().split(' ')[0]}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-emerald-500/5 border border-emerald-500/10 p-4 rounded-xl flex items-start gap-3">
                <Shield className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-emerald-400">Zero-Leak Cryptographic Proof</h4>
                  <p className="text-[10px] text-slate-400 mt-1 leading-relaxed font-sans">
                    Nearby receivers verify opt-out authorization locally via standard ECDSA digital signature verification without centralized user tracking.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-slate-600 animate-spin" />
            <p className="text-sm text-slate-500 font-mono">Initializing Web Crypto Engine Keypair...</p>
          </div>
        )}
      </div>

      <OpfsVaultPanel citizenState={citizenState} onAddLog={onAddLog} />

      <Suspense
        fallback={
          <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs font-mono text-slate-400">
            Loading BB-BLE-v1 Protocol &amp; Silicon Workbench...
          </div>
        }
      >
        <ProtocolSiliconLab
          citizenState={citizenState}
          onUpdateCitizenState={onUpdateCitizenState}
          onAddLog={onAddLog}
        />
      </Suspense>
    </div>
  );
}
