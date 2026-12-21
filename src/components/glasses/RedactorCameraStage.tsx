import { Camera } from 'lucide-react';
import React from 'react';
import type { LiveTrackMode, TrackedCameraZone } from '../../lib/liveVisionTracker';
import { resolveVisionTierLabel, type VisionEngineKind } from '../../lib/offlineVisionEngine';
import type { IspTelemetrySnapshot } from '../../lib/visionTelemetryProfiler';
import {
  buildCompactPatchDescriptor,
  type WhitelistedFaceEntry,
} from '../../lib/multiPersonWhitelist';
import type { PrivacyLevel } from '../../types';
import { SubjectWhitelistBar } from './SubjectWhitelistBar';

interface RedactorCameraStageProps {
  camStageRef: React.RefObject<HTMLDivElement | null>;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  cameraActive: boolean;
  cameraError: string | null;
  facingMode: 'user' | 'environment';
  trackMode: LiveTrackMode;
  maskMode: PrivacyLevel;
  trackedZones: TrackedCameraZone[];
  keptTrackIds: string[];
  whitelist: WhitelistedFaceEntry[];
  isDraggingCamZone: boolean;
  activeEngine: VisionEngineKind;
  telemetry: IspTelemetrySnapshot;
  onSetDraggingCamZone: (dragging: boolean) => void;
  onSetTrackMode: (mode: LiveTrackMode) => void;
  onSetTrackedZones: React.Dispatch<React.SetStateAction<TrackedCameraZone[]>>;
  onStartCamera: (mode: 'user' | 'environment') => void;
  onSetFacingMode: (mode: 'user' | 'environment') => void;
  onToggleKeepTrack: (trackId: string) => void;
  onEnrollWhitelistEntry: (entry: WhitelistedFaceEntry, trackId: string) => void;
  onDeleteWhitelistEntry: (id: string) => void;
}

