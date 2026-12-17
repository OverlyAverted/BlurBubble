import React, { useRef, useState, useEffect, lazy, Suspense } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Camera,
  Scan,
  HelpCircle,
  Radio,
} from 'lucide-react';
import { drawRedactedCompositeFrame, exportRedactedPngSnapshot, pickSupportedVideoMimeType } from '../lib/redactedMediaExport';
import { playHudSound, getOverlayStyles } from '../lib/glassesHudHelpers';
import { useGlassesBlurWorker } from '../hooks/useGlassesBlurWorker';
import { useGlassesFaceTracking } from '../hooks/useGlassesFaceTracking';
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
import { GlassesHudNavBar } from './glasses/GlassesHudNavBar';
import { GlassesHudViewportOverlays } from './glasses/GlassesHudViewportOverlays';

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

  // Webcam States
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const webcamSessionRef = useRef<number>(0);
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [useVirtualWebcam, setUseVirtualWebcam] = useState(false);
  const [blurPosition, setBlurPosition] = useState({ x: 50, y: 40, scale: 1.0 }); // percentage coords
  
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
  
  // Local Precision Vision States (100% on-device Shape Detection + Integral Tracking)
  const [useEdgeAiModel, setUseEdgeAiModel] = useState(false);
  const [edgeAiModelLoading] = useState(false);
  const [edgeAiModelError] = useState<string | null>(null);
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

  // WebAssembly Co-Processor canvas ref
  const wasmCanvasRef = useRef<HTMLCanvasElement | null>(null);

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

  // Log activation of Local Precision Vision boost (no external CDN scripts)
  useEffect(() => {
    if (!useEdgeAiModel) return;
    addLog({
      deviceModel: 'LOCAL_VISION_ENGINE',
      action: 'censored',
      shieldApplied: 'LOCAL_SHAPE_AND_CHROMINANCE_BOOST',
      distance: 0,
      rotatedId: 'LOCAL_AI_OK'
    });
    playHudSound('success');
  }, [useEdgeAiModel]);

  const wasmStats = useGlassesBlurWorker({
    videoRef,
    wasmCanvasRef,
    useVirtualWebcam,
    privacyLevel: citizenState.privacyLevel,
    rangeMeters: citizenState.rangeMeters,
    emergencyPrivacyActive: citizenState.emergencyPrivacyActive,
    anonymousId: citizenState.anonymousId,
    blurPosition,
    aiTrackingMode,
    trackingFpsLimit,
    detectedCameraFps,
    webcamFacingMode,
    selectedWebcamId,
  });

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

  useGlassesFaceTracking({
    aiTrackingActive,
    aiTrackingMode,
    aiSwaySpeed,
    activeTab,
    webcamActive,
    useVirtualWebcam,
    useEdgeAiModel,
    trackingFpsLimit,
    detectedCameraFps,
    kalmanEnabled,
    kalmanQ,
    kalmanR,
    webcamFacingMode,
    selectedWebcamId,
    calibrationXOffset,
    calibrationYOffset,
    videoRef,
    kalmanXStateRef,
    kalmanYStateRef,
    lastFaceDetectedPosRef,
    framesSinceLastFaceRef,
    manualLockRef,
    setBlurPosition,
    setAiScanLineY,
  });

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

  // Dynamic face blur overlay styles are imported from ../lib/glassesHudHelpers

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
      <GlassesHudNavBar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        showOpticsHud={showOpticsHud}
        setShowOpticsHud={setShowOpticsHud}
        showSimulatorLab={showSimulatorLab}
        recordActive={recordActive}
        setRecordActive={setRecordActive}
        glassesTemp={glassesTemp}
        confirmShutdown={confirmShutdown}
        setConfirmShutdown={setConfirmShutdown}
        setHardShutdownInProgress={setHardShutdownInProgress}
        playHudSound={playHudSound}
      />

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
          <GlassesHudViewportOverlays
            hardShutdownInProgress={hardShutdownInProgress}
            hardShutdownComplete={hardShutdownComplete}
            wipingKeys={wipingKeys}
            setHardShutdownComplete={setHardShutdownComplete}
            setWipingKeys={setWipingKeys}
            citizenState={citizenState}
            onChange={onChange}
            addLog={addLog}
            showStatusBanners={showStatusBanners}
            hideAllOverlays={hideAllOverlays}
            showLeftTelemetry={showLeftTelemetry}
            showRightTelemetry={showRightTelemetry}
            gyroData={gyroData}
            accelData={accelData}
            simulatedTilt={simulatedTilt}
          />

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
                edgeAiModel={useEdgeAiModel}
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
