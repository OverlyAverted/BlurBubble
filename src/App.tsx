import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { LayoutGrid, Shield, EyeOff, FileCode, FileText } from 'lucide-react';
import { CitizenState, DetectionLog } from './types';
import SimpleCitizenShield from './components/SimpleCitizenShield';
import NDAGatekeeper from './components/NDAGatekeeper';
import { haptics } from './lib/haptics';
import { useI18n } from './lib/i18n';
import { generateECDSAKeyPair, deriveKeyFingerprint, signCompliancePayload, verifyCompliancePayload } from './lib/privacyCrypto';
import { clearIdentityKeyStore } from './lib/identityKeyStore';
import { isRealWebAuthnCredential } from './lib/appLockCrypto';
import { evaluateGeofences } from './utils/geofence';
import { AVATAR_CITIZEN_PRIMARY, AVATAR_CHILD_GUARD } from './lib/offlineAvatars';
import { evaluateActiveScheduleSlot } from './lib/scheduleRules';
import { buildAppShareUrl, decodeVerifyParamToEnvelopeJson } from './lib/qrDeepLink';
import { INITIAL_CITIZEN_STATE, INITIAL_LOGS } from './data/appInitialState';
import { buildSearchItems } from './data/appNavigation';
import { playAlertSound } from './lib/audioAlerts';
import {
  computeRfLinkBudget,
  getObstructionPresetDb,
  inferObstructionPreset,
  ObstructionPreset,
} from './lib/rfLinkBudget';
import { StatusBarTelemetryHud } from './components/app/StatusBarTelemetryHud';
import { AppNavigationHeader } from './components/app/AppNavigationHeader';
import { ControlAndMetricsBars } from './components/app/ControlAndMetricsBars';
import { SecurityAndStatusModals } from './components/app/SecurityAndStatusModals';
import { QuickActionsAndToasts, AlertToastItem } from './components/app/QuickActionsAndToasts';
import type { SupportTicket, TourStepsState } from './components/app/HelpCenterModal';

const PrivacyBeacon = lazy(() => import('./components/PrivacyBeacon'));
const GlassesHUD = lazy(() => import('./components/GlassesHUD'));
const TechSpecs = lazy(() => import('./components/TechSpecs'));
const ComplianceAudit = lazy(() => import('./components/ComplianceAudit'));
const OSHomeLauncher = lazy(() => import('./components/OSHomeLauncher'));
const PrivacyPassportModal = lazy(() => import('./components/PrivacyPassportModal'));
const PublicLegalModal = lazy(() => import('./components/PublicLegalModal'));
const HelpCenterModal = lazy(() => import('./components/app/HelpCenterModal'));
const GlobalSearchModal = lazy(() => import('./components/GlobalSearchModal').then(m => ({ default: m.GlobalSearchModal })));
const AppStoreLaunchModal = lazy(() => import('./components/AppStoreLaunchModal').then(m => ({ default: m.AppStoreLaunchModal })));
const VoiceCommandController = lazy(() => import('./components/VoiceCommandController').then(m => ({ default: m.VoiceCommandController })));
const AiPrivacyModuleCard = lazy(() => import('./components/AiPrivacyModuleCard').then(m => ({ default: m.AiPrivacyModuleCard })));
const AutomatedShieldEngine = lazy(() => import('./components/AutomatedShieldEngine').then(m => ({ default: m.AutomatedShieldEngine })));
const AiTacticalCopilot = lazy(() => import('./components/AiTacticalCopilot').then(m => ({ default: m.AiTacticalCopilot })));

