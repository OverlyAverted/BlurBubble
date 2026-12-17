import React from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Camera,
  Cpu,
  Download,
  Eye,
  EyeOff,
  Info,
  Scan,
  Shield,
  ShieldAlert,
  Sliders,
  Smile,
  Sparkle,
  Square,
  UserCheck,
  Video,
  Zap,
} from 'lucide-react';
import { CitizenState, DetectionLog, PrivacyLevel } from '../../types';

export interface GlassesWebcamViewportProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  wasmCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  handleMouseMove: (e: React.MouseEvent) => void;
  handleMouseUp: () => void;
  handleMouseDown: (e: React.MouseEvent) => void;
  handleTouchMove: (e: React.TouchEvent) => void;
  handleTouchStart: (e: React.TouchEvent) => void;
  handleViewportClick: (e: React.MouseEvent<HTMLDivElement>) => void;
  showDiagnostics: boolean;
  setShowDiagnostics: React.Dispatch<React.SetStateAction<boolean>>;
  hideAllOverlays: boolean;
  setHideAllOverlays: React.Dispatch<React.SetStateAction<boolean>>;
  opticalFilter: 'rgb' | 'ir_pinhole' | 'thermal' | 'lidar';
  setOpticalFilter: React.Dispatch<React.SetStateAction<'rgb' | 'ir_pinhole' | 'thermal' | 'lidar'>>;
  showDepthMesh: boolean;
  setShowDepthMesh: React.Dispatch<React.SetStateAction<boolean>>;
  spatialNoiseInjector: boolean;
  setSpatialNoiseInjector: React.Dispatch<React.SetStateAction<boolean>>;
  lidarModeActive: boolean;
  rfInterference: number;
  useVirtualWebcam: boolean;
  showCalibrationRings: boolean;
  webcamError: string | null;
  showCameraErrorAlert: boolean;
  startWebcam: () => void;
  showHolographicAvatar: boolean;
  showTargetTagLabel: boolean;
  blurPosition: { x: number; y: number; scale?: number };
  aiTrackingMode: 'static' | 'face' | 'body';
  webcamFacingMode: 'user' | 'environment';
  setWebcamFacingMode: React.Dispatch<React.SetStateAction<'user' | 'environment'>>;
  selectedWebcamId: string;
  setSelectedWebcamId: React.Dispatch<React.SetStateAction<string>>;
  webcamActive: boolean;
  availableCameras: MediaDeviceInfo[];
  citizenState: CitizenState;
  showGuidanceOverlay: boolean;
  aiTrackingActive: boolean;
  aiScanLineY: number;
  showFaceMeshMask: boolean;
  showCensorOverlay: boolean;
  accelData: { x: number; y: number; z: number };
  gyroData: { alpha: number; beta: number; gamma: number };
  simulatedTilt: { pitch: number; roll: number };
  wasmStats: { wasmLatency: number; jsLatency: number; fps: number; wasmActive: boolean };
  getOverlayStyles: (level: PrivacyLevel) => React.CSSProperties;
  handleCaptureRedactedPhoto: () => void;
  handleToggleRedactedVideoRecording: () => void;
  isRecordingRedactedVideo: boolean;
  redactedRecordSeconds: number;
}

