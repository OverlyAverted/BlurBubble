import { AppView, CitizenTabId, GlassesTabId, TechTabId } from '../types';

export type CapabilityTier = 'real' | 'simulator';

export type ViewRoute =
  | `citizen:${CitizenTabId}`
  | `glasses:${GlassesTabId}`
  | `tech:${TechTabId}`
  | 'audit:main';

export const CITIZEN_TAB_SET: ReadonlySet<string> = new Set<CitizenTabId>([
  'overview', 'settings', 'signal', 'tags', 'faces', 'scrub',
  'perimeter', 'retention', 'escrow', 'licensing', 'legal',
  'pairing', 'wifi', 'biometric', 'hierarchy', 'targeted',
  'audio_shield', 'audio_scrub', 'audio_map', 'experimental',
  'google_maps_radar', 'apple_maps_radar',
]);

export const GLASSES_TAB_SET: ReadonlySet<string> = new Set<GlassesTabId>([
  'webcam', 'street', 'scanner', 'heatmap', 'audio-lab',
]);

export const TECH_TAB_SET: ReadonlySet<string> = new Set<TechTabId>([
  'timeline', 'sdk_code', 'pitch', 'hardware', 'crypto', 'oem', 'portal', 'safe_zone',
]);

export function isAppView(value: string): value is AppView {
  return value === 'citizen' || value === 'glasses' || value === 'tech' || value === 'audit';
}

export function isCitizenTab(value: string): value is CitizenTabId {
  return CITIZEN_TAB_SET.has(value);
}

export function isGlassesTab(value: string): value is GlassesTabId {
  return GLASSES_TAB_SET.has(value);
}

export function isTechTab(value: string): value is TechTabId {
  return TECH_TAB_SET.has(value);
}

export interface ViewOption {
  value: ViewRoute;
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
