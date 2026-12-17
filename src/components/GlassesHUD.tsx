import React, { useRef, useState, useEffect, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Camera,
  Tv,
  Scan,
  HelpCircle,
  ShieldX,
  ShieldAlert,
  Radio,
  Map,
  Flame,
  Mic,
} from 'lucide-react';
import { drawRedactedCompositeFrame, exportRedactedPngSnapshot, pickSupportedVideoMimeType } from '../lib/redactedMediaExport';
import { CitizenState, Pedestrian, PrivacyLevel, DetectionLog } from '../types';
import {
  INITIAL_SCANNED_DEVICES,
  COMPATIBLE_QR_HARDWARES,
  INITIAL_SIMULATED_THREATS,
  INITIAL_PEDESTRIANS,
  ScannedHardwareDevice,
  CompatibleQrHardware,
  SimulatedThreatBlip,
} from '../data/glassesHudData';
import type { LinkedQrDevice } from './glasses/GlassesScannerTab';
import { GlassesWebcamViewport, GlassesWebcamInspector } from './glasses/GlassesWebcamTab';

const GlassesScannerViewport = lazy(() => import('./glasses/GlassesScannerTab').then(m => ({ default: m.GlassesScannerViewport })));
const GlassesScannerInspector = lazy(() => import('./glasses/GlassesScannerTab').then(m => ({ default: m.GlassesScannerInspector })));
const GlassesHeatmapViewport = lazy(() => import('./glasses/GlassesHeatmapTab').then(m => ({ default: m.GlassesHeatmapViewport })));
const GlassesHeatmapInspector = lazy(() => import('./glasses/GlassesHeatmapTab').then(m => ({ default: m.GlassesHeatmapInspector })));
const GlassesStreetViewport = lazy(() => import('./glasses/GlassesStreetTab').then(m => ({ default: m.GlassesStreetViewport })));
const GlassesStreetInspector = lazy(() => import('./glasses/GlassesStreetTab').then(m => ({ default: m.GlassesStreetInspector })));
const GlassesSandboxDisplayToggles = lazy(() => import('./glasses/GlassesStreetTab').then(m => ({ default: m.GlassesSandboxDisplayToggles })));
const GlassesArchitectureBento = lazy(() => import('./glasses/GlassesStreetTab').then(m => ({ default: m.GlassesArchitectureBento })));

const AudioLab = lazy(() => import('./AudioLab'));
const AiPrivacyModuleCard = lazy(() => import('./AiPrivacyModuleCard').then(m => ({ default: m.AiPrivacyModuleCard })));
const PhotoPrivacyRedactor = lazy(() => import('./glasses/PhotoPrivacyRedactor'));

interface GlassesHUDProps {
  citizenState: CitizenState;
  onChange?: (state: CitizenState | ((prev: CitizenState) => CitizenState)) => void;
  addLog: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  logs: DetectionLog[];
  activeTab?: 'webcam' | 'street' | 'scanner' | 'heatmap' | 'audio-lab';
  onTabChange?: (tab: 'webcam' | 'street' | 'scanner' | 'heatmap' | 'audio-lab') => void;
}