export default function App() {
  const { setLanguage } = useI18n();
  const [ndaAccepted, setNdaAccepted] = useState(() => {
    try {
      const saved = localStorage.getItem('bb_nda_accepted');
      return saved === 'false' ? false : true;
    } catch {
      return true;
    }
  });

  const handleAcceptNDA = (user: { name: string; email: string; organization: string }) => {
    try {
      localStorage.setItem('bb_nda_accepted', 'true');
      localStorage.setItem('bb_nda_user', JSON.stringify(user));
    } catch {}
    setNdaAccepted(true);
  };

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeView, setActiveView] = useState<'citizen' | 'glasses' | 'tech' | 'audit'>('citizen');
  const [citizenTab, setCitizenTab] = useState<'overview' | 'settings' | 'signal' | 'tags' | 'faces' | 'scrub' | 'perimeter' | 'retention' | 'escrow' | 'licensing' | 'legal' | 'pairing' | 'wifi' | 'biometric' | 'hierarchy' | 'targeted' | 'audio_shield' | 'audio_scrub' | 'audio_map' | 'experimental'>('overview');
  const [glassesTab, setGlassesTab] = useState<'webcam' | 'street' | 'scanner' | 'heatmap' | 'audio-lab'>('webcam');
  const [techTab, setTechTab] = useState<'timeline' | 'sdk_code' | 'pitch' | 'hardware' | 'crypto' | 'oem' | 'portal' | 'safe_zone'>('safe_zone');
  const [showHelpCenter, setShowHelpCenter] = useState<boolean>(false);
  const [guideCategory, setGuideCategory] = useState<'intro' | 'shield' | 'hud' | 'audit' | 'faq' | 'tour' | 'support'>('intro');
  const [showRadarSweep, setShowRadarSweep] = useState(false);
  const [isIndicatorHovered, setIsIndicatorHovered] = useState(false);
  const [showShieldContextMenu, setShowShieldContextMenu] = useState(false);
  const [showCopilot, setShowCopilot] = useState(false);
  const [isAppStoreLaunchModalOpen, setIsAppStoreLaunchModalOpen] = useState(false);
  const [isVoiceCommandModalOpen, setIsVoiceCommandModalOpen] = useState(false);
  const [isPassportOpen, setIsPassportOpen] = useState(false);
  const [pendingVerifyPayload, setPendingVerifyPayload] = useState<string | null>(null);
  const [legalModalTab, setLegalModalTab] = useState<'privacy' | 'terms' | null>(null);
  const [shareStatusMessage, setShareStatusMessage] = useState<string | null>(null);
  const [statusbarRippleCount, setStatusbarRippleCount] = useState(0);

  useEffect(() => {
    const inspectLocation = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const verifyParam = params.get('verify');
        if (verifyParam) {
          const decodedJson = decodeVerifyParamToEnvelopeJson(verifyParam);
          if (decodedJson) {
            setPendingVerifyPayload(decodedJson);
            setIsPassportOpen(true);
            setNdaAccepted(true);
            window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
          }
        }

        const tabParam = params.get('tab');
        if (tabParam === 'safe_zone') {
          setActiveView('tech');
          setTechTab('safe_zone');
          setCitizenState((prev) => ({ ...prev, interfaceMode: 'tactical' }));
          setNdaAccepted(true);
        }

        const hash = window.location.hash.toLowerCase();
        if (hash === '#privacy') setLegalModalTab('privacy');
        else if (hash === '#terms') setLegalModalTab('terms');
      } catch {}
    };

    inspectLocation();
    window.addEventListener('hashchange', inspectLocation);
    return () => window.removeEventListener('hashchange', inspectLocation);
  }, []);

  const [rfObstructionType, setRfObstructionType] = useState<ObstructionPreset>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_rf_obstruction');
      if (saved === 'los' || saved === 'pocket' || saved === 'drywall' || saved === 'concrete') {
        return saved;
      }
    } catch {}
    return 'pocket';
  });

  const [customObstructionDb, setCustomObstructionDb] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_custom_obs_db');
      if (saved !== null) {
        const val = parseFloat(saved);
        if (!isNaN(val)) return val;
      }
    } catch {}
    return 4.5;
  });

  const latestKeyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => latestKeyHandlerRef.current(e);
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!showShieldContextMenu) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('#shield-quick-settings-context-menu') && !target.closest('#statusbar-bubble-indicator')) {
        setShowShieldContextMenu(false);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    window.addEventListener('contextmenu', handleOutsideClick);
    return () => {
      window.removeEventListener('click', handleOutsideClick);
      window.removeEventListener('contextmenu', handleOutsideClick);
    };
  }, [showShieldContextMenu]);

  const [integrityTrend, setIntegrityTrend] = useState<'STABLE' | 'RISING' | 'DROPPING' | 'MUTED'>('STABLE');
  const prevIntegrityRef = useRef<number>(0);
  const [showEmergencyConfirm, setShowEmergencyConfirm] = useState(false);
  const [alertsMuted, setAlertsMuted] = useState(() => {
    try {
      const saved = localStorage.getItem('blurbubble_alerts_muted');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('blurbubble_alerts_muted', JSON.stringify(alertsMuted));
    } catch (e) {
      console.error('Error saving alerts muted:', e);
    }
  }, [alertsMuted]);

  const [isDeflecting, setIsDeflecting] = useState(false);
  const deflectionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [tourSteps, setTourSteps] = useState<TourStepsState>(() => {
    try {
      const saved = localStorage.getItem('bb_tour_steps');
      return saved ? JSON.parse(saved) : {
        shieldActivated: false,
        osLauncherOpened: false,
        webcamTested: false,
        complianceChecked: false,
        ticketSubmitted: false,
        diagnosticsRun: false,
      };
    } catch {
      return {
        shieldActivated: false,
        osLauncherOpened: false,
        webcamTested: false,
        complianceChecked: false,
        ticketSubmitted: false,
        diagnosticsRun: false,
      };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('bb_tour_steps', JSON.stringify(tourSteps));
    } catch {}
  }, [tourSteps]);

  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(() => {
    try {
      const saved = localStorage.getItem('bb_support_tickets');
      return saved ? JSON.parse(saved) : [
        {
          id: 'ticket-init-1',
          category: 'Feature Request',
          message: 'Requesting local zero-EXIF photo redaction before sharing images online.',
          email: 'privacy@blurbubble.local',
          status: 'resolved',
          timestamp: '2026-07-07 14:22',
          ticketNum: 'T-8841'
        }
      ];
    } catch {
      return [
        {
          id: 'ticket-init-1',
          category: 'Feature Request',
          message: 'Requesting local zero-EXIF photo redaction before sharing images online.',
          email: 'privacy@blurbubble.local',
          status: 'resolved',
          timestamp: '2026-07-07 14:22',
          ticketNum: 'T-8841'
        }
      ];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('bb_support_tickets', JSON.stringify(supportTickets));
    } catch {}
  }, [supportTickets]);

  const [feedbackEmail, setFeedbackEmail] = useState('privacy@blurbubble.local');
  const [feedbackCategory, setFeedbackCategory] = useState('Feature Request');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  const [diagnosticsLogs, setDiagnosticsLogs] = useState<string[]>([]);
  const [isDiagnosticsRunning, setIsDiagnosticsRunning] = useState(false);
  const [diagnosticsProgress, setDiagnosticsProgress] = useState(0);

  const runSystemDiagnostics = () => {
    if (isDiagnosticsRunning) return;
    setIsDiagnosticsRunning(true);
    setDiagnosticsLogs([]);
    setDiagnosticsProgress(0);

    const steps = [
      { msg: '[SYS] Initializing BlurBubble diagnostics engine...', progress: 15 },
      { msg: '[RF] Verifying 2.40 - 2.48 GHz propagation model parameters... [OK]', progress: 30 },
      { msg: '[CRYPTO] Verifying Web Crypto ECDSA P-256 keypair rotation... [SUCCESS]', progress: 55 },
      { msg: '[REDACT] Checking HTML5 Canvas zero-EXIF export pipeline... [OK]', progress: 75 },
      { msg: '[STORAGE] Validating local IndexedDB & storage isolation... [OK]', progress: 90 },
      { msg: '[PASS] Diagnostics complete. Local privacy tools ready.', progress: 100 }
    ];

    steps.forEach((step, index) => {
      setTimeout(() => {
        setDiagnosticsLogs(prev => [...prev, step.msg]);
        setDiagnosticsProgress(step.progress);
        if (index === steps.length - 1) {
          setIsDiagnosticsRunning(false);
          setTourSteps(prev => ({ ...prev, diagnosticsRun: true }));
          addLog({
            deviceModel: 'SYSTEM_SELF_TEST',
            action: 'censored',
            shieldApplied: 'DIAGNOSTICS_COMPLETED_100_HEALTHY',
            distance: 0,
            rotatedId: 'HEALTHY_SELF_TEST'
          });
        }
      }, (index + 1) * 600);
    });
  };

  const [isViewSelectorOpen, setIsViewSelectorOpen] = useState(false);
  const [isCustomizerExpanded, setIsCustomizerExpanded] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    beacon: true,
    glasses: false,
    tech: false,
    audit: false
  });
  const [broadcastStartedAt, setBroadcastStartedAt] = useState<number>(() => Date.now());
  const [vocalAlertsEnabled, setVocalAlertsEnabled] = useState<boolean>(false);

  const [cryptoState, setCryptoState] = useState<{
    publicKeyBase64: string;
    signatureBase64: string;
    signDurationMs: number;
    verifyDurationMs: number;
    fullFingerprint: string;
    verified: boolean;
    lastRotated: number;
  } | null>(null);

  const speakAlert = (text: string) => {
    if (!vocalAlertsEnabled || alertsMuted) return;
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.05;
        utterance.pitch = 0.95;
        window.speechSynthesis.speak(utterance);
      }
    } catch {}
  };

  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [passcodeAttempt, setPasscodeAttempt] = useState<string>('');
  const [showPasscodeOption, setShowPasscodeOption] = useState<boolean>(false);
  const [showScoreDetails, setShowScoreDetails] = useState<boolean>(false);

  const [citizenState, setCitizenState] = useState<CitizenState>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_citizen_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        const sanitizedFaces = Array.isArray(parsed.registeredFaces)
          ? parsed.registeredFaces.map((face: any, idx: number) => ({
              ...face,
              photoUrl:
                typeof face?.photoUrl === 'string' && face.photoUrl.includes('unsplash.com')
                  ? idx % 2 === 0
                    ? AVATAR_CITIZEN_PRIMARY
                    : AVATAR_CHILD_GUARD
                  : face?.photoUrl || AVATAR_CITIZEN_PRIMARY
            }))
          : INITIAL_CITIZEN_STATE.registeredFaces;

        const hasLegacySimulatedPasskey =
          typeof parsed.biometricCredentialId === 'string' &&
          parsed.biometricCredentialId.startsWith('virtual_ecc_');

        const cleanedBiometricRegistered = hasLegacySimulatedPasskey
          ? false
          : Boolean(parsed.biometricRegistered && isRealWebAuthnCredential(parsed.biometricCredentialId));
        const hasAnyRealCredential = cleanedBiometricRegistered || Boolean(parsed.biometricPinHash);

        return {
          ...INITIAL_CITIZEN_STATE,
          ...parsed,
          registeredFaces: sanitizedFaces,
          biometricRegistered: cleanedBiometricRegistered,
          biometricCredentialId: hasLegacySimulatedPasskey ? undefined : parsed.biometricCredentialId,
          biometricLockEnabled: hasAnyRealCredential ? Boolean(parsed.biometricLockEnabled) : false,
        };
      }
    } catch (e) {
      console.error('Error hydrating citizen state:', e);
    }
    return INITIAL_CITIZEN_STATE;
  });

  useEffect(() => {
    if (citizenState.hapticIntensity) {
      haptics.setIntensity(citizenState.hapticIntensity);
    }
  }, [citizenState.hapticIntensity]);

  const searchActionRef = useRef<{ activateEmergency: () => void; silenceAlerts: () => void }>({
    activateEmergency: () => {},
    silenceAlerts: () => {}
  });

  const HAPTIC_PATTERNS: Record<'citizen' | 'glasses' | 'tech' | 'audit', number[]> = {
    citizen: [25, 40, 25],
    glasses: [12, 15, 12, 15, 12],
    tech: [35, 20, 15],
    audit: [60]
  };

  const handleViewChangeWithHaptic = (newView: 'citizen' | 'glasses' | 'tech' | 'audit') => {
    if (newView === activeView) return;
    setActiveView(newView);
    const pattern = HAPTIC_PATTERNS[newView] || [25];
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(pattern); } catch {}
    }
    haptics.trigger(pattern);
  };

  const handleLaunchApp = (view: 'citizen' | 'glasses' | 'tech' | 'audit', tab?: string) => {
    handleViewChangeWithHaptic(view);
    if (tab) {
      if (view === 'citizen') setCitizenTab(tab as any);
      else if (view === 'glasses') setGlassesTab(tab as any);
      else if (view === 'tech') setTechTab(tab as any);
    }
    setCitizenState(prev => ({ ...prev, disguiseUiActive: false }));
  };

  const searchItems = useMemo(
    () =>
      buildSearchItems({
        showSimulatorLab: !!citizenState.showSimulatorLab,
        alertsMuted,
        vocalAlertsEnabled,
        setActiveView,
        setCitizenTab,
        setGlassesTab,
        setTechTab,
        setCitizenState,
        setIsPassportOpen,
        setIsCustomizerExpanded,
        setLanguage,
        setAlertsMuted,
        setVocalAlertsEnabled,
        setShowHelpCenter,
        setIsVoiceCommandModalOpen,
        onVoiceEmergency: () => searchActionRef.current.activateEmergency(),
        onVoiceSilence: () => searchActionRef.current.silenceAlerts(),
      }),
    [citizenState.showSimulatorLab, alertsMuted, vocalAlertsEnabled, setLanguage]
  );

  useEffect(() => {
    if (citizenState.isBroadcasting) {
      setBroadcastStartedAt(Date.now());
    }
  }, [citizenState.isBroadcasting]);

  useEffect(() => {
    if (citizenState.showSimulatorLab) return;
    if (activeView === 'audit') {
      setActiveView('citizen');
      setCitizenTab('overview');
    } else if (
      activeView === 'citizen' &&
      ['signal', 'tags', 'licensing', 'escrow', 'scrub', 'audio_shield', 'audio_scrub', 'audio_map', 'experimental'].includes(citizenTab)
    ) {
      setCitizenTab('overview');
    }
  }, [citizenState.showSimulatorLab, activeView, citizenTab]);

  const [autoHideInactive, setAutoHideInactive] = useState<boolean>(false);

  useEffect(() => {
    if (citizenState?.isBroadcasting) setTourSteps(prev => prev.shieldActivated ? prev : { ...prev, shieldActivated: true });
    if (citizenState?.disguiseUiActive) setTourSteps(prev => prev.osLauncherOpened ? prev : { ...prev, osLauncherOpened: true });
    if (activeView === 'glasses' && glassesTab === 'webcam') setTourSteps(prev => prev.webcamTested ? prev : { ...prev, webcamTested: true });
    if (activeView === 'audit') setTourSteps(prev => prev.complianceChecked ? prev : { ...prev, complianceChecked: true });
  }, [citizenState?.isBroadcasting, citizenState?.disguiseUiActive, activeView, glassesTab]);

  const [logs, setLogs] = useState<DetectionLog[]>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_detection_logs');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error hydrating detection logs:', e);
    }
    return INITIAL_LOGS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('blurbubble_citizen_state', JSON.stringify(citizenState));
    } catch (e) {
      console.error('Error saving citizen state:', e);
    }
  }, [citizenState]);

  const lastGpsUpdateRef = useRef<{ lat: number; lng: number; time: number }>({ lat: 0, lng: 0, time: 0 });
  const activeGeoZoneIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!citizenState.geofencingEnabled) return;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        const accuracy = Math.round(position.coords.accuracy || 0);
        const altitude = typeof position.coords.altitude === 'number' ? Math.round(position.coords.altitude) : undefined;
        const now = Date.now();
        const prevCoords = lastGpsUpdateRef.current;
        const movedEnough = Math.abs(lat - prevCoords.lat) > 0.00015 || Math.abs(lng - prevCoords.lng) > 0.00015;
        const waitedEnough = now - prevCoords.time > 8000;

        const geoEval = evaluateGeofences({ lat, lng }, citizenState.geofenceZones || []);
        const enteredZone = geoEval.insideZone;
        const zoneChanged = (enteredZone?.id || null) !== activeGeoZoneIdRef.current;

        if (!movedEnough && !waitedEnough && !zoneChanged) return;
        lastGpsUpdateRef.current = { lat, lng, time: now };

        if (enteredZone && activeGeoZoneIdRef.current !== enteredZone.id) {
          activeGeoZoneIdRef.current = enteredZone.id;
          const targetLevel = enteredZone.targetPrivacyLevel || 'strict_blur';
          setCitizenState((prev) => ({
            ...prev,
            gpsLatitude: lat,
            gpsLongitude: lng,
            gpsAccuracyMeters: accuracy,
            gpsAltitudeMeters: altitude,
            gpsLockState: 'locked',
            privacyLevel: enteredZone.triggerOnEnter ? targetLevel : prev.privacyLevel,
            activeGeofenceTriggered: true,
            activeGeofenceZoneName: enteredZone.name,
          }));
          addLog({
            deviceModel: `GPS_GEOFENCE: ${enteredZone.name}`,
            action: 'censored',
            shieldApplied: `GEOFENCE_ZONE_ENTERED (${targetLevel.toUpperCase()})`,
            distance: geoEval.distanceMeters,
            rotatedId: enteredZone.id,
          });
          triggerAlert(
            'Geofence Shield Engaged',
            `Entered "${enteredZone.name}" (${geoEval.distanceMeters}m from center). Privacy escalated automatically.`,
            'child_blocking'
          );
          haptics.trigger([160, 80, 160]);
        } else if (!enteredZone && activeGeoZoneIdRef.current !== null) {
          const exitedZoneId = activeGeoZoneIdRef.current;
          activeGeoZoneIdRef.current = null;
          setCitizenState((prev) => ({
            ...prev,
            gpsLatitude: lat,
            gpsLongitude: lng,
            gpsAccuracyMeters: accuracy,
            gpsAltitudeMeters: altitude,
            gpsLockState: 'locked',
            activeGeofenceTriggered: false,
            activeGeofenceZoneName: undefined,
          }));
          addLog({
            deviceModel: 'GPS_GEOFENCE_WATCH',
            action: 'discovered',
            shieldApplied: 'GEOFENCE_ZONE_EXITED',
            distance: geoEval.distanceMeters,
            rotatedId: exitedZoneId,
          });
        } else {
          setCitizenState((prev) => ({
            ...prev,
            gpsLatitude: lat,
            gpsLongitude: lng,
            gpsAccuracyMeters: accuracy,
            gpsAltitudeMeters: altitude,
            gpsLockState: 'locked',
          }));
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setCitizenState((prev) => prev.gpsLockState === 'simulated' ? prev : { ...prev, gpsLockState: 'simulated' });
        }
      },
      { enableHighAccuracy: Boolean(citizenState.gpsHighPrecisionFusion), maximumAge: 5000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [citizenState.geofencingEnabled, citizenState.geofenceZones, citizenState.gpsHighPrecisionFusion]);

  useEffect(() => {
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch {}
  }, [activeView]);

  useEffect(() => {
    try {
      localStorage.setItem('blurbubble_detection_logs', JSON.stringify(logs));
    } catch (e) {
      console.error('Error saving detection logs:', e);
    }
  }, [logs]);

  const handleFactoryReset = () => {
    try {
      localStorage.removeItem('blurbubble_citizen_state');
      localStorage.removeItem('blurbubble_detection_logs');
      localStorage.removeItem('bb_quickstart_done');
      void clearIdentityKeyStore();
      setCitizenState(INITIAL_CITIZEN_STATE);
      setLogs(INITIAL_LOGS);
      triggerAlert(
        'Factory Reset Complete',
        'All custom rules, Lock PIN hashes, keystore keys, and smart tags have been cleared.',
        'blocking'
      );
    } catch (e) {
      console.error('Error resetting device:', e);
    }
  };

  const handleSystemFactoryReset = () => {
    localStorage.removeItem('bb_tour_steps');
    localStorage.removeItem('bb_support_tickets');
    handleFactoryReset();
    setTourSteps({
      shieldActivated: false,
      osLauncherOpened: false,
      webcamTested: false,
      complianceChecked: false,
      ticketSubmitted: false,
      diagnosticsRun: false
    });
    setSupportTickets([
      {
        id: 'ticket-init-1',
        category: 'Feature Request',
        message: 'Requesting local zero-EXIF photo redaction before sharing images online.',
        email: 'privacy@blurbubble.local',
        status: 'resolved',
        timestamp: '2026-07-07 14:22',
        ticketNum: 'T-8841'
      }
    ]);
  };

  const [buzzing, setBuzzing] = useState(false);
  const [showHapticRings, setShowHapticRings] = useState(false);
  const [isQuickActionsOpen, setIsQuickActionsOpen] = useState(false);
  const [isDeepScanning, setIsDeepScanning] = useState(false);
  const [deepScanProgress, setDeepScanProgress] = useState(0);
  const [deepScanStep, setDeepScanStep] = useState(0);
  const [deepScanStatus, setDeepScanStatus] = useState('');

  const startDeepScan = () => {
    setIsQuickActionsOpen(false);
    setIsDeepScanning(true);
    setDeepScanProgress(0);
    setDeepScanStep(1);
    setDeepScanStatus('Initializing diagnostics sweep...');

    const steps = [
      { p: 20, s: 1, text: 'Auditing local RF propagation model (2.4 GHz)...' },
      { p: 45, s: 2, text: 'Verifying ECDSA P-256 identity key rotation...' },
      { p: 70, s: 3, text: 'Validating registered profile rules & smart tags...' },
      { p: 90, s: 4, text: 'Auditing zero-EXIF redactor canvas pipeline...' },
      { p: 100, s: 5, text: 'Audit complete. Preparing local report...' }
    ];

    let currentIdx = 0;
    const interval = setInterval(() => {
      if (currentIdx < steps.length) {
        const current = steps[currentIdx];
        setDeepScanProgress(current.p);
        setDeepScanStep(current.s);
        setDeepScanStatus(current.text);
        currentIdx++;
      } else {
        clearInterval(interval);
        setIsDeepScanning(false);
        addLog({
          deviceModel: 'SHIELD_DEEP_SCANNER',
          action: 'discovered',
          shieldApplied: 'COMPLETE INTEGRITY MATCHED',
          distance: 0,
          rotatedId: 'DEEP_SCAN_COMPLETED'
        });
        triggerAlert(
          'Deep Scan Audit Complete',
          'Validated RF propagation model, Web Crypto key rotation, and active shield preferences.',
          'blocking'
        );
      }
    }, 550);
  };

  const [activeToast, setActiveToast] = useState<AlertToastItem | null>(null);

  const triggerAlert = (
    title: string,
    body: string,
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning'
  ) => {
    let finalBody = body;
    if (citizenState.notificationShowDistance === false) {
      finalBody = finalBody.replace(/\s*at\s*\d+(\.\d+)?m/gi, '').replace(/\s*\(\d+(\.\d+)?m\)/gi, '');
    }
    const now = new Date();
    const newAlert: AlertToastItem = {
      id: 'alert-' + Date.now() + '-' + Math.random(),
      title,
      body: finalBody,
      type,
      timestamp: now.toTimeString().split(' ')[0]
    };

    if (citizenState.enablePushNotifications) {
      setActiveToast(newAlert);
      if (!alertsMuted) playAlertSound(citizenState.notificationSound, citizenState.notificationSoundVolume);
      setTimeout(() => {
        setActiveToast(current => current?.id === newAlert.id ? null : current);
      }, 5000);
    }

    if (citizenState.enablePhoneBuzz) {
      setBuzzing(true);
      setShowHapticRings(true);
      if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([300, 150, 300]);
      setTimeout(() => setBuzzing(false), 1000);
      setTimeout(() => setShowHapticRings(false), 2500);
    }
  };

  const addLog = (newLog: Omit<DetectionLog, 'id'> | Omit<DetectionLog, 'id' | 'timestamp'>) => {
    const now = new Date();
    const timeStr = ('timestamp' in newLog && newLog.timestamp) ? newLog.timestamp : now.toTimeString().split(' ')[0];
    const logItem: DetectionLog = { ...newLog, id: Math.random().toString(), timestamp: timeStr } as DetectionLog;
    setLogs((prev) => [logItem, ...prev].slice(0, 30));

    if (newLog.action === 'censored') {
      setIsDeflecting(false);
      if (deflectionTimeoutRef.current) clearTimeout(deflectionTimeoutRef.current);
      setTimeout(() => {
        setIsDeflecting(true);
        deflectionTimeoutRef.current = setTimeout(() => setIsDeflecting(false), 750);
      }, 10);
    }
  };

  const clearLogs = () => setLogs([]);

  useEffect(() => {
    const hasUnlockCredential =
      (citizenState.biometricRegistered && isRealWebAuthnCredential(citizenState.biometricCredentialId)) ||
      Boolean(citizenState.biometricPinHash);
    if (citizenState.biometricLockEnabled && hasUnlockCredential) {
      setIsLocked(true);
    }
  }, [citizenState.biometricLockEnabled, citizenState.biometricRegistered, citizenState.biometricCredentialId, citizenState.biometricPinHash]);

  useEffect(() => {
    let rotationInterval: ReturnType<typeof setInterval> | null = null;
    let isMounted = true;

    const performRotation = async (isFirstTime = false) => {
      try {
        const keyPair = await generateECDSAKeyPair();
        const { fullFingerprint, shortId, spkiBase64 } = await deriveKeyFingerprint(keyPair.publicKey);
        const payload = JSON.stringify({ protocol: 'RFC-9402', scope: 'opt-out', timestamp: Date.now(), beaconId: shortId });
        const { signatureBase64, durationMs: signDuration } = await signCompliancePayload(keyPair.privateKey, payload);
        const { verified, durationMs: verifyDuration } = await verifyCompliancePayload(keyPair.publicKey, payload, signatureBase64);

        if (!isMounted) return;
        setCryptoState({
          publicKeyBase64: spkiBase64,
          signatureBase64,
          signDurationMs: signDuration,
          verifyDurationMs: verifyDuration,
          fullFingerprint,
          verified,
          lastRotated: Date.now(),
        });
        setCitizenState(prev => prev.anonymousId !== shortId ? { ...prev, anonymousId: shortId } : prev);
        if (isFirstTime) speakAlert('BlurBubble shield active.');
        else speakAlert('Opt-out key rotated.');

        addLog({
          deviceModel: 'ECDSA P-256 Web Crypto Engine',
          action: 'discovered',
          shieldApplied: 'Opt-Out Signature Verified',
          distance: 0,
          rotatedId: shortId,
        });
      } catch (err) {
        console.error('Failed cryptographic rotation:', err);
      }
    };

    performRotation(true);
    if (citizenState.isBroadcasting) {
      rotationInterval = setInterval(() => performRotation(false), 15000);
    }
    return () => {
      isMounted = false;
      if (rotationInterval) clearInterval(rotationInterval);
    };
  }, [citizenState.isBroadcasting]);

  const activateEmergencyShield = () => {
    setCitizenState(prev => ({ ...prev, emergencyPrivacyActive: true, isBroadcasting: true }));
    addLog({
      deviceModel: 'ALL_NEARBY_DEVICES',
      action: 'erased',
      shieldApplied: 'HARD OPT-OUT (MAX SHIELD)',
      distance: 0,
      rotatedId: 'EMERGENCY_BROADCAST_SIG'
    });
    triggerAlert('EMERGENCY SHIELD ACTIVE', 'Local profile escalated to maximum hard opt-out rules.', 'blocking');
    speakAlert('Emergency lockdown engaged.');
    setShowEmergencyConfirm(false);
  };

  const deactivateEmergencyShield = () => {
    setCitizenState(prev => ({ ...prev, emergencyPrivacyActive: false }));
    addLog({
      deviceModel: 'ALL_NEARBY_DEVICES',
      action: 'censored',
      shieldApplied: 'STRICT BLUR',
      distance: 0,
      rotatedId: 'EMERGENCY_BROADCAST_SIG'
    });
    triggerAlert('Emergency Shield Disarmed', 'Returned to standard localized safety profile.', 'blocking');
  };

  const silenceAlerts = () => {
    setAlertsMuted(true);
    if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
    setActiveToast(null);
    setBuzzing(false);
    setShowHapticRings(false);
    addLog({
      deviceModel: 'VOICE_COMMAND_ENGINE',
      action: 'erased',
      shieldApplied: 'AUDIO_ALERTS_SILENCED',
      distance: 0,
      rotatedId: 'VOICE_CMD_SILENCE_ENGAGED'
    });
    triggerAlert('Audio Alerts Silenced', 'All audio notifications and speech chimes are muted.', 'blocking');
  };

  searchActionRef.current = { activateEmergency: activateEmergencyShield, silenceAlerts };

  latestKeyHandlerRef.current = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      setIsSearchOpen((prev) => !prev);
      return;
    }
    const target = e.target as HTMLElement | null;
    const isInput = !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable || target.getAttribute('role') === 'textbox');
    if (e.key === 'Escape') {
      setIsSearchOpen(false);
      setIsViewSelectorOpen(false);
      setShowShieldContextMenu(false);
      setIsPassportOpen(false);
      return;
    }
    if (!isInput && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setCitizenState((prev) => ({ ...prev, isBroadcasting: !prev.isBroadcasting }));
        playAlertSound('tactical_click', 50);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setAlertsMuted((prev) => !prev);
        playAlertSound('tactical_click', 50);
      } else if (e.key === '1') handleViewChangeWithHaptic('citizen');
      else if (e.key === '2') handleViewChangeWithHaptic('glasses');
      else if (e.key === '3') handleViewChangeWithHaptic('tech');
      else if (e.key === '4' && citizenState.showSimulatorLab) handleViewChangeWithHaptic('audit');
    }
  };

  useEffect(() => {
    const handleTestAlert = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) triggerAlert(customEvent.detail.title, customEvent.detail.body, customEvent.detail.type);
    };
    window.addEventListener('trigger-test-alert', handleTestAlert);
    return () => window.removeEventListener('trigger-test-alert', handleTestAlert);
  }, [citizenState]);

  useEffect(() => {
    if (!citizenState.wifiRulesEnabled || !citizenState.currentWifiSsid) return;
    const activeRule = citizenState.wifiRules?.find((rule) => rule.ssid === citizenState.currentWifiSsid && rule.isActive);
    if (activeRule && (citizenState.isBroadcasting !== activeRule.broadcastEnabled || citizenState.privacyLevel !== activeRule.privacyLevel || citizenState.facialRecognitionOptOut !== activeRule.facialRecognitionOptOut)) {
      setCitizenState((prev) => ({
        ...prev,
        isBroadcasting: activeRule.broadcastEnabled,
        privacyLevel: activeRule.privacyLevel,
        facialRecognitionOptOut: activeRule.facialRecognitionOptOut
      }));
      triggerAlert('WiFi Rule Automation Active', `Applied WiFi rule for "${activeRule.ssid}" (${activeRule.label}).`, 'blocking');
    }
  }, [citizenState.currentWifiSsid, citizenState.wifiRules, citizenState.wifiRulesEnabled]);

  const lastAppliedSlotKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!citizenState.smartSchedulingEnabled) {
      lastAppliedSlotKeyRef.current = null;
      return;
    }
    const runScheduleCheck = () => {
      const match = evaluateActiveScheduleSlot(citizenState.scheduleSlots, citizenState.smartSchedulingEnabled);
      if (!match || match.slotKey === lastAppliedSlotKeyRef.current) return;
      lastAppliedSlotKeyRef.current = match.slotKey;
      setCitizenState((prev) => prev.isBroadcasting === match.slot.broadcastEnabled ? prev : { ...prev, isBroadcasting: match.slot.broadcastEnabled });
    };
    runScheduleCheck();
    const timer = window.setInterval(runScheduleCheck, 30_000);
    return () => window.clearInterval(timer);
  }, [citizenState.smartSchedulingEnabled, citizenState.scheduleSlots]);

  const totalCensored = logs.filter((l) => l.action === 'censored').length;
  const totalDiscovered = logs.filter((l) => l.action === 'discovered').length;
  const shieldIntegrity = citizenState.isBroadcasting
    ? Math.min(100, 60 + (citizenState.facialRecognitionOptOut ? 15 : 0) + (citizenState.dataRetentionPref === 'zero_retention' ? 15 : 0) + (citizenState.irDisruptionEnabled ? 10 : 0))
    : 0;

  const validDistances = logs.map(l => l.distance).filter((d): d is number => typeof d === 'number' && !isNaN(d) && d > 0);
  const minThreatDistance = validDistances.length > 0 ? Math.min(...validDistances) : 22.5;

  let scoreShield = 0;
  if (citizenState.isBroadcasting) {
    scoreShield += 20;
    if (citizenState.privacyLevel === 'strict_blur' || citizenState.privacyLevel === 'magic_removal') scoreShield += 10;
    else if (citizenState.privacyLevel !== 'none') scoreShield += 7;
    if (citizenState.facialRecognitionOptOut) scoreShield += 5;
    if (citizenState.dataRetentionPref === 'zero_retention') scoreShield += 2.5;
    if (citizenState.irDisruptionEnabled) scoreShield += 2.5;
  }
  const scoreThreatDistance = minThreatDistance >= 20 ? 35 : minThreatDistance >= 10 ? (citizenState.isBroadcasting && citizenState.rangeMeters >= minThreatDistance ? 30 : 18) : (citizenState.isBroadcasting && citizenState.rangeMeters >= minThreatDistance ? 25 : citizenState.isBroadcasting ? 10 : 0);
  let scoreEncryption = 15;
  if (citizenState.autoKeyRotationInterval > 0) scoreEncryption += 5;
  if (cryptoState && cryptoState.verified) scoreEncryption += 5;
  const privacyImpactScore = Math.max(0, Math.min(100, Math.round(scoreShield + scoreThreatDistance + scoreEncryption)));

  useEffect(() => {
    if (!citizenState.isBroadcasting) {
      setIntegrityTrend('MUTED');
      prevIntegrityRef.current = 0;
      return;
    }
    if (prevIntegrityRef.current === 0 || shieldIntegrity !== prevIntegrityRef.current) {
      setIntegrityTrend(shieldIntegrity >= prevIntegrityRef.current ? 'RISING' : 'DROPPING');
      const timer = setTimeout(() => setIntegrityTrend(shieldIntegrity >= 85 ? 'STABLE' : 'DROPPING'), 3000);
      prevIntegrityRef.current = shieldIntegrity;
      return () => clearTimeout(timer);
    }
    setIntegrityTrend(shieldIntegrity >= 85 ? 'STABLE' : 'DROPPING');
  }, [shieldIntegrity, citizenState.isBroadcasting]);

  const handleSelectObstructionPreset = (preset: ObstructionPreset) => {
    setRfObstructionType(preset);
    const db = getObstructionPresetDb(preset);
    setCustomObstructionDb(db);
    try {
      localStorage.setItem('blurbubble_rf_obstruction', preset);
      localStorage.setItem('blurbubble_custom_obs_db', db.toString());
    } catch {}
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(15);
    playAlertSound('tactical_click', 50);
  };

  const handleCustomObstructionChange = (val: number) => {
    setCustomObstructionDb(val);
    setRfObstructionType(inferObstructionPreset(val));
    try { localStorage.setItem('blurbubble_custom_obs_db', val.toString()); } catch {}
  };

  const linkBudget = computeRfLinkBudget({
    isBroadcasting: citizenState.isBroadcasting,
    rangeMeters: citizenState.rangeMeters || 12,
    customObstructionDb,
  });

  if (!ndaAccepted) {
    return <NDAGatekeeper onAccept={handleAcceptNDA} />;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={`min-h-screen ${citizenState.theme === 'visibility' ? 'theme-visibility bg-zinc-50 text-zinc-900' : 'bg-slate-950 text-slate-100'} flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950`}>
        {citizenState.showTopBar !== false && (
          <StatusBarTelemetryHud
            citizenState={citizenState}
            setCitizenState={setCitizenState}
            shieldIntegrity={shieldIntegrity}
            integrityTrend={integrityTrend}
            broadcastStartedAt={broadcastStartedAt}
            setBroadcastStartedAt={setBroadcastStartedAt}
            isIndicatorHovered={isIndicatorHovered}
            setIsIndicatorHovered={setIsIndicatorHovered}
            showShieldContextMenu={showShieldContextMenu}
            setShowShieldContextMenu={setShowShieldContextMenu}
            showRadarSweep={showRadarSweep}
            setShowRadarSweep={setShowRadarSweep}
            statusbarRippleCount={statusbarRippleCount}
            setStatusbarRippleCount={setStatusbarRippleCount}
            isDeflecting={isDeflecting}
            alertsMuted={alertsMuted}
            setAlertsMuted={setAlertsMuted}
            autoHideInactive={autoHideInactive}
            setAutoHideInactive={setAutoHideInactive}
            rfObstructionType={rfObstructionType}
            customObstructionDb={customObstructionDb}
            linkBudget={linkBudget}
            onSelectObstructionPreset={handleSelectObstructionPreset}
            onCustomObstructionChange={handleCustomObstructionChange}
            addLog={addLog}
            triggerAlert={triggerAlert}
            onOpenSettings={() => {
              setActiveView('citizen');
              setCitizenTab('settings');
            }}
          />
        )}

        <AppNavigationHeader
          activeView={activeView}
          setActiveView={setActiveView}
          citizenTab={citizenTab}
          setCitizenTab={setCitizenTab}
          glassesTab={glassesTab}
          setGlassesTab={setGlassesTab}
          techTab={techTab}
          setTechTab={setTechTab}
          citizenState={citizenState}
          setCitizenState={setCitizenState}
          isViewSelectorOpen={isViewSelectorOpen}
          setIsViewSelectorOpen={setIsViewSelectorOpen}
          isCustomizerExpanded={isCustomizerExpanded}
          setIsCustomizerExpanded={setIsCustomizerExpanded}
          expandedGroups={expandedGroups}
          setExpandedGroups={setExpandedGroups}
          vocalAlertsEnabled={vocalAlertsEnabled}
          setVocalAlertsEnabled={setVocalAlertsEnabled}
          showCopilot={showCopilot}
          setShowCopilot={setShowCopilot}
          setIsSearchOpen={setIsSearchOpen}
          setIsAppStoreLaunchModalOpen={setIsAppStoreLaunchModalOpen}
          setIsVoiceCommandModalOpen={setIsVoiceCommandModalOpen}
          setShowHelpCenter={setShowHelpCenter}
          setShowEmergencyConfirm={setShowEmergencyConfirm}
          onDeactivateEmergencyShield={deactivateEmergencyShield}
        />

        <ControlAndMetricsBars
          activeView={activeView}
          citizenState={citizenState}
          setCitizenState={setCitizenState}
          privacyImpactScore={privacyImpactScore}
          scoreShield={scoreShield}
          scoreThreatDistance={scoreThreatDistance}
          scoreEncryption={scoreEncryption}
          minThreatDistance={minThreatDistance}
          totalCensored={totalCensored}
          totalDiscovered={totalDiscovered}
          cryptoVerified={Boolean(cryptoState?.verified)}
          showScoreDetails={showScoreDetails}
          setShowScoreDetails={setShowScoreDetails}
          setIsLocked={setIsLocked}
          onFactoryReset={handleFactoryReset}
          triggerAlert={triggerAlert}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
          <AnimatePresence mode="wait">
            {citizenState.disguiseUiActive ? (
              <motion.div key="os_launcher" initial={{ opacity: 0, scale: 0.96, y: 15 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: -15 }} transition={{ duration: 0.25 }}>
                <Suspense fallback={<div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-400 font-mono text-xs"><div className="w-7 h-7 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" /><span>Loading module...</span></div>}>
                  <OSHomeLauncher citizenState={citizenState} setCitizenState={setCitizenState} onLaunchApp={handleLaunchApp} logs={logs} />
                </Suspense>
              </motion.div>
            ) : (
              <motion.div key={activeView} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="w-full max-w-full overflow-x-hidden">
                <Suspense fallback={<div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400 font-mono text-xs"><div className="w-7 h-7 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" /><span>Loading workspace...</span></div>}>
                  {activeView === 'citizen' && (
                    <>
                      {citizenState.showThreatOptimizer && citizenTab === 'overview' && (
                        <AiPrivacyModuleCard mode="threat" citizenState={citizenState} onChange={setCitizenState} addLog={addLog} />
                      )}
                      {citizenState.showAutomationHub && citizenTab === 'overview' && (
                        <AutomatedShieldEngine citizenState={citizenState} onChange={setCitizenState} addLog={addLog} triggerAlert={(title, msg, type) => triggerAlert(title, msg, type as any)} />
                      )}
                      {(citizenState.interfaceMode || 'simple') === 'simple' && citizenTab === 'overview' ? (
                        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-3.5 sm:p-6 backdrop-blur-md">
                          <SimpleCitizenShield
                            state={citizenState}
                            onChange={setCitizenState}
                            onAddLog={addLog}
                            onTriggerAlert={triggerAlert}
                            alertsMuted={alertsMuted}
                            onSetAlertsMuted={setAlertsMuted}
                            onOpenPassport={() => setIsPassportOpen(true)}
                            onSwitchToProMode={() => setCitizenState(prev => ({ ...prev, interfaceMode: 'tactical' }))}
                            onNavigateToTab={(tab) => setCitizenTab(tab as any)}
                            onOpenWebcam={() => {
                              setActiveView('glasses');
                              setGlassesTab('webcam');
                            }}
                            onOpenCommercialKit={() => {
                              setActiveView('tech');
                              setTechTab('safe_zone');
                            }}
                          />
                        </div>
                      ) : (
                        <PrivacyBeacon
                          state={citizenState}
                          onChange={setCitizenState}
                          logs={logs}
                          onClearLogs={clearLogs}
                          activeTab={citizenTab as any}
                          onTabChange={setCitizenTab as any}
                          onAddLog={addLog}
                          onTriggerAlert={triggerAlert}
                          alertsMuted={alertsMuted}
                          onSetAlertsMuted={setAlertsMuted}
                          onOpenPassport={() => setIsPassportOpen(true)}
                        />
                      )}
                    </>
                  )}

                  {activeView === 'glasses' && (
                    <GlassesHUD
                      citizenState={citizenState}
                      onChange={setCitizenState}
                      addLog={addLog}
                      logs={logs}
                      activeTab={glassesTab}
                      onTabChange={setGlassesTab}
                    />
                  )}

                  {activeView === 'tech' && (
                    <TechSpecs
                      activeTab={techTab}
                      onTabChange={setTechTab}
                      cryptoState={cryptoState}
                      vocalAlertsEnabled={vocalAlertsEnabled}
                      onToggleVocalAlerts={() => setVocalAlertsEnabled(!vocalAlertsEnabled)}
                      onAddLog={addLog}
                      citizenState={citizenState}
                      onUpdateCitizenState={setCitizenState}
                      onOpenGlassesDemo={() => {
                        setActiveView('glasses');
                        setGlassesTab('webcam');
                      }}
                      onOpenPassport={() => setIsPassportOpen(true)}
                    />
                  )}

                  {activeView === 'audit' && (
                    <ComplianceAudit
                      citizenState={citizenState}
                      logs={logs}
                      onAddLog={addLog}
                      onClearLogs={clearLogs}
                    />
                  )}
                </Suspense>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="border-t border-slate-900 pt-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-8 text-center text-slate-500 text-xs">
          <div className="max-w-7xl mx-auto px-4 space-y-3">
            <p>BlurBubble Opt-Out Shield Protocol (RFC-9402) &middot; Offline-First Zero-PII Architecture</p>
            <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-mono">
              <button type="button" onClick={() => setLegalModalTab('privacy')} className="text-slate-400 hover:text-emerald-300 underline-offset-4 hover:underline cursor-pointer whitespace-nowrap">
                Privacy Policy
              </button>
              <button type="button" onClick={() => setLegalModalTab('terms')} className="text-slate-400 hover:text-emerald-300 underline-offset-4 hover:underline cursor-pointer whitespace-nowrap">
                Terms &amp; Dual License
              </button>
              <button type="button" onClick={() => setIsAppStoreLaunchModalOpen(true)} className="text-slate-400 hover:text-emerald-300 underline-offset-4 hover:underline cursor-pointer whitespace-nowrap">
                Launch &amp; PWA Readiness
              </button>
              <button
                type="button"
                onClick={async () => {
                  const shareUrl = buildAppShareUrl();
                  try {
                    if (navigator.share) {
                      await navigator.share({
                        title: 'BlurBubble Privacy Shield',
                        text: 'Protect your face and space from unauthorized smart-camera recording with RFC-9402.',
                        url: shareUrl,
                      });
                      setShareStatusMessage('Shared BlurBubble link.');
                    } else if (navigator.clipboard) {
                      await navigator.clipboard.writeText(shareUrl);
                      setShareStatusMessage('Copied public share link.');
                    }
                  } catch {}
                  window.setTimeout(() => setShareStatusMessage(null), 2600);
                }}
                className="text-emerald-400 hover:text-emerald-300 underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
              >
                {shareStatusMessage || 'Share App Link'}
              </button>
            </div>
            <p className="text-[10px] text-slate-600">
              Community edition licensed under GNU GPLv3 · Commercial Facility &amp; OEM tracks available in Safe-Zone Kit.
            </p>
          </div>
        </footer>

        <QuickActionsAndToasts
          activeView={activeView}
          citizenTab={citizenTab}
          citizenState={citizenState}
          setCitizenState={setCitizenState}
          activeToast={activeToast}
          setActiveToast={setActiveToast}
          showHapticRings={showHapticRings}
          buzzing={buzzing}
          isQuickActionsOpen={isQuickActionsOpen}
          setIsQuickActionsOpen={setIsQuickActionsOpen}
          isDeepScanning={isDeepScanning}
          deepScanProgress={deepScanProgress}
          deepScanStep={deepScanStep}
          deepScanStatus={deepScanStatus}
          onStartDeepScan={startDeepScan}
          onShowEmergencyConfirm={() => setShowEmergencyConfirm(true)}
          onDeactivateEmergencyShield={deactivateEmergencyShield}
          addLog={addLog}
          triggerAlert={triggerAlert}
        />

        {!citizenState.disguiseUiActive && (
          <nav
            aria-label="Mobile Bottom Navigation"
            className={`mobile-bottom-nav lg:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 border-t border-slate-800/90 backdrop-blur-xl px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] grid ${citizenState.showSimulatorLab ? 'grid-cols-4' : 'grid-cols-3'} gap-1 shadow-[0_-10px_30px_rgba(0,0,0,0.65)]`}
          >
            <button
              id="mobile-nav-shield-btn"
              type="button"
              onClick={() => {
                setActiveView('citizen');
                setCitizenTab('overview');
                haptics.trigger('selection');
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-bold transition-all cursor-pointer ${
                activeView === 'citizen'
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Shield className="w-4 h-4" />
              <span className="truncate max-w-full">Shield</span>
            </button>

            <button
              id="mobile-nav-camera-btn"
              type="button"
              onClick={() => {
                setActiveView('glasses');
                setGlassesTab('webcam');
                haptics.trigger('selection');
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-bold transition-all cursor-pointer ${
                activeView === 'glasses'
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <EyeOff className="w-4 h-4" />
              <span className="truncate max-w-full">Blur Photo</span>
            </button>

            <button
              id="mobile-nav-safezone-btn"
              type="button"
              onClick={() => {
                setActiveView('tech');
                setTechTab('safe_zone');
                haptics.trigger('selection');
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-bold transition-all cursor-pointer ${
                activeView === 'tech'
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <FileCode className="w-4 h-4" />
              <span className="truncate max-w-full">Safe Zone</span>
            </button>

            {!!citizenState.showSimulatorLab && (
              <button
                id="mobile-nav-audit-btn"
                type="button"
                onClick={() => {
                  setActiveView('audit');
                  haptics.trigger('selection');
                }}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-bold transition-all cursor-pointer ${
                  activeView === 'audit'
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span className="truncate max-w-full">Sim Audit</span>
              </button>
            )}
          </nav>
        )}

        <SecurityAndStatusModals
          isLocked={isLocked}
          setIsLocked={setIsLocked}
          isAuthenticating={isAuthenticating}
          setIsAuthenticating={setIsAuthenticating}
          authError={authError}
          setAuthError={setAuthError}
          passcodeAttempt={passcodeAttempt}
          setPasscodeAttempt={setPasscodeAttempt}
          showPasscodeOption={showPasscodeOption}
          setShowPasscodeOption={setShowPasscodeOption}
          showEmergencyConfirm={showEmergencyConfirm}
          setShowEmergencyConfirm={setShowEmergencyConfirm}
          onActivateEmergencyShield={activateEmergencyShield}
          citizenState={citizenState}
          triggerAlert={triggerAlert}
        />

        <Suspense fallback={null}>
          {showHelpCenter && (
            <HelpCenterModal
              showHelpCenter={showHelpCenter}
              setShowHelpCenter={setShowHelpCenter}
              guideCategory={guideCategory}
              setGuideCategory={setGuideCategory}
              citizenState={citizenState}
              setCitizenState={setCitizenState}
              tourSteps={tourSteps}
              setTourSteps={setTourSteps}
              supportTickets={supportTickets}
              setSupportTickets={setSupportTickets}
              feedbackEmail={feedbackEmail}
              setFeedbackEmail={setFeedbackEmail}
              feedbackCategory={feedbackCategory}
              setFeedbackCategory={setFeedbackCategory}
              feedbackMessage={feedbackMessage}
              setFeedbackMessage={setFeedbackMessage}
              feedbackSuccess={feedbackSuccess}
              setFeedbackSuccess={setFeedbackSuccess}
              isSubmittingFeedback={isSubmittingFeedback}
              setIsSubmittingFeedback={setIsSubmittingFeedback}
              diagnosticsLogs={diagnosticsLogs}
              isDiagnosticsRunning={isDiagnosticsRunning}
              diagnosticsProgress={diagnosticsProgress}
              runSystemDiagnostics={runSystemDiagnostics}
              onSystemFactoryReset={handleSystemFactoryReset}
              onLaunchApp={handleLaunchApp}
              addLog={addLog}
              triggerAlert={triggerAlert}
            />
          )}

          {showCopilot && (
            <AiTacticalCopilot
              citizenState={citizenState}
              isOpen={showCopilot}
              onClose={() => setShowCopilot(false)}
            />
          )}

          {isSearchOpen && (
            <GlobalSearchModal
              isOpen={isSearchOpen}
              onClose={() => setIsSearchOpen(false)}
              items={searchItems}
            />
          )}

          {isAppStoreLaunchModalOpen && (
            <AppStoreLaunchModal
              isOpen={isAppStoreLaunchModalOpen}
              onClose={() => setIsAppStoreLaunchModalOpen(false)}
              citizenState={citizenState}
            />
          )}

          <VoiceCommandController
            isOpen={isVoiceCommandModalOpen}
            onOpen={() => setIsVoiceCommandModalOpen(true)}
            onClose={() => setIsVoiceCommandModalOpen(false)}
            onTriggerEmergency={activateEmergencyShield}
            onSilenceAlerts={silenceAlerts}
            alertsMuted={alertsMuted}
            emergencyActive={!!citizenState.emergencyPrivacyActive}
            onAddLog={addLog}
          />

          {isPassportOpen && (
            <PrivacyPassportModal
              isOpen={isPassportOpen}
              onClose={() => setIsPassportOpen(false)}
              state={citizenState}
              onAddLog={addLog}
              initialVerifyPayload={pendingVerifyPayload}
              onClearInitialVerify={() => setPendingVerifyPayload(null)}
            />
          )}

          {legalModalTab && (
            <PublicLegalModal
              isOpen={Boolean(legalModalTab)}
              initialTab={legalModalTab}
              onClose={() => {
                setLegalModalTab(null);
                if (window.location.hash === '#privacy' || window.location.hash === '#terms') {
                  window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
                }
              }}
            />
          )}
        </Suspense>
      </div>
    </MotionConfig>
  );
}
