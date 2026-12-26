import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AppFooterAndMobileNav } from './components/app/AppFooterAndMobileNav';
import { AppNavigationHeader } from './components/app/AppNavigationHeader';
import { ControlAndMetricsBars } from './components/app/ControlAndMetricsBars';
import { AlertToastItem, QuickActionsAndToasts } from './components/app/QuickActionsAndToasts';
import { StatusBarTelemetryHud } from './components/app/StatusBarTelemetryHud';
import SimpleCitizenShield from './components/SimpleCitizenShield';
import { OfflineIndicator } from './components/PWAInstallButton';
import { INITIAL_CITIZEN_STATE, INITIAL_LOGS } from './data/appInitialState';
import { useAppAutomation } from './hooks/useAppAutomation';
import { useAppDiagnosticsAndSupport } from './hooks/useAppDiagnosticsAndSupport';
import { useAppUrlRouting } from './hooks/useAppUrlRouting';
import { isRealWebAuthnCredential } from './lib/appLockCrypto';
import { playAlertSound } from './lib/audioAlerts';
import { haptics } from './lib/haptics';
import { clearIdentityKeyStore } from './lib/identityKeyStore';
import { AVATAR_CHILD_GUARD, AVATAR_CITIZEN_PRIMARY } from './lib/offlineAvatars';
import { isCitizenTab, isGlassesTab, isTechTab } from './data/appViewGroups';
import { AppView, CitizenState, CitizenTabId, DetectionLog, FaceRecord, GlassesTabId, TechTabId } from './types';

const NDAGatekeeper = lazy(() => import('./components/NDAGatekeeper'));
const PrivacyBeacon = lazy(() => import('./components/PrivacyBeacon'));
const GlassesHUD = lazy(() => import('./components/GlassesHUD'));
const TechSpecs = lazy(() => import('./components/TechSpecs'));
const OSHomeLauncher = lazy(() => import('./components/OSHomeLauncher'));
const PrivacyPassportModal = lazy(() => import('./components/PrivacyPassportModal'));
const PublicLegalModal = lazy(() => import('./components/PublicLegalModal'));
const HelpCenterModal = lazy(() => import('./components/app/HelpCenterModal'));
const SecurityAndStatusModals = lazy(() =>
  import('./components/app/SecurityAndStatusModals').then(m => ({ default: m.SecurityAndStatusModals }))
);
const LazySearchOverlay = lazy(() => import('./components/app/LazySearchOverlay'));
const AppStoreLaunchModal = lazy(() => import('./components/AppStoreLaunchModal').then(m => ({ default: m.AppStoreLaunchModal })));
const VoiceCommandController = lazy(() => import('./components/VoiceCommandController').then(m => ({ default: m.VoiceCommandController })));
const AiPrivacyModuleCard = lazy(() => import('./components/AiPrivacyModuleCard').then(m => ({ default: m.AiPrivacyModuleCard })));
const AutomatedShieldEngine = lazy(() => import('./components/AutomatedShieldEngine').then(m => ({ default: m.AutomatedShieldEngine })));
const AiTacticalCopilot = lazy(() => import('./components/AiTacticalCopilot').then(m => ({ default: m.AiTacticalCopilot })));

