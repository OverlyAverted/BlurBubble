import { Download, Plus, Share2, Square, Trash2, Video } from 'lucide-react';
import React from 'react';
import type { VoiceRedactionSettings } from '../../lib/audioAnonymizer';
import type { LiveTrackMode, TrackedCameraZone } from '../../lib/liveVisionTracker';
import type { RedactionZone } from '../../lib/redactedMediaExport';
import type { PrivacyLevel } from '../../types';
import { AudioAnonymizerControls } from './AudioAnonymizerControls';
import { REDACTOR_MASK_OPTIONS } from './useRedactorCompute';

interface RedactorInspectorControlsProps {
  sourceMode: 'photo' | 'camera';
  maskMode: PrivacyLevel;
  trackMode: LiveTrackMode;
  blurStrength: number;
  includeStamp: boolean;
  photoUrl: string | null;
  cameraActive: boolean;
  zones: RedactionZone[];
  selectedZone: RedactionZone | null;
  keptZoneIds: string[];
  voiceSettings: VoiceRedactionSettings;
  micLevel: number;
  micNotice: string | null;
  isRecordingClip: boolean;
  recordSeconds: number;
  exportStatus: string | null;
  onSelectMaskMode: (mode: PrivacyLevel) => void;
  onSelectTrackMode: (mode: LiveTrackMode) => void;
  onResetTrackerFrames: () => void;
  onSetTrackedZones: React.Dispatch<React.SetStateAction<TrackedCameraZone[]>>;
  onVoiceSettingsChange: (patch: Partial<VoiceRedactionSettings>) => void;
  onBlurStrengthChange: (strength: number) => void;
  onAddPhotoZone: () => void;
  onToggleKeepZone: (zoneId: string) => void;
  onRemoveZone: (zoneId: string) => void;
  onResizeSelectedZone: (zoneId: string, nextRx: number) => void;
  onIncludeStampChange: (checked: boolean) => void;
  onSaveCleanPhoto: (shareInstead: boolean) => void;
  onToggleCameraClip: () => void;
}

