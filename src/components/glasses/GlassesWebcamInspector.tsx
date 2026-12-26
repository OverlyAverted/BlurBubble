import React from 'react';
import { motion } from 'motion/react';
import {
  Camera,
  Cpu,
  Download,
  Sliders,
  Smile,
  Square,
  UserCheck,
  Video,
  Zap,
} from 'lucide-react';
import { CitizenState, DetectionLog } from '../../types';
import { VisionBackendPanel } from './VisionBackendPanel';

export interface GlassesWebcamInspectorProps {
  citizenState: CitizenState;
  handleCaptureRedactedPhoto: () => void;
  handleToggleRedactedVideoRecording: () => void;
  isRecordingRedactedVideo: boolean;
  redactedRecordSeconds: number;
  mediaExportStatus: string | null;
  aiTrackingActive: boolean;
  setAiTrackingActive: React.Dispatch<React.SetStateAction<boolean>>;
  webcamActive: boolean;
  useEdgeAiModel: boolean;
  setUseEdgeAiModel: React.Dispatch<React.SetStateAction<boolean>>;
  edgeAiModelLoading: boolean;
  edgeAiModelError: string | null;
  edgeAiModel: any;
  trackingFpsLimit: number | 'auto';
  setTrackingFpsLimit: React.Dispatch<React.SetStateAction<number | 'auto'>>;
  detectedCameraFps: number;
  kalmanEnabled: boolean;
  setKalmanEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  kalmanQ: number;
  setKalmanQ: React.Dispatch<React.SetStateAction<number>>;
  kalmanR: number;
  setKalmanR: React.Dispatch<React.SetStateAction<number>>;
  kalmanGainDisplay: string;
  showCensorOverlay: boolean;
  setShowCensorOverlay: React.Dispatch<React.SetStateAction<boolean>>;
  showFaceMeshMask: boolean;
  setShowFaceMeshMask: React.Dispatch<React.SetStateAction<boolean>>;
  showDiagnostics: boolean;
  setShowDiagnostics: React.Dispatch<React.SetStateAction<boolean>>;
  showHolographicAvatar: boolean;
  setShowHolographicAvatar: React.Dispatch<React.SetStateAction<boolean>>;
  showTargetTagLabel: boolean;
  setShowTargetTagLabel: React.Dispatch<React.SetStateAction<boolean>>;
  lidarModeActive: boolean;
  setLidarModeActive: React.Dispatch<React.SetStateAction<boolean>>;
  rfInterference: number;
  setRfInterference: React.Dispatch<React.SetStateAction<number>>;
  geofenceZone: 'commercial' | 'court' | 'sanctuary';
  setGeofenceZone: React.Dispatch<React.SetStateAction<'commercial' | 'court' | 'sanctuary'>>;
  showLeftTelemetry: boolean;
  setShowLeftTelemetry: React.Dispatch<React.SetStateAction<boolean>>;
  showRightTelemetry: boolean;
  setShowRightTelemetry: React.Dispatch<React.SetStateAction<boolean>>;
  showCalibrationRings: boolean;
  setShowCalibrationRings: React.Dispatch<React.SetStateAction<boolean>>;
  showStatusBanners: boolean;
  setShowStatusBanners: React.Dispatch<React.SetStateAction<boolean>>;
  showGuidanceOverlay: boolean;
  setShowGuidanceOverlay: React.Dispatch<React.SetStateAction<boolean>>;
  showCameraErrorAlert: boolean;
  setShowCameraErrorAlert: React.Dispatch<React.SetStateAction<boolean>>;
  hideAllOverlays: boolean;
  setHideAllOverlays: React.Dispatch<React.SetStateAction<boolean>>;
  aiTrackingMode: 'static' | 'face' | 'body';
  setAiTrackingMode: React.Dispatch<React.SetStateAction<'static' | 'face' | 'body'>>;
  aiSwaySpeed: number;
  setAiSwaySpeed: React.Dispatch<React.SetStateAction<number>>;
  blurPosition: { x: number; y: number; scale?: number };
  calibrationYOffset: number;
  setCalibrationYOffset: React.Dispatch<React.SetStateAction<number>>;
  calibrationXOffset: number;
  setCalibrationXOffset: React.Dispatch<React.SetStateAction<number>>;
  onRecenterTracking: () => void;
  playHudSound: (type: 'beep' | 'success' | 'sweep' | 'shutdown' | 'alarm' | 'static') => void;
  addLog: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
}

