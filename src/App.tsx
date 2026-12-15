import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { haptics } from './lib/haptics';
import { 
  Shield, 
  Eye, 
  Settings, 
  FileCode, 
  Activity, 
  Radio, 
  Layers, 
  Lock, 
  User, 
  HelpCircle,
  EyeOff,
  Sparkles,
  RefreshCw,
  Sparkle,
  ShieldAlert,
  Bell,
  BellRing,
  Wifi,
  Smartphone,
  MessageSquare,
  CheckCircle2,
  Sun,
  Moon,
  Award,
  Cpu,
  Fingerprint,
  FileText,
  BookOpen,
  Check,
  Smile,
  Camera,
  ChevronDown,
  ChevronUp,
  Battery,
  BatteryWarning,
  Home,
  Map,
  Volume2,
  VolumeX,
  Clock,
  RotateCcw,
  History,
  Grid3X3,
  Target,
  Zap,
  Bot,
  X,
  Search,
  Globe,
  Calculator,
  Key,
  Rocket,
  Antenna,
  Sliders,
  Gauge,
  Mic,
  MicOff,
  LayoutGrid,
  Building2
} from 'lucide-react';
import type { SearchItem } from './components/GlobalSearchModal';
import { CitizenState, DetectionLog, PrivacyLevel } from './types';
import appLogo from './assets/images/app_logo.webp';
import SimpleCitizenShield from './components/SimpleCitizenShield';
import NDAGatekeeper from './components/NDAGatekeeper';
import RadarSweepOverlay from './components/RadarSweepOverlay';
import { LiveStatusClock } from './components/LiveStatusClock';
import { ShieldUptimeTimer } from './components/ShieldUptimeTimer';
import { useI18n, languageNames, Language } from './lib/i18n';
import { generateECDSAKeyPair, deriveKeyFingerprint, signCompliancePayload, verifyCompliancePayload } from './lib/privacyCrypto';
import { clearIdentityKeyStore } from './lib/identityKeyStore';
import { decodeCredentialIdToBuffer, isRealWebAuthnCredential, verifyAppLockPin } from './lib/appLockCrypto';
import { evaluateGeofences } from './utils/geofence';
import { AVATAR_CITIZEN_PRIMARY, AVATAR_CHILD_GUARD } from './lib/offlineAvatars';
import { evaluateActiveScheduleSlot } from './lib/scheduleRules';
import { buildAppShareUrl, decodeVerifyParamToEnvelopeJson } from './lib/qrDeepLink';

const PrivacyBeacon = lazy(() => import('./components/PrivacyBeacon'));
const GlassesHUD = lazy(() => import('./components/GlassesHUD'));
const TechSpecs = lazy(() => import('./components/TechSpecs'));
const ComplianceAudit = lazy(() => import('./components/ComplianceAudit'));
const OSHomeLauncher = lazy(() => import('./components/OSHomeLauncher'));
const PrivacyPassportModal = lazy(() => import('./components/PrivacyPassportModal'));
const PublicLegalModal = lazy(() => import('./components/PublicLegalModal'));
const GlobalSearchModal = lazy(() => import('./components/GlobalSearchModal').then(m => ({ default: m.GlobalSearchModal })));
const AppStoreLaunchModal = lazy(() => import('./components/AppStoreLaunchModal').then(m => ({ default: m.AppStoreLaunchModal })));
const VoiceCommandController = lazy(() => import('./components/VoiceCommandController').then(m => ({ default: m.VoiceCommandController })));
const AiThreatOptimizer = lazy(() => import('./components/AiThreatOptimizer').then(m => ({ default: m.AiThreatOptimizer })));
const AutomatedShieldEngine = lazy(() => import('./components/AutomatedShieldEngine').then(m => ({ default: m.AutomatedShieldEngine })));
const AiTacticalCopilot = lazy(() => import('./components/AiTacticalCopilot').then(m => ({ default: m.AiTacticalCopilot })));


const INITIAL_CITIZEN_STATE: CitizenState = {
  isBroadcasting: true,
  privacyLevel: 'strict_blur',
  rangeMeters: 12,
  anonymousId: 'A8F90C12E345D8B6',
  facialRecognitionOptOut: true,
  showWarpGrid: false,
  autoCalibrate: true,
  showDepthHeatmap: true,
  dataRetentionPref: 'zero_retention',
  registeredEntities: [
    {
      id: 'ent-1',
      name: 'My iPhone 16 Pro (Active Beacon)',
      type: 'phone',
      isActive: true,
      privacyLevel: 'strict_blur',
      batteryPercent: 88,
      acousticWatermarkingEnabled: true,
      ultrasonicMicSaturationEnabled: true,
      vocalScramblerEnabled: true
    },
    {
      id: 'ent-2',
      name: "Lily's Backpack (Child Smart Tag)",
      type: 'smart_tag',
      isActive: true,
      privacyLevel: 'magic_removal',
      batteryPercent: 94,
      acousticWatermarkingEnabled: true,
      ultrasonicMicSaturationEnabled: false,
      vocalScramblerEnabled: false
    },
    {
      id: 'ent-3',
      name: "School Jacket (Smart Fob)",
      type: 'key_fob',
      isActive: false,
      privacyLevel: 'pixelate',
      batteryPercent: 41,
      acousticWatermarkingEnabled: false,
      ultrasonicMicSaturationEnabled: false,
      vocalScramblerEnabled: false
    },
    {
      id: 'ent-4',
      name: "Leo's Keychain (Apple AirTag)",
      type: 'airtag',
      isActive: true,
      privacyLevel: 'strict_blur',
      batteryPercent: 92,
      acousticWatermarkingEnabled: true,
      ultrasonicMicSaturationEnabled: false,
      vocalScramblerEnabled: true
    },
    {
      id: 'ent-5',
      name: "Dog Collar (Galaxy SmartTag)",
      type: 'galaxy_tag',
      isActive: true,
      privacyLevel: 'emoji',
      batteryPercent: 79,
      acousticWatermarkingEnabled: false,
      ultrasonicMicSaturationEnabled: true,
      vocalScramblerEnabled: false
    }
  ],
  registeredFaces: [
    {
      id: 'face-1',
      name: 'Paul (Myself)',
      photoUrl: AVATAR_CITIZEN_PRIMARY,
      isRegistered: true,
      confidenceScore: 0.98
    },
    {
      id: 'face-2',
      name: 'Lily (My Child)',
      photoUrl: AVATAR_CHILD_GUARD,
      isRegistered: true,
      confidenceScore: 0.95
    }
  ],
  socialProfile: {
    username: '@paul_stuart',
    bio: 'AR Creator & Privacy Advocate. Building tools for an elegant digital future.',
    interests: ['AI Tech', 'Privacy', 'Hiking'],
    link: '#'
  },
  enablePhoneBuzz: true,
  enablePushNotifications: true,
  enableLowBatteryNotifications: true,
  lowBatteryThreshold: 20,
  notifyOnChildEngaged: true,
  notifyOnVideoFound: true,
  notifyOnVideoDeleted: true,
  notificationSound: 'sonar_chime',
  notificationMinDistance: 15,
  notificationShowDistance: true,
  notificationShowModel: true,
  notificationSoundVolume: 80,
  irDisruptionEnabled: true,
  lidarInterferenceEnabled: true,
  antiLipReadingEnabled: true,
  acousticWatermarkingEnabled: true,
  ultrasonicMicSaturationEnabled: true,
  vocalScramblerEnabled: true,
  targetedShieldingEnabled: true,
  targetedSoundAngle: 45,
  targetedPeripheralConnected: false,
  targetedSoundIntensity: 75,
  theme: 'stealth',
  hapticIntensity: 'medium',
  disguiseUiActive: false,
  disguiseType: 'transit_route',
  smartSchedulingEnabled: true,
  scheduleSlots: [
    {
      id: 'slot-1',
      label: 'Work (Low Threat)',
      startTime: '09:00',
      endTime: '17:00',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      broadcastEnabled: false,
      icon: 'briefcase',
      isActive: true
    },
    {
      id: 'slot-2',
      label: 'School Run (High Threat)',
      startTime: '07:30',
      endTime: '09:00',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      broadcastEnabled: true,
      icon: 'baby',
      isActive: true
    },
    {
      id: 'slot-3',
      label: 'Night Out (Social Shield)',
      startTime: '19:00',
      endTime: '23:59',
      days: ['Fri', 'Sat'],
      broadcastEnabled: true,
      icon: 'beer',
      isActive: true
    }
  ],
  hardwareLicenses: [
    {
      id: 'lic-1',
      deviceName: 'BlurBubble Pocket Beacon v2',
      serialNumber: 'BB-BEACON-88219-X',
      status: 'active',
      purchaseDate: '2026-01-15',
      expirationDate: '2027-01-15',
      decryptedPubKey: 'ecc-secp256k1:04a9f3cf197c36b8e3a290bc9837107c',
      rfComplianceCert: 'FCC ID: 2A8R9-BBV2',
      certType: 'FCC',
      authorityName: 'Federal Communications Commission',
      lastVerified: '2026-06-15',
      maxRFPowerDb: 10,
      frequencyRangeMhz: '2402 - 2480 MHz',
      laboratory: 'Bay Area Compliance Laboratories Corp.'
    },
    {
      id: 'lic-2',
      deviceName: 'BlurBubble Smart Tag Collar (Collar v1)',
      serialNumber: 'BB-COLLAR-11920-A',
      status: 'active',
      purchaseDate: '2026-03-22',
      expirationDate: '2027-03-22',
      decryptedPubKey: 'ecc-secp256k1:04b1e5aa827d09c2f6d0f55c82bd243a',
      rfComplianceCert: 'FCC ID: 2A8R9-BBC1',
      certType: 'FCC',
      authorityName: 'Federal Communications Commission',
      lastVerified: '2026-06-20',
      maxRFPowerDb: 8,
      frequencyRangeMhz: '2402 - 2480 MHz',
      laboratory: 'Bay Area Compliance Laboratories Corp.'
    }
  ],
  wifiRulesEnabled: true,
  currentWifiSsid: '',
  wifiRules: [
    {
      id: 'wifi-1',
      ssid: 'Starbucks_Guest_WiFi',
      label: 'Local Coffee Shop',
      privacyLevel: 'strict_blur',
      broadcastEnabled: true,
      facialRecognitionOptOut: true,
      isActive: true
    },
    {
      id: 'wifi-2',
      ssid: 'HQ_Corporate_Secure',
      label: 'Corporate Office',
      privacyLevel: 'magic_removal',
      broadcastEnabled: false,
      facialRecognitionOptOut: true,
      isActive: true
    },
    {
      id: 'wifi-3',
      ssid: 'Transit_Terminal_Free',
      label: 'Municipal Transit Station',
      privacyLevel: 'black_bar',
      broadcastEnabled: true,
      facialRecognitionOptOut: true,
      isActive: true
    }
  ],
  biometricLockEnabled: false,
  biometricRegistered: false,
  geofencingEnabled: true,
  preferredMapProvider: 'google',
  activeGeofenceTriggered: false,
  geofenceZones: [
    {
      id: 'geo-sf-financial',
      name: 'San Francisco Financial District (CCTV Dense Ring)',
      lat: 37.7897,
      lng: -122.4014,
      radiusMeters: 250,
      isActive: true,
      targetPrivacyLevel: 'strict_blur',
      triggerOnEnter: true,
      category: 'high_surveillance',
      description: 'High-density Ring & automated license plate reader (ALPR) surveillance perimeter'
    },
    {
      id: 'geo-civic-center',
      name: 'Municipal Civic Center Biometric Grid',
      lat: 37.7793,
      lng: -122.4192,
      radiusMeters: 200,
      isActive: true,
      targetPrivacyLevel: 'strict_blur',
      triggerOnEnter: true,
      category: 'government',
      description: 'Public facial recognition and smart camera scanning corridor'
    },
    {
      id: 'geo-sfo-terminal',
      name: 'International Airport Checkpoint',
      lat: 37.6213,
      lng: -122.3790,
      radiusMeters: 350,
      isActive: true,
      targetPrivacyLevel: 'strict_blur',
      triggerOnEnter: true,
      category: 'government',
      description: 'TSA/Customs facial recognition biometric validation zone'
    },
    {
      id: 'geo-apple-park',
      name: 'Cupertino Tech Campus Prototype Perimeter',
      lat: 37.3349,
      lng: -122.0090,
      radiusMeters: 300,
      isActive: true,
      targetPrivacyLevel: 'strict_blur',
      triggerOnEnter: true,
      category: 'corporate',
      description: 'Unannounced hardware prototype testing & recording zone'
    }
  ],
  governanceHierarchy: ['lockdown', 'strict_rules', 'perimeter_shields', 'allow_list', 'wifi_triggers', 'smart_schedules'],
  totalLockdownMode: false,
  hierarchyRulesEnabled: true,
  showMetricsBar: false,
  showControlBar: false,
  showAuditLogs: false,
  showEmergencyButton: false,
  showGuideButton: false,
  showCopilotButton: false,
  showTopBar: true,
  showSignalHistory: false,
  showThreatOptimizer: false,
  showAutomationHub: false,
  showVoiceCommandsBar: true,
  voiceCommandsEnabled: true,
  autoKeyRotationInterval: 15,
  autoThreatScanInterval: 0,
  autoAcousticTakedowns: true,
  autoPowerSaverThrottling: true,
  showPrivacyImpactScore: false,
  showBatteryWidget: false,
  showSignalMap: false,
  intelligentBatteryOptimization: true,
  adversarialPoisoning: true,
  decoyPersonaBroadcast: false,
  rfc9402SocialBlock: true,
  regulatoryCeaseAndDesist: true,
  mobileCamsBlock: true,
  cctvBlock: true,
  smartHomeExclusion: true,
  aerialDroneDisruption: false,
  gptBotExclusion: true,
  googleExtendedBlock: true,
  anthropicBlock: true,
  commonCrawlOptOut: true,
  dataBrokersSweep: true,
  thermalPulseEnabled: true,
  retroScramblerEnabled: true,
  lidarMeshFloodEnabled: true,
  wifi7MacOptOutEnabled: true,
  auracastSquelchEnabled: true,
  uwbDistanceScramblerEnabled: true,
  euAiActShieldEnabled: true,
  bipaDeletionEnabled: true,
  rfc9402ComplianceEnabled: true
};

const INITIAL_LOGS: DetectionLog[] = [
  {
    id: 'log-1',
    timestamp: '15:42:10',
    deviceModel: 'Meta Glasses v4 (Beta)',
    action: 'censored',
    shieldApplied: 'STRICT BLUR',
    distance: 5.4,
    rotatedId: 'A8F90C12E345D8B6',
  },
  {
    id: 'log-2',
    timestamp: '15:39:45',
    deviceModel: 'Apple Vision Wear v2',
    action: 'censored',
    shieldApplied: 'STRICT BLUR',
    distance: 12.1,
    rotatedId: 'A8F90C12E345D8B6',
  }
];

const VIEW_GROUPS = [
  {
    id: 'beacon',
    label: 'My Privacy Shield Controls',
    icon: '🛡️',
    options: [
      // 1. My Personal Shield (defense)
      { value: 'citizen:overview', label: 'Main Dashboard', icon: '📊', desc: 'Your general status, signal charts, and widget layout' },
      { value: 'citizen:signal', label: 'Shield Broadcast Range', icon: '📡', desc: 'Pick how far your Stop Recording signal can reach' },
      { value: 'citizen:settings', label: 'Alerts & Sound Settings', icon: '⚙️', desc: 'Change sounds, pocket buzz alerts, and notifications' },
      { value: 'citizen:faces', label: 'My Blurred Faces', icon: '👤', desc: 'Add photos of your face so smart cameras blur them' },
      { value: 'citizen:tags', label: 'Protected Toys & Bags', icon: '🎒', desc: 'Add virtual tags to blur items like backpacks' },
      { value: 'citizen:wifi', label: 'Home WiFi Rules', icon: '📶', desc: 'Turn shield on/off automatically when you join home WiFi' },

      // 2. When to Block (rules)
      { value: 'citizen:perimeter', label: 'Safe School Zones', icon: '📍', desc: 'Pick safe places on a map where recording is blocked' },
      { value: 'citizen:hierarchy', label: 'What Rule Wins?', icon: '⚖️', desc: 'Sort your safety rules so the app knows which to follow first' },
      { value: 'citizen:biometric', label: 'Lock My App', icon: '🔒', desc: 'Use your finger scan or code to keep others out' },

      // 3. My Connected Gear (hardware)
      { value: 'citizen:pairing', label: 'Pair My Badge', icon: '🔌', desc: 'Link physical keychains or pocket buttons' },
      { value: 'citizen:licensing', label: 'Safety Badges & Checks', icon: '📋', desc: 'Official certificates showing our safety lab tests' },
      { value: 'citizen:retention', label: 'Clean Out My History', icon: '💾', desc: 'Decide when the app automatically wipes old records' },
      { value: 'citizen:escrow', label: 'Warrant Overrides', icon: '🔑', desc: 'See keys that can turn off the shield in emergency cases' },

      // 4. Safe & Legal Rules (compliance)
      { value: 'citizen:legal', label: 'Safety Quiz', icon: '📖', desc: 'A fun quick test to learn how privacy laws protect you' },
      { value: 'citizen:scrub', label: 'Request Blur Online', icon: '🎬', desc: 'Request to blur your face on public video databases' }
    ]
  },
  {
    id: 'glasses',
    label: 'Test Cameras & Glasses',
    icon: '🕶️',
    options: [
      { value: 'glasses:scanner', label: 'Local Devices Finder', icon: '📡', desc: 'Scan for nearby active signals and tracking gear' },
      { value: 'glasses:webcam', label: 'Your Live Camera View', icon: '📷', desc: 'See how your screen blurs faces in real-time' },
      { value: 'glasses:heatmap', label: 'Privacy Map & Heat', icon: '🗺️', desc: 'See where cameras are around you' },
      { value: 'glasses:street', label: 'Virtual Walk Sandbox', icon: '🚶', desc: 'See how glasses automatically blur street bystanders' },
    ]
  },
  {
    id: 'audit',
    label: 'Official Safety Proof',
    icon: '🔍',
    options: [
      { value: 'audit:main', label: 'Live Shield Safe-Check', icon: '🔍', desc: 'Check if your shield is working and officially safe' },
    ]
  },
  {
    id: 'tech',
    label: 'Tech, Hardware & Guides',
    icon: '📖',
    options: [
      { value: 'tech:hardware', label: 'Tech & Hardware Specs & RF Lab', icon: '⚡', desc: 'Hardware specs, BLE transceiver, RF spectrum analyzer & vocal scrambler' },
      { value: 'tech:sdk_code', label: 'Tech & Guides: SDK & Developer Code', icon: '💻', desc: 'Open-source code, mobile SDK integration & ESP32 C++ firmware' },
      { value: 'tech:oem', label: 'BigTech & OEM Compliance SDK', icon: '🔌', desc: 'Hardware protocols & OS integration templates for Apple, Google, Meta, DJI' },
      { value: 'tech:portal', label: 'SDK Portal & B2B Sandbox', icon: '🌐', desc: 'Developer API keys, webhook simulators & B2B test sandbox' },
      { value: 'tech:pitch', label: 'Tech & Pitch Deck Presentation', icon: '🚀', desc: 'Investment pitch deck, grants, forum scout & startup roadmap' },
      { value: 'tech:timeline', label: 'R&D Roadmap & Tech Architecture', icon: '🛡️', desc: 'A technical timeline of privacy architecture & milestones' },
      { value: 'tech:crypto', label: 'ECC-256 Web Crypto Shield Vault', icon: '🔑', desc: 'Inspect real-time browser ECDSA public keys & signature rotators' },
      { value: 'tech:safe_zone', label: 'Safe Zone & Commercial Launch Kit', icon: '🏢', desc: 'Generate signed QR doorway placards, hardware estimates & guest notices' },
    ]
  }
];

