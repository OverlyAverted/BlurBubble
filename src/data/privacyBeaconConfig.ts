export interface HierarchyRuleMeta {
  title: string;
  desc: string;
  icon: string;
  badgeColor: string;
  defaultRank: number;
}

export interface HelpTopicEntry {
  title: string;
  category: string;
  summary: string;
  whatItDoes: string;
  howToUse: string;
  benefits: string[];
}

export const HIERARCHY_DETAILS: Record<string, HierarchyRuleMeta> = {
  lockdown: {
    title: "Total Lockdown Override",
    desc: "System-wide override that blocks all device whitelist connections, law enforcement warrants, and third-party API exceptions.",
    icon: "ShieldAlert",
    badgeColor: "text-rose-400 bg-rose-500/10 border-rose-500/30",
    defaultRank: 1
  },
  strict_rules: {
    title: "Strict Restrictions (Emergency Shield)",
    desc: "Emergency opt-out broadcast enforcing strict blur / visual removal regardless of location or relationship.",
    icon: "Shield",
    badgeColor: "text-amber-400 bg-amber-500/10 border-amber-500/30",
    defaultRank: 2
  },
  perimeter_shields: {
    title: "Perimeter Zones & Stationary Beacons",
    desc: "Hard geo-fenced boundaries (schools, home zones) that enforce stationary opt-out shields on any entering device.",
    icon: "MapPin",
    badgeColor: "text-blue-400 bg-blue-500/10 border-blue-500/30",
    defaultRank: 3
  },
  allow_list: {
    title: "Allow List Exceptions (Family Whitelist)",
    desc: "Permits registered family channels, close-friend device cameras, or authorized streams to bypass opt-out blurring.",
    icon: "Users",
    badgeColor: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
    defaultRank: 4
  },
  wifi_triggers: {
    title: "WiFi Automation Rules",
    desc: "Automated privacy profile switches triggered by joining specific SSID networks (office, coffee shops, home).",
    icon: "Wifi",
    badgeColor: "text-purple-400 bg-purple-500/10 border-purple-500/30",
    defaultRank: 5
  },
  smart_schedules: {
    title: "Smart Scheduling Profiles",
    desc: "Time-of-day schedule blocks defining when broadcasting is automatically toggled (work hours, school runs).",
    icon: "Clock",
    badgeColor: "text-indigo-400 bg-indigo-500/10 border-indigo-500/30",
    defaultRank: 6
  }
};

