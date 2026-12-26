export type SurveillanceCategory =
  | 'street_vehicle'
  | 'home_tv'
  | 'wearables'
  | 'phone_web'
  | 'identity_biometrics';

export interface HiddenSurveillanceVector {
  id: string;
  title: string;
  category: SurveillanceCategory;
  visibility: 'Silent' | 'Ambient' | 'Physical';
  howItTracks: string;
  whatYouCanDo: string[];
  mythOrLimit: string;
  verifiedYear: string;
}

export const SURVEILLANCE_CATEGORIES: Array<{ id: 'all' | SurveillanceCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'street_vehicle', label: 'Street & Vehicle' },
  { id: 'home_tv', label: 'Home & TV' },
  { id: 'wearables', label: 'Wearables' },
  { id: 'phone_web', label: 'Phone & Web' },
  { id: 'identity_biometrics', label: 'Identity' },
];

export const HIDDEN_SURVEILLANCE_VECTORS: HiddenSurveillanceVector[] = [
  {
    id: 'alpr-flock',
    title: 'ALPR Street Cameras (e.g., Flock Safety)',
    category: 'street_vehicle',
    visibility: 'Physical',
    howItTracks:
      'Solar pole cameras photograph passing cars and index license plates plus AI visual fingerprints (make, color, bumper stickers, roof racks, damage) into searchable networks across cities and neighborhoods.',
    whatYouCanDo: [
      'Check local public transparency portals or city council agendas for ALPR contracts.',
      'Request retention limits and audit logs during neighborhood HOA or municipal meetings.',
    ],
    mythOrLimit: 'Obstructing or altering license plates is illegal—civic oversight and retention limits are the real lever.',
    verifiedYear: '2026',
  },
  {
    id: 'tpms-ids',
    title: 'TPMS Tire-Pressure RF Beacons',
    category: 'street_vehicle',
    visibility: 'Silent',
    howItTracks:
      'Wireless sensors inside modern car tires broadcast unencrypted, hard-coded 32-bit hardware IDs over 315/433 MHz so roadside receivers can track the same vehicle even without reading a plate.',
    whatYouCanDo: [
      'Know that turning off your phone or Bluetooth does not disable tire-pressure broadcasts.',
      'Support privacy-advocacy push for rolling or encrypted TPMS identifiers in future auto standards.',
    ],
    mythOrLimit: 'Do not tamper with tire sensors—they are safety-critical hardware.',
    verifiedYear: '2026',
  },
  {
    id: 'car-telematics',
    title: 'Connected Car Infotainment & Telematics',
    category: 'street_vehicle',
    visibility: 'Silent',
    howItTracks:
      'Built-in modems log braking intensity, speed, GPS history, cabin voice commands, and synced Bluetooth contact lists—often shared with data brokers or driving-score insurers.',
    whatYouCanDo: [
      'Opt out of automaker "driving insights" / data-sharing programs inside the companion app.',
      'Disable contact/call-log sync in rental cars and delete your paired profile before returning keys.',
      'Request your consumer driving-data file (e.g., LexisNexis / Verisk) annually.',
    ],
    mythOrLimit: 'Using CarPlay or Android Auto does not stop the car’s own cellular modem from logging driving telemetry.',
    verifiedYear: '2026',
  },
  {
    id: 'smart-tv-acr',
    title: 'Smart TV ACR (Automatic Content Recognition)',
    category: 'home_tv',
    visibility: 'Silent',
    howItTracks:
      'Most smart TVs fingerprint pixels or audio directly from what is shown on-screen—including cable, streaming apps, consoles, and HDMI-plugged laptops—to link viewing habits to your household ad ID.',
    whatYouCanDo: [
      'Disable "Viewing Information Services", "ACR", or "Live Plus" in your TV privacy settings.',
      'Disconnect the TV itself from Wi-Fi and use a privacy-configured external streaming box.',
    ],
    mythOrLimit: 'Even muted TVs can fingerprint visual screen frames over HDMI unless ACR is disabled or the TV is offline.',
    verifiedYear: '2026',
  },
  {
    id: 'smart-meters',
    title: 'Utility Smart Meters (RF Mesh)',
    category: 'home_tv',
    visibility: 'Ambient',
    howItTracks:
      'High-frequency interval electricity and water readings can infer occupancy patterns, sleep schedules, or major appliance usage inside a home.',
    whatYouCanDo: [
      'Review your utility’s data-sharing policy for third-party marketing opt-outs.',
      'Ask whether your state/region allows analog or reduced-interval reporting if concerned.',
    ],
    mythOrLimit: 'Smart meters do not carry microphones or cameras—the risk is behavioral inference from usage timing.',
    verifiedYear: '2026',
  },
  {
    id: 'ai-pendants',
    title: 'AI Wearable Pendants & Always-On Mic Pins',
    category: 'wearables',
    visibility: 'Ambient',
    howItTracks:
      'Clip-on AI recorders passively capture nearby conversations and send transcripts or summaries to cloud models—frequently recording bystanders without clear visual indicators.',
    whatYouCanDo: [
      'Check BlurBubble’s Local Devices Finder for possible AI wearable naming cues in sensitive meetings.',
      'Post clear verbal/signage ground rules (Safe-Zone QR placards) in private venues and clinics.',
    ],
    mythOrLimit: 'Bluetooth name scanning cannot prove whether an AI pendant is recording or powered off.',
    verifiedYear: '2026',
  },
  {
    id: 'smart-glasses-ble',
    title: 'Camera Smart Glasses in Public Spaces',
    category: 'wearables',
    visibility: 'Physical',
    howItTracks:
      'Ordinary-looking frames hide wide-angle cameras and mics while advertising Bluetooth SIG vendor IDs (`0x01AB`, `0x058E`, `0x0D53`, `0x03C2`) to stay paired with a phone.',
    whatYouCanDo: [
      'Use BlurBubble’s BLE scanner to spot ecosystem cues nearby and stay aware in private spaces.',
      'Remember two-party recording consent laws and private-venue house rules.',
    ],
    mythOrLimit: 'A Bluetooth manufacturer ID confirms the brand ecosystem nearby—not whether video recording is active.',
    verifiedYear: '2026',
  },
  {
    id: 'ultrasonic-beacons',
    title: 'Ultrasonic Cross-Device Audio Beacons',
    category: 'phone_web',
    visibility: 'Silent',
    howItTracks:
      'Near-inaudible tones (18–22 kHz) embedded in ads, TV broadcasts, or retail speakers can be picked up by apps with microphone permission to link devices belonging to the same person.',
    whatYouCanDo: [
      'Revoke microphone permission from shopping, game, and utility apps that never need voice input.',
      'Run BlurBubble’s Ultrasonic Sweep (18–22 kHz) to check your room with raw mic FFT.',
    ],
    mythOrLimit: 'Walls, pockets, and bags attenuate 18–22 kHz sharply; many phones also low-pass filter mic input near 20 kHz.',
    verifiedYear: '2026',
  },
  {
    id: 'browser-fingerprinting',
    title: 'Canvas, WebGL & WebGPU Fingerprinting',
    category: 'phone_web',
    visibility: 'Silent',
    howItTracks:
      'Trackers combine subtle GPU rendering quirks, screen ratio, timezone, CPU threads, and font lists to identify browsers even after cookies are deleted.',
    whatYouCanDo: [
      'Run BlurBubble’s Phone Leak Self-Audit to inspect your browser’s current exposure.',
      'Use Global Privacy Control (GPC) and built-in anti-fingerprinting modes in Brave or Firefox.',
    ],
    mythOrLimit: 'Incognito / private mode hides history locally but usually does not block hardware fingerprinting by itself.',
    verifiedYear: '2026',
  },
  {
    id: 'qr-nfc-skimming',
    title: 'QR Quishing & Close-Range NFC Skimming',
    category: 'phone_web',
    visibility: 'Physical',
    howItTracks:
      'Sticker overlays on parking/restaurant QR codes redirect users to phishing pages; unshielded RFID/NFC transit or hotel cards can be queried from within ~4 cm.',
    whatYouCanDo: [
      'Inspect the preview URL before opening any public QR code—especially stickers over stickers.',
      'Use an RFID-blocking sleeve for contactless ID/transit cards; phone wallets already require unlock.',
    ],
    mythOrLimit: 'NFC skimming cannot happen across a room—inductive coupling drops off past roughly 4 centimeters.',
    verifiedYear: '2026',
  },
  {
    id: 'gait-keystroke',
    title: 'Gait, Posture & Keystroke Biometrics',
    category: 'identity_biometrics',
    visibility: 'Silent',
    howItTracks:
      'Walking stride cadence (via video or motion sensors) and typing rhythm timing can re-identify individuals even when faces are masked or usernames change.',
    whatYouCanDo: [
      'Deny unnecessary Motion & Orientation permissions in mobile browsers and apps.',
      'Blur full bodies—not just faces—when exporting sensitive public clips via Photo Redactor.',
    ],
    mythOrLimit: 'Casual face cropping alone does not defeat long-distance full-body silhouette recognition.',
    verifiedYear: '2026',
  },
  {
    id: 'c2pa-tension',
    title: 'C2PA Content Credentials: Privacy vs. Authenticity',
    category: 'identity_biometrics',
    visibility: 'Silent',
    howItTracks:
      'Cryptographically signed manifests prove whether media was camera-shot or AI-edited, but embedded signer certificates or device timestamps can also expose creator identity.',
    whatYouCanDo: [
      'Inspect photos in BlurBubble’s Metadata, C2PA & Cloak tool before posting publicly.',
      'Choose selectively: keep C2PA when proving authenticity, strip when anonymity matters most.',
    ],
    mythOrLimit: 'Missing C2PA metadata never proves a photo is fake—most social platforms still strip manifests on upload.',
    verifiedYear: '2026',
  },
];