export const RedactorCameraStage: React.FC<RedactorCameraStageProps> = ({
  camStageRef,
  videoRef,
  cameraActive,
  cameraError,
  facingMode,
  trackMode,
  maskMode,
  trackedZones,
  keptTrackIds,
  whitelist,
  isDraggingCamZone,
  activeEngine,
  telemetry,
  onSetDraggingCamZone,
  onSetTrackMode,
  onSetTrackedZones,
  onStartCamera,
  onSetFacingMode,
  onToggleKeepTrack,
  onEnrollWhitelistEntry,
  onDeleteWhitelistEntry,
}) => {
  return (
    <div className="p-3 sm:p-4 space-y-3">
      <div
        ref={camStageRef}
        onPointerMove={(e) => {
          if (!isDraggingCamZone || !camStageRef.current) return;
          const rect = camStageRef.current.getBoundingClientRect();
          const x = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
          const y = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
          onSetTrackedZones((prev) => {
            const first = prev[0] || {
              id: 'track-0',
              x: 50,
              y: 42,
              wPct: 22,
              hPct: 34,
              source: 'manual' as const,
            };
            return [{ ...first, x, y, source: 'manual' }];
          });
        }}
        onPointerUp={() => onSetDraggingCamZone(false)}
        onPointerCancel={() => onSetDraggingCamZone(false)}
        className="relative aspect-video bg-black rounded-xl border border-slate-800 overflow-hidden touch-none"
      >
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
        />
        {cameraActive ? (
          trackedZones.map((zone) => {
            const isWhitelisted = keptTrackIds.includes(zone.id) || Boolean(zone.matchedWhitelistId);
            if (isWhitelisted) {
              return (
                <div
                  key={zone.id}
                  style={{
                    left: `${zone.x}%`,
                    top: `${zone.y}%`,
                    width: `${zone.wPct}%`,
                    height: `${zone.hPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="absolute border border-dashed border-cyan-400/70 rounded-full flex items-end justify-center pb-1 pointer-events-none"
                >
                  <span className="px-1.5 py-0.5 rounded bg-slate-950/85 text-[10px] font-mono text-cyan-300">
                    {zone.label ?? 'Subject'} · Visible
                  </span>
                </div>
              );
            }
            return (
              <div
                key={zone.id}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSetTrackMode('manual');
                  onSetDraggingCamZone(true);
                  if (camStageRef.current) {
                    const rect = camStageRef.current.getBoundingClientRect();
                    const x = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
                    const y = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
                    onSetTrackedZones([{ ...zone, x, y, source: 'manual' }]);
                  }
                }}
                style={{
                  left: `${zone.x}%`,
                  top: `${zone.y}%`,
                  width: `${zone.wPct}%`,
                  height: `${zone.hPct}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute border-2 border-emerald-400/85 backdrop-blur-xl bg-slate-950/25 flex items-center justify-center cursor-move shadow-[0_0_24px_rgba(52,211,153,0.3)] transition-[left,top,width,height] duration-75 ${
                  trackMode === 'body' ? 'rounded-[2.5rem]' : 'rounded-full'
                }`}
              >
                {maskMode === 'emoji' && <span className="text-4xl select-none">🛡️</span>}
                {maskMode === 'black_bar' && (
                  <div className="w-full h-9 bg-black border border-slate-700 flex items-center justify-center text-[10px] font-mono text-rose-400 font-bold">
                    REDACTED
                  </div>
                )}
                {maskMode === 'pixelate' && (
                  <div
                    className="w-full h-full rounded-[inherit] opacity-90"
                    style={{
                      backgroundImage: 'radial-gradient(rgba(255,255,255,0.35) 2px, transparent 0)',
                      backgroundSize: '8px 8px',
                    }}
                  />
                )}
              </div>
            );
          })
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-3 bg-slate-950/90">
            <Camera className="w-8 h-8 text-slate-500" />
            <p className="text-xs text-slate-400 max-w-sm">
              {cameraError || 'Camera stream paused. Tap Start Camera to test live face & body tracking.'}
            </p>
            <button
              type="button"
              onClick={() => onStartCamera(facingMode)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              Start Camera
            </button>
          </div>
        )}

        {cameraActive && (
          <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="flex items-center gap-1.5 bg-slate-950/85 border border-slate-800 rounded-xl p-1 pointer-events-auto">
              {(['user', 'environment'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    onSetFacingMode(mode);
                    onStartCamera(mode);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                    facingMode === mode ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {mode === 'user' ? 'Front' : 'Back'}
                </button>
              ))}
            </div>

            <div className="px-2.5 py-1 rounded-xl bg-slate-950/85 border border-emerald-500/35 text-[11px] font-mono font-bold text-emerald-300 tabular-nums">
              {trackMode === 'manual'
                ? 'Manual Lock'
                : `${resolveVisionTierLabel(activeEngine, telemetry.delegate)} · ${telemetry.avgDetectMs.toFixed(1)}ms`}
            </div>
          </div>
        )}
      </div>

      <SubjectWhitelistBar
        trackedZones={trackedZones}
        keptTrackIds={keptTrackIds}
        whitelist={whitelist}
        onToggleKeepTrack={onToggleKeepTrack}
        onEnrollTrack={(zone, label) => {
          const video = videoRef.current;
          const desc =
            zone.descriptor ??
            (video && video.videoWidth > 0
              ? buildCompactPatchDescriptor(video, zone, video.videoWidth, video.videoHeight)
              : [zone.wPct / 100, zone.hPct / 100, 0.5, 0.5]);
          const entry: WhitelistedFaceEntry = {
            id: `wl-${Date.now()}`,
            label,
            createdAt: new Date().toISOString(),
            descriptorVector: desc,
            consentNote: 'Opt-in consent granted on this device',
          };
          onEnrollWhitelistEntry(entry, zone.id);
        }}
        onDeleteWhitelistEntry={onDeleteWhitelistEntry}
      />
    </div>
  );
};
