import React from 'react';
import {
  Home,
  Radio,
  Activity,
  Volume2,
  VolumeX,
  Eye,
  Cpu,
  FileCode,
  Layers,
  Globe,
  Zap,
  Key,
  Building2,
  Shield,
  Sparkles,
  Award,
  Settings,
  Calculator,
  HelpCircle,
  Mic,
  ShieldAlert,
} from 'lucide-react';
import type { SearchItem } from '../components/GlobalSearchModal';
import type { CitizenState } from '../types';
import type { Language } from '../lib/i18n';

export type CapabilityTier = 'real' | 'simulator';

export interface ViewOption {
  value: string;
  label: string;
  icon: string;
  desc: string;
  capabilityTier: CapabilityTier;
}

export interface ViewGroup {
  id: string;
  label: string;
  icon: string;
  options: ViewOption[];
}

export const VIEW_GROUPS: ViewGroup[] = [
  {
    id: 'beacon',
    label: 'My Privacy Shield Controls',
    icon: '🛡️',
    options: [
      { value: 'citizen:overview', label: 'Main Dashboard', icon: '📊', desc: 'Your general status, signal charts, and widget layout', capabilityTier: 'real' },
      { value: 'citizen:signal', label: 'Shield Broadcast Range', icon: '📡', desc: 'Pick how far your Stop Recording signal can reach', capabilityTier: 'simulator' },
      { value: 'citizen:settings', label: 'Alerts & Sound Settings', icon: '⚙️', desc: 'Change sounds, pocket buzz alerts, and notifications', capabilityTier: 'real' },
      { value: 'citizen:faces', label: 'My Blurred Faces', icon: '👤', desc: 'Add photos of your face so smart cameras blur them', capabilityTier: 'real' },
      { value: 'citizen:tags', label: 'Protected Toys & Bags', icon: '🎒', desc: 'Add virtual tags to blur items like backpacks', capabilityTier: 'simulator' },
      { value: 'citizen:wifi', label: 'Home WiFi Rules', icon: '📶', desc: 'Turn shield on/off automatically when you join home WiFi', capabilityTier: 'real' },
      { value: 'citizen:perimeter', label: 'Safe School Zones', icon: '📍', desc: 'Pick safe places on a map where recording is blocked', capabilityTier: 'real' },
      { value: 'citizen:hierarchy', label: 'What Rule Wins?', icon: '⚖️', desc: 'Sort your safety rules so the app knows which to follow first', capabilityTier: 'real' },
      { value: 'citizen:biometric', label: 'Lock My App', icon: '🔒', desc: 'Use your finger scan or code to keep others out', capabilityTier: 'real' },
      { value: 'citizen:pairing', label: 'Pair My Badge', icon: '🔌', desc: 'Link physical keychains or pocket buttons', capabilityTier: 'real' },
      { value: 'citizen:licensing', label: 'Safety Badges & Checks', icon: '📋', desc: 'Official certificates showing our safety lab tests', capabilityTier: 'simulator' },
      { value: 'citizen:retention', label: 'Clean Out My History', icon: '💾', desc: 'Decide when the app automatically wipes old records', capabilityTier: 'real' },
      { value: 'citizen:escrow', label: 'Warrant Overrides', icon: '🔑', desc: 'See keys that can turn off the shield in emergency cases', capabilityTier: 'simulator' },
      { value: 'citizen:legal', label: 'Safety Quiz', icon: '📖', desc: 'A fun quick test to learn how privacy laws protect you', capabilityTier: 'real' },
      { value: 'citizen:scrub', label: 'Request Blur Online', icon: '🎬', desc: 'Preview automated blur requests on public video databases', capabilityTier: 'simulator' }
    ]
  },
  {
    id: 'glasses',
    label: 'Test Cameras & Glasses',
    icon: '🕶️',
    options: [
      { value: 'glasses:scanner', label: 'Local Devices Finder', icon: '📡', desc: 'Scan for nearby active Bluetooth signals and tracking gear', capabilityTier: 'real' },
      { value: 'glasses:webcam', label: 'Live Camera & Photo Redactor', icon: '📷', desc: 'Blur faces on your camera or uploaded photos with zero EXIF', capabilityTier: 'real' },
      { value: 'glasses:heatmap', label: 'Privacy Map & Heat', icon: '🗺️', desc: 'Simulated camera heat density around you', capabilityTier: 'simulator' },
      { value: 'glasses:street', label: 'Virtual Walk Sandbox', icon: '🚶', desc: 'See how compliant glasses automatically blur street bystanders', capabilityTier: 'simulator' },
    ]
  },
  {
    id: 'audit',
    label: 'Official Safety Proof',
    icon: '🔍',
    options: [
      { value: 'audit:main', label: 'Live Shield Safe-Check', icon: '🔍', desc: 'Inspect compliance receipts and protocol diagnostics', capabilityTier: 'simulator' },
    ]
  },
  {
    id: 'tech',
    label: 'Tech, Hardware & Guides',
    icon: '📖',
    options: [
      { value: 'tech:safe_zone', label: 'Safe Zone & Commercial Launch Kit', icon: '🏢', desc: 'Generate signed QR doorway signs, hardware estimates & quote requests', capabilityTier: 'real' },
      { value: 'tech:crypto', label: 'ECC-256 Web Crypto Shield Vault', icon: '🔑', desc: 'Inspect real-time browser ECDSA public keys & signed payloads', capabilityTier: 'real' },
      { value: 'tech:sdk_code', label: 'Tech & Guides: SDK & Developer Code', icon: '💻', desc: 'Open-source code, mobile SDK integration & ESP32 USB flasher', capabilityTier: 'real' },
      { value: 'tech:hardware', label: 'Tech & Hardware Specs & RF Lab', icon: '⚡', desc: 'Hardware specs, BLE transceiver & protocol test vectors', capabilityTier: 'real' },
      { value: 'tech:oem', label: 'BigTech & OEM Compliance SDK', icon: '🔌', desc: 'Reference templates for Apple, Google, Meta, DJI adoption', capabilityTier: 'simulator' },
      { value: 'tech:portal', label: 'SDK Portal & B2B Sandbox', icon: '🌐', desc: 'Developer API key simulator & B2B test sandbox', capabilityTier: 'simulator' },
      { value: 'tech:pitch', label: 'Tech & Pitch Deck Presentation', icon: '🚀', desc: 'Investment pitch deck, grants, forum scout & startup roadmap', capabilityTier: 'real' },
      { value: 'tech:timeline', label: 'R&D Roadmap & Tech Architecture', icon: '🛡️', desc: 'A technical timeline of privacy architecture & milestones', capabilityTier: 'real' },
    ]
  }
];

