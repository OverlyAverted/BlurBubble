import { Fingerprint, ScanText, ShieldCheck, Volume2 } from 'lucide-react';
import React, { useState } from 'react';
import type { RedactionZone } from '../../lib/redactedMediaExport';
import {
  comparePerceptualHashes,
  computeDHashFromCanvas,
  detectZonesAndHashFromImage,
  VOICE_DEFENSE_PROFILES,
} from '../../lib/smartRedactionDetectors';

interface SmartRedactionToolsBarProps {
  sourceMode: 'photo' | 'camera';
  loadedImageRef: React.RefObject<HTMLImageElement | null>;
  previewCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  hasPhoto: boolean;
  onAddDetectedZones: (newZones: RedactionZone[], summary: string) => void;
  onApplyVoiceProfile?: (pitchSemitones: number, label: string) => void;
}

export const SmartRedactionToolsBar: React.FC<SmartRedactionToolsBarProps> = ({
  sourceMode,
  loadedImageRef,
  previewCanvasRef,
  hasPhoto,
  onAddDetectedZones,
  onApplyVoiceProfile,
}) => {
  const [status, setStatus] = useState<string | null>(null);
  const [originalHash, setOriginalHash] = useState<string | null>(null);
  const [redactedHash, setRedactedHash] = useState<string | null>(null);
  const [activeVoiceProfile, setActiveVoiceProfile] = useState<string>('natural_cloak');

  const comparison =
    originalHash && redactedHash ? comparePerceptualHashes(originalHash, redactedHash) : null;

  const handleScanPlatesAndText = () => {
    const img = loadedImageRef.current;
    if (!img) {
      setStatus('Upload a photo or tap Demo Photo first.');
      return;
    }
    const result = detectZonesAndHashFromImage(img);
    setOriginalHash(result.dHash || null);
    if (result.zones.length === 0) {
      setStatus('No high-contrast plate or text bands found (heuristic scan).');
      return;
    }
    const summary = `Added ${result.plateCount} plate & ${result.textBandCount} text-band zone(s) on-device.`;
    setStatus(summary);
    onAddDetectedZones(result.zones, summary);
  };

  const handleComputeDHashProof = () => {
    const img = loadedImageRef.current;
    const canvas = previewCanvasRef.current;
    if (!img || !canvas) {
      setStatus('Load a photo to compute original vs redacted dHash proof.');
      return;
    }
    const orig = detectZonesAndHashFromImage(img).dHash;
    const red = computeDHashFromCanvas(canvas);
    setOriginalHash(orig);
    setRedactedHash(red);
    const cmp = comparePerceptualHashes(orig, red);
    setStatus(`dHash match: ${cmp.similarityPercent}% (Hamming distance ${cmp.hammingDistance}/64).`);
  };

  return (
    <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-400">
          <ScanText className="w-3.5 h-3.5" />
          <span>Smart Privacy Detectors &amp; dHash Proof</span>
        </div>
        <span className="text-[10px] font-mono text-slate-400">100% On-Device</span>
      </div>

      {sourceMode === 'photo' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            id="btn-detect-plates-text"
            type="button"
            disabled={!hasPhoto}
            onClick={handleScanPlatesAndText}
            className="min-h-[38px] px-3 py-2 rounded-lg text-[11px] font-mono font-bold bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-emerald-300 border border-emerald-500/30 flex items-center justify-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
          >
            <ScanText className="w-3.5 h-3.5" />
            <span>Detect Plates / Text</span>
          </button>
          <button
            id="btn-compute-dhash-proof"
            type="button"
            disabled={!hasPhoto}
            onClick={handleComputeDHashProof}
            className="min-h-[38px] px-3 py-2 rounded-lg text-[11px] font-mono font-bold bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-sky-300 border border-sky-500/30 flex items-center justify-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
          >
            <Fingerprint className="w-3.5 h-3.5" />
            <span>Compute dHash Proof</span>
          </button>
        </div>
      )}

      {originalHash && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 text-[10px] font-mono space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Original dHash:</span>
            <span className="text-slate-200">{originalHash}</span>
          </div>
          {redactedHash && comparison && (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Redacted dHash:</span>
                <span className="text-emerald-300">{redactedHash}</span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                <span className="text-slate-400 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  Scene Continuity:
                </span>
                <span className={comparison.isSameScene ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                  {comparison.similarityPercent}% (Δ {comparison.hammingDistance}/64)
                </span>
              </div>
            </>
          )}
        </div>
      )}

      {onApplyVoiceProfile && (
        <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
          <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
            <Volume2 className="w-3 h-3 text-emerald-400" />
            <span>Voice Anonymizer Defense Profile</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {VOICE_DEFENSE_PROFILES.map((profile) => (
              <button
                key={profile.id}
                type="button"
                onClick={() => {
                  setActiveVoiceProfile(profile.id);
                  onApplyVoiceProfile(profile.pitchSemitones, profile.label);
                }}
                title={profile.description}
                className={`px-2 py-1.5 rounded-lg text-[10px] font-mono font-bold border transition cursor-pointer ${
                  activeVoiceProfile === profile.id
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {profile.label.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      )}

      {status && <p className="text-[10px] font-mono text-slate-300">{status}</p>}
    </div>
  );
};
