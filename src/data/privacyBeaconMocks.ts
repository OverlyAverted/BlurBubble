import type { EscrowKeyHolder, PerimeterSensor, PrivacyLevel, WebTakedownRecord } from '../types';

export interface SocialIntegrationItem {
  id: string;
  name: string;
  icon: string;
  enabled: boolean;
  status: 'connected' | 'handshake' | 'disconnected';
  handshakeLog: string;
  lastChecked: string;
  apiVersion: string;
}

export interface VibrationPatternPreset {
  name: string;
  pattern: number[];
  desc: string;
}

export interface PrivacyModuleEntry {
  id: string;
  label: string;
  icon: string;
  category: 'defense' | 'acoustic' | 'rules' | 'hardware';
  subCategory: string;
  desc: string;
  tier: 'real' | 'simulator';
  tierLabel: string;
  status?: string;
  count?: number;
}

export const DEFAULT_FAMILY_MEMBERS = [
  { id: 'fam-1', name: 'Father (Robert)', relation: 'Dad', deviceName: "Dad's iPhone 15", status: 'synchronized', battery: 94 },
  { id: 'fam-2', name: 'Mother (Sarah)', relation: 'Mom', deviceName: "Mom's Galaxy S24", status: 'synchronized', battery: 88 },
  { id: 'fam-3', name: 'Sister (Lily)', relation: 'Sister', deviceName: "Lily's Backpack Tag", status: 'synchronized', battery: 72 },
];

export const DEFAULT_SCRAMBLED_TRACKERS = [
  { id: 'trk-1', name: 'Commercial Location Broker', type: 'Bluetooth Beacon Sniffer', status: 'SCRAMBLED', timestamp: 'Just now' },
  { id: 'trk-2', name: 'Ad-Targeting Wi-Fi Probe', type: 'SSID Tracker Node', status: 'DEFLECTED', timestamp: '1m ago' },
  { id: 'trk-3', name: 'Retail Foot-Traffic Analyzer', type: 'BLE Scraper Gateway', status: 'SCRAMBLED', timestamp: '3m ago' },
];

export const DEFAULT_ALLOWED_LIST: Array<{
  id: string;
  name: string;
  platform?: string;
  identifier: string;
  active: boolean;
  timeConstraintEnabled?: boolean;
  timeStart?: string;
  timeEnd?: string;
  identityConstraintEnabled?: boolean;
  allowedIdentityId?: string;
}> = [
  { id: 'all-1', name: "Dad's YouTube Channel", platform: 'youtube', identifier: '@family_vlogs', active: true },
  { id: 'all-2', name: "Mom's Phone Camera", platform: 'device', identifier: 'UUID-F81D-41B2', active: true },
];

export const DEFAULT_PERIMETER_SENSORS: PerimeterSensor[] = [
  {
    id: 'sens-1',
    name: 'Safe-Entrance Shield Gate',
    location: 'Oakwood Primary School (Main Entry)',
    type: 'school',
    isActive: true,
    coverageMeters: 25,
    detectionsBlocked: 342,
    status: 'active',
  },
  {
    id: 'sens-2',
    name: 'Front Yard Privacy Dome',
    location: 'Stuart Family Residence',
    type: 'home',
    isActive: true,
    coverageMeters: 15,
    detectionsBlocked: 19,
    status: 'active',
  },
  {
    id: 'sens-3',
    name: 'Playground Active Censor Hub',
    location: 'Sunnyvale Public Park',
    type: 'public',
    isActive: false,
    coverageMeters: 30,
    detectionsBlocked: 815,
    status: 'maintenance',
  },
];

export const DEFAULT_TAKEDOWNS: WebTakedownRecord[] = [
  {
    id: 'tk-1',
    platform: 'youtube',
    url: 'https://youtube.com/watch?v=dx782h932d',
    confidenceScore: 0.94,
    status: 'takedown_success',
    timestamp: '2026-06-28 10:14',
  },
  {
    id: 'tk-2',
    platform: 'tiktok',
    url: 'https://tiktok.com/@vlogger_star/video/849204820',
    confidenceScore: 0.97,
    status: 'dispatched',
    timestamp: '2026-06-30 14:22',
  },
  {
    id: 'tk-3',
    platform: 'instagram',
    url: 'https://instagram.com/p/Cg7823hd920/',
    confidenceScore: 0.89,
    status: 'detected',
    timestamp: '2026-07-01 11:05',
  },
];