export function getFilteredViewGroups(showSimulatorLab: boolean): ViewGroup[] {
  if (!showSimulatorLab) {
    return VIEW_GROUPS.map((group) => ({
      ...group,
      options: group.options.filter((opt) => opt.capabilityTier === 'real'),
    })).filter((group) => group.options.length > 0);
  }

  const realGroups = VIEW_GROUPS.map((group) => ({
    ...group,
    options: group.options.filter((opt) => opt.capabilityTier === 'real'),
  })).filter((group) => group.options.length > 0);

  const simulatorOptions = VIEW_GROUPS.flatMap((group) =>
    group.options.filter((opt) => opt.capabilityTier === 'simulator')
  );

  return [
    ...realGroups,
    {
      id: 'simulator_lab',
      label: 'Simulator Lab (RF, AR & Engineering)',
      icon: '🧪',
      options: simulatorOptions,
    },
  ];
}

export interface SearchItemsDeps {
  showSimulatorLab?: boolean;
  alertsMuted: boolean;
  vocalAlertsEnabled: boolean;
  setActiveView: (v: 'citizen' | 'glasses' | 'tech' | 'audit') => void;
  setCitizenTab: (tab: any) => void;
  setGlassesTab: (tab: any) => void;
  setTechTab: (tab: any) => void;
  setCitizenState: React.Dispatch<React.SetStateAction<CitizenState>>;
  setIsPassportOpen: (open: boolean) => void;
  setIsCustomizerExpanded: (open: boolean) => void;
  setLanguage: (lang: Language) => void;
  setAlertsMuted: React.Dispatch<React.SetStateAction<boolean>>;
  setVocalAlertsEnabled: (v: boolean) => void;
  setShowHelpCenter: (open: boolean) => void;
  setIsVoiceCommandModalOpen: (open: boolean) => void;
  onVoiceEmergency: () => void;
  onVoiceSilence: () => void;
}