export const HELP_TOPICS: Record<string, HelpTopicEntry> = {
  overview: {
    title: "Privacy Hub & Overview Dashboard",
    category: "General Command Center",
    summary: "The main cockpit of the BlurBubble application, providing real-time telemetry, visual metrics, and state indications of your active defenses.",
    whatItDoes: "Aggregates signal indicators, historical log statistics, and current shielding levels into an easy-to-read heads-up display. It lets you monitor current BLE/WiFi active handshakes and observe overall system integrity.",
    howToUse: "Select different sub-modules from the category tabs to configure specific protection domains. Use the layout config switches at the bottom of the dashboard to show or hide cards according to your convenience.",
    benefits: [
      "Real-time visibility of system and battery status.",
      "Instant access to emergency max-security controls.",
      "A simplified unified control interface."
    ]
  },
  settings: {
    title: "Alerts & Central App Settings",
    category: "System Preferences",
    summary: "Allows you to fine-tune how and when BlurBubble delivers high-priority privacy alerts, audio chimes, and haptic feedback.",
    whatItDoes: "Enables configuring physical haptic pocket buzzer tick simulations, floating toast delivery parameters, smart-glasses brand-specific naming filters, and localized audio chimes built on web audio oscillators.",
    howToUse: "Toggle push notification banners, activate haptic buzz simulations, customize distance/model exclusions inside notification texts, or test custom oscillator-synthesized alarm sounds.",
    benefits: [
      "Customize alerts to avoid notification fatigue.",
      "Hide distance and camera models from descriptions for cleaner privacy.",
      "Audibly test synthesizer sound profiles directly in the browser."
    ]
  },
  signal: {
    title: "Do Not Record Broadcast Signal",
    category: "Active Defense",
    summary: "A continuous secure local radio transmission (via BLE and WiFi-NAN) that informs nearby smart wearables and camera equipment of your explicit refusal to be recorded.",
    whatItDoes: "It broadcasts your rolling anonymous cryptographic identifier. Complying smart glasses (like Meta Ray-Bans or Apple Vision Pro) receive this signal, lookup your coordinates, and automatically apply dynamic censorship overlay/blur to your face or profile in real-time.",
    howToUse: "Toggle 'Broadcasting' to activate the signal. Adjust the 'Broadcast Range' slider to expand your personal privacy bubble (up to 40 meters). Choose your preferred 'Censor Shield Mode' (e.g. Magic Removal or Strict Blur) to determine how third-party cameras obscure you.",
    benefits: [
      "Prevent stealth recordings in public transport or cafes.",
      "Zero-knowledge key rotation prevents tracking of your beacon.",
      "Completely offline BLE & WiFi-NAN protocol requiring no cellular connection."
    ]
  },
  faces: {
    title: "Cryptographic Face Registry",
    category: "Active Defense",
    summary: "An on-device localized biometric registry that converts your facial structure into a secure, non-reversible mathematical vector for camera face-blur compliance.",
    whatItDoes: "Instead of uploading your photos, this system computes secure face-vector hashes. When complying media platforms (YouTube, TikTok) receive footage or when edge-AI cameras scan a crowd, they match these hashes locally to blur your face without ever knowing your actual image.",
    howToUse: "Upload or capture a photo of your face. Click 'Compute Vector Hash' to add it to your local registry. You can test face matching with the simulator by choosing an image and triggering a simulated platform upload.",
    benefits: [
      "Secure on-device local hashing (your photos never leave your device).",
      "Dynamic compliance matching on public platforms.",
      "Manage whitelisted channels that are allowed to record you."
    ]
  },
  tags: {
    title: "Smart Protection Tags & Objects",
    category: "Active Defense",
    summary: "Assign privacy guardrails to physical items, pets, or family members by pairing low-power BLE tags or beacons.",
    whatItDoes: "Extends your opt-out shielding bubble to valuables, backpacks, child safety items, or pets. Complying recording devices recognize the nearby beacon ID and automatically obscure the tagged item or apply specialized blur levels (e.g., child protection overrides).",
    howToUse: "Click 'Scan for BLE Beacons' under the Smart Tags tab. Pair the discovered beacon, name it (e.g., 'Lily\'s Backpack'), and choose its specific shielding style.",
    benefits: [
      "Ensure children's privacy in school or park environments.",
      "Protect sensitive physical prototypes or documents from industrial spying.",
      "Continuous background ping with battery-saver mode."
    ]
  },
  wifi: {
    title: "WiFi SSID Automation Triggers",
    category: "Active Defense",
    summary: "Automate your privacy posture transitions based on the WiFi network you are connected to.",
    whatItDoes: "Allows your BlurBubble system to adapt instantly. For example, when you join your workplace WiFi, it can automatically set your shield to 'Magic Removal'. When you join your home WiFi, it can turn broadcasting 'OFF' and pause opt-outs for comfort.",
    howToUse: "Add a rule by specifying the network SSID, choosing the target privacy level (e.g., Strict Blur, Pixelate), and toggling whether broadcasting or face opt-out should be active. The system will auto-apply this when connected.",
    benefits: [
      "Set-it-and-forget-it automated privacy transitions.",
      "Prevent manual setting mistakes at gym, office, or cafes.",
      "Conserve device battery by disabling broadcast in trusted home zones."
    ]
  },
  hierarchy: {
    title: "Precedence Resolution Hierarchy",
    category: "Rules & Hierarchy",
    summary: "The rules engine that resolves logic conflicts when multiple overlapping privacy settings or exception claims occur.",
    whatItDoes: "Determines which rule wins when there is a conflict. For example, if a whitelisted family member is recording you, but you enter a 'Total Lockdown' geofence, the hierarchy ensures the lockdown override takes precedence, keeping you censored.",
    howToUse: "Review the priority hierarchy tree. Drag or toggle rule configurations to modify pre-programmed rules or observe simulated resolution logic by triggering mock conflict scenarios.",
    benefits: [
      "Ensures predictable, deterministic privacy behavior.",
      "Enforces physical lockdown mode in sensitive areas.",
      "Clear visual tracking of active rules and overrides."
    ]
  },
  perimeter: {
    title: "Geo-Fenced Perimeter Zones",
    category: "Rules & Hierarchy",
    summary: "Stationary, coordinate-based geofences that enforce specialized privacy profiles automatically.",
    whatItDoes: "Defines spatial boundaries (e.g., 50m around a preschool, hospital, or private residence). When any complying recording wearable or camera enters this geographic polygon, it is forced to lock its video sensor or mask out all registered profiles.",
    howToUse: "Register a perimeter zone by giving it a title and choosing its location. Test perimeter intrusion using the live simulator to see alerts fire as devices approach boundaries.",
    benefits: [
      "Establish strict privacy envelopes around home or sensitive areas.",
      "Automatic enforcement for children inside school boundaries.",
      "Works in real-time with GPS and ultra-wideband (UWB) tracking."
    ]
  },
  biometric: {
    title: "On-Device Biometric Armor",
    category: "Rules & Hierarchy",
    summary: "An ultra-secure lock that prevents physical tampering, force-deactivation, or unauthorized changes to your privacy profile.",
    whatItDoes: "Uses cryptographically backed WebAuthn / Passkey protocols to lock down settings. Once armed, any attempt to turn off broadcasting, register new faces, clear logs, or delete whitelists will prompt for fingerprint or facial scan verification.",
    howToUse: "Go to the Biometric Lock tab, name your key, and click 'Arm Biometric Lock'. Complete the simulated touch scan to activate. When active, settings will remain securely frozen until unlocked.",
    benefits: [
      "Defeats physical coercion and device tampering.",
      "Saves settings under deep hardware-isolated storage (TEE/Enclave).",
      "Immediate alert notifications if lock tampering is detected."
    ]
  },
  scrub: {
    title: "Retroactive Media Scrub",
    category: "Scrub & Compliance",
    summary: "An automated decentralized web crawler that scans streaming platforms and social media indexers to find and mask unconsented videos of you.",
    whatItDoes: "Continuously monitors popular video-sharing networks. Upon detecting your registered face vector in public streams, it automatically triggers a direct API takedown/blur compliance request, prompting platforms to censor your profile retroactively.",
    howToUse: "Ensure your Face Registry is populated. Turn on 'Decentralized Platform Scraping'. View discovered online media in the scrubbing feed and trigger automated platform API blur compliance requests.",
    benefits: [
      "Cleans up existing, historical unconsented uploads.",
      "CDN-level automated blurring rather than slow manual DMCA filings.",
      "Direct verification handshake showing compliance logs in real-time."
    ]
  },
  retention: {
    title: "Zero-Knowledge Data Trust",
    category: "Devices & Keys",
    summary: "Configures on-device history retention periods, strict encryption standards, and logs auto-purging.",
    whatItDoes: "Guarantees that your bystander logging data remains entirely private. You can customize when logs are permanently overwritten and set secure storage keys to make sure no government or platform can extract historical traces of who you've been around.",
    howToUse: "Select a 'Purge Cycle' (e.g., 2 hours, 24 hours, or immediate). Adjust the maximum logs limit, and enable zero-knowledge local database encryption with custom credentials.",
    benefits: [
      "Ensures absolute data minimization compliance (GDPR Article 5).",
      "Protects logs from forensic extraction in case of device seizure.",
      "Completely local with no remote backup vectors."
    ]
  },
  escrow: {
    title: "Warrant & Escrow Key Override",
    category: "Devices & Keys",
    summary: "A democratic, multi-signature digital escrow system that allows law enforcement overrides only when authorized by court-signed warrants.",
    whatItDoes: "Protects your absolute privacy while maintaining compliance with judicial systems. Your escrow key is split into multiple pieces (shards) held by trust authorities (like citizen unions or trusted friends). Only a cryptographically signed judicial warrant can assemble the key to pause your beacon.",
    howToUse: "Configure your trusted keyholders. View simulated warrant requests and run the key-assembling flow to see how multi-sig verification is strictly validated before any override is granted.",
    benefits: [
      "Foil unlawful surveillance while adhering to legitimate warrants.",
      "Multi-signature accountability ensures no single entity can spy on you.",
      "Full transparency logs of any judicial request or override attempt."
    ]
  },
  pairing: {
    title: "Hardware Device Pairing",
    category: "Devices & Keys",
    summary: "Establish a secure, low-energy Bluetooth link between your smartphone/app and your physical BlurBubble wearable shield or key-fob.",
    whatItDoes: "Pairs the companion app with active hardware. Once paired, the physical device and your phone act as a coordinated system, enabling precise proximity tracking, battery telemetry, and immediate haptic feedback whenever third-party recordings are blocked.",
    howToUse: "Click 'Scan for Devices'. Locate your BlurBubble physical wearable or key-fob, click 'Pair Device', and follow the cryptographic handshake steps to secure the link.",
    benefits: [
      "Enables continuous real-time haptic vibration on bypass alerts.",
      "Accurate battery tracking of your physical wearable.",
      "Enables physical tag-out shields for physical items."
    ]
  },
  licensing: {
    title: "Hardware Licensing & Sync",
    category: "Devices & Keys",
    summary: "Register and synchronize official hardware manufacturer licenses and cryptographic certificates for compliant cross-border protection.",
    whatItDoes: "Proves to platform scanners and corporate networks that your device is an officially certified, non-disruptive privacy beacon. This ensures your broadcast signal isn't blacklisted as a signal jammer and satisfies international compliance standards.",
    howToUse: "Click 'Register New License', enter a serial identifier, and complete the cryptographic registration. Keep the synchronization active to renew certificates automatically.",
    benefits: [
      "Guarantees that your signal is whitelisted by major tech platforms.",
      "Satisfies FCC, CE, and international wireless compliance guidelines.",
      "Provides cryptographic proof of your digital rights in court."
    ]
  },
  legal: {
    title: "Legal & Regulatory Compliance",
    category: "Scrub & Compliance",
    summary: "Learn and test your legal standing under modern privacy frameworks like GDPR, CCPA, and decentralized digital right bills.",
    whatItDoes: "Ensures you are fully informed of your digital rights regarding likeness ownership and public recording. Includes interactive educational guides and quizzes to test your understanding of personal privacy regulations in different jurisdictions.",
    howToUse: "Read the dynamic legal compliance manual, start the 'Digital Rights Quiz', answer the questions, and evaluate your legal posture score.",
    benefits: [
      "Understand the boundaries of likeness protection in public spaces.",
      "Provides quick-reference legal citations for filing complaints.",
      "Keeps you updated on emerging neural-recording legislation."
    ]
  },
  'privacy-levels': {
    title: "Censor Shield Options",
    category: "Active Defense Settings",
    summary: "The specific masking overlays requested by your beacon and enforced on complying lenses.",
    whatItDoes: "These options dictate how your visual presence will be replaced in media captures. Platforms or wearable glasses that recognize your broadcast will apply this exact style.",
    howToUse: "Select 'Magic Removal' to be fully erased and replaced with AI background fills, 'Strict Blur' for high-radius blurring of your face and body, 'Pixelate' for retro low-resolution sensor blocking, or 'Opt-In' to allow normal recording.",
    benefits: [
      "Dynamic real-time selection of privacy strength.",
      "Low latency, standardized compliance styling.",
      "Adaptable based on physical environments or proximity."
    ]
  }
};