export const GlassesWebcamInspector: React.FC<GlassesWebcamInspectorProps> = ({
  citizenState,
  handleCaptureRedactedPhoto,
  handleToggleRedactedVideoRecording,
  isRecordingRedactedVideo,
  redactedRecordSeconds,
  mediaExportStatus,
  aiTrackingActive,
  setAiTrackingActive,
  webcamActive,
  useEdgeAiModel,
  setUseEdgeAiModel,
  edgeAiModelLoading,
  edgeAiModelError,
  edgeAiModel,
  trackingFpsLimit,
  setTrackingFpsLimit,
  detectedCameraFps,
  kalmanEnabled,
  setKalmanEnabled,
  kalmanQ,
  setKalmanQ,
  kalmanR,
  setKalmanR,
  kalmanGainDisplay,
  showCensorOverlay,
  setShowCensorOverlay,
  showFaceMeshMask,
  setShowFaceMeshMask,
  showDiagnostics,
  setShowDiagnostics,
  showHolographicAvatar,
  setShowHolographicAvatar,
  showTargetTagLabel,
  setShowTargetTagLabel,
  lidarModeActive,
  setLidarModeActive,
  rfInterference,
  setRfInterference,
  geofenceZone,
  setGeofenceZone,
  showLeftTelemetry,
  setShowLeftTelemetry,
  showRightTelemetry,
  setShowRightTelemetry,
  showCalibrationRings,
  setShowCalibrationRings,
  showStatusBanners,
  setShowStatusBanners,
  showGuidanceOverlay,
  setShowGuidanceOverlay,
  showCameraErrorAlert,
  setShowCameraErrorAlert,
  hideAllOverlays,
  setHideAllOverlays,
  aiTrackingMode,
  setAiTrackingMode,
  aiSwaySpeed,
  setAiSwaySpeed,
  blurPosition,
  calibrationYOffset,
  setCalibrationYOffset,
  calibrationXOffset,
  setCalibrationXOffset,
  onRecenterTracking,
  playHudSound,
  addLog,
}) => {
  const layerToggles = [
    { id: 'toggle-censor-overlay', label: 'Censor Mask Blur', desc: 'Censor blur / pixelate cover over target', val: showCensorOverlay, set: setShowCensorOverlay, activeCls: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' },
    { id: 'toggle-face-mesh-mask', label: '3D Face Mesh', desc: '3D-stabilized SVG tracking polygon mesh', val: showFaceMeshMask, set: setShowFaceMeshMask, activeCls: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400' },
    { id: 'toggle-ai-diagnostics-active', label: 'Joint Skeletons', desc: 'Nvidia TensorRT skeletal & laser scanlines', val: showDiagnostics, set: setShowDiagnostics, activeCls: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400' },
    { id: 'toggle-holo-avatar', label: 'Holo Silhouette', desc: 'Glowing vector model overlay', val: showHolographicAvatar, set: setShowHolographicAvatar, activeCls: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400' },
    { id: 'toggle-target-tag-label', label: 'Target Anchor Text', desc: 'VIRTUAL_NPU_TARGET tracking label', val: showTargetTagLabel, set: setShowTargetTagLabel, activeCls: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400' },
  ];

  return (
    <motion.div
      key="webcam-ai-tracking-inspector"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4 font-sans"
    >
      <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" />
            Redacted Media Export (Zero EXIF)
          </span>
          <span className="text-[9px] font-mono text-slate-400 uppercase">{citizenState.privacyLevel.replace('_', ' ')}</span>
        </div>
        <p className="text-[11px] text-slate-300 leading-relaxed">
          Re-encodes frames onto a clean HTML5 canvas with your active face/body mask baked into pixels—automatically stripping camera EXIF, GPS, and lens serial metadata.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCaptureRedactedPhoto}
            className="min-h-[42px] px-2.5 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Save PNG</span>
          </button>
          <button
            type="button"
            onClick={handleToggleRedactedVideoRecording}
            className={`min-h-[42px] px-2.5 py-2 rounded-lg text-[11px] font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer ${
              isRecordingRedactedVideo ? 'bg-rose-500/20 border-rose-400 text-rose-200 animate-pulse' : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
            }`}
          >
            {isRecordingRedactedVideo ? (
              <>
                <Square className="w-3 h-3 fill-rose-400 text-rose-400" />
                <span>Stop ({redactedRecordSeconds}s)</span>
              </>
            ) : (
              <>
                <Video className="w-3.5 h-3.5 text-cyan-400" />
                <span>Record Clip</span>
              </>
            )}
          </button>
        </div>
        {mediaExportStatus && (
          <p className="text-[10px] font-mono text-emerald-300 bg-slate-950/70 border border-emerald-900/40 rounded px-2 py-1 truncate">{mediaExportStatus}</p>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs text-slate-500 uppercase tracking-wider font-semibold font-mono">Neural Vision Engine</h4>
          <p className="text-xs font-bold text-white mt-0.5">AI Spatial Tracker v3.4</p>
        </div>
        <span className={`px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase ${aiTrackingActive && webcamActive ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 animate-pulse' : 'bg-slate-800 text-slate-500 border border-slate-700/50'}`}>
          {aiTrackingActive && webcamActive ? 'LOCK ON' : 'MANUAL'}
        </span>
      </div>

      <div className="bg-slate-900/40 border border-slate-850 rounded-lg p-3 space-y-2.5">
        <div className="flex items-center justify-between font-mono gap-2">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider">Vision Tracking</span>
          <button
            id="toggle-ai-tracking-active"
            type="button"
            onClick={() => setAiTrackingActive(!aiTrackingActive)}
            className={`min-h-[36px] text-[10px] px-2.5 py-1 rounded font-bold transition cursor-pointer ${
              aiTrackingActive ? 'bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/25' : 'bg-slate-800 border border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            {aiTrackingActive ? '🔴 PAUSE TRACKER' : '🟢 RUN AI AUTO-LOCK'}
          </button>
        </div>
        <p className="text-[10px] text-slate-500 leading-normal">
          Onboard glasses cameras scan video frames using a MobileNet-V4 face/body parsing pipeline, localizing privacy targets in 18ms.
        </p>
      </div>

      <div className="bg-slate-900/40 border border-slate-850 rounded-lg p-3 space-y-2.5 border-t-2 border-cyan-500/10">
        <div className="flex items-center justify-between font-mono">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase tracking-wider">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span>Edge AI Engine</span>
          </div>
          <button
            id="toggle-edge-ai-model"
            type="button"
            onClick={() => {
              setUseEdgeAiModel(!useEdgeAiModel);
              playHudSound('beep');
            }}
            className={`min-h-[36px] text-[10px] px-2.5 py-1 rounded font-bold transition uppercase cursor-pointer ${
              useEdgeAiModel ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 animate-pulse' : 'bg-slate-800 border border-slate-700 text-slate-400 hover:text-white'
            }`}
            disabled={edgeAiModelLoading}
          >
            {edgeAiModelLoading ? '⏳ LOADING...' : useEdgeAiModel ? '⚡ ARMED' : '🔌 OFFLINE'}
          </button>
        </div>
        <p className="text-[10px] text-slate-500 leading-normal">
          Runs <strong>100% offline local vision</strong> (Shape Detection + integral chrominance/silhouette tracking) with zero external CDN downloads.
        </p>
        {edgeAiModelError && (
          <div className="text-[9px] font-mono text-rose-400 leading-tight bg-rose-950/20 p-1.5 rounded border border-rose-900/50">⚠️ {edgeAiModelError}</div>
        )}
        {edgeAiModel && useEdgeAiModel && (
          <div className="text-[9px] font-mono text-emerald-400 leading-tight flex items-center gap-1.5 bg-emerald-950/20 p-1.5 rounded border border-emerald-900/50">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            <span>ACTIVE: 100% Offline Local Tracker</span>
          </div>
        )}
      </div>

      <div className="bg-slate-900/40 border border-slate-850 rounded-lg p-3 space-y-2.5 border-t-2 border-emerald-500/10">
        <div className="flex items-center justify-between font-mono">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase tracking-wider">
            <Zap className="w-3.5 h-3.5 text-emerald-400" />
            <span>Tracking Speed Cap</span>
          </div>
          <span className="text-[9px] font-mono bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded text-emerald-400">
            {trackingFpsLimit === 'auto' ? `AUTO (${detectedCameraFps}Hz)` : `${trackingFpsLimit}Hz CAPPED`}
          </span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 font-mono">
          {([30, 60, 120, 240, 'auto'] as const).map((rate) => (
            <button
              key={rate}
              id={`fps-limit-${rate}`}
              type="button"
              onClick={() => {
                setTrackingFpsLimit(rate);
                playHudSound('beep');
              }}
              className={`min-h-[36px] text-[9px] py-1 rounded border transition font-bold cursor-pointer ${
                trackingFpsLimit === rate
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-400'
                  : 'bg-slate-950 border-slate-900 text-slate-500 hover:border-slate-800 hover:text-slate-300'
              }`}
            >
              {rate === 'auto' ? 'AUTO 🔄' : `${rate}Hz`}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-slate-900/40 border border-slate-850 rounded-lg p-3 space-y-2.5 border-t-2 border-cyan-500/10">
        <div className="flex items-center justify-between font-mono">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase tracking-wider">
            <Sliders className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            <span>Kalman Coords Stabilizer</span>
          </div>
          <button
            id="toggle-kalman-filter"
            type="button"
            onClick={() => {
              setKalmanEnabled(!kalmanEnabled);
              playHudSound('beep');
            }}
            className={`min-h-[34px] text-[9px] px-2 py-0.5 rounded border transition font-bold cursor-pointer ${
              kalmanEnabled ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-400' : 'bg-slate-950 border-slate-900 text-slate-500'
            }`}
          >
            {kalmanEnabled ? 'FILTERING_ON' : 'FILTERING_OFF'}
          </button>
        </div>

        {kalmanEnabled && (
          <div className="space-y-3 pt-2.5 border-t border-slate-900/40 font-mono text-[9px]">
            <div className="space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Process Noise (Q):</span>
                <span className="text-cyan-400 font-bold">{kalmanQ.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="0.005"
                max="0.5"
                step="0.005"
                value={kalmanQ}
                onChange={(e) => setKalmanQ(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Measurement Noise (R):</span>
                <span className="text-cyan-400 font-bold">{kalmanR.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="10.0"
                step="0.1"
                value={kalmanR}
                onChange={(e) => setKalmanR(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div className="bg-slate-950/80 rounded border border-slate-900 p-2 text-[8px] text-slate-500 flex justify-between items-center font-mono">
              <span>Computed Gain K_x:</span>
              <span className="text-cyan-400 font-bold">{kalmanGainDisplay}</span>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3 pt-2 border-t border-slate-900">
        <h5 className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest">Live Viewport Layers</h5>

        <div className="space-y-2">
          {layerToggles.map((item) => (
            <div key={item.id} className="bg-slate-900/30 border border-slate-900/60 rounded-lg p-2.5 flex items-center justify-between font-mono gap-3">
              <div className="text-left min-w-0">
                <span className="text-[9px] text-slate-300 font-bold block uppercase">{item.label}</span>
                <span className="text-[7px] text-slate-500 block truncate">{item.desc}</span>
              </div>
              <button
                id={item.id}
                type="button"
                onClick={() => item.set(!item.val)}
                className={`min-h-[34px] text-[9px] px-2.5 py-1 rounded font-extrabold transition shrink-0 cursor-pointer border ${
                  item.val ? item.activeCls : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-400'
                }`}
              >
                {item.val ? 'ACTIVE' : 'MUTED'}
              </button>
            </div>
          ))}
        </div>

        <div className="space-y-2 pt-1">
          <span className="text-[8px] font-mono text-slate-500 uppercase tracking-wider font-semibold block">Advanced Headset Sensors</span>

          <div className="bg-slate-900/30 border border-slate-900/60 rounded-lg p-2.5 flex items-center justify-between font-mono gap-3">
            <div className="text-left">
              <span className="text-[9px] text-slate-300 font-bold block uppercase">LiDAR Depth-Sensor</span>
              <span className="text-[7px] text-slate-500 block">Simulate 3D wireframe mesh matrix</span>
            </div>
            <button
              id="toggle-lidar-sensor"
              type="button"
              onClick={() => {
                setLidarModeActive(!lidarModeActive);
                playHudSound('success');
              }}
              className={`min-h-[34px] text-[9px] px-2.5 py-1 rounded font-extrabold transition shrink-0 cursor-pointer border ${
                lidarModeActive ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-slate-900 border-slate-800 text-slate-500'
              }`}
            >
              {lidarModeActive ? 'ACTIVE' : 'MUTED'}
            </button>
          </div>

          <div className="bg-slate-900/30 border border-slate-900/60 rounded-lg p-2.5 font-mono space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[9px] text-slate-300 font-bold uppercase">RF Noise Interference</span>
              <span className="text-[10px] text-cyan-400 font-bold">{rfInterference}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={rfInterference}
              onChange={(e) => {
                setRfInterference(Number(e.target.value));
                playHudSound('static');
              }}
              className="w-full accent-cyan-400 h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="bg-slate-900/30 border border-slate-900/60 rounded-lg p-2.5 font-mono space-y-2">
            <span className="text-[9px] text-slate-300 font-bold block uppercase">GPS Spatial Geofence</span>
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {(['commercial', 'court', 'sanctuary'] as const).map((zone) => (
                <button
                  key={zone}
                  type="button"
                  onClick={() => {
                    setGeofenceZone(zone);
                    playHudSound('beep');
                    addLog({
                      deviceModel: 'GPS_GEOFENCE',
                      action: 'discovered',
                      shieldApplied: zone === 'court' ? 'SILENCE_MODE' : zone === 'sanctuary' ? 'SANCTUARY_SHIELD' : 'STANDARD_SHIELD',
                      distance: 0,
                      rotatedId: `ZONE_${zone.toUpperCase()}`,
                    });
                  }}
                  className={`min-h-[34px] text-[8px] py-1 rounded font-bold uppercase transition cursor-pointer ${
                    geofenceZone === zone ? 'bg-cyan-500/10 border border-cyan-500/40 text-cyan-400' : 'bg-slate-950 border border-slate-850 text-slate-500'
                  }`}
                >
                  {zone}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <span className="text-[8px] font-mono text-slate-500 uppercase tracking-wider font-semibold block">Data &amp; Alert Layers</span>
          {[
            { id: 'toggle-left-telemetry', label: 'Left Telemetry HUD', val: showLeftTelemetry, set: setShowLeftTelemetry },
            { id: 'toggle-right-telemetry', label: 'Right Shield Pref', val: showRightTelemetry, set: setShowRightTelemetry },
            { id: 'toggle-calibration-rings', label: 'Calibration Rings', val: showCalibrationRings, set: setShowCalibrationRings },
            { id: 'toggle-status-banners', label: 'Emergency Banners', val: showStatusBanners, set: setShowStatusBanners },
            { id: 'toggle-guidance-overlay', label: 'Guidance Prompts', val: showGuidanceOverlay, set: setShowGuidanceOverlay },
            { id: 'toggle-camera-error-alert', label: 'Webcam Error Banner', val: showCameraErrorAlert, set: setShowCameraErrorAlert },
          ].map((row) => (
            <div key={row.id} className="bg-slate-900/30 border border-slate-900/60 rounded-lg p-2 flex items-center justify-between font-mono gap-3">
              <span className="text-[9px] text-slate-300 font-bold uppercase">{row.label}</span>
              <button
                id={row.id}
                type="button"
                onClick={() => row.set(!row.val)}
                className={`min-h-[32px] text-[9px] px-2.5 py-1 rounded font-extrabold transition shrink-0 cursor-pointer border ${
                  row.val ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-slate-900 border-slate-800 text-slate-500'
                }`}
              >
                {row.val ? 'ACTIVE' : 'MUTED'}
              </button>
            </div>
          ))}
        </div>

        <div className="bg-cyan-950/10 border border-cyan-950 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between font-mono gap-3">
            <span className="text-[10px] text-cyan-400 uppercase tracking-wider font-bold">Master Override</span>
            <button
              id="toggle-master-overlays"
              type="button"
              onClick={() => setHideAllOverlays(!hideAllOverlays)}
              className={`min-h-[36px] text-[9px] px-2.5 py-1 rounded font-extrabold transition cursor-pointer border ${
                !hideAllOverlays ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              {!hideAllOverlays ? '🟢 ALL SHOW' : '⚪ HIDE ALL'}
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider font-mono">Target Mapping Architecture</span>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            id="set-ai-tracking-face"
            type="button"
            onClick={() => {
              setAiTrackingMode('face');
              setAiTrackingActive(true);
            }}
            className={`min-h-[48px] text-[10px] py-2 px-2.5 rounded-lg border font-bold text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
              aiTrackingMode === 'face' ? 'bg-cyan-950/40 border-cyan-500 text-cyan-400 shadow-[0_0_6px_rgba(6,182,212,0.15)]' : 'bg-slate-950 border-slate-900 hover:bg-slate-900 text-slate-400'
            }`}
          >
            <Smile className="w-4 h-4 shrink-0" />
            <span>FACE MESH</span>
          </button>

          <button
            id="set-ai-tracking-body"
            type="button"
            onClick={() => {
              setAiTrackingMode('body');
              setAiTrackingActive(true);
            }}
            className={`min-h-[48px] text-[10px] py-2 px-2.5 rounded-lg border font-bold text-center transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
              aiTrackingMode === 'body' ? 'bg-emerald-950/40 border-emerald-500 text-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.15)]' : 'bg-slate-950 border-slate-900 hover:bg-slate-900 text-slate-400'
            }`}
          >
            <UserCheck className="w-4 h-4 shrink-0" />
            <span>BODY CONTOUR</span>
          </button>
        </div>
      </div>

      <div className="bg-slate-950/40 border border-slate-900 rounded-lg p-2.5 space-y-2 text-[10px] font-mono text-slate-400">
        <div className="flex justify-between items-center">
          <span>Sway &amp; Path Speed:</span>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setAiSwaySpeed((s) => Math.max(0.5, s - 0.5))} className="px-2 py-1 bg-slate-900 border border-slate-800 text-[10px] rounded hover:text-white cursor-pointer">
              -
            </button>
            <span className="text-slate-200 font-bold">{aiSwaySpeed}x</span>
            <button type="button" onClick={() => setAiSwaySpeed((s) => Math.min(3, s + 0.5))} className="px-2 py-1 bg-slate-900 border border-slate-800 text-[10px] rounded hover:text-white cursor-pointer">
              +
            </button>
          </div>
        </div>
        <div className="flex justify-between">
          <span>Censor Centroid:</span>
          <span className="text-cyan-400 font-bold">
            X: {blurPosition.x}% | Y: {blurPosition.y}%
          </span>
        </div>

        <div className="pt-2 border-t border-slate-900/60 space-y-3 font-sans">
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-slate-300 font-bold text-[10px]">
              <span>Lens Calibration Y-Offset:</span>
              <span className="text-emerald-400 font-bold font-mono">{calibrationYOffset >= 0 ? `+${calibrationYOffset}` : calibrationYOffset}%</span>
            </div>
            <input
              type="range"
              min="-20"
              max="20"
              step="1"
              value={calibrationYOffset}
              onChange={(e) => setCalibrationYOffset(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-slate-900 rounded-lg appearance-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-slate-300 font-bold text-[10px]">
              <span>Lens Calibration X-Offset:</span>
              <span className="text-emerald-400 font-bold font-mono">{calibrationXOffset >= 0 ? `+${calibrationXOffset}` : calibrationXOffset}%</span>
            </div>
            <input
              type="range"
              min="-20"
              max="20"
              step="1"
              value={calibrationXOffset}
              onChange={(e) => setCalibrationXOffset(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-slate-900 rounded-lg appearance-none"
            />
          </div>
        </div>
      </div>

      <VisionBackendPanel />

      <button
        id="reset-ai-target-btn"
        type="button"
        onClick={onRecenterTracking}
        className="w-full min-h-[42px] bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 text-[10px] py-2 rounded-lg transition font-semibold font-mono cursor-pointer"
      >
        Recenter AI Tracking Origin
      </button>
    </motion.div>
  );
};