export function buildSearchItems(deps: SearchItemsDeps): SearchItem[] {
  const showSim = !!deps.showSimulatorLab;
  const allItems: SearchItem[] = [
    {
      id: 'screen-home',
      title: 'Main Dashboard (Citizen Shield Overview)',
      description: 'Central privacy status, active BLE beacon radar, and instant protection controls',
      category: 'Screens',
      keywords: ['home', 'main', 'dashboard', 'citizen', 'shield', 'radar', 'overview', 'beacon'],
      icon: <Home className="w-4 h-4 text-emerald-400" />,
      badge: 'Real Today',
      onSelect: () => {
        deps.setActiveView('citizen');
        deps.setCitizenTab('overview');
      }
    },
    {
      id: 'screen-signal-radius',
      title: 'Signal Radius & Transmission Power',
      description: 'Adjust physical meter broadcast radius, power levels, and RF shield range',
      category: 'Screens',
      keywords: ['signal', 'radius', 'power', 'range', 'meters', 'broadcast', 'rf', 'distance'],
      icon: <Radio className="w-4 h-4 text-emerald-400" />,
      badge: 'Simulator',
      onSelect: () => {
        deps.setActiveView('citizen');
        deps.setCitizenTab('signal');
      }
    },
    {
      id: 'screen-wearable-beacons',
      title: 'Active Wearable Beacons & Tags',
      description: 'Manage child keyfobs, smart watch beacons, airtags, and RSSI signal telemetry',
      category: 'Screens',
      keywords: ['beacons', 'tags', 'child', 'fob', 'airtag', 'wearable', 'battery', 'keyfob'],
      icon: <Radio className="w-4 h-4 text-emerald-400" />,
      badge: 'Simulator',
      onSelect: () => {
        deps.setActiveView('citizen');
        deps.setCitizenTab('tags');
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
        deps.setActiveView('citizen');
        deps.setCitizenTab('experimental');
      }
    },
    {
      id: 'screen-acoustic-crawler',
      title: 'Acoustic Crawler & Platform Indexer',
      description: 'Simulate automated indexing checks across Spotify, Apple Podcasts, and audio databases',
      category: 'Screens',
      keywords: ['acoustic', 'audio', 'crawler', 'spotify', 'podcasts', 'indexer', 'watermark', 'voice'],
      icon: <Volume2 className="w-4 h-4 text-cyan-400" />,
      badge: 'Simulator',
      onSelect: () => {
        deps.setActiveView('citizen');
        deps.setCitizenTab('audio_shield');
      }
    },
    {
      id: 'screen-glasses-hud',
      title: 'Glasses & HUD - Camera & Photo Privacy Redactor',
      description: 'Blur faces on your camera or local photos (EXIF-free export) plus street simulation',
      category: 'Screens',
      keywords: ['glasses', 'hud', 'camera', 'feed', 'webcam', 'photo', 'upload', 'exif', 'censorship', 'pixelate', 'emoji', 'magic'],
      icon: <Eye className="w-4 h-4 text-emerald-400" />,
      badge: 'Real Today',
      onSelect: () => {
        deps.setActiveView('glasses');
        deps.setGlassesTab('webcam');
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
        deps.setActiveView('glasses');
        deps.setGlassesTab('scanner');
      }
    },
    {
      id: 'screen-tech-hardware',
      title: 'Tech & Hardware Specs & RF Lab',
      description: 'Hardware transceiver specs, BLE spectrum analyzer, RF noise levels & protocol test vectors',
      category: 'Screens',
      keywords: ['tech', 'hardware', 'specs', 'rf', 'lab', 'transceiver', 'analyzer', 'ble', 'spectrum', 'scrambler', 'gear'],
      icon: <Cpu className="w-4 h-4 text-emerald-400" />,
      badge: 'Real Today',
      onSelect: () => {
        deps.setActiveView('tech');
        deps.setTechTab('hardware');
      }
    },
    {
      id: 'screen-tech-sdk-code',
      title: 'Tech & Guides: SDK & Developer Code',
      description: 'Open-source code examples, mobile SDK integration guides & ESP32 USB firmware flasher',
      category: 'Screens',
      keywords: ['tech', 'guides', 'sdk', 'developer', 'code', 'c++', 'esp32', 'firmware', 'compiler', 'open-source', 'guide', 'tutorial'],
      icon: <FileCode className="w-4 h-4 text-emerald-400" />,
      badge: 'Real Today',
      onSelect: () => {
        deps.setActiveView('tech');
        deps.setTechTab('sdk_code');
      }
    },
    {
      id: 'screen-tech-oem',
      title: 'BigTech & OEM Compliance SDK (RFC-9402)',
      description: 'Reference hardware protocols & OS templates for Apple, Google, Meta, and DJI smart cameras',
      category: 'Screens',
      keywords: ['tech', 'oem', 'bigtech', 'apple', 'google', 'meta', 'dji', 'compliance', 'rfc-9402', 'protocol', 'sdk', 'hardware'],
      icon: <Layers className="w-4 h-4 text-cyan-400" />,
      badge: 'Reference',
      onSelect: () => {
        deps.setActiveView('tech');
        deps.setTechTab('oem');
      }
    },
    {
      id: 'screen-tech-portal',
      title: 'SDK Portal & B2B Sandbox',
      description: 'Developer API key simulator, webhook event simulator & B2B integration test sandbox',
      category: 'Screens',
      keywords: ['tech', 'portal', 'b2b', 'sandbox', 'developer', 'api', 'webhook', 'keys', 'testing'],
      icon: <Globe className="w-4 h-4 text-blue-400" />,
      badge: 'Simulator',
      onSelect: () => {
        deps.setActiveView('tech');
        deps.setTechTab('portal');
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
        deps.setActiveView('tech');
        deps.setTechTab('pitch');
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
        deps.setActiveView('tech');
        deps.setTechTab('timeline');
      }
    },
    {
      id: 'screen-tech-crypto',
      title: 'ECC-256 Web Crypto Shield Vault',
      description: 'Inspect real-time browser ECDSA public keys, signatures & key rotators',
      category: 'Screens',
      keywords: ['tech', 'crypto', 'ecc-256', 'ecdsa', 'keys', 'vault', 'fingerprint', 'security', 'signature'],
      icon: <Key className="w-4 h-4 text-emerald-400" />,
      badge: 'Real Today',
      onSelect: () => {
        deps.setActiveView('tech');
        deps.setTechTab('crypto');
      }
    },
    {
      id: 'screen-tech-safe-zone',
      title: 'Safe Zone & Commercial Launch Kit',
      description: 'Configure venue or household zones, calculate BLE anchor coverage, and export signed QR doorway signs & policy sheets',
      category: 'Screens',
      keywords: ['safe zone', 'venue', 'business', 'b2b', 'b2c', 'qr', 'placard', 'poster', 'school', 'clinic', 'cafe', 'pricing', 'commercial', 'marketing'],
      icon: <Building2 className="w-4 h-4 text-emerald-400" />,
      badge: 'Real Today',
      onSelect: () => {
        deps.setActiveView('tech');
        deps.setTechTab('safe_zone');
      }
    },
    {
      id: 'screen-audit-ledger',
      title: 'Safety Proof - RFC-9402 Compliance Audit Ledger',
      description: 'View cryptographic compliance receipts, simulated handshake logs, and verifiable proof',
      category: 'Screens',
      keywords: ['audit', 'compliance', 'rfc-9402', 'ledger', 'proof', 'safety', 'logs', 'crypto', 'receipt'],
      icon: <Shield className="w-4 h-4 text-emerald-400" />,
      badge: 'Compliance',
      onSelect: () => {
        deps.setActiveView('audit');
      }
    },
    {
      id: 'feature-simple-mode',
      title: 'Simple Citizen Mode (Minimalist Dashboard)',
      description: 'Streamlined, zero-jargon privacy controls with 1-click lifestyle presets',
      category: 'Settings & Controls',
      keywords: ['simple', 'minimal', 'easy', 'lifestyle', 'presets', 'citizen', 'beginner'],
      icon: <Sparkles className="w-4 h-4 text-emerald-400" />,
      badge: 'Simple Mode',
      onSelect: () => {
        deps.setActiveView('citizen');
        deps.setCitizenTab('overview');
        deps.setCitizenState(prev => ({ ...prev, interfaceMode: 'simple' }));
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
        deps.setActiveView('citizen');
        deps.setCitizenTab('overview');
        deps.setCitizenState(prev => ({ ...prev, interfaceMode: 'tactical' }));
      }
    },
    {
      id: 'feature-privacy-passport',
      title: 'Citizen Privacy Passport & Certificate (RFC-9402)',
      description: 'View, verify, and print cryptographically signed compliance passport and legal proof',
      category: 'Settings & Controls',
      keywords: ['passport', 'certificate', 'print', 'pdf', 'crypto', 'legal', 'proof', 'compliance', 'signature'],
      icon: <Award className="w-4 h-4 text-amber-400" />,
      badge: 'Real Today',
      onSelect: () => {
        deps.setActiveView('citizen');
        deps.setCitizenTab('overview');
        deps.setIsPassportOpen(true);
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
        deps.setIsCustomizerExpanded(true);
      }
    },
    {
      id: 'setting-language-en',
      title: 'Switch App Language to English',
      description: 'Set interface language to English (EN)',
      category: 'Settings & Controls',
      keywords: ['language', 'english', 'en', 'translation', 'i18n'],
      icon: <Globe className="w-4 h-4 text-blue-400" />,
      onSelect: () => deps.setLanguage('en')
    },
    {
      id: 'setting-language-de',
      title: 'Switch App Language to German (Deutsch)',
      description: 'Set interface language to German (Deutsch)',
      category: 'Settings & Controls',
      keywords: ['language', 'german', 'deutsch', 'de', 'translation', 'i18n'],
      icon: <Globe className="w-4 h-4 text-blue-400" />,
      onSelect: () => deps.setLanguage('de')
    },
    {
      id: 'setting-language-fr',
      title: 'Switch App Language to French (Français)',
      description: 'Set interface language to French (FR)',
      category: 'Settings & Controls',
      keywords: ['language', 'french', 'francais', 'fr', 'translation', 'i18n'],
      icon: <Globe className="w-4 h-4 text-blue-400" />,
      onSelect: () => deps.setLanguage('fr')
    },
    {
      id: 'setting-mute-alerts',
      title: deps.alertsMuted ? 'Unmute Audio Alerts' : 'Mute Audio Alerts',
      description: deps.alertsMuted ? 'Re-enable audio warning tones and alerts' : 'Mute all system audio warning tones',
      category: 'Settings & Controls',
      keywords: ['mute', 'audio', 'sound', 'alerts', 'unmute', 'quiet', 'silent'],
      icon: deps.alertsMuted ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-red-400" />,
      onSelect: () => deps.setAlertsMuted(prev => !prev)
    },
    {
      id: 'setting-vocal-alerts',
      title: deps.vocalAlertsEnabled ? 'Disable Speech Alerts' : 'Enable Speech Alerts (Web Speech)',
      description: 'Toggle spoken vocal assistant alerts and compliance broadcasts',
      category: 'Settings & Controls',
      keywords: ['speech', 'vocal', 'voice', 'spoken', 'tts', 'alerts', 'assistant'],
      icon: <Volume2 className="w-4 h-4 text-emerald-400" />,
      onSelect: () => deps.setVocalAlertsEnabled(!deps.vocalAlertsEnabled)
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
        deps.setCitizenState(prev => ({ ...prev, disguiseUiActive: true }));
      }
    },
    {
      id: 'action-master-autopilot',
      title: 'Execute Master Autopilot Suite',
      description: 'Runs parallel Gemini AI pitching, forum scouting, listing generation & ESP32 C++ setup',
      category: 'Automations & Tools',
      keywords: ['autopilot', 'automation', 'run', 'execute', 'pitch', 'forum', 'scout', 'listing', 'firmware', 'c++'],
      icon: <Zap className="w-4 h-4 text-emerald-400" />,
      badge: 'Autopilot Suite',
      onSelect: () => {
        deps.setActiveView('tech');
        deps.setTechTab('pitch');
      }
    },
    {
      id: 'action-emergency-shield',
      title: 'Trigger Max Emergency Privacy Shield Broadcast',
      description: 'Immediately set transmission power to maximum meters and broadcast active opt-out',
      category: 'Automations & Tools',
      keywords: ['emergency', 'shield', 'broadcast', 'max', 'power', 'radius', 'transmit'],
      icon: <Shield className="w-4 h-4 text-emerald-400" />,
      onSelect: () => {
        deps.setCitizenState(prev => ({ ...prev, isBroadcasting: true, rangeMeters: 50 }));
      }
    },
    {
      id: 'action-user-guide',
      title: 'Open Interactive User Guide & Support Center',
      description: 'View helpful step-by-step instructions, FAQ, and submit feedback tickets',
      category: 'Automations & Tools',
      keywords: ['guide', 'help', 'instructions', 'faq', 'support', 'info', 'tutorial'],
      icon: <HelpCircle className="w-4 h-4 text-cyan-400" />,
      onSelect: () => deps.setShowHelpCenter(true)
    },
    {
      id: 'action-voice-commands-hud',
      title: 'Voice Command Engine (Web Speech API)',
      description: 'Hands-free voice triggers: "BlurBubble emergency" and "BlurBubble silence"',
      category: 'Automations & Tools',
      keywords: ['voice', 'speech', 'mic', 'microphone', 'emergency', 'silence', 'hands-free', 'speech recognition'],
      icon: <Mic className="w-4 h-4 text-emerald-400" />,
      onSelect: () => deps.setIsVoiceCommandModalOpen(true)
    },
    {
      id: 'action-voice-emergency-cmd',
      title: 'Voice Action: "BlurBubble emergency"',
      description: 'Trigger maximum emergency shield lockdown via voice command',
      category: 'Automations & Tools',
      keywords: ['voice', 'emergency', 'lockdown', 'blurbubble emergency'],
      icon: <ShieldAlert className="w-4 h-4 text-rose-400" />,
      onSelect: () => deps.onVoiceEmergency()
    },
    {
      id: 'action-voice-silence-cmd',
      title: 'Voice Action: "BlurBubble silence"',
      description: 'Silence alarms, mute audio alerts, and cancel active voice speech',
      category: 'Automations & Tools',
      keywords: ['voice', 'silence', 'mute', 'blurbubble silence'],
      icon: <VolumeX className="w-4 h-4 text-cyan-400" />,
      onSelect: () => deps.onVoiceSilence()
    },
    {
      id: 'setting-toggle-simulator-lab',
      title: showSim ? 'Hide Simulator Lab (Clean Daily Mode)' : 'Enable Simulator Lab (RF, AR & Engineering)',
      description: showSim
        ? 'Collapse RF emulators, street walk AR, audio crawler, and OEM reference labs'
        : 'Reveal RF signal propagation, AR glasses sandboxes, and engineering test tools',
      category: 'Settings & Controls',
      keywords: ['simulator', 'lab', 'rf', 'sandbox', 'engineering', 'ar', 'emulator', 'developer'],
      icon: <Cpu className="w-4 h-4 text-amber-400" />,
      badge: showSim ? 'Lab ON' : 'Lab OFF',
      onSelect: () => deps.setCitizenState(prev => ({ ...prev, showSimulatorLab: !prev.showSimulatorLab }))
    }
  ];

  if (showSim) return allItems;
  const simulatorIds = new Set([
    'screen-signal-radius',
    'screen-wearable-beacons',
    'screen-vibration-engine',
    'screen-acoustic-crawler',
    'screen-glasses-models',
    'screen-tech-hardware',
    'screen-tech-oem',
    'screen-tech-portal',
    'screen-tech-pitch',
    'screen-tech-timeline',
    'screen-audit-ledger',
    'action-master-autopilot',
  ]);
  return allItems.filter(item => !simulatorIds.has(item.id));
}
