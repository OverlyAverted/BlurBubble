import { useEffect, useRef, useState } from 'react';
import { CitizenState, DetectionLog } from '../types';
import {
  INITIAL_SCANNED_DEVICES,
  COMPATIBLE_QR_HARDWARES,
  INITIAL_SIMULATED_THREATS,
  ScannedHardwareDevice,
  CompatibleQrHardware,
  SimulatedThreatBlip,
} from '../data/glassesHudData';
import type { LinkedQrDevice } from '../components/glasses/GlassesScannerTab';

interface UseGlassesScannerAndQrProps {
  citizenState: CitizenState;
  addLog: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
}

export function useGlassesScannerAndQr({
  citizenState,
  addLog,
}: UseGlassesScannerAndQrProps) {
  const [scannedDevices, setScannedDevices] = useState<ScannedHardwareDevice[]>(INITIAL_SCANNED_DEVICES);
  const scannedDevicesRef = useRef<ScannedHardwareDevice[]>(INITIAL_SCANNED_DEVICES);
  const [selectedScannerDevice, setSelectedScannerDevice] = useState<string | null>('dev-1');
  const [handshakeProgress, setHandshakeProgress] = useState<number | null>(null);
  const [handshakeLogs, setHandshakeLogs] = useState<string[]>([]);
  const [isScannerServiceRunning, setIsScannerServiceRunning] = useState(true);

  const [scannerSubTab, setScannerSubTab] = useState<'radar' | 'qr'>('radar');
  const [isQrScanning, setIsQrScanning] = useState(false);
  const [selectedQrHardwareId, setSelectedQrHardwareId] = useState<string>('h1');
  const [qrScanMessage, setQrScanMessage] = useState<string>('');
  const [qrScanProgress, setQrScanProgress] = useState<number | null>(null);
  const [qrScanResult, setQrScanResult] = useState<CompatibleQrHardware | null>(null);
  const [isRealCameraActive, setIsRealCameraActive] = useState(false);
  const [linkedQrDevices, setLinkedQrDevices] = useState<LinkedQrDevice[]>([]);
  const [qrFacingMode, setQrFacingMode] = useState<'environment' | 'user'>('environment');
  const [selectedQrCameraId, setSelectedQrCameraId] = useState<string>('');

  const qrVideoRef = useRef<HTMLVideoElement | null>(null);
  const [qrStream, setQrStream] = useState<MediaStream | null>(null);
  const [simulatedThreats, setSimulatedThreats] = useState<SimulatedThreatBlip[]>(INITIAL_SIMULATED_THREATS);

  useEffect(() => {
    scannedDevicesRef.current = scannedDevices;
  }, [scannedDevices]);

  // Stop/Start QR hardware camera on change of scan states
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
            stream.getTracks().forEach((track) => track.stop());
            return;
          }

          setQrStream(stream);
          if (qrVideoRef.current) {
            qrVideoRef.current.srcObject = stream;
            qrVideoRef.current.play().catch((err) => {
              if (err.name !== 'AbortError' && !err.message?.includes('interrupted')) {
                console.warn('QR Video play safely handled', err);
              }
            });
          }
        } catch (err: any) {
          if (!isCancelled) {
            console.info('Hardware camera unavailable for QR scanner, falling back to simulated optical scanner:', err?.message || err);
            setIsRealCameraActive(false);
          }
        }
      };

      initQrCamera();
    } else if (qrStream) {
      qrStream.getTracks().forEach((track) => track.stop());
      setQrStream(null);
    }

    return () => {
      isCancelled = true;
      if (qrStream) {
        qrStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isQrScanning, isRealCameraActive, qrFacingMode, selectedQrCameraId]);

  // QR Linking Simulation Function
  const handleStartQrLink = (hardwareId: string) => {
    const targetHardware = COMPATIBLE_QR_HARDWARES.find((h) => h.id === hardwareId);
    if (!targetHardware) return;

    setIsQrScanning(true);
    setQrScanResult(null);
    setQrScanProgress(0);
    setQrScanMessage('Aligning viewfinder with target hardware tag...');

    const steps = [
      { progress: 20, msg: 'Locking onto dynamic QR matrix...' },
      { progress: 45, msg: 'Decrypting BB-BLE-v1 compliance headers...' },
      { progress: 75, msg: 'Synchronizing symmetric opt-out shielding keys...' },
      { progress: 100, msg: 'Establishing encrypted spatial sandbox...' },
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
        const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        setQrScanProgress(null);
        setIsQrScanning(false);
        setQrScanResult(targetHardware);

        setScannedDevices((prev) => {
          if (prev.some((d) => d.mac === targetHardware.mac)) return prev;
          return [
            {
              id: `qr-dev-${targetHardware.id}`,
              name: targetHardware.name.split(' (')[0],
              mac: targetHardware.mac,
              type: targetHardware.type,
              signalStrength: -32,
              channel: targetHardware.channel,
              complianceStatus: 'secured',
              complianceType: 'strict_blur',
            },
            ...prev,
          ];
        });

        setLinkedQrDevices((prev) => [
          {
            ...targetHardware,
            timestamp: timeString,
          },
          ...prev,
        ]);

        addLog({
          deviceModel: targetHardware.name.split(' (')[0],
          action: 'discovered',
          shieldApplied: `SECURE QR COMPLIANT LINK COMPLETED [ID: ${targetHardware.code}]`,
          distance: 1.2,
          rotatedId: `QR-${targetHardware.code}`,
        });
      }
    }, 700);
  };

  // Bluetooth Low Energy (BLE) Scanner auto-discovery service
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
        { name: 'Sony Spatial Capture Node v2', type: 'camera' as const },
      ];

      const model = deviceNames[Math.floor(Math.random() * deviceNames.length)];
      if (scannedDevicesRef.current.some((d) => d.name === model.name)) return;

      const macBytes = Array.from({ length: 6 }, () =>
        Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0')
      );
      const mac = macBytes.join(':');
      const signalStrength = -52 - Math.floor(Math.random() * 32);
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
        complianceType: 'none',
      };

      const distance = parseFloat((Math.abs(signalStrength + 30) * 0.12).toFixed(1));
      const angle = Math.random() * Math.PI * 2;
      const limitRange = citizenState.rangeMeters || 12;
      const factor = (distance / limitRange) * 45;
      const x = Math.round(Math.cos(angle) * factor);
      const y = Math.round(Math.sin(angle) * factor);
      const timeStr = new Date().toTimeString().split(' ')[0];

      const newThreat: SimulatedThreatBlip = {
        id: `t-dis-${newId}`,
        name: model.name,
        type: model.type,
        x,
        y,
        distance,
        timestamp: timeStr,
        status: 'discovered',
      };

      setScannedDevices((prev) => (prev.some((d) => d.name === model.name) ? prev : [newDev, ...prev].slice(0, 12)));
      setSimulatedThreats((oldThreats) => [newThreat, ...oldThreats].slice(0, 15));
      addLog({
        deviceModel: `${model.name} (BLE Auto-Detected)`,
        action: 'discovered',
        shieldApplied: 'NONE',
        distance,
        rotatedId: 'BLE_DETECTION',
      });
    }, 15000);

    return () => clearInterval(interval);
  }, [isScannerServiceRunning, citizenState.rangeMeters, addLog]);

  // One-tap Broadcast Shield to trigger immediate blurring for a specific device
  const handleBroadcastShield = (deviceId: string) => {
    const targetDev = scannedDevices.find((d) => d.id === deviceId);
    if (!targetDev) return;

    setSelectedScannerDevice(deviceId);

    const timestamp = new Date().toLocaleTimeString();
    setHandshakeProgress(100);
    setHandshakeLogs([
      `[${timestamp}] 📡 ONE-TAP BROADCAST SHIELD ACTIVATED`,
      `[${timestamp}] ⚡ High-priority Decentralized Opt-out frame dispatched...`,
      `[${timestamp}] 🔒 Local firmware censor overlay injected successfully!`,
      `[${timestamp}] ✅ SHIELD COMPLIANCE ENFORCED: ${targetDev.name} is now actively blurred.`,
    ]);

    setScannedDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              complianceStatus: 'secured',
              complianceType: citizenState.privacyLevel === 'none' ? 'strict_blur' : citizenState.privacyLevel,
            }
          : d
      )
    );

    setSimulatedThreats((prev) =>
      prev.map((t) => {
        if (t.id === `t-dis-${deviceId}` || t.name === targetDev.name) {
          return { ...t, status: 'censored' };
        }
        return t;
      })
    );

    const distance = parseFloat((Math.abs(targetDev.signalStrength + 30) * 0.12).toFixed(1));
    const shieldPref = citizenState.privacyLevel === 'none' ? 'STRICT BLUR' : citizenState.privacyLevel.toUpperCase().replace('_', ' ');

    addLog({
      deviceModel: targetDev.name,
      action: 'censored',
      shieldApplied: shieldPref,
      distance,
      rotatedId: `BLE-SHIELD-${targetDev.mac.replace(/:/g, '').substring(0, 6)}`,
    });

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([100, 50, 100]);
    }
  };

  const handleInjectThreat = () => {
    const devices = [
      { name: 'Snap Spectacles v4', type: 'glasses' as const },
      { name: 'DJI Mini Privacy Drone', type: 'drone' as const },
      { name: 'Samsung SmartCam v3', type: 'camera' as const },
      { name: 'Meta Ray-Ban v3 (Nearby)', type: 'glasses' as const },
    ];
    const base = devices[Math.floor(Math.random() * devices.length)];
    const angle = Math.random() * Math.PI * 2;
    const distance = parseFloat((Math.random() * 14 + 2).toFixed(1));
    const limitRange = citizenState.rangeMeters || 12;
    const factor = (distance / limitRange) * 45;
    const x = Math.round(Math.cos(angle) * factor);
    const y = Math.round(Math.sin(angle) * factor);
    const timeStr = new Date().toTimeString().split(' ')[0];
    const status = citizenState.privacyLevel === 'none' ? ('discovered' as const) : ('censored' as const);

    const newThreat = {
      id: `threat-${Math.random().toString(36).substring(2, 7)}`,
      name: base.name,
      type: base.type,
      x,
      y,
      distance,
      timestamp: timeStr,
      status,
    };

    setSimulatedThreats((prev) => [newThreat, ...prev].slice(0, 15));

    addLog({
      deviceModel: base.name,
      action: status,
      shieldApplied: citizenState.privacyLevel === 'none' ? 'SOCIAL OVERLAY' : citizenState.privacyLevel.toUpperCase().replace('_', ' '),
      distance,
      rotatedId: citizenState.anonymousId,
    });
  };

  const triggerHandshakeSimulation = (deviceId: string) => {
    const targetDev = scannedDevices.find((d) => d.id === deviceId);
    if (!targetDev) return;

    setSelectedScannerDevice(deviceId);
    setHandshakeProgress(0);
    setHandshakeLogs([
      `[${new Date().toLocaleTimeString()}] 🔍 Initiating BlurBubble security handshake with ${targetDev.name}...`,
      `[${new Date().toLocaleTimeString()}] 📡 Querying local hardware broadcast range...`,
    ]);

    setScannedDevices((prev) => prev.map((d) => (d.id === deviceId ? { ...d, complianceStatus: 'handshaking' } : d)));

    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += 10;
      setHandshakeProgress(currentProgress);

      const timestamp = new Date().toLocaleTimeString();

      if (currentProgress === 20) {
        setHandshakeLogs((prev) => [
          ...prev,
          `[${timestamp}] ⚙️ Establishing localized BLE-NAN connection (MAC: ${targetDev.mac})`,
        ]);
      } else if (currentProgress === 40) {
        setHandshakeLogs((prev) => [
          ...prev,
          `[${timestamp}] 🔑 Exchanging dynamic ECDH-P256 cryptographic session tokens`,
        ]);
      } else if (currentProgress === 60) {
        setHandshakeLogs((prev) => [
          ...prev,
          `[${timestamp}] 📦 Broadcasting BlurBubble registered opt-out payload (Signal Type: BLE)`,
        ]);
      } else if (currentProgress === 80) {
        const shieldPref = citizenState.privacyLevel.toUpperCase().replace('_', ' ');
        setHandshakeLogs((prev) => [
          ...prev,
          `[${timestamp}] 🛡️ Censor instruction dispatched: Apply shield [${shieldPref}]`,
        ]);
      } else if (currentProgress >= 100) {
        clearInterval(interval);
        setHandshakeProgress(100);
        setHandshakeLogs((prev) => [
          ...prev,
          `[${timestamp}] ✅ HANDSHAKE COMPLETED • Opt-out acknowledged by smart lens`,
          `[${timestamp}] 🔒 Censor Shield verified successfully.`,
        ]);

        setScannedDevices((prev) =>
          prev.map((d) =>
            d.id === deviceId
              ? {
                  ...d,
                  complianceStatus: 'secured',
                  complianceType: citizenState.privacyLevel,
                }
              : d
          )
        );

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

  return {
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
    handleInjectThreat,
    triggerHandshakeSimulation,
    COMPATIBLE_HARDWARES: COMPATIBLE_QR_HARDWARES,
  };
}