export const BEACON_FEATURE_GROUPS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: '📊',
    options: [
      { value: 'overview', label: 'Overview Dashboard', icon: '🛡️', desc: 'Configure layout & view status' }
    ]
  },
  {
    id: 'realtime',
    label: 'Real-Time Protection',
    icon: '📡',
    options: [
      { value: 'signal', label: 'Privacy Signal Broadcast', icon: '📡', desc: 'Configure range & signal broadcast' },
      { value: 'faces', label: 'My Saved Faces', icon: '👤', desc: 'Add faces to blur on cameras' },
      { value: 'tags', label: 'Protected Belongings', icon: '🎒', desc: 'Protect bags, children\'s items, or pets' },
      { value: 'wifi', label: 'Automated WiFi Rules', icon: '📶', desc: 'Change settings based on WiFi network' }
    ]
  },
  {
    id: 'rules',
    label: 'Rule Priority & Security',
    icon: '⚖️',
    options: [
      { value: 'hierarchy', label: 'Rule Priority Settings', icon: '⚖️', desc: 'Decide which rule wins first' },
      { value: 'perimeter', label: 'Protected Areas', icon: '📍', desc: 'Safe zones around home, school, or work' },
      { value: 'biometric', label: 'Settings Lock', icon: '🔒', desc: 'Security fingerprint or passcode' }
    ]
  },
  {
    id: 'devices',
    label: 'Connected Devices & Keys',
    icon: '🔌',
    options: [
      { value: 'pairing', label: 'Connect New Devices', icon: '🔌', desc: 'Link local wearables or keychains' },
      { value: 'licensing', label: 'Device Certifications', icon: '📋', desc: 'Official safety approvals & certificates' },
      { value: 'escrow', label: 'Law Enforcement Access Keys', icon: '🔑', desc: 'Emergency warrant keys' },
      { value: 'retention', label: 'My Data Preferences', icon: '💾', desc: 'How long logs are stored' }
    ]
  },
  {
    id: 'compliance',
    label: 'Web Rights & Legal Guides',
    icon: '📖',
    options: [
      { value: 'scrub', label: 'Online Video Blur Requests', icon: '🎬', desc: 'Scrub your face from public videos' },
      { value: 'legal', label: 'Your Privacy Rights Quiz', icon: '📖', desc: 'Quick guide on video laws' }
    ]
  }
];
