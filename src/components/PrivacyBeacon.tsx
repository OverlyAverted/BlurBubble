import {
ArrowLeft,
EyeOff,
Hash,
HelpCircle,
Layers,
LayoutGrid,
Radio,
Settings2,
ShieldAlert,
Sliders,
Smile,
Sparkles,
User,
Volume2,
} from 'lucide-react';
import { motion } from 'motion/react';
import React,{ lazy,Suspense,useEffect,useState } from 'react';
import {
DEFAULT_ALLOWED_LIST,
DEFAULT_AUDIO_TAKEDOWNS,
DEFAULT_ESCROW_HOLDERS,
DEFAULT_FAMILY_MEMBERS,
DEFAULT_PERIMETER_SENSORS,
DEFAULT_TAKEDOWNS,
PrivacyModuleEntry,
} from '../data/privacyBeaconMocks';
import { exportAuditLogs } from '../lib/auditLogExport';
import { CitizenState,DetectionLog,EscrowKeyHolder,PerimeterSensor,PrivacyLevel,WebTakedownRecord } from '../types';
import { BeaconModals } from './beacon/BeaconModals';
import { BeaconOverviewTab } from './beacon/BeaconOverviewTab';
import { PrivacyAuditSidebar } from './beacon/PrivacyAuditSidebar';

const BeaconSettingsTab = lazy(() => import('./beacon/BeaconSettingsTab').then(m => ({ default: m.BeaconSettingsTab })));
const BeaconSignalTab = lazy(() => import('./beacon/BeaconSignalTab').then(m => ({ default: m.BeaconSignalTab })));
const BeaconHierarchyAndPerimeterTabs = lazy(() => import('./beacon/BeaconHierarchyAndPerimeterTabs').then(m => ({ default: m.BeaconHierarchyAndPerimeterTabs })));
const BeaconLegalAndComplianceTabs = lazy(() => import('./beacon/BeaconLegalAndComplianceTabs').then(m => ({ default: m.BeaconLegalAndComplianceTabs })));
const BeaconConnectivityAndLockTabs = lazy(() => import('./beacon/BeaconConnectivityAndLockTabs').then(m => ({ default: m.BeaconConnectivityAndLockTabs })));
const PrivacyToolsDirectoryModal = lazy(() => import('./beacon/PrivacyToolsDirectoryModal').then(m => ({ default: m.PrivacyToolsDirectoryModal })));
const BeaconAudioTabs = lazy(() => import('./beacon/BeaconAudioTabs').then(m => ({ default: m.BeaconAudioTabs })));
const BeaconIdentityAndScrubTabs = lazy(() => import('./beacon/BeaconIdentityAndScrubTabs').then(m => ({ default: m.BeaconIdentityAndScrubTabs })));
const GoogleMapsPrivacyRadar = lazy(() => import('./GoogleMapsPrivacyRadar'));
const AppleMapsPrivacyRadar = lazy(() => import('./AppleMapsPrivacyRadar'));

export type BeaconTabId =
  | 'overview' | 'settings' | 'signal' | 'tags' | 'faces' | 'scrub'
  | 'perimeter' | 'retention' | 'escrow' | 'licensing' | 'legal'
  | 'pairing' | 'wifi' | 'biometric' | 'hierarchy' | 'targeted'
  | 'audio_shield' | 'audio_scrub' | 'audio_map' | 'experimental'
  | 'google_maps_radar' | 'apple_maps_radar';

type BeaconCategory = 'defense' | 'rules' | 'hardware' | 'compliance';
type DefenseSubCategory = 'all' | 'signal' | 'acoustic' | 'identity' | 'system';

const CATEGORY_FIRST_TAB: Record<BeaconCategory, BeaconTabId> = {
  compliance: 'legal',
  rules: 'perimeter',
  defense: 'overview',
  hardware: 'licensing',
};

interface PrivacyBeaconProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  logs: DetectionLog[];
  onClearLogs: () => void;
  activeTab?: BeaconTabId;
  onTabChange?: (tab: BeaconTabId) => void;
  onAddLog?: (log: any) => void;
  onTriggerAlert?: (title: string, body: string, type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning') => void;
  alertsMuted?: boolean;
  onSetAlertsMuted?: (muted: boolean) => void;
  onOpenPassport?: () => void;
}