export default function App() {
  const { language, setLanguage, t } = useI18n();
  const [ndaAccepted, setNdaAccepted] = useState(() => {
    try {
      const saved = localStorage.getItem('bb_nda_accepted');
      return saved === 'false' ? false : true;
    } catch (e) {
      return true;
    }
  });

  const handleAcceptNDA = (user: { name: string; email: string; organization: string }) => {
    try {
      localStorage.setItem('bb_nda_accepted', 'true');
      localStorage.setItem('bb_nda_user', JSON.stringify(user));
    } catch (e) {}
    setNdaAccepted(true);
  };

  const [isLangSelectorOpen, setIsLangSelectorOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeView, setActiveView] = useState<'citizen' | 'glasses' | 'tech' | 'audit'>('citizen');
  const [citizenTab, setCitizenTab] = useState<'overview' | 'settings' | 'signal' | 'tags' | 'faces' | 'scrub' | 'perimeter' | 'retention' | 'escrow' | 'licensing' | 'legal' | 'pairing' | 'wifi' | 'biometric' | 'hierarchy' | 'targeted' | 'audio_shield' | 'audio_scrub' | 'audio_map' | 'experimental'>('overview');
  const [glassesTab, setGlassesTab] = useState<'webcam' | 'street' | 'scanner' | 'heatmap' | 'audio-lab'>('street');
  const [techTab, setTechTab] = useState<'timeline' | 'sdk_code' | 'pitch' | 'hardware' | 'crypto' | 'oem' | 'portal' | 'safe_zone'>('timeline');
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

  // Handle public deep links (?verify=..., ?tab=safe_zone, #privacy, #terms)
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
      } catch {
        // ignore URL parsing errors
      }
    };

    inspectLocation();
    window.addEventListener('hashchange', inspectLocation);
    return () => window.removeEventListener('hashchange', inspectLocation);
  }, []);

  // RF Link Budget and Obstruction Level state for statusbar-bubble-indicator
  const [rfObstructionType, setRfObstructionType] = useState<'los' | 'pocket' | 'drywall' | 'concrete'>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_rf_obstruction');
      if (saved === 'los' || saved === 'pocket' || saved === 'drywall' || saved === 'concrete') {
        return saved;
      }
    } catch {
      // fallback
    }
    return 'pocket';
  });

  const [customObstructionDb, setCustomObstructionDb] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_custom_obs_db');
      if (saved !== null) {
        const val = parseFloat(saved);
        if (!isNaN(val)) return val;
      }
    } catch {
      // fallback
    }
    return 4.5;
  });

  // Global keyboard shortcut listener backed by latest ref to avoid stale closures
  const latestKeyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      latestKeyHandlerRef.current(e);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Outside click handler to close quick settings context menu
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
    } catch (e) {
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

  // Active deflection animation states
  const [isDeflecting, setIsDeflecting] = useState(false);
  const deflectionTimeoutRef = useRef<any>(null);

  // Interactive Onboarding Tour Checklist States
  const [tourSteps, setTourSteps] = useState(() => {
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
    } catch (e) {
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
    } catch (e) {}
  }, [tourSteps]);

  // Simulated Support tickets state
  const [supportTickets, setSupportTickets] = useState<Array<{
    id: string;
    category: string;
    message: string;
    email: string;
    status: 'open' | 'investigating' | 'resolved';
    timestamp: string;
    ticketNum: string;
  }>>(() => {
    try {
      const saved = localStorage.getItem('bb_support_tickets');
      return saved ? JSON.parse(saved) : [
        {
          id: 'ticket-init-1',
          category: 'Feature Request',
          message: 'Requesting Apple Vision Pro spatial blur integration for high-density environments.',
          email: 'overly.averted@icloud.com',
          status: 'resolved',
          timestamp: '2026-07-07 14:22',
          ticketNum: 'T-8841'
        }
      ];
    } catch (e) {
      return [
        {
          id: 'ticket-init-1',
          category: 'Feature Request',
          message: 'Requesting Apple Vision Pro spatial blur integration for high-density environments.',
          email: 'overly.averted@icloud.com',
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
    } catch (e) {}
  }, [supportTickets]);

  // Support Desk Form States
  const [feedbackEmail, setFeedbackEmail] = useState('overly.averted@icloud.com');
  const [feedbackCategory, setFeedbackCategory] = useState('Feature Request');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  // System Diagnostics States
  const [diagnosticsLogs, setDiagnosticsLogs] = useState<string[]>([]);
  const [isDiagnosticsRunning, setIsDiagnosticsRunning] = useState(false);
  const [diagnosticsProgress, setDiagnosticsProgress] = useState(0);

  const runSystemDiagnostics = () => {
    if (isDiagnosticsRunning) return;
    setIsDiagnosticsRunning(true);
    setDiagnosticsLogs([]);
    setDiagnosticsProgress(0);

    const steps = [
      { msg: '🤖 [SYS] Booting BlurBubble physical transceiver diagnostics...', progress: 15 },
      { msg: '📡 [SYS] Scanning RF spectrum bands 2.40 GHz - 2.48 GHz... [OK]', progress: 30 },
      { msg: '🔑 [SYS] Recalibrating rolling 128-bit ECDH cryptographic key arrays... [SUCCESS]', progress: 50 },
      { msg: '🧠 [SYS] Profiling NPU facial biometric hashing engine... [LATENCY: 4.1ms]', progress: 70 },
      { msg: '📶 [SYS] Syncing SSID whitelist rules (Starbucks_Guest_WiFi, Corporate)... [OK]', progress: 85 },
      { msg: '✅ [SYS] Diagnostics complete. Decibel levels verified. Hardware is 100% HEALTHY.', progress: 100 }
    ];

    steps.forEach((step, index) => {
      setTimeout(() => {
        setDiagnosticsLogs(prev => [...prev, step.msg]);
        setDiagnosticsProgress(step.progress);
        if (index === steps.length - 1) {
          setIsDiagnosticsRunning(false);
          setTourSteps((prev: any) => ({ ...prev, diagnosticsRun: true }));
          addLog({
            deviceModel: 'SYSTEM_HARDWARE_SELF_TEST',
            action: 'censored',
            shieldApplied: 'DIAGNOSTICS_COMPLETED_100_HEALTHY',
            distance: 0,
            rotatedId: 'HEALTHY_TRANSCEIVER_SIG'
          });
        }
      }, (index + 1) * 800);
    });
  };

  const handleSystemFactoryReset = () => {
    localStorage.removeItem('bb_tour_steps');
    localStorage.removeItem('bb_support_tickets');
    setCitizenState(INITIAL_CITIZEN_STATE);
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
        message: 'Requesting Apple Vision Pro spatial blur integration for high-density environments.',
        email: 'overly.averted@icloud.com',
        status: 'resolved',
        timestamp: '2026-07-07 14:22',
        ticketNum: 'T-8841'
      }
    ]);
    clearLogs();
  };

  // Custom View Selector Dropdown States
  const [isViewSelectorOpen, setIsViewSelectorOpen] = useState(false);
  const [isCustomizerExpanded, setIsCustomizerExpanded] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    beacon: false,
    glasses: false,
    tech: false,
    audit: false
  });

  // Track broadcast start timestamp cleanly without 1Hz App re-renders
  const [broadcastStartedAt, setBroadcastStartedAt] = useState<number>(() => Date.now());

  const VIEW_ORDER: Array<'citizen' | 'glasses' | 'tech' | 'audit'> = ['citizen', 'glasses', 'tech', 'audit'];

  const HAPTIC_PATTERNS: Record<'citizen' | 'glasses' | 'tech' | 'audit', number[]> = {
    citizen: [25, 40, 25],          // Transceiver Beacon Dual Pulse
    glasses: [12, 15, 12, 15, 12],   // Camera HUD Triple Shutter
    tech: [35, 20, 15],             // Technical Staccato
    audit: [60]                     // Official Audit Stamp
  };

  const handleViewChangeWithHaptic = (newView: 'citizen' | 'glasses' | 'tech' | 'audit') => {
    if (newView === activeView) return;
    setActiveView(newView);
    
    // Trigger distinct haptic pattern for each tab view
    const pattern = HAPTIC_PATTERNS[newView] || [25];
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch (e) {
        // Fallback catch
      }
    }
    haptics.trigger(pattern);

    addLog({
      deviceModel: 'GESTURE_HAPTIC_NAV',
      action: 'censored',
      shieldApplied: `SWIPE_NAVIGATED_TO_${newView.toUpperCase()}_VIEW`,
      distance: 0,
      rotatedId: `HAPTIC_PATTERN_${newView.toUpperCase()}`
    });
  };

  const handleSwipeDragEnd = (_event: any, info: any) => {
    const threshold = 45;
    const velocityThreshold = 200;
    
    const currentIndex = VIEW_ORDER.indexOf(activeView);
    if (currentIndex === -1) return;

    if (info.offset.x < -threshold || info.velocity.x < -velocityThreshold) {
      // Swiping Left -> Move to Next Tab
      if (currentIndex < VIEW_ORDER.length - 1) {
        handleViewChangeWithHaptic(VIEW_ORDER[currentIndex + 1]);
      }
    } else if (info.offset.x > threshold || info.velocity.x > velocityThreshold) {
      // Swiping Right -> Move to Previous Tab
      if (currentIndex > 0) {
        handleViewChangeWithHaptic(VIEW_ORDER[currentIndex - 1]);
      }
    }
  };

  const handleLaunchApp = (view: 'citizen' | 'glasses' | 'tech' | 'audit', tab?: string) => {
    handleViewChangeWithHaptic(view);
    if (tab) {
      if (view === 'citizen') {
        setCitizenTab(tab as any);
      } else if (view === 'glasses') {
        setGlassesTab(tab as any);
      } else if (view === 'tech') {
        setTechTab(tab as any);
      }
    }
    setCitizenState(prev => ({ ...prev, disguiseUiActive: false }));
  };
  
  // Vocal Assistant Alerts (Web Speech API)
  const [vocalAlertsEnabled, setVocalAlertsEnabled] = useState<boolean>(false);

  // Web Crypto Shield Engine State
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
    } catch (e) {
      console.warn('Speech synthesis failed:', e);
    }
  };

  // Biometric & PIN Lock Screen States
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [passcodeAttempt, setPasscodeAttempt] = useState<string>('');
  const [showPasscodeOption, setShowPasscodeOption] = useState<boolean>(false);
  const [showScoreDetails, setShowScoreDetails] = useState<boolean>(false);
  
  // Citizen state setup with safe localStorage hydration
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

        // Merge to maintain forward-compatible types in case we update structure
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

  const searchActionRef = useRef<{
    activateEmergency: () => void;
    silenceAlerts: () => void;
  }>({
    activateEmergency: () => {},
    silenceAlerts: () => {}
  });

  const searchItems: SearchItem[] = useMemo(() => [
    // --- SCREENS & VIEWS ---
    {
      id: 'screen-home',
      title: 'Main Dashboard (Citizen Shield Overview)',
      description: 'Central privacy status, active BLE beacon radar, and instant protection controls',
      category: 'Screens',
      keywords: ['home', 'main', 'dashboard', 'citizen', 'shield', 'radar', 'overview', 'beacon'],
      icon: <Home className="w-4 h-4 text-emerald-400" />,
      badge: 'Main View',
      onSelect: () => {
        setActiveView('citizen');
        setCitizenTab('overview');
      }
    },
    {
      id: 'screen-signal-radius',
      title: 'Signal Radius & Transmission Power',
      description: 'Adjust physical meter broadcast radius, power levels, and RF shield range',
      category: 'Screens',
      keywords: ['signal', 'radius', 'power', 'range', 'meters', 'broadcast', 'rf', 'distance'],
      icon: <Radio className="w-4 h-4 text-emerald-400" />,
      badge: 'Citizen Shield',
      onSelect: () => {
        setActiveView('citizen');
        setCitizenTab('signal');
      }
    },
    {
      id: 'screen-wearable-beacons',
      title: 'Active Wearable Beacons & Tags',
      description: 'Manage child keyfobs, smart watch beacons, airtags, and RSSI signal telemetry',
      category: 'Screens',
      keywords: ['beacons', 'tags', 'child', 'fob', 'airtag', 'wearable', 'battery', 'keyfob'],
      icon: <Radio className="w-4 h-4 text-emerald-400" />,
      badge: 'Beacons',
      onSelect: () => {
        setActiveView('citizen');
        setCitizenTab('tags');
      }
    },
    {
      id: 'screen-vibration-engine',
      title: 'Haptic & Vibration Pattern Engine',
      description: 'Customize tactile millisecond pulse alerts, test vibration motors, and set alert patterns',
      category: 'Screens',
      keywords: ['vibration', 'haptic', 'tactile', 'motor', 'alert', 'pulse', 'pattern', 'silent'],
      icon: <Activity className="w-4 h-4 text-emerald-400" />,
      badge: 'Haptics',
      onSelect: () => {
        setActiveView('citizen');
        setCitizenTab('experimental');
      }
    },
    {
      id: 'screen-acoustic-crawler',
      title: 'Acoustic Crawler & Platform Indexer',
      description: 'Simulate automated indexing checks across Spotify, Apple Podcasts, and audio databases',
      category: 'Screens',
      keywords: ['acoustic', 'audio', 'crawler', 'spotify', 'podcasts', 'indexer', 'watermark', 'voice'],
      icon: <Volume2 className="w-4 h-4 text-cyan-400" />,
      badge: 'Audio Shield',
      onSelect: () => {
        setActiveView('citizen');
        setCitizenTab('audio_shield');
      }
    },
    {
      id: 'screen-glasses-hud',
      title: 'Glasses & HUD - Camera Censorship Feed',
      description: 'Interactive smart glasses overlay with live optical censorship (Pixelate, Emoji, Magic Removal)',
      category: 'Screens',
      keywords: ['glasses', 'hud', 'camera', 'feed', 'webcam', 'censorship', 'pixelate', 'emoji', 'magic'],
      icon: <Eye className="w-4 h-4 text-emerald-400" />,
      badge: 'Smart Glasses',
      onSelect: () => {
        setActiveView('glasses');
        setGlassesTab('street');
      }
    },
    {
      id: 'screen-glasses-models',
      title: 'Glasses Models & Camouflage Specs',
      description: 'Inspect supported smart glasses hardware (Ray-Ban Meta, Snap Spectacles, Apple Vision)',
      category: 'Screens',
      keywords: ['ray-ban', 'meta', 'snap', 'spectacles', 'hardware', 'models', 'glasses', 'apple'],
      icon: <Eye className="w-4 h-4 text-emerald-400" />,
      badge: 'Smart Glasses',
      onSelect: () => {
        setActiveView('glasses');
        setGlassesTab('scanner');
      }
    },
    {
      id: 'screen-tech-hardware',
      title: 'Tech & Hardware Specs & RF Lab',
      description: 'Hardware transceiver specs, BLE spectrum analyzer, RF noise levels & vocal scrambler',
      category: 'Screens',
      keywords: ['tech', 'hardware', 'specs', 'rf', 'lab', 'transceiver', 'analyzer', 'ble', 'spectrum', 'scrambler', 'gear'],
      icon: <Cpu className="w-4 h-4 text-emerald-400" />,
      badge: 'Tech & Hardware',
      onSelect: () => {
        setActiveView('tech');
        setTechTab('hardware');
      }
    },
    {
      id: 'screen-tech-sdk-code',
      title: 'Tech & Guides: SDK & Developer Code',
      description: 'Open-source code examples, mobile SDK integration guides & ESP32 C++ firmware compiler',
      category: 'Screens',
      keywords: ['tech', 'guides', 'sdk', 'developer', 'code', 'c++', 'esp32', 'firmware', 'compiler', 'open-source', 'guide', 'tutorial'],
      icon: <FileCode className="w-4 h-4 text-emerald-400" />,
      badge: 'Tech & Guides',
      onSelect: () => {
        setActiveView('tech');
        setTechTab('sdk_code');
      }
    },
    {
      id: 'screen-tech-oem',
      title: 'BigTech & OEM Compliance SDK (RFC-9402)',
      description: 'Hardware protocols & OS integration templates for Apple, Google, Meta, and DJI smart cameras',
      category: 'Screens',
      keywords: ['tech', 'oem', 'bigtech', 'apple', 'google', 'meta', 'dji', 'compliance', 'rfc-9402', 'protocol', 'sdk', 'hardware'],
      icon: <Layers className="w-4 h-4 text-cyan-400" />,
      badge: 'OEM Compliance',
      onSelect: () => {
        setActiveView('tech');
        setTechTab('oem');
      }
    },
    {
      id: 'screen-tech-portal',
      title: 'SDK Portal & B2B Sandbox',
      description: 'Developer API key management, webhook event simulators & B2B integration test sandbox',
      category: 'Screens',
      keywords: ['tech', 'portal', 'b2b', 'sandbox', 'developer', 'api', 'webhook', 'keys', 'testing'],
      icon: <Globe className="w-4 h-4 text-blue-400" />,
      badge: 'SDK Portal',
      onSelect: () => {
        setActiveView('tech');
        setTechTab('portal');
      }
    },
    {
      id: 'screen-tech-pitch',
      title: 'Tech & Pitch Deck Presentation',
      description: 'Investment pitch presentation, startup grants roadmap, forum scout & directory submitter',
      category: 'Screens',
      keywords: ['tech', 'pitch', 'deck', 'presentation', 'investor', 'grants', 'forum', 'scout', 'startup', 'roadmap'],
      icon: <Zap className="w-4 h-4 text-amber-400" />,
      badge: 'Pitch Deck',
      onSelect: () => {
        setActiveView('tech');
        setTechTab('pitch');
      }
    },
    {
      id: 'screen-tech-timeline',
      title: 'R&D Roadmap & Tech Architecture',
      description: 'Technical privacy architecture milestones, sensor fusion roadmap & decentralized protocol evolution',
      category: 'Screens',
      keywords: ['tech', 'roadmap', 'architecture', 'timeline', 'r&d', 'milestones', 'evolution'],
      icon: <Activity className="w-4 h-4 text-purple-400" />,
      badge: 'R&D Roadmap',
      onSelect: () => {
        setActiveView('tech');
        setTechTab('timeline');
      }
    },
    {
      id: 'screen-tech-crypto',
      title: 'ECC-256 Web Crypto Shield Vault',
      description: 'Inspect real-time browser ECDSA public keys, WebAssembly NPU signatures & key rotators',
      category: 'Screens',
      keywords: ['tech', 'crypto', 'ecc-256', 'ecdsa', 'keys', 'vault', 'fingerprint', 'security', 'signature'],
      icon: <Key className="w-4 h-4 text-emerald-400" />,
      badge: 'Crypto Vault',
      onSelect: () => {
        setActiveView('tech');
        setTechTab('crypto');
      }
    },
    {
      id: 'screen-tech-safe-zone',
      title: 'Safe Zone & Commercial Launch Kit',
      description: 'Configure venue or household zones, calculate BLE anchor coverage, and export signed QR doorway signs & policy sheets',
      category: 'Screens',
      keywords: ['safe zone', 'venue', 'business', 'b2b', 'b2c', 'qr', 'placard', 'poster', 'school', 'clinic', 'cafe', 'pricing', 'commercial', 'marketing'],
      icon: <Building2 className="w-4 h-4 text-emerald-400" />,
      badge: 'Launch Kit',
      onSelect: () => {
        setActiveView('tech');
        setTechTab('safe_zone');
      }
    },
    {
      id: 'screen-audit-ledger',
      title: 'Safety Proof - RFC-9402 Compliance Audit Ledger',
      description: 'View real-time cryptographic compliance receipts, handshake logs, and verifiable proof',
      category: 'Screens',
      keywords: ['audit', 'compliance', 'rfc-9402', 'ledger', 'proof', 'safety', 'logs', 'crypto', 'receipt'],
      icon: <Shield className="w-4 h-4 text-emerald-400" />,
      badge: 'Compliance',
      onSelect: () => {
        setActiveView('audit');
      }
    },

    // --- SETTINGS & CONTROLS ---
    {
      id: 'feature-simple-mode',
      title: 'Simple Citizen Mode (Minimalist Dashboard)',
      description: 'Streamlined, zero-jargon privacy controls with 1-click lifestyle presets',
      category: 'Settings & Controls',
      keywords: ['simple', 'minimal', 'easy', 'lifestyle', 'presets', 'citizen', 'beginner'],
      icon: <Sparkles className="w-4 h-4 text-emerald-400" />,
      badge: 'Simple Mode',
      onSelect: () => {
        setActiveView('citizen');
        setCitizenTab('overview');
        setCitizenState(prev => ({ ...prev, interfaceMode: 'simple' }));
      }
    },
    {
      id: 'feature-tactical-mode',
      title: 'Tactical Pro Engineer Mode',
      description: 'Full RF telemetry, D3 gauges, battery power charts, and hex registers',
      category: 'Settings & Controls',
      keywords: ['tactical', 'pro', 'engineer', 'advanced', 'telemetry', 'd3', 'rf'],
      icon: <Cpu className="w-4 h-4 text-cyan-400" />,
      badge: 'Pro Mode',
      onSelect: () => {
        setActiveView('citizen');
        setCitizenTab('overview');
        setCitizenState(prev => ({ ...prev, interfaceMode: 'tactical' }));
      }
    },
    {
      id: 'feature-privacy-passport',
      title: 'Citizen Privacy Passport & Certificate (RFC-9402)',
      description: 'View, verify, and print cryptographically signed compliance passport and legal proof',
      category: 'Settings & Controls',
      keywords: ['passport', 'certificate', 'print', 'pdf', 'crypto', 'legal', 'proof', 'compliance', 'signature'],
      icon: <Award className="w-4 h-4 text-amber-400" />,
      badge: 'Compliance Proof',
      onSelect: () => {
        setActiveView('citizen');
        setCitizenTab('overview');
        setIsPassportOpen(true);
      }
    },
    {
      id: 'setting-app-customizer',
      title: 'App Interface Options (Choose What Boxes to Show)',
      description: 'Toggle visibility of top status bar, telemetry boxes, signal maps, battery widgets, and scores',
      category: 'Settings & Controls',
      keywords: ['options', 'customizer', 'boxes', 'widgets', 'interface', 'toggle', 'show', 'hide'],
      icon: <Settings className="w-4 h-4 text-amber-400" />,
      badge: 'Interface Options',
      onSelect: () => {
        setIsCustomizerExpanded(true);
      }
    },
    {
      id: 'setting-language-en',
      title: 'Switch App Language to English',
      description: 'Set interface language to English (EN)',
      category: 'Settings & Controls',
      keywords: ['language', 'english', 'en', 'translation', 'i18n'],
      icon: <Globe className="w-4 h-4 text-blue-400" />,
      onSelect: () => {
        setLanguage('en');
      }
    },
    {
      id: 'setting-language-de',
      title: 'Switch App Language to German (Deutsch)',
      description: 'Set interface language to German (Deutsch)',
      category: 'Settings & Controls',
      keywords: ['language', 'german', 'deutsch', 'de', 'translation', 'i18n'],
      icon: <Globe className="w-4 h-4 text-blue-400" />,
      onSelect: () => {
        setLanguage('de');
      }
    },
    {
      id: 'setting-language-fr',
      title: 'Switch App Language to French (Français)',
      description: 'Set interface language to French (FR)',
      category: 'Settings & Controls',
      keywords: ['language', 'french', 'francais', 'fr', 'translation', 'i18n'],
      icon: <Globe className="w-4 h-4 text-blue-400" />,
      onSelect: () => {
        setLanguage('fr');
      }
    },
    {
      id: 'setting-mute-alerts',
      title: alertsMuted ? 'Unmute Audio Alerts' : 'Mute Audio Alerts',
      description: alertsMuted ? 'Re-enable audio warning tones and alerts' : 'Mute all system audio warning tones',
      category: 'Settings & Controls',
      keywords: ['mute', 'audio', 'sound', 'alerts', 'unmute', 'quiet', 'silent'],
      icon: alertsMuted ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-red-400" />,
      onSelect: () => {
        setAlertsMuted(prev => !prev);
      }
    },
    {
      id: 'setting-vocal-alerts',
      title: vocalAlertsEnabled ? 'Disable Speech Alerts' : 'Enable Speech Alerts (Web Speech)',
      description: 'Toggle spoken vocal assistant alerts and compliance broadcasts',
      category: 'Settings & Controls',
      keywords: ['speech', 'vocal', 'voice', 'spoken', 'tts', 'alerts', 'assistant'],
      icon: <Volume2 className="w-4 h-4 text-emerald-400" />,
      onSelect: () => {
        setVocalAlertsEnabled(!vocalAlertsEnabled);
      }
    },
    {
      id: 'setting-emergency-calc',
      title: 'Emergency Disguise Camouflage (Fake Calculator)',
      description: 'Instantly lock screen into a fully functional stealth calculator mode',
      category: 'Settings & Controls',
      keywords: ['emergency', 'disguise', 'camouflage', 'calculator', 'fake', 'lock', 'stealth'],
      icon: <Calculator className="w-4 h-4 text-amber-400" />,
      badge: 'Camouflage',
      onSelect: () => {
        setCitizenState(prev => ({ ...prev, disguiseUiActive: true }));
      }
    },

    // --- AUTOMATIONS & TOOLS ---
    {
      id: 'action-master-autopilot',
      title: '🚀 Execute Master Autopilot Suite',
      description: 'Runs parallel Gemini AI pitching, forum scouting, ProductHunt listing generation & ESP32 C++ firmware compilation',
      category: 'Automations & Tools',
      keywords: ['autopilot', 'automation', 'run', 'execute', 'pitch', 'forum', 'scout', 'listing', 'firmware', 'c++'],
      icon: <Zap className="w-4 h-4 text-emerald-400" />,
      badge: 'Autopilot Suite',
      onSelect: () => {
        setActiveView('tech');
        setTechTab('pitch');
      }
    },
    {
      id: 'action-emergency-shield',
      title: '🛡️ Trigger Max Emergency Privacy Shield Broadcast',
      description: 'Immediately set transmission power to maximum meters and broadcast active opt-out',
      category: 'Automations & Tools',
      keywords: ['emergency', 'shield', 'broadcast', 'max', 'power', 'radius', 'transmit'],
      icon: <Shield className="w-4 h-4 text-emerald-400" />,
      onSelect: () => {
        setCitizenState(prev => ({ ...prev, isBroadcasting: true, rangeMeters: 50 }));
      }
    },
    {
      id: 'action-user-guide',
      title: 'Open Interactive User Guide & Support Center',
      description: 'View helpful step-by-step instructions, FAQ, and submit feedback tickets',
      category: 'Automations & Tools',
      keywords: ['guide', 'help', 'instructions', 'faq', 'support', 'info', 'tutorial'],
      icon: <HelpCircle className="w-4 h-4 text-cyan-400" />,
      onSelect: () => {
        setShowHelpCenter(true);
      }
    },
    {
      id: 'action-voice-commands-hud',
      title: 'Voice Command Engine (Web Speech API)',
      description: 'Hands-free voice triggers: "BlurBubble emergency" and "BlurBubble silence"',
      category: 'Automations & Tools',
      keywords: ['voice', 'speech', 'mic', 'microphone', 'emergency', 'silence', 'hands-free', 'speech recognition'],
      icon: <Mic className="w-4 h-4 text-emerald-400" />,
      onSelect: () => {
        setIsVoiceCommandModalOpen(true);
      }
    },
    {
      id: 'action-voice-emergency-cmd',
      title: 'Voice Action: "BlurBubble emergency"',
      description: 'Trigger maximum emergency shield lockdown via voice command simulation',
      category: 'Automations & Tools',
      keywords: ['voice', 'emergency', 'lockdown', 'blurbubble emergency'],
      icon: <ShieldAlert className="w-4 h-4 text-rose-400" />,
      onSelect: () => {
        searchActionRef.current.activateEmergency();
      }
    },
    {
      id: 'action-voice-silence-cmd',
      title: 'Voice Action: "BlurBubble silence"',
      description: 'Silence alarms, mute audio alerts, and cancel active voice speech',
      category: 'Automations & Tools',
      keywords: ['voice', 'silence', 'mute', 'blurbubble silence'],
      icon: <VolumeX className="w-4 h-4 text-cyan-400" />,
      onSelect: () => {
        searchActionRef.current.silenceAlerts();
      }
    }
  ], [alertsMuted]);

  useEffect(() => {
    if (citizenState.isBroadcasting) {
      setBroadcastStartedAt(Date.now());
    }
  }, [citizenState.isBroadcasting]);

  const [autoHideInactive, setAutoHideInactive] = useState<boolean>(false);

  // Monitor user actions to complete interactive tour steps
  useEffect(() => {
    if (citizenState?.isBroadcasting) {
      setTourSteps((prev: any) => prev.shieldActivated ? prev : { ...prev, shieldActivated: true });
    }
    if (citizenState?.disguiseUiActive) {
      setTourSteps((prev: any) => prev.osLauncherOpened ? prev : { ...prev, osLauncherOpened: true });
    }
    if (activeView === 'glasses' && glassesTab === 'webcam') {
      setTourSteps((prev: any) => prev.webcamTested ? prev : { ...prev, webcamTested: true });
    }
    if (activeView === 'audit') {
      setTourSteps((prev: any) => prev.complianceChecked ? prev : { ...prev, complianceChecked: true });
    }
  }, [citizenState?.isBroadcasting, citizenState?.disguiseUiActive, activeView, glassesTab]);

  // Threshold-based battery alert check
  const triggeredThresholdsRef = useRef<Record<string, { low: boolean; critical: boolean }>>({});

  useEffect(() => {
    if (!citizenState.registeredEntities) return;

    citizenState.registeredEntities.forEach((tag) => {
      const prevFlags = triggeredThresholdsRef.current[tag.id] || { low: false, critical: false };
      
      const isBelow15 = tag.batteryPercent < 15;
      const isBelow10 = tag.batteryPercent < 10;

      // 15% threshold check (Low battery alert)
      if (isBelow15 && !isBelow10 && !prevFlags.low) {
        triggerAlert(
          `🔋 Battery Low: ${tag.name}`,
          `Battery level has dropped to ${tag.batteryPercent}%. BLE transmission frequency optimized to save energy.`,
          'battery_warning'
        );
        triggeredThresholdsRef.current[tag.id] = { ...prevFlags, low: true };
      }
      
      // 10% threshold check (Critical battery alert)
      if (isBelow10 && !prevFlags.critical) {
        triggerAlert(
          `🚨 Critical Battery: ${tag.name}`,
          `Battery level is critically low at ${tag.batteryPercent}%. Power saving throttles engaged to prevent connection dropout.`,
          'battery_warning'
        );

        // Attempt to trigger real HTML5 Browser Notification
        try {
          if (typeof window !== 'undefined' && 'Notification' in window) {
            if (Notification.permission === 'granted') {
              try {
                new Notification(`🚨 Critical Battery: ${tag.name}`, {
                  body: `Battery level is critically low at ${tag.batteryPercent}%. Power saving throttles engaged to prevent connection dropout.`
                });
              } catch (e) {
                console.warn('HTML5 Notification instantiation error:', e);
              }
            } else if (Notification.permission !== 'denied') {
              try {
                const req = Notification.requestPermission();
                if (req && typeof req.then === 'function') {
                  req.then((permission) => {
                    if (permission === 'granted') {
                      try {
                        new Notification(`🚨 Critical Battery: ${tag.name}`, {
                          body: `Battery level is critically low at ${tag.batteryPercent}%. Power saving throttles engaged to prevent connection dropout.`
                        });
                      } catch (e) {
                        console.warn('HTML5 Notification instantiation error:', e);
                      }
                    }
                  }).catch((e) => {
                    console.warn('HTML5 Notification permission error:', e);
                  });
                }
              } catch (e) {
                console.warn('HTML5 Notification permission call error:', e);
              }
            }
          }
        } catch (e) {
          console.warn('Browser Notification API error:', e);
        }

        triggeredThresholdsRef.current[tag.id] = { low: true, critical: true };
      }

      // Reset thresholds if battery goes back up
      if (!isBelow15) {
        triggeredThresholdsRef.current[tag.id] = { low: false, critical: false };
      } else if (!isBelow10) {
        triggeredThresholdsRef.current[tag.id] = { ...prevFlags, critical: false };
      }
    });
  }, [citizenState.registeredEntities]);

  // Listen for alerts and handle auto-lock on mount
  useEffect(() => {
    const hasUnlockCredential =
      (citizenState.biometricRegistered && isRealWebAuthnCredential(citizenState.biometricCredentialId)) ||
      Boolean(citizenState.biometricPinHash);
    if (citizenState.biometricLockEnabled && hasUnlockCredential) {
      setIsLocked(true);
    }

    const handleCustomAlert = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        triggerAlert(
          customEvent.detail.title,
          customEvent.detail.body,
          customEvent.detail.type
        );
      }
    };

    window.addEventListener('trigger-test-alert', handleCustomAlert);
    return () => {
      window.removeEventListener('trigger-test-alert', handleCustomAlert);
    };
  }, [citizenState.biometricLockEnabled, citizenState.biometricRegistered, citizenState.biometricCredentialId, citizenState.biometricPinHash]);

  // Logs tracking simulation with safe localStorage hydration
  const [logs, setLogs] = useState<DetectionLog[]>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_detection_logs');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Error hydrating detection logs:', e);
    }
    return INITIAL_LOGS;
  });

  // Persist State Updates
  useEffect(() => {
    try {
      localStorage.setItem('blurbubble_citizen_state', JSON.stringify(citizenState));
    } catch (e) {
      console.error('Error saving citizen state:', e);
    }
  }, [citizenState]);

  // Continuous Background GPS & Geofencing Watchdog
  const lastGpsUpdateRef = useRef<{ lat: number; lng: number; time: number }>({
    lat: 0,
    lng: 0,
    time: 0,
  });
  const activeGeoZoneIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!citizenState.geofencingEnabled) return;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        const accuracy = Math.round(position.coords.accuracy || 0);
        const altitude =
          typeof position.coords.altitude === 'number'
            ? Math.round(position.coords.altitude)
            : undefined;
        const now = Date.now();
        const prevCoords = lastGpsUpdateRef.current;
        const movedEnough =
          Math.abs(lat - prevCoords.lat) > 0.00015 ||
          Math.abs(lng - prevCoords.lng) > 0.00015;
        const waitedEnough = now - prevCoords.time > 8000;

        const geoEval = evaluateGeofences(
          { lat, lng },
          citizenState.geofenceZones || []
        );
        const enteredZone = geoEval.insideZone;
        const zoneChanged =
          (enteredZone?.id || null) !== activeGeoZoneIdRef.current;

        if (!movedEnough && !waitedEnough && !zoneChanged) {
          return;
        }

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
          setCitizenState((prev) =>
            prev.gpsLockState === 'simulated'
              ? prev
              : { ...prev, gpsLockState: 'simulated' }
          );
        }
      },
      {
        enableHighAccuracy: Boolean(citizenState.gpsHighPrecisionFusion),
        maximumAge: 5000,
        timeout: 10000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [citizenState.geofencingEnabled, citizenState.geofenceZones, citizenState.gpsHighPrecisionFusion]);

  // Scroll to top on activeView changes
  useEffect(() => {
    try {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch (e) {
      try { window.scrollTo(0, 0); } catch (e2) {}
    }
  }, [activeView]);

  // Persist Logs Updates
  useEffect(() => {
    try {
      localStorage.setItem('blurbubble_detection_logs', JSON.stringify(logs));
    } catch (e) {
      console.error('Error saving detection logs:', e);
    }
  }, [logs]);

  // Factory Reset Handler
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
        'Your BlurBubble device has been reset to its original manufacturer configuration. All custom rules, App Lock PIN hashes, keystore keys, and smart tags have been cleared.',
        'blocking'
      );
    } catch (e) {
      console.error('Error resetting device:', e);
    }
  };

  // Haptics & Notification Simulation states
  const [buzzing, setBuzzing] = useState(false);
  const [showHapticRings, setShowHapticRings] = useState(false);

  // Quick Actions Floating Menu States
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
    setDeepScanStatus('Initializing hardware spectrum check...');
    
    const steps = [
      { p: 15, s: 1, text: 'Scanning local 2.4GHz RF spectrum bands...' },
      { p: 35, s: 2, text: 'Sweeping BLE advertising packets and active channels...' },
      { p: 60, s: 3, text: 'Verifying nearby hardware-level smart tags...' },
      { p: 80, s: 4, text: 'Auditing compliant optical handshakes & camera IDs...' },
      { p: 95, s: 5, text: 'Querying decentralized CDN video indexers for facial hashes...' },
      { p: 100, s: 6, text: 'All audits verified. Compiling system report...' }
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
          '⚡ Deep Scan Audit: Secure',
          'Deep scan completed successfully. Inspected 12 RF spectrum bands, verified 5 secure metadata tags, and certified all CDN compliance crawlers. Zero unauthorized face leaks found.',
          'blocking'
        );
      }
    }, 750);
  };

  const [activeToast, setActiveToast] = useState<{
    id: string;
    title: string;
    body: string;
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning';
    timestamp: string;
  } | null>(null);

  const [notificationsList, setNotificationsList] = useState<Array<{
    id: string;
    title: string;
    body: string;
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning';
    timestamp: string;
    isRead: boolean;
  }>>([
    {
      id: 'notif-init',
      title: 'Shield Security Armed',
      body: 'Decentralized BLE broadcast active. Continuous protection synced across all child smart tags.',
      type: 'blocking',
      timestamp: '15:30:15',
      isRead: true
    }
  ]);

  const playAlertSound = (soundType?: string, volumePercent?: number) => {
    try {
      // @ts-ignore
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      const volume = (volumePercent !== undefined ? volumePercent : 80) / 100;
      gainNode.gain.setValueAtTime(volume * 0.15, ctx.currentTime);
      
      const type = soundType || 'sonar_chime';
      if (type === 'sonar_chime') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.6);
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        osc.start();
        osc.stop(ctx.currentTime + 0.62);
      } else if (type === 'tactical_click') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1500, ctx.currentTime);
        gainNode.gain.setValueAtTime(volume * 0.2, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      } else { // silent_glow
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        gainNode.gain.setValueAtTime(0, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(volume * 0.15, ctx.currentTime + 0.2);
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
        osc.start();
        osc.stop(ctx.currentTime + 0.85);
      }
    } catch (err) {
      console.error("Audio error", err);
    }
  };

  const triggerAlert = (
    title: string, 
    body: string, 
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning'
  ) => {
    let finalBody = body;
    let finalTitle = title;

    // Check if we should hide distance in alerts
    if (citizenState.notificationShowDistance === false) {
      finalBody = finalBody.replace(/\s*at\s*\d+(\.\d+)?m/gi, '');
      finalBody = finalBody.replace(/\s*\(\d+(\.\d+)?m\)/gi, '');
    }

    // Check if we should hide device model in alerts
    if (citizenState.notificationShowModel === false) {
      const models = [
        'Apple Vision Wear v2', 
        'Sony Spatial Display', 
        'Meta Ray-Ban v3', 
        'Sony Spatial Wear', 
        'Apple Glasses v1', 
        'Meta Ray-Ban v2', 
        'Sony Spatial Wear v1'
      ];
      for (const model of models) {
        finalBody = finalBody.replace(new RegExp(model, 'gi'), 'a smart device');
      }
    }

    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0];
    const newAlert = {
      id: 'alert-' + Date.now() + '-' + Math.random(),
      title: finalTitle,
      body: finalBody,
      type,
      timestamp: timeStr,
      isRead: false
    };

    // Store in history
    setNotificationsList(prev => [newAlert, ...prev].slice(0, 20));

    // Show toast banner if push notifications enabled
    if (citizenState.enablePushNotifications) {
      setActiveToast(newAlert);
      
      // Play selected alert chime sound
      if (!alertsMuted) {
        playAlertSound(citizenState.notificationSound, citizenState.notificationSoundVolume);
      }

      // Auto-dismiss toast after 5 seconds
      setTimeout(() => {
        setActiveToast(current => current?.id === newAlert.id ? null : current);
      }, 5000);
    }

    // Trigger phone vibration simulation if enabled
    if (citizenState.enablePhoneBuzz) {
      setBuzzing(true);
      setShowHapticRings(true);
      
      // Vibrate real physical phone if api is supported
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([300, 150, 300]);
      }
      
      setTimeout(() => {
        setBuzzing(false);
      }, 1000);
      
      setTimeout(() => {
        setShowHapticRings(false);
      }, 2500);
    }
  };

  const addLog = (newLog: Omit<DetectionLog, 'id'> | Omit<DetectionLog, 'id' | 'timestamp'>) => {
    const now = new Date();
    const timeStr = ('timestamp' in newLog && newLog.timestamp) ? newLog.timestamp : now.toTimeString().split(' ')[0];
    const logItem: DetectionLog = {
      ...newLog,
      id: Math.random().toString(),
      timestamp: timeStr,
    } as DetectionLog;
    setLogs((prev) => [logItem, ...prev].slice(0, 30)); // limit to 30 logs

    // Whenever an interception log is created (action === 'censored'), trigger active deflection pulse on top shield icon
    if (newLog.action === 'censored') {
      setIsDeflecting(false);
      if (deflectionTimeoutRef.current) {
        clearTimeout(deflectionTimeoutRef.current);
      }
      setTimeout(() => {
        setIsDeflecting(true);
        deflectionTimeoutRef.current = setTimeout(() => {
          setIsDeflecting(false);
        }, 750); // duration of the deflect animation
      }, 10);
    }
  };

  const clearLogs = () => setLogs([]);

  // Web Crypto Key Generation & Rotation Loop
  useEffect(() => {
    let rotationInterval: any = null;
    let isMounted = true;

    const performRotation = async (isFirstTime = false) => {
      try {
        const keyPair = await generateECDSAKeyPair();
        const { fullFingerprint, shortId, spkiBase64 } = await deriveKeyFingerprint(keyPair.publicKey);
        
        // Formulate opt-out broadcast payload (compliance token conforming to RFC-9402 standards)
        const payload = JSON.stringify({
          protocol: "RFC-9402",
          scope: "opt-out",
          timestamp: Date.now(),
          beaconId: shortId,
        });

        // Sign payload with private key
        const { signatureBase64, durationMs: signDuration } = await signCompliancePayload(keyPair.privateKey, payload);
        
        // Instantly verify with public key to validate security chain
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

        // Dynamic ID Rotation - updates active tracking ID to the new derived hash!
        setCitizenState(prev => {
          if (prev.anonymousId !== shortId) {
            return { ...prev, anonymousId: shortId };
          }
          return prev;
        });

        if (isFirstTime) {
          speakAlert("Tactical privacy shield initialized. WebAssembly NPU coprocessor online.");
        } else {
          speakAlert("Key rotated. Broadcast ID renewed.");
        }

        // Log the rotation event to the decentralized ledger
        addLog({
          deviceModel: 'ECDSA P-256 Web Crypto Engine',
          action: 'discovered',
          shieldApplied: 'Opt-Out Signature Verified',
          distance: 0,
          rotatedId: shortId,
        });

      } catch (err) {
        console.error('Failed to perform cryptographic rotation:', err);
      }
    };

    // Run first generation immediately
    performRotation(true);

    // Rotate every 15 seconds if broadcasting is active
    if (citizenState.isBroadcasting) {
      rotationInterval = setInterval(() => {
        performRotation(false);
      }, 15000);
    }

    return () => {
      isMounted = false;
      if (rotationInterval) clearInterval(rotationInterval);
    };
  }, [citizenState.isBroadcasting]);

  const activateEmergencyShield = () => {
    setCitizenState(prev => ({
      ...prev,
      emergencyPrivacyActive: true,
      isBroadcasting: true
    }));
    addLog({
      deviceModel: 'ALL_NEARBY_DEVICES',
      action: 'erased',
      shieldApplied: 'HARD OPT-OUT (MAX SHIELD)',
      distance: 0,
      rotatedId: 'EMERGENCY_BROADCAST_SIG'
    });
    triggerAlert(
      '🚨 EMERGENCY SHIELD ACTIVE',
      'All localized beacons are broadcasting at peak power with maximum hard opt-out rules. All nearby camera devices blocked.',
      'blocking'
    );
    speakAlert("Emergency lockdown engaged. Absolute encryption protocol active.");
    setShowEmergencyConfirm(false);
  };

  const deactivateEmergencyShield = () => {
    setCitizenState(prev => ({
      ...prev,
      emergencyPrivacyActive: false
    }));
    addLog({
      deviceModel: 'ALL_NEARBY_DEVICES',
      action: 'censored',
      shieldApplied: 'STRICT BLUR',
      distance: 0,
      rotatedId: 'EMERGENCY_BROADCAST_SIG'
    });
    triggerAlert(
      '🛡️ Emergency Shield Disarmed',
      'Emergency protocol deactivated. Standing down to standard localized safety profile.',
      'blocking'
    );
    speakAlert("Emergency lockdown deactivated. Resuming default broadcast protocol.");
  };

  const silenceAlerts = () => {
    setAlertsMuted(true);
    try {
      localStorage.setItem('blurbubble_alerts_muted', 'true');
    } catch (e) {
      console.error('Failed saving alerts_muted to localStorage:', e);
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setActiveToast(null);
    setBuzzing(false);
    setShowHapticRings(false);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([100, 50, 100]);
    }
    addLog({
      deviceModel: 'VOICE_COMMAND_ENGINE',
      action: 'erased',
      shieldApplied: 'AUDIO_ALERTS_SILENCED',
      distance: 0,
      rotatedId: 'VOICE_CMD_SILENCE_ENGAGED'
    });
    triggerAlert(
      '🔇 Audio Alerts Silenced',
      'Voice command recognized: "BlurBubble silence". All notification audio and warning chimes are muted.',
      'blocking'
    );
  };

  // Sync search modal actions to avoid stale closures inside memoized searchItems
  searchActionRef.current = {
    activateEmergency: activateEmergencyShield,
    silenceAlerts
  };

  // Sync latest keyboard handler every render so shortcuts never read stale state/callbacks
  latestKeyHandlerRef.current = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      setIsSearchOpen((prev) => !prev);
      return;
    }

    const target = e.target as HTMLElement | null;
    const isInput = !!target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable ||
      target.getAttribute('role') === 'textbox'
    );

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
        const next = !citizenState.isBroadcasting;
        setCitizenState((prev) => ({ ...prev, isBroadcasting: !prev.isBroadcasting }));
        addLog({
          deviceModel: 'KEYBOARD_HOTKEY',
          action: next ? 'censored' : 'ignored',
          shieldApplied: next ? 'SHIELD_TOGGLED_ON_VIA_HOTKEY' : 'SHIELD_TOGGLED_OFF_VIA_HOTKEY',
          distance: 0,
          rotatedId: 'HOTKEY_TOGGLE'
        });
        playAlertSound('tactical_click', 50);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setAlertsMuted((prev) => !prev);
        playAlertSound('tactical_click', 50);
      } else if (e.key === '1') {
        handleViewChangeWithHaptic('citizen');
      } else if (e.key === '2') {
        handleViewChangeWithHaptic('glasses');
      } else if (e.key === '3') {
        handleViewChangeWithHaptic('tech');
      } else if (e.key === '4') {
        handleViewChangeWithHaptic('audit');
      }
    }
  };

  // Auto-simulate pedestrian handshakes & crawler interceptions
  useEffect(() => {
    if (!citizenState.isBroadcasting) return;

    const interval = setInterval(() => {
      const roll = Math.random();
      
      if (roll < 0.45) {
        // Scenario 1: Intercept recording of Paul (Myself)
        const models = [
          'Meta Ray-Ban v3',
          'Snap Spectacles Pro',
          'Apple AR Glass Lite',
          'Google Iris Concept',
          'Xreal Beam Air v2',
        ];
        const selectedModel = models[Math.floor(Math.random() * models.length)];
        const distance = parseFloat((Math.random() * (citizenState.rangeMeters - 1) + 1).toFixed(1));
        const action = citizenState.privacyLevel === 'none' ? 'discovered' : 'censored';
        const shield = citizenState.privacyLevel === 'none' ? 'SOCIAL OVERLAY' : citizenState.privacyLevel.toUpperCase().replace('_', ' ');

        addLog({
          deviceModel: selectedModel,
          action,
          shieldApplied: shield,
          distance,
          rotatedId: citizenState.anonymousId,
        });

        if (action === 'censored') {
          triggerAlert(
            'Bystander Alert', 
            `Someone pointed a ${selectedModel} at you at ${distance}m. Active blur filter applied automatically.`, 
            'blocking'
          );
        }
      } 
      else if (roll < 0.75) {
        // Scenario 2: Intercept recording of Lily or protected item (Child Tag)
        // Check if child/item tags are active
        const activeEntities = citizenState.registeredEntities.filter(e => e.isActive);
        if (activeEntities.length > 0 && citizenState.notifyOnChildEngaged) {
          const targetEntity = activeEntities[Math.floor(Math.random() * activeEntities.length)];
          const models = ['Apple Vision Wear v2', 'Sony Spatial Display', 'Meta Ray-Ban v3'];
          const selectedModel = models[Math.floor(Math.random() * models.length)];
          const distance = parseFloat((Math.random() * 8 + 1).toFixed(1));

          addLog({
            deviceModel: `${selectedModel} (scanning ${targetEntity.name})`,
            action: 'censored',
            shieldApplied: targetEntity.privacyLevel.toUpperCase().replace('_', ' '),
            distance,
            rotatedId: 'CHILD_TAG_SHIELD_SECURE',
          });

          triggerAlert(
            'Child / Object Protection engaged',
            `Smart sensor blocked recording of "${targetEntity.name}" by a nearby ${selectedModel} (${distance}m).`,
            'child_blocking'
          );
        }
      } 
      else if (roll < 0.90) {
        // Scenario 3: Retroactive crawler finds video online (DeleteMe style)
        if (citizenState.notifyOnVideoFound) {
          const platforms = ['youtube', 'tiktok', 'instagram'];
          const selectedPlatform = platforms[Math.floor(Math.random() * platforms.length)];
          const urls = {
            youtube: 'https://youtube.com/watch?v=k827y398df',
            tiktok: 'https://tiktok.com/@daily_vlog_world/video/902837429',
            instagram: 'https://instagram.com/p/Co8907ad822/'
          };
          const link = urls[selectedPlatform as keyof typeof urls];

          triggerAlert(
            'Unconsented Video Detected Online',
            `Bystander indexer found your face/child in a video uploaded to ${selectedPlatform.toUpperCase()}. Dispatching CDN-level blur...`,
            'video_found'
          );

          // Schedule a video deletion/blur success 6 seconds later
          if (citizenState.notifyOnVideoDeleted) {
            setTimeout(() => {
              triggerAlert(
                'Video Successfully Blurred',
                `Platform API compliance verified. Your face is now actively blurred on ${selectedPlatform.toUpperCase()} (${link}).`,
                'video_deleted'
              );
            }, 6000);
          }
        }
      }
    }, 15000); // Trigger a lively event every 15 seconds

    return () => clearInterval(interval);
  }, [citizenState]);

  // Hook up event listener for the Simulation Playground buttons
  useEffect(() => {
    const handleTestAlert = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        const { title, body, type } = customEvent.detail;
        triggerAlert(title, body, type);
      }
    };
    window.addEventListener('trigger-test-alert', handleTestAlert);
    return () => window.removeEventListener('trigger-test-alert', handleTestAlert);
  }, [citizenState]);

  // Watch currentWifiSsid and apply WiFi Trigger Rules
  useEffect(() => {
    if (!citizenState.wifiRulesEnabled || !citizenState.currentWifiSsid) return;

    const activeRule = citizenState.wifiRules?.find(
      (rule) => rule.ssid === citizenState.currentWifiSsid && rule.isActive
    );

    if (activeRule) {
      const needsUpdate = 
        citizenState.isBroadcasting !== activeRule.broadcastEnabled ||
        citizenState.privacyLevel !== activeRule.privacyLevel ||
        citizenState.facialRecognitionOptOut !== activeRule.facialRecognitionOptOut;

      if (needsUpdate) {
        setCitizenState((prev) => ({
          ...prev,
          isBroadcasting: activeRule.broadcastEnabled,
          privacyLevel: activeRule.privacyLevel,
          facialRecognitionOptOut: activeRule.facialRecognitionOptOut
        }));

        triggerAlert(
          'WiFi Rule Automation Active',
          `Connected to "${activeRule.ssid}" (${activeRule.label}). Applied rule config: Shield set to ${activeRule.privacyLevel.toUpperCase().replace('_', ' ')}, Broadcasting: ${activeRule.broadcastEnabled ? 'ON' : 'OFF'}, Face Opt-Out: ${activeRule.facialRecognitionOptOut ? 'ON' : 'OFF'}.`,
          'blocking'
        );
      }
    }
  }, [citizenState.currentWifiSsid, citizenState.wifiRules, citizenState.wifiRulesEnabled]);

  // Reactive 30-second smart schedule auto-rules evaluator (respects manual overrides per slot window)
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

      setCitizenState((prev) => {
        if (prev.isBroadcasting === match.slot.broadcastEnabled) return prev;
        return {
          ...prev,
          isBroadcasting: match.slot.broadcastEnabled,
        };
      });

      addLog({
        deviceModel: 'SCHEDULE_AUTO_RULE',
        action: match.slot.broadcastEnabled ? 'censored' : 'ignored',
        shieldApplied: `SCHEDULE_${match.slot.label.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
        distance: 0,
        rotatedId: `${match.slot.startTime}-${match.slot.endTime}`,
      });
    };

    runScheduleCheck();
    const timer = window.setInterval(runScheduleCheck, 30_000);
    return () => window.clearInterval(timer);
  }, [citizenState.smartSchedulingEnabled, citizenState.scheduleSlots]);

  // Dynamic counter calculations
  const totalCensored = logs.filter((l) => l.action === 'censored').length;
  const totalDiscovered = logs.filter((l) => l.action === 'discovered').length;

  const shieldIntegrity = citizenState.isBroadcasting 
    ? Math.min(100, 60 
        + (citizenState.facialRecognitionOptOut ? 15 : 0) 
        + (citizenState.dataRetentionPref === 'zero_retention' ? 15 : 0) 
        + (citizenState.irDisruptionEnabled ? 10 : 0))
    : 0;

  // Real-time Privacy Impact Score Calculation (0 - 100)
  // Dynamically calculated based on active shield settings, distance to detected threats, and encryption strength
  const validDistances = logs.map(l => l.distance).filter((d): d is number => typeof d === 'number' && !isNaN(d) && d > 0);
  const minThreatDistance = validDistances.length > 0 ? Math.min(...validDistances) : 22.5;

  // 1. Active Shield Settings Score Component (0 - 40 pts)
  let scoreShield = 0;
  if (citizenState.isBroadcasting) {
    scoreShield += 20; // Base active RF broadcast shielding
    if (citizenState.privacyLevel === 'strict_blur' || citizenState.privacyLevel === 'magic_removal') {
      scoreShield += 10;
    } else if (citizenState.privacyLevel !== 'none') {
      scoreShield += 7;
    }
    if (citizenState.facialRecognitionOptOut) scoreShield += 5;
    if (citizenState.dataRetentionPref === 'zero_retention') scoreShield += 2.5;
    if (citizenState.irDisruptionEnabled) scoreShield += 2.5;
  }

  // 2. Distance to Detected Threats Score Component (0 - 35 pts)
  let scoreThreatDistance = 0;
  if (minThreatDistance >= 20) {
    scoreThreatDistance = 35; // Safe perimeter distance buffer
  } else if (minThreatDistance >= 10) {
    if (citizenState.isBroadcasting && citizenState.rangeMeters >= minThreatDistance) {
      scoreThreatDistance = 30; // Intercepted at safe distance
    } else {
      scoreThreatDistance = 18;
    }
  } else {
    // Threat is close (< 10m)
    if (citizenState.isBroadcasting && citizenState.rangeMeters >= minThreatDistance) {
      scoreThreatDistance = 25; // Masked at close range
    } else if (citizenState.isBroadcasting) {
      scoreThreatDistance = 10; // Active shield but insufficient coverage radius
    } else {
      scoreThreatDistance = 0; // Unshielded threat at close proximity!
    }
  }

  // 3. Encryption Strength Score Component (0 - 25 pts)
  let scoreEncryption = 15; // ECC-256 base zero-knowledge enclave
  if (citizenState.autoKeyRotationInterval > 0) scoreEncryption += 5;
  if (cryptoState && cryptoState.verified) scoreEncryption += 5;

  const privacyImpactScore = Math.max(0, Math.min(100, Math.round(scoreShield + scoreThreatDistance + scoreEncryption)));

  useEffect(() => {
    if (!citizenState.isBroadcasting) {
      setIntegrityTrend('MUTED');
      prevIntegrityRef.current = 0;
      return;
    }
    
    if (prevIntegrityRef.current === 0) {
      setIntegrityTrend('RISING');
      const timer = setTimeout(() => {
        setIntegrityTrend(shieldIntegrity >= 85 ? 'STABLE' : 'DROPPING');
      }, 3000);
      prevIntegrityRef.current = shieldIntegrity;
      return () => clearTimeout(timer);
    }

    if (shieldIntegrity !== prevIntegrityRef.current) {
      if (shieldIntegrity > prevIntegrityRef.current) {
        setIntegrityTrend('RISING');
      } else {
        setIntegrityTrend('DROPPING');
      }
      
      const timer = setTimeout(() => {
        setIntegrityTrend(shieldIntegrity >= 85 ? 'STABLE' : 'DROPPING');
      }, 3000);
      
      prevIntegrityRef.current = shieldIntegrity;
      return () => clearTimeout(timer);
    } else {
      setIntegrityTrend(shieldIntegrity >= 85 ? 'STABLE' : 'DROPPING');
    }
    prevIntegrityRef.current = shieldIntegrity;
  }, [shieldIntegrity, citizenState.isBroadcasting]);

  const handleSelectObstructionPreset = (preset: 'los' | 'pocket' | 'drywall' | 'concrete') => {
    setRfObstructionType(preset);
    let db = 0;
    if (preset === 'los') db = 0.0;
    else if (preset === 'pocket') db = 4.5;
    else if (preset === 'drywall') db = 10.5;
    else if (preset === 'concrete') db = 22.0;
    setCustomObstructionDb(db);
    try {
      localStorage.setItem('blurbubble_rf_obstruction', preset);
      localStorage.setItem('blurbubble_custom_obs_db', db.toString());
    } catch {
      // ignore
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(15);
    }
    playAlertSound('tactical_click', 50);
  };

  const handleCustomObstructionChange = (val: number) => {
    setCustomObstructionDb(val);
    if (val === 0) setRfObstructionType('los');
    else if (val <= 6) setRfObstructionType('pocket');
    else if (val <= 15) setRfObstructionType('drywall');
    else setRfObstructionType('concrete');
    try {
      localStorage.setItem('blurbubble_custom_obs_db', val.toString());
    } catch {
      // ignore
    }
  };

  // Dynamic RF Link Budget Calculation (2.44 GHz BLE RFC-9402 standard)
  const txPowerDbm = 4.0; // Standard EIRP +4 dBm (wearable beacon)
  const currentDistanceMeters = citizenState.rangeMeters || 12;
  // Free space path loss: PL(d) = 40.2 + 20 * log10(max(d, 0.5))
  const calculatedPathLossDb = Math.max(0, 40.2 + 20 * Math.log10(Math.max(currentDistanceMeters, 0.5)));
  const calculatedObsLossDb = customObstructionDb;
  const rxSensitivityDbm = -95.0; // Standard BLE sensitivity cutoff threshold

  // Received Signal Level (RSL in dBm)
  const calculatedRslDbm = citizenState.isBroadcasting
    ? Math.round((txPowerDbm - calculatedPathLossDb - calculatedObsLossDb) * 10) / 10
    : -120.0;

  // Link margin above receiver sensitivity
  const calculatedLinkMarginDb = citizenState.isBroadcasting
    ? Math.round((calculatedRslDbm - rxSensitivityDbm) * 10) / 10
    : 0.0;

  // Percentage on a -30 dBm (strongest) to -95 dBm (cutoff) scale
  const gaugePercent = citizenState.isBroadcasting
    ? Math.min(100, Math.max(0, ((calculatedRslDbm - (-95)) / (-30 - (-95))) * 100))
    : 0;

  const getLinkQualityInfo = () => {
    if (!citizenState.isBroadcasting) {
      return {
        label: 'MUTED',
        colorClass: 'text-slate-500 bg-slate-800/80 border-slate-700',
        barColor: 'bg-slate-700',
        desc: 'Broadcasting is disabled. Transmitter output is 0 mW.'
      };
    }
    if (calculatedRslDbm >= -65) {
      return {
        label: 'EXCELLENT',
        colorClass: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/40',
        barColor: 'bg-emerald-400 shadow-[0_0_10px_#34d399]',
        desc: 'High-power field saturation. 100% interception by smart optical sensors.'
      };
    }
    if (calculatedRslDbm >= -78) {
      return {
        label: 'GOOD',
        colorClass: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/40',
        barColor: 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]',
        desc: 'Reliable link coverage with sufficient fade margin across the perimeter.'
      };
    }
    if (calculatedRslDbm >= -88) {
      return {
        label: 'MARGINAL',
        colorClass: 'text-amber-400 bg-amber-500/15 border-amber-500/40',
        barColor: 'bg-amber-400 shadow-[0_0_8px_#f59e0b]',
        desc: 'Near detection boundary. Dense obstructions may cause intermittent packet loss.'
      };
    }
    return {
      label: 'CRITICAL',
      colorClass: 'text-rose-400 bg-rose-500/15 border-rose-500/40',
      barColor: 'bg-rose-500 shadow-[0_0_8px_#f43f5e]',
      desc: 'Signal is near or below receiver threshold (-95 dBm). Recommend boosting TX or reducing distance.'
    };
  };

  const linkQuality = getLinkQualityInfo();

  if (!ndaAccepted) {
    return <NDAGatekeeper onAccept={handleAcceptNDA} />;
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className={`min-h-screen ${citizenState.theme === 'visibility' ? 'theme-visibility bg-zinc-50 text-zinc-900' : 'bg-slate-950 text-slate-100'} flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950`}>
      
      {/* Simulated Apple / Android OS Main Status Bar */}
      {citizenState.showTopBar !== false && (
        <div className="bg-slate-950 border-b border-slate-900/60 text-slate-400 text-xs py-2 px-4 font-mono select-none flex items-center justify-between z-50 sticky top-0 bg-slate-950/95 backdrop-blur-md">
          <div className="flex items-center gap-3">
            {/* Live Clock & Offline Status on Far Left */}
            <LiveStatusClock />
            {/* Divider */}
            <span className="text-slate-700 select-none text-[9px]">•</span>
            {/* Carrier */}
            <span className="text-[10px] font-bold text-slate-400 tracking-wider">BlurBubble 5G</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Wrap statusbar-bubble-indicator button, its radar sweep overlay, and interactive tooltip inside a relative container with hover tracking */}
            <div 
              className="relative select-none"
              onMouseEnter={() => {
                setIsIndicatorHovered(true);
                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                  const intensity = citizenState.hapticIntensity || 'medium';
                  const duration = intensity === 'low' ? 5 : intensity === 'high' ? 30 : 15;
                  navigator.vibrate(duration);
                }
              }}
              onMouseLeave={() => setIsIndicatorHovered(false)}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setShowShieldContextMenu(prev => !prev);
                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                  navigator.vibrate(25);
                }
                playAlertSound('tactical_click', 60);
              }}
              style={{
                WebkitTouchCallout: 'none',
                WebkitUserSelect: 'none',
                userSelect: 'none',
                touchAction: 'manipulation'
              }}
            >
              <button 
                id="statusbar-bubble-indicator"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  const updated = !citizenState.isBroadcasting;
                  setCitizenState(prev => ({ ...prev, isBroadcasting: updated }));
                  addLog({
                    deviceModel: 'WEARABLE_SHIELD',
                    action: updated ? 'censored' : 'ignored',
                    shieldApplied: updated ? 'SHIELD BROADCAST ACTIVE' : 'SHIELD BROADCAST SILENT',
                    distance: 0,
                    rotatedId: 'BROADCAST_SIG_MANUAL'
                  });
                  // Trigger vibration on click matching selected intensity
                  if (typeof navigator !== 'undefined' && navigator.vibrate) {
                    const intensity = citizenState.hapticIntensity || 'medium';
                    const duration = intensity === 'low' ? 15 : intensity === 'high' ? 60 : 30;
                    navigator.vibrate(duration);
                  }
                  // Toggle radar sweep overlay on click
                  setShowRadarSweep(prev => !prev);
                  setStatusbarRippleCount(prev => prev + 1);
                  // Call auditory click feedback
                  playAlertSound('tactical_click', 50);
                }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                }}
                onMouseUp={(e) => {
                  e.stopPropagation();
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                }}
                onTouchEnd={(e) => {
                  e.stopPropagation();
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowShieldContextMenu(prev => !prev);
                  if (typeof navigator !== 'undefined' && navigator.vibrate) {
                    navigator.vibrate(25);
                  }
                  playAlertSound('tactical_click', 60);
                }}
                onMouseEnter={() => {
                  setIsIndicatorHovered(true);
                }}
                style={{
                  WebkitTouchCallout: 'none',
                  WebkitUserSelect: 'none',
                  userSelect: 'none',
                  touchAction: 'manipulation'
                }}
                aria-label={citizenState.isBroadcasting ? 'Broadcast Active' : 'Broadcast Silent'}
                className={`flex items-center justify-center rounded-lg border transition-all cursor-pointer relative overflow-visible select-none ${
                  citizenState.isBroadcasting ? 'gap-1.5 px-2 py-1' : 'p-1.5'
                } ${
                  citizenState.isBroadcasting 
                    ? shieldIntegrity >= 85
                      ? 'bg-emerald-950/45 border-emerald-400/40 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                      : shieldIntegrity >= 70
                        ? 'bg-emerald-950/30 border-emerald-500/25 text-emerald-500/90 shadow-[0_0_8px_rgba(16,185,129,0.15)]'
                        : 'bg-amber-950/20 border-amber-500/30 text-amber-500/95 shadow-[0_0_8px_rgba(245,158,11,0.15)] animate-pulse'
                    : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-400'
                }`}
                title={
                  citizenState.isBroadcasting 
                    ? `BlurBubble Shield Indicator [${calculatedRslDbm.toFixed(1)} dBm Link Budget | ${calculatedLinkMarginDb > 0 ? '+' : ''}${calculatedLinkMarginDb.toFixed(1)} dB Margin @ ${citizenState.rangeMeters}m (${rfObstructionType.toUpperCase()})] - Click to toggle broadcast, Right-click for Quick Settings`
                    : "BlurBubble Shield Indicator [MUTED / 0 dBm] - Click to activate broadcast, Right-click for Quick Settings"
                }
              >
                {/* Haptic Visual Ripple Effect */}
                {statusbarRippleCount > 0 && (
                  <motion.span
                    key={`statusbar-ripple-${statusbarRippleCount}`}
                    initial={{ scale: 0.1, opacity: 0.9 }}
                    animate={{ scale: 3.5, opacity: 0 }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-emerald-400/30 border border-emerald-400/50 pointer-events-none z-20"
                  />
                )}

                {/* Subtle Scan-line Effect during Hover State */}
                {isIndicatorHovered && (
                  <div className="absolute inset-0 rounded-lg overflow-hidden pointer-events-none z-10">
                    <motion.div
                      initial={{ top: '-100%' }}
                      animate={{ top: '100%' }}
                      transition={{
                        repeat: Infinity,
                        duration: 1.8,
                        ease: 'linear',
                      }}
                      className="absolute left-0 right-0 h-[2px] bg-emerald-400/70 shadow-[0_0_6px_#34d399] opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-emerald-500/5 to-transparent pointer-events-none opacity-40 animate-pulse" />
                  </div>
                )}

                <div className={`relative w-4 h-4 flex items-center justify-center ${
                  isDeflecting ? 'animate-shield-deflect' : ''
                }`}>
                  {/* Active outward pulsing ripple rings when a scan is deflected */}
                  {isDeflecting && (
                    <>
                      <span className={`absolute inset-0 rounded-full border-2 animate-shield-glow-ring pointer-events-none ${
                        shieldIntegrity >= 85 ? 'border-emerald-400' : shieldIntegrity >= 70 ? 'border-emerald-500' : 'border-amber-400'
                      }`} />
                      <span className={`absolute inset-0 rounded-full border animate-shield-glow-ring pointer-events-none ${
                        shieldIntegrity >= 85 ? 'border-emerald-400' : shieldIntegrity >= 70 ? 'border-emerald-500' : 'border-amber-400'
                      }`} style={{ animationDelay: '0.15s' }} />
                    </>
                  )}
                  
                  {/* Animated shield icon that changes color intensity and pulse frequency based on integrity */}
                  <motion.div
                    className="flex items-center justify-center"
                    animate={citizenState.isBroadcasting ? {
                      scale: shieldIntegrity >= 85 ? [1, 1.05, 1] : shieldIntegrity >= 70 ? [1, 1.1, 1] : [1, 1.18, 1],
                      opacity: shieldIntegrity >= 85 ? [0.85, 1, 0.85] : shieldIntegrity >= 70 ? [0.75, 1, 0.75] : [0.55, 1, 0.55],
                    } : {}}
                    transition={{
                      repeat: Infinity,
                      duration: shieldIntegrity >= 85 ? 2.5 : shieldIntegrity >= 70 ? 1.6 : 0.8,
                      ease: "easeInOut"
                    }}
                  >
                    <Shield
                      className={`w-4 h-4 transition-all duration-300 ${
                        citizenState.isBroadcasting 
                          ? shieldIntegrity >= 85
                            ? 'text-emerald-400' 
                            : shieldIntegrity >= 70
                              ? 'text-emerald-500'
                              : 'text-amber-500'
                          : 'text-slate-600 opacity-45 scale-95'
                      }`}
                    />
                  </motion.div>
                </div>

                {/* Dynamic Trend Label next to the shield icon */}
                {citizenState.isBroadcasting && (
                  <div className="flex items-center gap-1.5 ml-1.5 border-l border-slate-800 pl-1.5">
                    <span className={`text-[8px] font-mono font-extrabold tracking-wider ${
                      integrityTrend === 'RISING'
                        ? 'text-emerald-300 animate-pulse'
                        : integrityTrend === 'DROPPING'
                          ? 'text-amber-400 animate-pulse'
                          : shieldIntegrity >= 85
                            ? 'text-emerald-400/80'
                            : 'text-amber-500/80'
                    }`}>
                      {integrityTrend}
                    </span>
                    <span className="text-slate-800 text-[8px] select-none font-mono">•</span>
                    <span className="text-[8px] font-mono font-bold text-emerald-400/90 flex items-center gap-0.5" title="Broadcasting Time Active">
                      <Clock className="w-2.5 h-2.5 shrink-0 text-emerald-400/60" />
                      <ShieldUptimeTimer isBroadcasting={citizenState.isBroadcasting} startedAt={broadcastStartedAt} />
                    </span>
                  </div>
                )}

                {/* 3D Perspective Grid Visual Guide & Toggle */}
                <div 
                  id="statusbar-warp-grid-toggle"
                  onClick={(e) => {
                    e.stopPropagation(); // Avoid turning off/on the shield broadcasting
                    const updatedWarp = !citizenState.showWarpGrid;
                    setCitizenState(prev => ({ ...prev, showWarpGrid: updatedWarp }));
                    if (typeof navigator !== 'undefined' && navigator.vibrate) {
                      navigator.vibrate(30);
                    }
                    addLog({
                      deviceModel: 'WEARABLE_SHIELD',
                      action: updatedWarp ? 'censored' : 'ignored',
                      shieldApplied: updatedWarp ? 'PERSPECTIVE GRID OVERLAY ON' : 'PERSPECTIVE GRID OVERLAY OFF',
                      distance: 0,
                      rotatedId: 'WARP_GRID_TOGGLE'
                    });
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  style={{
                    WebkitTouchCallout: 'none',
                    WebkitUserSelect: 'none',
                    userSelect: 'none',
                    touchAction: 'manipulation'
                  }}
                  className={`flex items-center gap-1.5 ml-2 border-l border-slate-800/80 pl-2 cursor-pointer group hover:bg-slate-900/40 p-1 rounded transition-all select-none`}
                  title={citizenState.showWarpGrid ? "Face Warp Mesh Geometry Overlay is ACTIVE. Click to toggle." : "Click to overlay real-time 3D face mesh & perspective geometry on camera blurs"}
                >
                  {/* Miniature 3D Warping Grid Icon / Visual Guide */}
                  <div className="relative w-4 h-4 overflow-hidden border border-slate-800/80 rounded bg-slate-950 flex items-center justify-center">
                    {/* Animated grid background that rotates and skews in 3D representing face contour mapping */}
                    <div className="absolute inset-0 flex items-center justify-center" style={{ perspective: '40px' }}>
                      <motion.div
                        animate={{
                          rotateX: [15, -15, 15],
                          rotateY: [-20, 20, -20],
                          scale: [1, 1.15, 1],
                        }}
                        transition={{
                          repeat: Infinity,
                          duration: 3,
                          ease: 'easeInOut',
                        }}
                        className={`w-5 h-5 grid grid-cols-3 grid-rows-3 gap-[1px] ${
                          citizenState.showWarpGrid ? 'bg-cyan-500/20' : 'bg-slate-800/10'
                        }`}
                      >
                        {Array.from({ length: 9 }).map((_, i) => (
                          <div 
                            key={i} 
                            className={`border-[0.5px] transition-colors duration-300 ${
                              citizenState.showWarpGrid 
                                ? 'border-cyan-400/85 bg-cyan-400/10' 
                                : 'border-slate-700/40'
                            }`} 
                          />
                        ))}
                      </motion.div>
                    </div>
                    {/* Tiny pulsing indicator center */}
                    <div className={`absolute w-1 h-1 rounded-full ${citizenState.showWarpGrid ? 'bg-cyan-400 animate-ping' : 'bg-slate-600'}`} />
                  </div>

                  <span className={`text-[8px] font-mono font-bold tracking-tight select-none ${
                    citizenState.showWarpGrid ? 'text-cyan-400 font-extrabold' : 'text-slate-500 group-hover:text-slate-400'
                  }`}>
                    {citizenState.showWarpGrid ? 'WARP ON' : 'WARP OFF'}
                  </span>
                </div>
              </button>

              <AnimatePresence>
                {/* Custom Quick-Settings Context Menu for Shield (Triggered on Right-Click) */}
                {showShieldContextMenu && (
                  <motion.div
                    id="shield-quick-settings-context-menu"
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    className="absolute right-0 top-full mt-2 w-80 bg-slate-950/98 border border-emerald-500/40 rounded-2xl shadow-[0_0_30px_rgba(16,185,129,0.25)] backdrop-blur-xl p-4 text-slate-200 z-[100] flex flex-col font-sans select-none"
                  >
                    {/* Context Menu Header */}
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                          <Shield className="w-4 h-4 animate-pulse" />
                        </div>
                        <div>
                          <span className="text-[10px] font-extrabold uppercase tracking-wider font-mono text-emerald-400 block">
                            Shield Quick Settings
                          </span>
                          <span className="text-[8px] font-mono text-slate-400">
                            Right-Click Context Control Panel
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowShieldContextMenu(false)}
                        className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Main Broadcast Power Toggle */}
                    <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className={`p-2 rounded-lg border ${
                          citizenState.isBroadcasting 
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400' 
                            : 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                        }`}>
                          <Radio className="w-4 h-4 animate-pulse" />
                        </div>
                        <div>
                          <span className="text-xs font-bold font-mono text-white block">
                            {citizenState.isBroadcasting ? 'Broadcasting Shield ACTIVE' : 'Broadcasting SILENT'}
                          </span>
                          <span className="text-[9px] font-mono text-slate-400">
                            {citizenState.isBroadcasting ? 'RF signal pulse masking active' : 'Signal muted, device unmasked'}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = !citizenState.isBroadcasting;
                          setCitizenState(prev => ({ ...prev, isBroadcasting: updated }));
                          addLog({
                            deviceModel: 'WEARABLE_SHIELD',
                            action: updated ? 'censored' : 'ignored',
                            shieldApplied: updated ? 'QUICK_SETTINGS_ACTIVE' : 'QUICK_SETTINGS_MUTED',
                            distance: 0,
                            rotatedId: 'QUICK_SETTINGS_TOGGLE'
                          });
                          playAlertSound('tactical_click', 60);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-[9px] font-mono font-bold uppercase tracking-wider transition cursor-pointer ${
                          citizenState.isBroadcasting
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 hover:bg-emerald-500/30'
                            : 'bg-rose-500/20 border-rose-400 text-rose-300 hover:bg-rose-500/30'
                        }`}
                      >
                        {citizenState.isBroadcasting ? 'MUTE' : 'ENABLE'}
                      </button>
                    </div>

                    {/* Blur/Censorship Mode Selection */}
                    <div className="mb-3">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[9px] font-bold font-mono uppercase text-slate-400 tracking-wider">
                          Privacy Filter Mode
                        </span>
                        <span className="text-[8px] font-mono text-emerald-400 uppercase font-bold">
                          {citizenState.privacyLevel.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { id: 'strict_blur', label: 'Frosted Blur', icon: '🛡️' },
                          { id: 'pixelate', label: 'Pixelate', icon: '🟧' },
                          { id: 'emoji', label: 'Emoji Mask', icon: '😀' },
                          { id: 'magic_removal', label: 'Magic Eraser', icon: '✨' },
                          { id: 'black_bar', label: 'Black Bar', icon: '⬛' },
                          { id: 'none', label: 'Unmasked', icon: '🔓' },
                        ].map((mode) => {
                          const isActive = citizenState.privacyLevel === mode.id;
                          return (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() => {
                                setCitizenState(prev => ({ ...prev, privacyLevel: mode.id as any }));
                                playAlertSound('tactical_click', 50);
                              }}
                              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[9px] font-mono transition cursor-pointer ${
                                isActive
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-bold shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                                  : 'bg-slate-900/60 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                              }`}
                            >
                              <span className="text-xs">{mode.icon}</span>
                              <span className="truncate">{mode.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Broadcast Coverage Range */}
                    <div className="mb-3 bg-slate-900/60 border border-slate-800 rounded-xl p-2.5">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[9px] font-bold font-mono uppercase text-slate-400 tracking-wider">
                          Protection Radius
                        </span>
                        <span className="text-[10px] font-bold font-mono text-cyan-400">
                          {citizenState.rangeMeters} Meters
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {[5, 15, 30, 50].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => {
                              setCitizenState(prev => ({ ...prev, rangeMeters: m }));
                              playAlertSound('tactical_click', 40);
                            }}
                            className={`py-1 rounded text-[9px] font-mono font-bold transition cursor-pointer ${
                              citizenState.rangeMeters === m
                                ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-300'
                                : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
                            }`}
                          >
                            {m}m
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Quick Feature Toggles */}
                    <div className="space-y-1.5 mb-3">
                      <button
                        type="button"
                        onClick={() => {
                          setCitizenState(prev => ({ ...prev, showWarpGrid: !prev.showWarpGrid }));
                          playAlertSound('tactical_click', 40);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-[9px] font-mono transition cursor-pointer ${
                          citizenState.showWarpGrid
                            ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 font-bold'
                            : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <Grid3X3 className="w-3 h-3 text-cyan-400" />
                          3D Perspective Warp Grid
                        </span>
                        <span>{citizenState.showWarpGrid ? '[ON]' : '[OFF]'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAlertsMuted(prev => !prev);
                          playAlertSound('tactical_click', 40);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-[9px] font-mono transition cursor-pointer ${
                          alertsMuted
                            ? 'bg-rose-500/15 border-rose-500/40 text-rose-300 font-bold'
                            : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          {alertsMuted ? <VolumeX className="w-3 h-3 text-rose-400" /> : <Volume2 className="w-3 h-3 text-emerald-400" />}
                          Notification Audio Alerts
                        </span>
                        <span>{alertsMuted ? '[MUTED]' : '[ACTIVE]'}</span>
                      </button>
                    </div>

                    {/* Emergency Lockdown Panic Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setCitizenState(prev => ({
                          ...prev,
                          emergencyPrivacyActive: true,
                          isBroadcasting: true,
                          privacyLevel: 'strict_blur' as const,
                          irDisruptionEnabled: true,
                          rangeMeters: 50,
                        }));
                        triggerAlert(
                          '🚨 Emergency Privacy Activated!',
                          'Maximum lockdown enabled: Strict Blur, IR Disruption & 50m max shield range.',
                          'blocking'
                        );
                        playAlertSound('emergency_alarm', 90);
                        setShowShieldContextMenu(false);
                      }}
                      className="w-full py-2 px-3 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 border border-red-400/50 rounded-xl text-white font-extrabold font-mono text-[10px] uppercase tracking-wider flex items-center justify-center gap-2 transition shadow-[0_0_15px_rgba(239,68,68,0.3)] cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 fill-current animate-bounce" />
                      Emergency Shield Lockdown
                    </button>

                    {/* Link to Full Settings */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('citizen');
                        setCitizenTab('settings');
                        setShowShieldContextMenu(false);
                      }}
                      className="w-full mt-2 text-center text-[8px] font-mono text-slate-400 hover:text-emerald-400 transition cursor-pointer underline"
                    >
                      Open Advanced Beacon Configuration ➔
                    </button>
                  </motion.div>
                )}

                {/* Detailed Hover Telemetry Tooltip */}
                {isIndicatorHovered && !showRadarSweep && !showShieldContextMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: -20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -15, scale: 0.95 }}
                    transition={{
                      type: 'spring',
                      stiffness: 280,
                      damping: 22,
                      mass: 0.8
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    style={{
                      WebkitTouchCallout: 'none',
                      WebkitUserSelect: 'none',
                      userSelect: 'none',
                      touchAction: 'manipulation'
                    }}
                    id="statusbar-bubble-indicator-tooltip"
                    className="absolute right-0 top-full mt-2 w-84 sm:w-96 max-w-[calc(100vw-20px)] max-h-[85vh] overflow-y-auto bg-slate-950/98 border border-slate-800/90 rounded-2xl shadow-[0_16px_45px_rgba(0,0,0,0.85),0_0_24px_rgba(16,185,129,0.15)] backdrop-blur-xl p-4 text-slate-200 z-[60] flex flex-col font-sans select-none scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-slate-950/60"
                  >
                    {/* Tooltip Header */}
                    <div className="flex items-center justify-between border-b border-slate-900 pb-2 mb-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider font-mono text-slate-400">
                          Shield Telemetry
                        </span>
                        <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-emerald-950/70 text-emerald-400 border border-emerald-800/40">
                          {calculatedRslDbm > -100 ? `${calculatedRslDbm.toFixed(1)} dBm` : 'MUTED'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {/* Rapid One-Tap Audio Shield Control */}
                        <button
                          type="button"
                          id="rapid-audio-shield-mute-btn"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setAlertsMuted(prev => !prev);
                            playAlertSound('tactical_click');
                          }}
                          className={`p-1 rounded-lg border transition-all duration-200 flex items-center justify-center cursor-pointer ${
                            alertsMuted 
                              ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20 hover:border-rose-500/50 hover:shadow-[0_0_8px_rgba(244,63,94,0.3)]' 
                              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 hover:border-emerald-500/50 hover:shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                          }`}
                          title={alertsMuted ? "Rapid Unmute Notification Alerts" : "Rapid Mute Notification Alerts"}
                        >
                          {alertsMuted ? (
                            <VolumeX className="w-3.5 h-3.5" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                          )}
                        </button>

                        <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase ${
                          citizenState.isBroadcasting 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : 'bg-red-500/10 text-red-400 border border-red-500/20'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${citizenState.isBroadcasting ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
                          {citizenState.isBroadcasting ? 'ACTIVE' : 'MUTED'}
                        </span>
                      </div>
                    </div>

                    {/* DYNAMIC RF LINK BUDGET TELEMETRY HUD (Calculated dynamically from signal distance and obstruction levels) */}
                    <div id="statusbar-link-budget-telemetry" className="mb-3 p-3 rounded-xl bg-slate-900/90 border border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.08)] flex flex-col gap-2.5">
                      {/* Card Top Title & Protocol */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                            <Antenna className="w-3.5 h-3.5 animate-pulse" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-black uppercase font-mono tracking-wider text-emerald-400">
                                RF LINK BUDGET
                              </span>
                              <span className="text-[7.5px] font-mono px-1 py-0.2 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800/50">
                                2.4 GHz BLE
                              </span>
                            </div>
                            <span className="text-[8px] font-mono text-slate-400 block">
                              RFC-9402 Signal Propagation Standard
                            </span>
                          </div>
                        </div>
                        
                        {/* Status Quality Pill */}
                        <div className={`px-2 py-0.5 rounded-md border text-[8px] font-mono font-bold tracking-wider ${linkQuality.colorClass}`}>
                          {linkQuality.label}
                        </div>
                      </div>

                      {/* Main Numeric Metric Readout */}
                      <div className="flex items-baseline justify-between bg-slate-950/85 p-2.5 rounded-lg border border-slate-800/80">
                        <div className="flex flex-col">
                          <span className="text-[8px] uppercase tracking-wider font-mono text-slate-400">
                            Received Power @ Perimeter (RSL)
                          </span>
                          <div className="flex items-baseline gap-1.5 mt-0.5">
                            <span className={`text-2xl font-black font-mono tracking-tight ${
                              !citizenState.isBroadcasting 
                                ? 'text-slate-500' 
                                : calculatedRslDbm >= -70 
                                  ? 'text-emerald-400' 
                                  : calculatedRslDbm >= -82 
                                    ? 'text-cyan-400' 
                                    : calculatedRslDbm >= -90 
                                      ? 'text-amber-400' 
                                      : 'text-rose-400'
                            }`}>
                              {citizenState.isBroadcasting ? calculatedRslDbm.toFixed(1) : 'OFFLINE'}
                            </span>
                            {citizenState.isBroadcasting && (
                              <span className="text-xs font-mono font-bold text-slate-400">dBm</span>
                            )}
                          </div>
                        </div>

                        {/* Fade Margin Readout */}
                        <div className="flex flex-col items-end">
                          <span className="text-[8px] uppercase tracking-wider font-mono text-slate-400">
                            Fade Margin (vs -95 dBm)
                          </span>
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className={`text-sm font-mono font-extrabold ${
                              !citizenState.isBroadcasting
                                ? 'text-slate-500'
                                : calculatedLinkMarginDb >= 20
                                  ? 'text-emerald-400'
                                  : calculatedLinkMarginDb >= 8
                                    ? 'text-cyan-400'
                                    : 'text-amber-400'
                            }`}>
                              {citizenState.isBroadcasting 
                                ? `${calculatedLinkMarginDb > 0 ? '+' : ''}${calculatedLinkMarginDb.toFixed(1)} dB`
                                : '0.0 dB'}
                            </span>
                            <Activity className={`w-3 h-3 ${citizenState.isBroadcasting ? 'text-emerald-400 animate-pulse' : 'text-slate-600'}`} />
                          </div>
                        </div>
                      </div>

                      {/* Graduated Signal Strength Gauge Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[7px] font-mono text-slate-500 px-0.5">
                          <span>-95 dBm (Sensitivity Floor)</span>
                          <span>-75 dBm</span>
                          <span>-55 dBm</span>
                          <span>-30 dBm (Max)</span>
                        </div>
                        <div className="relative w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800 p-[1px]">
                          <div className="absolute inset-0 bg-gradient-to-r from-rose-500/20 via-amber-500/20 via-cyan-500/20 to-emerald-500/30 pointer-events-none" />
                          <motion.div
                            className={`h-full rounded-full ${linkQuality.barColor}`}
                            initial={{ width: 0 }}
                            animate={{ width: `${gaugePercent}%` }}
                            transition={{ duration: 0.3, ease: 'easeOut' }}
                          />
                        </div>
                      </div>

                      {/* Interactive Obstruction Level Controls */}
                      <div className="space-y-1.5 pt-1 border-t border-slate-800/60">
                        <div className="flex items-center justify-between">
                          <span className="text-[8px] uppercase tracking-wider font-mono font-bold text-slate-300 flex items-center gap-1.5">
                            <Layers className="w-3 h-3 text-cyan-400" />
                            Obstruction Level:
                          </span>
                          <span className="text-[8.5px] font-mono font-bold text-cyan-300">
                            -{customObstructionDb.toFixed(1)} dB Attenuation
                          </span>
                        </div>

                        {/* 4 Quick Presets */}
                        <div className="grid grid-cols-4 gap-1">
                          {[
                            { id: 'los' as const, label: 'Line of Sight', short: 'LOS', loss: 0.0, icon: '🟢' },
                            { id: 'pocket' as const, label: 'Pocket / Body', short: 'Pocket', loss: 4.5, icon: '🟡' },
                            { id: 'drywall' as const, label: 'Interior Wall', short: 'Drywall', loss: 10.5, icon: '🟠' },
                            { id: 'concrete' as const, label: 'Concrete / Glass', short: 'Concrete', loss: 22.0, icon: '🔴' },
                          ].map((preset) => {
                            const isSelected = Math.abs(customObstructionDb - preset.loss) < 0.2;
                            return (
                              <button
                                key={preset.id}
                                id={`link-budget-obs-${preset.id}`}
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleSelectObstructionPreset(preset.id);
                                }}
                                className={`py-1.5 px-1 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                                  isSelected
                                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                                }`}
                                title={`${preset.label} (-${preset.loss} dB attenuation)`}
                              >
                                <span className="text-[9px]">{preset.icon}</span>
                                <span className="text-[8px] font-mono font-bold">{preset.short}</span>
                                <span className="text-[7px] font-mono text-slate-500">{preset.loss === 0 ? '0 dB' : `-${preset.loss}dB`}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Fine-tune Obstruction Slider */}
                        <div className="flex items-center gap-2 pt-0.5">
                          <Sliders className="w-3 h-3 text-slate-400 shrink-0" />
                          <input
                            id="link-budget-obstruction-slider"
                            type="range"
                            min="0"
                            max="30"
                            step="0.5"
                            value={customObstructionDb}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              e.stopPropagation();
                              handleCustomObstructionChange(parseFloat(e.target.value));
                            }}
                            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                            title="Fine-tune RF Obstruction Attenuation in dB"
                          />
                          <span className="text-[8px] font-mono text-slate-400 w-10 text-right shrink-0">
                            {customObstructionDb.toFixed(1)}dB
                          </span>
                        </div>
                      </div>

                      {/* Signal Distance Telemetry & Quick Adjuster */}
                      <div className="space-y-1.5 pt-1 border-t border-slate-800/60">
                        <div className="flex items-center justify-between">
                          <span className="text-[8px] uppercase tracking-wider font-mono font-bold text-slate-300 flex items-center gap-1.5">
                            <Radio className="w-3 h-3 text-emerald-400" />
                            Shield Distance (Radius):
                          </span>
                          <div className="flex items-baseline gap-1 text-[9px] font-mono">
                            <span className="font-extrabold text-emerald-400">{currentDistanceMeters} m</span>
                            <span className="text-slate-500">({Math.round(currentDistanceMeters * 3.28084)} ft)</span>
                          </div>
                        </div>

                        {/* Quick Distance Presets */}
                        <div className="flex items-center gap-1">
                          {[
                            { meters: 5, label: '5m' },
                            { meters: 10, label: '10m' },
                            { meters: 12, label: '12m' },
                            { meters: 25, label: '25m' },
                            { meters: 50, label: '50m' },
                          ].map((preset) => {
                            const isSelected = citizenState.rangeMeters === preset.meters;
                            return (
                              <button
                                key={preset.meters}
                                id={`link-budget-dist-${preset.meters}m`}
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setCitizenState(prev => ({ ...prev, rangeMeters: preset.meters }));
                                  if (typeof navigator !== 'undefined' && navigator.vibrate) {
                                    navigator.vibrate(10);
                                  }
                                  playAlertSound('tactical_click', 40);
                                }}
                                className={`flex-1 py-1 text-[7.5px] font-mono font-bold rounded border transition cursor-pointer ${
                                  isSelected
                                    ? 'bg-emerald-500/25 border-emerald-400/80 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-300'
                                }`}
                              >
                                {preset.meters}m
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Formula Parameter Breakdown */}
                      <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800/80 space-y-0.5 font-mono text-[7.5px]">
                        <div className="flex justify-between text-slate-400 font-bold border-b border-slate-900 pb-0.5 mb-0.5">
                          <span>Link Parameter</span>
                          <span>Calculated Value</span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span className="text-slate-400">P_tx (Beacon EIRP)</span>
                          <span className="text-emerald-400">+{txPowerDbm.toFixed(1)} dBm</span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span className="text-slate-400">Path Loss (FSPL @ {currentDistanceMeters}m)</span>
                          <span className="text-rose-400">-{calculatedPathLossDb.toFixed(1)} dB</span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span className="text-slate-400">Obstruction Loss (L_obs)</span>
                          <span className="text-amber-400">-{calculatedObsLossDb.toFixed(1)} dB</span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span className="text-slate-400">Receiver Sensitivity (S_rx)</span>
                          <span className="text-slate-400">{rxSensitivityDbm.toFixed(1)} dBm</span>
                        </div>
                        <div className="flex justify-between text-white font-extrabold border-t border-slate-900 pt-0.5 mt-0.5">
                          <span className="text-emerald-300">Effective Link Budget (RSL)</span>
                          <span className={calculatedRslDbm >= -85 ? 'text-emerald-400' : 'text-amber-400'}>
                            {citizenState.isBroadcasting ? `${calculatedRslDbm.toFixed(1)} dBm` : 'OFFLINE'}
                          </span>
                        </div>
                      </div>

                      {/* Real-Time Diagnostic Interpretation */}
                      <p className="text-[7.5px] font-mono leading-relaxed text-slate-400 bg-emerald-950/20 border border-emerald-500/20 rounded-md p-1.5">
                        💡 <span className="text-slate-300">{linkQuality.desc}</span>
                      </p>
                    </div>

                    {/* Threat Detection Frequency Display */}
                    <div className="flex items-center justify-between bg-slate-900/60 border border-slate-900 rounded-xl px-3 py-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <Activity className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                        <span className="text-[9px] font-bold font-mono text-slate-300">Threat Detection Frequency</span>
                      </div>
                      <span className="text-[10px] font-bold font-mono text-cyan-400">
                        {citizenState.isBroadcasting 
                          ? `${(2.4 + (100 - shieldIntegrity) * 0.15).toFixed(2)} GHz` 
                          : "0.00 GHz"}
                      </span>
                    </div>

                    {/* Active Timer Section */}
                    {citizenState.isBroadcasting && (
                      <div className="flex items-center justify-between bg-emerald-950/20 border border-emerald-900/30 rounded-xl px-3 py-2 mb-2.5">
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                          <div className="flex flex-col">
                            <span className="text-[8px] uppercase tracking-wider font-mono text-slate-400">Time Active</span>
                            <span className="text-xs font-bold font-mono text-emerald-300">
                              <ShieldUptimeTimer isBroadcasting={citizenState.isBroadcasting} startedAt={broadcastStartedAt} />
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          id="reset-broadcast-timer-btn"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setBroadcastStartedAt(Date.now());
                            addLog({
                              deviceModel: 'WEARABLE_SHIELD',
                              action: 'censored',
                              shieldApplied: 'BROADCAST TIMER RESET',
                              distance: 0,
                              rotatedId: 'TIMER_RESET'
                            });
                          }}
                          className="flex items-center gap-1 px-2 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-lg text-slate-300 hover:text-white font-mono text-[9px] uppercase font-bold transition duration-200 cursor-pointer"
                          title="Reset Broadcasting Timer to 0:00"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          Reset
                        </button>
                      </div>
                    )}

                    {/* Mute Alerts Quick Control */}
                    <div className="flex items-center justify-between bg-slate-900/50 border border-slate-900 rounded-xl px-3 py-2 mb-2">
                      <div className="flex items-center gap-2">
                        {alertsMuted ? (
                          <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                        )}
                        <span className="text-[10px] font-bold font-mono text-slate-300">Mute Alerts</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setAlertsMuted(prev => !prev);
                        }}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          alertsMuted ? 'bg-rose-500/80' : 'bg-slate-800'
                        }`}
                        title={alertsMuted ? "Unmute notification alerts" : "Mute notification alerts"}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            alertsMuted ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Haptic Intensity Quick Control */}
                    <div className="flex flex-col gap-1.5 bg-slate-900/50 border border-slate-900 rounded-xl px-3 py-2 mb-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Fingerprint className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                          <span className="text-[10px] font-bold font-mono text-slate-300">Haptic Intensity</span>
                        </div>
                        <span className="text-[8px] font-bold font-mono uppercase text-emerald-400">
                          {citizenState.hapticIntensity || 'medium'}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-900">
                        {(['low', 'medium', 'high'] as const).map((level) => {
                          const isActive = (citizenState.hapticIntensity || 'medium') === level;
                          return (
                            <button
                              key={level}
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setCitizenState(prev => ({ ...prev, hapticIntensity: level }));
                                
                                // Test haptic preview matching selected intensity
                                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                                  if (level === 'low') navigator.vibrate(5);
                                  else if (level === 'medium') navigator.vibrate(15);
                                  else if (level === 'high') navigator.vibrate(30);
                                }
                                
                                addLog({
                                  deviceModel: 'WEARABLE_SHIELD',
                                  action: 'censored',
                                  shieldApplied: `HAPTIC INTENSITY: ${level.toUpperCase()}`,
                                  distance: 0,
                                  rotatedId: `HAPTIC_${level.toUpperCase()}`
                                });
                              }}
                              className={`py-1 text-[8px] font-bold font-mono uppercase rounded transition-all duration-200 cursor-pointer ${
                                isActive
                                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 font-extrabold shadow-[0_0_8px_rgba(16,185,129,0.15)] animate-pulse'
                                  : 'text-slate-500 hover:text-slate-300 border border-transparent'
                              }`}
                            >
                              {level}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Auto-Hide Inactive Components Quick Control */}
                    <div className="flex items-center justify-between bg-slate-900/50 border border-slate-900 rounded-xl px-3 py-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        {autoHideInactive ? (
                          <EyeOff className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                        ) : (
                          <Eye className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        <span className="text-[10px] font-bold font-mono text-slate-300">Focus Active Only</span>
                      </div>
                      <button
                        type="button"
                        id="toggle-autohide-inactive-btn"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setAutoHideInactive(prev => !prev);
                        }}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          autoHideInactive ? 'bg-emerald-500/85' : 'bg-slate-800'
                        }`}
                        title={autoHideInactive ? "Show all shield components" : "Hide inactive shield components"}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            autoHideInactive ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Perspective Warp Mesh Grid Overlay Quick Control */}
                    <div className="flex items-center justify-between bg-slate-900/50 border border-slate-900 rounded-xl px-3 py-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <Grid3X3 className={`w-3.5 h-3.5 ${citizenState.showWarpGrid ? 'text-cyan-400 animate-pulse' : 'text-slate-400'}`} />
                        <span className="text-[10px] font-bold font-mono text-slate-300">Warp Grid Overlay</span>
                      </div>
                      <button
                        type="button"
                        id="toggle-warp-grid-tooltip-btn"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const updatedWarp = !citizenState.showWarpGrid;
                          setCitizenState(prev => ({ ...prev, showWarpGrid: updatedWarp }));
                          if (typeof navigator !== 'undefined' && navigator.vibrate) {
                            const intensity = citizenState.hapticIntensity || 'medium';
                            const duration = intensity === 'low' ? 10 : intensity === 'high' ? 50 : 30;
                            navigator.vibrate(duration);
                          }
                          addLog({
                            deviceModel: 'WEARABLE_SHIELD',
                            action: updatedWarp ? 'censored' : 'ignored',
                            shieldApplied: updatedWarp ? 'PERSPECTIVE GRID OVERLAY ON' : 'PERSPECTIVE GRID OVERLAY OFF',
                            distance: 0,
                            rotatedId: 'WARP_GRID_TOGGLE'
                          });
                        }}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          citizenState.showWarpGrid ? 'bg-cyan-500/85' : 'bg-slate-800'
                        }`}
                        title={citizenState.showWarpGrid ? "Hide perspective warp grid" : "Show perspective warp grid"}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            citizenState.showWarpGrid ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Dynamic Auto-Calibrate Accelerometer/Gyro Sensor Fusion Control */}
                    <div className="flex items-center justify-between bg-slate-900/50 border border-slate-900 rounded-xl px-3 py-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <Cpu className={`w-3.5 h-3.5 ${citizenState.autoCalibrate ? 'text-cyan-400 animate-pulse' : 'text-slate-400'}`} />
                        <span className="text-[10px] font-bold font-mono text-slate-300">Auto-Calibrate Sensors</span>
                      </div>
                      <button
                        type="button"
                        id="toggle-auto-calibrate-btn"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const updatedCalib = !citizenState.autoCalibrate;
                          setCitizenState(prev => ({ ...prev, autoCalibrate: updatedCalib }));
                          if (typeof navigator !== 'undefined' && navigator.vibrate) {
                            const intensity = citizenState.hapticIntensity || 'medium';
                            const duration = intensity === 'low' ? 10 : intensity === 'high' ? 50 : 30;
                            navigator.vibrate(duration);
                          }
                          addLog({
                            deviceModel: 'WEARABLE_SHIELD',
                            action: updatedCalib ? 'censored' : 'ignored',
                            shieldApplied: updatedCalib ? 'AUTO-CALIBRATION ON' : 'AUTO-CALIBRATION OFF',
                            distance: 0,
                            rotatedId: 'AUTO_CALIB_TOGGLE'
                          });
                        }}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          citizenState.autoCalibrate ? 'bg-cyan-500/85' : 'bg-slate-800'
                        }`}
                        title={citizenState.autoCalibrate ? "Disable dynamic accelerometer/gyro calibration" : "Enable dynamic accelerometer/gyro calibration"}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            citizenState.autoCalibrate ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Depth Heatmap Mode Control */}
                    <div className="flex items-center justify-between bg-slate-900/50 border border-slate-900 rounded-xl px-3 py-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <Layers className={`w-3.5 h-3.5 ${citizenState.showDepthHeatmap ? 'text-red-400 animate-pulse' : 'text-slate-400'}`} />
                        <span className="text-[10px] font-bold font-mono text-slate-300">Depth Heatmap Mode</span>
                      </div>
                      <button
                        type="button"
                        id="toggle-depth-heatmap-btn"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const updatedHeatmap = !citizenState.showDepthHeatmap;
                          setCitizenState(prev => ({ ...prev, showDepthHeatmap: updatedHeatmap }));
                          if (typeof navigator !== 'undefined' && navigator.vibrate) {
                            const intensity = citizenState.hapticIntensity || 'medium';
                            const duration = intensity === 'low' ? 10 : intensity === 'high' ? 50 : 30;
                            navigator.vibrate(duration);
                          }
                          addLog({
                            deviceModel: 'WEARABLE_SHIELD',
                            action: updatedHeatmap ? 'censored' : 'ignored',
                            shieldApplied: updatedHeatmap ? 'DEPTH HEATMAP ON' : 'DEPTH HEATMAP OFF',
                            distance: 0,
                            rotatedId: 'DEPTH_HEATMAP_TOGGLE'
                          });
                        }}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          citizenState.showDepthHeatmap ? 'bg-cyan-500/85' : 'bg-slate-800'
                        }`}
                        title={citizenState.showDepthHeatmap ? "Disable depth heatmap mode" : "Enable depth heatmap mode"}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            citizenState.showDepthHeatmap ? 'translate-x-4 bg-white' : 'translate-x-0 bg-slate-400'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Calibrate Warp 3D Mesh Button */}
                    <div className="flex flex-col gap-1 mb-3">
                      <button
                        type="button"
                        id="calibrate-warp-btn"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          
                          // Dispatch custom event to recalibrate/reset the warping grid inside GlassesHUD
                          const event = new CustomEvent('calibrate-warp');
                          window.dispatchEvent(event);

                          if (typeof navigator !== 'undefined' && navigator.vibrate) {
                            const intensity = citizenState.hapticIntensity || 'medium';
                            const pattern = intensity === 'low' ? [15, 10, 15] : intensity === 'high' ? [80, 30, 80] : [40, 20, 40];
                            navigator.vibrate(pattern);
                          }
                          
                          // Also make sure warp grid overlay is on to show the calibration
                          setCitizenState(prev => ({ ...prev, showWarpGrid: true }));
                          
                          addLog({
                            deviceModel: 'WEARABLE_SHIELD',
                            action: 'censored',
                            shieldApplied: 'CALIBRATE WARPING GRID',
                            distance: 0,
                            rotatedId: 'CALIBRATE_WARP_SIG'
                          });
                        }}
                        className="w-full flex items-center justify-center gap-2 py-1.5 px-3 bg-cyan-950/40 hover:bg-cyan-900/50 border border-cyan-500/30 hover:border-cyan-400/50 rounded-xl text-cyan-400 hover:text-cyan-300 font-mono text-[10px] uppercase font-bold tracking-tight transition duration-200 cursor-pointer shadow-[0_0_8px_rgba(34,211,238,0.15)] hover:shadow-[0_0_12px_rgba(34,211,238,0.3)]"
                        title="Recenter and align the perspective warping grid to the facial tracking coordinates"
                      >
                        <Target className="w-3.5 h-3.5 animate-pulse text-cyan-400" />
                        Calibrate 3D Warp Pose
                      </button>
                    </div>

                    {/* Reconnect Shield Quick Action */}
                    {!citizenState.isBroadcasting && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setCitizenState(prev => ({
                            ...prev,
                            isBroadcasting: true
                          }));
                          addLog({
                            deviceModel: 'ALL_NEARBY_DEVICES',
                            action: 'censored',
                            shieldApplied: 'STRICT BLUR',
                            distance: 0,
                            rotatedId: 'RECONNECTED_SIG'
                          });
                          triggerAlert(
                            '🛡️ Privacy Broadcast Active',
                            'Your localized privacy shield signal has been restored and is active.',
                            'blocking'
                          );
                        }}
                        className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 mb-3 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/40 hover:border-emerald-500/60 rounded-xl text-emerald-400 font-extrabold font-mono text-[10px] uppercase tracking-wider transition cursor-pointer shadow-[0_0_8px_rgba(16,185,129,0.1)] hover:shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                      >
                        <Shield className="w-3.5 h-3.5 animate-pulse" />
                        Reconnect Shield
                      </button>
                    )}

                    {/* Tooltip Body: Shield Integrity Section */}
                    <div className="space-y-1.5 mb-2.5">
                      <div className="flex justify-between items-center text-[10px] font-mono">
                        <span className="text-slate-400 flex items-center gap-1">
                          <Shield className="w-3.5 h-3.5 text-emerald-400" />
                          Shield Integrity
                        </span>
                        <span className={`font-bold ${shieldIntegrity >= 80 ? 'text-emerald-400' : shieldIntegrity > 0 ? 'text-amber-400' : 'text-red-400'}`}>
                          {shieldIntegrity}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-900/60 border border-slate-800/40 rounded-full h-1.5 overflow-hidden">
                        <motion.div 
                          className={`h-full rounded-full ${
                            shieldIntegrity >= 80 
                              ? 'bg-emerald-500' 
                              : shieldIntegrity > 0 
                                ? 'bg-amber-500' 
                                : 'bg-red-500/30'
                          }`}
                          initial={{ width: 0 }}
                          animate={{ width: `${shieldIntegrity}%` }}
                          transition={{ duration: 0.35, ease: 'easeOut' }}
                        />
                      </div>
                      <p className="text-[8px] text-slate-500 font-mono leading-normal leading-relaxed">
                        {citizenState.isBroadcasting 
                          ? "Active signal masking prevents unauthorized camera sweeps and biometric collection." 
                          : "VULNERABLE: Signal broadcast offline. Click shield icon to restore bystander privacy protections."}
                      </p>
                    </div>

                    {/* Breakdown of Shield Components */}
                    <div className="border-t border-b border-slate-900/60 py-2 mb-2.5 space-y-1.5">
                      <div className="text-[8px] font-bold uppercase tracking-wider font-mono text-slate-400 flex justify-between">
                        <span>Shield Component</span>
                        <span>Weight</span>
                      </div>
                      <div className="space-y-1 text-[9px] font-mono">
                        {/* Active Signal Masking */}
                        {(!autoHideInactive || citizenState.isBroadcasting) && (
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-300">
                              <span className={`w-1.5 h-1.5 rounded-full ${citizenState.isBroadcasting ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
                              Active Signal Masking
                            </span>
                            <span className={`font-bold ${citizenState.isBroadcasting ? 'text-emerald-400' : 'text-slate-500'}`}>
                              {citizenState.isBroadcasting ? '+60%' : 'Inactive'}
                            </span>
                          </div>
                        )}

                        {/* Biometric Opt-Out */}
                        {(!autoHideInactive || citizenState.facialRecognitionOptOut) && (
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-300">
                              <span className={`w-1.5 h-1.5 rounded-full ${citizenState.facialRecognitionOptOut ? 'bg-emerald-400' : 'bg-slate-700'}`} />
                              Biometric Opt-Out
                            </span>
                            <span className={`font-bold ${citizenState.facialRecognitionOptOut ? 'text-emerald-400' : 'text-slate-500'}`}>
                              {citizenState.facialRecognitionOptOut ? '+15%' : 'Inactive'}
                            </span>
                          </div>
                        )}

                        {/* Zero Retention preference */}
                        {(!autoHideInactive || citizenState.dataRetentionPref === 'zero_retention') && (
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-300">
                              <span className={`w-1.5 h-1.5 rounded-full ${citizenState.dataRetentionPref === 'zero_retention' ? 'bg-emerald-400' : 'bg-slate-700'}`} />
                              Zero Data Retention
                            </span>
                            <span className={`font-bold ${citizenState.dataRetentionPref === 'zero_retention' ? 'text-emerald-400' : 'text-slate-500'}`}>
                              {citizenState.dataRetentionPref === 'zero_retention' ? '+15%' : 'Inactive'}
                            </span>
                          </div>
                        )}

                        {/* IR Disruption Shield */}
                        {(!autoHideInactive || citizenState.irDisruptionEnabled) && (
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-slate-300">
                              <span className={`w-1.5 h-1.5 rounded-full ${citizenState.irDisruptionEnabled ? 'bg-emerald-400' : 'bg-slate-700'}`} />
                              IR Disruption Shield
                            </span>
                            <span className={`font-bold ${citizenState.irDisruptionEnabled ? 'text-emerald-400' : 'text-slate-500'}`}>
                              {citizenState.irDisruptionEnabled ? '+10%' : 'Inactive'}
                            </span>
                          </div>
                        )}

                        {/* Fallback state when all active components are hidden */}
                        {autoHideInactive &&
                          !citizenState.isBroadcasting &&
                          !citizenState.facialRecognitionOptOut &&
                          citizenState.dataRetentionPref !== 'zero_retention' &&
                          !citizenState.irDisruptionEnabled && (
                            <div className="text-[8px] text-slate-500 text-center py-1 font-mono italic">
                              NO ACTIVE DEFENSES PRESENT
                            </div>
                        )}
                      </div>
                    </div>

                      {/* Tooltip Body: Nearby Devices / Scanner Section */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-900">
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-slate-400">Nearby Threat Beacons</span>
                          <span className="text-slate-300 font-bold bg-slate-900 px-1.5 py-0.5 rounded text-[8px]">
                            5 Detected
                          </span>
                        </div>

                        {/* List of 5 simulated blips synchronized with the Radar Overlay */}
                        <div className="bg-slate-900/20 rounded-lg p-2 border border-slate-900 space-y-1 font-mono text-[9px]">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 flex items-center gap-1 truncate">
                              <span>📹</span> Traffic Cam Facial Scan
                            </span>
                            <span className={`font-bold px-1 py-0.5 rounded-[3px] text-[8px] ${
                              citizenState.isBroadcasting && citizenState.rangeMeters >= 7 
                                ? 'text-emerald-400 bg-emerald-500/5' 
                                : 'text-red-400 bg-red-500/5'
                            }`}>
                              {citizenState.isBroadcasting && citizenState.rangeMeters >= 7 ? "MASKED" : "EXPOSED"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 flex items-center gap-1 truncate">
                              <span>🚁</span> Patrol Drone Stream
                            </span>
                            <span className={`font-bold px-1 py-0.5 rounded-[3px] text-[8px] ${
                              citizenState.isBroadcasting && citizenState.rangeMeters >= 14 
                                ? 'text-emerald-400 bg-emerald-500/5' 
                                : 'text-red-400 bg-red-500/5'
                            }`}>
                              {citizenState.isBroadcasting && citizenState.rangeMeters >= 14 ? "MASKED" : "EXPOSED"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 flex items-center gap-1 truncate">
                              <span>📺</span> Smart TV Beacon (BLE)
                            </span>
                            <span className={`font-bold px-1 py-0.5 rounded-[3px] text-[8px] ${
                              citizenState.isBroadcasting && citizenState.rangeMeters >= 19 
                                ? 'text-emerald-400 bg-emerald-500/5' 
                                : 'text-red-400 bg-red-500/5'
                            }`}>
                              {citizenState.isBroadcasting && citizenState.rangeMeters >= 19 ? "MASKED" : "EXPOSED"}
                            </span>
                          </div>
                        </div>

                        <p className="text-[7.5px] text-slate-500 font-mono text-center pt-0.5">
                          Hover out to close • Click indicator to edit radius
                        </p>
                      </div>
                    </motion.div>
                  )}
              </AnimatePresence>

              <AnimatePresence>
                {showRadarSweep && (
                  <RadarSweepOverlay
                    isBroadcasting={citizenState.isBroadcasting}
                    rangeMeters={citizenState.rangeMeters}
                    onToggleBroadcast={() => {
                      const updated = !citizenState.isBroadcasting;
                      setCitizenState(prev => ({ ...prev, isBroadcasting: updated }));
                      addLog({
                        deviceModel: 'WEARABLE_SHIELD',
                        action: updated ? 'censored' : 'ignored',
                        shieldApplied: updated ? 'SHIELD BROADCAST ACTIVE' : 'SHIELD BROADCAST SILENT',
                        distance: 0,
                        rotatedId: 'BROADCAST_SIG_MANUAL'
                      });
                    }}
                    onChangeRange={(newRange) => {
                      setCitizenState(prev => ({ ...prev, rangeMeters: newRange }));
                    }}
                    onClose={() => setShowRadarSweep(false)}
                    addLog={addLog}
                  />
                )}
              </AnimatePresence>
            </div>

            {/* Geofence Active Status Indicator with Smooth CSS Transition */}
            {citizenState.activeGeofenceTriggered && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85, x: 8 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.85, x: 8 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/60 shadow-[0_0_12px_rgba(244,63,94,0.35)] text-[10px] font-mono font-bold transition-all duration-500 ease-in-out backdrop-blur-md"
                title={`Geofence Intercept Active: ${citizenState.activeGeofenceZoneName || 'High-Risk Perimeter'} (STRICT BLUR ENGAGED)`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0" />
                <span className="truncate max-w-[130px] sm:max-w-[200px]">
                  📍 {citizenState.activeGeofenceZoneName ? citizenState.activeGeofenceZoneName.split('(')[0].trim() : 'GEOFENCE'}: STRICT BLUR
                </span>
              </motion.div>
            )}

            {/* Signal Strength Indicator */}
            <div className="flex items-end gap-0.5 h-3.5 pb-0.5 text-emerald-400" title="Full Signal Strength">
              <span className="w-1 h-1.5 bg-emerald-500 rounded-2xs inline-block"></span>
              <span className="w-1 h-2 bg-emerald-500 rounded-2xs inline-block"></span>
              <span className="w-1 h-2.5 bg-emerald-500 rounded-2xs inline-block"></span>
              <span className="w-1 h-3.5 bg-emerald-500 rounded-2xs inline-block"></span>
            </div>

            {/* WiFi Connection Indicator */}
            <span title="Connected to Secure WiFi Network">
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            </span>

            {/* Battery level indicator */}
            <div className="flex items-center gap-1.5 text-[10px] text-slate-300 font-bold" title="Battery Level: 88%">
              <span>88%</span>
              <div className="relative w-6 h-3.5 border border-slate-700 rounded-sm p-0.5 flex items-center bg-slate-900/50">
                <div className="h-full bg-emerald-500 rounded-3xs" style={{ width: '88%' }}></div>
                <div className="absolute -right-1 top-1 w-0.5 h-1.5 bg-slate-700 rounded-r-3xs"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upper Navigation Header */}
      <header className="border-b border-slate-900 bg-slate-950/80 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shadow-lg shadow-emerald-500/5 overflow-hidden">
              <img
                src={appLogo}
                alt="BlurBubble Logo"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white font-sans">BlurBubble™</h1>
                <span className="text-[9px] bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider font-mono">
                  {t('app.version')}
                </span>
              </div>
              <p className="text-xs text-slate-400">{t('app.subtitle')}</p>
            </div>
          </div>

          {/* Streamlined Desktop Navigation Center */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800/80">
            <button
              type="button"
              onClick={() => {
                setActiveView('citizen');
                setCitizenTab('overview');
                setIsViewSelectorOpen(false);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeView === 'citizen' && citizenTab === 'overview'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Shield</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('glasses');
                setGlassesTab('street');
                setIsViewSelectorOpen(false);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeView === 'glasses'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Glasses HUD</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('tech');
                setTechTab('timeline');
                setIsViewSelectorOpen(false);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeView === 'tech'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>Tech &amp; Pitch</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('audit');
                setIsViewSelectorOpen(false);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeView === 'audit'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Audit</span>
            </button>
          </nav>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-2.5 w-full sm:w-auto relative">
            {/* Left group of upper nav containing Home Button and Search */}
            <div className="flex items-center gap-2 w-full sm:w-auto z-30">
              {/* Home / Main Dashboard Button */}
              <button
                id="back-to-home-btn"
                type="button"
                onClick={() => {
                  setActiveView('citizen');
                  setCitizenTab('overview');
                  setIsViewSelectorOpen(false);
                  setIsCustomizerExpanded(false);
                }}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                  activeView === 'citizen' && citizenTab === 'overview'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 cursor-default'
                    : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:bg-slate-850 hover:text-white hover:border-slate-700 hover:shadow-[0_0_12px_rgba(16,185,129,0.15)] cursor-pointer'
                }`}
                title="Go back to the Main Dashboard"
              >
                <Home className={`w-3.5 h-3.5 ${activeView === 'citizen' && citizenTab === 'overview' ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span className="hidden sm:inline">{t('nav.home')}</span>
              </button>

              {/* Global Search Button Trigger */}
              <button
                id="global-app-search-trigger"
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-slate-300 hover:text-white transition shadow-lg cursor-pointer group shrink-0"
                title="Search screens, settings, controls & tools (Ctrl+K)"
              >
                <Search className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
                <span className="hidden md:inline">Search...</span>
                <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-mono text-slate-400 bg-slate-950 border border-slate-800 rounded">
                  ⌘K
                </kbd>
              </button>
            </div>

            {/* Custom Premium Collapsible View Selection Dropdown Menu */}
            <div className={`relative w-full sm:w-64 lg:w-72 shrink-0 ${isViewSelectorOpen ? 'z-50' : 'z-30'}`}>
              <button
                id="main-view-selector-trigger"
                type="button"
                onClick={() => {
                  setIsViewSelectorOpen(!isViewSelectorOpen);
                }}
                className="w-full flex items-center justify-between gap-2 bg-slate-900/90 hover:bg-slate-900/100 px-3.5 py-2.5 rounded-xl border border-slate-800 text-left transition shadow-lg select-none cursor-pointer group focus:outline-none"
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <span className="text-slate-500 text-[10px] font-extrabold uppercase tracking-widest shrink-0">{t('nav.screen')}</span>
                  <div className="w-[1px] h-3.5 bg-slate-800 shrink-0"></div>
                  {(() => {
                    const activeFullValue = `${activeView}:${activeView === 'citizen' ? citizenTab : activeView === 'glasses' ? glassesTab : activeView === 'tech' ? techTab : 'main'}`;
                    let activeOption = null;
                    for (const group of VIEW_GROUPS) {
                      const opt = group.options.find(o => o.value === activeFullValue);
                      if (opt) {
                        activeOption = opt;
                        break;
                      }
                    }
                    if (!activeOption) return <span className="text-slate-400 text-xs font-bold">{t('nav.selectView')}</span>;
                    return (
                      <div className="flex items-center gap-1.5 overflow-hidden">
                        <span className="text-sm shrink-0 select-none">{activeOption.icon}</span>
                        <span className="text-xs font-bold text-slate-100 truncate">{t(`view.${activeOption.value.replace(':', '.')}`)}</span>
                      </div>
                    );
                  })()}
                </div>
                <div className="flex items-center gap-1 shrink-0 text-slate-400 group-hover:text-slate-300">
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isViewSelectorOpen ? 'rotate-180 text-emerald-400' : ''}`} />
                </div>
              </button>

              {/* Backdrop overlay behind the dropdown but in front of body to handle clicking outside */}
              {isViewSelectorOpen && (
                <div 
                  className="fixed inset-0 z-30" 
                  onClick={() => setIsViewSelectorOpen(false)} 
                />
              )}

              {/* Collapsible Dropdown Popover */}
              {isViewSelectorOpen && (
                <div className="absolute top-full right-0 sm:right-auto sm:left-0 mt-2 w-full min-w-[310px] sm:min-w-[360px] max-w-[calc(100vw-2rem)] bg-slate-950/98 border border-slate-800/90 rounded-2xl shadow-2xl z-40 max-h-[460px] overflow-y-auto backdrop-blur-xl animate-in fade-in duration-150 divide-y divide-slate-900 glow-emerald">
                  {/* Top Header inside Dropdown Popover: Clean Tabs for Screens vs Interface Options */}
                  <div className="p-2 bg-slate-900/90 border-b border-slate-800/80 flex items-center justify-between gap-2 sticky top-0 z-10 backdrop-blur-md">
                    <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800/80 flex-1">
                      <button
                        id="dropdown-tab-screens-btn"
                        type="button"
                        onClick={() => setIsCustomizerExpanded(false)}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer select-none ${
                          !isCustomizerExpanded
                            ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.15)] font-black'
                            : 'text-slate-400 hover:text-white'
                        }`}
                        title="View all application screens and feature sections"
                      >
                        <span>📺</span>
                        <span>Screens</span>
                      </button>
                      <button
                        id="dropdown-tab-options-btn"
                        type="button"
                        onClick={() => setIsCustomizerExpanded(true)}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer select-none ${
                          isCustomizerExpanded
                            ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.15)] font-black'
                            : 'text-slate-400 hover:text-white'
                        }`}
                        title="Customize dashboard boxes, widget presets, and language"
                      >
                        <span>⚙️</span>
                        <span>Interface Options</span>
                      </button>
                    </div>
                  </div>

                  {/* TAB 1: NAVIGATION SCREENS */}
                  {!isCustomizerExpanded && (
                    <div>
                      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-900/50 border-b border-slate-850/60 text-[10px] font-mono font-semibold text-slate-400">
                        <span>SECTIONS</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandedGroups({ beacon: true, glasses: true, tech: true, audit: true })}
                            className="hover:text-emerald-400 transition cursor-pointer"
                          >
                            Expand All
                          </button>
                          <span className="text-slate-700">•</span>
                          <button
                            type="button"
                            onClick={() => setExpandedGroups({ beacon: false, glasses: false, tech: false, audit: false })}
                            className="hover:text-emerald-400 transition cursor-pointer"
                          >
                            Collapse All
                          </button>
                        </div>
                      </div>

                      <div className="py-1">
                        {VIEW_GROUPS.map((group) => {
                          const isExpanded = !!expandedGroups[group.id];
                          return (
                            <div key={group.id} className="flex flex-col">
                              {/* Group header row */}
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandedGroups(prev => ({
                                    ...prev,
                                    [group.id]: !prev[group.id]
                                  }));
                                }}
                                className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-950 hover:bg-slate-900/40 text-slate-400 hover:text-slate-200 transition cursor-pointer select-none text-left"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-sm select-none">{group.icon}</span>
                                  <span className="text-[10px] font-extrabold uppercase tracking-wider font-sans">{t(`cat.${group.id}`)}</span>
                                </div>
                                <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-emerald-400' : ''}`} />
                              </button>

                              {/* Options container */}
                              {isExpanded && (
                                <div className="bg-slate-950/60 py-1 border-t border-slate-900/30">
                                  {group.options.map((opt) => {
                                    const activeFullValue = `${activeView}:${activeView === 'citizen' ? citizenTab : activeView === 'glasses' ? glassesTab : activeView === 'tech' ? techTab : 'main'}`;
                                    const isSelected = opt.value === activeFullValue;
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => {
                                          const [view, tab] = opt.value.split(':');
                                          setActiveView(view as any);
                                          if (view === 'citizen') {
                                            setCitizenTab(tab as any);
                                          } else if (view === 'glasses') {
                                            setGlassesTab(tab as any);
                                          } else if (view === 'tech') {
                                            setTechTab(tab as any);
                                          }
                                          setIsViewSelectorOpen(false);
                                        }}
                                        className={`w-full flex flex-col items-start gap-0.5 px-6 py-2 hover:bg-emerald-950/10 text-left transition border-l-2 ${
                                          isSelected
                                            ? 'bg-slate-900/50 border-emerald-500 text-white font-bold'
                                            : 'border-transparent text-slate-400 hover:text-white'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2">
                                          <span className="text-xs select-none">{opt.icon}</span>
                                          <span className="text-xs font-bold leading-tight">{t(`view.${opt.value.replace(':', '.')}`)}</span>
                                          {isSelected && (
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse"></span>
                                          )}
                                        </div>
                                        <span className="text-[9px] text-slate-500 pl-5 leading-normal truncate w-full block font-medium">
                                          {t(`desc.${opt.value.replace(':', '.')}`)}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* TAB 2: INTERFACE OPTIONS & DASHBOARD CUSTOMIZER */}
                  {isCustomizerExpanded && (
                    <div className="p-3 bg-slate-950/90 flex flex-col gap-3 max-h-[380px] overflow-y-auto">
                      {/* Dashboard Mode Selector */}
                      <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5">
                        <div className="flex items-center justify-between text-[9px] font-extrabold text-slate-400 uppercase tracking-wider px-0.5">
                          <span>Dashboard Experience</span>
                          <span className="text-emerald-400 font-mono font-bold">
                            {(citizenState.interfaceMode || 'simple') === 'simple' ? 'Simple Mode' : 'Tactical Pro'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, interfaceMode: 'simple' }))}
                            className={`py-1.5 px-2 rounded-lg text-xs font-bold font-mono transition flex items-center justify-center gap-1.5 cursor-pointer ${
                              (citizenState.interfaceMode || 'simple') === 'simple'
                                ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.2)] font-black'
                                : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            <span>🌱</span>
                            <span>Simple Mode</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, interfaceMode: 'tactical' }))}
                            className={`py-1.5 px-2 rounded-lg text-xs font-bold font-mono transition flex items-center justify-center gap-1.5 cursor-pointer ${
                              citizenState.interfaceMode === 'tactical'
                                ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.2)] font-black'
                                : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            <span>⚡</span>
                            <span>Tactical Pro</span>
                          </button>
                        </div>
                      </div>

                      {/* Presets Bar */}
                      <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80">
                        <div className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider px-0.5 mb-1.5 flex items-center justify-between">
                          <span>Choose Dashboard Layout Preset</span>
                          <span className="text-[8px] font-mono text-emerald-400">PRESETS</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({
                              ...prev,
                              showMetricsBar: false,
                              showControlBar: false,
                              showBatteryWidget: false,
                              showSignalMap: false,
                              showSignalHistory: false,
                              showThreatOptimizer: false,
                              showAutomationHub: false,
                              showPrivacyImpactScore: false
                            }))}
                            className="py-2 px-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                            title="Hide all dashboard widgets for the cleanest privacy panel view"
                          >
                            <Shield className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Clean Home Screen</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({
                              ...prev,
                              showMetricsBar: true,
                              showControlBar: true,
                              showBatteryWidget: true,
                              showSignalMap: true
                            }))}
                            className="py-2 px-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded-xl text-xs text-slate-300 font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                            title="Show all metrics, maps, and hardware status boxes"
                          >
                            <Grid3X3 className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Show All Widgets</span>
                          </button>
                        </div>
                      </div>

                      {/* Widget Toggles */}
                      <div>
                        <div className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider px-0.5 mb-1.5">
                          Toggle Dashboard Boxes
                        </div>
                        <div className="grid grid-cols-1 gap-1.5">
                          {/* 1. Status Bar */}
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, showTopBar: prev.showTopBar === false }))}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              citizenState.showTopBar !== false
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Toggle visibility of the Simulated OS Status Bar"
                          >
                            <div className="flex items-center gap-2">
                              <Eye className={`w-3.5 h-3.5 ${citizenState.showTopBar !== false ? 'text-emerald-400' : 'text-slate-500'}`} />
                              <span>Status Bar</span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.showTopBar !== false ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>

                          {/* 2. Emergency Shield */}
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, showEmergencyButton: prev.showEmergencyButton === false }))}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              citizenState.showEmergencyButton !== false
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Toggle visibility of the Emergency Shield Button"
                          >
                            <div className="flex items-center gap-2">
                              <Shield className={`w-3.5 h-3.5 ${citizenState.showEmergencyButton !== false ? 'text-emerald-400' : 'text-slate-500'}`} />
                              <span>Emergency Shield Button</span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.showEmergencyButton !== false ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>

                          {/* 3. User Guide & Info Button */}
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, showGuideButton: prev.showGuideButton === false }))}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              citizenState.showGuideButton !== false
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Toggle visibility of the User Guide & Info button"
                          >
                            <div className="flex items-center gap-2">
                              <HelpCircle className={`w-3.5 h-3.5 ${citizenState.showGuideButton !== false ? 'text-emerald-400' : 'text-slate-500'}`} />
                              <span>User Guide Button</span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.showGuideButton !== false ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>

                          {/* 4. Camouflage / Theme Control Box */}
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, showControlBar: prev.showControlBar === false }))}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              citizenState.showControlBar !== false
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Toggle visibility of the Theme & Camouflage Control Box"
                          >
                            <div className="flex items-center gap-2">
                              <Settings className={`w-3.5 h-3.5 ${citizenState.showControlBar !== false ? 'text-emerald-400' : 'text-slate-500'}`} />
                              <span>Camouflage Control Box</span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.showControlBar !== false ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>

                          {/* 5. Telemetry Metrics Box */}
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, showMetricsBar: prev.showMetricsBar === false }))}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              citizenState.showMetricsBar !== false
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Toggle visibility of the Live Telemetry Metrics Box"
                          >
                            <div className="flex items-center gap-2">
                              <Activity className={`w-3.5 h-3.5 ${citizenState.showMetricsBar !== false ? 'text-emerald-400' : 'text-slate-500'}`} />
                              <span>Telemetry Metrics Box</span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.showMetricsBar !== false ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>

                          {/* 6. Vocal Assistant Alerts Toggle */}
                          <button
                            type="button"
                            onClick={() => setVocalAlertsEnabled(!vocalAlertsEnabled)}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              vocalAlertsEnabled
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Toggle Vocal Speech alerts and compliance audio broadcasts"
                          >
                            <div className="flex items-center gap-2">
                              {vocalAlertsEnabled ? (
                                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                              )}
                              <span>Speech Alerts (Web Speech)</span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${vocalAlertsEnabled ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>

                          {/* 6b. Voice Commands (Web Speech API) */}
                          <button
                            type="button"
                            onClick={() => {
                              setIsVoiceCommandModalOpen(true);
                              setCitizenState(prev => ({ ...prev, showVoiceCommandsBar: prev.showVoiceCommandsBar === false }));
                            }}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              citizenState.showVoiceCommandsBar !== false
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Configure and trigger Voice Commands ('BlurBubble emergency', 'BlurBubble silence')"
                          >
                            <div className="flex items-center gap-2">
                              <Mic className={`w-3.5 h-3.5 ${citizenState.showVoiceCommandsBar !== false ? 'text-emerald-400' : 'text-slate-500'}`} />
                              <span>Voice Commands (Web Speech)</span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.showVoiceCommandsBar !== false ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>

                          {/* 7. Signal History Box */}
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, showSignalHistory: !prev.showSignalHistory }))}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              citizenState.showSignalHistory
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Toggle visibility of the Signal History Panel"
                          >
                            <div className="flex items-center gap-2">
                              <History className={`w-3.5 h-3.5 ${citizenState.showSignalHistory ? 'text-emerald-400' : 'text-slate-500'}`} />
                              <span>Signal History Panel</span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.showSignalHistory ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>

                          {/* 7b. Gemini 3.7 Threat Analysis & Shield Optimizer */}
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, showThreatOptimizer: !prev.showThreatOptimizer }))}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              citizenState.showThreatOptimizer
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Toggle visibility of Gemini AI Threat Analysis & Shield Optimizer"
                          >
                            <div className="flex items-center gap-2">
                              <Sparkles className={`w-3.5 h-3.5 ${citizenState.showThreatOptimizer ? 'text-emerald-400' : 'text-slate-500'}`} />
                              <span className="flex items-center gap-1.5">
                                Gemini AI Threat Optimizer
                                <span className="text-[8px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                                  AI
                                </span>
                              </span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.showThreatOptimizer ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>

                          {/* 7c. Automated Shield Operations Hub */}
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, showAutomationHub: !prev.showAutomationHub }))}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              citizenState.showAutomationHub
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Toggle visibility of Automated Shield & Privacy Operations Hub"
                          >
                            <div className="flex items-center gap-2">
                              <Bot className={`w-3.5 h-3.5 ${citizenState.showAutomationHub ? 'text-emerald-400' : 'text-slate-500'}`} />
                              <span className="flex items-center gap-1.5">
                                Automated Shield Operations Hub
                                <span className="text-[8px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                                  AUTO
                                </span>
                              </span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.showAutomationHub ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>

                          {/* 8. Privacy Impact Score Gauge */}
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, showPrivacyImpactScore: !prev.showPrivacyImpactScore }))}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              citizenState.showPrivacyImpactScore
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Toggle visibility of the Spatial Compliance & Privacy Impact Score"
                          >
                            <div className="flex items-center gap-2">
                              <Award className={`w-3.5 h-3.5 ${citizenState.showPrivacyImpactScore ? 'text-emerald-400' : 'text-slate-500'}`} />
                              <span>Privacy Impact Score</span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.showPrivacyImpactScore ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>

                          {/* 9. Connected Hardware Battery Status Widget */}
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, showBatteryWidget: prev.showBatteryWidget === false ? true : false }))}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              citizenState.showBatteryWidget !== false
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Toggle visibility of the Main Dashboard Connected Hardware Battery Status Widget"
                          >
                            <div className="flex items-center gap-2">
                              <Battery className={`w-3.5 h-3.5 ${citizenState.showBatteryWidget !== false ? 'text-emerald-400' : 'text-slate-500'}`} />
                              <span>Battery Status Overview</span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.showBatteryWidget !== false ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>

                          {/* 10. D3 Signal Strength Map Widget */}
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, showSignalMap: prev.showSignalMap === false ? true : false }))}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              citizenState.showSignalMap !== false
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                            title="Toggle visibility of the D3 Real-Time Signal Strength Map Widget"
                          >
                            <div className="flex items-center gap-2">
                              <Map className={`w-3.5 h-3.5 ${citizenState.showSignalMap !== false ? 'text-emerald-400' : 'text-slate-500'}`} />
                              <span>D3 Signal Strength Map</span>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${citizenState.showSignalMap !== false ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                          </button>
                        </div>
                      </div>

                      {/* Language Selection Section */}
                      <div className="border-t border-slate-800/80 pt-2 flex flex-col gap-1.5">
                        <div className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider px-0.5 flex items-center gap-1">
                          <span>🌐</span>
                          <span>App Language</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['en', 'fr', 'de'] as Language[]).map((lang) => {
                            const isSelected = language === lang;
                            return (
                              <button
                                key={lang}
                                type="button"
                                onClick={() => {
                                  setLanguage(lang);
                                }}
                                className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer select-none ${
                                  isSelected
                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.15)] font-black'
                                    : 'bg-slate-950/50 border-slate-850 text-slate-400 hover:text-white hover:border-slate-700'
                                }`}
                              >
                                <span className="uppercase font-mono text-[10px]">{lang}</span>
                                <span className="text-[10px] truncate max-w-[50px]">{languageNames[lang].split(' ')[0]}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* App Store & PWA Launch Diagnostics Center */}
                      <div className="border-t border-slate-800/80 pt-2.5">
                        <button
                          id="app-store-launch-readiness-btn"
                          type="button"
                          onClick={() => {
                            setIsViewSelectorOpen(false);
                            setIsAppStoreLaunchModalOpen(true);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold font-mono bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 hover:text-white transition cursor-pointer"
                          title="Open App Store & PWA Launch Readiness Diagnostics Center"
                        >
                          <div className="flex items-center gap-2">
                            <Rocket className="w-3.5 h-3.5 text-cyan-400" />
                            <span>App Store &amp; PWA Launch Center</span>
                          </div>
                          <span className="text-[10px] text-cyan-400 font-bold">OPEN ➔</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Interactive Friendly Guide Toggle */}
            {citizenState.showGuideButton && (
              <div className="flex items-center gap-1 bg-slate-900/45 p-1 rounded-xl border border-slate-800/40 shrink-0 w-full sm:w-auto">
                <button
                  id="guide-toggle-btn"
                  type="button"
                  onClick={() => setShowHelpCenter(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all bg-blue-500/10 border border-blue-500/20 text-blue-400 hover:bg-blue-500 hover:text-slate-950 hover:border-blue-500 hover:shadow-[0_0_12px_rgba(59,130,246,0.25)] flex-1 justify-center"
                  title="Open dynamic step-by-step user walkthrough and feature reference guide"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-blue-400 group-hover:text-inherit animate-pulse" />
                  <span>USER GUIDE &amp; INFO</span>
                </button>
                <button
                  onClick={() => setCitizenState({ ...citizenState, showGuideButton: false })}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-colors"
                  title="Hide User Guide button"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Emergency Toggle */}
            {citizenState.showEmergencyButton && (
              <div className="flex items-center gap-1 bg-slate-900/45 p-1 rounded-xl border border-slate-800/40 shrink-0 w-full sm:w-auto">
                <button
                  id="emergency-toggle"
                  onClick={() => {
                    if (citizenState.emergencyPrivacyActive) {
                      deactivateEmergencyShield();
                    } else {
                      setShowEmergencyConfirm(true);
                    }
                  }}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-300 border flex-1 justify-center ${
                    citizenState.emergencyPrivacyActive
                      ? 'bg-red-500/20 text-red-400 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.35)] animate-pulse'
                      : 'bg-slate-950/40 text-slate-400 border-slate-850 hover:text-red-400 hover:border-red-500/50'
                  }`}
                >
                  <ShieldAlert className={`w-3.5 h-3.5 ${citizenState.emergencyPrivacyActive ? 'text-red-500 animate-bounce' : 'text-slate-400'}`} />
                  <span className="tracking-wide">EMERGENCY SHIELD</span>
                  <span className={`w-1.5 h-1.5 rounded-full ${citizenState.emergencyPrivacyActive ? 'bg-red-500 animate-ping' : 'bg-slate-600'}`} />
                </button>
                <button
                  onClick={() => setCitizenState({ ...citizenState, showEmergencyButton: false })}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-colors"
                  title="Hide Emergency Shield button"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Web Speech API Voice Command Quick Action Button */}
            {citizenState.showVoiceCommandsBar !== false && (
              <div className="flex items-center gap-1 bg-slate-900/45 p-1 rounded-xl border border-slate-800/40 shrink-0 w-full sm:w-auto">
                <button
                  id="btn-voice-command-header-trigger"
                  type="button"
                  onClick={() => setIsVoiceCommandModalOpen(true)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all duration-300 border flex-1 justify-center bg-slate-950/40 text-slate-300 border-slate-850 hover:text-emerald-300 hover:border-emerald-500/50 cursor-pointer shadow-[0_0_12px_rgba(16,185,129,0.08)]"
                  title="Open Voice Command Engine (Web Speech API): 'BlurBubble emergency' & 'BlurBubble silence'"
                >
                  <Mic className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                  <span className="tracking-wide text-[11px]">VOICE CMD</span>
                  <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/50 font-bold">
                    SPEECH API
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setCitizenState({ ...citizenState, showVoiceCommandsBar: false })}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition-colors"
                  title="Hide Voice Command button"
                >
                  ✕
                </button>
              </div>
            )}

            {/* AI Tactical Copilot Quick Launch Button (Hidden for ultra-minimalist UI) */}
            {citizenState.showCopilotButton && (
              <button
                id="ai-copilot-trigger-btn"
                type="button"
                onClick={() => setShowCopilot(!showCopilot)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-bold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 hover:text-white shadow-[0_0_15px_rgba(16,185,129,0.2)] transition cursor-pointer shrink-0"
                title="Open Gemini AI Tactical Privacy Copilot Chat"
              >
                <Bot className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span>AI COPILOT</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-400 text-slate-950 font-black">AI</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Camouflage & Theme Control Bar */}
      {activeView === 'citizen' && citizenState.showControlBar && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-2xl backdrop-blur-md">
            {/* OS Window Title Bar */}
            <div className="bg-slate-900 border-b border-slate-850/80 px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5 shrink-0">
                  <span 
                    className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer" 
                    onClick={() => setCitizenState({ ...citizenState, showControlBar: false })} 
                    title="Close Window" 
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2">Theme &amp; Camouflage Control</span>
              </div>
              <button
                type="button"
                onClick={() => setCitizenState({ ...citizenState, showControlBar: false })}
                className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-1.5 py-0.5 rounded bg-slate-950/65 border border-slate-800"
                title="Close Window"
              >
                ✕
              </button>
            </div>
            {/* Window Content */}
            <div className={`p-4 transition-colors duration-300 ${citizenState.theme === 'visibility' ? 'bg-zinc-100 text-zinc-800' : 'bg-slate-900/40 text-slate-300'}`}>
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  {/* Theme Selection */}
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] uppercase font-bold ${citizenState.theme === 'visibility' ? 'text-zinc-500' : 'text-slate-500'}`}>Theme mode:</span>
                    <div className="flex items-center gap-1 bg-slate-950/20 p-1 rounded-lg border border-slate-800/40">
                      <button
                        type="button"
                        onClick={() => setCitizenState({ ...citizenState, theme: 'stealth' })}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                          citizenState.theme === 'stealth'
                            ? 'bg-slate-850 text-emerald-400 border border-slate-700/60'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Moon className="w-3 h-3" />
                        Stealth Mode
                      </button>
                      <button
                        type="button"
                        onClick={() => setCitizenState({ ...citizenState, theme: 'visibility' })}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                          citizenState.theme === 'visibility'
                            ? 'bg-white text-zinc-900 shadow-sm border border-zinc-300'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Sun className="w-3 h-3 text-amber-500" />
                        High Visibility
                      </button>
                    </div>
                  </div>
                </div>

                {/* Status Indicators & Reset Control */}
                <div className="flex flex-wrap items-center gap-3 mt-2 md:mt-0 font-sans">
                  {/* Local Security Offline Indicator */}
                  <div id="sec-offline-indicator" className="flex items-center gap-1.5 bg-emerald-950/20 border border-emerald-900/30 text-emerald-400 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse shrink-0" />
                    <span>OFFLINE-FIRST</span>
                  </div>

                  {/* Lock App Button */}
                  <button
                    id="lock-app-btn"
                    type="button"
                    onClick={() => {
                      const hasUnlockCredential =
                        (citizenState.biometricRegistered && isRealWebAuthnCredential(citizenState.biometricCredentialId)) ||
                        Boolean(citizenState.biometricPinHash);
                      if (!citizenState.biometricLockEnabled || !hasUnlockCredential) {
                        triggerAlert(
                          'App Lock Not Configured',
                          'Please set a salted Lock PIN or enroll a WebAuthn passkey in the "Biometric Lock" tab first before locking.',
                          'child_blocking'
                        );
                        return;
                      }
                      setIsLocked(true);
                      triggerAlert(
                        'Dashboard Locked',
                        'BlurBubble screen restricted to prevent unauthorized tampering.',
                        'blocking'
                      );
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                      citizenState.biometricLockEnabled &&
                      ((citizenState.biometricRegistered && isRealWebAuthnCredential(citizenState.biometricCredentialId)) || Boolean(citizenState.biometricPinHash))
                        ? 'bg-rose-950/30 border-rose-900/40 text-rose-400 hover:bg-rose-500/10'
                        : 'bg-slate-950/40 border-slate-900 text-slate-500 hover:text-slate-400'
                    }`}
                    title="Lock dashboard manually with security passkey or PIN"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Lock Dashboard</span>
                  </button>

                  {/* Factory Reset */}
                  <button
                    id="factory-reset-btn"
                    type="button"
                    onClick={handleFactoryReset}
                    className="flex items-center gap-1 bg-slate-950/40 hover:bg-rose-500/10 border border-slate-900 hover:border-rose-500/30 text-slate-400 hover:text-rose-400 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all"
                    title="Reset configuration to fresh factory defaults"
                  >
                    <RefreshCw className="w-3 h-3 animate-spin" style={{ animationDuration: '6s' }} />
                    <span>Factory Reset</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hero Overview Metrics Bar */}
      {activeView === 'citizen' && citizenState.showMetricsBar && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-2xl backdrop-blur-md">
            {/* OS Window Title Bar */}
            <div className="bg-slate-900 border-b border-slate-850/80 px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5 shrink-0">
                  <span 
                    className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer" 
                    onClick={() => setCitizenState({ ...citizenState, showMetricsBar: false })} 
                    title="Close Window" 
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2">Live Telemetry Metrics</span>
              </div>
              <button
                type="button"
                onClick={() => setCitizenState({ ...citizenState, showMetricsBar: false })}
                className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-1.5 py-0.5 rounded bg-slate-950/65 border border-slate-800"
                title="Close Window"
              >
                ✕
              </button>
            </div>
            {/* Window Content */}
            <div className="p-5 bg-slate-900/30 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* Real-time Privacy Impact Score Indicator */}
                <div id="privacy-impact-score-card" className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-emerald-500/40 p-4 rounded-xl space-y-2 relative overflow-hidden shadow-[0_0_20px_rgba(16,185,129,0.12)] group">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-emerald-400 uppercase tracking-widest font-bold flex items-center gap-1 font-mono">
                      <Award className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
                      Privacy Impact Score
                    </span>
                    <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border uppercase ${
                      privacyImpactScore >= 80 
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' 
                        : privacyImpactScore >= 50 
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' 
                          : 'bg-rose-500/15 border-rose-500/40 text-rose-300 animate-pulse'
                    }`}>
                      {privacyImpactScore >= 85 ? 'OPTIMAL' : privacyImpactScore >= 65 ? 'STRONG' : privacyImpactScore >= 45 ? 'MODERATE' : 'VULNERABLE'}
                    </span>
                  </div>

                  {/* Dynamic Score Readout & Gauge */}
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-1">
                      <span className={`text-2xl font-black font-mono tracking-tight ${
                        privacyImpactScore >= 80 ? 'text-emerald-400' : privacyImpactScore >= 50 ? 'text-amber-400' : 'text-rose-400'
                      }`}>
                        {privacyImpactScore}
                      </span>
                      <span className="text-xs text-slate-500 font-mono font-bold">/100</span>
                    </div>

                    <button
                      id="toggle-score-breakdown-btn"
                      type="button"
                      onClick={() => setShowScoreDetails(!showScoreDetails)}
                      className="text-[9px] font-mono text-cyan-400 hover:text-cyan-300 underline cursor-pointer transition-colors"
                      title="View real-time score calculation breakdown"
                    >
                      {showScoreDetails ? 'Hide Details' : 'Breakdown ➔'}
                    </button>
                  </div>

                  {/* Animated Progress Gauge */}
                  <div className="w-full bg-slate-900 border border-slate-800 rounded-full h-2 overflow-hidden relative">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${privacyImpactScore}%` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                      className={`h-full rounded-full ${
                        privacyImpactScore >= 80 
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]' 
                          : privacyImpactScore >= 50 
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-400 shadow-[0_0_8px_rgba(245,158,11,0.5)]' 
                            : 'bg-gradient-to-r from-red-600 to-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]'
                      }`}
                    />
                  </div>

                  {/* Telemetry Summary Footer */}
                  <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 pt-0.5">
                    <span className="truncate">Threat: <strong className="text-slate-200">{minThreatDistance.toFixed(1)}m</strong></span>
                    <span>Shield: <strong className={citizenState.isBroadcasting ? 'text-emerald-400' : 'text-rose-400'}>{citizenState.isBroadcasting ? 'ACTIVE' : 'OFF'}</strong></span>
                  </div>
                </div>

                <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">
                    Censors Applied
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-white font-mono">{totalCensored}</span>
                    <span className="text-xs text-slate-400 font-medium">Recordings Blocked</span>
                  </div>
                </div>

                <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">
                    Discovery Matches
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-white font-mono">{totalDiscovered}</span>
                    <span className="text-xs text-slate-400 font-medium">Profiles Shared</span>
                  </div>
                </div>

                <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">
                    Local Compliance
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-emerald-400 font-mono">100%</span>
                    <span className="text-xs text-slate-400 font-medium">Wearable Conformity</span>
                  </div>
                </div>

                <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">
                    Cryptographic Trust
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-blue-400 font-mono">ECC-256</span>
                    <span className="text-xs text-slate-400 font-medium">Zero-Knowledge ID</span>
                  </div>
                </div>
              </div>

              {/* Expandable Privacy Impact Score Detailed Breakdown Card */}
              <AnimatePresence>
                {showScoreDetails && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-3 border-t border-slate-800/80 bg-slate-950/80 p-4 rounded-xl border">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
                          <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                            Real-Time Privacy Impact Score Breakdown
                          </h4>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">
                          Weighted Multi-Factor Formula
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        {/* Factor 1 */}
                        <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-lg space-y-1.5">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-300 font-mono text-[11px]">1. Active Shield Settings</span>
                            <span className="font-mono font-bold text-emerald-400">{scoreShield} / 40 pts</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-relaxed">
                            RF Broadcast: <strong className={citizenState.isBroadcasting ? 'text-emerald-400' : 'text-rose-400'}>{citizenState.isBroadcasting ? 'ACTIVE (+20)' : 'DISABLED (0)'}</strong>
                            <br />
                            Obfuscation: <strong className="text-slate-200">{citizenState.privacyLevel.replace('_', ' ').toUpperCase()}</strong>
                            <br />
                            Face Opt-Out: <strong className={citizenState.facialRecognitionOptOut ? 'text-emerald-400' : 'text-slate-500'}>{citizenState.facialRecognitionOptOut ? 'ENABLED (+5)' : 'OFF (0)'}</strong>
                          </p>
                        </div>

                        {/* Factor 2 */}
                        <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-lg space-y-1.5">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-300 font-mono text-[11px]">2. Distance to Detected Threats</span>
                            <span className="font-mono font-bold text-emerald-400">{scoreThreatDistance} / 35 pts</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-relaxed">
                            Nearest Threat: <strong className="text-slate-200">{minThreatDistance.toFixed(1)}m away</strong>
                            <br />
                            Perimeter Radius: <strong className="text-slate-200">{citizenState.rangeMeters}m</strong>
                            <br />
                            Intercept Status: <strong className={citizenState.isBroadcasting && citizenState.rangeMeters >= minThreatDistance ? 'text-emerald-400' : 'text-amber-400'}>
                              {minThreatDistance >= 20 ? 'CLEAR BUFFER (+35)' : citizenState.isBroadcasting && citizenState.rangeMeters >= minThreatDistance ? 'INTERCEPTED & MASKED (+25)' : 'UNMASKED EXPOSURE (+10)'}
                            </strong>
                          </p>
                        </div>

                        {/* Factor 3 */}
                        <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-lg space-y-1.5">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-300 font-mono text-[11px]">3. Cryptographic Strength</span>
                            <span className="font-mono font-bold text-emerald-400">{scoreEncryption} / 25 pts</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-relaxed">
                            Cipher Suite: <strong className="text-slate-200">ECC-256 (ECDSA) (+15)</strong>
                            <br />
                            Ephemeral Rotation: <strong className={citizenState.autoKeyRotationInterval > 0 ? 'text-emerald-400' : 'text-slate-500'}>
                              {citizenState.autoKeyRotationInterval > 0 ? `Every ${citizenState.autoKeyRotationInterval}m (+5)` : 'OFF (0)'}
                            </strong>
                            <br />
                            Vault Handshake: <strong className="text-slate-200">{cryptoState?.verified ? 'VERIFIED (+5)' : 'ACTIVE (+5)'}</strong>
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {citizenState.disguiseUiActive ? (
            <motion.div
              key="os_launcher"
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <Suspense fallback={
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-400 font-mono text-xs">
                  <div className="w-7 h-7 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
                  <span>Loading module...</span>
                </div>
              }>
                <OSHomeLauncher
                  citizenState={citizenState}
                  setCitizenState={setCitizenState}
                  onLaunchApp={handleLaunchApp}
                  logs={logs}
                />
              </Suspense>
            </motion.div>
          ) : (
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-full overflow-x-hidden"
            >
              <Suspense fallback={
                <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400 font-mono text-xs">
                  <div className="w-7 h-7 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
                  <span>Loading tactical workspace...</span>
                </div>
              }>
              {activeView === 'citizen' && (
                <>
                  {citizenState.showThreatOptimizer && citizenTab === 'overview' && (
                    <AiThreatOptimizer
                      citizenState={citizenState}
                      onChange={setCitizenState}
                      addLog={addLog}
                    />
                  )}
                  {citizenState.showAutomationHub && citizenTab === 'overview' && (
                    <AutomatedShieldEngine
                      citizenState={citizenState}
                      onChange={setCitizenState}
                      addLog={addLog}
                      triggerAlert={(title, msg, type) => triggerAlert(title, msg, type as any)}
                    />
                  )}
                  {(citizenState.interfaceMode || 'simple') === 'simple' && citizenTab === 'overview' ? (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-6">
                      {/* Streamlined Mode Switch Header */}
                      <div className="flex flex-col sm:flex-row items-center justify-between p-2 bg-slate-900/90 border border-slate-800 rounded-2xl gap-3 shadow-lg">
                        <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 w-full sm:w-auto">
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, interfaceMode: 'simple' }))}
                            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-black transition cursor-pointer bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                          >
                            <span>🌱</span>
                            <span>Simple Citizen Mode</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, interfaceMode: 'tactical' }))}
                            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer text-slate-400 hover:text-white"
                          >
                            <span>⚡</span>
                            <span>Tactical Pro Mode</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-2 w-full sm:w-auto justify-end px-2">
                          <span className="text-[10px] font-mono text-slate-400">
                            Streamlined essentials &amp; 1-click presets
                          </span>
                          <button
                            type="button"
                            onClick={() => setCitizenState(prev => ({ ...prev, interfaceMode: 'tactical' }))}
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-slate-950 hover:bg-slate-900 text-emerald-400 border border-emerald-500/30 transition cursor-pointer whitespace-nowrap"
                            title="Open Tactical Pro Controller & 20+ Tools"
                          >
                            <LayoutGrid className="w-3 h-3" />
                            <span>Pro Tools (20+)</span>
                          </button>
                        </div>
                      </div>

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

      {/* Subtle Footer */}
      <footer className="border-t border-slate-900 py-8 text-center text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 space-y-3">
          <p>
            BlurBubble Opt-Out Shield Protocol (RFC-9402) &middot; Offline-First Zero-PII Architecture
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setLegalModalTab('privacy')}
              className="text-slate-400 hover:text-emerald-300 underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalModalTab('terms')}
              className="text-slate-400 hover:text-emerald-300 underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
            >
              Terms &amp; Dual License
            </button>
            <button
              type="button"
              onClick={() => setIsAppStoreLaunchModalOpen(true)}
              className="text-slate-400 hover:text-emerald-300 underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
            >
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
                } catch {
                  // Ignore cancelled share sheet
                }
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

      {/* Real-time iOS/Android-style Smartphone Toast Banner Overlay */}
      <AnimatePresence>
        {activeToast && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            drag="x"
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.65}
            onDragEnd={(event, info) => {
              if (Math.abs(info.offset.x) > 120 || Math.abs(info.velocity.x) > 400) {
                setActiveToast(null);
              }
            }}
            whileDrag={{ scale: 0.98, opacity: 0.8 }}
            className="fixed top-20 right-4 left-4 sm:left-auto sm:right-8 z-50 max-w-sm w-full max-w-[calc(100vw-2rem)] bg-slate-950/95 border border-slate-800 rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.8)] backdrop-blur-xl p-4 overflow-hidden cursor-grab active:cursor-grabbing touch-pan-y select-none"
          >
            {/* Ambient indicator glow */}
            <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${
              activeToast.type === 'blocking' ? 'bg-emerald-500' :
              activeToast.type === 'child_blocking' ? 'bg-purple-500' :
              activeToast.type === 'video_found' ? 'bg-amber-500 animate-pulse' : 
              activeToast.type === 'battery_warning' ? 'bg-rose-500 animate-pulse' : 'bg-blue-500'
            }`} />

            <div className="flex gap-3 pl-1.5">
              <div className="shrink-0 mt-0.5">
                {activeToast.type === 'blocking' && <Shield className="w-5 h-5 text-emerald-400 animate-pulse" />}
                {activeToast.type === 'child_blocking' && <ShieldAlert className="w-5 h-5 text-purple-400 animate-pulse" />}
                {activeToast.type === 'video_found' && <BellRing className="w-5 h-5 text-amber-400" />}
                {activeToast.type === 'video_deleted' && <CheckCircle2 className="w-5 h-5 text-blue-400" />}
                {activeToast.type === 'battery_warning' && <BatteryWarning className="w-5 h-5 text-rose-400 animate-bounce" style={{ animationDuration: '2s' }} />}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-slate-400">
                    {activeToast.type === 'blocking' && '🛡️ Bystander Intercept'}
                    {activeToast.type === 'child_blocking' && '🎒 Child Protection Engaged'}
                    {activeToast.type === 'video_found' && '🌐 Crawler Face Search Match'}
                    {activeToast.type === 'video_deleted' && '✅ CDN Video Blur Secured'}
                    {activeToast.type === 'battery_warning' && '⚠️ Battery Security Warning'}
                  </span>
                  <span className="text-[9px] text-slate-500 shrink-0 font-mono">{activeToast.timestamp}</span>
                </div>
                <h4 className="text-xs font-bold text-white mt-1">{activeToast.title}</h4>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">{activeToast.body}</p>

                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-900/60 text-[10px]">
                  {citizenState.enablePhoneBuzz ? (
                    <span className="text-emerald-400 flex items-center gap-1 font-mono">
                      <Smartphone className="w-3 h-3 animate-bounce" /> Pocket buzz sent!
                    </span>
                  ) : (
                    <span className="text-slate-600 font-mono select-none pointer-events-none">
                      ↔ Swipe to dismiss
                    </span>
                  )}
                  <button
                    onClick={() => setActiveToast(null)}
                    className="text-slate-400 hover:text-white font-bold ml-auto font-sans uppercase tracking-wider bg-slate-900 px-2 py-0.5 rounded cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Smartphone Haptic Pocket Buzz Visualizer */}
      <AnimatePresence>
        {showHapticRings && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-24 right-6 z-50 bg-slate-950/90 border border-slate-800 rounded-2xl p-4 shadow-2xl flex items-center gap-3.5 max-w-xs font-sans text-xs text-slate-300 backdrop-blur"
          >
            {/* Pulsing ring animation */}
            <div className="relative w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
              <Smartphone className={`w-6 h-6 text-emerald-400 ${buzzing ? 'animate-bounce' : ''}`} />
              
              {buzzing && (
                <>
                  <span className="absolute inset-0 rounded-xl border border-emerald-500/60 animate-ping opacity-75"></span>
                  <span className="absolute inset-1 rounded-xl border border-emerald-400/40 animate-ping opacity-50" style={{ animationDelay: '0.3s' }}></span>
                </>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <span className="text-[9px] font-mono text-slate-500 uppercase font-bold block">POCKET HAPTIC CHANNELS</span>
              <span className="text-xs font-bold text-white flex items-center gap-1">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                </span>
                Phone Buzzing (Vibrator)
              </span>
              <p className="text-[10px] text-slate-400 mt-0.5">Two short pulses received (Active Shield Triggered)</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- QUICK ACTIONS FLOATING MENU --- */}
      {activeView === 'citizen' && citizenTab === 'overview' && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 font-sans">
          {/* Expanded Menu */}
          <AnimatePresence>
            {isQuickActionsOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="bg-slate-950/95 border border-slate-800/80 rounded-2xl p-4 shadow-2xl w-72 backdrop-blur-xl flex flex-col gap-3 glow-emerald text-white"
              >
                <div className="border-b border-slate-900 pb-2 flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400">⚡ Core Quick Actions</span>
                  <span className="text-[9px] text-slate-500 font-mono">1-TAP SHORTCUTS</span>
                </div>
                
                {/* Action 1: Emergency Shield */}
                <button
                  id="qa-emergency-shield-btn"
                  type="button"
                  onClick={() => {
                    if (citizenState.emergencyPrivacyActive) {
                      deactivateEmergencyShield();
                      setIsQuickActionsOpen(false);
                    } else {
                      setShowEmergencyConfirm(true);
                      setIsQuickActionsOpen(false);
                    }
                  }}
                  className={`flex items-start gap-3 p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    citizenState.emergencyPrivacyActive
                      ? 'bg-red-500/10 border-red-500/40 hover:bg-red-500/20 text-red-200'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-850/80 text-slate-300'
                  }`}
                >
                  <div className={`p-2 rounded-lg shrink-0 ${citizenState.emergencyPrivacyActive ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-slate-800 text-slate-400'}`}>
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Emergency Shield</span>
                      <span className={`text-[8px] font-mono px-1 py-0.2 rounded font-bold uppercase ${citizenState.emergencyPrivacyActive ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-slate-850 text-slate-500'}`}>
                        {citizenState.emergencyPrivacyActive ? 'ACTIVE' : 'OFF'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">Force maximum optical opt-out on all nearby hardware.</p>
                  </div>
                </button>

                {/* Action 2: Pause All / Resume Broadcasts */}
                <button
                  id="qa-pause-all-btn"
                  type="button"
                  onClick={() => {
                    const isCurrentlyBroadcasting = citizenState.isBroadcasting;
                    if (isCurrentlyBroadcasting) {
                      setCitizenState({
                        ...citizenState,
                        isBroadcasting: false,
                        emergencyPrivacyActive: false
                      });
                      addLog({
                        deviceModel: 'ALL_NEARBY_DEVICES',
                        action: 'ignored',
                        shieldApplied: 'NONE (PAUSED)',
                        distance: 0,
                        rotatedId: 'STANDBY_MODE_ACTIVE'
                      });
                      triggerAlert(
                        '🚫 Privacy Broadcast Paused',
                        'Your localized privacy shield signal has been temporarily deactivated. Nearby cameras can record normally.',
                        'battery_warning'
                  );
                    } else {
                      setCitizenState({
                        ...citizenState,
                        isBroadcasting: true
                      });
                      addLog({
                        deviceModel: 'ALL_NEARBY_DEVICES',
                        action: 'censored',
                        shieldApplied: 'STRICT BLUR',
                        distance: 0,
                        rotatedId: 'REACTIVE_BROADCAST_ACTIVE'
                      });
                      triggerAlert(
                        '🟢 Privacy Broadcast Resumed',
                        'Your localized 12m privacy boundary signal is active. All complying smart recorders will censor your face.',
                        'blocking'
                      );
                    }
                    setIsQuickActionsOpen(false);
                  }}
                  className={`flex items-start gap-3 p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    !citizenState.isBroadcasting
                      ? 'bg-amber-500/10 border-amber-500/40 hover:bg-amber-500/20 text-amber-200'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-850/80 text-slate-300'
                  }`}
                >
                  <div className={`p-2 rounded-lg shrink-0 ${!citizenState.isBroadcasting ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'}`}>
                    <EyeOff className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{citizenState.isBroadcasting ? 'Pause All' : 'Resume Broadcast'}</span>
                      <span className={`text-[8px] font-mono px-1 py-0.2 rounded font-bold uppercase ${!citizenState.isBroadcasting ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                        {citizenState.isBroadcasting ? 'BROADCASTING' : 'PAUSED'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">Toggle RF emissions and smart shield opt-out broadcasts.</p>
                  </div>
                </button>

                {/* Action 3: Deep Scan */}
                <button
                  id="qa-deep-scan-btn"
                  type="button"
                  onClick={startDeepScan}
                  className="flex items-start gap-3 p-2.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-850/80 text-slate-300 text-left transition cursor-pointer group/ds w-full"
                >
                  <div className="p-2 rounded-lg bg-slate-800 text-slate-400 group-hover/ds:bg-emerald-500/20 group-hover/ds:text-emerald-400 shrink-0 transition">
                    <RefreshCw className="w-4 h-4 group-hover/ds:animate-spin" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-bold block text-white group-hover/ds:text-emerald-400 transition">Deep Scan</span>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">Conduct live 2.4GHz spectrum checks and platform database audits.</p>
                  </div>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Floating Action Button */}
          <button
            id="quick-actions-floating-trigger"
            type="button"
            onClick={() => setIsQuickActionsOpen(!isQuickActionsOpen)}
            className={`flex items-center gap-2 px-4 py-3 rounded-full font-bold text-xs border shadow-2xl transition-all duration-300 cursor-pointer ${
              isQuickActionsOpen
                ? 'bg-emerald-500 text-slate-950 border-emerald-400 scale-105 shadow-emerald-500/20'
                : citizenState.emergencyPrivacyActive
                ? 'bg-red-600 hover:bg-red-500 text-white border-red-500 scale-100 hover:scale-105 shadow-red-500/20 animate-pulse'
                : 'bg-slate-900 hover:bg-slate-850 text-white border-slate-800 hover:border-slate-700 scale-100 hover:scale-105 shadow-[0_10px_30px_rgba(0,0,0,0.6)]'
            }`}
            title="Open Quick Actions floating helper menu"
          >
            <Sparkles className={`w-4 h-4 ${isQuickActionsOpen ? 'animate-spin' : ''}`} style={isQuickActionsOpen ? { animationDuration: '3s' } : undefined} />
            <span>QUICK ACTIONS</span>
            {isQuickActionsOpen ? (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>
        </div>
      )}

      {/* --- DEEP SCAN RADAR FULLSCREEN OVERLAY --- */}
      <AnimatePresence>
        {isDeepScanning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-950/98 backdrop-blur-2xl p-6 font-sans select-none text-white"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.06)_0%,transparent_70%)] pointer-events-none" />
            
            {/* Decorative cyber grid background lines */}
            <div className="absolute inset-0 opacity-5 pointer-events-none bg-[linear-gradient(to_right,#10b981_1px,transparent_1px),linear-gradient(to_bottom,#10b981_1px,transparent_1px)] bg-[size:4rem_4rem]" />
            
            {/* Rotating Radar Sweep */}
            <div className="relative w-72 h-72 rounded-full border border-emerald-500/20 flex items-center justify-center">
              {/* Glowing sweep beam */}
              <div className="absolute inset-1 rounded-full border border-emerald-500/10" />
              <div className="absolute inset-4 rounded-full border border-emerald-500/5" />
              <div className="absolute w-[2px] h-36 bg-gradient-to-t from-transparent via-emerald-500/30 to-emerald-400 origin-bottom bottom-1/2 left-1/2 animate-[spin_3s_linear_infinite]" />
              
              {/* Pulsing Target Reticle */}
              <div className="relative w-24 h-24 rounded-full border-2 border-emerald-500/40 border-dashed animate-[spin_10s_linear_infinite] flex items-center justify-center">
                <div className="w-4 h-4 rounded-full bg-emerald-500 animate-ping absolute" />
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#10b981]" />
              </div>

              {/* Dynamic scanning blips */}
              {deepScanStep >= 2 && (
                <div className="absolute top-16 right-20 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] animate-pulse" />
              )}
              {deepScanStep >= 3 && (
                <div className="absolute bottom-16 left-12 w-2.5 h-2.5 rounded-full bg-purple-400 shadow-[0_0_8px_#c084fc] animate-pulse" style={{ animationDelay: '0.4s' }} />
              )}
              {deepScanStep >= 4 && (
                <div className="absolute bottom-24 right-16 w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24] animate-pulse" style={{ animationDelay: '0.8s' }} />
              )}
              {deepScanStep >= 5 && (
                <div className="absolute top-28 left-16 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" style={{ animationDelay: '1.2s' }} />
              )}
            </div>

            <div className="mt-8 max-w-md w-full text-center space-y-4">
              <div>
                <span className="text-[10px] font-mono font-black text-emerald-400 tracking-widest bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 rounded-full uppercase">
                  SECURE DEEP SCAN IN PROGRESS
                </span>
              </div>
              
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Scanning BlurBubble Shield Frequencies
                </h3>
                <p className="text-xs text-slate-400 h-5 font-mono">
                  {deepScanStatus}
                </p>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 px-1">
                  <span>CHANNELS 1-14 AUDIT</span>
                  <span className="text-emerald-400 font-bold">{deepScanProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800/60 p-[1px]">
                  <motion.div
                    initial={{ width: '0%' }}
                    animate={{ width: `${deepScanProgress}%` }}
                    transition={{ duration: 0.3 }}
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                  />
                </div>
              </div>

              {/* Cyber Logs Console */}
              <div className="bg-black/60 rounded-xl border border-slate-800 p-3 h-28 text-left overflow-hidden font-mono text-[9px] text-slate-400 space-y-1 select-none shadow-2xl relative">
                <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
                <div className="text-slate-500 border-b border-slate-900 pb-1 mb-1.5 flex justify-between uppercase font-bold text-[8px]">
                  <span>Active Spectrum Logs</span>
                  <span className="animate-pulse">🟢 MONITORING</span>
                </div>
                {deepScanStep >= 1 && <div className="text-slate-300">&gt; [RF_CORE] Sweeping 2400-2483.5 MHz... Nominal spectrum coverage.</div>}
                {deepScanStep >= 2 && <div className="text-cyan-400/80">&gt; [BLE_NET] Discovered active broadcast beacon: {citizenState.anonymousId}</div>}
                {deepScanStep >= 3 && <div className="text-slate-300">&gt; [TAGS_AUDIT] {citizenState.registeredEntities.filter(e => e.isActive).length} active smart tags verified and responsive.</div>}
                {deepScanStep >= 4 && <div className="text-cyan-400/80">&gt; [HANDSHAKE] Verification complete: AR Glasses HUD v1.2 complies with RFC-9402.</div>}
                {deepScanStep >= 5 && <div className="text-purple-400/80">&gt; [CDN_INDEXER] Social CDN metadata synced. {citizenState.registeredFaces.length} facial templates registered.</div>}
                {deepScanStep >= 6 && <div className="text-emerald-400 font-bold animate-pulse">&gt; [INTEGRITY] Success. Perimeter hardened. Shield is active.</div>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen Biometric App Lock Overlay */}
      <AnimatePresence>
        {isLocked && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/98 backdrop-blur-2xl flex items-center justify-center p-4 font-sans select-none"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-950 to-rose-950/15 opacity-80 pointer-events-none" />
            
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.9)] overflow-hidden space-y-6"
            >
              {/* Subtle ambient security lock grid */}
              <div className="absolute right-0 top-0 w-24 h-24 bg-rose-500/10 rounded-full blur-2xl -z-10" />
              
              {/* Lock Header */}
              <div className="text-center space-y-2">
                <div className="mx-auto w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 relative">
                  <Lock className="w-6 h-6 animate-pulse" />
                  <span className="absolute inset-0 rounded-full border border-rose-500/30 animate-ping opacity-25" />
                </div>
                <h2 className="text-lg font-bold text-white tracking-tight">BlurBubble Secure Shield</h2>
                <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
                  Dashboard restricted by WebAuthn hardware biometric opt-out guard.
                </p>
              </div>

              {/* Registered Credential Tag */}
              {citizenState.biometricRegistered && (
                <div className="bg-slate-950/60 border border-slate-850 rounded-xl p-3 text-center space-y-1">
                  <span className="text-[9px] uppercase font-mono text-slate-500 font-bold tracking-widest block">Active Key Device</span>
                  <span className="text-xs font-semibold text-rose-300 font-mono">🔑 {citizenState.biometricRelyingParty}</span>
                </div>
              )}

              {/* Error messages if any */}
              {authError && (
                <div className="bg-rose-950/30 border border-rose-900/40 text-rose-400 text-[11px] p-3 rounded-lg leading-relaxed text-center font-mono">
                  ⚠️ {authError}
                </div>
              )}

              {/* Main Interactive Action */}
              <div className="space-y-4">
                
                {/* Fingerprint Touch Area */}
                <button
                  type="button"
                  id="lock-screen-verify-btn"
                  disabled={isAuthenticating}
                  onClick={async () => {
                    setIsAuthenticating(true);
                    setAuthError(null);
                    try {
                      const credBytes = decodeCredentialIdToBuffer(citizenState.biometricCredentialId);
                      if (!navigator.credentials || typeof navigator.credentials.get !== 'function') {
                        throw new Error('WebAuthn assertion API unavailable in this context.');
                      }
                      if (!credBytes) {
                        throw new Error('No hardware passkey credential registered. Please unlock using your PBKDF2 Lock PIN.');
                      }

                      const challenge = new Uint8Array(32);
                      window.crypto.getRandomValues(challenge);

                      const assertion = await navigator.credentials.get({
                        publicKey: {
                          challenge,
                          rpId: window.location.hostname || 'localhost',
                          allowCredentials: [
                            {
                              id: credBytes.buffer as ArrayBuffer,
                              type: 'public-key',
                            },
                          ],
                          userVerification: 'required',
                          timeout: 15000,
                        },
                      });

                      if (assertion) {
                        setIsLocked(false);
                        setPasscodeAttempt('');
                        setShowPasscodeOption(false);
                        setAuthError(null);
                        triggerAlert(
                          'Identity Verified',
                          'Hardware WebAuthn assertion validated. Access granted to Opt-Out Shield Protocol.',
                          'blocking'
                        );
                      }
                    } catch (err: any) {
                      console.warn('WebAuthn Assertion Error:', err);
                      setAuthError(
                        err?.message
                          ? `${err.message} Enter your salted Lock PIN below to unlock.`
                          : 'WebAuthn verification unavailable in this frame. Enter your Lock PIN below.'
                      );
                      if (citizenState.biometricPinHash) {
                        setShowPasscodeOption(true);
                      }
                    } finally {
                      setIsAuthenticating(false);
                    }
                  }}
                  className="w-full relative py-6 bg-slate-950 hover:bg-slate-950/80 border border-slate-800 rounded-2xl flex flex-col items-center justify-center gap-3 group transition-all disabled:opacity-50"
                >
                  <div className="w-14 h-14 rounded-full bg-rose-500/10 border border-rose-500/20 group-hover:border-rose-400/40 flex items-center justify-center transition-all">
                    <Fingerprint className="w-7 h-7 text-rose-400 group-hover:scale-105 transition-all" />
                  </div>
                  <span className="text-xs font-bold text-white tracking-wide">
                    {isAuthenticating ? 'Accessing Secure Enclave...' : 'Scan Passkey / Biometrics'}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Click to trigger hardware WebAuthn prompt
                  </span>
                </button>

                {/* Salted PBKDF2 PIN Verification Option */}
                {showPasscodeOption ? (
                  <div className="space-y-3 bg-slate-950/50 p-4 rounded-xl border border-slate-850 transition-all">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">PBKDF2 Lock PIN</span>
                      <button
                        type="button"
                        onClick={() => setShowPasscodeOption(false)}
                        className="text-[10px] text-rose-400 hover:underline"
                      >
                        Use Biometrics
                      </button>
                    </div>

                    {citizenState.biometricPinHash ? (
                      <form
                        className="flex gap-2"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const ok = await verifyAppLockPin(passcodeAttempt, citizenState.biometricPinHash);
                          if (ok) {
                            setIsLocked(false);
                            setPasscodeAttempt('');
                            setShowPasscodeOption(false);
                            setAuthError(null);
                            triggerAlert('Access Granted', 'PBKDF2 Lock PIN verified.', 'blocking');
                          } else {
                            setAuthError('Incorrect Lock PIN. Verification denied.');
                            setPasscodeAttempt('');
                          }
                        }}
                      >
                        <input
                          id="lock-screen-pin-input"
                          type="password"
                          maxLength={16}
                          value={passcodeAttempt}
                          onChange={(e) => setPasscodeAttempt(e.target.value)}
                          placeholder="Enter your PIN"
                          className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-center text-sm font-bold tracking-widest text-white focus:outline-none focus:border-rose-500"
                        />
                        <button
                          id="lock-screen-pin-submit"
                          type="submit"
                          className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 font-bold text-xs px-3 rounded-lg"
                        >
                          Unlock
                        </button>
                      </form>
                    ) : (
                      <p className="text-[11px] text-amber-300 font-mono">
                        No local Lock PIN has been configured. Scan your registered hardware WebAuthn passkey above to unlock.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setShowPasscodeOption(true)}
                      className="text-[10px] text-slate-500 hover:text-slate-300 font-mono underline uppercase tracking-wider"
                    >
                      Unlock With PBKDF2 PIN
                    </button>
                  </div>
                )}

              </div>

              {/* Vault Diagnostic console in Lock Screen */}
              <div className="bg-black/50 rounded-xl p-3.5 border border-slate-950 font-mono text-[9px] text-slate-400 leading-normal space-y-1">
                <div className="text-rose-400 font-bold border-b border-slate-900 pb-1 flex justify-between uppercase">
                  <span>Vault Diagnostics</span>
                  <span>status: LOCKED</span>
                </div>
                <div>[SECURE] Host: {window.location.hostname || "localhost"}</div>
                <div>[SECURE] Sandbox restricted: {window.parent !== window ? 'TRUE (IFRAME)' : 'FALSE'}</div>
                <div>[SECURE] Local PIN Shield: {citizenState.biometricPinHash ? 'PBKDF2-SHA256 ARMED' : 'NOT SET'}</div>
                <div>[SECURE] WebAuthn support: {window.PublicKeyCredential ? 'PRESENT' : 'NOT DETECTED'}</div>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- UNIVERSAL USER FRIENDLY WALKTHROUGH & INTERACTIVE HELP CENTER --- */}
      <AnimatePresence>
        {showHelpCenter && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md"
            onClick={() => setShowHelpCenter(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              className={`w-full max-w-4xl ${citizenState.theme === 'visibility' ? 'bg-zinc-100 border-zinc-300 text-zinc-900' : 'bg-slate-900 border-slate-800 text-white'} border rounded-2xl overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh]`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className={`p-6 border-b ${citizenState.theme === 'visibility' ? 'bg-zinc-200/50 border-zinc-300' : 'bg-slate-950/50 border-slate-800'} flex items-start justify-between gap-4 shrink-0`}>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-blue-400 animate-spin" style={{ animationDuration: '4s' }} />
                      Interactive User Guide
                    </span>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-mono">
                      v1.2 Active
                    </span>
                  </div>
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-blue-400" />
                    Welcome to BlurBubble™ Privacy Hub
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
                    BlurBubble™ is an offline-first system designed to protect your physical identity in public spaces. Use this interactive reference to explore each feature, understand how it works, and trigger live simulations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHelpCenter(false)}
                  className={`p-2 rounded-xl transition border ${citizenState.theme === 'visibility' ? 'bg-zinc-300 hover:bg-zinc-400 border-zinc-400 text-zinc-800' : 'bg-slate-950 hover:bg-slate-850 border-slate-800 text-slate-400 hover:text-white'} text-xs font-bold`}
                  title="Close help guide"
                >
                  ✕ Close
                </button>
              </div>

              {/* Modal Body & Tab Navigation - Bento Grid Layout */}
              <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
                
                {/* Left Side Quick Menu / Tab Options */}
                <div className={`w-full md:w-60 border-b md:border-b-0 md:border-r p-4 space-y-1.5 overflow-y-auto shrink-0 ${citizenState.theme === 'visibility' ? 'bg-zinc-200/30 border-zinc-300' : 'bg-slate-950/20 border-slate-850'}`}>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block mb-2 px-2">
                    Guide Index
                  </span>
                  
                  <button
                    type="button"
                    onClick={() => setGuideCategory('audit')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                      guideCategory === 'audit'
                        ? 'bg-blue-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/20'
                    }`}
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>1. Check Safety Proof</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideCategory('faq')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                      guideCategory === 'faq'
                        ? 'bg-blue-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/20'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4 shrink-0" />
                    <span>2. Easy Q&amp;A Help</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideCategory('hud')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                      guideCategory === 'hud'
                        ? 'bg-blue-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/20'
                    }`}
                  >
                    <Eye className="w-4 h-4 shrink-0" />
                    <span>3. Glasses Test Camera</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideCategory('intro')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                      guideCategory === 'intro'
                        ? 'bg-blue-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/20'
                    }`}
                  >
                    <Sparkle className="w-4 h-4 shrink-0" />
                    <span>4. Learn What This Is</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideCategory('shield')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                      guideCategory === 'shield'
                        ? 'bg-blue-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/20'
                    }`}
                  >
                    <Shield className="w-4 h-4 shrink-0" />
                    <span>5. Safety Shield Setup</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideCategory('tour')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                      guideCategory === 'tour'
                        ? 'bg-emerald-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/20'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>6. Interactive Feature Tour</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideCategory('support')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                      guideCategory === 'support'
                        ? 'bg-cyan-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/20'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    <span>7. Help Desk & Support</span>
                  </button>

                  <div className="pt-4 border-t border-slate-800/60 mt-4 space-y-2">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block px-2">
                      Quick Simulator Tests
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        triggerAlert(
                          'Simulated Shield Breach',
                          'A suspicious un-flagged recording node has approached your perimeter (7.2 meters away). Shield status optimized.',
                          'blocking'
                        );
                      }}
                      className="w-full py-1.5 px-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-lg text-[10px] text-rose-400 text-left font-semibold transition flex items-center gap-1.5"
                    >
                      <span>🚨</span> Trigger Shield Alert
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerAlert(
                          'Smart Tag Shield Engaged',
                          "Bystander camera attempted scanning Lily's school-backpack. Decoy-hash and children opt-out broadcast successfully.",
                          'child_blocking'
                        );
                      }}
                      className="w-full py-1.5 px-2 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 rounded-lg text-[10px] text-purple-400 text-left font-semibold transition flex items-center gap-1.5"
                    >
                      <span>🎒</span> Trigger Child Shield Alert
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerAlert(
                          'Web Crawler Match Found',
                          "Automatic social media indexer matched Paul face-vector signature in a public YouTube video upload. Dispatched compliance requests.",
                          'video_found'
                        );
                      }}
                      className="w-full py-1.5 px-2 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-lg text-[10px] text-blue-400 text-left font-semibold transition flex items-center gap-1.5"
                    >
                      <span>🌐</span> Trigger Crawler Alert
                    </button>
                  </div>
                </div>

                {/* Right Side Details/Content Viewer */}
                <div className="flex-1 p-6 overflow-y-auto space-y-6">
                  
                  {/* Category 1: Welcome & Overview */}
                  {guideCategory === 'intro' && (
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold flex items-center gap-2 text-blue-400">
                          🏡 Introduction to Decentralized Privacy
                        </h4>
                        <p className="text-xs text-slate-400">
                          How BlurBubble guarantees your spatial and facial privacy.
                        </p>
                      </div>

                      <div className="p-4 bg-slate-950/40 border border-slate-800 rounded-xl space-y-2">
                        <h5 className="text-xs font-bold text-white">The Opt-Out Concept</h5>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          BlurBubble utilizes low-power local signals (BLE and Wi-Fi) to broadcast your customized <strong>Privacy Preference Bubble</strong>. This signal is designed to communicate with nearby complying recorders, smart spectacles, and security networks, asking them to automatically blur or replace your profile before video is captured or stored.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 bg-slate-950/20 border border-slate-850 rounded-xl space-y-1.5">
                          <span className="p-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
                            Offline-First Design
                          </span>
                          <p className="text-[11px] text-slate-400 leading-normal">
                            All cryptographic calculations and broadcast keys rotate locally on your device. There is no cloud telemetry, tracking, or user surveillance.
                          </p>
                        </div>
                        <div className="p-3.5 bg-slate-950/20 border border-slate-850 rounded-xl space-y-1.5">
                          <span className="p-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold">
                            Zero-Knowledge ID
                          </span>
                          <p className="text-[11px] text-slate-400 leading-normal">
                            Your broadcast identifier shifts anonymously every 15 minutes, preventing physical trackers or signal sniffers from auditing your locations.
                          </p>
                        </div>
                      </div>

                      <div className="p-4 bg-blue-500/5 border border-blue-500/20 rounded-xl space-y-2">
                        <h5 className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
                          <span>💡</span> How to explore this simulation app:
                        </h5>
                        <div className="space-y-2 text-xs text-slate-300">
                          <div className="flex items-start gap-2">
                            <span className="text-blue-400 font-bold">Step A:</span>
                            <span>Navigate to <strong>Citizen Settings</strong> (active view). Select a Censor Shield Mode (e.g., Magic Removal or Strict Blur).</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-blue-400 font-bold">Step B:</span>
                            <span>Change the broadcast range. Notice the immediate real-time calculations.</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-blue-400 font-bold">Step C:</span>
                            <span>Switch to <strong>Glasses Viewfinder</strong> and observe the simulated street people or webcam to visualize how nearby smart glasses apply the censorship layers instantly!</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 2: Citizen Settings */}
                  {guideCategory === 'shield' && (
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold flex items-center gap-2 text-emerald-400">
                          <Shield className="w-4 h-4" />
                          Citizen Settings &amp; Personal Protections
                        </h4>
                        <p className="text-xs text-slate-400">
                          Understanding the features inside the primary dashboard.
                        </p>
                      </div>

                      <div className="space-y-3">
                        <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-1.5">
                          <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Radio className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
                            Active Signal Broadcasting
                          </h5>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            Toggling 'Broadcasting' turns on low-power BLE advertise parameters. By increasing your range (meters), you grow your defensive privacy bubble. If smart spectacles enter this radius, they receive your rolling cryptographic identifier.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-1.5">
                          <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Smile className="w-3.5 h-3.5 text-purple-400" />
                            Facial Registry &amp; Vector Vectors
                          </h5>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            Rather than storing actual images, BlurBubble converts your facial features into an encrypted 128-dimensional vector hash. Recording drones or public platform indexers match this hash locally to automatically mask your face without having access to your image files.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-1.5">
                          <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-amber-400" />
                            Smart Protection Tags (Wearables &amp; Pets)
                          </h5>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            Add custom beacons to secure valuables, backpacks, family members, or pets. This extends your shield coverage to children or smart items, forcing third-party lenses to automatically apply censorship filters over them.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-1.5">
                          <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                            WiFi Automation triggers (SSID rules)
                          </h5>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            Create rules to transition your security posture dynamically based on connected SSIDs. For instance, set broadcasting to automatic "Low" in your trusted home WiFi network to conserve battery.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 3: Glasses Viewfinder */}
                  {guideCategory === 'hud' && (
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold flex items-center gap-2 text-amber-400">
                          <Eye className="w-4 h-4" />
                          Glasses Viewfinder &amp; HUD Simulation
                        </h4>
                        <p className="text-xs text-slate-400">
                          Visualizing compliance through the eyes of recording hardware.
                        </p>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed">
                        To test how BlurBubble behaves in the real world, the <strong>Glasses Viewfinder</strong> simulates compliance overlays from the perspective of an onboard AI wearer.
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-2">
                          <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Camera className="w-3.5 h-3.5 text-blue-400" />
                            Street Simulator
                          </h5>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Observe pedestrians walking in public. As they approach, the HUD detects their registered privacy beacons and places automatic real-time blurs, pixelation filters, or black bar blocks on them instantly.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-2">
                          <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Smartphone className="w-3.5 h-3.5 text-purple-400" />
                            Webcam Sandbox
                          </h5>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Toggle your computer webcam to act as a recording glasses lens. Drag the focus circle over your face to simulate how complying edge-computing smart lenses apply dynamic real-time blur layers over you!
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-2">
                          <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Cpu className="w-3.5 h-3.5 text-amber-400" />
                            BLE Device Scanner
                          </h5>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Inspect nearby recording nodes (Ray-Ban glasses, DJI drones, Sony security rigs) sweep signals, and execute compliance handshakes to enforce localized digital guidelines.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-2">
                          <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-red-400" />
                            RF Signal Heatmap
                          </h5>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Visualize the wireless signal coverage of your anonymous beacon. Track localized privacy metrics, channel noise, and device density in real-time.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 4: Audit & Crawler */}
                  {guideCategory === 'audit' && (
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold flex items-center gap-2 text-indigo-400">
                          <FileText className="w-4 h-4" />
                          Compliance Audit &amp; Platform Crawler
                        </h4>
                        <p className="text-xs text-slate-400">
                          Ensuring protection across streaming services and auditing log files.
                        </p>
                      </div>

                      <div className="space-y-3">
                        <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-1.5">
                          <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span>🌐</span> Decentralized Platform Web Crawler
                          </h5>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            Our automatic background crawler constantly sweeps streaming platforms like YouTube, TikTok, and Instagram for unconsented face captures. If a matched facial biometric is discovered, BlurBubble automatically coordinates direct API compliance requests to blur or obscure your video segments retroactive.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-1.5">
                          <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Activity className="w-3.5 h-3.5 text-emerald-400" />
                            Logs &amp; History Audit
                          </h5>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            Track every single simulated bypass handshake, opt-out compliance exchange, or proximity sensor scan. Logs are kept in a local, zero-knowledge on-device ledger, allowing you to trace who approached your privacy perimeter and which shield was applied.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 5: FAQs */}
                  {guideCategory === 'faq' && (
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold flex items-center gap-2 text-blue-400">
                          ❓ Frequently Asked Questions &amp; Help
                        </h4>
                        <p className="text-xs text-slate-400">
                          Common user questions and operational troubleshooting tips.
                        </p>
                      </div>

                      <div className="space-y-3 divide-y divide-slate-800/60">
                        <div className="pt-2 space-y-1">
                          <h5 className="text-xs font-bold text-white">Q: Do nearby cameras need cellular connection to blur my face?</h5>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            No! Complying smart glasses and security systems execute matching filters directly on their local edge processors (NPU/APU), recognizing your BLE broadcast anonymously even when cellular network is offline.
                          </p>
                        </div>

                        <div className="pt-3 space-y-1">
                          <h5 className="text-xs font-bold text-white">Q: How does the App Privacy Lock &amp; PIN work?</h5>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            There is no hardcoded default PIN. When configuring Privacy Lock in Tactical Pro Mode, you set your own personal Lock PIN (protected locally with a 100,000-iteration salted PBKDF2-SHA256 hash) or enroll a real platform WebAuthn passkey (Touch ID / Face ID / Windows Hello).
                          </p>
                        </div>

                        <div className="pt-3 space-y-1">
                          <h5 className="text-xs font-bold text-white">Q: Is the webcam mode real?</h5>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            Yes! Clicking 'Activate Webcam Sandbox' connects to your computer camera locally. No image is transmitted anywhere, keeping your face completely private while illustrating dynamic real-time video censorship and EXIF-stripped snapshots.
                          </p>
                        </div>

                        <div className="pt-3 space-y-1">
                          <h5 className="text-xs font-bold text-white">Q: How can I clear all data?</h5>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            You can click "Factory Reset" in the top bar from any view. This immediately purges all registered face vectors, Lock PIN hashes, SSIDs rules, wearable tags, IndexedDB identity keys, and compliance logs from browser storage.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 6: Interactive Feature Tour */}
                  {guideCategory === 'tour' && (() => {
                    const completedCount = Object.values(tourSteps).filter(Boolean).length;
                    const totalSteps = Object.keys(tourSteps).length;
                    const pct = Math.round((completedCount / totalSteps) * 100);
                    return (
                      <div className="space-y-5">
                        <div className="space-y-1">
                          <h4 className="text-sm font-bold flex items-center gap-2 text-emerald-400">
                            <Sparkles className="w-4 h-4 text-emerald-400 animate-spin" style={{ animationDuration: '6s' }} />
                            Interactive Application Walkthrough
                          </h4>
                          <p className="text-xs text-slate-400">
                            Complete these key simulation exercises to master the BlurBubble privacy controls.
                          </p>
                        </div>

                        {/* Interactive Progress Bar */}
                        <div className="p-4 bg-slate-950/40 border border-slate-800 rounded-xl space-y-2">
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-slate-400 font-semibold">ECOSYSTEM MASTERY PROGRESS</span>
                            <span className="text-emerald-400 font-bold">{pct}% ({completedCount}/{totalSteps} Steps)</span>
                          </div>
                          <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-850">
                            <div 
                              className="bg-gradient-to-r from-emerald-500 to-cyan-400 h-full rounded-full transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          {pct === 100 && (
                            <motion.div 
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-[11px] text-emerald-400 font-bold flex items-center gap-2 mt-2"
                            >
                              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 animate-bounce" />
                              <span>Ecosystem Mastery Complete! You have successfully tested and configured every core privacy layer.</span>
                            </motion.div>
                          )}
                        </div>

                        {/* Steps Checklist */}
                        <div className="space-y-3">
                          {[
                            {
                              id: 'shieldActivated',
                              label: '🛡️ Activate Shield Broadcast',
                              desc: 'Turn on broadcasting to begin emitting active decoy-hashes and personal protection beacons.',
                              actionLabel: 'Go to Overview ➔',
                              target: () => {
                                handleLaunchApp('citizen', 'overview');
                                setShowHelpCenter(false);
                              }
                            },
                            {
                              id: 'osLauncherOpened',
                              label: '📱 Launch OS Home Screen',
                              desc: 'Enable the simulated smartphone disguise to reveal the customizable widgets and floating dock.',
                              actionLabel: 'Launch OS OS ➔',
                              target: () => {
                                setCitizenState(prev => ({ ...prev, disguiseUiActive: true }));
                                setShowHelpCenter(false);
                              }
                            },
                            {
                              id: 'webcamTested',
                              label: '📷 Test webcam Face Blur',
                              desc: 'Open the Live Webcam Sandbox and position the target overlay to observe complies filter rendering.',
                              actionLabel: 'Open Webcam HUD ➔',
                              target: () => {
                                handleLaunchApp('glasses', 'webcam');
                                setShowHelpCenter(false);
                              }
                            },
                            {
                              id: 'complianceChecked',
                              label: '🔍 Check Official Audit Proof',
                              desc: 'Inspect regulatory certificates, decrypted ECC keys, and compliance verification receipts.',
                              actionLabel: 'Open Audit Page ➔',
                              target: () => {
                                handleLaunchApp('audit', 'main');
                                setShowHelpCenter(false);
                              }
                            },
                            {
                              id: 'ticketSubmitted',
                              label: '📝 Submit Feedback Ticket',
                              desc: 'Send a simulated customer feedback, bug report, or feature request to our server support desk.',
                              actionLabel: 'Go to Help Desk ➔',
                              target: () => {
                                setGuideCategory('support');
                              }
                            },
                            {
                              id: 'diagnosticsRun',
                              label: '⚙️ Run Hardware Self-Test',
                              desc: 'Initialize the full hardware transceiver self-test to verify local NPU and BLE frequencies.',
                              actionLabel: 'Run self-test ➔',
                              target: () => {
                                setGuideCategory('support');
                              }
                            }
                          ].map((step) => {
                            const isDone = (tourSteps as any)[step.id];
                            return (
                              <div 
                                key={step.id} 
                                className={`p-3.5 rounded-xl border transition flex items-start justify-between gap-4 ${
                                  isDone 
                                    ? 'bg-emerald-950/10 border-emerald-500/25 text-slate-300' 
                                    : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700'
                                }`}
                              >
                                <div className="flex gap-3">
                                  <div className="mt-0.5 shrink-0">
                                    {isDone ? (
                                      <div className="w-5 h-5 rounded-full bg-emerald-500/10 border-2 border-emerald-500 flex items-center justify-center text-emerald-400">
                                        <Check className="w-3.5 h-3.5 font-black" />
                                      </div>
                                    ) : (
                                      <div className="w-5 h-5 rounded-full border-2 border-slate-700 flex items-center justify-center text-slate-500" />
                                    )}
                                  </div>
                                  <div className="space-y-0.5 text-left">
                                    <h5 className={`text-xs font-bold ${isDone ? 'text-slate-200 line-through font-normal' : 'text-slate-300'}`}>
                                      {step.label}
                                    </h5>
                                    <p className="text-[11px] text-slate-400 leading-normal font-normal">{step.desc}</p>
                                  </div>
                                </div>
                                {!isDone && (
                                  <button
                                    onClick={step.target}
                                    className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 hover:text-white font-mono text-[9px] uppercase tracking-wide shrink-0 transition"
                                  >
                                    {step.actionLabel}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Category 7: Support & Help Desk */}
                  {guideCategory === 'support' && (
                    <div className="space-y-6">
                      <div className="space-y-1 text-left">
                        <h4 className="text-sm font-bold flex items-center gap-2 text-cyan-400">
                          <MessageSquare className="w-4 h-4 text-cyan-400" />
                          BlurBubble Help Desk &amp; Console
                        </h4>
                        <p className="text-xs text-slate-400">
                          Submit system tickets, run hardware calibrations, or reset local database states.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        
                        {/* Panel A: Submit Ticket Form */}
                        <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-4 text-left">
                          <h5 className="text-xs font-bold text-slate-200 border-b border-slate-900 pb-2 flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-cyan-400" />
                            Submit Helpdesk Ticket
                          </h5>

                          {feedbackSuccess ? (
                            <motion.div 
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="p-4 bg-cyan-950/20 border border-cyan-500/20 rounded-lg text-center space-y-2"
                            >
                              <div className="w-8 h-8 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto">
                                <Check className="w-4 h-4 font-black" />
                              </div>
                              <p className="text-xs font-bold text-slate-200">Ticket Submitted Successfully!</p>
                              <p className="text-[10px] text-slate-400 leading-normal font-normal">Your issue has been logged into the dynamic activity ledger. We are processing your request.</p>
                              <button
                                onClick={() => setFeedbackSuccess(false)}
                                className="mt-2 text-[10px] text-cyan-400 underline font-bold"
                              >
                                Submit another ticket
                              </button>
                            </motion.div>
                          ) : (
                            <form 
                              onSubmit={(e) => {
                                e.preventDefault();
                                if (!feedbackMessage.trim()) return;
                                setIsSubmittingFeedback(true);
                                setTimeout(() => {
                                  const ticketNum = `T-${Math.floor(1000 + Math.random() * 9000)}`;
                                  const newTicket = {
                                    id: `ticket-${Date.now()}`,
                                    category: feedbackCategory,
                                    message: feedbackMessage,
                                    email: feedbackEmail || 'overly.averted@icloud.com',
                                    status: 'open' as const,
                                    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
                                    ticketNum
                                  };
                                  setSupportTickets(prev => [newTicket, ...prev]);
                                  addLog({
                                    deviceModel: 'SYSTEM_SUPPORT_DESK',
                                    action: 'censored',
                                    shieldApplied: `SUPPORT TICKET SUBMITTED (${ticketNum})`,
                                    distance: 0,
                                    rotatedId: ticketNum
                                  });
                                  setTourSteps((prev: any) => ({ ...prev, ticketSubmitted: true }));
                                  setIsSubmittingFeedback(false);
                                  setFeedbackSuccess(true);
                                  setFeedbackMessage('');
                                }, 1200);
                              }}
                              className="space-y-3"
                            >
                              <div className="space-y-1">
                                <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">Contact Email</label>
                                <input
                                  type="email"
                                  required
                                  value={feedbackEmail}
                                  onChange={(e) => setFeedbackEmail(e.target.value)}
                                  placeholder="user@example.com"
                                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-white focus:outline-none focus:border-cyan-500 transition font-normal"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">Request Type</label>
                                <select
                                  value={feedbackCategory}
                                  onChange={(e) => setFeedbackCategory(e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 transition"
                                >
                                  <option value="Feature Request">💡 Feature Request</option>
                                  <option value="Bug Report">🐛 Bug Report</option>
                                  <option value="Hardware Help">🕶️ Smart Glasses Help</option>
                                  <option value="General Question">❓ General Inquiry</option>
                                </select>
                              </div>

                              <div className="space-y-1">
                                <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">Describe Your Issue</label>
                                <textarea
                                  required
                                  rows={3}
                                  value={feedbackMessage}
                                  onChange={(e) => setFeedbackMessage(e.target.value)}
                                  placeholder="What do you want us to add, help you with, or fix?"
                                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition resize-none font-normal"
                                />
                              </div>

                              <button
                                type="submit"
                                disabled={isSubmittingFeedback}
                                className="w-full py-2 bg-cyan-500 hover:bg-cyan-600 disabled:bg-cyan-900/40 text-slate-950 font-bold text-xs rounded-lg transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                              >
                                {isSubmittingFeedback ? (
                                  <>
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    Encrypting & Sending...
                                  </>
                                ) : (
                                  <>Encrypt & Submit Ticket</>
                                )}
                              </button>
                            </form>
                          )}
                        </div>

                        {/* Panel B: Live Diagnostics Terminal */}
                        <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4 text-left">
                          <div className="space-y-2">
                            <h5 className="text-xs font-bold text-slate-200 border-b border-slate-900 pb-2 flex items-center justify-between">
                              <span className="flex items-center gap-1.5 font-sans font-bold">
                                <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                                Hardware Diagnostics Self-Test
                              </span>
                              {isDiagnosticsRunning && (
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                              )}
                            </h5>

                            {/* Simulated Terminal Monitor */}
                            <div className="bg-slate-950 border border-slate-900 rounded-lg p-3 min-h-[140px] max-h-[160px] overflow-y-auto space-y-1.5 font-mono select-text text-left">
                              {diagnosticsLogs.length > 0 ? (
                                diagnosticsLogs.map((log, i) => (
                                  <div key={i} className="text-[9px] text-emerald-400 leading-normal border-b border-slate-900/30 pb-0.5 font-mono">
                                    {log}
                                  </div>
                                ))
                              ) : (
                                <p className="text-[10px] text-slate-500 leading-normal font-mono font-normal">
                                  System idle. Click "Run Diagnostics" to perform full RF calibration, BLE channel testing, and verify face-vector latency parameters.
                                </p>
                              )}
                              {isDiagnosticsRunning && (
                                <div className="text-[9px] text-cyan-400 font-bold animate-pulse font-mono">
                                  ⚙️ SYSTEM SCANNING IN PROGRESS...
                                </div>
                              )}
                            </div>

                            {/* Progress bar for diagnostics */}
                            {isDiagnosticsRunning && (
                              <div className="space-y-1">
                                <div className="w-full bg-slate-900 rounded-full h-1 overflow-hidden">
                                  <div className="bg-emerald-500 h-full rounded-full transition-all duration-300" style={{ width: `${diagnosticsProgress}%` }} />
                                </div>
                              </div>
                            )}
                          </div>

                          <button
                            onClick={runSystemDiagnostics}
                            disabled={isDiagnosticsRunning}
                            className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-900/40 text-slate-950 font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isDiagnosticsRunning ? 'animate-spin' : ''}`} />
                            Run Hardware Self-Test
                          </button>
                        </div>

                      </div>

                      {/* Panel C: Submitted tickets and factory reset */}
                      <div className="space-y-4 pt-4 border-t border-slate-800/60 text-left">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          
                          {/* Tickets registry */}
                          <div className="space-y-2">
                            <h6 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Submitted Tickets Ledger</h6>
                            <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                              {supportTickets.map((ticket) => (
                                <div key={ticket.id} className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-lg space-y-1 font-sans text-left font-normal text-slate-300">
                                  <div className="flex items-center justify-between text-[10px]">
                                    <span className="font-mono font-bold text-slate-300 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                                      {ticket.ticketNum}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded-full font-bold uppercase tracking-wider font-mono text-[8px] ${
                                      ticket.status === 'resolved'
                                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                        : ticket.status === 'investigating'
                                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                        : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 animate-pulse'
                                    }`}>
                                      {ticket.status}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-slate-200 line-clamp-1">"{ticket.message}"</p>
                                  <div className="flex items-center justify-between text-[8px] text-slate-500 font-mono">
                                    <span>Category: {ticket.category}</span>
                                    <span>{ticket.timestamp}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Factory Reset Recovery */}
                          <div className="p-4 bg-rose-950/10 border border-rose-500/10 hover:border-rose-500/30 rounded-xl space-y-2 text-left transition duration-300">
                            <h6 className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                              <span>⚠️</span> Factory Restore &amp; Wipe Cache
                            </h6>
                            <p className="text-[10px] text-slate-400 leading-normal font-normal">
                              Purge customized SSIDs, reset face registration vectors, clear all active system logs, and restore default parameters. This action is irreversible.
                            </p>
                            <button
                              onClick={() => {
                                if (confirm('Are you absolutely sure you want to perform a hard factory reset? This will restore original parameters, remove your tickets, and clear all active activity logs.')) {
                                  handleSystemFactoryReset();
                                }
                              }}
                              className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 hover:text-slate-950 border border-rose-500/20 text-rose-400 text-[10px] font-bold transition duration-200 cursor-pointer"
                            >
                              Double-Lock Factory Reset
                            </button>
                          </div>

                        </div>
                      </div>

                    </div>
                  )}

                </div>

              </div>

              {/* Modal Footer */}
              <div className={`p-4 border-t ${citizenState.theme === 'visibility' ? 'bg-zinc-200 border-zinc-300' : 'bg-slate-950/60 border-slate-800'} flex items-center justify-between gap-4 shrink-0`}>
                <span className="text-[10px] text-slate-500 font-sans hidden sm:inline">
                  Click anywhere outside, or hit Close to resume testing the simulation.
                </span>
                <button
                  type="button"
                  onClick={() => setShowHelpCenter(false)}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-slate-950 font-bold transition text-xs shadow-lg shadow-blue-500/15"
                >
                  I Understand, Let's Test It!
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Emergency Shield Confirmation Dialog */}
      <AnimatePresence>
        {showEmergencyConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="bg-slate-950 border border-red-500/40 rounded-2xl p-6 shadow-2xl w-full max-w-lg overflow-hidden relative"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-rose-500 to-red-500" />
              
              <div className="flex items-start gap-4">
                <div className="p-3 bg-red-500/10 text-red-400 border border-red-500/30 rounded-xl shrink-0 animate-pulse">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-extrabold uppercase tracking-widest text-red-400 font-mono flex items-center gap-2">
                    ⚠️ ENGAGE EMERGENCY SHIELD PROTOCOL?
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    Warning: Engaging the Emergency Shield activates full localized RF/Optical opt-out defenses. This forces peer hardware to drop connection logs and restricts automated scanning arrays.
                  </p>
                </div>
              </div>

              {/* Systems Affected Breakdown */}
              <div className="mt-5 border border-slate-900 bg-slate-900/30 rounded-xl p-4 space-y-3">
                <span className="text-[9px] font-extrabold uppercase tracking-wider font-mono text-slate-500 block border-b border-slate-900 pb-1.5">
                  SYSTEMS & COUNTERMEASURES IMPACT SUMMARY
                </span>

                <div className="space-y-2.5">
                  {/* System 1 */}
                  <div className="flex items-start gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0 animate-ping" />
                    <div>
                      <span className="text-[10px] font-bold text-slate-200 block font-mono">📡 RF & BLE Beacons (Peak Transmission Power)</span>
                      <span className="text-[9px] text-slate-500 block leading-normal">
                        Switches RF power to absolute maximum (+12dBm) for persistent 30m broadcast saturation.
                      </span>
                    </div>
                  </div>

                  {/* System 2 */}
                  <div className="flex items-start gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0" />
                    <div>
                      <span className="text-[10px] font-bold text-slate-200 block font-mono">👁️ Optical Obfuscation Engine (Max Opt-out)</span>
                      <span className="text-[9px] text-slate-500 block leading-normal">
                        Upgrades standard selective face-blur to a zero-exceptions, complete opt-out pixelation across all complying recorders.
                      </span>
                    </div>
                  </div>

                  {/* System 3 */}
                  <div className="flex items-start gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0" />
                    <div>
                      <span className="text-[10px] font-bold text-slate-200 block font-mono">⚡ Active Defense Modules Enabled</span>
                      <span className="text-[9px] text-slate-500 block leading-normal">
                        Flashes IR Jammer LEDs, spins the mock LiDAR noise sweep, and engages ultrasonic microphone saturation to distort close-range cameras.
                      </span>
                    </div>
                  </div>

                  {/* System 4 */}
                  <div className="flex items-start gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0" />
                    <div>
                      <span className="text-[10px] font-bold text-slate-200 block font-mono">🧹 Strict Zero-Retention Compliance</span>
                      <span className="text-[9px] text-slate-500 block leading-normal">
                        Instructs any participating local logs and networks to clear all caching registers immediately.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dialogue Actions */}
              <div className="mt-5 flex flex-col sm:flex-row items-center justify-end gap-2 border-t border-slate-900 pt-4">
                <button
                  type="button"
                  onClick={() => setShowEmergencyConfirm(false)}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800 transition text-[11px] font-bold font-mono text-center cursor-pointer"
                >
                  ABORT PROTOCOL
                </button>
                <button
                  type="button"
                  onClick={() => {
                    activateEmergencyShield();
                  }}
                  className="w-full sm:w-auto px-5 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-[11px] font-mono tracking-wide text-center cursor-pointer border border-red-500 shadow-lg shadow-red-500/25 transition duration-200"
                >
                  ENGAGE EMERGENCY PROTECTION (MAX)
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Suspense fallback={null}>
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