export default function GlassesHUD({ citizenState, onChange, addLog, logs = [], activeTab: externalActiveTab, onTabChange: externalOnTabChange }: GlassesHUDProps) {
  const [internalActiveTab, setInternalActiveTab] = useState<'webcam' | 'street' | 'scanner' | 'heatmap' | 'audio-lab'>('webcam');
  const [showOpticsHud, setShowOpticsHud] = useState(false);

  const showSimulatorLab = !!citizenState.showSimulatorLab;
  const activeTab = externalActiveTab || internalActiveTab;
  const setActiveTab = externalOnTabChange || setInternalActiveTab;

  useEffect(() => {
    if (!showSimulatorLab && (activeTab === 'street' || activeTab === 'heatmap' || activeTab === 'audio-lab')) {
      setActiveTab('webcam');
      setShowOpticsHud(false);
    }
  }, [showSimulatorLab, activeTab, setActiveTab]);

  // Emergency Coercion Hard Shutdown States
  const [hardShutdownInProgress, setHardShutdownInProgress] = useState(false);
  const [hardShutdownComplete, setHardShutdownComplete] = useState(false);
  const [confirmShutdown, setConfirmShutdown] = useState(false);
  const [wipingKeys, setWipingKeys] = useState<string[]>([]);

  // Secure GATT Time & Key Syncer key purge logic
  useEffect(() => {
    if (!hardShutdownInProgress) return;
    
    const keysToWipe = [
      "Face Biometric Coordinate Hash Map (128-Landmark Vault)",
      "Rotating Pseudo-random Child Tag Sequence (IETF RFC-6238)",
      "W3C Decentralized Identifier (did:blur) Private Consents",
      "Web Bluetooth GATT Active Authorization Keys",
      "Apple iBeacon Background-Safe Solicitations",
      "Google Eddystone-EID Ephemeral Local Signatures"
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < keysToWipe.length) {
        setWipingKeys(prev => [...prev, keysToWipe[currentStep]]);
        addLog({
          deviceModel: 'SECURE_ENCLAVE_v2',
          action: 'erased',
          shieldApplied: 'SHRED_KEY_' + (currentStep + 1),
          distance: 0,
          rotatedId: keysToWipe[currentStep].substring(0, 16) + '...'
        });
        currentStep++;
      } else {
        clearInterval(interval);
        setHardShutdownComplete(true);
        setHardShutdownInProgress(false);
        if (onChange) {
          onChange(prev => ({
            ...prev,
            isBroadcasting: false,
            registeredEntities: prev.registeredEntities.map(e => ({ ...e, isActive: false })),
            anonymousId: "0000000000000000",
            emergencyPrivacyActive: false
          }));
        }
        addLog({
          deviceModel: 'BLE_BROADCASTER',
          action: 'erased',
          shieldApplied: 'BROADCAST_WIPED',
          distance: 0,
          rotatedId: 'SHUTDOWN_OK'
        });
      }
    }, 450);

    return () => clearInterval(interval);
  }, [hardShutdownInProgress, onChange, addLog]);

  // Confirmation auto-reset timeout
  useEffect(() => {
    if (!confirmShutdown) return;
    const t = setTimeout(() => {
      setConfirmShutdown(false);
    }, 5000);
    return () => clearTimeout(t);
  }, [confirmShutdown]);
  
  // HIGH-IMPACT EXTENSION STATES
  const [lidarModeActive, setLidarModeActive] = useState(false);
  const [rfInterference, setRfInterference] = useState(0); // 0 to 100
  const [geofenceZone, setGeofenceZone] = useState<'commercial' | 'court' | 'sanctuary'>('commercial');
  const [whitelistRegistry, setWhitelistRegistry] = useState<string[]>([]); // whitelisted IDs

  // Web Audio Synth for Sci-Fi feedback
  const playHudSound = (type: 'beep' | 'success' | 'sweep' | 'shutdown' | 'alarm' | 'static') => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'beep') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      } else if (type === 'success') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08); // A5
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      } else if (type === 'sweep') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1400, ctx.currentTime + 0.35);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      } else if (type === 'shutdown') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(60, ctx.currentTime + 0.7);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
        osc.start();
        osc.stop(ctx.currentTime + 0.7);
      } else if (type === 'alarm') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(350, ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      } else if (type === 'static') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(90 + Math.random() * 20, ctx.currentTime);
        gain.gain.setValueAtTime(0.02, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.05);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
      }
    } catch (e) {
      // Audio context block
    }
  };

  // Webcam States
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const webcamSessionRef = useRef<number>(0);
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [useVirtualWebcam, setUseVirtualWebcam] = useState(false);
  const [blurPosition, setBlurPosition] = useState({ x: 50, y: 40, scale: 1.0 }); // percentage coords
  const [childPosition, setChildPosition] = useState({ x: 25, y: 55, scale: 0.85 }); // Child Tag target
  const [strangerPosition, setStrangerPosition] = useState({ x: 75, y: 50, scale: 1.0 }); // Bystander target
  
  // Camera selection option to use front or back camera
  const [webcamFacingMode, setWebcamFacingMode] = useState<'user' | 'environment'>('user');
  const [qrFacingMode, setQrFacingMode] = useState<'environment' | 'user'>('environment');
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedWebcamId, setSelectedWebcamId] = useState<string>('');
  const [selectedQrCameraId, setSelectedQrCameraId] = useState<string>('');

  // Redacted EXIF-stripped Photo & Video Export states
  const [isRecordingRedactedVideo, setIsRecordingRedactedVideo] = useState(false);
  const [redactedRecordSeconds, setRedactedRecordSeconds] = useState(0);
  const [mediaExportStatus, setMediaExportStatus] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaRenderRafRef = useRef<number | null>(null);
  const mediaTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const latestCaptureParamsRef = useRef({
    blurX: 50,
    blurY: 40,
    privacyLevel: citizenState.privacyLevel,
    shouldRedact: true,
    emergencyActive: false,
    isMirrored: true,
    trackingMode: 'face' as 'face' | 'body',
    anonymousId: citizenState.anonymousId,
  });

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices()
        .then(devices => {
          const videoDevices = devices.filter(d => d.kind === 'videoinput');
          setAvailableCameras(videoDevices);
        })
        .catch(err => console.warn("enumerateDevices failed: ", err));
    }
  }, [webcamActive]);
  
  // Kalman Filter Configuration & State Refs
  const [kalmanEnabled, setKalmanEnabled] = useState(true);
  const [kalmanQ, setKalmanQ] = useState(0.08); // Process noise covariance
  const [kalmanR, setKalmanR] = useState(1.8);  // Measurement noise covariance
  const kalmanXStateRef = useRef({ x: 50, p: 1.0 });
  const kalmanYStateRef = useRef({ y: 40, p: 1.0 });
  const [trackingFpsLimit, setTrackingFpsLimit] = useState<number | 'auto'>('auto');
  const [detectedCameraFps, setDetectedCameraFps] = useState<number>(60);

  // Manual Lens Calibration Offsets
  const [calibrationXOffset, setCalibrationXOffset] = useState<number>(0);
  const [calibrationYOffset, setCalibrationYOffset] = useState<number>(7); // default shifts down by 7% from forehead block to center on eyes/nose

  // Aspect-ratio crop mapping to perfectly align coordinates on object-cover webcams
  const mapCoordsWithAspectCrop = (cx: number, cy: number, vWidth: number, vHeight: number) => {
    const r_video = vWidth / vHeight;
    const r_container = 16 / 9; // Since container is aspect-video

    let screenX = (cx / vWidth) * 100;
    let screenY = (cy / vHeight) * 100;

    if (r_video > r_container) {
      // Video is wider than container - horizontal crop
      const crop_fraction_x = (1 - r_container / r_video) / 2;
      screenX = ((cx / vWidth) - crop_fraction_x) / (r_container / r_video) * 100;
    } else if (r_video < r_container) {
      // Video is taller than container - vertical crop
      const crop_fraction_y = (1 - r_video / r_container) / 2;
      screenY = ((cy / vHeight) - crop_fraction_y) / (r_video / r_container) * 100;
    }

    return { x: screenX, y: screenY };
  };
  
  // Edge AI TensorFlow.js BlazeFace States
  const [useEdgeAiModel, setUseEdgeAiModel] = useState(false);
  const [edgeAiModel, setEdgeAiModel] = useState<any>(null);
  const [edgeAiModelLoading, setEdgeAiModelLoading] = useState(false);
  const [edgeAiModelError, setEdgeAiModelError] = useState<string | null>(null);
  const [isDraggingBlur, setIsDraggingBlur] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastFaceDetectedPosRef = useRef<{ x: number; y: number } | null>(null);
  const framesSinceLastFaceRef = useRef<number>(100);
  const manualLockRef = useRef<{ x: number; y: number; framesLeft: number } | null>(null);

  const handleViewportClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // If we are dragging, do not handle the click
    if (isDraggingBlur) return;
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    // Set manual lock coordinates (framesLeft is 450 frames = ~15 seconds)
    manualLockRef.current = {
      x: Math.max(10, Math.min(90, x)),
      y: Math.max(10, Math.min(90, y)),
      framesLeft: 450,
    };
    
    playHudSound('beep');
    addLog({
      deviceModel: 'SHIELD_MANUAL_LOCK',
      action: 'censored',
      shieldApplied: 'COORDINATE_LOCK_ENFORCED',
      distance: 0.5,
      rotatedId: `LOCK_${Math.floor(x)}_${Math.floor(y)}`
    });
  };

  // WebAssembly Co-Processor and Vectorized Pipeline Stats
  const wasmCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [wasmStats, setWasmStats] = useState({ wasmLatency: 0, jsLatency: 0, fps: 60, wasmActive: false });
  const workerRef = useRef<Worker | null>(null);
  const isWorkerBusy = useRef<boolean>(false);

  // AI-Controlled Vision System Tracking States
  const [aiTrackingMode, setAiTrackingMode] = useState<'static' | 'face' | 'body'>('face');
  const [aiTrackingActive, setAiTrackingActive] = useState(true);
  const [aiScanLineY, setAiScanLineY] = useState(0);
  const [aiSwaySpeed, setAiSwaySpeed] = useState(1); // speed factor for simulated motion
  const [showDiagnostics, setShowDiagnostics] = useState(false); // Default to false to hide background tracking/mesh info
  const [showFaceMeshMask, setShowFaceMeshMask] = useState(false); // Default to false for optimal performance (only blur by default)
  const [showCensorOverlay, setShowCensorOverlay] = useState(true); // Keep censor cover active by default
  const [showGuidanceOverlay, setShowGuidanceOverlay] = useState(false); // Default to false (turn toggles off apart from blur)
  const [hideAllOverlays, setHideAllOverlays] = useState(false); // Master toggle to hide ALL overlays on top of raw stream
  const [showStatusBanners, setShowStatusBanners] = useState(false); // Default to false
  const [showLeftTelemetry, setShowLeftTelemetry] = useState(false); // Default to false
  const [showRightTelemetry, setShowRightTelemetry] = useState(false); // Default to false
  const [showCalibrationRings, setShowCalibrationRings] = useState(false); // Default to false
  const [showHolographicAvatar, setShowHolographicAvatar] = useState(false); // Default to false
  const [showTargetTagLabel, setShowTargetTagLabel] = useState(false); // Default to false
  const [showCameraErrorAlert, setShowCameraErrorAlert] = useState(false); // Default to false
  const [multiTargetSim, setMultiTargetSim] = useState(true); // Simulate multiple distinct beacon tags (Parent & Son) leaving stranger unblurred

  // Real-time and simulated gyro/accelerometer data for auto-calibration warping alignment
  const [gyroData, setGyroData] = useState({ alpha: 0, beta: 0, gamma: 0 });
  const [accelData, setAccelData] = useState({ x: 0, y: 0, z: 0 });
  const [simulatedTilt, setSimulatedTilt] = useState({ pitch: 0, roll: 0 }); // Fallback simulated tilt for desktop testing

  // Virtual Street Sandbox Viewport Display Toggles
  const [sandboxShowBlur, setSandboxShowBlur] = useState(true); // Enforce only blur active by default
  const [sandboxShowMesh, setSandboxShowMesh] = useState(false); // Default toggles off
  const [sandboxShowLabels, setSandboxShowLabels] = useState(false); // Default toggles off
  const [sandboxShowTargetBrackets, setSandboxShowTargetBrackets] = useState(false); // Default toggles off
  const [sandboxShowGlow, setSandboxShowGlow] = useState(false); // Default toggles off
  const [sandboxShowSkyline, setSandboxShowSkyline] = useState(false); // Default toggles off
  const [sandboxShowSidewalk, setSandboxShowSidewalk] = useState(false); // Default toggles off
  const [sandboxShowBackgroundGrid, setSandboxShowBackgroundGrid] = useState(false); // Default toggles off
  const [glassClarityMode, setGlassClarityMode] = useState(true); // Default to true so all windows are clear/transparent by default

  // 🕶️ C. Optical HUD & AI Model Enhancements States
  const [opticalFilter, setOpticalFilter] = useState<'rgb' | 'ir_pinhole' | 'thermal' | 'lidar'>('rgb');
  const [showDepthMesh, setShowDepthMesh] = useState<boolean>(false);
  const [spatialNoiseInjector, setSpatialNoiseInjector] = useState<boolean>(false);

  // 3D Perspective Rotation Simulation States
  const [sandboxHeadYaw, setSandboxHeadYaw] = useState<number>(0);
  const [sandboxHeadPitch, setSandboxHeadPitch] = useState<number>(0);
  const [sandboxAutoOscillateHead, setSandboxAutoOscillateHead] = useState<boolean>(true);
  const [sandboxShow3DBoundingCage, setSandboxShow3DBoundingCage] = useState<boolean>(true);

  // Network Scanner States
  const [scannedDevices, setScannedDevices] = useState<ScannedHardwareDevice[]>(INITIAL_SCANNED_DEVICES);
  const scannedDevicesRef = useRef<ScannedHardwareDevice[]>(INITIAL_SCANNED_DEVICES);
  const [selectedScannerDevice, setSelectedScannerDevice] = useState<string | null>('dev-1');
  const [handshakeProgress, setHandshakeProgress] = useState<number | null>(null);
  const [handshakeLogs, setHandshakeLogs] = useState<string[]>([]);
  const [isScannerServiceRunning, setIsScannerServiceRunning] = useState(true);

  useEffect(() => {
    scannedDevicesRef.current = scannedDevices;
  }, [scannedDevices]);

  // QR Code Scanner and Linker States
  const [scannerSubTab, setScannerSubTab] = useState<'radar' | 'qr'>('radar');
  const [isQrScanning, setIsQrScanning] = useState(false);
  const [selectedQrHardwareId, setSelectedQrHardwareId] = useState<string>('h1');
  const [qrScanMessage, setQrScanMessage] = useState<string>('');
  const [qrScanProgress, setQrScanProgress] = useState<number | null>(null);
  const [qrScanResult, setQrScanResult] = useState<CompatibleQrHardware | null>(null);
  const [isRealCameraActive, setIsRealCameraActive] = useState(false);
  const [linkedQrDevices, setLinkedQrDevices] = useState<LinkedQrDevice[]>([]);

  const qrVideoRef = useRef<HTMLVideoElement | null>(null);
  const [qrStream, setQrStream] = useState<MediaStream | null>(null);

  const COMPATIBLE_HARDWARES = COMPATIBLE_QR_HARDWARES;

  // Listener for Calibrate Warp grid reset event triggered from App.tsx status bar tooltip
  useEffect(() => {
    const handleCalibrateWarp = () => {
      setBlurPosition({ x: 50, y: 40, scale: 1.0 });
      setAiTrackingActive(true);
      kalmanXStateRef.current = { x: 50, p: 1.0 };
      kalmanYStateRef.current = { y: 40, p: 1.0 };
      
      addLog({
        deviceModel: 'GLASSES_HUD',
        action: 'censored',
        shieldApplied: 'CALIBRATE_3D_WARPING',
        distance: 0,
        rotatedId: 'MESH_CALIB_SUCCESS'
      });
    };

    window.addEventListener('calibrate-warp', handleCalibrateWarp);
    return () => {
      window.removeEventListener('calibrate-warp', handleCalibrateWarp);
    };
  }, [addLog]);

  // Gyro & Accelerometer Hardware/Simulation Controller for Auto-Calibration
  useEffect(() => {
    let active = true;
    
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (!active) return;
      if (e.beta !== null || e.gamma !== null) {
        setGyroData({
          alpha: e.alpha || 0,
          beta: e.beta || 0,
          gamma: e.gamma || 0
        });
      }
    };

    const handleMotion = (e: DeviceMotionEvent) => {
      if (!active) return;
      const acc = e.accelerationIncludingGravity || e.acceleration || { x: 0, y: 0, z: 0 };
      setAccelData({
        x: acc.x || 0,
        y: acc.y || 0,
        z: acc.z || 0
      });
    };

    window.addEventListener('deviceorientation', handleOrientation);
    window.addEventListener('devicemotion', handleMotion);

    // Continuous high-fidelity simulation of physical movement/tilt to support non-mobile environments (such as desktop testing)
    let stepFrame = 0;
    const runSimulation = () => {
      if (!active) return;
      stepFrame++;
      
      // Simulate physical walk/sway pattern with natural pitch & roll harmonics
      setSimulatedTilt({
        pitch: Math.sin(stepFrame * 0.05) * 12 + Math.cos(stepFrame * 0.02) * 5,
        roll: Math.cos(stepFrame * 0.04) * 15 + Math.sin(stepFrame * 0.01) * 6
      });
      
      requestAnimationFrame(runSimulation);
    };

    runSimulation();

    return () => {
      active = false;
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('devicemotion', handleMotion);
    };
  }, []);

  // Stop/Start camera on change of scan states
  useEffect(() => {
    let isCancelled = false;
    if (isQrScanning && isRealCameraActive) {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setIsRealCameraActive(false);
        return;
      }

      const initQrCamera = async () => {
        try {
          const videoConstraints: MediaTrackConstraints = {};
          if (selectedQrCameraId) {
            videoConstraints.deviceId = { ideal: selectedQrCameraId };
          } else if (qrFacingMode) {
            videoConstraints.facingMode = { ideal: qrFacingMode };
          }

          let stream: MediaStream;
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints });
          } catch {
            stream = await navigator.mediaDevices.getUserMedia({ video: true });
          }

          if (isCancelled) {
            stream.getTracks().forEach(track => track.stop());
            return;
          }

          setQrStream(stream);
          if (qrVideoRef.current) {
            qrVideoRef.current.srcObject = stream;
            qrVideoRef.current.play().catch(err => {
              if (err.name !== 'AbortError' && !err.message?.includes('interrupted')) {
                console.warn("QR Video play safely handled", err);
              }
            });
          }
        } catch (err: any) {
          if (!isCancelled) {
            console.info("Hardware camera unavailable for QR scanner, falling back to simulated optical scanner:", err?.message || err);
            setIsRealCameraActive(false);
          }
        }
      };

      initQrCamera();
    } else {
      if (qrStream) {
        qrStream.getTracks().forEach(track => track.stop());
        setQrStream(null);
      }
    }
    return () => {
      isCancelled = true;
      if (qrStream) {
        qrStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isQrScanning, isRealCameraActive, qrFacingMode, selectedQrCameraId]);

  // QR Linking Simulation Function
  const handleStartQrLink = (hardwareId: string) => {
    const targetHardware = COMPATIBLE_HARDWARES.find(h => h.id === hardwareId);
    if (!targetHardware) return;

    setIsQrScanning(true);
    setQrScanResult(null);
    setQrScanProgress(0);
    setQrScanMessage('Aligning viewfinder with target hardware tag...');

    const steps = [
      { progress: 20, msg: 'Locking onto dynamic QR matrix...' },
      { progress: 45, msg: 'Decrypting RFC-9402 compliance headers...' },
      { progress: 75, msg: 'Synchronizing symmetric opt-out shielding keys...' },
      { progress: 100, msg: 'Establishing encrypted spatial sandbox...' }
    ];

    let currentStepIdx = 0;
    const interval = setInterval(() => {
      if (currentStepIdx < steps.length) {
        const step = steps[currentStepIdx];
        setQrScanProgress(step.progress);
        setQrScanMessage(step.msg);
        currentStepIdx++;
      } else {
        clearInterval(interval);
        
        // Successfully scanned
        const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const finalLinked = {
          ...targetHardware,
          timestamp: timeString
        };

        setQrScanProgress(null);
        setIsQrScanning(false);
        setQrScanResult(targetHardware);

        // Add to active scanned devices
        setScannedDevices(prev => {
          if (prev.some(d => d.mac === targetHardware.mac)) return prev;
          return [
            {
              id: `qr-dev-${targetHardware.id}`,
              name: targetHardware.name.split(' (')[0],
              mac: targetHardware.mac,
              type: targetHardware.type,
              signalStrength: -32, // Very strong signal as it's linked
              channel: targetHardware.channel,
              complianceStatus: 'secured',
              complianceType: 'strict_blur'
            },
            ...prev
          ];
        });

        // Add to linked historical log
        setLinkedQrDevices(prev => [
          {
            ...targetHardware,
            timestamp: timeString
          },
          ...prev
        ]);

        // Dispatch audit ledger log
        addLog({
          deviceModel: targetHardware.name.split(' (')[0],
          action: 'discovered',
          shieldApplied: `SECURE QR COMPLIANT LINK COMPLETED [ID: ${targetHardware.code}]`,
          distance: 1.2,
          rotatedId: `QR-${targetHardware.code}`
        });
      }
    }, 700);
  };

  // Bluetooth Low Energy (BLE) 'Scanner' service that automatically identifies nearby smart devices
  useEffect(() => {
    if (!isScannerServiceRunning) return;

    const interval = setInterval(() => {
      const deviceNames = [
        { name: 'Meta Ray-Ban Wayfarer v3', type: 'glasses' as const },
        { name: 'Vuzix Shield Enterprise Glasses', type: 'glasses' as const },
        { name: 'Snap Spectacles NextGen Pro', type: 'glasses' as const },
        { name: 'Ring Spotlight Cam Pro v4', type: 'camera' as const },
        { name: 'Wyze Outdoor Smartcam Pro', type: 'camera' as const },
        { name: 'GoPro Hero 14 AI Vision', type: 'camera' as const },
        { name: 'Sony Spatial Capture Node v2', type: 'camera' as const }
      ];

      // Pick a random model
      const model = deviceNames[Math.floor(Math.random() * deviceNames.length)];

      // Prevent adding duplicate active scanners before issuing state updates or logs
      if (scannedDevicesRef.current.some(d => d.name === model.name)) return;

      // Generate dynamic device parameters
      const macBytes = Array.from({ length: 6 }, () => 
        Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0')
      );
      const mac = macBytes.join(':');
      const signalStrength = -52 - Math.floor(Math.random() * 32); // -52 to -84 dBm
      const channel = `BLE Ch ${37 + Math.floor(Math.random() * 3)}`;
      const newId = `discovered-ble-${Math.random().toString(36).substring(2, 7)}`;

      const newDev: ScannedHardwareDevice = {
        id: newId,
        name: model.name,
        mac,
        type: model.type,
        signalStrength,
        channel,
        complianceStatus: 'unrestricted',
        complianceType: 'none'
      };

      // Notify user about newly identified nearby smart camera/glasses
      const distance = parseFloat((Math.abs(signalStrength + 30) * 0.12).toFixed(1));

      // Add corresponding blip in simulatedThreats
      const angle = Math.random() * Math.PI * 2;
      const limitRange = citizenState.rangeMeters || 12;
      const factor = (distance / limitRange) * 45;
      const x = Math.round(Math.cos(angle) * factor);
      const y = Math.round(Math.sin(angle) * factor);
      const now = new Date();
      const timeStr = now.toTimeString().split(' ')[0];

      const newThreat: SimulatedThreatBlip = {
        id: `t-dis-${newId}`,
        name: model.name,
        type: model.type,
        x,
        y,
        distance,
        timestamp: timeStr,
        status: 'discovered'
      };

      setScannedDevices(prev => prev.some(d => d.name === model.name) ? prev : [newDev, ...prev].slice(0, 12));
      setSimulatedThreats(oldThreats => [newThreat, ...oldThreats].slice(0, 15));
      addLog({
        deviceModel: `${model.name} (BLE Auto-Detected)`,
        action: 'discovered',
        shieldApplied: 'NONE',
        distance,
        rotatedId: 'BLE_DETECTION'
      });
    }, 15000); // scans every 15 seconds

    return () => clearInterval(interval);
  }, [isScannerServiceRunning, citizenState.rangeMeters, addLog]);

  // One-tap Broadcast Shield to trigger immediate blurring for that specific device
  const handleBroadcastShield = (deviceId: string) => {
    const targetDev = scannedDevices.find(d => d.id === deviceId);
    if (!targetDev) return;

    setSelectedScannerDevice(deviceId);

    const timestamp = new Date().toLocaleTimeString();
    setHandshakeProgress(100);
    setHandshakeLogs([
      `[${timestamp}] 📡 ONE-TAP BROADCAST SHIELD ACTIVATED`,
      `[${timestamp}] ⚡ High-priority Decentralized Opt-out frame dispatched...`,
      `[${timestamp}] 🔒 Local firmware censor overlay injected successfully!`,
      `[${timestamp}] ✅ SHIELD COMPLIANCE ENFORCED: ${targetDev.name} is now actively blurred.`
    ]);

    // Mark as secured instantly
    setScannedDevices(prev => prev.map(d => d.id === deviceId ? { 
      ...d, 
      complianceStatus: 'secured',
      complianceType: citizenState.privacyLevel === 'none' ? 'strict_blur' : citizenState.privacyLevel
    } : d));

    // Update heatmap simulatedThreat state to censored (green)
    setSimulatedThreats(prev => prev.map(t => {
      if (t.id === `t-dis-${deviceId}` || t.name === targetDev.name) {
        return { ...t, status: 'censored' };
      }
      return t;
    }));

    // Alert toast & logger trigger
    const distance = parseFloat((Math.abs(targetDev.signalStrength + 30) * 0.12).toFixed(1));
    const shieldPref = citizenState.privacyLevel === 'none' ? 'STRICT BLUR' : citizenState.privacyLevel.toUpperCase().replace('_', ' ');

    addLog({
      deviceModel: targetDev.name,
      action: 'censored',
      shieldApplied: shieldPref,
      distance,
      rotatedId: `BLE-SHIELD-${targetDev.mac.replace(/:/g, '').substring(0, 6)}`,
    });

    // Provide immediate small physical device haptic/vibration feedback
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([100, 50, 100]);
    }
  };

  // Heatmap States
  const [simulatedThreats, setSimulatedThreats] = useState<SimulatedThreatBlip[]>(INITIAL_SIMULATED_THREATS);

  const handleInjectThreat = () => {
    const devices = [
      { name: 'Snap Spectacles v4', type: 'glasses' as const },
      { name: 'DJI Mini Privacy Drone', type: 'drone' as const },
      { name: 'Samsung SmartCam v3', type: 'camera' as const },
      { name: 'Meta Ray-Ban v3 (Nearby)', type: 'glasses' as const }
    ];
    const base = devices[Math.floor(Math.random() * devices.length)];
    // Random angle and distance
    const angle = Math.random() * Math.PI * 2;
    const distance = parseFloat((Math.random() * 14 + 2).toFixed(1));
    // Factor converts distance relative to rangeMeters
    const limitRange = citizenState.rangeMeters || 12;
    const factor = (distance / limitRange) * 45; // scale to fit canvas gracefully
    const x = Math.round(Math.cos(angle) * factor);
    const y = Math.round(Math.sin(angle) * factor);
    
    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0];
    
    const status = citizenState.privacyLevel === 'none' ? 'discovered' : 'censored';

    const newThreat = {
      id: `threat-${Math.random().toString(36).substring(2, 7)}`,
      name: base.name,
      type: base.type,
      x,
      y,
      distance,
      timestamp: timeStr,
      status: status as any
    };

    setSimulatedThreats(prev => [newThreat, ...prev].slice(0, 15)); // Keep last 15
    
    // Add to logs
    addLog({
      deviceModel: base.name,
      action: status,
      shieldApplied: citizenState.privacyLevel === 'none' ? 'SOCIAL OVERLAY' : citizenState.privacyLevel.toUpperCase().replace('_', ' '),
      distance: distance,
      rotatedId: citizenState.anonymousId,
    });
  };

  // Triggering the opt-out handshake simulation
  const triggerHandshakeSimulation = (deviceId: string) => {
    const targetDev = scannedDevices.find(d => d.id === deviceId);
    if (!targetDev) return;

    // Start handshake
    setSelectedScannerDevice(deviceId);
    setHandshakeProgress(0);
    setHandshakeLogs([
      `[${new Date().toLocaleTimeString()}] 🔍 Initiating BlurBubble security handshake with ${targetDev.name}...`,
      `[${new Date().toLocaleTimeString()}] 📡 Querying local hardware broadcast range...`
    ]);

    // Update state to handshaking
    setScannedDevices(prev => prev.map(d => d.id === deviceId ? { ...d, complianceStatus: 'handshaking' } : d));

    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += 10;
      setHandshakeProgress(currentProgress);

      const timestamp = new Date().toLocaleTimeString();

      if (currentProgress === 20) {
        setHandshakeLogs(prev => [
          ...prev,
          `[${timestamp}] ⚙️ Establishing localized BLE-NAN connection (MAC: ${targetDev.mac})`
        ]);
      } else if (currentProgress === 40) {
        setHandshakeLogs(prev => [
          ...prev,
          `[${timestamp}] 🔑 Exchanging dynamic ECDH-P256 cryptographic session tokens`
        ]);
      } else if (currentProgress === 60) {
        setHandshakeLogs(prev => [
          ...prev,
          `[${timestamp}] 📦 Broadcasting BlurBubble registered opt-out payload (Signal Type: BLE)`
        ]);
      } else if (currentProgress === 80) {
        const shieldPref = citizenState.privacyLevel.toUpperCase().replace('_', ' ');
        setHandshakeLogs(prev => [
          ...prev,
          `[${timestamp}] 🛡️ Censor instruction dispatched: Apply shield [${shieldPref}]`
        ]);
      } else if (currentProgress >= 100) {
        clearInterval(interval);
        setHandshakeProgress(100);
        setHandshakeLogs(prev => [
          ...prev,
          `[${timestamp}] ✅ HANDSHAKE COMPLETED • Opt-out acknowledged by smart lens`,
          `[${timestamp}] 🔒 Censor Shield verified successfully.`
        ]);

        // Mark as secured
        setScannedDevices(prev => prev.map(d => d.id === deviceId ? { 
          ...d, 
          complianceStatus: 'secured',
          complianceType: citizenState.privacyLevel
        } : d));

        // Add to main application logs
        addLog({
          deviceModel: targetDev.name,
          action: citizenState.privacyLevel === 'magic_removal' ? 'erased' : 'censored',
          shieldApplied: citizenState.privacyLevel.toUpperCase().replace('_', ' '),
          distance: parseFloat((Math.abs(targetDev.signalStrength + 30) * 0.12).toFixed(1)),
          rotatedId: `BLE-SEC-${targetDev.mac.replace(/:/g, '').substring(0, 6)}`,
        });
      }
    }, 400);
  };

  // Default simulated pedestrians
  const [pedestrians, setPedestrians] = useState<Pedestrian[]>(INITIAL_PEDESTRIANS);

  // Merge citizen phone and registered children smart tags into active pedestrians dynamically
  const getDynamicPedestrians = (): Pedestrian[] => {
    const list = [...pedestrians];

    // If citizen themselves is broadcasting, inject Paul
    if (citizenState.isBroadcasting) {
      const citizenPed: Pedestrian = {
        id: 'citizen-alex',
        name: 'Paul (Myself)',
        avatarSeed: 'alexander',
        isBroadcasting: true,
        privacyLevel: citizenState.privacyLevel,
        posX: 52,
        posY: 56,
        speed: 0.04,
        direction: 'right',
        signalStrength: -44,
        socialProfile: citizenState.privacyLevel === 'none'
          ? (citizenState.decoyPersonaBroadcast 
              ? {
                  username: '@anon_citizen_842',
                  bio: 'Decoy Identity Profile. Enforced by BlurBubble Privacy Shield.',
                  interests: ['Privacy', 'Stealth', 'Tactical'],
                  link: '#'
                }
              : ((citizenState.adversarialPoisoning || citizenState.rfc9402SocialBlock || citizenState.regulatoryCeaseAndDesist) ? undefined : citizenState.socialProfile)
            )
          : undefined
      };
      // Keep alex near the center
      list.push(citizenPed);
    }

    // Inject any active registered smart tags (e.g., child backpacks, jackets)
    citizenState.registeredEntities.forEach((entity, index) => {
      if (entity.isActive) {
        // Distribute them evenly
        const xOffset = 25 + index * 18;
        const tagPed: Pedestrian = {
          id: entity.id,
          name: entity.name,
          avatarSeed: entity.type === 'smart_tag' ? 'child' : 'wearer',
          isBroadcasting: true,
          privacyLevel: entity.privacyLevel,
          isChildTag: entity.type === 'smart_tag',
          parentName: 'Paul Stuart',
          posX: (xOffset % 80) + 10,
          posY: 54,
          speed: 0.06,
          direction: index % 2 === 0 ? 'right' : 'left',
          signalStrength: -50 - Math.round(Math.random() * 15)
        };
        list.push(tagPed);
      }
    });

    return list;
  };

  const activePedestriansList = getDynamicPedestrians();

  const [selectedPedestrian, setSelectedPedestrian] = useState<string | null>(null);
  const [recordActive, setRecordActive] = useState(true);
  const [glassesTemp, setGlassesTemp] = useState(36.8); // Celsius

  // Web camera activation
  const startWebcam = async () => {
    const session = ++webcamSessionRef.current;
    try {
      setWebcamError(null);
      setUseVirtualWebcam(false);
      
      if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setWebcamError('Camera hardware API not supported in this browser environment. Switched to Virtual NPU Simulation.');
        setWebcamActive(false);
        setUseVirtualWebcam(true);
        return;
      }

      let stream: MediaStream | null = null;

      // 1. Try with ideal constraints first
      try {
        const videoConstraints: MediaTrackConstraints = {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 60, max: 240 }
        };

        if (selectedWebcamId) {
          videoConstraints.deviceId = { ideal: selectedWebcamId };
        } else if (webcamFacingMode) {
          videoConstraints.facingMode = { ideal: webcamFacingMode };
        }

        stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints });
      } catch {
        // If ideal constraints fail (e.g. Overconstrained or deviceId mismatch), try basic fallback
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
        } catch (fallbackErr: any) {
          throw fallbackErr;
        }
      }

      if (!stream || session !== webcamSessionRef.current) {
        if (stream) stream.getTracks().forEach(track => track.stop());
        return;
      }

      // Query native track configuration to match physical recording device FPS
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const settings = videoTrack.getSettings();
        if (settings.frameRate) {
          const fps = Math.round(settings.frameRate);
          setDetectedCameraFps(fps > 0 ? fps : 60);
          addLog({
            deviceModel: 'CAMERA_HARDWARE',
            action: 'discovered',
            shieldApplied: `DYNAMIC_FPS_SYNC_INITIALIZED`,
            distance: 0,
            rotatedId: `${fps}HZ_CAP`
          });
        }
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(e => {
          if (e.name !== 'AbortError' && !e.message?.includes('interrupted')) {
            console.warn("Video play safely ignored: ", e);
          }
        });
        setWebcamActive(true);
      }
    } catch (err: any) {
      if (session !== webcamSessionRef.current) {
        return;
      }
      const isNotFound = err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError' || err?.message?.includes('Requested device not found') || err?.message?.includes('device not found');
      const isPermissionDenied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';

      if (isNotFound) {
        setWebcamError('No physical camera device detected on this system. Virtual NPU Simulation is active.');
      } else if (isPermissionDenied) {
        setWebcamError('Camera permission was not granted. Virtual NPU Simulation is active.');
      } else {
        setWebcamError('Camera unavailable. Virtual NPU Simulation is active.');
      }

      setWebcamActive(false);
      setUseVirtualWebcam(true); // Failover to Virtual NPU Sandbox instead of empty/error screen
    }
  };

  const stopWebcam = () => {
    webcamSessionRef.current++;
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setWebcamActive(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'webcam') {
      startWebcam();
    } else {
      stopWebcam();
    }
    return () => stopWebcam();
  }, [activeTab, webcamFacingMode, selectedWebcamId]);

  // Dynamic Loader for Google TensorFlow.js and BlazeFace Edge AI Models
  useEffect(() => {
    if (!useEdgeAiModel || edgeAiModel || edgeAiModelLoading) return;

    const loadScriptsAndModel = async () => {
      setEdgeAiModelLoading(true);
      setEdgeAiModelError(null);
      try {
        const loadScript = (src: string): Promise<void> => {
          return new Promise((resolve, reject) => {
            if (document.querySelector(`script[src="${src}"]`)) {
              resolve();
              return;
            }
            const script = document.createElement('script');
            script.src = src;
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
            document.head.appendChild(script);
          });
        };

        addLog({
          deviceModel: 'EDGE_AI_ENGINE',
          action: 'discovered',
          shieldApplied: 'LOADING_TENSORFLOW_JS',
          distance: 0,
          rotatedId: 'TFJS_LOAD'
        });

        // Load TensorFlow.js
        await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.20.0/dist/tf.min.js');

        addLog({
          deviceModel: 'EDGE_AI_ENGINE',
          action: 'discovered',
          shieldApplied: 'LOADING_BLAZEFACE_MODEL',
          distance: 0,
          rotatedId: 'BLAZEFACE_LOAD'
        });

        // Load BlazeFace model
        await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow-models/blazeface@0.0.7/dist/blazeface.min.js');

        // Allow global variables a slight binding tick
        await new Promise(r => setTimeout(r, 600));

        if (!(window as any).blazeface) {
          throw new Error('BlazeFace core library global not found after loading scripts.');
        }

        const model = await (window as any).blazeface.load();
        setEdgeAiModel(model);
        setEdgeAiModelLoading(false);
        addLog({
          deviceModel: 'EDGE_AI_ENGINE',
          action: 'censored',
          shieldApplied: 'EDGE_AI_MODEL_ARMED',
          distance: 0,
          rotatedId: 'BLAZE_OK'
        });
        playHudSound('success');
      } catch (err: any) {
        console.warn("Edge AI CDN load skipped:", err);
        setEdgeAiModelError('CDN unreachable offline — local FaceDetector + Integral Chrominance AI remains active.');
        setEdgeAiModelLoading(false);
        setUseEdgeAiModel(false);
      }
    };

    loadScriptsAndModel();
  }, [useEdgeAiModel]);

  // Initialize Web Worker for high-frequency background image processing
  useEffect(() => {
    // Dynamically instantiate the worker in a standard Vite & browser compliant fashion
    const worker = new Worker(new URL('../lib/blur.worker.ts', import.meta.url), {
      type: 'module',
    });

    workerRef.current = worker;

    worker.onmessage = (e) => {
      const { pixels, duration, wasmActive } = e.data;
      isWorkerBusy.current = false;

      const canvas = wasmCanvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;

      // Draw the processed image buffer back instantly
      const imgData = new ImageData(new Uint8ClampedArray(pixels), w, h);
      ctx.putImageData(imgData, 0, 0);

      // Draw active emoji decoration on top of the blurred viewport if selected
      const currentPrivacyLevel = citizenState.privacyLevel;
      if (currentPrivacyLevel === 'emoji') {
        ctx.font = `${Math.round(w * 0.45)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const emojis = ['🤫', '🕶️', '🔒', '🛡️', '👽', '👁️'];
        const charCode = citizenState.anonymousId ? citizenState.anonymousId.charCodeAt(0) : 65;
        ctx.fillText(emojis[charCode % 6], w / 2, h / 2);
      }

      // Update benchmarking statistics
      setWasmStats((prev) => ({
        ...prev,
        wasmLatency: wasmActive ? parseFloat(duration.toFixed(2)) : 0,
        jsLatency: !wasmActive ? parseFloat(duration.toFixed(2)) : 0,
        wasmActive: wasmActive,
      }));
    };

    return () => {
      worker.terminate();
    };
  }, [citizenState.privacyLevel, citizenState.anonymousId]);

  // WebAssembly & High-Performance Vectorized Image Processing Frame Loop
  useEffect(() => {
    let scheduleId: any;
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsVal = 60;

    // Create persistent offscreen canvas
    const offscreenCanvas = document.createElement('canvas');
    const offscreenCtx = offscreenCanvas.getContext('2d', { willReadFrequently: true });

    const scheduleNextFrame = (callback: () => void) => {
      const video = videoRef.current;
      if (trackingFpsLimit === 'auto') {
        if (!useVirtualWebcam && video && (video as any).requestVideoFrameCallback) {
          return (video as any).requestVideoFrameCallback(callback);
        } else {
          return requestAnimationFrame(callback);
        }
      } else {
        const delay = 1000 / (trackingFpsLimit as number);
        return setTimeout(callback, delay);
      }
    };

    const cancelScheduledFrame = (id: any) => {
      const video = videoRef.current;
      if (trackingFpsLimit === 'auto') {
        if (!useVirtualWebcam && video && (video as any).cancelVideoFrameCallback) {
          (video as any).cancelVideoFrameCallback(id);
        } else {
          cancelAnimationFrame(id);
        }
      } else {
        clearTimeout(id);
      }
    };

    const renderLoop = () => {
      const canvas = wasmCanvasRef.current;
      if (!canvas || !offscreenCtx) {
        scheduleId = scheduleNextFrame(renderLoop);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;

      // Track FPS
      frameCount++;
      const now = performance.now();
      if (now - lastTime >= 1000) {
        fpsVal = Math.round((frameCount * 1000) / (now - lastTime));
        frameCount = 0;
        lastTime = now;
        setWasmStats((prev) => ({ ...prev, fps: fpsVal }));
      }

      let sourceLoaded = false;
      const isMirrored = webcamFacingMode === 'user' && !selectedWebcamId;
      
      // Capture from real video or virtual stream
      if (!useVirtualWebcam && videoRef.current && videoRef.current.readyState >= 2) {
        const video = videoRef.current;
        const vW = video.videoWidth || 640;
        const vH = video.videoHeight || 480;

        // Bounding box for face/body based on percentage
        // In real webcam, the video is scale-x-[-1] (mirrored in UI) when mirrored, so let's adjust the x center.
        const centerPercentX = isMirrored ? (1 - (blurPosition.x / 100)) : (blurPosition.x / 100); 
        const centerPercentY = blurPosition.y / 100;

        const cropW = aiTrackingMode === 'body' ? Math.round(vW * 0.22) : Math.round(vW * 0.25);
        const cropH = aiTrackingMode === 'body' ? Math.round(vH * 0.5) : Math.round(vW * 0.25);

        const cropX = Math.max(0, Math.min(vW - cropW, Math.round(centerPercentX * vW - cropW / 2)));
        const cropY = Math.max(0, Math.min(vH - cropH, Math.round(centerPercentY * vH - cropH / 2)));

        offscreenCanvas.width = w;
        offscreenCanvas.height = h;

        offscreenCtx.clearRect(0, 0, w, h);
        offscreenCtx.save();
        if (isMirrored) {
          offscreenCtx.scale(-1, 1); // Unmirror the sub-image to match viewport
          offscreenCtx.drawImage(video, cropX, cropY, cropW, cropH, -w, 0, w, h);
        } else {
          offscreenCtx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, w, h);
        }
        offscreenCtx.restore();
        sourceLoaded = true;
      } else {
        // Virtual webcam simulator stream
        offscreenCanvas.width = w;
        offscreenCanvas.height = h;
        offscreenCtx.fillStyle = '#0a0f1d';
        offscreenCtx.fillRect(0, 0, w, h);

        // Subtle background tech grid lines on offscreen
        offscreenCtx.strokeStyle = 'rgba(6, 182, 212, 0.12)';
        offscreenCtx.lineWidth = 1;
        for (let i = 0; i < w; i += 16) {
          offscreenCtx.beginPath();
          offscreenCtx.moveTo(i, 0);
          offscreenCtx.lineTo(i, h);
          offscreenCtx.stroke();
        }
        for (let i = 0; i < h; i += 16) {
          offscreenCtx.beginPath();
          offscreenCtx.moveTo(0, i);
          offscreenCtx.lineTo(w, i);
          offscreenCtx.stroke();
        }

        const pulse = 1 + Math.sin(performance.now() * 0.005) * 0.04;
        const cx = w / 2;
        const cy = h / 2;
        const rx = w * 0.32 * pulse;
        const ry = h * 0.42 * pulse;

        // Realistic face skin-tone radial gradient
        const faceGrad = offscreenCtx.createRadialGradient(cx, cy - ry * 0.1, rx * 0.2, cx, cy, ry);
        faceGrad.addColorStop(0, '#f2d6c1'); // Skin highlight
        faceGrad.addColorStop(0.6, '#d9a07b'); // Midtone
        faceGrad.addColorStop(1, '#9e623f'); // Shadow edge

        // Draw realistic facial oval contour
        offscreenCtx.save();
        offscreenCtx.beginPath();
        offscreenCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        offscreenCtx.fillStyle = faceGrad;
        offscreenCtx.fill();
        offscreenCtx.strokeStyle = 'rgba(52, 211, 153, 0.8)';
        offscreenCtx.lineWidth = 1.5;
        offscreenCtx.stroke();

        // Eye features
        offscreenCtx.fillStyle = '#2d1b11';
        offscreenCtx.beginPath();
        offscreenCtx.ellipse(cx - rx * 0.4, cy - ry * 0.15, rx * 0.14, ry * 0.08, 0, 0, Math.PI * 2);
        offscreenCtx.ellipse(cx + rx * 0.4, cy - ry * 0.15, rx * 0.14, ry * 0.08, 0, 0, Math.PI * 2);
        offscreenCtx.fill();

        // Iris highlights
        offscreenCtx.fillStyle = '#38bdf8';
        offscreenCtx.beginPath();
        offscreenCtx.arc(cx - rx * 0.4, cy - ry * 0.15, rx * 0.06, 0, Math.PI * 2);
        offscreenCtx.arc(cx + rx * 0.4, cy - ry * 0.15, rx * 0.06, 0, Math.PI * 2);
        offscreenCtx.fill();

        // Lips
        offscreenCtx.fillStyle = '#b85353';
        offscreenCtx.beginPath();
        offscreenCtx.ellipse(cx, cy + ry * 0.45, rx * 0.28, ry * 0.08, 0, 0, Math.PI * 2);
        offscreenCtx.fill();

        offscreenCtx.restore();

        sourceLoaded = true;
      }

      if (sourceLoaded) {
        const currentPrivacyLevel = citizenState.privacyLevel;
        const isPrivacyActive = currentPrivacyLevel === 'strict_blur' || currentPrivacyLevel === 'pixelate' || currentPrivacyLevel === 'emoji' || citizenState.emergencyPrivacyActive;

        if (isPrivacyActive && workerRef.current && !isWorkerBusy.current) {
          const imgData = offscreenCtx.getImageData(0, 0, w, h);
          isWorkerBusy.current = true;
          // Dispatch to worker thread using a zero-copy transferable ArrayBuffer!
          workerRef.current.postMessage({
            pixels: imgData.data.buffer,
            width: w,
            height: h,
            privacyLevel: currentPrivacyLevel,
            rangeMeters: citizenState.rangeMeters,
            emergencyPrivacyActive: citizenState.emergencyPrivacyActive,
          }, [imgData.data.buffer]);
        } else if (!isPrivacyActive) {
          // If privacy filters are inactive, copy directly to the main canvas instantly
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(offscreenCanvas, 0, 0);
          }
        }
      }

      scheduleId = scheduleNextFrame(renderLoop);
    };

    scheduleId = scheduleNextFrame(renderLoop);
    return () => cancelScheduledFrame(scheduleId);
  }, [useVirtualWebcam, citizenState.privacyLevel, citizenState.rangeMeters, citizenState.emergencyPrivacyActive, blurPosition, aiTrackingMode, trackingFpsLimit, detectedCameraFps]);

  // Handle Dragging of the Blur calibration target in Webcam view
  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDraggingBlur(true);
    setAiTrackingActive(false); // Disable AI tracking if user decides to manually place overlay
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingBlur || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const finalX = Math.max(10, Math.min(90, x));
    const finalY = Math.max(10, Math.min(90, y));
    setBlurPosition((prev) => ({
      x: finalX,
      y: finalY,
      scale: prev.scale ?? 1.0,
    }));
    // Sync Kalman state to prevent jumps upon re-enabling tracking
    kalmanXStateRef.current = { x: finalX, p: 1.0 };
    kalmanYStateRef.current = { y: finalY, p: 1.0 };
  };

  const handleMouseUp = () => {
    setIsDraggingBlur(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    setIsDraggingBlur(true);
    setAiTrackingActive(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDraggingBlur || !containerRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((touch.clientX - rect.left) / rect.width) * 100;
    const y = ((touch.clientY - rect.top) / rect.height) * 100;
    const finalX = Math.max(10, Math.min(90, x));
    const finalY = Math.max(10, Math.min(90, y));
    setBlurPosition((prev) => ({
      x: finalX,
      y: finalY,
      scale: prev.scale ?? 1.0,
    }));
    kalmanXStateRef.current = { x: finalX, p: 1.0 };
    kalmanYStateRef.current = { y: finalY, p: 1.0 };
  };

  // Real or Simulated AI Face and Body tracking movement
  useEffect(() => {
    if (!aiTrackingActive || activeTab !== 'webcam' || (!webcamActive && !useVirtualWebcam)) return;

    let tick = 0;
    let scheduleId: any;
    let isProcessing = false;
    
    // Create a tiny offscreen canvas for high-performance pixel analysis
    const canvas = document.createElement('canvas');
    canvas.width = 40;
    canvas.height = 30;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const scheduleNextFrame = (callback: () => void) => {
      const video = videoRef.current;
      if (trackingFpsLimit === 'auto') {
        if (!useVirtualWebcam && video && (video as any).requestVideoFrameCallback) {
          return (video as any).requestVideoFrameCallback(callback);
        } else {
          return requestAnimationFrame(callback);
        }
      } else {
        const delay = 1000 / (trackingFpsLimit as number);
        return setTimeout(callback, delay);
      }
    };

    const cancelScheduledFrame = (id: any) => {
      const video = videoRef.current;
      if (trackingFpsLimit === 'auto') {
        if (!useVirtualWebcam && video && (video as any).cancelVideoFrameCallback) {
          (video as any).cancelVideoFrameCallback(id);
        } else {
          cancelAnimationFrame(id);
        }
      } else {
        clearTimeout(id);
      }
    };
    
    // Use async tracker for high-performance FaceDetector compatibility
    const runTrackerFrame = async () => {
      if (isProcessing) return;
      isProcessing = true;

      try {
        tick += 0.04 * aiSwaySpeed;

        let targetX = 50;
        let targetY = 40;
        let targetScale = 1.0;
        let detectedRealFace = false;
        const isMirrored = webcamFacingMode === 'user' && !selectedWebcamId;

        // Try actual real-time image analysis of the live webcam stream
        if (videoRef.current && videoRef.current.readyState >= 2 && ctx) {
          try {
            ctx.drawImage(videoRef.current, 0, 0, 40, 30);
            const imgData = ctx.getImageData(0, 0, 40, 30);
            const data = imgData.data;

            // Layer 0: High-Fidelity Edge AI TensorFlow.js BlazeFace Engine
            let faceDetectorSuccess = false;
            if (useEdgeAiModel && edgeAiModel) {
              try {
                const predictions = await edgeAiModel.estimateFaces(videoRef.current, false);
                if (predictions && predictions.length > 0) {
                  const prediction = predictions[0];
                  const start = prediction.topLeft;
                  const end = prediction.bottomRight;
                  const width = end[0] - start[0];
                  const height = end[1] - start[1];
                  const vWidth = videoRef.current.videoWidth || 640;
                  const vHeight = videoRef.current.videoHeight || 480;
                  
                  // Align coordinates with center of the face rather than the forehead.
                  // If high-resolution landmarks are available, average the eyes, nose tip, and mouth center.
                  let cx = start[0] + width / 2;
                  let cy = start[1] + height * 0.58; // Default to 58% down the bounding box (eyes/nose level) instead of 50%
                  
                  if (prediction.landmarks && prediction.landmarks.length >= 4) {
                    const lms = prediction.landmarks;
                    const eyeRight = lms[0];
                    const eyeLeft = lms[1];
                    const nose = lms[2];
                    const mouth = lms[3];
                    if (eyeRight && eyeLeft && nose && mouth) {
                      cx = (eyeRight[0] + eyeLeft[0] + nose[0] + mouth[0]) / 4;
                      cy = (eyeRight[1] + eyeLeft[1] + nose[1] + mouth[1]) / 4;
                    }
                  }
                  
                  const mapped = mapCoordsWithAspectCrop(cx, cy, vWidth, vHeight);
                  targetX = mapped.x;
                  targetY = mapped.y;
                  
                  // Calculate face size relative to frame width to determine depth/scale
                  targetScale = Math.max(0.4, Math.min(2.4, (width / vWidth) / 0.18));
                  
                  // Mirror coordinate since camera view is flipped scale-x-[-1] ONLY when mirrored in UI
                  if (isMirrored) {
                    targetX = 100 - targetX;
                  }
                  
                  // Keep inside comfortable visual bounds
                  targetX = Math.max(12, Math.min(88, targetX));
                  targetY = Math.max(12, Math.min(88, targetY));
                  
                  detectedRealFace = true;
                  faceDetectorSuccess = true;
                }
              } catch (blazeErr) {
                console.warn("BlazeFace inference skipped: ", blazeErr);
              }
            }

            // Layer 1: Native hardware-accelerated FaceDetector API (Shape Detection API)
            if (!faceDetectorSuccess && 'FaceDetector' in window) {
              try {
                const FaceDetectorConstructor = (window as any).FaceDetector;
                const faceDetector = new FaceDetectorConstructor({ fastMode: true });
                const faces = await faceDetector.detect(videoRef.current);
                if (faces && faces.length > 0) {
                  const face = faces[0];
                  const { x, y, width, height } = face.boundingBox;
                  const vWidth = videoRef.current.videoWidth || 640;
                  const vHeight = videoRef.current.videoHeight || 480;
                  
                  // Calculate face size relative to frame width to determine depth/scale
                  targetScale = Math.max(0.4, Math.min(2.4, (width / vWidth) / 0.18));
                  
                  // Get centroid of face and map to 100% viewport space taking webcam aspect-crop into account.
                  // Shift down from the forehead (50% level) to eyes/nose center (58% level).
                  const cx = x + width / 2;
                  const cy = y + height * 0.58;
                  const mapped = mapCoordsWithAspectCrop(cx, cy, vWidth, vHeight);
                  targetX = mapped.x;
                  targetY = mapped.y;
                  
                  // Mirror coordinate since camera view is flipped scale-x-[-1] ONLY when mirrored in UI
                  if (isMirrored) {
                    targetX = 100 - targetX;
                  }
                  
                  // Keep inside comfortable visual bounds
                  targetX = Math.max(12, Math.min(88, targetX));
                  targetY = Math.max(12, Math.min(88, targetY));
                  
                  detectedRealFace = true;
                  faceDetectorSuccess = true;
                }
              } catch (detectorErr) {
                // Fail silently and let chrominance fallback take over
              }
            }

            // Layer 2: Optimized Integral-Image Chrominance HSL Density Cluster Tracker
            if (!faceDetectorSuccess) {
              const skinGrid = new Uint8Array(40 * 30);
              for (let y = 0; y < 30; y++) {
                for (let x = 0; x < 40; x++) {
                  const idx = (y * 40 + x) * 4;
                  const r = data[idx];
                  const g = data[idx + 1];
                  const b = data[idx + 2];

                  // Convert RGB to HSL to ignore shadow, shine and glare variations (lighting-invariant)
                  const rf = r / 255;
                  const gf = g / 255;
                  const bf = b / 255;
                  const maxVal = Math.max(rf, gf, bf);
                  const minVal = Math.min(rf, gf, bf);
                  let h = 0;
                  let s = 0;
                  const l = (maxVal + minVal) / 2;

                  if (maxVal !== minVal) {
                    const d = maxVal - minVal;
                    s = l > 0.5 ? d / (2 - maxVal - minVal) : d / (maxVal + minVal);
                    if (maxVal === rf) {
                      h = (gf - bf) / d + (gf < bf ? 6 : 0);
                    } else if (maxVal === gf) {
                      h = (bf - rf) / d + 2;
                    } else {
                      h = (rf - gf) / d + 4;
                    }
                    h /= 6;
                  }

                  // Robust skin color rules combining lighting-invariant HSL with RGB thresholding
                  const isSkinRGB = r > 45 && g > 30 && b > 15 && (r - g > 6) && (r > g) && (r > b) && (Math.max(r, g, b) - Math.min(r, g, b) > 10);
                  const isSkinHSL = ((h >= 0 && h <= 0.18) || (h >= 0.82 && h <= 1.0)) && (s >= 0.06 && s <= 0.85) && (l >= 0.05 && l <= 0.95);
                  skinGrid[y * 40 + x] = (isSkinHSL || isSkinRGB) ? 1 : 0;
                }
              }

              // Build Summed-Area Table (Integral Image) for high-speed density window querying
              const integral = new Int32Array(40 * 30);
              for (let y = 0; y < 30; y++) {
                let rowSum = 0;
                for (let x = 0; x < 40; x++) {
                  rowSum += skinGrid[y * 40 + x];
                  integral[y * 40 + x] = rowSum + (y > 0 ? integral[(y - 1) * 40 + x] : 0);
                }
              }

              // Dynamic sliding window size based on active tracking mode (Face vs Body)
              const winW = aiTrackingMode === 'body' ? 16 : 12;
              const winH = aiTrackingMode === 'body' ? 20 : 12;
              const minMatches = aiTrackingMode === 'body' ? 20 : 8; // Lowered to 8 matches to make face detection highly sensitive and avoid lag

              let maxSkinCount = 0;
              let bestWinX = 14;
              let bestWinY = 9;

              for (let wy = 0; wy <= 30 - winH; wy++) {
                for (let wx = 0; wx <= 40 - winW; wx++) {
                  const x1 = wx;
                  const y1 = wy;
                  const x2 = wx + winW - 1;
                  const y2 = wy + winH - 1;

                  let count = integral[y2 * 40 + x2];
                  if (x1 > 0) count -= integral[y2 * 40 + (x1 - 1)];
                  if (y1 > 0) count -= integral[(y1 - 1) * 40 + x2];
                  if (x1 > 0 && y1 > 0) count += integral[(y1 - 1) * 40 + (x1 - 1)];

                  if (count > maxSkinCount) {
                    maxSkinCount = count;
                    bestWinX = wx;
                    bestWinY = wy;
                  }
                }
              }

              // If we found a dense skin cluster
              if (maxSkinCount >= minMatches) {
                let sumX = 0;
                let sumY = 0;
                let weightSum = 0;
                for (let dy = 0; dy < winH; dy++) {
                  for (let dx = 0; dx < winW; dx++) {
                    const px = bestWinX + dx;
                    const py = bestWinY + dy;
                    if (skinGrid[py * 40 + px]) {
                      sumX += px;
                      sumY += py;
                      weightSum += 1;
                    }
                  }
                }

                if (weightSum > 0) {
                  const rawX = sumX / weightSum;
                  const rawY = sumY / weightSum;
                  
                  // Calculate scale based on density of matching skin cluster pixels to estimate size/depth
                  targetScale = Math.max(0.4, Math.min(2.4, weightSum / (aiTrackingMode === 'body' ? 70 : 45)));

                  // Convert to mirrored visual percentages (0-100) taking aspect crop into account.
                  // Shift rawY down slightly (+1.8 out of 30 pixels) to center on eyes/nose instead of forehead.
                  const mapped = mapCoordsWithAspectCrop(rawX, rawY + 1.8, 40, 30);
                  targetX = mapped.x;
                  targetY = mapped.y;

                  // Mirror coordinate since camera view is flipped scale-x-[-1] ONLY when mirrored in UI
                  if (isMirrored) {
                    targetX = 100 - targetX;
                  }

                  // Constrain to responsive viewport limits
                  targetX = Math.max(12, Math.min(88, targetX));
                  targetY = Math.max(12, Math.min(88, targetY));
                  detectedRealFace = true;
                }
              }
            }
          } catch (e) {
            console.warn("Real-time vision tracking fallback active:", e);
          }
        }

        // Apply manual calibration offsets to automatically tracked targets
        if (detectedRealFace && (!manualLockRef.current || manualLockRef.current.framesLeft <= 0)) {
          targetX = Math.max(5, Math.min(95, targetX + calibrationXOffset));
          targetY = Math.max(5, Math.min(95, targetY + calibrationYOffset));
        }

        // Apply manual lock coordinate override with frame count countdown
        if (manualLockRef.current && manualLockRef.current.framesLeft > 0) {
          targetX = manualLockRef.current.x;
          targetY = manualLockRef.current.y;
          detectedRealFace = true;
          manualLockRef.current.framesLeft--;
          if (manualLockRef.current.framesLeft <= 0) {
            manualLockRef.current = null;
          }
        }

        // Frame hysteresis: preserve lock on fast motion dropouts
        if (detectedRealFace) {
          framesSinceLastFaceRef.current = 0;
          lastFaceDetectedPosRef.current = { x: targetX, y: targetY };
        } else {
          framesSinceLastFaceRef.current += 1;
          if (framesSinceLastFaceRef.current < 240 && lastFaceDetectedPosRef.current) {
            targetX = lastFaceDetectedPosRef.current.x;
            targetY = lastFaceDetectedPosRef.current.y;
            detectedRealFace = true; // preserve lock firmly without drift
          }
        }

        // When face detection is searching or not locked, hold stable position at center/last position with zero floating drift
        if (!detectedRealFace) {
          if (lastFaceDetectedPosRef.current) {
            targetX = lastFaceDetectedPosRef.current.x;
            targetY = lastFaceDetectedPosRef.current.y;
          } else {
            targetX = 50;
            targetY = 40;
          }
          targetScale = 1.0;
        }

        let finalX = targetX;
        let finalY = targetY;

        if (kalmanEnabled) {
          // 1. Time Update / Prediction: P_k|k-1 = P_k-1|k-1 + Q
          const pX_predicted = kalmanXStateRef.current.p + kalmanQ;
          const pY_predicted = kalmanYStateRef.current.p + kalmanQ;

          // 2. Kalman Gain Calculation: K_k = P_k|k-1 / (P_k|k-1 + R)
          const kX = pX_predicted / (pX_predicted + kalmanR);
          const kY = pY_predicted / (pY_predicted + kalmanR);

          // 3. Measurement Update / Correction: x̂_k = x̂_k|k-1 + K_k * (z_k - x̂_k|k-1)
          const estX = kalmanXStateRef.current.x + kX * (targetX - kalmanXStateRef.current.x);
          const estY = kalmanYStateRef.current.y + kY * (targetY - kalmanYStateRef.current.y);

          // 4. Covariance Update: P_k = (1 - K_k) * P_k|k-1
          const pX_updated = (1 - kX) * pX_predicted;
          const pY_updated = (1 - kY) * pY_predicted;

          // Save state for recursive loop on subsequent frames
          kalmanXStateRef.current = { x: estX, p: pX_updated };
          kalmanYStateRef.current = { y: estY, p: pY_updated };

          finalX = estX;
          finalY = estY;
        } else {
          // Maintain system state parity when filtering is disabled
          kalmanXStateRef.current.x = targetX;
          kalmanYStateRef.current.y = targetY;
        }

        // Apply final coordinates to target mask position state - responsive & snappy
        setBlurPosition((prev) => {
          const prevScale = prev.scale ?? 1.0;
          const nextScale = parseFloat((prevScale + (targetScale - prevScale) * (detectedRealFace ? 0.2 : 0.1)).toFixed(3));
          
          if (kalmanEnabled) {
            return {
              x: parseFloat(finalX.toFixed(2)),
              y: parseFloat(finalY.toFixed(2)),
              scale: nextScale,
            };
          } else {
            const easeFactor = (detectedRealFace || useVirtualWebcam) ? 0.95 : 0.85;
            return {
              x: parseFloat((prev.x + (targetX - prev.x) * easeFactor).toFixed(2)),
              y: parseFloat((prev.y + (targetY - prev.y) * easeFactor).toFixed(2)),
              scale: nextScale,
            };
          }
        });

        // Track simulated child & stranger positions dynamically relative to parent drift to simulate realistic multi-human scene
        setChildPosition((prev) => {
          const cX = 25 + Math.sin(tick * 0.5) * 6;
          const cY = 55 + Math.cos(tick * 0.7) * 4;
          return {
            x: parseFloat(cX.toFixed(2)),
            y: parseFloat(cY.toFixed(2)),
            scale: parseFloat((0.85 + Math.sin(tick * 0.3) * 0.08).toFixed(3))
          };
        });

        setStrangerPosition((prev) => {
          const sX = 75 + Math.cos(tick * 0.6) * 5;
          const sY = 50 + Math.sin(tick * 0.8) * 3;
          return {
            x: parseFloat(sX.toFixed(2)),
            y: parseFloat(sY.toFixed(2)),
            scale: parseFloat((1.0 + Math.cos(tick * 0.4) * 0.06).toFixed(3))
          };
        });

        // Holographic green scanning line
        setAiScanLineY((prev) => (prev + 2.5 * aiSwaySpeed) % 100);

      } finally {
        isProcessing = false;
        if (aiTrackingActive && activeTab === 'webcam' && (webcamActive || useVirtualWebcam)) {
          scheduleId = scheduleNextFrame(runTrackerFrame);
        }
      }
    };

    scheduleId = scheduleNextFrame(runTrackerFrame);
    return () => cancelScheduledFrame(scheduleId);
  }, [aiTrackingActive, aiTrackingMode, aiSwaySpeed, activeTab, webcamActive, useVirtualWebcam, useEdgeAiModel, edgeAiModel, trackingFpsLimit, detectedCameraFps, kalmanEnabled, kalmanQ, kalmanR, webcamFacingMode, selectedWebcamId]);

  // Log generation triggers when variables change
  useEffect(() => {
    if (activeTab === 'webcam' && (webcamActive || useVirtualWebcam) && citizenState.isBroadcasting) {
      const interval = setInterval(() => {
        if (citizenState.privacyLevel !== 'none') {
          addLog({
            deviceModel: 'BlurBubble AR Glasses v1.2',
            action: citizenState.privacyLevel === 'magic_removal' ? 'erased' : 'censored',
            shieldApplied: citizenState.privacyLevel.toUpperCase().replace('_', ' '),
            distance: Math.random() * 4 + 1.5,
            rotatedId: citizenState.anonymousId,
          });
        } else if (citizenState.socialProfile) {
          addLog({
            deviceModel: 'BlurBubble AR Glasses v1.2',
            action: 'discovered',
            shieldApplied: 'SOCIAL DISCOVERY',
            distance: Math.random() * 2 + 1,
            rotatedId: 'PUBLIC-HANDSHAKE',
          });
        }
      }, 12000); // add log every 12 seconds to not spam

      return () => clearInterval(interval);
    }
  }, [activeTab, webcamActive, citizenState, addLog]);

  // Street Pedestrians movement loop
  useEffect(() => {
    if (activeTab !== 'street') return;

    const interval = setInterval(() => {
      setPedestrians((prev) =>
        prev.map((ped) => {
          let nextX = ped.posX + (ped.direction === 'right' ? ped.speed : -ped.speed);
          let nextDir = ped.direction;
          
          if (nextX > 90) {
            nextX = 90;
            nextDir = 'left';
          } else if (nextX < 10) {
            nextX = 10;
            nextDir = 'right';
          }

          const signalFluctuation = Math.floor(Math.random() * 5) - 2;
          const distFromCenter = Math.abs(50 - nextX);
          const baseSignal = -30 - Math.round(distFromCenter * 0.9);

          return {
            ...ped,
            posX: nextX,
            direction: nextDir,
            signalStrength: Math.max(-95, Math.min(-30, baseSignal + signalFluctuation)),
          };
        })
      );
    }, 120);

    return () => clearInterval(interval);
  }, [activeTab]);

  // Handle manual pedestrian edit
  const togglePedestrianBroadcast = (id: string) => {
    // Prevent overriding if it's a child smart tag or the user Paul (crypto lock)
    if (id.startsWith('tag-') || id === 'citizen-alex') return;

    const targetPed = pedestrians.find((p) => p.id === id);
    if (!targetPed) return;
    const nextBroadcast = !targetPed.isBroadcasting;

    setPedestrians((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isBroadcasting: !p.isBroadcasting } : p))
    );

    if (nextBroadcast) {
      addLog({
        deviceModel: 'HUD Frame Speculator v2',
        action: targetPed.privacyLevel === 'none' ? 'discovered' : 'censored',
        shieldApplied: targetPed.privacyLevel.toUpperCase().replace('_', ' '),
        distance: Math.abs(50 - targetPed.posX) * 0.3 + 1,
        rotatedId: Math.random().toString(36).substring(2, 10).toUpperCase(),
      });
    }
  };

  const changePedestrianShield = (id: string, level: PrivacyLevel) => {
    // Prevent overriding if it's a child smart tag or the user Paul (crypto lock)
    if (id.startsWith('tag-') || id === 'citizen-alex') return;

    const targetPed = pedestrians.find((p) => p.id === id);
    if (!targetPed) return;

    setPedestrians((prev) =>
      prev.map((p) => (p.id === id ? { ...p, privacyLevel: level } : p))
    );

    if (targetPed.isBroadcasting) {
      addLog({
        deviceModel: 'HUD Frame Speculator v2',
        action: level === 'none' ? 'discovered' : 'censored',
        shieldApplied: level.toUpperCase().replace('_', ' '),
        distance: Math.abs(50 - targetPed.posX) * 0.3 + 1,
        rotatedId: Math.random().toString(36).substring(2, 10).toUpperCase(),
      });
    }
  };

  latestCaptureParamsRef.current = {
    blurX: blurPosition.x,
    blurY: blurPosition.y,
    privacyLevel: citizenState.privacyLevel,
    shouldRedact: Boolean(citizenState.emergencyPrivacyActive || (citizenState.isBroadcasting && !citizenState.overrideActive)),
    emergencyActive: Boolean(citizenState.emergencyPrivacyActive),
    isMirrored: webcamFacingMode === 'user' && !selectedWebcamId,
    trackingMode: aiTrackingMode === 'body' ? 'body' : 'face',
    anonymousId: citizenState.anonymousId,
  };

  const stopRedactedVideoRecording = () => {
    if (mediaRenderRafRef.current !== null) {
      cancelAnimationFrame(mediaRenderRafRef.current);
      mediaRenderRafRef.current = null;
    }
    if (mediaTimerRef.current !== null) {
      clearInterval(mediaTimerRef.current);
      mediaTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsRecordingRedactedVideo(false);
  };

  useEffect(() => {
    return () => {
      stopRedactedVideoRecording();
    };
  }, []);

  const handleCaptureRedactedPhoto = async () => {
    try {
      const width = 640;
      const height = 480;
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = width;
      exportCanvas.height = height;
      const pixelBufCanvas = document.createElement('canvas');
      const ctx = exportCanvas.getContext('2d');
      if (!ctx) return;

      const p = latestCaptureParamsRef.current;
      drawRedactedCompositeFrame(ctx, useVirtualWebcam ? null : videoRef.current, pixelBufCanvas, {
        width,
        height,
        isMirrored: p.isMirrored,
        shouldRedact: p.shouldRedact,
        privacyLevel: p.privacyLevel,
        emergencyActive: p.emergencyActive,
        trackingMode: p.trackingMode,
        blurXPercent: p.blurX,
        blurYPercent: p.blurY,
        anonymousId: p.anonymousId,
      });

      const { blob, filename } = await exportRedactedPngSnapshot(exportCanvas);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      playHudSound('success');
      setMediaExportStatus(`Saved EXIF-stripped PNG (${filename})`);
      addLog({
        deviceModel: 'OPTICAL_EXPORTER',
        action: 'censored',
        shieldApplied: 'REDACTED_PHOTO_EXPORTED',
        distance: 0,
        rotatedId: filename.slice(0, 24),
      });
    } catch (err: any) {
      setMediaExportStatus(err?.message || 'Failed to export redacted snapshot.');
    }
  };

  const handleToggleRedactedVideoRecording = () => {
    if (isRecordingRedactedVideo) {
      stopRedactedVideoRecording();
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setMediaExportStatus('Video recording (MediaRecorder) is unavailable in this browser.');
      return;
    }

    try {
      const width = 640;
      const height = 480;
      const recCanvas = document.createElement('canvas');
      recCanvas.width = width;
      recCanvas.height = height;
      const pixelBufCanvas = document.createElement('canvas');
      const ctx = recCanvas.getContext('2d');
      if (!ctx) return;

      const renderFrame = () => {
        const p = latestCaptureParamsRef.current;
        drawRedactedCompositeFrame(ctx, useVirtualWebcam ? null : videoRef.current, pixelBufCanvas, {
          width,
          height,
          isMirrored: p.isMirrored,
          shouldRedact: p.shouldRedact,
          privacyLevel: p.privacyLevel,
          emergencyActive: p.emergencyActive,
          trackingMode: p.trackingMode,
          blurXPercent: p.blurX,
          blurYPercent: p.blurY,
          anonymousId: p.anonymousId,
        });
        mediaRenderRafRef.current = requestAnimationFrame(renderFrame);
      };

      renderFrame();

      const stream = recCanvas.captureStream(30);
      mediaStreamRef.current = stream;
      const mimeType = pickSupportedVideoMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      recorder.onstop = () => {
        if (mediaRenderRafRef.current !== null) {
          cancelAnimationFrame(mediaRenderRafRef.current);
          mediaRenderRafRef.current = null;
        }
        if (mediaTimerRef.current !== null) {
          clearInterval(mediaTimerRef.current);
          mediaTimerRef.current = null;
        }
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
        setIsRecordingRedactedVideo(false);

        if (chunks.length === 0) return;
        const outType = mimeType || 'video/webm';
        const ext = outType.includes('mp4') ? 'mp4' : 'webm';
        const filename = `blurbubble-redacted-${Date.now()}.${ext}`;
        const blob = new Blob(chunks, { type: outType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);

        playHudSound('success');
        setMediaExportStatus(`Saved redacted video (${filename})`);
        addLog({
          deviceModel: 'OPTICAL_EXPORTER',
          action: 'censored',
          shieldApplied: 'REDACTED_VIDEO_SAVED',
          distance: 0,
          rotatedId: filename.slice(0, 24),
        });
      };

      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setRedactedRecordSeconds(0);
      setIsRecordingRedactedVideo(true);
      setMediaExportStatus('Recording redacted stream (metadata stripped)...');
      playHudSound('beep');
      mediaTimerRef.current = setInterval(() => {
        setRedactedRecordSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      stopRedactedVideoRecording();
      setMediaExportStatus(err?.message || 'Unable to start video recording.');
    }
  };

  // Rendering Helpers for dynamic face blur overlays
  const getOverlayStyles = (level: PrivacyLevel) => {
    switch (level) {
      case 'magic_removal':
        return {
          backgroundImage: 'radial-gradient(ellipse at center, rgba(16, 185, 129, 0.25), rgba(15, 23, 42, 0.4))',
          backdropFilter: 'blur(28px) saturate(1.4)',
          WebkitBackdropFilter: 'blur(28px) saturate(1.4)',
          boxShadow: '0 0 20px rgba(16, 185, 129, 0.35)',
          border: '1.5px solid rgba(16, 185, 129, 0.6)',
        };
      case 'strict_blur':
        return {
          backdropFilter: 'blur(22px) saturate(160%) contrast(108%) brightness(1.05)',
          WebkitBackdropFilter: 'blur(22px) saturate(160%) contrast(108%) brightness(1.05)',
          background: 'radial-gradient(ellipse at center, rgba(255, 255, 255, 0.25) 0%, rgba(15, 23, 42, 0.25) 70%, rgba(52, 211, 153, 0.2) 100%)',
          boxShadow: '0 0 25px rgba(52, 211, 153, 0.35), inset 0 0 15px rgba(255, 255, 255, 0.3)',
          border: '1.5px solid rgba(52, 211, 153, 0.65)',
        };
      case 'pixelate':
        return {
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.3) 2px, transparent 0)',
          backgroundSize: '10px 10px',
          backdropFilter: 'blur(12px) saturate(140%) brightness(1.02)',
          WebkitBackdropFilter: 'blur(12px) saturate(140%) brightness(1.02)',
          background: 'rgba(15, 23, 42, 0.35)',
          boxShadow: '0 0 20px rgba(245, 158, 11, 0.4)',
          border: '1.5px solid rgba(245, 158, 11, 0.5)',
        };
      case 'emoji':
        return {
          backdropFilter: 'blur(14px) saturate(150%)',
          WebkitBackdropFilter: 'blur(14px) saturate(150%)',
          background: 'rgba(15, 23, 42, 0.35)',
          border: '1.5px dashed #3b82f6',
          boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)',
        };
      case 'black_bar':
        return {};
      default:
        return {};
    }
  };

  if (activeTab === 'webcam' && (!showSimulatorLab || !showOpticsHud)) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/60 border border-slate-800 rounded-xl p-2.5 sm:p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              id="tab-live-webcam"
              type="button"
              onClick={() => setActiveTab('webcam')}
              className="min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Photo &amp; Camera Redactor</span>
            </button>
            <button
              id="tab-network-scanner"
              type="button"
              onClick={() => setActiveTab('scanner')}
              className="min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white border border-transparent hover:bg-slate-800/60 cursor-pointer"
            >
              <Radio className="w-4 h-4 text-blue-400" />
              <span>Local Devices Finder</span>
            </button>
          </div>
          {showSimulatorLab && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowOpticsHud(true)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-slate-950 hover:bg-slate-800 border border-slate-800 text-amber-300 cursor-pointer"
              >
                AR Optics HUD
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('street')}
                className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
              >
                Simulator Tabs →
              </button>
            </div>
          )}
        </div>

        <Suspense fallback={<div className="p-8 text-center text-xs font-mono text-slate-400">Loading Photo &amp; Camera Redactor...</div>}>
          <PhotoPrivacyRedactor
            citizenState={citizenState}
            onChange={onChange}
            addLog={addLog}
            onOpenAdvancedHud={showSimulatorLab ? () => setShowOpticsHud(true) : undefined}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Upper Navigation & HUD info bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4 bg-slate-900/60 border border-slate-800 rounded-xl p-3 sm:p-4 backdrop-blur-md">
        <div className="flex overflow-x-auto sm:flex-wrap items-center justify-start gap-2 md:gap-3 w-full md:w-auto pb-1 sm:pb-0">
          <button
            id="tab-live-webcam"
            type="button"
            onClick={() => {
              setActiveTab('webcam');
              setShowOpticsHud(false);
              playHudSound('beep');
            }}
            className={`shrink-0 whitespace-nowrap min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'webcam' && !showOpticsHud
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            <Camera className="w-4 h-4" />
            Photo &amp; Camera
          </button>
          <button
            id="tab-network-scanner"
            type="button"
            onClick={() => {
              setActiveTab('scanner');
              playHudSound('beep');
            }}
            className={`shrink-0 whitespace-nowrap min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'scanner' 
                ? 'bg-slate-800 text-white border border-slate-700' 
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            <Radio className="w-4 h-4 text-blue-400 animate-pulse" />
            Local Devices Finder
          </button>
          {showSimulatorLab && (
            <>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('webcam');
                  setShowOpticsHud(true);
                  playHudSound('beep');
                }}
                className={`shrink-0 whitespace-nowrap min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'webcam' && showOpticsHud
                    ? 'bg-slate-800 text-white border border-slate-700' 
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                <Camera className="w-4 h-4 text-amber-400" />
                AR Optics HUD
              </button>
              <button
                id="tab-privacy-heatmap"
                type="button"
                onClick={() => {
                  setActiveTab('heatmap');
                  playHudSound('beep');
                }}
                className={`shrink-0 whitespace-nowrap min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'heatmap' 
                    ? 'bg-slate-800 text-white border border-slate-700' 
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                <Map className="w-4 h-4 text-emerald-400" />
                Privacy Threat Map
              </button>
              <button
                id="tab-street-sim"
                type="button"
                onClick={() => {
                  setActiveTab('street');
                  playHudSound('beep');
                }}
                className={`shrink-0 whitespace-nowrap min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'street' 
                    ? 'bg-slate-800 text-white border border-slate-700' 
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                <Tv className="w-4 h-4" />
                Virtual Street Sandbox
              </button>
              <button
                id="tab-audio-lab"
                type="button"
                onClick={() => {
                  setActiveTab('audio-lab');
                  playHudSound('beep');
                }}
                className={`shrink-0 whitespace-nowrap min-h-[42px] sm:min-h-0 flex items-center gap-2 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'audio-lab' 
                    ? 'bg-slate-800 text-white border border-slate-700' 
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                <Mic className="w-4 h-4 text-purple-400 animate-pulse" />
                Vocal Scrambler Lab
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-6 font-mono text-[10px] text-slate-400 w-full md:w-auto">
          <div className="flex items-center gap-1.5 min-h-[40px]">
            <span className={`w-2 h-2 rounded-full ${recordActive ? 'bg-red-500 animate-pulse' : 'bg-slate-600'}`}></span>
            <button id="toggle-rec-btn" type="button" onClick={() => {
              setRecordActive(!recordActive);
              playHudSound('beep');
            }} className="uppercase tracking-wider hover:text-white min-h-[40px] cursor-pointer">
              {recordActive ? 'REC ● AR_STREAM' : 'REC_PAUSED'}
            </button>
          </div>
          <div className="hidden sm:block">
            GLS_TEMP: <span className="text-white">{glassesTemp.toFixed(1)}°C</span>
          </div>
          <div className="hidden sm:block">
            DECENTRAL_NET: <span className="text-emerald-400 uppercase">SYNCHRONIZED</span>
          </div>

          <button
            id="hud-hard-shutdown-btn"
            type="button"
            onClick={() => {
              if (confirmShutdown) {
                setHardShutdownInProgress(true);
                setConfirmShutdown(false);
                playHudSound('shutdown');
              } else {
                setConfirmShutdown(true);
                playHudSound('alarm');
              }
            }}
            className={`min-h-[40px] sm:min-h-0 flex items-center gap-1.5 px-3 py-1.5 sm:py-1 rounded font-bold uppercase tracking-wider transition-all duration-200 hover:scale-105 active:scale-95 border cursor-pointer ${
              confirmShutdown 
                ? 'bg-red-600 border-red-400 text-white animate-pulse shadow-[0_0_12px_rgba(239,68,68,0.7)]' 
                : 'bg-red-950/45 border-red-900/50 text-red-400 hover:bg-red-900 hover:text-white hover:border-red-500 shadow-[0_0_8px_rgba(239,68,68,0.2)]'
            }`}
          >
            <ShieldX className={`w-3.5 h-3.5 ${confirmShutdown ? 'animate-bounce text-white' : 'text-red-500'}`} />
            {confirmShutdown ? 'CONFIRM WIPE ⚠️' : 'Hard Shutdown'}
          </button>
        </div>
      </div>

      {/* Main Viewport Container */}
      {activeTab === 'audio-lab' ? (
        <Suspense fallback={<div className="p-8 text-center text-xs font-mono text-slate-400">Loading Acoustic Lab...</div>}>
          <AudioLab
            citizenState={citizenState}
            addLog={addLog}
            isActive={activeTab === 'audio-lab'}
          />
        </Suspense>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Viewfinder Sandbox */}
        <div className="xl:col-span-8 bg-black rounded-2xl border border-slate-800 overflow-hidden relative shadow-2xl">
          {/* Hard Shutdown Shredding Animation Overlay */}
          {hardShutdownInProgress && (
            <div className="absolute inset-0 bg-red-950/95 border-2 border-red-500 z-50 flex flex-col items-center justify-center p-6 text-center select-none font-mono">
              <div className="w-16 h-16 rounded-full border-4 border-red-500 flex items-center justify-center mb-4 animate-spin border-t-transparent shadow-[0_0_15px_rgba(239,68,68,0.5)]" style={{ animationDuration: '1.5s' }}>
                <ShieldX className="w-8 h-8 text-red-500 animate-pulse" />
              </div>
              <h2 className="text-xl font-black text-red-500 tracking-widest uppercase mb-1 flex items-center gap-2">
                <Flame className="w-5 h-5 text-red-500 animate-bounce" />
                COERCION THREAT / EMERGENCY SEIZURE DETECTED
              </h2>
              <div className="bg-red-900/20 border border-red-500/40 rounded-lg px-4 py-2 text-xs text-red-400 font-mono font-bold uppercase tracking-wider mb-4 max-w-lg">
                ⚠️ WIPING ALL VOLATILE ENCLAVE PROTOCOLS & CRYPTOGRAPHIC KEYS
              </div>
              
              <div className="w-full max-w-md bg-slate-950 border border-slate-900 rounded-lg p-4 text-left text-[10px] text-red-400 space-y-1 h-36 overflow-y-auto">
                <p className="text-white font-bold">&gt; [CORE_INIT] DESTROY_LOCAL_CRYPTO_STACK()...</p>
                {wipingKeys.map((key, i) => (
                  <p key={i} className="text-red-400">&gt; ZERO_OUT: {key} ... [WIPED]</p>
                ))}
                <p className="text-red-500 animate-pulse">&gt; DELETING SECURE ENCLAVE CERTIFICATES...</p>
              </div>
            </div>
          )}

          {/* Hard Shutdown Complete Locked Overlay */}
          {hardShutdownComplete && (
            <div className="absolute inset-0 bg-black border-2 border-red-900 z-50 flex flex-col items-center justify-center p-6 text-center select-none font-mono">
              <div className="w-16 h-16 rounded-full bg-red-950/30 border border-red-950/60 flex items-center justify-center mb-4 text-red-600 animate-pulse shadow-[0_0_12px_rgba(220,38,38,0.3)]">
                <ShieldX className="w-8 h-8" />
              </div>
              <h2 className="text-lg font-black text-red-700 tracking-widest uppercase mb-1">
                SYSTEM ZEROED
              </h2>
              <div className="text-[10px] text-slate-500 uppercase tracking-widest max-w-md leading-relaxed mb-6 font-mono">
                All secure hardware drivers disabled. Cryptographic key enclaves wiped. Local compliance handshakes revoked. No identifying data remains in volatile RAM.
              </div>
              <button
                id="hard-shutdown-restore-btn"
                onClick={() => {
                  setHardShutdownComplete(false);
                  setWipingKeys([]);
                  if (onChange) {
                    onChange(prev => ({
                      ...prev,
                      isBroadcasting: true,
                      registeredEntities: prev.registeredEntities.map(e => ({ ...e, isActive: true })),
                      anonymousId: "BB-" + Math.floor(10000000 + Math.random() * 90000000)
                    }));
                  }
                  addLog({
                    deviceModel: 'BLE_BROADCASTER',
                    action: 'discovered',
                    shieldApplied: 'KEYS_RESTORED',
                    distance: 1.0,
                    rotatedId: 'RECONSTRUCTED'
                  });
                }}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white text-[10px] rounded font-bold uppercase tracking-wider transition-all hover:scale-105 active:scale-95"
              >
                Re-Authorize & Re-Generate Keys
              </button>
            </div>
          )}

          {/* Warrant Override Warning Bar */}
          {citizenState.overrideActive && !citizenState.emergencyPrivacyActive && showStatusBanners && !hideAllOverlays && (
            <div className="absolute top-0 inset-x-0 bg-red-950/90 border-b border-red-500/50 text-red-400 font-mono text-[9px] font-bold px-4 py-2 z-30 flex items-center justify-between gap-4 animate-pulse">
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-red-500 shrink-0" />
                ⚠️ EMERGENCY COURT ORDER: MULTI-SIG OVERRIDE ACTIVE
              </span>
              <span>HARDWARE OPTICAL BLURRING PAUSED</span>
            </div>
          )}

          {/* Emergency Privacy Mode Bar */}
          {citizenState.emergencyPrivacyActive && showStatusBanners && !hideAllOverlays && (
            <div className="absolute top-0 inset-x-0 bg-red-600 border-b border-red-400 text-white font-mono text-[10px] font-extrabold px-4 py-2.5 z-40 flex items-center justify-between gap-4 animate-pulse">
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-white shrink-0 animate-bounce" />
                🛑 BROADCAST INTERCEPT: HIGH-PRIORITY 'HARD OPT-OUT' SIGNAL RECEIVED
              </span>
              <span className="bg-white text-red-600 px-1.5 py-0.5 rounded text-[8px] font-extrabold">EMERGENCY SHIELD ACTIVE</span>
            </div>
          )}

          {/* AR HUD static overlays */}
          {showLeftTelemetry && !hideAllOverlays && (
            <div className={`absolute ${citizenState.emergencyPrivacyActive ? 'top-14' : citizenState.overrideActive ? 'top-12' : 'top-4'} left-4 z-10 font-mono text-[10px] text-emerald-400 space-y-1 bg-black/40 p-2.5 rounded border border-emerald-500/15 backdrop-blur-sm pointer-events-none transition-all`}>
              <div className="flex items-center gap-1.5 font-bold">
                <Scan className="w-3 h-3 animate-spin" style={{ animationDuration: '10s' }} />
                BLUR_BUBBLE HUD v2.0
              </div>
              <div>FPS: 60 / LATENCY: 4.1ms</div>
              <div>SHIELD_PROTOCOL: {citizenState.emergencyPrivacyActive ? 'EMERGENCY_FORCE_OPT_OUT' : citizenState.overrideActive ? 'BYPASS_ENFORCED' : 'compliance_strict'}</div>
              {citizenState.facialRecognitionOptOut && (
                <div className="text-blue-400 font-semibold animate-pulse">LOCAL_AI_FACE_SCAN: ACTIVE</div>
              )}
              {citizenState.overrideActive && !citizenState.emergencyPrivacyActive && (
                <div className="text-red-500 font-bold animate-pulse">WARRANT_BYPASS: ACTIVE</div>
              )}
              {citizenState.emergencyPrivacyActive && (
                <div className="text-red-500 font-bold animate-pulse flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
                  HARD_BLOCKOUT: ENFORCED
                </div>
              )}
              {citizenState.autoCalibrate && (
                <div className="text-cyan-400 font-mono text-[8px] border-t border-cyan-500/15 pt-1 mt-1 space-y-0.5 pointer-events-none">
                  <div className="text-[9px] font-extrabold flex items-center gap-1 text-cyan-300">
                    <span className="w-1.5 h-1.5 rounded bg-cyan-400 animate-pulse"></span>
                    DYNAMIC ACCEL-GYRO CONTROLLER
                  </div>
                  <div>PITCH_BETA: {(gyroData.beta ? gyroData.beta : (simulatedTilt.pitch + 45)).toFixed(1)}°</div>
                  <div>ROLL_GAMMA: {(gyroData.gamma ? gyroData.gamma : simulatedTilt.roll).toFixed(1)}°</div>
                  <div>ACCEL_G_FORCE: {Math.abs(accelData.x + accelData.y + accelData.z || Math.sin(performance.now() * 0.005) * 0.2).toFixed(3)} G</div>
                </div>
              )}
            </div>
          )}

          {/********* Right side preference info label overlay *********/}
          {showRightTelemetry && !hideAllOverlays && (
            <div className="absolute top-4 right-4 z-10 pointer-events-none flex flex-col items-end">
              <div className="bg-black/50 border border-slate-800/80 p-2 rounded-lg backdrop-blur-sm text-right">
                <span className="text-[8px] uppercase tracking-widest text-slate-500 font-mono">My Shield Pref</span>
                <div className="text-[11px] font-mono text-white flex items-center gap-1 mt-0.5 font-bold">
                  {citizenState.isBroadcasting ? (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                      {citizenState.privacyLevel.toUpperCase().replace('_', ' ')}
                    </>
                  ) : (
                    'STEALTH / OFF'
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'webcam' ? (
            <GlassesWebcamViewport
              containerRef={containerRef}
              videoRef={videoRef}
              wasmCanvasRef={wasmCanvasRef}
              handleMouseMove={handleMouseMove}
              handleMouseUp={handleMouseUp}
              handleMouseDown={handleMouseDown}
              handleTouchMove={handleTouchMove}
              handleTouchStart={handleTouchStart}
              handleViewportClick={handleViewportClick}
              showDiagnostics={showDiagnostics}
              setShowDiagnostics={setShowDiagnostics}
              hideAllOverlays={hideAllOverlays}
              setHideAllOverlays={setHideAllOverlays}
              opticalFilter={opticalFilter}
              setOpticalFilter={setOpticalFilter}
              showDepthMesh={showDepthMesh}
              setShowDepthMesh={setShowDepthMesh}
              spatialNoiseInjector={spatialNoiseInjector}
              setSpatialNoiseInjector={setSpatialNoiseInjector}
              lidarModeActive={lidarModeActive}
              rfInterference={rfInterference}
              useVirtualWebcam={useVirtualWebcam}
              showCalibrationRings={showCalibrationRings}
              webcamError={webcamError}
              showCameraErrorAlert={showCameraErrorAlert}
              startWebcam={startWebcam}
              showHolographicAvatar={showHolographicAvatar}
              showTargetTagLabel={showTargetTagLabel}
              blurPosition={blurPosition}
              aiTrackingMode={aiTrackingMode}
              webcamFacingMode={webcamFacingMode}
              setWebcamFacingMode={setWebcamFacingMode}
              selectedWebcamId={selectedWebcamId}
              setSelectedWebcamId={setSelectedWebcamId}
              webcamActive={webcamActive}
              availableCameras={availableCameras}
              citizenState={citizenState}
              showGuidanceOverlay={showGuidanceOverlay}
              aiTrackingActive={aiTrackingActive}
              aiScanLineY={aiScanLineY}
              showFaceMeshMask={showFaceMeshMask}
              showCensorOverlay={showCensorOverlay}
              accelData={accelData}
              gyroData={gyroData}
              simulatedTilt={simulatedTilt}
              wasmStats={wasmStats}
              getOverlayStyles={getOverlayStyles}
              handleCaptureRedactedPhoto={handleCaptureRedactedPhoto}
              handleToggleRedactedVideoRecording={handleToggleRedactedVideoRecording}
              isRecordingRedactedVideo={isRecordingRedactedVideo}
              redactedRecordSeconds={redactedRecordSeconds}
            />
          ) : activeTab === 'heatmap' ? (
            <Suspense fallback={<div className="h-80 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />}>
              <GlassesHeatmapViewport
                citizenState={citizenState}
                onChange={onChange}
                addLog={addLog}
              />
            </Suspense>
          ) : activeTab === 'scanner' ? (
            <Suspense fallback={<div className="h-80 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />}>
              <GlassesScannerViewport
                scannerSubTab={scannerSubTab}
                setScannerSubTab={setScannerSubTab}
                scannedDevices={scannedDevices}
                selectedScannerDevice={selectedScannerDevice}
                setSelectedScannerDevice={setSelectedScannerDevice}
                isScannerServiceRunning={isScannerServiceRunning}
                setIsScannerServiceRunning={setIsScannerServiceRunning}
                handleBroadcastShield={handleBroadcastShield}
                setScannedDevices={setScannedDevices}
                playHudSound={playHudSound}
                isQrScanning={isQrScanning}
                isRealCameraActive={isRealCameraActive}
                setIsRealCameraActive={setIsRealCameraActive}
                qrFacingMode={qrFacingMode}
                setQrFacingMode={setQrFacingMode}
                selectedQrCameraId={selectedQrCameraId}
                setSelectedQrCameraId={setSelectedQrCameraId}
                availableCameras={availableCameras}
                qrVideoRef={qrVideoRef}
                qrScanProgress={qrScanProgress}
                qrScanMessage={qrScanMessage}
                qrScanResult={qrScanResult}
                setQrScanResult={setQrScanResult}
                selectedQrHardwareId={selectedQrHardwareId}
                setSelectedQrHardwareId={setSelectedQrHardwareId}
                handleStartQrLink={handleStartQrLink}
                compatibleHardwares={COMPATIBLE_HARDWARES}
                linkedQrDevices={linkedQrDevices}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<div className="h-80 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />}>
              <GlassesStreetViewport
                lidarModeActive={lidarModeActive}
                rfInterference={rfInterference}
                sandboxShowBackgroundGrid={sandboxShowBackgroundGrid}
                sandboxShowSkyline={sandboxShowSkyline}
                sandboxShowSidewalk={sandboxShowSidewalk}
                sandboxShowGlow={sandboxShowGlow}
                sandboxShowMesh={sandboxShowMesh}
                sandboxShow3DBoundingCage={sandboxShow3DBoundingCage}
                sandboxShowBlur={sandboxShowBlur}
                sandboxShowTargetBrackets={sandboxShowTargetBrackets}
                sandboxShowLabels={sandboxShowLabels}
                sandboxAutoOscillateHead={sandboxAutoOscillateHead}
                sandboxHeadYaw={sandboxHeadYaw}
                sandboxHeadPitch={sandboxHeadPitch}
                activePedestriansList={activePedestriansList}
                selectedPedestrian={selectedPedestrian}
                setSelectedPedestrian={setSelectedPedestrian}
                citizenState={citizenState}
                whitelistRegistry={whitelistRegistry}
              />
            </Suspense>
          )}
        </div>

        {/* HUD Controls Sandbox */}
        <div className={`xl:col-span-4 border rounded-2xl p-4 sm:p-5 backdrop-blur-md space-y-5 transition-all duration-300 ${
          glassClarityMode
            ? 'bg-slate-950/15 border-slate-800/40 shadow-xl'
            : 'bg-slate-900/60 border-slate-800'
        }`}>
          <div className="flex items-center gap-2 text-white">
            <Scan className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-semibold">Active HUD Inspector</h3>
          </div>

          <p className="text-xs text-slate-400 leading-normal">
            {activeTab === 'street'
              ? "Select any pedestrian strolling in the Street Sandbox to view, edit, or override their BlurBubble compliance settings in real-time."
              : activeTab === 'scanner'
                ? "Select a nearby AI device from the directory or radar scanning blips, then trigger an Opt-Out Handshake to test localized signal protection."
                : "Calibrate your own wearable options in the main panel. If your webcam is active, drag the tracking focus overlay directly over your face."}
          </p>

          <AnimatePresence mode="wait">
            {activeTab === 'scanner' ? (
              <Suspense fallback={<div className="h-48 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />}>
                <GlassesScannerInspector
                  scannedDevices={scannedDevices}
                  selectedScannerDevice={selectedScannerDevice}
                  handshakeProgress={handshakeProgress}
                  handshakeLogs={handshakeLogs}
                  setScannedDevices={setScannedDevices}
                  setHandshakeProgress={setHandshakeProgress}
                  setHandshakeLogs={setHandshakeLogs}
                  handleBroadcastShield={handleBroadcastShield}
                  triggerHandshakeSimulation={triggerHandshakeSimulation}
                />
              </Suspense>
            ) : activeTab === 'heatmap' ? (
              <Suspense fallback={<div className="h-48 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />}>
                <GlassesHeatmapInspector
                  logs={logs}
                  citizenState={citizenState}
                  simulatedThreats={simulatedThreats}
                />
              </Suspense>
            ) : activeTab === 'street' && selectedPedestrian ? (
              (() => {
                const ped = activePedestriansList.find((p) => p.id === selectedPedestrian);
                if (!ped) return null;
                return (
                  <Suspense fallback={<div className="h-48 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />}>
                    <GlassesStreetInspector
                      ped={ped}
                      glassClarityMode={glassClarityMode}
                      setGlassClarityMode={setGlassClarityMode}
                      togglePedestrianBroadcast={togglePedestrianBroadcast}
                      changePedestrianShield={changePedestrianShield}
                      sandboxAutoOscillateHead={sandboxAutoOscillateHead}
                      setSandboxAutoOscillateHead={setSandboxAutoOscillateHead}
                      sandboxShow3DBoundingCage={sandboxShow3DBoundingCage}
                      setSandboxShow3DBoundingCage={setSandboxShow3DBoundingCage}
                      sandboxHeadYaw={sandboxHeadYaw}
                      setSandboxHeadYaw={setSandboxHeadYaw}
                      sandboxHeadPitch={sandboxHeadPitch}
                      setSandboxHeadPitch={setSandboxHeadPitch}
                      playHudSound={playHudSound}
                    />
                  </Suspense>
                );
              })()
            ) : activeTab === 'webcam' ? (
              <GlassesWebcamInspector
                citizenState={citizenState}
                handleCaptureRedactedPhoto={handleCaptureRedactedPhoto}
                handleToggleRedactedVideoRecording={handleToggleRedactedVideoRecording}
                isRecordingRedactedVideo={isRecordingRedactedVideo}
                redactedRecordSeconds={redactedRecordSeconds}
                mediaExportStatus={mediaExportStatus}
                aiTrackingActive={aiTrackingActive}
                setAiTrackingActive={setAiTrackingActive}
                webcamActive={webcamActive}
                useEdgeAiModel={useEdgeAiModel}
                setUseEdgeAiModel={setUseEdgeAiModel}
                edgeAiModelLoading={edgeAiModelLoading}
                edgeAiModelError={edgeAiModelError}
                edgeAiModel={edgeAiModel}
                trackingFpsLimit={trackingFpsLimit}
                setTrackingFpsLimit={setTrackingFpsLimit}
                detectedCameraFps={detectedCameraFps}
                kalmanEnabled={kalmanEnabled}
                setKalmanEnabled={setKalmanEnabled}
                kalmanQ={kalmanQ}
                setKalmanQ={setKalmanQ}
                kalmanR={kalmanR}
                setKalmanR={setKalmanR}
                kalmanGainDisplay={(kalmanXStateRef.current.p / (kalmanXStateRef.current.p + kalmanR)).toFixed(4)}
                showCensorOverlay={showCensorOverlay}
                setShowCensorOverlay={setShowCensorOverlay}
                showFaceMeshMask={showFaceMeshMask}
                setShowFaceMeshMask={setShowFaceMeshMask}
                showDiagnostics={showDiagnostics}
                setShowDiagnostics={setShowDiagnostics}
                showHolographicAvatar={showHolographicAvatar}
                setShowHolographicAvatar={setShowHolographicAvatar}
                showTargetTagLabel={showTargetTagLabel}
                setShowTargetTagLabel={setShowTargetTagLabel}
                lidarModeActive={lidarModeActive}
                setLidarModeActive={setLidarModeActive}
                rfInterference={rfInterference}
                setRfInterference={setRfInterference}
                geofenceZone={geofenceZone}
                setGeofenceZone={setGeofenceZone}
                showLeftTelemetry={showLeftTelemetry}
                setShowLeftTelemetry={setShowLeftTelemetry}
                showRightTelemetry={showRightTelemetry}
                setShowRightTelemetry={setShowRightTelemetry}
                showCalibrationRings={showCalibrationRings}
                setShowCalibrationRings={setShowCalibrationRings}
                showStatusBanners={showStatusBanners}
                setShowStatusBanners={setShowStatusBanners}
                showGuidanceOverlay={showGuidanceOverlay}
                setShowGuidanceOverlay={setShowGuidanceOverlay}
                showCameraErrorAlert={showCameraErrorAlert}
                setShowCameraErrorAlert={setShowCameraErrorAlert}
                hideAllOverlays={hideAllOverlays}
                setHideAllOverlays={setHideAllOverlays}
                aiTrackingMode={aiTrackingMode}
                setAiTrackingMode={setAiTrackingMode}
                aiSwaySpeed={aiSwaySpeed}
                setAiSwaySpeed={setAiSwaySpeed}
                blurPosition={blurPosition}
                calibrationYOffset={calibrationYOffset}
                setCalibrationYOffset={setCalibrationYOffset}
                calibrationXOffset={calibrationXOffset}
                setCalibrationXOffset={setCalibrationXOffset}
                onRecenterTracking={() => {
                  setBlurPosition({ x: 50, y: 40, scale: 1.0 });
                  setAiTrackingActive(true);
                  kalmanXStateRef.current = { x: 50, p: 1.0 };
                  kalmanYStateRef.current = { y: 40, p: 1.0 };
                  playHudSound('beep');
                }}
                playHudSound={playHudSound}
                addLog={addLog}
              />
            ) : (
              <div className={`border border-dashed text-center space-y-2 rounded-xl p-8 transition-all duration-300 ${
                glassClarityMode
                  ? 'border-slate-800/40 bg-slate-950/10 text-slate-400 backdrop-blur-sm'
                  : 'border-slate-850 text-slate-500 bg-transparent'
              }`}>
                <HelpCircle className="w-6 h-6 mx-auto text-slate-600" />
                <p className="text-xs">No Target Selected</p>
                <p className="text-[10px] text-slate-600">
                  Select a walking pedestrian or calibrate your webcam overlay to inspect digital boundaries.
                </p>
              </div>
            )}
          </AnimatePresence>

          {activeTab === 'street' && (
            <GlassesSandboxDisplayToggles
              glassClarityMode={glassClarityMode}
              setGlassClarityMode={setGlassClarityMode}
              sandboxShowBlur={sandboxShowBlur}
              setSandboxShowBlur={setSandboxShowBlur}
              sandboxShowMesh={sandboxShowMesh}
              setSandboxShowMesh={setSandboxShowMesh}
              sandboxShowLabels={sandboxShowLabels}
              setSandboxShowLabels={setSandboxShowLabels}
              sandboxShowTargetBrackets={sandboxShowTargetBrackets}
              setSandboxShowTargetBrackets={setSandboxShowTargetBrackets}
              sandboxShowGlow={sandboxShowGlow}
              setSandboxShowGlow={setSandboxShowGlow}
              sandboxShowSkyline={sandboxShowSkyline}
              setSandboxShowSkyline={setSandboxShowSkyline}
              sandboxShowSidewalk={sandboxShowSidewalk}
              setSandboxShowSidewalk={setSandboxShowSidewalk}
              sandboxShowBackgroundGrid={sandboxShowBackgroundGrid}
              setSandboxShowBackgroundGrid={setSandboxShowBackgroundGrid}
              playHudSound={playHudSound}
            />
          )}

          <GlassesArchitectureBento glassClarityMode={glassClarityMode} />
        </div>
      </div>
      )}

      {/* Gemini Vision AI Optical Censorship Assistant */}
      <Suspense fallback={null}>
        <AiPrivacyModuleCard
          mode="vision"
          citizenState={citizenState}
          onChange={onChange || (() => {})}
          addLog={addLog}
          onCaptureLiveFrame={() => {
            const video = videoRef.current;
            if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
              return null;
            }
            const snap = document.createElement('canvas');
            snap.width = 320;
            snap.height = 200;
            const sctx = snap.getContext('2d');
            if (!sctx) return null;
            sctx.drawImage(video, 0, 0, snap.width, snap.height);
            return {
              dataUrl: snap.toDataURL('image/jpeg', 0.8),
              source: 'live-camera' as const,
            };
          }}
        />
      </Suspense>
    </div>
  );
}