export const RedactorInspectorControls: React.FC<RedactorInspectorControlsProps> = ({
  sourceMode,
  maskMode,
  trackMode,
  blurStrength,
  includeStamp,
  photoUrl,
  cameraActive,
  zones,
  selectedZone,
  keptZoneIds,
  voiceSettings,
  micLevel,
  micNotice,
  isRecordingClip,
  recordSeconds,
  exportStatus,
  onSelectMaskMode,
  onSelectTrackMode,
  onResetTrackerFrames,
  onSetTrackedZones,
  onVoiceSettingsChange,
  onBlurStrengthChange,
  onAddPhotoZone,
  onToggleKeepZone,
  onRemoveZone,
  onResizeSelectedZone,
  onIncludeStampChange,
  onSaveCleanPhoto,
  onToggleCameraClip,
}) => {
  return (
    <>
      {/* Mask Style */}
      <div className="space-y-2.5">
        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
          Mask Style
        </span>
        <div className="grid grid-cols-2 gap-2">
          {REDACTOR_MASK_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectMaskMode(opt.id)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                maskMode === opt.id
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Camera Tracking Target (Face / Full Body / Manual) */}
      {sourceMode === 'camera' && (
        <div className="space-y-2.5 pt-2 border-t border-slate-800">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
            Follow Mode
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'face' as const, label: 'Face Track' },
              { id: 'body' as const, label: 'Full Body' },
              { id: 'manual' as const, label: 'Manual' },
            ].map((opt) => (
              <button
                key={opt.id}
                id={`btn-camera-track-${opt.id}`}
                type="button"
                onClick={() => {
                  onSelectTrackMode(opt.id);
                  if (opt.id !== 'manual') {
                    onResetTrackerFrames();
                    onSetTrackedZones((prev) => {
                      const first = prev[0] || {
                        id: 'track-0',
                        x: 50,
                        y: 42,
                        wPct: 22,
                        hPct: 34,
                        source: 'cluster_motion' as const,
                      };
                      return [
                        {
                          ...first,
                          wPct: opt.id === 'body' ? 28 : 22,
                          hPct: opt.id === 'body' ? 62 : 34,
                        },
                      ];
                    });
                  }
                }}
                className={`min-h-[42px] px-2 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  trackMode === opt.id
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            {trackMode === 'manual'
              ? 'Drag the blur zone anywhere on the video. Tap Face Track or Full Body to resume following.'
              : 'Automatically follows movement on-device. Drag the blur zone anytime to lock a spot.'}
          </p>

          <AudioAnonymizerControls
            settings={voiceSettings}
            micLevel={micLevel}
            micNotice={micNotice}
            onChange={onVoiceSettingsChange}
          />
        </div>
      )}

      {/* Blur Strength + Stamp */}
      {sourceMode === 'photo' && (
        <div className="space-y-3 pt-2 border-t border-slate-800">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-slate-400">Blur Intensity</span>
            <span className="font-mono font-bold text-emerald-400">{blurStrength}px</span>
          </div>
          <input
            type="range"
            min={10}
            max={44}
            step={2}
            value={blurStrength}
            onChange={(e) => onBlurStrengthChange(Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer"
          />

          {/* Selected Zone Size & Add/Delete */}
          <div className="pt-2 border-t border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Blur Zones ({zones.length})
              </span>
              <button
                type="button"
                disabled={!photoUrl}
                onClick={onAddPhotoZone}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-emerald-300 flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Zone</span>
              </button>
            </div>

            {selectedZone && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-200 truncate">
                    {selectedZone.label || 'Selected Zone'}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      id="btn-zone-keep-toggle"
                      type="button"
                      onClick={() => onToggleKeepZone(selectedZone.id)}
                      className={`px-2 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                        keptZoneIds.includes(selectedZone.id)
                          ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {keptZoneIds.includes(selectedZone.id) ? 'Keep Visible' : 'Redact'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveZone(selectedZone.id)}
                      className="text-rose-400 hover:text-rose-300 text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Zone Size</span>
                  <span>{Math.round(selectedZone.rxPercent * 2)}%</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={30}
                  step={1}
                  value={selectedZone.rxPercent}
                  onChange={(e) => onResizeSelectedZone(selectedZone.id, Number(e.target.value))}
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </div>
            )}
          </div>

          <label className="flex items-center justify-between gap-2 text-xs text-slate-300 pt-1 cursor-pointer">
            <span>Add &ldquo;EXIF-Stripped&rdquo; badge corner</span>
            <input
              type="checkbox"
              checked={includeStamp}
              onChange={(e) => onIncludeStampChange(e.target.checked)}
              className="w-4 h-4 accent-emerald-400"
            />
          </label>
        </div>
      )}

      {/* Export Actions */}
      <div className="pt-3 border-t border-slate-800 space-y-2.5">
        <button
          id="btn-save-exif-free-png"
          type="button"
          disabled={sourceMode === 'photo' ? !photoUrl : !cameraActive}
          onClick={() => onSaveCleanPhoto(false)}
          className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-40 cursor-pointer shadow-lg shadow-emerald-500/20"
        >
          <Download className="w-4 h-4" />
          <span>Save Clean PNG (Zero EXIF)</span>
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              type="button"
              disabled={sourceMode === 'photo' ? !photoUrl : !cameraActive}
              onClick={() => onSaveCleanPhoto(true)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Share Clean</span>
            </button>
          )}

          {sourceMode === 'camera' && (
            <button
              type="button"
              disabled={!cameraActive}
              onClick={onToggleCameraClip}
              className={`min-h-[44px] px-3 py-2 rounded-xl font-bold text-xs border flex items-center justify-center gap-1.5 transition disabled:opacity-40 cursor-pointer ${
                isRecordingClip
                  ? 'bg-rose-500/20 border-rose-400 text-rose-200 animate-pulse'
                  : 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-200'
              }`}
            >
              {isRecordingClip ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
                  <span>Stop ({recordSeconds}s)</span>
                </>
              ) : (
                <>
                  <Video className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Record Clip</span>
                </>
              )}
            </button>
          )}
        </div>

        {exportStatus && (
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-mono text-emerald-300 break-words">
            {exportStatus}
          </div>
        )}
      </div>
    </>
  );
};