export const GlassesWebcamViewport: React.FC<GlassesWebcamViewportProps> = ({
  containerRef,
  videoRef,
  wasmCanvasRef,
  handleMouseMove,
  handleMouseUp,
  handleMouseDown,
  handleTouchMove,
  handleTouchStart,
  handleViewportClick,
  showDiagnostics,
  setShowDiagnostics,
  hideAllOverlays,
  setHideAllOverlays,
  opticalFilter,
  setOpticalFilter,
  showDepthMesh,
  setShowDepthMesh,
  spatialNoiseInjector,
  setSpatialNoiseInjector,
  lidarModeActive,
  rfInterference,
  useVirtualWebcam,
  showCalibrationRings,
  webcamError,
  showCameraErrorAlert,
  startWebcam,
  showHolographicAvatar,
  showTargetTagLabel,
  blurPosition,
  aiTrackingMode,
  webcamFacingMode,
  setWebcamFacingMode,
  selectedWebcamId,
  setSelectedWebcamId,
  webcamActive,
  availableCameras,
  citizenState,
  showGuidanceOverlay,
  aiTrackingActive,
  aiScanLineY,
  showFaceMeshMask,
  showCensorOverlay,
  accelData,
  gyroData,
  simulatedTilt,
  wasmStats,
  getOverlayStyles,
  handleCaptureRedactedPhoto,
  handleToggleRedactedVideoRecording,
  isRecordingRedactedVideo,
  redactedRecordSeconds,
}) => {
  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleMouseUp}
      onClick={handleViewportClick}
      className="relative w-full aspect-video min-h-[260px] flex items-center justify-center bg-slate-950 select-none cursor-crosshair overflow-hidden"
    >
      {showDiagnostics && !hideAllOverlays && (
        <div className="hidden sm:flex absolute bottom-16 left-4 z-40 flex-wrap items-center gap-1.5 bg-slate-950/90 p-1.5 rounded-xl border border-slate-800 shadow-2xl backdrop-blur-md">
          <span className="text-[9px] font-mono font-bold text-slate-400 px-1 uppercase tracking-wider">OPTICAL HUD:</span>
          {(['rgb', 'ir_pinhole', 'thermal', 'lidar'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setOpticalFilter(mode)}
              className={`px-2 py-1 rounded text-[9px] font-mono font-bold uppercase transition cursor-pointer ${
                opticalFilter === mode ? 'bg-emerald-500 text-slate-950 font-extrabold shadow-sm' : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {mode === 'rgb' ? '📷 RGB' : mode === 'ir_pinhole' ? '🔴 IR Pinhole' : mode === 'thermal' ? '🔥 Thermal' : '⚡ LiDAR'}
            </button>
          ))}
          <div className="h-4 w-[1px] bg-slate-800 mx-1" />
          <button
            type="button"
            onClick={() => setShowDepthMesh(!showDepthMesh)}
            className={`px-2 py-1 rounded text-[9px] font-mono font-bold uppercase transition cursor-pointer flex items-center gap-1 ${
              showDepthMesh ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-extrabold' : 'bg-slate-900 text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            🌐 3D Depth Mesh
          </button>
          {showDepthMesh && (
            <button
              type="button"
              onClick={() => setSpatialNoiseInjector(!spatialNoiseInjector)}
              className={`px-2 py-1 rounded text-[9px] font-mono font-bold uppercase transition cursor-pointer flex items-center gap-1 ${
                spatialNoiseInjector
                  ? 'bg-purple-500/30 text-purple-300 border border-purple-500/50 animate-pulse font-extrabold'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              ⚡ Spatial Noise Injector
            </button>
          )}
        </div>
      )}

      {opticalFilter === 'ir_pinhole' && (
        <div className="absolute inset-0 z-30 pointer-events-none bg-emerald-950/20 mix-blend-screen overflow-hidden font-mono border-2 border-emerald-500/60">
          <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(16,185,129,0.25)_0%,transparent_70%)]" />
          <div className="absolute top-4 right-4 bg-slate-950/90 border border-emerald-500/40 px-2.5 py-1 rounded text-emerald-400 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>IR PINHOLE LENS DETECTOR: ACTIVE</span>
          </div>
          <div className="absolute left-[42%] top-[28%] w-12 h-12 border-2 border-red-500 rounded-lg flex items-center justify-center animate-ping" style={{ animationDuration: '2s' }}>
            <span className="text-[7px] text-red-400 font-bold bg-slate-950/90 px-1 rounded -top-4 absolute">LENS_REFLECTION_940nm</span>
          </div>
          <div className="absolute left-[68%] top-[35%] w-10 h-10 border border-yellow-400 rounded-full flex items-center justify-center">
            <span className="text-[7px] text-yellow-300 font-bold bg-slate-950/90 px-1 rounded -top-4 absolute">IR_ILLUMINATOR</span>
          </div>
        </div>
      )}

      {opticalFilter === 'thermal' && (
        <div className="absolute inset-0 z-30 pointer-events-none mix-blend-color-burn opacity-70 bg-gradient-to-r from-purple-900 via-rose-600 to-amber-400 filter contrast-200 saturate-200">
          <div className="absolute top-4 right-4 bg-slate-950/90 border border-amber-500/40 px-2.5 py-1 rounded text-amber-400 text-[10px] font-bold uppercase tracking-widest">
            🔥 THERMAL HEAT SIGNATURE PALETTE
          </div>
        </div>
      )}

      {showDepthMesh && (
        <div className="absolute inset-0 z-30 pointer-events-none font-mono">
          <svg className="w-full h-full opacity-60">
            <defs>
              <pattern id="depthGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke={spatialNoiseInjector ? '#a855f7' : '#06b6d4'} strokeWidth="0.5" strokeDasharray={spatialNoiseInjector ? '2 2' : 'none'} />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#depthGrid)" />
          </svg>
          {spatialNoiseInjector && (
            <div className="absolute top-12 left-4 bg-purple-950/90 border border-purple-500/50 px-2.5 py-1 rounded text-purple-300 text-[9px] font-bold uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping" />
              <span>SPATIAL MESH DISTORTION VECTOR: ACTIVE</span>
            </div>
          )}
        </div>
      )}

      {lidarModeActive && (
        <div className="absolute inset-0 z-20 pointer-events-none bg-emerald-950/20 mix-blend-screen overflow-hidden flex flex-col justify-between p-3 font-mono border-2 border-emerald-500/80 animate-pulse">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(16,185,129,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.15)_1px,transparent_1px)] bg-[size:16px_16px] opacity-70" />
          <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(52,211,153,0.3)_10%,transparent_80%)]" />
          <div className="absolute top-4 left-4 space-y-1 text-emerald-400 text-[10px] uppercase font-bold tracking-widest drop-shadow-[0_0_4px_rgba(52,211,153,0.6)]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>[ ACTIVE LIDAR DEPTH RANGE ]</span>
            </div>
            <div>RANGE LIMIT: 45m SPATIAL RESOLUTION</div>
            <div>FREQUENCY: 940nm INFRARED PULSED</div>
          </div>
          <div className="absolute bottom-4 right-4 text-right space-y-0.5 text-emerald-400 text-[8px] drop-shadow-[0_0_4px_rgba(52,211,153,0.6)]">
            <div>REFRESH: 120 Hz</div>
            <div>LATENCY: 1.2 ms NPU_PASS</div>
            <div>DENSITY: 2.4 MILLION POINTS/SEC</div>
          </div>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <motion.div className="w-48 h-48 border-2 border-dashed border-emerald-400/60 rounded-full" animate={{ rotate: 360 }} transition={{ duration: 12, repeat: Infinity, ease: 'linear' }} />
            <motion.div className="w-24 h-24 border border-dotted border-emerald-300/40 rounded-full" animate={{ rotate: -360 }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }} />
          </div>
        </div>
      )}

      {rfInterference > 0 && (
        <div
          className="absolute inset-0 z-40 pointer-events-none overflow-hidden mix-blend-screen bg-slate-950/20 flex items-center justify-center font-mono"
          style={{ opacity: rfInterference / 100 }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.15)_10%,transparent_90%)] bg-[size:3px_3px] opacity-80 animate-pulse" />
          <div className="absolute inset-y-0 w-full bg-[linear-gradient(rgba(255,255,255,0.08)_50%,transparent_50%)] bg-[size:100%_8px] opacity-70 animate-bounce" />
          <div className="px-3 py-1 bg-black/90 border border-amber-500/80 rounded text-amber-500 text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
            <span>[ ⚠️ SIGNAL INTERFERENCE DETECTED: {rfInterference}% ]</span>
          </div>
        </div>
      )}

      {useVirtualWebcam ? (
        <div className="absolute inset-0 bg-slate-950 overflow-hidden flex items-center justify-center">
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(circle, rgba(6, 182, 212, 0.15) 1.5px, transparent 1.5px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/85 pointer-events-none" />

          {showCalibrationRings && !hideAllOverlays && (
            <>
              <div className="absolute w-[80%] aspect-square border border-slate-900/40 rounded-full pointer-events-none animate-pulse" />
              <div className="absolute w-[50%] aspect-square border border-slate-900/20 rounded-full pointer-events-none" />
              <div className="absolute w-[20%] aspect-square border border-slate-900/10 rounded-full pointer-events-none" />
            </>
          )}

          {webcamError && showCameraErrorAlert && !hideAllOverlays && (
            <div className="absolute top-12 inset-x-3 sm:inset-x-4 bg-slate-900/95 border border-amber-500/40 text-amber-400 font-mono text-[10px] p-3 rounded-xl z-30 flex flex-col sm:flex-row items-center justify-between gap-2 shadow-2xl backdrop-blur-md">
              <div className="flex items-start gap-2 leading-normal">
                <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5 animate-pulse" />
                <div className="space-y-0.5 text-left">
                  <p className="font-bold">WEBCAM UNAVAILABLE</p>
                  <p className="text-[9px] text-slate-400">Running in Virtual NPU Emulator Mode.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={startWebcam}
                className="bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[9px] font-bold px-3 py-1.5 rounded-lg transition uppercase tracking-wider cursor-pointer shrink-0"
              >
                Retry Cam
              </button>
            </div>
          )}

          {(showHolographicAvatar || showTargetTagLabel) && !hideAllOverlays && (
            <div
              style={{
                position: 'absolute',
                left: `${blurPosition.x}%`,
                top: `${blurPosition.y}%`,
                transform: 'translate(-50%, -50%)',
                width: aiTrackingMode === 'body' ? '140px' : '110px',
                height: aiTrackingMode === 'body' ? '220px' : '110px',
              }}
              className="absolute pointer-events-none flex items-center justify-center transition-transform duration-100 ease-out"
            >
              {showHolographicAvatar && (
                <>
                  <div className="absolute inset-0 rounded-full bg-cyan-500/5 blur-3xl animate-pulse" />
                  <svg className="w-full h-full text-cyan-400/20 filter drop-shadow-[0_0_8px_rgba(34,211,238,0.25)]" viewBox="0 0 100 100" fill="none">
                    {aiTrackingMode === 'face' ? (
                      <g>
                        <ellipse cx="50" cy="50" rx="32" ry="40" stroke="currentColor" strokeWidth="1.5" />
                        <path d="M 35,62 Q 50,74 65,62" stroke="currentColor" strokeWidth="1.5" />
                        <ellipse cx="36" cy="44" rx="4" ry="6" stroke="currentColor" strokeWidth="1.5" />
                        <ellipse cx="64" cy="44" rx="4" ry="6" stroke="currentColor" strokeWidth="1.5" />
                        <circle cx="36" cy="44" r="2" fill="currentColor" />
                        <circle cx="64" cy="44" r="2" fill="currentColor" />
                        <path d="M 50,44 L 46,55 L 50,55" stroke="currentColor" strokeWidth="1.5" />
                      </g>
                    ) : (
                      <g>
                        <circle cx="50" cy="20" r="12" stroke="currentColor" strokeWidth="1.5" />
                        <path d="M 50,32 L 50,72" stroke="currentColor" strokeWidth="2.5" />
                        <path d="M 25,38 L 75,38" stroke="currentColor" strokeWidth="2" />
                        <path d="M 25,38 L 20,58 L 15,75" stroke="currentColor" strokeWidth="1.5" />
                        <path d="M 75,38 L 80,58 L 85,75" stroke="currentColor" strokeWidth="1.5" />
                        <path d="M 50,72 L 35,95" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
                        <path d="M 50,72 L 65,95" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
                      </g>
                    )}
                  </svg>
                </>
              )}
              {showTargetTagLabel && (
                <div className="absolute -bottom-8 font-mono text-[7px] text-cyan-400 font-bold tracking-widest uppercase bg-slate-950/90 px-2 py-0.5 rounded border border-cyan-950">
                  VIRTUAL_NPU_TARGET
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-cover ${webcamFacingMode === 'user' && !selectedWebcamId ? 'scale-x-[-1]' : ''}`}
          />

          {webcamActive && !hideAllOverlays && (
            <div className="absolute top-3 left-3 z-30 flex flex-wrap items-center gap-1.5 max-w-[65%] select-none">
              <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-1 flex items-center gap-1 shadow-xl backdrop-blur-md">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setWebcamFacingMode('user');
                    setSelectedWebcamId('');
                  }}
                  className={`px-2 py-1 rounded-lg text-[9px] sm:text-[10px] font-mono font-bold transition-all uppercase cursor-pointer ${
                    webcamFacingMode === 'user' && !selectedWebcamId
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Front
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setWebcamFacingMode('environment');
                    setSelectedWebcamId('');
                  }}
                  className={`px-2 py-1 rounded-lg text-[9px] sm:text-[10px] font-mono font-bold transition-all uppercase cursor-pointer ${
                    webcamFacingMode === 'environment' && !selectedWebcamId
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Back
                </button>
              </div>

              {availableCameras.length > 0 && (
                <div className="hidden sm:flex bg-slate-950/90 border border-slate-800 rounded-xl p-1 shadow-xl items-center backdrop-blur-md">
                  <select
                    id="webcam-device-select"
                    value={selectedWebcamId}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setSelectedWebcamId(e.target.value)}
                    className="bg-transparent text-slate-300 font-mono text-[9px] font-bold border-none outline-none focus:ring-0 max-w-[140px] cursor-pointer"
                  >
                    <option value="" className="bg-slate-950 text-slate-300">
                      Auto ({webcamFacingMode === 'user' ? 'Front' : 'Back'})
                    </option>
                    {availableCameras.map((device, i) => (
                      <option key={device.deviceId} value={device.deviceId} className="bg-slate-950 text-slate-300">
                        {device.label || `Camera ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5 select-none">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowDiagnostics(!showDiagnostics);
              }}
              className={`px-2 py-1.5 rounded-xl text-[9px] sm:text-[10px] font-mono font-bold transition flex items-center gap-1 shadow-xl border cursor-pointer backdrop-blur-md ${
                showDiagnostics
                  ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                  : 'bg-slate-950/90 hover:bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
              title={showDiagnostics ? 'Hide diagnostic HUD and mesh' : 'Show diagnostic HUD telemetry'}
            >
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">{showDiagnostics ? 'HUD: ON' : 'HUD: OFF'}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setHideAllOverlays(!hideAllOverlays);
              }}
              className={`px-2 py-1.5 rounded-xl text-[9px] sm:text-[10px] font-mono font-bold transition flex items-center gap-1 shadow-xl border cursor-pointer backdrop-blur-md ${
                hideAllOverlays
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-slate-950/90 hover:bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
              title={hideAllOverlays ? 'Show interface overlays' : 'Hide controls for ultra clean view'}
            >
              {hideAllOverlays ? (
                <>
                  <Eye className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">SHOW UI</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden sm:inline">CLEAN SCREEN</span>
                </>
              )}
            </button>
          </div>

          {!citizenState.isBroadcasting && showGuidanceOverlay && !hideAllOverlays && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-10 p-6 text-center">
              <div className="w-16 h-16 rounded-full border border-dashed border-slate-400/50 animate-spin flex items-center justify-center mb-3" style={{ animationDuration: '20s' }}>
                <Info className="w-6 h-6 text-slate-400 shrink-0" />
              </div>
              <p className="text-sm font-semibold text-white">Citizen Beacon is Off</p>
              <p className="text-xs text-slate-400 max-w-sm mt-1">
                Turn your Citizen Beacon <strong className="text-emerald-400">ON</strong> to test how smart glasses immediately censor your webcam feed.
              </p>
            </div>
          )}

          {(citizenState.emergencyPrivacyActive || (citizenState.isBroadcasting && !citizenState.overrideActive)) && (
            <>
              {showDiagnostics && !hideAllOverlays && aiTrackingActive && (
                <div
                  style={{
                    position: 'absolute',
                    left: `${blurPosition.x}%`,
                    top: `${blurPosition.y}%`,
                    transform: 'translate(-50%, -50%)',
                    width: aiTrackingMode === 'body' ? '180px' : '160px',
                    height: aiTrackingMode === 'body' ? '280px' : '160px',
                  }}
                  className="absolute pointer-events-none z-20 flex items-center justify-center font-mono"
                >
                  <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-cyan-400" />
                  <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-cyan-400" />
                  <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-cyan-400" />
                  <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-cyan-400" />

                  <div className="absolute -top-6 bg-slate-950/85 px-1.5 py-0.5 rounded border border-cyan-500/30 text-[7px] text-cyan-400 font-bold tracking-wider uppercase whitespace-nowrap">
                    {aiTrackingMode === 'face' ? '👁️ AI_LOCKED: FACE_MESH' : '🧍 AI_LOCKED: BODY_CONTOUR'} (99.4%)
                  </div>
                  <div className="absolute inset-x-0 h-[2px] bg-cyan-400/80 shadow-[0_0_8px_rgba(34,211,238,0.8)]" style={{ top: `${aiScanLineY}%` }} />

                  <svg className="w-full h-full text-cyan-400/40" viewBox="0 0 100 100" fill="none">
                    {aiTrackingMode === 'face' ? (
                      <g className="text-cyan-400">
                        <ellipse cx="50" cy="50" rx="32" ry="40" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
                        <path
                          d="M 50,15 L 35,28 L 50,38 Z M 50,15 L 65,28 L 50,38 Z M 35,28 L 22,42 L 36,44 L 50,38 Z M 65,28 L 78,42 L 64,44 L 50,38 Z M 36,44 L 50,52 L 64,44 L 50,38 Z M 22,42 L 20,58 L 35,62 L 36,44 Z M 78,42 L 80,58 L 65,62 L 64,44 Z M 35,62 L 50,72 L 65,62 L 50,52 Z M 20,58 L 26,76 L 40,84 L 50,72 L 35,62 Z M 80,58 L 74,76 L 60,84 L 50,72 L 65,62 Z M 40,84 L 50,88 L 60,84 L 50,72 Z"
                          stroke="currentColor"
                          strokeWidth="0.75"
                          fill="rgba(34, 211, 238, 0.08)"
                        />
                        <circle cx="50" cy="50" r="12" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2" className="animate-pulse" />
                        <circle cx="50" cy="52" r="2.5" fill="currentColor" className="animate-ping" style={{ animationDuration: '2s' }} />
                      </g>
                    ) : (
                      <g className="text-emerald-400">
                        <rect x="10" y="8" width="80" height="84" rx="10" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
                        <path
                          d="M 50,14 L 38,24 L 50,30 Z M 50,14 L 62,24 L 50,30 Z M 38,24 L 25,32 L 35,48 L 50,30 Z M 62,24 L 75,32 L 65,48 L 50,30 Z M 35,48 L 50,56 L 65,48 L 50,30 Z M 25,32 L 18,52 L 28,54 L 35,48 Z M 75,32 L 82,52 L 72,54 L 65,48 Z M 28,54 L 40,70 L 50,56 L 35,48 Z M 72,54 L 60,70 L 50,56 L 65,48 Z M 40,70 L 50,78 L 60,70 L 50,56 Z M 28,54 L 20,84 L 38,88 L 40,70 Z M 72,54 L 80,84 L 62,88 L 60,70 Z M 38,88 L 50,92 L 62,88 L 50,78 Z"
                          stroke="currentColor"
                          strokeWidth="0.75"
                          fill="rgba(16, 185, 129, 0.08)"
                        />
                      </g>
                    )}
                  </svg>
                </div>
              )}

              {showFaceMeshMask && aiTrackingActive && (
                <div
                  style={{
                    position: 'absolute',
                    left: `${blurPosition.x}%`,
                    top: `${blurPosition.y}%`,
                    transform: `translate(-50%, -50%) rotateX(${(blurPosition.y - 40) * 0.4}deg) rotateY(${-(blurPosition.x - 50) * 0.4}deg) rotateZ(${(blurPosition.x - 50) * 0.15}deg) scale(${
                      aiTrackingMode === 'body' ? 0.8 : 1.1 - (Math.abs(blurPosition.x - 50) + Math.abs(blurPosition.y - 40)) * 0.002
                    })`,
                    transformStyle: 'preserve-3d',
                    perspective: '1000px',
                    width: '180px',
                    height: '180px',
                  }}
                  className="absolute pointer-events-none z-25 flex items-center justify-center transition-transform duration-75 ease-out"
                >
                  <svg className="w-full h-full text-cyan-400 drop-shadow-[0_0_8px_rgba(6,182,212,0.65)]" viewBox="0 0 100 100" fill="none">
                    <defs>
                      <radialGradient id="meshGrad" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="rgba(6, 182, 212, 0.2)" />
                        <stop offset="70%" stopColor="rgba(6, 182, 212, 0.05)" />
                        <stop offset="100%" stopColor="rgba(6, 182, 212, 0)" />
                      </radialGradient>
                    </defs>
                    <ellipse cx="50" cy="50" rx="35" ry="42" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" className="opacity-45" />
                    <path
                      d="M 50,8 L 35,18 L 50,28 Z M 50,8 L 65,18 L 50,28 Z M 35,18 L 22,34 L 35,36 L 50,28 Z M 65,18 L 78,34 L 65,36 L 50,28 Z M 35,36 L 50,44 L 65,36 L 50,28 Z M 22,34 L 18,50 L 32,54 L 35,36 Z M 78,34 L 82,50 L 68,54 L 65,36 Z M 32,54 L 50,62 L 68,54 L 50,44 Z M 18,50 L 22,68 L 36,74 L 50,62 L 32,54 Z M 82,50 L 78,68 L 64,74 L 50,62 L 68,54 Z M 36,74 L 50,80 L 64,74 L 50,62 Z M 36,74 L 50,92 L 64,74 Z"
                      stroke="currentColor"
                      strokeWidth="0.5"
                      fill="url(#meshGrad)"
                      className="opacity-75 animate-pulse"
                    />
                    <circle cx="50" cy="44" r="2" fill="currentColor" className="animate-ping" style={{ animationDuration: '3s' }} />
                  </svg>
                </div>
              )}

              {showCensorOverlay && (() => {
                const renderTick = performance.now() * 0.003;
                let scaleFactor = blurPosition.scale !== undefined ? blurPosition.scale : 1.0;
                if (citizenState.autoCalibrate) {
                  const accelImpulse = Math.abs(accelData.x + accelData.y + accelData.z);
                  const accelModifier = accelImpulse > 0.1 ? Math.min(0.08, accelImpulse * 0.004) : 0;
                  scaleFactor = scaleFactor * (1.0 + Math.sin(renderTick * 5) * accelModifier);
                }
                const isBody = aiTrackingMode === 'body';
                const baseWidth = isBody ? 180 : 140;
                const baseHeight = isBody ? 280 : 175;
                const dynamicWidth = baseWidth * scaleFactor;
                const dynamicHeight = baseHeight * scaleFactor;
                const dynamicClipPath = isBody ? 'none' : 'ellipse(50% 50% at 50% 50%)';

                let rotX = (blurPosition.y - 40) * 0.3;
                let rotY = -(blurPosition.x - 50) * 0.3;
                let rotZ = (blurPosition.x - 50) * 0.08;

                if (citizenState.autoCalibrate) {
                  const pitchOffset = gyroData.beta ? (gyroData.beta - 45) * 0.35 : simulatedTilt.pitch * 0.35;
                  const rollOffset = gyroData.gamma ? gyroData.gamma * 0.4 : simulatedTilt.roll * 0.4;
                  const yawOffset = gyroData.alpha ? (gyroData.alpha % 360) * 0.04 : (simulatedTilt.pitch + simulatedTilt.roll) * 0.04;
                  rotX += pitchOffset;
                  rotY -= rollOffset;
                  rotZ += yawOffset;
                }

                return (
                  <motion.div
                    style={{
                      position: 'absolute',
                      left: `${blurPosition.x}%`,
                      top: `${blurPosition.y}%`,
                      width: `${dynamicWidth}px`,
                      height: `${dynamicHeight}px`,
                      transform: `translate(-50%, -50%) perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg)`,
                      clipPath: dynamicClipPath,
                      WebkitClipPath: dynamicClipPath,
                    }}
                    className={`absolute flex items-center justify-center cursor-move z-10 overflow-hidden ${
                      isBody ? 'rounded-t-[5rem] rounded-b-[4rem]' : 'rounded-full'
                    }`}
                  >
                    <canvas
                      ref={wasmCanvasRef}
                      width={aiTrackingMode === 'body' ? 140 : 120}
                      height={aiTrackingMode === 'body' ? 220 : 140}
                      className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none z-0 rounded-full"
                      style={{
                        opacity: citizenState.privacyLevel === 'none' || citizenState.privacyLevel === 'black_bar' || citizenState.privacyLevel === 'magic_removal' ? 0 : 0.85,
                      }}
                    />

                    <div
                      onMouseDown={handleMouseDown}
                      onTouchStart={handleTouchStart}
                      className={`absolute inset-0 flex items-center justify-center group z-20 touch-none ${
                        aiTrackingMode === 'body' ? 'rounded-t-[5rem] rounded-b-[4rem]' : 'rounded-full'
                      } ${
                        showDiagnostics
                          ? citizenState.emergencyPrivacyActive
                            ? 'border-2 border-red-500 bg-red-950/20'
                            : 'border-2 border-emerald-400/80'
                          : 'border-0 bg-transparent'
                      }`}
                    >
                      {showDiagnostics && (
                        <>
                          <div className={`w-3 h-3 rounded-full animate-ping opacity-75 ${citizenState.emergencyPrivacyActive ? 'bg-red-500' : 'bg-emerald-400'}`} />
                          <div className="absolute inset-x-0 bottom-1 bg-black/60 py-0.5 text-center text-[8px] font-mono text-emerald-300 select-none uppercase tracking-widest font-bold">
                            {citizenState.emergencyPrivacyActive ? '🚨 EMERGENCY LOCK' : aiTrackingActive ? 'AI TRACKING ACTIVE' : 'DRAG TO MANUAL'}
                          </div>
                          <div className="hidden sm:block absolute -bottom-16 bg-slate-950/95 border border-emerald-500/30 p-1.5 rounded-lg text-[7px] font-mono text-emerald-400/90 space-y-0.5 select-none text-left leading-tight w-[110px] shadow-2xl backdrop-blur">
                            <p className="font-bold border-b border-emerald-500/20 pb-0.5 text-white uppercase tracking-wider">🔬 WASM ENGINE</p>
                            <p>CORE: <span className="text-cyan-400 font-extrabold">{wasmStats.wasmActive ? 'NPU_ACTIVE' : 'FALLBACK_JS'}</span></p>
                            <p>WASM: <span className="text-white font-extrabold">{wasmStats.wasmLatency} ms</span></p>
                            <p>FREQ: <span className="text-white">{wasmStats.fps} FPS</span></p>
                          </div>
                        </>
                      )}
                    </div>

                    {citizenState.privacyLevel !== 'none' && citizenState.privacyLevel !== 'black_bar' && citizenState.privacyLevel !== 'magic_removal' && (
                      <div
                        className={`w-full h-full relative z-10 ${aiTrackingMode === 'body' ? 'rounded-t-[5rem] rounded-b-[4rem]' : 'rounded-full'}`}
                        style={getOverlayStyles(citizenState.privacyLevel)}
                      >
                        {citizenState.privacyLevel === 'strict_blur' && (
                          <div className="absolute inset-0 overflow-hidden rounded-full flex items-center justify-center pointer-events-none">
                            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/10 via-white/10 to-transparent opacity-80 mix-blend-overlay" />
                            <div className="absolute inset-0 rounded-full border border-emerald-400/40 shadow-[inset_0_0_15px_rgba(255,255,255,0.25)]" />
                            <div className="absolute text-center select-none">
                              <span className="text-[7.5px] font-mono text-emerald-300 font-extrabold uppercase tracking-widest block bg-slate-950/80 px-2 py-0.5 rounded border border-emerald-500/30 shadow-md">
                                🛡️ FROSTED LENS
                              </span>
                            </div>
                          </div>
                        )}

                        {citizenState.privacyLevel === 'pixelate' && (
                          <div className="absolute inset-0 overflow-hidden rounded-full flex flex-wrap items-center justify-center p-1 pointer-events-none">
                            <div className="absolute inset-0 bg-slate-950/90 filter blur-[4px]" />
                            <div className="grid grid-cols-6 grid-rows-6 w-full h-full opacity-95 gap-[1.5px]">
                              {Array.from({ length: 36 }).map((_, i) => (
                                <div
                                  key={i}
                                  className="bg-slate-950 border border-slate-900/40"
                                  style={{
                                    backgroundColor: i % 3 === 0 ? '#022c22' : i % 2 === 0 ? '#0b1329' : '#042f2e',
                                    opacity: 0.9 + (i % 3) * 0.05,
                                  }}
                                />
                              ))}
                            </div>
                            <div className="absolute text-center bg-slate-950/95 px-2 py-0.5 rounded border border-amber-500/30 select-none">
                              <span className="text-[7px] font-mono text-amber-400 font-extrabold uppercase tracking-widest block">MOSAIC_LOCK</span>
                            </div>
                          </div>
                        )}

                        {citizenState.privacyLevel === 'emoji' && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/95 border border-blue-500/30 rounded-full p-2 text-center pointer-events-none">
                            <span className="text-4xl filter drop-shadow-[0_0_12px_rgba(59,130,246,0.6)] animate-bounce" style={{ animationDuration: '2.5s' }}>
                              {['🤫', '🕶️', '🔒', '🛡️', '👽', '👁️'][citizenState.anonymousId.charCodeAt(0) % 6]}
                            </span>
                            <span className="text-[7px] font-mono text-blue-400 tracking-wider font-extrabold mt-2 uppercase select-none">MASK ACTIVE</span>
                          </div>
                        )}
                      </div>
                    )}

                    {citizenState.privacyLevel === 'magic_removal' && (
                      <div
                        className={`w-full h-full relative flex items-center justify-center ${aiTrackingMode === 'body' ? 'rounded-t-[5rem] rounded-b-[4rem]' : ''}`}
                        style={getOverlayStyles('magic_removal')}
                      >
                        <div className="z-10 text-center p-2 text-emerald-400">
                          <Sparkle className="w-6 h-6 mx-auto animate-spin" style={{ animationDuration: '4s' }} />
                          <span className="text-[8px] font-mono tracking-widest font-bold block mt-1">GENERATIVE FILL</span>
                          <span className="text-[6px] text-slate-400 block">INPAINTED_BUFFER</span>
                        </div>
                      </div>
                    )}

                    {citizenState.privacyLevel === 'black_bar' && (
                      <div className="absolute w-full h-10 bg-black border border-slate-800 flex items-center justify-center font-mono text-[9px] text-red-500 font-bold uppercase tracking-widest">
                        [ CENSORED ]
                      </div>
                    )}

                    {citizenState.privacyLevel === 'none' && (
                      <>
                        {citizenState.decoyPersonaBroadcast ? (
                          <div className="absolute top-2 w-max bg-slate-900/95 border border-cyan-500/40 p-3 rounded-xl backdrop-blur shadow-xl text-left pointer-events-none">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                              <span className="font-mono text-xs text-white font-bold">@anon_citizen_842</span>
                            </div>
                            <p className="text-[10px] text-slate-300 max-w-[160px] leading-snug">Decoy Identity Profile. Enforced by BlurBubble.</p>
                          </div>
                        ) : citizenState.adversarialPoisoning || citizenState.rfc9402SocialBlock || citizenState.regulatoryCeaseAndDesist ? (
                          <div className="absolute top-2 w-max bg-slate-950/95 border-2 border-red-500/60 p-3 rounded-xl backdrop-blur shadow-xl text-left pointer-events-none animate-pulse">
                            <div className="flex items-center gap-2 mb-1">
                              <Shield className="w-3.5 h-3.5 text-red-400" />
                              <span className="font-mono text-[9px] text-red-400 font-bold uppercase tracking-widest">[ IDENTITY LOCKED ]</span>
                            </div>
                          </div>
                        ) : citizenState.socialProfile ? (
                          <div className="absolute top-2 w-max bg-slate-900/95 border border-emerald-500/40 p-3 rounded-xl backdrop-blur shadow-xl text-left pointer-events-none">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="w-2 h-2 rounded-full bg-emerald-400" />
                              <span className="font-mono text-xs text-white font-bold">{citizenState.socialProfile.username}</span>
                            </div>
                            <p className="text-[10px] text-slate-300 max-w-[160px] leading-snug">{citizenState.socialProfile.bio}</p>
                          </div>
                        ) : null}
                      </>
                    )}

                    {citizenState.emergencyPrivacyActive && (
                      <div className="absolute inset-0 w-full h-full rounded-full bg-red-950/90 border-2 border-red-500 flex flex-col items-center justify-center p-3 text-center text-red-400 z-20 animate-pulse">
                        <ShieldAlert className="w-8 h-8 mb-1.5 text-red-500 animate-bounce" />
                        <span className="text-[10px] font-mono tracking-widest font-extrabold text-white">HARD OPT-OUT</span>
                        <span className="text-[7px] font-mono text-red-300">EMERGENCY FORCE SHIELD</span>
                      </div>
                    )}

                    {citizenState.showWarpGrid && (() => {
                      const isHeatmap = citizenState.showDepthHeatmap;
                      const overallDepth = Math.max(0, Math.min(1, (scaleFactor - 0.6) / 0.8));
                      const getElementColor = (relativeOffset: number) => {
                        if (!isHeatmap) return 'currentColor';
                        const depth = Math.max(0, Math.min(1, overallDepth + relativeOffset));
                        return depth < 0.5 ? '#10b981' : '#f59e0b';
                      };
                      return (
                        <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden rounded-full flex items-center justify-center">
                          <svg className="absolute inset-0 w-full h-full text-cyan-400/50" viewBox="0 0 100 100" fill="none">
                            <line x1="10" y1="20" x2="90" y2="20" stroke={getElementColor(-0.1)} strokeWidth="0.5" strokeDasharray="1,1" />
                            <line x1="5" y1="40" x2="95" y2="40" stroke={getElementColor(0.05)} strokeWidth="0.5" strokeDasharray="2,1" />
                            <line x1="5" y1="60" x2="95" y2="60" stroke={getElementColor(0.0)} strokeWidth="0.5" strokeDasharray="2,1" />
                            <path d="M 50,5 L 20,40 L 50,60 L 80,40 Z M 20,40 L 5,60 L 50,95 L 95,60 L 80,40 Z" stroke={getElementColor(-0.05)} strokeWidth="0.4" opacity="0.6" />
                            <circle cx="50" cy="55" r="2" fill={getElementColor(0.3)} />
                          </svg>
                        </div>
                      );
                    })()}
                  </motion.div>
                );
              })()}
            </>
          )}
        </>
      )}

      {!hideAllOverlays && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-3 left-3 right-3 sm:right-auto z-30 flex flex-wrap items-center gap-2 select-none"
        >
          <button
            id="hud-capture-redacted-photo-btn"
            type="button"
            onClick={handleCaptureRedactedPhoto}
            className="min-h-[36px] px-3 py-1.5 rounded-xl text-[10px] font-mono font-bold bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 flex items-center gap-1.5 shadow-xl backdrop-blur-md cursor-pointer transition"
            title="Save EXIF-stripped redacted PNG snapshot"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Save Photo (No EXIF)</span>
          </button>

          <button
            id="hud-record-redacted-video-btn"
            type="button"
            onClick={handleToggleRedactedVideoRecording}
            className={`min-h-[36px] px-3 py-1.5 rounded-xl text-[10px] font-mono font-bold border flex items-center gap-1.5 shadow-xl backdrop-blur-md cursor-pointer transition ${
              isRecordingRedactedVideo
                ? 'bg-rose-500/25 hover:bg-rose-500/35 border-rose-400 text-rose-200 animate-pulse'
                : 'bg-slate-950/90 hover:bg-slate-900 border-slate-700 text-slate-200'
            }`}
            title="Record canvas-composited redacted video clip"
          >
            {isRecordingRedactedVideo ? (
              <>
                <Square className="w-3 h-3 fill-rose-400 text-rose-400" />
                <span>Stop Video ({redactedRecordSeconds}s)</span>
              </>
            ) : (
              <>
                <Video className="w-3.5 h-3.5 text-cyan-400" />
                <span>Record Redacted Video</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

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