export const DEFAULT_AUDIO_TAKEDOWNS = [
  {
    id: 'at-1',
    platform: 'spotify',
    url: 'https://open.spotify.com/episode/podcast_72h932d',
    confidenceScore: 0.95,
    status: 'scrub_success',
    timestamp: '2026-06-29 09:12',
    matchedSegment: '02:14 - 02:40',
  },
  {
    id: 'at-2',
    platform: 'apple_podcasts',
    url: 'https://podcasts.apple.com/us/podcast/tech-insiders/id849204820',
    confidenceScore: 0.91,
    status: 'dispatched',
    timestamp: '2026-07-02 16:45',
    matchedSegment: '14:52 - 15:10',
  },
  {
    id: 'at-3',
    platform: 'soundcloud',
    url: 'https://soundcloud.com/user-392823/street-talk-exclusive',
    confidenceScore: 0.88,
    status: 'detected',
    timestamp: '2026-07-04 11:20',
    matchedSegment: '05:01 - 05:18',
  },
];

export const DEFAULT_AUDIO_INTEGRATIONS: SocialIntegrationItem[] = [
  {
    id: 'spotify',
    name: 'Spotify Podcaster Secure API',
    icon: '🎙️',
    enabled: true,
    status: 'connected',
    handshakeLog: 'Voice hash template synchronized with Spotify Trust & Safety Hub.',
    lastChecked: '6 mins ago',
    apiVersion: 'v2-voice-optout',
  },
  {
    id: 'apple_podcasts',
    name: 'Apple Directory Opt-Out API',
    icon: '🎧',
    enabled: true,
    status: 'connected',
    handshakeLog: 'Sub-audible spectral signature synced successfully.',
    lastChecked: '15 mins ago',
    apiVersion: 'v4.1',
  },
  {
    id: 'soundcloud',
    name: 'SoundCloud Content-ID Webhook',
    icon: '🔊',
    enabled: true,
    status: 'connected',
    handshakeLog: 'Real-time sonic fingerprint callback webhooks active.',
    lastChecked: '9 mins ago',
    apiVersion: 'v1.5-bystander',
  },
  {
    id: 'audio_database',
    name: 'Public Audio Database Indexer',
    icon: '🗄️',
    enabled: true,
    status: 'connected',
    handshakeLog: 'Synced with decentralized vocal storage indexes and raw wav repositories.',
    lastChecked: '4 mins ago',
    apiVersion: 'v1.0-indexer',
  },
  {
    id: 'streaming_index',
    name: 'Global Streaming Audio Indexer',
    icon: '📈',
    enabled: true,
    status: 'connected',
    handshakeLog: 'Real-time monitoring of live streaming audio feeds and broadcast channels.',
    lastChecked: '1 min ago',
    apiVersion: 'v1.2-streaming',
  },
];

export const DEFAULT_SOCIAL_INTEGRATIONS: SocialIntegrationItem[] = [
  {
    id: 'youtube',
    name: 'YouTube Partner API',
    icon: '📹',
    enabled: true,
    status: 'connected',
    handshakeLog: 'Token refreshed: OAuth2 secure handshake active.',
    lastChecked: '4 mins ago',
    apiVersion: 'v3.2-secure',
  },
  {
    id: 'instagram',
    name: 'Instagram Graph API',
    icon: '📸',
    enabled: true,
    status: 'connected',
    handshakeLog: 'Graph handshake established via secure access token.',
    lastChecked: '12 mins ago',
    apiVersion: 'v18.0',
  },
  {
    id: 'tiktok',
    name: 'TikTok Safety Hub API',
    icon: '🎵',
    enabled: true,
    status: 'connected',
    handshakeLog: 'Safety webhook registered. Frame callback handshakes active.',
    lastChecked: '8 mins ago',
    apiVersion: 'v2-bystander',
  },
];

export const DEFAULT_VIBRATION_PATTERNS: Record<string, VibrationPatternPreset> = {
  critical_battery: {
    name: 'Critical Battery Warning',
    pattern: [400, 100, 100, 100, 400],
    desc: 'Long-Short-Long pulses dispatched when companion badge drops below threshold.',
  },
  camera_intrusion: {
    name: 'Camera Intrusion Intercept',
    pattern: [100, 50, 100],
    desc: 'Double quick tap dispatched when nearby recording lens is detected.',
  },
  social_discovery: {
    name: 'Social Discovery Broadcast',
    pattern: [200, 200, 200],
    desc: 'Steady rhythmic taps indicating nearby BlurBubble peers.',
  },
  crawler_match: {
    name: 'Retroactive Crawler Match',
    pattern: [300, 150, 300],
    desc: 'Urgent twin vibration when unconsented online recordings are indexed.',
  },
};