export default function PrivacyBeacon({ state, onChange, logs, onClearLogs, activeTab: externalActiveTab, onTabChange: externalOnTabChange, onAddLog, onTriggerAlert, alertsMuted, onSetAlertsMuted, onOpenPassport }: PrivacyBeaconProps) {
  const [internalActiveTab, setInternalActiveTab] = useState<BeaconTabId>('overview');
  const [showContextHelp, setShowContextHelp] = useState(false);
  const showSignalHistory = !!state.showSignalHistory;
  const showPrivacyImpactScore = !!state.showPrivacyImpactScore;
  const showSignalMap = !!state.showSignalMap;
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);
  const [showWidgetCustomizer, setShowWidgetCustomizer] = useState(false);
  


  // Swipe vs Continuous Scroll Widget Layout states
  const [widgetViewMode, setWidgetViewMode] = useState<'scroll' | 'swipe'>(() => {
    try {
      return (localStorage.getItem('blurBubble_widgetViewMode') as 'scroll' | 'swipe') || 'swipe';
    } catch (e) {
      return 'swipe';
    }
  });
  const [activeWidgetIndex, setActiveWidgetIndex] = useState(0);

  // Compute enabled widgets for layout selection
  const enabledWidgetIds: string[] = [];
  if (showPrivacyImpactScore) enabledWidgetIds.push('privacy-score');
  if (showSignalHistory) enabledWidgetIds.push('signal-history');
  if (!!state.showBatteryWidget) enabledWidgetIds.push('battery-status');
  if (showSignalMap) enabledWidgetIds.push('signal-map');

  // Sync index to keep bounds correct on widget toggle
  useEffect(() => {
    if (activeWidgetIndex >= enabledWidgetIds.length) {
      setActiveWidgetIndex(Math.max(0, enabledWidgetIds.length - 1));
    }
  }, [enabledWidgetIds.length, activeWidgetIndex]);

  useEffect(() => {
    localStorage.setItem('blurBubble_widgetViewMode', widgetViewMode);
  }, [widgetViewMode]);

  const handleSwipeDragEnd = (event: any, info: any) => {
    const swipeThreshold = 50;
    if (info.offset.x < -swipeThreshold) {
      setActiveWidgetIndex(prev => (prev + 1) % Math.max(1, enabledWidgetIds.length));
    } else if (info.offset.x > swipeThreshold) {
      setActiveWidgetIndex(prev => (prev - 1 + enabledWidgetIds.length) % Math.max(1, enabledWidgetIds.length));
    }
  };

  // Bidirectional Emergency Help Alert
  const [activeHelpAlert, setActiveHelpAlert] = useState<{ tagId: string; tagName: string; time: string } | null>(null);

  // Repeating alert chime when son needs help
  useEffect(() => {
    if (!activeHelpAlert) return;

    const interval = setInterval(() => {
      try {
        // @ts-ignore
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        const ctx = new AudioContextClass();
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.type = 'sawtooth'; // piercing & clear
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.linearRampToValueAtTime(880, ctx.currentTime + 0.25); // A5
        osc.frequency.linearRampToValueAtTime(587.33, ctx.currentTime + 0.5);
        
        gainNode.gain.setValueAtTime(0, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.04);
        gainNode.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.35);
        gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
        
        osc.start();
        osc.stop(ctx.currentTime + 0.55);
      } catch (err) {
        console.error("Alarm sound loop error", err);
      }
    }, 900);

    return () => clearInterval(interval);
  }, [activeHelpAlert]);

  const playLocalSoundTest = (soundType: string, volumePercent: number) => {
    try {
      // @ts-ignore
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      const volume = volumePercent / 100;
      gainNode.gain.setValueAtTime(volume * 0.15, ctx.currentTime);
      
      if (soundType === 'sonar_chime') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.6);
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        osc.start();
        osc.stop(ctx.currentTime + 0.62);
      } else if (soundType === 'tactical_click') {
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
      console.error(err);
    }
  };

  const activeTab = externalActiveTab || internalActiveTab;
  const setActiveTab = externalOnTabChange || setInternalActiveTab;

  useEffect(() => {
    try {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch (e) {
      try { window.scrollTo(0, 0); } catch (e2) {}
    }
    const tabToCategoryMap: Record<string, 'defense' | 'rules' | 'hardware' | 'compliance'> = {
      overview: 'defense',
      settings: 'defense',
      signal: 'defense',
      faces: 'defense',
      tags: 'defense',
      wifi: 'defense',
      hierarchy: 'rules',
      perimeter: 'rules',
      biometric: 'rules',
      pairing: 'hardware',
      licensing: 'hardware',
      escrow: 'hardware',
      retention: 'hardware',
      scrub: 'compliance',
      legal: 'compliance'
    };
    const cat = tabToCategoryMap[activeTab];
    if (cat) {
      setSelectedCategory(cat);
    }
  }, [activeTab]);
  
  // --- USER EXPERIENCE SIMPLIFICATION ---
  const [selectedCategory, setSelectedCategory] = useState<'defense' | 'rules' | 'hardware' | 'compliance'>('defense');
  const [defenseSubCategory, setDefenseSubCategory] = useState<'all' | 'signal' | 'acoustic' | 'identity' | 'system'>('all');
  const [helpTopic, setHelpTopic] = useState<string | null>(null);

  // --- FAMILY SHIELD SYNC ---
  const [familyMembers] = useState(DEFAULT_FAMILY_MEMBERS);

  // --- ALLOW WHITE-LIST (PLATFORMS & ACCOUNTS) ---
  const [allowedList, setAllowedList] = useState(DEFAULT_ALLOWED_LIST);

  const [activeThreatIntercept, setActiveThreatIntercept] = useState<{ id: string; target: string; type: string; distance: number } | null>(null);
  const [timeLeft, setTimeLeft] = useState(30);
  
  // Rotating cryptographic key BLE UUID 15-minute countdown
  const [uuidTimeLeft, setUuidTimeLeft] = useState(900);

  // Emergency Coercion Purge states
  const [coercionWipeActive, setCoercionWipeActive] = useState(false);
  const [wipeHoldSeconds, setWipeHoldSeconds] = useState(0);
  const [isHoldingWipe, setIsHoldingWipe] = useState(false);
  
  // Real-time signal strength noise simulation
  const [signalNoise, setSignalNoise] = useState<Record<string, number>>({});
  
  // Perimeter Security states
  const [perimeterSensors, setPerimeterSensors] = useState<PerimeterSensor[]>(DEFAULT_PERIMETER_SENSORS);

  // Retroactive Web Face Scrubber States (DeleteMe for Video)
  const [takedowns, setTakedowns] = useState<WebTakedownRecord[]>(DEFAULT_TAKEDOWNS);

  // Retroactive Web Voice/Audio Scrubber States
  const [audioTakedowns, setAudioTakedowns] = useState<any[]>(DEFAULT_AUDIO_TAKEDOWNS);
  
  // Law Enforcement Escrow Override states
  const [escrowHolders, setEscrowHolders] = useState<EscrowKeyHolder[]>(DEFAULT_ESCROW_HOLDERS);

  const [simulationMode, setSimulationMode] = useState<'real' | 'simulated'>('simulated');
  const [simulatedTime, setSimulatedTime] = useState('08:00');
  const [simulatedDay, setSimulatedDay] = useState('Mon');
  const [activeScheduledSlotName, setActiveScheduledSlotName] = useState<string>('None (Default Behavior)');

  // Smart Scheduling logic checking effect
  useEffect(() => {
    if (!state.smartSchedulingEnabled) {
      setActiveScheduledSlotName('None (Scheduler Disabled)');
      return;
    }

    let currentDayStr = simulatedDay;
    let currentTimeStr = simulatedTime;

    if (simulationMode === 'real') {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      currentTimeStr = `${hh}:${mm}`;

      const daysShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      currentDayStr = daysShort[now.getDay()];
    }

    const slots = state.scheduleSlots || [];
    const activeMatch = slots.find((slot) => {
      if (!slot.isActive) return false;
      if (!slot.days.includes(currentDayStr)) return false;

      const [sh, sm] = slot.startTime.split(':').map(Number);
      const [eh, em] = slot.endTime.split(':').map(Number);
      const [ch, cm] = currentTimeStr.split(':').map(Number);

      const startMin = sh * 60 + sm;
      const endMin = eh * 60 + em;
      const currentMin = ch * 60 + cm;

      if (startMin <= endMin) {
        return currentMin >= startMin && currentMin <= endMin;
      } else {
        // Night-shift overlap midnight
        return currentMin >= startMin || currentMin <= endMin;
      }
    });

    if (activeMatch) {
      setActiveScheduledSlotName(activeMatch.label);
      const updates: Partial<typeof state> = {};
      let needsUpdate = false;

      if (state.isBroadcasting !== activeMatch.broadcastEnabled) {
        updates.isBroadcasting = activeMatch.broadcastEnabled;
        needsUpdate = true;
      }

      if (activeMatch.privacyLevel && state.privacyLevel !== activeMatch.privacyLevel) {
        updates.privacyLevel = activeMatch.privacyLevel;
        needsUpdate = true;
      }

      if (needsUpdate) {
        onChange({
          ...state,
          ...updates
        });

        // Broadcast simulation alert
        const rulesText = `Beacon set to ${activeMatch.broadcastEnabled ? 'ON' : 'OFF'}${activeMatch.privacyLevel ? ` with ${activeMatch.privacyLevel.replace('_', ' ').toUpperCase()} filter` : ''}`;
        window.dispatchEvent(new CustomEvent('trigger-test-alert', { 
          detail: { 
            title: `Smart Schedule Match: ${activeMatch.label}`,
            body: `${rulesText} automatically (Time: ${currentTimeStr}, ${currentDayStr}).`,
            type: 'schedule_update'
          } 
        }));
      }
    } else {
      setActiveScheduledSlotName('None (No active rule matches this time)');
    }
  }, [
    state.smartSchedulingEnabled,
    state.scheduleSlots,
    simulationMode,
    simulatedTime,
    simulatedDay,
    state.isBroadcasting,
    state.privacyLevel,
    onChange
  ]);

  // Rotate Key effect
  useEffect(() => {
    if (!state.isBroadcasting) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
      setUuidTimeLeft((prev) => (prev <= 1 ? 900 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [state.isBroadcasting]);

  useEffect(() => {
    if (timeLeft <= 0) {
      setTimeLeft(30);
      const chars = '0123456789ABCDEF';
      let result = '';
      for (let i = 0; i < 16; i++) {
        result += chars[Math.floor(Math.random() * 16)];
      }
      onChange({
        ...state,
        anonymousId: result,
      });
    }
  }, [timeLeft, state, onChange]);

  // Real-time periodic threat detection and active warning banner scheduler
  useEffect(() => {
    if (!state.isBroadcasting) {
      setActiveThreatIntercept(null);
      return;
    }

    const interval = setInterval(() => {
      // Chance to spawn an active threat intercept alert
      if (Math.random() < 0.45 && !activeThreatIntercept) {
        const models = [
          { type: 'CCTV Neural Core Scan', target: 'CCTV Dome #129', distance: 14 },
          { type: 'Rogue Lidar Sweep', target: 'Rogue Drone #804', distance: 19 },
          { type: 'Smart Lens Face Detection', target: 'Smart Glasses #382', distance: 11 }
        ];
        const chosen = models[Math.floor(Math.random() * models.length)];
        setActiveThreatIntercept({
          id: Math.random().toString(),
          type: chosen.type,
          target: chosen.target,
          distance: chosen.distance
        });
        
        // Push a critical alert event log
        onAddLog?.({
          deviceModel: chosen.target,
          action: 'intercepted',
          shieldApplied: `INTERCEPTED_${chosen.type.toUpperCase().replace(/ /g, '_')}`,
          distance: chosen.distance,
          rotatedId: '0x' + Math.floor(Math.random() * 16777215).toString(16).toUpperCase()
        });
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [state.isBroadcasting, activeThreatIntercept, onAddLog]);

  // Real-time signal strength noise simulation effect
  useEffect(() => {
    if (!state.isBroadcasting) return;

    const interval = setInterval(() => {
      setSignalNoise((prev) => {
        const next: Record<string, number> = { ...prev };
        state.registeredEntities.forEach((tag) => {
          next[tag.id] = Math.random() * 8 - 4;
        });
        return next;
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [state.isBroadcasting, state.registeredEntities]);

  // Coercion Purge logic
  const handleCoercionPurge = () => {
    setCoercionWipeActive(true);
    if (onClearLogs) {
      onClearLogs();
    }
    onChange({
      ...state,
      isBroadcasting: false,
      wifiRules: [],
      registeredFaces: [],
      registeredEntities: [],
      facialRecognitionOptOut: false,
      smartSchedulingEnabled: false,
      wifiRulesEnabled: false,
    });
    setTimeout(() => {
      setCoercionWipeActive(false);
    }, 4500);
  };

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isHoldingWipe) {
      timer = setInterval(() => {
        setWipeHoldSeconds((prev) => {
          if (prev >= 2) {
            clearInterval(timer);
            setIsHoldingWipe(false);
            handleCoercionPurge();
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      setWipeHoldSeconds(0);
    }
    return () => clearInterval(timer);
  }, [isHoldingWipe]);

  const handleExportLogs = async (format: 'csv' | 'pdf' | 'json') => {
    await exportAuditLogs(format, logs, state);
  };

  const privacyOptions: { value: PrivacyLevel; label: string; desc: string; icon: React.ReactNode; colorClass: string }[] = [
    {
      value: 'magic_removal',
      label: 'Generative AI Removal (Magic Eraser)',
      desc: 'Removes your face/body completely from frames using local real-time fill',
      icon: <Sparkles className="w-5 h-5 text-emerald-400" />,
      colorClass: 'border-emerald-500/40 bg-emerald-950/20 text-emerald-400 focus:ring-emerald-500'
    },
    {
      value: 'strict_blur',
      label: 'Strict Blur Filter',
      desc: 'Enforces dense high-radius blur over entire body profile',
      icon: <EyeOff className="w-5 h-5 text-red-400" />,
      colorClass: 'border-red-500/40 bg-red-950/20 text-red-400 focus:ring-red-500'
    },
    {
      value: 'pixelate',
      label: '8-Bit Pixelation Shield',
      desc: 'Slightly stylized 8-bit dynamic pixelation blocks over your face',
      icon: <Layers className="w-5 h-5 text-amber-400" />,
      colorClass: 'border-amber-500/40 bg-amber-950/20 text-amber-400 focus:ring-amber-500'
    },
    {
      value: 'emoji',
      label: 'Interactive Avatar Overlay',
      desc: 'Overlays a dynamic privacy shield avatar above your posture',
      icon: <ShieldAlert className="w-5 h-5 text-blue-400" />,
      colorClass: 'border-blue-500/40 bg-blue-950/20 text-blue-400 focus:ring-blue-500'
    },
    {
      value: 'black_bar',
      label: 'Censored Eyes Bar',
      desc: 'Traditional deep-black bar covering eye coordinates',
      icon: <Hash className="w-5 h-5 text-purple-400" />,
      colorClass: 'border-purple-500/40 bg-purple-950/20 text-purple-400 focus:ring-purple-500'
    },
    {
      value: 'none',
      label: 'Opt-In Discovery Active',
      desc: 'Temporarily pauses all shields to broadcast your social discovery links',
      icon: <Smile className="w-5 h-5 text-sky-400" />,
      colorClass: 'border-sky-500/40 bg-sky-950/20 text-sky-400 focus:ring-sky-500'
    }
  ];

  const ALL_PRIVACY_MODULES: PrivacyModuleEntry[] = [
    // Visual Defense
    { id: "overview", label: "Main Privacy Shield", icon: "🛡️", category: "defense", subCategory: "signal", desc: "Central interactive privacy beacon and instant protection status", tier: "real", tierLabel: "ECDSA Crypto & Local State", status: state.isBroadcasting ? "ACTIVE" : "STANDBY" },
    { id: "signal", label: "Shield Broadcast Range", icon: "📡", category: "defense", subCategory: "signal", desc: "Adjust Bluetooth/RF opt-out signal propagation distance (1-50m)", tier: "simulator", tierLabel: "RFC-9402 RF Sandbox", status: (state.rangeMeters || 12) + "m" },
    { id: "faces", label: "My Blurred Faces", icon: "👤", category: "defense", subCategory: "identity", desc: "Register face profiles for AI camera recognition opt-out", tier: "real", tierLabel: "Local Profile Vault", count: state.registeredFaces?.length || 0 },
    { id: "tags", label: "Protected Bags & Devices", icon: "🎒", category: "defense", subCategory: "identity", desc: "Attach privacy tags to backpacks, phones, and wearables", tier: "real", tierLabel: "Local Asset Registry", count: state.registeredEntities?.length || 0 },
    { id: "google_maps_radar", label: "Google Maps Privacy Radar", icon: "🗺️", category: "defense", subCategory: "signal", desc: "Spatial Google Maps view with camera threat markers & safe perimeters", tier: "real", tierLabel: "Geolocation + Map API", status: "RADAR" },
    { id: "apple_maps_radar", label: "Apple Maps Privacy Shield", icon: "🍏", category: "defense", subCategory: "signal", desc: "Vector Apple Maps radar with Look Around 360° street view blur", tier: "real", tierLabel: "Geolocation + Vector Map", status: "MAPKIT" },
    { id: "experimental", label: "Experimental Countermeasures", icon: "🧪", category: "defense", subCategory: "identity", desc: "FLIR thermal pulse, retroreflective optical scramblers & LiDAR flood", tier: "simulator", tierLabel: "Optical/IR Sandbox", status: (state.thermalPulseEnabled || state.antiLipReadingEnabled) ? "ACTIVE" : "STANDBY" },

    // Acoustic & Audio Defense
    { id: "targeted", label: "Targeted Audio Defenses", icon: "🔊", category: "acoustic", subCategory: "acoustic", desc: "Directional acoustic shielding to protect yourself without disrupting others", tier: "simulator", tierLabel: "Beamforming Simulator", status: state.targetedShieldingEnabled ? "TARGETED" : "BLANKET" },
    { id: "audio_shield", label: "Acoustic Shield Settings", icon: "🎙️", category: "acoustic", subCategory: "acoustic", desc: "Vocal Scrambler, inaudible watermarking & ultrasonic mic saturation", tier: "simulator", tierLabel: "Acoustic DSP Simulator", status: state.vocalScramblerEnabled ? "SCRAMBLING" : "OFF" },
    { id: "audio_map", label: "Audio Blind Spot Map", icon: "🗺️", category: "acoustic", subCategory: "acoustic", desc: "Map acoustic coverage shadows and microphone interference spheres", tier: "simulator", tierLabel: "Propagation Simulator", status: "SCANNER" },
    { id: "audio_scrub", label: "Podcast Voice Scrubber", icon: "📻", category: "acoustic", subCategory: "acoustic", desc: "Automated takedown requests for voice recordings on audio streams", tier: "simulator", tierLabel: "Stream Takedown Simulator", count: audioTakedowns?.length || 0 },

    // Rules & Spatial Policies
    { id: "perimeter", label: "Safe School Zones & Geofence", icon: "📍", category: "rules", subCategory: "signal", desc: "Automated privacy shields when entering custom map coordinates", tier: "simulator", tierLabel: "Geofence Zone Simulator", count: perimeterSensors?.length || 0 },
    { id: "hierarchy", label: "Rule Priority Hierarchy", icon: "⚖️", category: "rules", subCategory: "signal", desc: "Conflict resolution engine: define which safety rules take priority", tier: "simulator", tierLabel: "Policy Engine Sandbox" },
    { id: "wifi", label: "Home & Work WiFi Triggers", icon: "📶", category: "rules", subCategory: "signal", desc: "Switch shield modes automatically upon connecting to trusted networks", tier: "simulator", tierLabel: "SSID Trigger Simulator", status: state.wifiRulesEnabled ? "AUTO" : "OFF" },
    { id: "biometric", label: "Lock My App (Passkey)", icon: "🔒", category: "rules", subCategory: "identity", desc: "Biometric fingerprint or FaceID lock to prevent unauthorized tampering", tier: "real", tierLabel: "WebAuthn + PBKDF2 Lock", status: state.biometricLockEnabled ? "LOCKED" : "OPEN" },
    { id: "settings", label: "Alerts, Sound & Haptics", icon: "⚙️", category: "rules", subCategory: "system", desc: "Customize tactile vibrations, audible alerts, and notifications", tier: "real", tierLabel: "Web Audio + Vibration API" },

    // Hardware, Legal & Compliance
    { id: "licensing", label: "Safety Lab Certificates", icon: "📋", category: "hardware", subCategory: "licensing", desc: "Official FCC/CE RF safety certificates and radiation test reports", tier: "simulator", tierLabel: "Compliance Cert Registry", count: state.hardwareLicenses?.length || 0 },
    { id: "retention", label: "Zero Data Retention", icon: "💾", category: "hardware", subCategory: "retention", desc: "Configure automatic cryptographic purging of past logs and tokens", tier: "real", tierLabel: "Local Storage Policy" },
    { id: "escrow", label: "Warrant Escrow Keys", icon: "🔑", category: "hardware", subCategory: "escrow", desc: "Review emergency split-key cryptographic escrow under legal warrant", tier: "simulator", tierLabel: "Multi-Sig Escrow Demo", count: escrowHolders?.length || 0 },
    { id: "pairing", label: "Hardware Key Pairing", icon: "🔌", category: "hardware", subCategory: "pairing", desc: "Pair physical Bluetooth fobs, buttons, or badges to trigger sweeps", tier: "real", tierLabel: "Web Bluetooth + Web Serial", count: state.registeredEntities?.filter((e: any) => e.type === "smart_tag" || e.type === "key_fob" || e.type === "airtag" || e.type === "galaxy_tag").length || 0 },
    { id: "scrub", label: "Video Database Takedowns", icon: "🎬", category: "hardware", subCategory: "scrub", desc: "Automated RFC-9402 face removal requests on public video databases", tier: "simulator", tierLabel: "Web Crawler Simulator", count: takedowns?.length || 0 },
    { id: "legal", label: "Privacy Rights Quiz", icon: "📖", category: "hardware", subCategory: "legal", desc: "Interactive educational quiz on camera surveillance laws and legal rights", tier: "simulator", tierLabel: "Interactive Legal Quiz" }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative">
      {/* Control Panel */}
      <div className={`${(state.showAuditLogs || (state.privacyLevel === 'none' && state.isBroadcasting)) ? 'lg:col-span-7' : 'lg:col-span-12'} min-w-0 space-y-6`}>
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-3.5 sm:p-6 backdrop-blur-md relative overflow-hidden">
          


          

          {/* Top Header & Navigation Switcher */}
          {activeTab === "overview" ? (
            /* Streamlined Privacy Shield Bar on Landing Page */
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800/80 mb-6 shadow-lg">
              <div className="flex items-start sm:items-center gap-3 min-w-0 w-full sm:w-auto">
                <div className={`p-2.5 rounded-xl border shrink-0 ${state.isBroadcasting ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.15)]" : "bg-slate-900 text-slate-500 border-slate-800"}`}>
                  <Radio className={`w-4 h-4 ${state.isBroadcasting ? "animate-pulse" : ""}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-white">
                      Privacy Shield Controller
                    </span>
                    <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border shrink-0 ${state.isBroadcasting ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : "bg-slate-850 text-slate-400 border-slate-750"}`}>
                      {state.isBroadcasting ? "TRANSMITTING" : "STANDBY"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400 font-mono mt-0.5">
                    <span>ID: <span className="text-slate-300">{state.anonymousId?.slice(0, 8) || "0xA8F9"}...</span></span>
                    <span>•</span>
                    <span>Range: <span className="text-emerald-400 font-bold">{state.rangeMeters || 12}m</span></span>
                    <span>•</span>
                    <span className="capitalize text-slate-300">{state.privacyLevel?.replace("_", " ") || "Strict Blur"}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                {/* Customize Dashboard Widgets Toggle */}
                <button
                  type="button"
                  onClick={() => setShowWidgetCustomizer(!showWidgetCustomizer)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                    showWidgetCustomizer || enabledWidgetIds.length > 0
                      ? "bg-slate-850 text-slate-200 border-slate-700"
                      : "bg-slate-950/60 text-slate-400 border-slate-850 hover:text-slate-200 hover:border-slate-750"
                  }`}
                  title="Toggle optional dashboard widgets (Score, History, Battery, Map)"
                >
                  <Sliders className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden md:inline">Dashboard Widgets</span>
                  {enabledWidgetIds.length > 0 && (
                    <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded font-mono font-bold border border-emerald-500/30">
                      {enabledWidgetIds.length}
                    </span>
                  )}
                </button>

                {/* Primary Tools & Features Menu Trigger */}
                <button
                  id="open-privacy-tools-menu-btn"
                  type="button"
                  onClick={() => setIsToolsMenuOpen(true)}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.3)] transition font-mono uppercase tracking-wider cursor-pointer"
                  title="Open full menu with all 20+ Privacy Tools & Features"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Tools &amp; Menus</span>
                  <span className="text-[9px] bg-slate-950 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-black">
                    {state.showSimulatorLab ? ALL_PRIVACY_MODULES.length : ALL_PRIVACY_MODULES.filter((m) => m.tier === 'real').length}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            /* Secondary Tab Navigation Bar with Quick Return to Shield */
            <div className="mb-6 space-y-4">
              {/* Back to Privacy Shield Return Bar */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                <button
                  type="button"
                  id="back-to-shield-widget-btn"
                  onClick={() => {
                    setActiveTab("overview");
                    if (externalOnTabChange) externalOnTabChange("overview");
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:border-emerald-500/50 shadow-[0_0_10px_rgba(16,185,129,0.15)] transition cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>← Back to Privacy Shield</span>
                </button>

                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400 min-w-0 max-w-full">
                  <span className="text-[10px] text-slate-500 uppercase font-bold shrink-0">Active Module:</span>
                  <span className="text-white font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-800 flex items-center gap-1.5 min-w-0 max-w-full">
                    <span className="shrink-0">{ALL_PRIVACY_MODULES.find(m => m.id === activeTab)?.icon}</span>
                    <span className="truncate">{ALL_PRIVACY_MODULES.find(m => m.id === activeTab)?.label || activeTab}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsToolsMenuOpen(true)}
                    className="text-[10px] font-bold text-emerald-400 hover:underline cursor-pointer ml-1 shrink-0"
                  >
                    (All Menus)
                  </button>
                </div>
              </div>

              {/* Category Selection Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
                {([
                  { id: 'compliance' as BeaconCategory, label: 'Safe & Legal Rules', icon: '🎬' },
                  { id: 'rules' as BeaconCategory, label: 'When to Block', icon: '⚖️' },
                  { id: 'defense' as BeaconCategory, label: 'My Personal Shield', icon: '🛡️' },
                  { id: 'hardware' as BeaconCategory, label: 'My Connected Gear', icon: '🔌' }
                ]).map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setDefenseSubCategory('all');
                        setActiveTab(CATEGORY_FIRST_TAB[cat.id]);
                      }}
                      className={`min-h-[44px] flex items-center justify-center gap-1.5 sm:gap-2 px-2 py-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all border cursor-pointer ${
                        isActive
                          ? "bg-slate-900 border-slate-700 text-white shadow-sm"
                          : "bg-transparent border-transparent text-slate-400 hover:text-white hover:bg-slate-900/50"
                      }`}
                    >
                      <span className="text-sm select-none shrink-0">{cat.icon}</span>
                      <span className="truncate">{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Defense Category Sub-Navigation Switcher */}
              {selectedCategory === "defense" && (
                <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-850 space-y-2 animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-500 uppercase font-extrabold tracking-wider flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                      Filter Shield Controls by Sub-Category
                    </span>
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-bold border border-emerald-500/20">
                      QUICK CATEGORIES
                    </span>
                  </div>
                  <div className="flex overflow-x-auto sm:grid sm:grid-cols-5 gap-1.5 pb-1 sm:pb-0">
                    {([
                      { id: 'all' as DefenseSubCategory, label: 'All Controls', icon: <Layers className="w-3.5 h-3.5" />, desc: '9 items' },
                      { id: 'signal' as DefenseSubCategory, label: 'Signal & WiFi', icon: <Radio className="w-3.5 h-3.5" />, desc: '3 items' },
                      { id: 'acoustic' as DefenseSubCategory, label: 'Sound & Audio', icon: <Volume2 className="w-3.5 h-3.5" />, desc: '3 items' },
                      { id: 'identity' as DefenseSubCategory, label: 'Identity', icon: <User className="w-3.5 h-3.5" />, desc: '2 items' },
                      { id: 'system' as DefenseSubCategory, label: 'Settings', icon: <Settings2 className="w-3.5 h-3.5" />, desc: '1 item' }
                    ]).map((sub) => {
                      const isActive = defenseSubCategory === sub.id;
                      return (
                        <button
                          key={sub.id}
                          id={`defense-subcat-${sub.id}-btn`}
                          type="button"
                          onClick={() => {
                            setDefenseSubCategory(sub.id);
                            playLocalSoundTest('tactical_click', 50);
                          }}
                          className={`shrink-0 min-w-[112px] sm:min-w-0 min-h-[44px] flex flex-col items-center justify-center p-2 rounded-lg border text-center transition-all cursor-pointer ${
                            isActive
                              ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.1)]"
                              : "bg-slate-900/30 border-slate-850 text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 hover:border-slate-800"
                          }`}
                        >
                          <div className="flex items-center gap-1">
                            {sub.icon}
                            <span className="text-[10px] font-bold block leading-none">{sub.label}</span>
                          </div>
                          <span className="text-[8px] text-slate-500 font-sans mt-0.5 block font-mono">{sub.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sub-Feature Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
                {ALL_PRIVACY_MODULES
                  .filter((item) => {
                    if (!state.showSimulatorLab && item.tier !== 'real') return false;
                    if (selectedCategory === "compliance") return item.id === "legal" || item.id === "scrub" || item.id === "audio_scrub";
                    if (selectedCategory === "rules") return item.id === "perimeter" || item.id === "hierarchy" || item.id === "biometric";
                    if (selectedCategory === "hardware") return item.id === "licensing" || item.id === "retention" || item.id === "escrow" || item.id === "pairing";
                    if (selectedCategory === "defense") {
                      if (defenseSubCategory === "all") return true;
                      return item.subCategory === defenseSubCategory;
                    }
                    return true;
                  })
                  .map((item) => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id as BeaconTabId)}
                        className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          isActive
                            ? "bg-emerald-950/20 border-emerald-500/50 text-white shadow-md shadow-emerald-950/10"
                            : "bg-slate-950/40 border-slate-850 hover:border-slate-800 text-slate-300 hover:text-white hover:bg-slate-950/80"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full mb-1">
                          <span className="text-base select-none">{item.icon}</span>
                          {item.count !== undefined && (
                            <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${
                              isActive ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300"
                            }`}>
                              {item.count}
                            </span>
                          )}
                          {item.status !== undefined && (
                            <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-bold font-mono tracking-wider ${
                              item.status === "ACTIVE" || item.status === "AUTO" || item.status === "RADAR"
                                ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400"
                                : "bg-slate-800 text-slate-400"
                            }`}>
                              {item.status}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-bold leading-tight block">{item.label}</span>
                        <span className="text-[9px] text-slate-500 leading-normal block mt-0.5 truncate w-full">{item.desc}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
          {/* Quick Context-Aware Helper Tip */}
          {showContextHelp && (
            <div className="flex items-start justify-between gap-3 p-3.5 sm:p-4 bg-emerald-950/10 border border-emerald-500/20 rounded-xl relative shadow-md shadow-emerald-950/5">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="p-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg shrink-0 mt-0.5">
                  <HelpCircle className="w-4 h-4 animate-pulse" />
                </div>
                <div className="space-y-0.5 min-w-0 flex-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400 font-sans block">Smart Assistant Tip</span>
                  <p className="text-xs text-slate-300 leading-relaxed pr-1 sm:pr-6 break-words">
                                        {activeTab === 'targeted' && "Configure targeted sound cancellation, biometric audio watermarking, and next-gen companion wearables."}
                    {activeTab === 'audio_shield' && "Replicate visual shield rules in the acoustic domain: toggle watermarking, mic saturation, and vocal scrambling per profile or device."}
                    {activeTab === 'settings' && "Configure haptic pocket pulses, audible alarm chirps, and dynamic push notifications."}
                    {activeTab === 'signal' && "Set your custom localized privacy boundary radius. Controls how far your refusing signal propagates."}
                    {activeTab === 'faces' && "Add face profiles for advanced optical recognition refusal to automatically apply camera-side overlays."}
                    {activeTab === 'tags' && "Register cryptographic metadata tags for backpacks, wallets, or briefcases to keep personal items obscured."}
                    {activeTab === 'wifi' && "Automate your defense configurations. Instantly transitions shield profiles when connecting to recognized SSIDs."}
                    {activeTab === 'hierarchy' && "Sort your policy rules to resolve active priority conflicts when multiple conditions are met."}
                    {activeTab === 'perimeter' && "Mark physical coordinates on a map to establish geo-fenced safe zones where shield is automated."}
                    {activeTab === 'biometric' && "Arm local biometric credentials (TouchID/FaceID) to prevent device tampering or forced deactivation."}
                    {activeTab === 'pairing' && "Bond physical smart keychains or active buttons to trigger instantaneous privacy sweeps."}
                    {activeTab === 'licensing' && "Verify official regulatory compliance certificates proving the safe operational standard of your device."}
                    {activeTab === 'escrow' && "View encrypted escrow keys held under legal warrant for emergency situational safety bypasses."}
                    {activeTab === 'retention' && "Establish secure memory scrubbing policies to automatically purge localized telemetry records."}
                    {activeTab === 'scrub' && "Initiate automatic face-obscuration requests on third-party video platforms and public streams."}
                    {activeTab === 'audio_scrub' && "Initiate automatic voice-print scrubbing and retroactive muting requests on popular podcast and audio stream databases."}
                    {activeTab === 'audio_map' && "Visualize local acoustic blind spots and saturation coverage spheres created by surrounding walls or interference."}
                    {activeTab === 'legal' && "Take a quick educational quiz to learn about local privacy laws, camera regulations, and legal rights."}
                    {activeTab === 'experimental' && "Activate and simulate speculative, next-gen privacy countermeasures (FLIR masking, Retroreflective lenses, LiDAR noise) and check real-world hardware compatibility."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowContextHelp(false)}
                className="text-slate-400 hover:text-rose-400 transition-colors p-1.5 rounded hover:bg-slate-900/40 text-xs self-start shrink-0"
                title="Hide helper tip"
              >
                ✕
              </button>
            </div>
          )}

          {/* Tab 0: Overview Dashboard & Layout Configuration */}
          {activeTab === 'overview' && (
            <BeaconOverviewTab
              state={state}
              onChange={onChange}
              logs={logs}
              onAddLog={onAddLog}
              onTriggerAlert={onTriggerAlert}
              alertsMuted={alertsMuted}
              onSetAlertsMuted={onSetAlertsMuted}
              onOpenPassport={onOpenPassport}
              onNavigateToTab={(tab) => {
                const targetTab = tab as BeaconTabId;
                if (externalOnTabChange) externalOnTabChange(targetTab);
                else setInternalActiveTab(targetTab);
              }}
              showWidgetCustomizer={showWidgetCustomizer}
              enabledWidgetIds={enabledWidgetIds}
              widgetViewMode={widgetViewMode}
              setWidgetViewMode={setWidgetViewMode}
              activeWidgetIndex={activeWidgetIndex}
              setActiveWidgetIndex={setActiveWidgetIndex}
              handleSwipeDragEnd={handleSwipeDragEnd}
              activeThreatIntercept={activeThreatIntercept}
              setActiveThreatIntercept={setActiveThreatIntercept}
              playLocalSoundTest={playLocalSoundTest}
            />
          )}

          <Suspense fallback={<div className="h-64 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />}>
          {(activeTab === 'targeted' || activeTab === 'audio_shield' || activeTab === 'audio_scrub' || activeTab === 'audio_map') && (
            <BeaconAudioTabs
              activeTab={activeTab}
              state={state}
              onChange={onChange}
              audioTakedowns={audioTakedowns}
              setAudioTakedowns={setAudioTakedowns}
              allowedList={allowedList}
              setAllowedList={setAllowedList}
              familyMembers={familyMembers}
              onAddLog={onAddLog}
              onTriggerAlert={onTriggerAlert}
              playLocalSoundTest={playLocalSoundTest}
            />
          )}

          {activeTab === 'settings' && (
            <BeaconSettingsTab
              state={state}
              onChange={onChange}
              onAddLog={onAddLog}
              onTriggerAlert={onTriggerAlert}
              playLocalSoundTest={playLocalSoundTest}
            />
          )}

          {activeTab === 'signal' && (
            <BeaconSignalTab
              state={state}
              onChange={onChange}
              onAddLog={onAddLog}
              setActiveTab={(tab) => setActiveTab(tab as BeaconTabId)}
              setHelpTopic={setHelpTopic}
              handleCoercionPurge={handleCoercionPurge}
              isHoldingWipe={isHoldingWipe}
              setIsHoldingWipe={setIsHoldingWipe}
              wipeHoldSeconds={wipeHoldSeconds}
              timeLeft={timeLeft}
              uuidTimeLeft={uuidTimeLeft}
              signalNoise={signalNoise}
              privacyOptions={privacyOptions}
              familyMembers={familyMembers}
              simulationMode={simulationMode}
              setSimulationMode={setSimulationMode}
              simulatedTime={simulatedTime}
              setSimulatedTime={setSimulatedTime}
              simulatedDay={simulatedDay}
              setSimulatedDay={setSimulatedDay}
              activeScheduledSlotName={activeScheduledSlotName}
            />
          )}

          {/* Tab: Google Maps Privacy Radar */}
          {(activeTab as string) === 'google_maps_radar' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <GoogleMapsPrivacyRadar citizenState={state} onChange={onChange} addLog={onAddLog} onTriggerAlert={onTriggerAlert} />
            </motion.div>
          )}

          {/* Tab: Apple Maps Privacy Shield */}
          {(activeTab as string) === 'apple_maps_radar' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <AppleMapsPrivacyRadar citizenState={state} onChange={onChange} addLog={onAddLog} onTriggerAlert={onTriggerAlert} />
            </motion.div>
          )}

          {(activeTab === 'experimental' || activeTab === 'tags' || activeTab === 'faces' || activeTab === 'scrub') && (
            <BeaconIdentityAndScrubTabs
              activeTab={activeTab}
              state={state}
              onChange={onChange}
              takedowns={takedowns}
              setTakedowns={setTakedowns}
              allowedList={allowedList}
              setAllowedList={setAllowedList}
              familyMembers={familyMembers}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onAddLog={onAddLog}
              onTriggerHelpAlert={setActiveHelpAlert}
              playLocalSoundTest={playLocalSoundTest}
            />
          )}

          {(activeTab === 'perimeter' || activeTab === 'hierarchy') && (
            <BeaconHierarchyAndPerimeterTabs
              activeTab={activeTab}
              state={state}
              onChange={onChange}
              perimeterSensors={perimeterSensors}
              setPerimeterSensors={setPerimeterSensors}
              onAddLog={onAddLog}
              onTriggerAlert={onTriggerAlert}
            />
          )}

          {(activeTab === 'retention' || activeTab === 'escrow' || activeTab === 'licensing' || activeTab === 'legal') && (
            <BeaconLegalAndComplianceTabs
              activeTab={activeTab}
              state={state}
              onChange={onChange}
              escrowHolders={escrowHolders}
              setEscrowHolders={setEscrowHolders}
            />
          )}

          {(activeTab === 'pairing' || activeTab === 'wifi' || activeTab === 'biometric') && (
            <BeaconConnectivityAndLockTabs
              activeTab={activeTab}
              state={state}
              onChange={onChange}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onAddLog={onAddLog}
              playLocalSoundTest={playLocalSoundTest}
            />
          )}
          </Suspense>

        </div>
      </div>

      {/* Dynamic Sidebar: Info Logs OR Social Customizer */}
      <PrivacyAuditSidebar
        state={state}
        onChange={onChange}
        logs={logs}
        onClearLogs={onClearLogs}
        onAddLog={onAddLog}
        onExportLogs={handleExportLogs}
      />

      {/* Coercion, SOS & Universal Help Modals */}
      <BeaconModals
        state={state}
        onChange={onChange}
        coercionWipeActive={coercionWipeActive}
        activeHelpAlert={activeHelpAlert}
        setActiveHelpAlert={setActiveHelpAlert}
        helpTopic={helpTopic}
        setHelpTopic={setHelpTopic}
      />

      {/* Full Tools & Features Directory Modal */}
      {isToolsMenuOpen && (
        <Suspense fallback={null}>
          <PrivacyToolsDirectoryModal
            isOpen={isToolsMenuOpen}
            onClose={() => setIsToolsMenuOpen(false)}
            modules={state.showSimulatorLab ? ALL_PRIVACY_MODULES : ALL_PRIVACY_MODULES.filter((m) => m.tier === 'real')}
            activeTab={activeTab}
            onSelectTab={(tabId) => {
              const targetTab = tabId as BeaconTabId;
              setActiveTab(targetTab);
              if (externalOnTabChange) externalOnTabChange(targetTab);
              playLocalSoundTest('tactical_click', 50);
            }}
          />
        </Suspense>
      )}

    </div>
  );
}

