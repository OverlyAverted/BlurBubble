import {
Camera,
HelpCircle,
Radio,
Scan,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import React,{ lazy,Suspense,useEffect,useRef,useState } from 'react';
import { INITIAL_PEDESTRIANS } from '../data/glassesHudData';
import { useGlassesBlurWorker } from '../hooks/useGlassesBlurWorker';
import { useGlassesFaceTracking } from '../hooks/useGlassesFaceTracking';
import { useGlassesScannerAndQr } from '../hooks/useGlassesScannerAndQr';
import { useRedactedMediaRecorder } from '../hooks/useRedactedMediaRecorder';
import { getOverlayStyles,playHudSound } from '../lib/glassesHudHelpers';
import { CitizenState,DetectionLog,Pedestrian,PrivacyLevel } from '../types';
import { GlassesHudNavBar } from './glasses/GlassesHudNavBar';
import { GlassesHudViewportOverlays } from './glasses/GlassesHudViewportOverlays';
import { GlassesWebcamInspector,GlassesWebcamViewport } from './glasses/GlassesWebcamTab';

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
  const [whitelistRegistry] = useState<string[]>([]); // whitelisted IDs

  // Blur position & tracking FPS config (webcam/recording managed below via hooks)
  const [blurPosition, setBlurPosition] = useState({ x: 50, y: 40, scale: 1.0 }); // percentage coords
  
  // Kalman Filter Configuration & State Refs
  const [kalmanEnabled, setKalmanEnabled] = useState(true);
  const [kalmanQ, setKalmanQ] = useState(0.08); // Process noise covariance
  const [kalmanR, setKalmanR] = useState(1.8);  // Measurement noise covariance
  const kalmanXStateRef = useRef({ x: 50, p: 1.0 });
  const kalmanYStateRef = useRef({ y: 40, p: 1.0 });
  const [trackingFpsLimit, setTrackingFpsLimit] = useState<number | 'auto'>('auto');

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

  // QR, BLE Scanner & Threat Heatmap state managed via useGlassesScannerAndQr
  const {
    scannedDevices,
    setScannedDevices,
    selectedScannerDevice,
    setSelectedScannerDevice,
    handshakeProgress,
    setHandshakeProgress,
    handshakeLogs,
    setHandshakeLogs,
    isScannerServiceRunning,
    setIsScannerServiceRunning,
    scannerSubTab,
    setScannerSubTab,
    isQrScanning,
    selectedQrHardwareId,
    setSelectedQrHardwareId,
    qrScanMessage,
    qrScanProgress,
    qrScanResult,
    setQrScanResult,
    isRealCameraActive,
    setIsRealCameraActive,
    linkedQrDevices,
    qrFacingMode,
    setQrFacingMode,
    selectedQrCameraId,
    setSelectedQrCameraId,
    qrVideoRef,
    simulatedThreats,
    handleStartQrLink,
    handleBroadcastShield,
    triggerHandshakeSimulation,
    COMPATIBLE_HARDWARES,
  } = useGlassesScannerAndQr({ citizenState, addLog });

  // Webcam stream & redacted media capture managed via useRedactedMediaRecorder
  const {
    videoRef,
    webcamActive,
    webcamError,
    useVirtualWebcam,
    webcamFacingMode,
    setWebcamFacingMode,
    availableCameras,
    selectedWebcamId,
    setSelectedWebcamId,
    detectedCameraFps,
    isRecordingRedactedVideo,
    redactedRecordSeconds,
    mediaExportStatus,
    startWebcam,
    handleCaptureRedactedPhoto,
    handleToggleRedactedVideoRecording,
  } = useRedactedMediaRecorder({
    citizenState,
    addLog,
    activeTab,
    blurPosition,
    aiTrackingMode,
    playHudSound,
  });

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

  // (QR linking, BLE auto-discovery, and handshake logic live in useGlassesScannerAndQr)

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
  const [glassesTemp] = useState(36.8); // Celsius

  // (Webcam activation and teardown managed inside useRedactedMediaRecorder)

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

  // (Redacted PNG/WebM recording & export handlers managed inside useRedactedMediaRecorder)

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