export const DEFAULT_ESCROW_HOLDERS: EscrowKeyHolder[] = [
  {
    id: 'esc-1',
    agency: 'Oakwood Police Bureau',
    holderName: 'Chief Inspector G. Vance',
    keyStatus: 'escrowed',
    authClearance: 'Level-3 Public Safety Warrant Required',
  },
  {
    id: 'esc-2',
    agency: 'State Juvenile Court',
    holderName: 'Honorable Judge M. Sterling',
    keyStatus: 'escrowed',
    authClearance: 'Signed Court Order Token Required',
  },
  {
    id: 'esc-3',
    agency: 'Federal Privacy Oversight Unit',
    holderName: 'Director E. Thorne',
    keyStatus: 'locked',
    authClearance: 'Joint Multi-Agency Cryptographic Authorization Only',
  },
];

export const LEGAL_TUTORIAL_QUESTIONS = [
  {
    id: 1,
    scenario: 'Scenario A: Overriding Priority Hierarchies',
    question:
      "You enter a designated public school yard which enforces an absolute 'Stationary Perimeter Safeguard' for child protection. Your family member's phone has been whitelisted on your device. Can they bypass the school yard restriction and record you?",
    options: [
      {
        idx: 0,
        text: 'Yes, whitelists and personal consent always override municipal safety perimeters.',
        isCorrect: false,
        feedback:
          'Incorrect. Safety and child protection zones always take absolute, un-overridable precedence in the priority hierarchy to ensure zero-tolerance protection.',
      },
      {
        idx: 1,
        text: 'No, local physical perimeters (such as schools) override personal family whitelists.',
        isCorrect: true,
        feedback:
          'Correct! To ensure legally compliant and secure child protection, municipal zones and school perimeters take absolute priority over whitelists.',
      },
      {
        idx: 2,
        text: 'Yes, family members can override any zone restriction by entering an override command.',
        isCorrect: false,
        feedback:
          'Incorrect. While a user can choose their mode, physical perimeters designated as high-priority override all local whitelists.',
      },
    ],
  },
  {
    id: 2,
    scenario: 'Scenario B: FCC Part 15 & Spectrum Jamming Laws',
    question:
      'Your active acoustic shield uses focused beamforming sound wave phase cancellation to prevent bystanders from eavesdropping. Is this compliant under FCC spectrum jamming bans?',
    options: [
      {
        idx: 0,
        text: 'Yes, because it only cancels your own voice wave-signature rather than actively jamming the public wireless radio spectrum.',
        isCorrect: true,
        feedback:
          'Correct! Phase cancellation of your own vocal acoustic wave is legally defined as personal audio masking, fully compliant with FCC Part 15 regulations.',
      },
      {
        idx: 1,
        text: 'No, personal privacy filters of any frequency are classified as illegal spectrum jamming.',
        isCorrect: false,
        feedback:
          'Incorrect. Electromagnetic radio jamming (jammers) is banned. Selective acoustic voice shielding is fully compliant and safe.',
      },
    ],
  },
  {
    id: 3,
    scenario: 'Scenario C: GDPR Article 17 (Right to Erasure)',
    question:
      "A bystander uploads a public video clip on Instagram containing your physical face without your consent. Under GDPR Article 17, are you legally mandated to demand complete deletion of the creator's video?",
    options: [
      {
        idx: 0,
        text: 'Yes, GDPR mandates total video deletion as the only compliant solution.',
        isCorrect: false,
        feedback:
          'Incorrect. Forcing total deletion is often overkill, violates creative freedom, and creates friction with creators.',
      },
      {
        idx: 1,
        text: "No, you can utilize the BlurBubble dynamic blur API to inject blur coordinates into the player stream, keeping the video online while shielding your face.",
        isCorrect: true,
        feedback:
          "Correct! Coordinated dynamic obfuscation protects your privacy without deleting the creator's upload. It is a win-win for public expression and personal data control.",
      },
    ],
  },
];

export interface SimulationNotificationRule {
  privacyLevel?: PrivacyLevel;
}