export default function App() {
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
  const [activeView, setActiveView] = useState<AppView>('citizen');
  const [citizenTab, setCitizenTab] = useState<CitizenTabId>('overview');
  const [glassesTab, setGlassesTab] = useState<GlassesTabId>('webcam');
  const [techTab, setTechTab] = useState<TechTabId>('safe_zone');
  const [showHelpCenter, setShowHelpCenter] = useState<boolean>(false);
  const [guideCategory, setGuideCategory] = useState<'intro' | 'shield' | 'hud' | 'audit' | 'faq' | 'tour' | 'support'>('intro');
  const [showRadarSweep, setShowRadarSweep] = useState(false);
  const [isIndicatorHovered, setIsIndicatorHovered] = useState(false);
  const [showShieldContextMenu, setShowShieldContextMenu] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);
  const [showCopilot, setShowCopilot] = useState(false);
  const [isAppStoreLaunchModalOpen, setIsAppStoreLaunchModalOpen] = useState(false);
  const [isVoiceCommandModalOpen, setIsVoiceCommandModalOpen] = useState(false);
  const [hasMountedVoiceController, setHasMountedVoiceController] = useState(false);
  const [isPassportOpen, setIsPassportOpen] = useState(false);
  const [pendingVerifyPayload, setPendingVerifyPayload] = useState<string | null>(null);
  const [legalModalTab, setLegalModalTab] = useState<'privacy' | 'terms' | null>(null);
  const [shareStatusMessage, setShareStatusMessage] = useState<string | null>(null);
  const [statusbarRippleCount, setStatusbarRippleCount] = useState(0);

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
  const [alertsMuted, setAlertsMuted] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_alerts_muted');
      return saved !== null ? Boolean(JSON.parse(saved)) : true;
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



  const [isViewSelectorOpen, setIsViewSelectorOpen] = useState(false);
  const [isCustomizerExpanded, setIsCustomizerExpanded] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    beacon: true,
    glasses: true,
    tech: false,
    audit: false
  });
  const [broadcastStartedAt, setBroadcastStartedAt] = useState<number>(() => Date.now());
  const [vocalAlertsEnabled, setVocalAlertsEnabled] = useState<boolean>(false);

  useEffect(() => {
    if (isVoiceCommandModalOpen) {
      setHasMountedVoiceController(true);
    }
  }, [isVoiceCommandModalOpen]);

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
          ? parsed.registeredFaces.map((face: Partial<FaceRecord>, idx: number) => ({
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

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isLight = citizenState.theme === 'visibility';
    document.documentElement.classList.toggle('dark', !isLight);
    document.body.classList.toggle('bg-zinc-50', isLight);
    document.body.classList.toggle('text-zinc-900', isLight);
    document.body.classList.toggle('bg-slate-950', !isLight);
    document.body.classList.toggle('text-slate-100', !isLight);
  }, [citizenState.theme]);

  const searchActionRef = useRef<{ activateEmergency: () => void; silenceAlerts: () => void }>({
    activateEmergency: () => {},
    silenceAlerts: () => {}
  });

  const HAPTIC_PATTERNS: Record<'citizen' | 'glasses' | 'tech', number[]> = {
    citizen: [25, 40, 25],
    glasses: [12, 15, 12, 15, 12],
    tech: [35, 20, 15],
  };

  const handleViewChangeWithHaptic = (newView: AppView) => {
    if (newView === activeView) return;
    setActiveView(newView);
    const pattern = HAPTIC_PATTERNS[newView] || [25];
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(pattern); } catch {}
    }
    haptics.trigger(pattern);
  };

  const handleLaunchApp = (view: AppView, tab?: string) => {
    handleViewChangeWithHaptic(view);
    if (tab) {
      if (view === 'citizen' && isCitizenTab(tab)) setCitizenTab(tab);
      else if (view === 'glasses' && isGlassesTab(tab)) setGlassesTab(tab);
      else if (view === 'tech' && isTechTab(tab)) setTechTab(tab);
    }
    setCitizenState(prev => ({ ...prev, disguiseUiActive: false }));
  };

  useEffect(() => {
    if (citizenState.isBroadcasting) {
      setBroadcastStartedAt(Date.now());
    }
  }, [citizenState.isBroadcasting]);

  useEffect(() => {
    if (citizenState.showSimulatorLab) return;
    if (
      activeView === 'citizen' &&
      citizenTab === 'audio_shield'
    ) {
      setCitizenTab('overview');
    }
  }, [citizenState.showSimulatorLab, activeView, citizenTab]);

  const [autoHideInactive, setAutoHideInactive] = useState<boolean>(false);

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
    handleFactoryReset();
    resetSupportAndTour();
  };

  const [buzzing, setBuzzing] = useState(false);
  const [showHapticRings, setShowHapticRings] = useState(false);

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

  const {
    tourSteps,
    setTourSteps,
    supportTickets,
    setSupportTickets,
    feedbackEmail,
    setFeedbackEmail,
    feedbackCategory,
    setFeedbackCategory,
    feedbackMessage,
    setFeedbackMessage,
    feedbackSuccess,
    setFeedbackSuccess,
    isSubmittingFeedback,
    setIsSubmittingFeedback,
    diagnosticsLogs,
    isDiagnosticsRunning,
    diagnosticsProgress,
    runSystemDiagnostics,
    isDeepScanning,
    deepScanProgress,
    deepScanStep,
    deepScanStatus,
    resetSupportAndTour,
  } = useAppDiagnosticsAndSupport({
    addLog,
    triggerAlert,
    onCloseQuickActions: () => {},
  });

  useEffect(() => {
    if (citizenState?.isBroadcasting) setTourSteps((prev) => (prev.shieldActivated ? prev : { ...prev, shieldActivated: true }));
    if (citizenState?.disguiseUiActive) setTourSteps((prev) => (prev.osLauncherOpened ? prev : { ...prev, osLauncherOpened: true }));
    if (activeView === 'glasses' && glassesTab === 'webcam') setTourSteps((prev) => (prev.webcamTested ? prev : { ...prev, webcamTested: true }));
  }, [citizenState?.isBroadcasting, citizenState?.disguiseUiActive, activeView, glassesTab, setTourSteps]);

  const {
    rfObstructionType,
    customObstructionDb,
    linkBudget,
    handleSelectObstructionPreset,
    handleCustomObstructionChange,
  } = useAppUrlRouting({
    isBroadcasting: citizenState.isBroadcasting,
    rangeMeters: citizenState.rangeMeters || 12,
    setActiveView,
    setGlassesTab,
    setTechTab,
    setCitizenState,
    setNdaAccepted,
    setPendingVerifyPayload,
    setIsPassportOpen,
    setLegalModalTab,
  });

  useEffect(() => {
    const hasUnlockCredential =
      (citizenState.biometricRegistered && isRealWebAuthnCredential(citizenState.biometricCredentialId)) ||
      Boolean(citizenState.biometricPinHash);
    if (citizenState.biometricLockEnabled && hasUnlockCredential) {
      setIsLocked(true);
    }
  }, [citizenState.biometricLockEnabled, citizenState.biometricRegistered, citizenState.biometricCredentialId, citizenState.biometricPinHash]);

  const { cryptoState } = useAppAutomation({
    citizenState,
    setCitizenState,
    addLog,
    triggerAlert,
    speakAlert,
  });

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
  if ((citizenState.autoKeyRotationInterval ?? 0) > 0) scoreEncryption += 5;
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



  if (!ndaAccepted) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
        <NDAGatekeeper onAccept={handleAcceptNDA} />
      </Suspense>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={`min-h-screen ${citizenState.theme === 'visibility' ? 'theme-visibility bg-zinc-50 text-zinc-900' : 'bg-slate-950 text-slate-100'} flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950`}>
        {gmpQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}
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
          setIsVoiceCommandModalOpen={setIsVoiceCommandModalOpen}
          setShowHelpCenter={setShowHelpCenter}
          setShowEmergencyConfirm={setShowEmergencyConfirm}
          onDeactivateEmergencyShield={deactivateEmergencyShield}
          onOpenPassport={() => setIsPassportOpen(true)}
          onTriggerEmergencyCloak={() => {
            setCitizenState(prev => ({
              ...prev,
              isBroadcasting: true,
              rangeMeters: 50,
              privacyLevel: 'magic_removal',
              ultrasonicMicSaturationEnabled: true,
              acousticWatermarkingEnabled: true,
              irDisruptionEnabled: true,
              emergencyPrivacyActive: true,
            }));
            haptics.trigger('heavy');
            addLog({
              deviceModel: 'EMERGENCY_PANIC_CLOAK',
              action: 'censored',
              shieldApplied: 'FULL_CLOAK_ENGAGED_MAX_DEFENSE',
              distance: 0,
              rotatedId: 'BB-CLOAK-MAX-50M',
            });
            triggerAlert('Emergency Ghost Cloak Active', 'Broadcast escalated to 50m maximum privacy shielding.', 'blocking');
          }}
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
              <motion.div key={activeView} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="w-full max-w-full overflow-x-clip">
                <Suspense fallback={<div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400 font-mono text-xs"><div className="w-7 h-7 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" /><span>Loading workspace...</span></div>}>
                  {activeView === 'citizen' && (
                    <>
                      {citizenState.showThreatOptimizer && citizenTab === 'overview' && (
                        <AiPrivacyModuleCard mode="threat" citizenState={citizenState} onChange={setCitizenState} addLog={addLog} />
                      )}
                      {citizenState.showAutomationHub && citizenTab === 'overview' && (
                        <AutomatedShieldEngine
                          citizenState={citizenState}
                          onChange={setCitizenState}
                          addLog={addLog}
                          triggerAlert={(title, msg, type) => {
                            const mappedType = type === 'critical' ? 'battery_warning' : type === 'info' ? 'video_deleted' : 'blocking';
                            triggerAlert(title, msg, mappedType);
                          }}
                        />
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
                            onOpenPassport={() => {
                              setCitizenState(prev => ({
                                ...prev,
                                onboardingStepsCompleted: { ...prev.onboardingStepsCompleted, passport: true },
                              }));
                              setIsPassportOpen(true);
                            }}
                            onSwitchToProMode={() => setCitizenState(prev => ({ ...prev, interfaceMode: 'tactical' }))}
                            onNavigateToTab={(tab) => { if (isCitizenTab(tab)) setCitizenTab(tab); }}
                            onOpenWebcam={() => {
                              setCitizenState(prev => ({
                                ...prev,
                                onboardingStepsCompleted: { ...prev.onboardingStepsCompleted, blur: true },
                              }));
                              setActiveView('glasses');
                              setGlassesTab('webcam');
                            }}
                            onOpenCommercialKit={() => {
                              setCitizenState(prev => ({
                                ...prev,
                                onboardingStepsCompleted: { ...prev.onboardingStepsCompleted, safeZone: true },
                              }));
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
                          activeTab={citizenTab}
                          onTabChange={setCitizenTab}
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
                </Suspense>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <QuickActionsAndToasts
          citizenState={citizenState}
          activeToast={activeToast}
          setActiveToast={setActiveToast}
          showHapticRings={showHapticRings}
          buzzing={buzzing}
          isDeepScanning={isDeepScanning}
          deepScanProgress={deepScanProgress}
          deepScanStep={deepScanStep}
          deepScanStatus={deepScanStatus}
        />

        <AppFooterAndMobileNav
          activeView={activeView}
          disguiseUiActive={Boolean(citizenState.disguiseUiActive)}
          shareStatusMessage={shareStatusMessage}
          setShareStatusMessage={setShareStatusMessage}
          setLegalModalTab={setLegalModalTab}
          setIsAppStoreLaunchModalOpen={setIsAppStoreLaunchModalOpen}
          setActiveView={setActiveView}
          setCitizenTab={setCitizenTab}
          setGlassesTab={setGlassesTab}
          setTechTab={setTechTab}
        />

        {(isLocked || showEmergencyConfirm) && (
          <Suspense fallback={null}>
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
          </Suspense>
        )}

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
            <LazySearchOverlay
              isOpen={isSearchOpen}
              onClose={() => setIsSearchOpen(false)}
              showSimulatorLab={!!citizenState.showSimulatorLab}
              alertsMuted={alertsMuted}
              vocalAlertsEnabled={vocalAlertsEnabled}
              setActiveView={setActiveView}
              setCitizenTab={setCitizenTab}
              setGlassesTab={setGlassesTab}
              setTechTab={setTechTab}
              setCitizenState={setCitizenState}
              setIsPassportOpen={setIsPassportOpen}
              setIsViewSelectorOpen={setIsViewSelectorOpen}
              setIsCustomizerExpanded={setIsCustomizerExpanded}
              setAlertsMuted={setAlertsMuted}
              setVocalAlertsEnabled={setVocalAlertsEnabled}
              setShowHelpCenter={setShowHelpCenter}
              setIsVoiceCommandModalOpen={setIsVoiceCommandModalOpen}
              onVoiceEmergency={() => searchActionRef.current.activateEmergency()}
              onVoiceSilence={() => searchActionRef.current.silenceAlerts()}
            />
          )}

          {isAppStoreLaunchModalOpen && (
            <AppStoreLaunchModal
              isOpen={isAppStoreLaunchModalOpen}
              onClose={() => setIsAppStoreLaunchModalOpen(false)}
              citizenState={citizenState}
            />
          )}

          {(isVoiceCommandModalOpen || hasMountedVoiceController) && (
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
          )}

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
        <OfflineIndicator />
      </div>
    </MotionConfig>
  );
}
