import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Activity,
  Bluetooth,
  Bot,
  Check,
  CheckSquare,
  Clock,
  Compass,
  Cpu,
  Edit2,
  EyeOff,
  FileText,
  Fingerprint,
  FlaskConical,
  Gamepad2,
  Gavel,
  Globe,
  Home,
  Layers,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Smartphone,
  Smile,
  Sparkles,
  Tag,
  Trash2,
  Users,
  Video,
  Volume2,
} from 'lucide-react';
import {
  AVATAR_CHILD_GUARD,
  AVATAR_GUARDIAN_FEMALE,
  AVATAR_GUARDIAN_MALE,
  AVATAR_CHILD_ALT,
} from '../../lib/offlineAvatars';
import {
  DEFAULT_SCRAMBLED_TRACKERS,
  DEFAULT_SOCIAL_INTEGRATIONS,
  SocialIntegrationItem,
} from '../../data/privacyBeaconMocks';
import {
  CitizenState,
  FaceRecord,
  PrivacyLevel,
  RegisteredEntity,
  WebTakedownRecord,
} from '../../types';

interface BeaconIdentityAndScrubTabsProps {
  activeTab: 'experimental' | 'tags' | 'faces' | 'scrub';
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  takedowns: WebTakedownRecord[];
  setTakedowns: React.Dispatch<React.SetStateAction<WebTakedownRecord[]>>;
  allowedList: any[];
  setAllowedList: React.Dispatch<React.SetStateAction<any[]>>;
  familyMembers: Array<{
    id: string;
    name: string;
    relation: string;
    deviceName: string;
    status: string;
    battery: number;
  }>;
  onNavigateTab: (tab: any) => void;
  onAddLog?: (log: any) => void;
  onTriggerHelpAlert: (alert: { tagId: string; tagName: string; time: string }) => void;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

export const BeaconIdentityAndScrubTabs: React.FC<BeaconIdentityAndScrubTabsProps> = ({
  activeTab,
  state,
  onChange,
  takedowns,
  setTakedowns,
  allowedList,
  setAllowedList,
  familyMembers,
  onNavigateTab,
  onAddLog,
  onTriggerHelpAlert,
  playLocalSoundTest,
}) => {
  // Tag states
  const [newTagName, setNewTagName] = useState('');
  const [newTagType, setNewTagType] = useState<'phone' | 'smart_tag' | 'key_fob' | 'airtag' | 'galaxy_tag'>('smart_tag');
  const [newTagPrivacy, setNewTagPrivacy] = useState<PrivacyLevel>('magic_removal');
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [editingTagName, setEditingTagName] = useState<string>('');
  const [ringingTagId, setRingingTagId] = useState<string | null>(null);

  // Crypto timelock & target deflection states
  const [cryptoTimer, setCryptoTimer] = useState<number>(90);
  const [currentCryptoID, setCurrentCryptoID] = useState<string>('0xFD23-A9B3-CE82-D0F4');
  const [nextCryptoID, setNextCryptoID] = useState<string>('0xFD23-7F91-32CB-140F');
  const nextCryptoIDRef = useRef(nextCryptoID);
  nextCryptoIDRef.current = nextCryptoID;
  const [scrambledTrackers, setScrambledTrackers] = useState<
    Array<{ id: string; name: string; type: string; status: string; timestamp: string }>
  >(DEFAULT_SCRAMBLED_TRACKERS);
  const [isSweepingTrackers, setIsSweepingTrackers] = useState<boolean>(false);

  // Faces states
  const [newFaceName, setNewFaceName] = useState('');
  const [newFacePhoto, setNewFacePhoto] = useState(AVATAR_GUARDIAN_FEMALE);
  const [calibratingFaceId, setCalibratingFaceId] = useState<string | null>(null);
  const [calibrationProgress, setCalibrationProgress] = useState<number>(0);
  const [simulatingFaceSearch, setSimulatingFaceSearch] = useState(false);
  const [faceSearchProgress, setFaceSearchProgress] = useState(0);
  const [, setFaceSearchResult] = useState<string | null>(null);
  const [faceSearchLogs, setFaceSearchLogs] = useState<string[]>([]);

  // Retroactive Scrub states
  const [isScanningCrawler, setIsScanningCrawler] = useState(false);
  const [newScrubUrl, setNewScrubUrl] = useState('');
  const [newScrubPlatform, setNewScrubPlatform] = useState<'youtube' | 'tiktok' | 'instagram' | 'web_index'>('youtube');
  const [socialIntegrations, setSocialIntegrations] = useState<SocialIntegrationItem[]>(DEFAULT_SOCIAL_INTEGRATIONS);
  const [syncingAppId, setSyncingAppId] = useState<string | null>(null);
  const [isSimulatingUpload, setIsSimulatingUpload] = useState(false);
  const [simulationMsg, setSimulationMsg] = useState('');
  const [isAutoSweeping, setIsAutoSweeping] = useState(true);
  const [sweepIntensity, setSweepIntensity] = useState<'weekly' | 'daily' | 'realtime'>('daily');
  const [newAllowedName, setNewAllowedName] = useState('');
  const [newAllowedPlatform, setNewAllowedPlatform] = useState('youtube');
  const [newAllowedIdent, setNewAllowedIdent] = useState('');
  const [isSimulatingAllowedUpload, setIsSimulatingAllowedUpload] = useState(false);
  const [allowedUploadLogs, setAllowedUploadLogs] = useState<string[]>([]);
  const [editingAllowedItem, setEditingAllowedItem] = useState<any | null>(null);
  const [selectedLetterTakedown, setSelectedLetterTakedown] = useState<WebTakedownRecord | null>(null);
  const [copiedNoticeSummary, setCopiedNoticeSummary] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCryptoTimer((prev) => {
        if (prev <= 1) {
          setTimeout(() => {
            const hex = '0123456789ABCDEF';
            let newNextId = '0xFD23-';
            for (let i = 0; i < 3; i++) {
              let part = '';
              for (let j = 0; j < 4; j++) {
                part += hex[Math.floor(Math.random() * 16)];
              }
              newNextId += part + (i < 2 ? '-' : '');
            }

            const current = nextCryptoIDRef.current;
            setCurrentCryptoID(current);
            setNextCryptoID(newNextId);

            if (onAddLog) {
              onAddLog({
                deviceModel: 'CHILD_SHIELD_CONTROLLER',
                action: 'rotated',
                shieldApplied: 'ROTATE_CRYPTOGRAPHIC_ID_ROTATION_SUCCESS',
                distance: 0,
                rotatedId: current,
              });
            }
          }, 0);

          return 90;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [onAddLog]);

  const playTagBuzzerSound = () => {
    try {
      // @ts-ignore
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();

      const playChirp = (startTime: number, duration: number, frequency: number) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(frequency, startTime);
        osc.frequency.exponentialRampToValueAtTime(frequency - 100, startTime + duration);

        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.08, startTime + 0.015);
        gainNode.gain.linearRampToValueAtTime(0, startTime + duration);

        osc.start(startTime);
        osc.stop(startTime + duration + 0.05);
      };

      const now = ctx.currentTime;
      playChirp(now, 0.08, 2200);
      playChirp(now + 0.14, 0.08, 2400);
      playChirp(now + 0.28, 0.12, 2600);
    } catch (err) {
      console.error('Tag buzzer sound error', err);
    }
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;

    const newTag: RegisteredEntity = {
      id: 'tag-' + Date.now(),
      name: newTagName,
      type: newTagType,
      isActive: true,
      privacyLevel: newTagPrivacy,
      batteryPercent: Math.floor(Math.random() * 20) + 80,
    };

    onChange({
      ...state,
      registeredEntities: [...state.registeredEntities, newTag],
    });
    setNewTagName('');
  };

  const handleDeleteTag = (id: string) => {
    onChange({
      ...state,
      registeredEntities: state.registeredEntities.filter((tag) => tag.id !== id),
    });
  };

  const handleTriggerTrackingSweep = () => {
    setIsSweepingTrackers(true);
    setScrambledTrackers((prev) => [
      {
        id: 'trk-sweep-' + Date.now(),
        name: 'Simulated Surveillance CCTV Probe',
        type: 'Facial Matcher Crawler',
        status: 'DEFLECTED',
        timestamp: 'Just now',
      },
      ...prev,
    ]);

    setTimeout(() => {
      setIsSweepingTrackers(false);
      window.dispatchEvent(
        new CustomEvent('trigger-test-alert', {
          detail: {
            title: '🛡️ Tracking Sweep Scrambled!',
            body: 'Simulated tracking probes scanned the area, but the 90-second cryptographic ID rotation rendered the child tag completely untrackable!',
            type: 'blocking',
          },
        })
      );
    }, 2500);
  };

  const handleToggleTagStatus = (id: string) => {
    onChange({
      ...state,
      registeredEntities: state.registeredEntities.map((tag) =>
        tag.id === id ? { ...tag, isActive: !tag.isActive } : tag
      ),
    });
  };

  const handleRenameTag = (id: string, newName: string) => {
    if (newName.trim()) {
      onChange({
        ...state,
        registeredEntities: state.registeredEntities.map((tag) =>
          tag.id === id ? { ...tag, name: newName.trim() } : tag
        ),
      });
    }
    setEditingTagId(null);
  };

  const handleTagPrivacyChange = (id: string, level: PrivacyLevel) => {
    onChange({
      ...state,
      registeredEntities: state.registeredEntities.map((tag) =>
        tag.id === id ? { ...tag, privacyLevel: level } : tag
      ),
    });
  };

  const handleAddFace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaceName.trim()) return;

    const newFace: FaceRecord = {
      id: 'face-' + Date.now(),
      name: newFaceName,
      photoUrl: newFacePhoto,
      isRegistered: true,
      confidenceScore: 0.9 + Math.random() * 0.09,
    };

    onChange({
      ...state,
      registeredFaces: [...state.registeredFaces, newFace],
    });
    setNewFaceName('');
  };

  const handleDeleteFace = (id: string) => {
    onChange({
      ...state,
      registeredFaces: state.registeredFaces.filter((face) => face.id !== id),
    });
  };

  const handleToggleFaceStatus = (id: string) => {
    onChange({
      ...state,
      registeredFaces: state.registeredFaces.map((face) =>
        face.id === id ? { ...face, isRegistered: !face.isRegistered } : face
      ),
    });
  };

  const toggleSocialApp = (id: string) => {
    setSocialIntegrations((prev) =>
      prev.map((app) => {
        if (app.id === id) {
          const nextEnabled = !app.enabled;
          return {
            ...app,
            enabled: nextEnabled,
            status: nextEnabled ? 'connected' : 'disconnected',
            handshakeLog: nextEnabled
              ? 'Re-enabled. Secure API token validated.'
              : 'Integration disabled by user choice. Platform sync paused.',
          };
        }
        return app;
      })
    );
  };

  const triggerSocialHandshake = (id: string) => {
    setSyncingAppId(id);
    setSocialIntegrations((prev) =>
      prev.map((app) => {
        if (app.id === id) {
          return { ...app, status: 'handshake', handshakeLog: 'Initiating fresh OAuth handshake protocol...' };
        }
        return app;
      })
    );

    setTimeout(() => {
      setSocialIntegrations((prev) =>
        prev.map((app) => {
          if (app.id === id) {
            return {
              ...app,
              status: 'connected',
              handshakeLog: 'Handshake successful. Verified 256-bit SHA face template sync.',
              lastChecked: 'Just Now',
            };
          }
          return app;
        })
      );
      setSyncingAppId(null);
    }, 1500);
  };

  const simulateSocialUploadDetection = () => {
    const activePlatforms = socialIntegrations.filter((app) => app.enabled);
    if (activePlatforms.length === 0) {
      setSimulationMsg('❌ Error: All social media API connections are disabled. Enable at least one platform to simulate automatic scanning.');
      return;
    }

    setIsSimulatingUpload(true);
    setSimulationMsg('Uploading mock video containing registered face template to active platforms...');

    setTimeout(() => {
      const randomApp = activePlatforms[Math.floor(Math.random() * activePlatforms.length)];

      const mockUrls = {
        youtube: 'https://youtube.com/watch?v=scrub_' + Math.random().toString(36).substr(2, 8),
        instagram: 'https://instagram.com/reel/scrub_' + Math.random().toString(36).substr(2, 8),
        tiktok: 'https://tiktok.com/@creator/video/scrub_' + Math.random().toString(36).substr(2, 8),
      };

      const targetUrl = mockUrls[randomApp.id as keyof typeof mockUrls] || 'https://youtube.com/watch?v=scrub_generic';

      const newRecord: WebTakedownRecord = {
        id: 'tk-' + Date.now(),
        platform: randomApp.id as 'youtube' | 'tiktok' | 'instagram',
        url: targetUrl,
        confidenceScore: parseFloat((0.9 + Math.random() * 0.09).toFixed(2)),
        status: 'detected',
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      };

      setTakedowns((prev) => [newRecord, ...prev]);
      setSimulationMsg(
        `✅ Detected & Flagged! ${randomApp.name} detected your registered face hash in an uploaded vlog. The API immediately flagged it for retroactive scrubbing! Check your list below.`
      );
      setIsSimulatingUpload(false);
    }, 2000);
  };

  return (
    <>
      {activeTab === 'experimental' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="bg-slate-950/60 border border-slate-900 rounded-xl p-5 space-y-3 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5 font-sans">
                  <FlaskConical className="w-4 h-4 text-emerald-400 animate-pulse" />
                  Speculative &amp; Experimental Countermeasures Lab
                </h3>
                <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                  Sandbox for next-generation privacy shielding. Simulate biothermal masking, retroreflective lens disruption, and adversarial AI countermeasures.
                </p>
              </div>
              <span className="text-[10px] bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 px-2.5 py-0.5 rounded-full font-mono uppercase font-semibold">
                Speculative Tech Area
              </span>
            </div>

            <div className="bg-yellow-500/5 border border-yellow-500/10 rounded-lg p-3 flex items-start gap-2.5 text-[10px] text-yellow-400/90 leading-relaxed font-sans">
              <span className="text-sm shrink-0">⚠️</span>
              <div>
                <strong className="block text-white mb-0.5">Physical Device Limitations</strong>
                These defenses are highly advanced simulations of prototype concepts. Standard smartphones do not possess near-IR or active-laser arrays natively. Refer to the diagnostic panel on the right to verify which shields can run directly on your current browser.
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-4 space-y-4">
                <h4 className="text-xs font-bold text-slate-300 font-mono tracking-wider uppercase border-b border-slate-900 pb-2">
                  Active Shields Configuration
                </h4>

                <div className="space-y-3">
                  <div
                    className={`p-3.5 rounded-xl border transition-all ${
                      state.thermalPulseEnabled
                        ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                        : 'bg-slate-950/20 border-slate-900/60 text-slate-400'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5 text-emerald-400" />
                          Thermal Infrared (FLIR) Pulse Masker
                        </span>
                        <span className="text-[10px] text-slate-400 block leading-relaxed pr-2">
                          Emits rapid, micro-calibrated biothermal pulses. Simulates heat signature masking to prevent biometric FLIR face-mapping.
                        </span>
                      </div>
                      <button
                        type="button"
                        id="toggle-thermal-masker"
                        onClick={() => onChange({ ...state, thermalPulseEnabled: !state.thermalPulseEnabled })}
                        className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase border transition shrink-0 ${
                          state.thermalPulseEnabled
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                      >
                        {state.thermalPulseEnabled ? 'ACTIVE' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  <div
                    className={`p-3.5 rounded-xl border transition-all ${
                      state.retroScramblerEnabled
                        ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                        : 'bg-slate-950/20 border-slate-900/60 text-slate-400'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                          <EyeOff className="w-3.5 h-3.5 text-emerald-400" />
                          Retroreflective Lens Scrambler
                        </span>
                        <span className="text-[10px] text-slate-400 block leading-relaxed pr-2">
                          Detects optical feedback from smartphone or CCTV camera lenses. Triggers targeted safe anti-reflection flares to overexpose captures.
                        </span>
                      </div>
                      <button
                        type="button"
                        id="toggle-retro-scrambler"
                        onClick={() => onChange({ ...state, retroScramblerEnabled: !state.retroScramblerEnabled })}
                        className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase border transition shrink-0 ${
                          state.retroScramblerEnabled
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                      >
                        {state.retroScramblerEnabled ? 'ACTIVE' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  <div
                    className={`p-3.5 rounded-xl border transition-all ${
                      state.antiLipReadingEnabled
                        ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                        : 'bg-slate-950/20 border-slate-900/60 text-slate-400'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                          <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                          Anti-Lip Reading Coordinate Deflector
                        </span>
                        <span className="text-[10px] text-slate-400 block leading-relaxed pr-2">
                          Feeds micro-oscillations into real-time facial feature bounding boxes to prevent AI lip-reconstruction.
                        </span>
                      </div>
                      <button
                        type="button"
                        id="toggle-lip-reading"
                        onClick={() => onChange({ ...state, antiLipReadingEnabled: !state.antiLipReadingEnabled })}
                        className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase border transition shrink-0 ${
                          state.antiLipReadingEnabled
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                      >
                        {state.antiLipReadingEnabled ? 'ACTIVE' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  <div
                    className={`p-3.5 rounded-xl border transition-all ${
                      state.lidarMeshFloodEnabled
                        ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                        : 'bg-slate-950/20 border-slate-900/60 text-slate-400'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-emerald-400" />
                          LiDAR 3D Mesh Deflection Projector
                        </span>
                        <span className="text-[10px] text-slate-400 block leading-relaxed pr-2">
                          Emits spatial depth laser deflection pulses to scramble point-cloud 3D mapping scans of nearby devices.
                        </span>
                      </div>
                      <button
                        type="button"
                        id="toggle-lidar-mesh"
                        onClick={() => onChange({ ...state, lidarMeshFloodEnabled: !state.lidarMeshFloodEnabled })}
                        className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase border transition shrink-0 ${
                          state.lidarMeshFloodEnabled
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                      >
                        {state.lidarMeshFloodEnabled ? 'ACTIVE' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  <div
                    className={`p-3.5 rounded-xl border transition-all ${
                      state.adversarialPoisoning
                        ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                        : 'bg-slate-950/20 border-slate-900/60 text-slate-400'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                          <Bot className="w-3.5 h-3.5 text-emerald-400" />
                          Adversarial Pixel Poisoning
                        </span>
                        <span className="text-[10px] text-slate-400 block leading-relaxed pr-2">
                          Injects specialized high-contrast color noise patterns into smart video feeds to corrupt convolutional neural networks.
                        </span>
                      </div>
                      <button
                        type="button"
                        id="toggle-adversarial"
                        onClick={() => onChange({ ...state, adversarialPoisoning: !state.adversarialPoisoning })}
                        className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase border transition shrink-0 ${
                          state.adversarialPoisoning
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                      >
                        {state.adversarialPoisoning ? 'ACTIVE' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  <div
                    className={`p-3.5 rounded-xl border transition-all ${
                      state.decoyPersonaBroadcast
                        ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                        : 'bg-slate-950/20 border-slate-900/60 text-slate-400'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-emerald-400" />
                          Decoy Metadata &amp; BLE Spoofing
                        </span>
                        <span className="text-[10px] text-slate-400 block leading-relaxed pr-2">
                          Broadcasting randomized device MAC payloads to generate multiple mock metadata targets, confusing localization tracking.
                        </span>
                      </div>
                      <button
                        type="button"
                        id="toggle-decoy"
                        onClick={() => onChange({ ...state, decoyPersonaBroadcast: !state.decoyPersonaBroadcast })}
                        className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase border transition shrink-0 ${
                          state.decoyPersonaBroadcast
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                      >
                        {state.decoyPersonaBroadcast ? 'ACTIVE' : 'OFF'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                  <h4 className="text-xs font-bold text-slate-300 font-mono tracking-wider uppercase flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-emerald-400" />
                    Real-World Compatibility Diagnostics
                  </h4>
                  <span className="text-[9px] font-mono text-slate-500">USER DEVICE CHECK</span>
                </div>

                <p className="text-[10px] text-slate-400 leading-normal font-sans">
                  Will this app work on your phone in real life? Standard browsers restrict direct hardware radio controls. Let's inspect your current device capabilities:
                </p>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-slate-900 text-[10px]">
                    <span className="text-slate-300 font-sans">GPS Geofencing / Zone Protection</span>
                    <div className="flex items-center gap-1.5 font-mono">
                      <span className="text-emerald-400">●</span>
                      <span className="text-slate-300">NATIVELY SUPPORTED</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-slate-900 text-[10px]">
                    <div className="space-y-0.5">
                      <span className="text-slate-300 block font-sans">Haptic Pocket Buzzers (Alerts)</span>
                      <span className="text-[9px] text-slate-500 block font-sans">Tested via browser Vibration API</span>
                    </div>
                    <button
                      type="button"
                      id="test-phone-buzz-btn"
                      onClick={() => {
                        if (navigator.vibrate) {
                          navigator.vibrate([100, 50, 100]);
                          if (onAddLog) {
                            onAddLog({
                              title: 'Diagnostic Test',
                              text: 'Triggered pocket vibration buzzer pattern [100ms, 50ms, 100ms] natively.',
                              type: 'info',
                            });
                          }
                        } else {
                          if (onAddLog) {
                            onAddLog({
                              title: 'Diagnostic Fail',
                              text: 'Vibration API is not supported on this browser/platform.',
                              type: 'warning',
                            });
                          }
                        }
                      }}
                      className="px-2 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded font-mono font-bold uppercase text-[9px] transition shrink-0"
                    >
                      TEST PHONE BUZZ
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-slate-900 text-[10px]">
                    <span className="text-slate-300 font-sans">Acoustic Mic Saturation / Scrambling</span>
                    <div className="flex items-center gap-1.5 font-mono">
                      <span className="text-emerald-400">●</span>
                      <span className="text-slate-300">NATIVELY SUPPORTED (via AudioContext)</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-slate-900 text-[10px]">
                    <div className="space-y-0.5">
                      <span className="text-slate-300 block font-sans">WebBluetooth API (Device Interfacing)</span>
                      <span className="text-[9px] text-slate-500 block font-sans">Requires Chrome, Edge, or Opera</span>
                    </div>
                    <span
                      className={`font-mono px-1.5 py-0.5 rounded text-[8px] font-bold ${
                        'bluetooth' in navigator ? 'bg-emerald-500/10 text-emerald-400' : 'bg-yellow-500/10 text-yellow-500'
                      }`}
                    >
                      {'bluetooth' in navigator ? 'AVAILABLE' : 'RESTRICTED / EMULATED'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-slate-900 text-[10px]">
                    <div className="space-y-0.5">
                      <span className="text-slate-300 block font-sans">Physical Optical/IR Lasers</span>
                      <span className="text-[9px] text-slate-500 block font-sans">Requires BlurBubble Companion Badge</span>
                    </div>
                    <span className="bg-blue-500/10 border border-blue-500/20 text-blue-400 font-mono px-1.5 py-0.5 rounded text-[8px] font-bold">
                      COMPANION GEAR ONLY
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                  <h4 className="text-xs font-bold text-slate-300 font-mono tracking-wider uppercase flex items-center gap-1.5">
                    <Gamepad2 className="w-4 h-4 text-emerald-400" />
                    Intrusion Simulation Feed
                  </h4>
                  <span className="text-[9px] bg-red-500/10 border border-red-500/20 text-red-400 px-1.5 py-0.5 rounded font-mono font-bold animate-pulse">
                    LIVE ATTACK
                  </span>
                </div>

                <div className="relative aspect-video bg-slate-950 border border-slate-900 rounded-lg overflow-hidden flex flex-col justify-between p-3">
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#020617_1px,transparent_1px),linear-gradient(to_bottom,#020617_1px,transparent_1px)] bg-[size:16px_16px] opacity-20 pointer-events-none" />

                  <div className="relative z-10 flex items-center justify-between text-[9px] font-mono text-slate-500">
                    <span>RECON_CAM_ID: SW-770</span>
                    <span>RES: 1080P // fps: 30</span>
                  </div>

                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="relative w-40 h-40">
                      <div
                        className={`absolute inset-0 border rounded-[50%_40%] transition-all duration-300 ${
                          state.adversarialPoisoning
                            ? 'border-red-500/10 bg-red-500/5 animate-pulse'
                            : state.thermalPulseEnabled
                              ? 'border-yellow-500/20 bg-yellow-500/5 animate-ping'
                              : 'border-emerald-500/40 bg-emerald-500/5'
                        }`}
                      />

                      <div className="absolute inset-x-0 top-1/3 flex justify-around px-8">
                        <div
                          className={`w-3.5 h-2 rounded-full border border-emerald-500/60 relative ${
                            state.retroScramblerEnabled ? 'bg-white shadow-[0_0_15px_#fff]' : ''
                          }`}
                        />
                        <div
                          className={`w-3.5 h-2 rounded-full border border-emerald-500/60 relative ${
                            state.retroScramblerEnabled ? 'bg-white shadow-[0_0_15px_#fff]' : ''
                          }`}
                        />
                      </div>

                      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 w-1 h-6 border-l border-emerald-500/60" />

                      <div
                        className={`absolute bottom-1/4 left-1/2 -translate-x-1/2 w-10 h-3 rounded-[50%] border-b transition-all ${
                          state.antiLipReadingEnabled ? 'border-red-400 border-t scale-y-125 animate-bounce' : 'border-emerald-500/60'
                        }`}
                      />

                      {state.thermalPulseEnabled && (
                        <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle,rgba(234,179,8,0.15)_0%,transparent_70%)] animate-pulse" />
                      )}

                      {state.retroScramblerEnabled && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-16 h-16 rounded-full bg-white opacity-90 animate-ping" />
                          <div className="absolute w-20 h-20 rounded-full bg-emerald-400 opacity-60 animate-pulse" />
                        </div>
                      )}

                      {state.lidarMeshFloodEnabled && (
                        <div className="absolute inset-0 grid grid-cols-4 gap-2 opacity-30">
                          {Array.from({ length: 16 }).map((_, i) => (
                            <div key={i} className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" style={{ animationDelay: `${i * 100}ms` }} />
                          ))}
                        </div>
                      )}

                      {state.adversarialPoisoning && (
                        <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center opacity-90 border border-red-500/40 rounded-xl">
                          <span className="text-[10px] font-mono font-bold text-red-500 animate-pulse">CATASTROPHIC MATRIX POISONING</span>
                          <span className="text-[8px] font-mono text-slate-500">FACIAL IDENTIFIER CORRUPTED</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="relative z-10 flex flex-col gap-1 text-[9px] font-mono">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">TRACKING TARGET STATUS</span>
                      <span
                        className={`font-bold uppercase ${
                          state.adversarialPoisoning
                            ? 'text-red-500'
                            : state.thermalPulseEnabled || state.retroScramblerEnabled || state.antiLipReadingEnabled || state.lidarMeshFloodEnabled
                              ? 'text-yellow-400 animate-pulse'
                              : 'text-emerald-400'
                        }`}
                      >
                        {state.adversarialPoisoning
                          ? 'LOST_TARGET'
                          : state.thermalPulseEnabled || state.retroScramblerEnabled || state.antiLipReadingEnabled || state.lidarMeshFloodEnabled
                            ? 'DEFLECTING / COMPROMISED'
                            : 'LOCKED_ON // NORMAL'}
                      </span>
                    </div>

                    <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          state.adversarialPoisoning
                            ? 'bg-red-500 w-[5%]'
                            : state.retroScramblerEnabled
                              ? 'bg-yellow-400 w-1/4'
                              : state.thermalPulseEnabled || state.antiLipReadingEnabled || state.lidarMeshFloodEnabled
                                ? 'bg-yellow-400 w-[45%]'
                                : 'bg-emerald-500 w-full'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'tags' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-emerald-400" />
                Universal Tagging &amp; Object Protection
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('pairing')}
                className="self-start sm:self-auto px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 text-xs font-bold rounded-lg flex items-center gap-1.5 transition"
              >
                <Bluetooth className="w-3.5 h-3.5" />
                Go to BLE Pairing Console
              </button>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Attach compact BLE beacons, smart tags, or anchor points to children's apparel, valuable business prototypes, proprietary products, private artwork, film sets, or secret recipes. Open-source AI scanning models and BlurBubble-compatible smart cameras read these broadcast handshakes, instantly blurring or erasing the designated items to protect intellectual property and personal privacy alike.
            </p>
          </div>

          <form onSubmit={handleAddTag} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Register Protected Object or Beacon</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Item / Object Name</label>
                <input
                  id="tag-name-input"
                  type="text"
                  placeholder="e.g. Generation-4 AI Chip Prototype"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Device / Asset Type</label>
                <select
                  id="tag-type-select"
                  value={newTagType}
                  onChange={(e: any) => setNewTagType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                >
                  <option value="prototype">🔬 Confidential Business Prototype / Product</option>
                  <option value="artwork">🎨 Proprietary Art / Gallery Piece / Cinema Set</option>
                  <option value="building">🏢 Protected Location / Shopfront / Signage</option>
                  <option value="valuable">💎 Private Asset / Vault / Secret Document</option>
                  <option value="smart_tag">🎒 BlurBubble Smart Tag (Standard Child/Family)</option>
                  <option value="airtag">🍎 Apple AirTag (Re-used BLE Beacon)</option>
                  <option value="galaxy_tag">🌌 Samsung Galaxy SmartTag (Re-used)</option>
                  <option value="phone">📱 Smartphone App (This Device / Second Phone)</option>
                  <option value="key_fob">🔑 Specialized Keychain Fob</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Assigned Censor Shield</label>
                <select
                  id="tag-privacy-select"
                  value={newTagPrivacy}
                  onChange={(e: any) => setNewTagPrivacy(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                >
                  <option value="magic_removal">🪄 Magic Eraser Removal (Inpaint Empty Space)</option>
                  <option value="strict_blur">🔴 Strict Blur (Dense Obfuscation)</option>
                  <option value="pixelate">🟡 8-Bit Pixelate (Low Fidelity)</option>
                  <option value="emoji">🔵 Shield Avatar (Interception Graphic)</option>
                  <option value="black_bar">⚫ Censored Black Bar (Classic Ban)</option>
                </select>
              </div>
            </div>
            <button
              id="add-tag-btn"
              type="submit"
              className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Protection Beacon Tag
            </button>
          </form>

          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              Broadcasting Shield Beacon Directory ({state.registeredEntities.length})
            </span>

            <div className="space-y-2.5">
              {state.registeredEntities.map((tag) => (
                <div
                  key={tag.id}
                  className={`border rounded-xl p-4 bg-slate-950/40 flex flex-col gap-3 transition-all duration-300 ${
                    ringingTagId === tag.id
                      ? 'border-emerald-500 bg-slate-950/80 shadow-[0_0_20px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/30'
                      : tag.isActive
                        ? 'border-slate-800'
                        : 'border-slate-900 opacity-60'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-9 h-9 rounded-lg bg-slate-900 border flex items-center justify-center text-sm shrink-0 transition-colors ${
                          ringingTagId === tag.id ? 'border-emerald-500 bg-emerald-950/30' : 'border-slate-800'
                        }`}
                      >
                        {tag.type === 'smart_tag'
                          ? '🎒'
                          : tag.type === 'phone'
                            ? '📱'
                            : tag.type === 'airtag'
                              ? '🍎'
                              : tag.type === 'galaxy_tag'
                                ? '🌌'
                                : tag.type === 'key_fob'
                                  ? '🔑'
                                  : tag.type === 'prototype'
                                    ? '🔬'
                                    : tag.type === 'artwork'
                                      ? '🎨'
                                      : tag.type === 'building'
                                        ? '🏢'
                                        : '💎'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {editingTagId === tag.id ? (
                            <input
                              type="text"
                              value={editingTagName}
                              onChange={(e) => setEditingTagName(e.target.value)}
                              onBlur={() => handleRenameTag(tag.id, editingTagName)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleRenameTag(tag.id, editingTagName);
                                if (e.key === 'Escape') setEditingTagId(null);
                              }}
                              className="bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-xs text-white font-sans focus:outline-none focus:border-cyan-500 w-full max-w-[180px]"
                              autoFocus
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTagId(tag.id);
                                setEditingTagName(tag.name);
                              }}
                              className="flex items-center gap-1.5 cursor-pointer text-left hover:text-cyan-400 group/name"
                              title="Click to rename"
                            >
                              <span className="text-sm font-semibold text-white group-hover/name:text-cyan-400 transition-colors">
                                {tag.name}
                              </span>
                              <Edit2 className="w-3 h-3 text-slate-500 group-hover/name:text-cyan-400 transition-colors shrink-0" />
                            </button>
                          )}
                          <span className="text-[8px] bg-slate-900 text-slate-500 border border-slate-800/80 px-1.5 py-0.2 rounded font-mono uppercase">
                            {tag.type}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-1">
                          <span className="text-[9px] bg-slate-900 text-slate-400 border border-slate-800 px-1.5 py-0.2 rounded font-mono">
                            Battery: {tag.batteryPercent}%
                          </span>
                          <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-900/60 px-1.5 py-0.2 rounded font-mono uppercase">
                            Target Shield: {tag.privacyLevel.toUpperCase().replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end md:self-center">
                      <div>
                        <select
                          id={`tag-shield-${tag.id}`}
                          value={tag.privacyLevel}
                          onChange={(e) => handleTagPrivacyChange(tag.id, e.target.value as PrivacyLevel)}
                          className="bg-slate-900 border border-slate-850 rounded px-2 py-1 text-[10px] text-slate-300 focus:outline-none focus:border-emerald-500/40"
                        >
                          <option value="magic_removal">Magic Eraser</option>
                          <option value="strict_blur">Strict Blur</option>
                          <option value="pixelate">Pixelate</option>
                          <option value="emoji">Shield Avatar</option>
                          <option value="black_bar">Black Bar</option>
                          <option value="none">No Shield</option>
                        </select>
                      </div>

                      <button
                        id={`toggle-tag-${tag.id}`}
                        onClick={() => handleToggleTagStatus(tag.id)}
                        className={`text-[10px] px-2.5 py-1 rounded font-bold transition ${
                          tag.isActive
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                            : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-750'
                        }`}
                      >
                        {tag.isActive ? 'BROADCASTING' : 'MUTED'}
                      </button>

                      {editingTagId === tag.id ? (
                        <button
                          id={`save-tag-btn-${tag.id}`}
                          type="button"
                          onClick={() => handleRenameTag(tag.id, editingTagName)}
                          className="text-[10px] px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-400 font-bold rounded transition flex items-center gap-1 cursor-pointer"
                          title="Save Name"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save</span>
                        </button>
                      ) : (
                        <button
                          id={`rename-tag-btn-${tag.id}`}
                          type="button"
                          onClick={() => {
                            setEditingTagId(tag.id);
                            setEditingTagName(tag.name);
                          }}
                          className="text-[10px] px-2.5 py-1 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 font-bold rounded transition flex items-center gap-1 cursor-pointer"
                          title="Rename Tag"
                        >
                          <Edit2 className="w-3 h-3 text-slate-400" />
                          <span>Rename</span>
                        </button>
                      )}

                      <button
                        id={`delete-tag-${tag.id}`}
                        onClick={() => handleDeleteTag(tag.id)}
                        className="p-1 text-slate-500 hover:text-red-400 transition"
                        title="Delete Tag"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-900/40">
                    <button
                      type="button"
                      onClick={() => {
                        setRingingTagId(tag.id);
                        playTagBuzzerSound();
                        setTimeout(() => {
                          setRingingTagId((current) => (current === tag.id ? null : current));
                        }, 3000);
                      }}
                      className={`flex items-center gap-1.5 text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all ${
                        ringingTagId === tag.id
                          ? 'bg-emerald-500 text-slate-950 animate-pulse font-extrabold shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                          : 'bg-slate-900 hover:bg-slate-850 text-emerald-400 border border-emerald-500/10 hover:border-emerald-500/30'
                      }`}
                      title="Trigger a high-frequency audible sweep on this smart tag's buzzer to find it"
                    >
                      <Volume2 className={`w-3.5 h-3.5 ${ringingTagId === tag.id ? 'animate-bounce' : ''}`} />
                      <span>{ringingTagId === tag.id ? 'CHIRPING BUZZER...' : '🔊 Play Sound on Tag (Find Tag)'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const now = new Date();
                        const timeStr = now.toTimeString().split(' ')[0];
                        onTriggerHelpAlert({
                          tagId: tag.id,
                          tagName: tag.name,
                          time: timeStr,
                        });
                        window.dispatchEvent(
                          new CustomEvent('trigger-test-alert', {
                            detail: {
                              title: '🚨 ACTIVE HELP ALERT: Son Needs Help!',
                              body: `Help request pressed on child tag: ${tag.name}. Mobile phone alert initiated.`,
                              type: 'child_blocking',
                            },
                          })
                        );
                      }}
                      className="flex items-center gap-1.5 text-[10px] font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 px-3 py-1.5 rounded-lg transition-all"
                      title="Simulate child pressing the physical help button on this tag (triggers urgent phone alert)"
                    >
                      <Radio className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                      <span>🔘 Press Tag Button (Simulate Help Call)</span>
                    </button>

                    {ringingTagId === tag.id && (
                      <span className="text-[9px] font-mono text-emerald-400 animate-pulse font-semibold sm:ml-auto flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
                        CHIRPING BROADCAST IN PROGRESS
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5 space-y-4 mt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800/80 pb-3 gap-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                  <ShieldAlert className="w-4 h-4 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider font-sans">Child Beacon Anti-Tracking Matrix</h4>
                  <p className="text-[10px] text-slate-400">GDPR Recital 38 &amp; COPPA Safeguards (CHILD_TAG_SHIELD_SECURE)</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-900/40 px-2 py-0.5 rounded uppercase flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block"></span>
                  ID ACTIVE: {cryptoTimer}s LEFT
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-950 border border-slate-900 rounded-xl p-3.5 space-y-2 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-1 text-[8px] font-mono text-emerald-500/30 font-bold uppercase tracking-widest pointer-events-none">
                  CURRENT_FINGERPRINT
                </div>
                <span className="text-[9px] text-slate-500 font-mono font-bold uppercase block">Broadcast Signature (MAC Scrambled)</span>
                <div className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/20 p-2 rounded border border-emerald-900/30 select-all truncate">
                  {currentCryptoID}
                </div>
                <div className="flex justify-between items-center text-[8px] font-mono text-slate-500">
                  <span>Status: BROADCASTING ACTIVE</span>
                  <span>Power: Standard (0 dBm)</span>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-900 rounded-xl p-3.5 space-y-2 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-1 text-[8px] font-mono text-slate-500/30 font-bold uppercase tracking-widest pointer-events-none">
                  NEXT_QUEUE
                </div>
                <span className="text-[9px] text-slate-500 font-mono font-bold uppercase block">Precalculated Next Fingerprint</span>
                <div className="text-xs font-mono font-bold text-slate-400 bg-slate-900/40 p-2 rounded border border-slate-800/80 select-all truncate">
                  {nextCryptoID}
                </div>
                <div className="flex justify-between items-center text-[8px] font-mono text-slate-500">
                  <span>Rotation: Automatic (SHA-256)</span>
                  <span>Est: in {cryptoTimer} seconds</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 space-y-3">
              <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                <span className="text-[10px] text-slate-400 uppercase font-mono font-bold flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-rose-400" />
                  Simulated Deflected Tracking Scrapers ({scrambledTrackers.length})
                </span>
                <button
                  type="button"
                  onClick={handleTriggerTrackingSweep}
                  disabled={isSweepingTrackers}
                  className={`px-2.5 py-1 rounded text-[9px] font-mono font-bold uppercase border transition ${
                    isSweepingTrackers
                      ? 'bg-rose-500/10 border-rose-500/40 text-rose-400'
                      : 'bg-slate-900 hover:bg-slate-850 border-slate-800 text-slate-300'
                  }`}
                >
                  {isSweepingTrackers ? 'SWEEPING REGISTRY...' : '⚡ Trigger Probe Sweep Simulation'}
                </button>
              </div>

              <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                {scrambledTrackers.map((track) => (
                  <div
                    key={track.id}
                    className="flex justify-between items-center text-[10px] font-mono bg-slate-900/30 border border-slate-900/60 p-2 rounded hover:border-slate-800 transition"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0"></span>
                      <span className="text-slate-300 font-bold">{track.name}</span>
                      <span className="text-[8px] bg-slate-900 text-slate-500 border border-slate-850 px-1 py-0.2 rounded">{track.type}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-900/30 px-1.5 py-0.2 rounded uppercase">
                        {track.status}
                      </span>
                      <span className="text-[8px] text-slate-500">{track.timestamp}</span>
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[9px] text-slate-500 leading-normal font-sans pt-1">
                ℹ️ By rotating the cryptographic ID every 90 seconds, Bluetooth-sniffing cameras and regional retail scanners are blocked from cross-referencing your children's tags. They see an entirely unrelated signal fingerprint on every sweep, preventing digital stalking.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'faces' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-blue-400 font-semibold text-sm">
              <Smile className="w-4 h-4" />
              Saved Faces list (Faces to Keep Blurred)
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Backup protection. If your smart tags or phone run out of battery or are out of range, nearby smart glasses can still recognize your face and blur it automatically. Photos are saved only on your device and are never sent to any external server.
            </p>
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <div className="space-y-0.5 pr-4">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Smart Glasses Recognition Opt-Out</h4>
              <p className="text-[10px] text-slate-400">
                Instruct nearby smart glasses to automatically recognize and blur your face or your family's faces.
              </p>
            </div>
            <button
              id="face-optout-toggle"
              onClick={() => onChange({ ...state, facialRecognitionOptOut: !state.facialRecognitionOptOut })}
              className={`text-[10px] px-3 py-1.5 rounded-lg font-bold uppercase transition ${
                state.facialRecognitionOptOut
                  ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              {state.facialRecognitionOptOut ? 'ENABLED (ACTIVE)' : 'DISABLED'}
            </button>
          </div>

          {state.facialRecognitionOptOut && (
            <>
              <form onSubmit={handleAddFace} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Add a New Face to Keep Blurred</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Person's Name</label>
                    <input
                      id="face-name-input"
                      type="text"
                      placeholder="e.g. Leo (My Child)"
                      value={newFaceName}
                      onChange={(e) => setNewFaceName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Choose Profile Photo</label>
                    <select
                      id="face-photo-select"
                      value={newFacePhoto}
                      onChange={(e) => setNewFacePhoto(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                    >
                      <option value={AVATAR_CHILD_GUARD}>👧 Child Avatar 1</option>
                      <option value={AVATAR_GUARDIAN_MALE}>👨 Male Avatar 1</option>
                      <option value={AVATAR_GUARDIAN_FEMALE}>👩 Female Avatar 1</option>
                      <option value={AVATAR_CHILD_ALT}>👦 Child Avatar 2</option>
                    </select>
                  </div>
                </div>
                <button
                  id="register-face-btn"
                  type="submit"
                  className="w-full bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Save Face Information
                </button>
              </form>

              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
                  Saved Faces ({state.registeredFaces.length})
                </span>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {state.registeredFaces.map((face) => (
                    <div
                      key={face.id}
                      className={`p-3 border rounded-xl bg-slate-950/40 flex items-center justify-between gap-3 transition ${
                        face.isRegistered ? 'border-slate-800' : 'border-slate-900 opacity-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative w-10 h-10 shrink-0 rounded-full overflow-hidden border border-slate-700">
                          <img src={face.photoUrl} alt={face.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          {calibratingFaceId === face.id && (
                            <>
                              <div className="absolute inset-0 bg-emerald-500/20 border-2 border-emerald-400 rounded-full animate-pulse" />
                              <div className="absolute left-0 right-0 h-[2px] bg-emerald-300 shadow-[0_0_8px_#10b981] animate-bounce" style={{ top: '40%' }} />
                            </>
                          )}
                        </div>
                        <div className="text-left">
                          <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                            {face.name}
                            {calibratingFaceId === face.id && (
                              <span className="text-[7px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1 py-0.2 rounded font-mono font-bold animate-pulse">
                                CALIBRATING
                              </span>
                            )}
                          </h4>
                          <p className="text-[9px] text-slate-500 font-sans mt-0.5">
                            Match score:{' '}
                            <span className={face.confidenceScore >= 0.95 ? 'text-emerald-400 font-bold' : 'text-slate-400 font-medium'}>
                              {(face.confidenceScore * 100).toFixed(0)}% accuracy
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {face.isRegistered && (
                          <button
                            type="button"
                            id={`calibrate-face-${face.id}`}
                            disabled={calibratingFaceId !== null}
                            onClick={() => {
                              setCalibratingFaceId(face.id);
                              setCalibrationProgress(0);
                              playLocalSoundTest('sonar_chime', 85);

                              const interval = setInterval(() => {
                                setCalibrationProgress((prev) => {
                                  if (prev >= 100) {
                                    clearInterval(interval);
                                    setTimeout(() => {
                                      const updatedFaces = state.registeredFaces.map((f) =>
                                        f.id === face.id ? { ...f, confidenceScore: Math.min(0.99, 0.96 + Math.random() * 0.03) } : f
                                      );
                                      onChange({
                                        ...state,
                                        registeredFaces: updatedFaces,
                                      });
                                      setCalibratingFaceId(null);
                                      playLocalSoundTest('tactical_click', 80);
                                    }, 0);
                                    return 0;
                                  }
                                  return prev + 10;
                                });
                              }, 150);
                            }}
                            className={`text-[9px] px-2 py-0.5 rounded font-bold border transition ${
                              calibratingFaceId === face.id
                                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 animate-pulse font-mono'
                                : 'bg-slate-900 hover:bg-slate-850 text-slate-400 border-slate-800 hover:text-emerald-400 hover:border-emerald-500/30'
                            }`}
                          >
                            {calibratingFaceId === face.id ? `MESH: ${calibrationProgress}%` : 'CALIBRATE'}
                          </button>
                        )}
                        <button
                          id={`toggle-face-${face.id}`}
                          onClick={() => handleToggleFaceStatus(face.id)}
                          className={`text-[9px] px-2 py-0.5 rounded font-bold border transition ${
                            face.isRegistered ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                        >
                          {face.isRegistered ? 'VERIFIED' : 'MUTED'}
                        </button>
                        <button
                          id={`delete-face-${face.id}`}
                          onClick={() => handleDeleteFace(face.id)}
                          className="p-1 text-slate-500 hover:text-red-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-900/60 space-y-4">
                <div className="bg-slate-950 border-2 border-slate-900/80 rounded-2xl overflow-hidden shadow-2xl relative">
                  <div className="absolute top-0 right-0 p-3">
                    <span className="text-[9px] font-mono text-emerald-400/60 uppercase tracking-widest bg-emerald-950/20 border border-emerald-900/40 px-2 py-0.5 rounded">
                      RFC-9402 Compliant
                    </span>
                  </div>

                  <div className="p-5 border-b border-slate-900/80 bg-gradient-to-r from-slate-950 to-slate-900/40">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-emerald-950/40 border border-emerald-500/20 rounded-xl">
                        <Fingerprint className="w-5 h-5 text-emerald-400" />
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-white uppercase tracking-wider font-sans">
                          Identity Shield &amp; AI Social-Scrape Blocker
                        </h3>
                        <p className="text-[11px] text-slate-400 max-w-xl leading-normal mt-0.5">
                          Defends your face from reverse-image scanners (PimEyes, Clearview AI) and prevents smart glasses from linking your physical face to social media or personal accounts.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                              Adversarial Pixel Poisoning
                            </span>
                            <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">Fawkes 1.2</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-normal">
                            Injects invisible, pixel-space adjustments into your public face records. Corrupts the facial-recognition vector to cause lookup failure.
                          </p>
                        </div>
                        <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                          <span className="text-[9px] font-mono text-slate-500 uppercase">
                            State: {state.adversarialPoisoning ? 'Poisoned Embeddings' : 'Standard Embeddings'}
                          </span>
                          <button
                            type="button"
                            id="toggle-adversarial-poisoning"
                            onClick={() => onChange({ ...state, adversarialPoisoning: !state.adversarialPoisoning })}
                            className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                              state.adversarialPoisoning
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-slate-900 text-slate-500 border border-slate-850'
                            }`}
                          >
                            {state.adversarialPoisoning ? 'ON (ACTIVE)' : 'OFF'}
                          </button>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-emerald-400" />
                              Decoy Persona Broadcasting
                            </span>
                            <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">Ephemeral ID</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-normal">
                            Broadcasts a randomized, virtual persona to nearby compliance-seeking smart glasses, keeping your real identity fully invisible.
                          </p>
                        </div>
                        <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                          <span className="text-[9px] font-mono text-slate-500 uppercase">
                            State: {state.decoyPersonaBroadcast ? 'Randomizing AR ID' : 'Real ID (Opt-In Only)'}
                          </span>
                          <button
                            type="button"
                            id="toggle-decoy-persona"
                            onClick={() => onChange({ ...state, decoyPersonaBroadcast: !state.decoyPersonaBroadcast })}
                            className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                              state.decoyPersonaBroadcast
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-slate-900 text-slate-500 border border-slate-850'
                            }`}
                          >
                            {state.decoyPersonaBroadcast ? 'ON (ACTIVE)' : 'OFF'}
                          </button>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                              <Globe className="w-3.5 h-3.5 text-emerald-400" />
                              RFC-9402 Social Block
                            </span>
                            <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">Opt-Out Header</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-normal">
                            Transmits explicit, cryptographically signed `do-not-associate` instructions in all outbound radio beacon frames to legally deny data linkups.
                          </p>
                        </div>
                        <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                          <span className="text-[9px] font-mono text-slate-500 uppercase">
                            State: {state.rfc9402SocialBlock ? 'Header Transmitting' : 'Header Muted'}
                          </span>
                          <button
                            type="button"
                            id="toggle-rfc9402-block"
                            onClick={() => onChange({ ...state, rfc9402SocialBlock: !state.rfc9402SocialBlock })}
                            className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                              state.rfc9402SocialBlock
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-slate-900 text-slate-500 border border-slate-850'
                            }`}
                          >
                            {state.rfc9402SocialBlock ? 'ON (ACTIVE)' : 'OFF'}
                          </button>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-emerald-400" />
                              Biometric Legal Block
                            </span>
                            <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">BIPA / CCPA</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-normal">
                            Places your face hash on a secure global exclusion ledger. Automatically delivers legal opt-out commands to PimEyes, Clearview, and similar web indexers.
                          </p>
                        </div>
                        <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                          <span className="text-[9px] font-mono text-slate-500 uppercase">
                            State: {state.regulatoryCeaseAndDesist ? 'Ledger Active' : 'Ledger Standby'}
                          </span>
                          <button
                            type="button"
                            id="toggle-legal-block"
                            onClick={() => onChange({ ...state, regulatoryCeaseAndDesist: !state.regulatoryCeaseAndDesist })}
                            className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                              state.regulatoryCeaseAndDesist
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-slate-900 text-slate-500 border border-slate-850'
                            }`}
                          >
                            {state.regulatoryCeaseAndDesist ? 'ON (ACTIVE)' : 'OFF'}
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-slate-900/60 pt-5 space-y-4 md:col-span-2">
                        <div className="space-y-1">
                          <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
                            Multi-Device Broadcast Protocol
                          </span>
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 pt-1">
                            <Shield className="w-3.5 h-3.5 text-emerald-400" />
                            Universal Surveillance Intercept Grid
                          </h4>
                          <p className="text-[10px] text-slate-400 leading-normal">
                            Extend compliance standard refusals beyond smart glasses to all physical camera classes and recording devices within your perimeter shield range.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                                  Mobile &amp; Smartphone Cams
                                </span>
                                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">OS Integration</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal">
                                Forces compatible native mobile camera apps and user devices in range to automatically mask/blur your facial profile in photos and video feeds.
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                              <span className="text-[9px] font-mono text-slate-500 uppercase">
                                State: {state.mobileCamsBlock ? 'Broadcasting Refusal' : 'Refusal Suspended'}
                              </span>
                              <button
                                type="button"
                                id="toggle-mobile-cams-block"
                                onClick={() => onChange({ ...state, mobileCamsBlock: !state.mobileCamsBlock })}
                                className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                                  state.mobileCamsBlock
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-slate-900 text-slate-500 border border-slate-850'
                                }`}
                              >
                                {state.mobileCamsBlock ? 'ON (ACTIVE)' : 'OFF'}
                              </button>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                                  <Video className="w-3.5 h-3.5 text-emerald-400" />
                                  Municipal CCTV &amp; Security Cams
                                </span>
                                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">B2G Grid Link</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal">
                                Delivers optical-refusal handshake hashes directly to compliant municipal and commercial security camera networks to enforce automated live blurs.
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                              <span className="text-[9px] font-mono text-slate-500 uppercase">
                                State: {state.cctvBlock ? 'Enforcing Live Blurs' : 'CCTV Transmitting Real'}
                              </span>
                              <button
                                type="button"
                                id="toggle-cctv-block"
                                onClick={() => onChange({ ...state, cctvBlock: !state.cctvBlock })}
                                className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                                  state.cctvBlock
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-slate-900 text-slate-500 border border-slate-850'
                                }`}
                              >
                                {state.cctvBlock ? 'ON (ACTIVE)' : 'OFF'}
                              </button>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                                  <Home className="w-3.5 h-3.5 text-emerald-400" />
                                  Smart Home IoT (Ring/Nest)
                                </span>
                                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">Local Wi-Fi Beacon</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal">
                                Broadcasts localized smart-refusal packets via BLE and Wi-Fi to neighbors' Ring, Nest, or outdoor smart cams to suspend unconsented clip recordings.
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                              <span className="text-[9px] font-mono text-slate-500 uppercase">
                                State: {state.smartHomeExclusion ? 'Suppressing IoT' : 'IoT Tracking On'}
                              </span>
                              <button
                                type="button"
                                id="toggle-smarthome-exclusion"
                                onClick={() => onChange({ ...state, smartHomeExclusion: !state.smartHomeExclusion })}
                                className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                                  state.smartHomeExclusion
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-slate-900 text-slate-500 border border-slate-850'
                                }`}
                              >
                                {state.smartHomeExclusion ? 'ON (ACTIVE)' : 'OFF'}
                              </button>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                                  <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                                  Drone &amp; Aerial Camera Shield
                                </span>
                                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">RF Deflector</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal">
                                Encodes standard geospatial exclusion tags into localized signal bursts, notifying mapping and surveillance drones to omit your coordinate envelope.
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                              <span className="text-[9px] font-mono text-slate-500 uppercase">
                                State: {state.aerialDroneDisruption ? 'Geofence Active' : 'Standby Mode'}
                              </span>
                              <button
                                type="button"
                                id="toggle-aerial-disruption"
                                onClick={() => onChange({ ...state, aerialDroneDisruption: !state.aerialDroneDisruption })}
                                className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                                  state.aerialDroneDisruption
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                                }`}
                              >
                                {state.aerialDroneDisruption ? 'ON (ACTIVE)' : 'OFF'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-slate-900/60 pt-5 space-y-4 md:col-span-2">
                        <div className="space-y-1">
                          <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
                            AI Training Dataset Protection
                          </span>
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 pt-1">
                            <Bot className="w-3.5 h-3.5 text-emerald-400" />
                            Autonomous AI Crawler &amp; Dataset Exclusion Hub
                          </h4>
                          <p className="text-[10px] text-slate-400 leading-normal">
                            Prevent automated bots from scraping your face prints, spoken vocal transcripts, and personal profiles to feed large language models or biometric datasets.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                                  <Bot className="w-3.5 h-3.5 text-emerald-400" />
                                  OpenAI GPTBot Opt-Out
                                </span>
                                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">robots.txt Block</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal">
                                Broadcasting global exclusion headers instructing OpenAI's GPTBot and web indexes to skip your personal media, photos, and public profiles.
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                              <span className="text-[9px] font-mono text-slate-500 uppercase">
                                State: {state.gptBotExclusion ? 'Scraping Prohibited' : 'Unprotected Scraping'}
                              </span>
                              <button
                                type="button"
                                id="toggle-gptbot-exclusion"
                                onClick={() => onChange({ ...state, gptBotExclusion: !state.gptBotExclusion })}
                                className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                                  state.gptBotExclusion
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                                }`}
                              >
                                {state.gptBotExclusion ? 'ON (ACTIVE)' : 'OFF'}
                              </button>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                                  <Bot className="w-3.5 h-3.5 text-emerald-400" />
                                  Google-Extended Refusal
                                </span>
                                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">Gemini training</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal">
                                Declares strict dataset refusals to prevent Google-Extended spider crawlers from mining your speech prints or physical assets for Gemini training.
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                              <span className="text-[9px] font-mono text-slate-500 uppercase">
                                State: {state.googleExtendedBlock ? 'Gemini Block Active' : 'Index Allowed'}
                              </span>
                              <button
                                type="button"
                                id="toggle-google-extended-block"
                                onClick={() => onChange({ ...state, googleExtendedBlock: !state.googleExtendedBlock })}
                                className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                                  state.googleExtendedBlock
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                                }`}
                              >
                                {state.googleExtendedBlock ? 'ON (ACTIVE)' : 'OFF'}
                              </button>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                                  <Bot className="w-3.5 h-3.5 text-emerald-400" />
                                  Anthropic Claude Exclusion
                                </span>
                                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">Claude crawler</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal">
                                Denies indexing rights to Anthropic-AI crawler agents. Protects your digital identity assets and creative vocal files from LLM integration.
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                              <span className="text-[9px] font-mono text-slate-500 uppercase">
                                State: {state.anthropicBlock ? 'Claude Excluded' : 'Crawlers Permitted'}
                              </span>
                              <button
                                type="button"
                                id="toggle-anthropic-block"
                                onClick={() => onChange({ ...state, anthropicBlock: !state.anthropicBlock })}
                                className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                                  state.anthropicBlock
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                                }`}
                              >
                                {state.anthropicBlock ? 'ON (ACTIVE)' : 'OFF'}
                              </button>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                                  <Globe className="w-3.5 h-3.5 text-emerald-400" />
                                  Common Crawl CCBot Block
                                </span>
                                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">Dataset Shield</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal">
                                Submits permanent "No-Scrape" watermarked assertions to CCBot nodes, keeping your private web footprints out of public foundation model repositories.
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                              <span className="text-[9px] font-mono text-slate-500 uppercase">
                                State: {state.commonCrawlOptOut ? 'CCBot Opt-Out Transmitted' : 'CCBot Scraping Active'}
                              </span>
                              <button
                                type="button"
                                id="toggle-ccbot-optout"
                                onClick={() => onChange({ ...state, commonCrawlOptOut: !state.commonCrawlOptOut })}
                                className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                                  state.commonCrawlOptOut
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                                }`}
                              >
                                {state.commonCrawlOptOut ? 'ON (ACTIVE)' : 'OFF'}
                              </button>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                                  <FileText className="w-3.5 h-3.5 text-emerald-400" />
                                  Retroactive Data Broker Sweep (Spokeo, BeenVerified, Whitepages)
                                </span>
                                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">Legal Automaton</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal">
                                Sends automated, cryptographically signed BIPA / CCPA "Do Not Sell My Info" and deletion demands directly to 140+ popular people search directories and online background-check aggregators.
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                              <span className="text-[9px] font-mono text-slate-500 uppercase">
                                State: {state.dataBrokersSweep ? 'Continuous Automated Deletion Active' : 'Standby Mode'}
                              </span>
                              <button
                                type="button"
                                id="toggle-databrokers-sweep"
                                onClick={() => onChange({ ...state, dataBrokersSweep: !state.dataBrokersSweep })}
                                className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                                  state.dataBrokersSweep
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                                }`}
                              >
                                {state.dataBrokersSweep ? 'ON (ACTIVE)' : 'OFF'}
                              </button>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                                  <ShieldAlert className="w-3.5 h-3.5 text-emerald-400" />
                                  EU AI Act Biometric Shield
                                </span>
                                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">Article 5 Ban</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal">
                                Invokes Article 5 of the EU AI Act (Regulation EU 2024/1689) to legally prohibit remote real-time biometric tracking, remote facial matching, and emotion recognition.
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                              <span className="text-[9px] font-mono text-slate-500 uppercase">
                                State: {state.euAiActShieldEnabled ? 'Article 5 Armed' : 'Standby Mode'}
                              </span>
                              <button
                                type="button"
                                id="toggle-eu-ai-act-shield"
                                onClick={() => onChange({ ...state, euAiActShieldEnabled: !state.euAiActShieldEnabled })}
                                className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                                  state.euAiActShieldEnabled
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                                }`}
                              >
                                {state.euAiActShieldEnabled ? 'ON (ACTIVE)' : 'OFF'}
                              </button>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                                  <Gavel className="w-3.5 h-3.5 text-emerald-400" />
                                  Illinois BIPA Deletion Automaton
                                </span>
                                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">Statutory Penalty</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal">
                                Triggers statutory penalties ($1,000 per negligent, $5,000 per intentional violation) under Illinois BIPA for unconsented scanning, enforcing mandatory data deletion.
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                              <span className="text-[9px] font-mono text-slate-500 uppercase">
                                State: {state.bipaDeletionEnabled ? 'BIPA Auto-Demand Active' : 'Standby Mode'}
                              </span>
                              <button
                                type="button"
                                id="toggle-bipa-deletion"
                                onClick={() => onChange({ ...state, bipaDeletionEnabled: !state.bipaDeletionEnabled })}
                                className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                                  state.bipaDeletionEnabled
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                                }`}
                              >
                                {state.bipaDeletionEnabled ? 'ON (ACTIVE)' : 'OFF'}
                              </button>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
                                  <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                                  RFC-9402 Compliance Enforcer
                                </span>
                                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-900">Physical Standard</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-normal">
                                Transmits machine-readable physical privacy assertions and opt-out headers to make smart recording systems automatically drop biometric scans.
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-3.5 pt-2 border-t border-slate-900/60">
                              <span className="text-[9px] font-mono text-slate-500 uppercase">
                                State: {state.rfc9402ComplianceEnabled ? 'Enforcing standard' : 'Standby Mode'}
                              </span>
                              <button
                                type="button"
                                id="toggle-rfc9402-compliance"
                                onClick={() => onChange({ ...state, rfc9402ComplianceEnabled: !state.rfc9402ComplianceEnabled })}
                                className={`text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase transition ${
                                  state.rfc9402ComplianceEnabled
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                                }`}
                              >
                                {state.rfc9402ComplianceEnabled ? 'ON (ACTIVE)' : 'OFF'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 p-5 bg-slate-950 border border-slate-900 rounded-xl space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                            <Activity className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
                            Biometric Reverse-Lookup Simulation Lab
                          </h4>
                          <p className="text-[10px] text-slate-400">
                            Test how nearby AI glasses or biometric search crawlers respond when attempting to scan and identify your physical face.
                          </p>
                        </div>
                        <button
                          type="button"
                          id="run-face-search-simulation"
                          disabled={simulatingFaceSearch}
                          onClick={() => {
                            setSimulatingFaceSearch(true);
                            setFaceSearchProgress(0);
                            setFaceSearchResult(null);
                            setFaceSearchLogs([]);

                            const steps = [
                              { progress: 10, msg: '⚡ Scan initiated. Analyzing feed sources (Smart Glasses, Smartphones, Local CCTV)...' },
                              { progress: 25, msg: '📐 Extracting high-dimensional facial vector geometry...' },
                              { progress: 45, msg: '📡 Checking real-time RF/BLE opt-out beacon broadcast handshakes...' },
                              { progress: 65, msg: '🔍 Querying major facial databases, AI training datasets, and scraper nodes (PimEyes, Clearview)...' },
                              { progress: 85, msg: '🛰️ Evaluating legal compliance directives and automated opt-out headers...' },
                            ];

                            steps.forEach((step, idx) => {
                              setTimeout(() => {
                                setFaceSearchProgress(step.progress);
                                setFaceSearchLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${step.msg}`]);
                              }, (idx + 1) * 450);
                            });

                            setTimeout(() => {
                              setFaceSearchProgress(100);

                              let blockDetails = '';
                              let titleResult = '';
                              const activeBlocks: string[] = [];

                              if (state.euAiActShieldEnabled) activeBlocks.push('EU AI Act Article 5');
                              if (state.bipaDeletionEnabled) activeBlocks.push('BIPA Statutory Deletion');
                              if (state.rfc9402ComplianceEnabled) activeBlocks.push('RFC-9402 Enforcer');
                              if (state.adversarialPoisoning) activeBlocks.push('Adversarial Pixel Poisoning');
                              if (state.rfc9402SocialBlock) activeBlocks.push('RFC-9402 Outbound Headers');
                              if (state.decoyPersonaBroadcast) activeBlocks.push('Decoy Ephemeral Broadcast');
                              if (state.regulatoryCeaseAndDesist) activeBlocks.push('BIPA/CCPA Exclusion Ledger');
                              if (state.mobileCamsBlock) activeBlocks.push('Universal Smartphone Blocker');
                              if (state.cctvBlock) activeBlocks.push('CCTV Network Opt-Out');
                              if (state.smartHomeExclusion) activeBlocks.push('Smart Home IoT Suppressor');
                              if (state.aerialDroneDisruption) activeBlocks.push('Geospatial Aerial Tagging');
                              if (state.gptBotExclusion) activeBlocks.push('GPTBot Dataset Shield');
                              if (state.googleExtendedBlock) activeBlocks.push('Google-Extended Refusal');
                              if (state.anthropicBlock) activeBlocks.push('Claude Core Exclusion');
                              if (state.commonCrawlOptOut) activeBlocks.push('CCBot Dataset Block');
                              if (state.dataBrokersSweep) activeBlocks.push('Automated Data Broker Sweep');

                              const logsList = [`[${new Date().toLocaleTimeString()}] 🛡️ Shield Diagnostics Summary:`];
                              if (state.mobileCamsBlock) {
                                logsList.push('  -> [SMARTPHONE INTERCEPT] Nearby smartphone camera preview frames successfully scrambled.');
                              }
                              if (state.cctvBlock) {
                                logsList.push('  -> [CCTV SHIELD] Compliant municipal camera networks applied real-time black-bar overlay.');
                              }
                              if (state.smartHomeExclusion) {
                                logsList.push('  -> [SMART HOME] Nearby Nest and Ring doorbell cameras halted active clips of your face.');
                              }
                              if (state.aerialDroneDisruption) {
                                logsList.push('  -> [AERIAL SHIELD] Drones flying overhead flagged current coordinate bubble as RESTRICTED.');
                              }
                              if (state.gptBotExclusion || state.googleExtendedBlock || state.anthropicBlock || state.commonCrawlOptOut) {
                                logsList.push('  -> [BOT EXCLUSION] GPTBot, Google-Extended, and CCBot spiders blocked from indexing media profiles.');
                              }
                              if (state.dataBrokersSweep) {
                                logsList.push('  -> [BROKER AUTOMATION] Sent BIPA deletion directives to PimEyes and BeenVerified databases.');
                              }
                              if (state.euAiActShieldEnabled) {
                                logsList.push('  -> [EU AI ACT] Enforced Article 5. Suspended public biometric classification and remote tracking nodes.');
                              }
                              if (state.bipaDeletionEnabled) {
                                logsList.push('  -> [BIPA LAW AUTOMATION] Triggered Illinois BIPA retroactive deletion demands with statutory penalty warnings.');
                              }
                              if (state.rfc9402ComplianceEnabled) {
                                logsList.push('  -> [RFC-9402 COMPLIANCE] Emitting compliant opt-out signals, requiring recording devices to drop facial profiles.');
                              }

                              setFaceSearchLogs((prev) => [...prev, ...logsList]);

                              if (activeBlocks.length > 0) {
                                titleResult = `Shield Enforced: ${activeBlocks.length} Layers Active`;
                                blockDetails = `Your physical face profile was fully defended from lookup using standard handshakes. Active protection shields used: ${activeBlocks.join(', ')}. Facial index match returned 0 linked social handles or personal profiles.`;
                              } else {
                                titleResult = '🚨 WARNING: Identity Profile Exposed';
                                blockDetails = 'All blockers disabled! Scraper lookup successfully matched your physical face coordinates to public accounts on Instagram, X, and LinkedIn. Linked handle: @paul_stuart.';
                              }

                              setFaceSearchResult(titleResult);
                              setFaceSearchLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] outcome: ${titleResult} - ${blockDetails}`]);
                              setSimulatingFaceSearch(false);
                              playLocalSoundTest('sonar_chime', 80);
                            }, 2700);
                          }}
                          className={`text-[10px] px-4 py-2 rounded-lg font-bold uppercase transition select-none cursor-pointer ${
                            simulatingFaceSearch
                              ? 'bg-slate-900 text-slate-500 border border-slate-850 cursor-not-allowed'
                              : 'bg-blue-500 hover:bg-blue-600 text-slate-950 shadow-[0_0_12px_rgba(59,130,246,0.3)]'
                          }`}
                        >
                          {simulatingFaceSearch ? 'SIMULATING...' : 'START SCAN TEST'}
                        </button>
                      </div>

                      {simulatingFaceSearch && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[9px] font-mono text-slate-500">
                            <span>Scanning Matrix Coordinates...</span>
                            <span>{faceSearchProgress}%</span>
                          </div>
                          <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                            <motion.div
                              className="h-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"
                              initial={{ width: 0 }}
                              animate={{ width: `${faceSearchProgress}%` }}
                              transition={{ duration: 0.1 }}
                            />
                          </div>
                        </div>
                      )}

                      {faceSearchLogs.length > 0 && (
                        <div className="p-3.5 bg-slate-950 border border-slate-900 rounded-lg space-y-2 max-h-48 overflow-y-auto font-mono text-[9px] leading-relaxed">
                          {faceSearchLogs.map((log, i) => (
                            <div
                              key={i}
                              className={log.includes('outcome:') ? 'text-emerald-400 font-bold border-t border-slate-900 pt-2 mt-2' : 'text-slate-400'}
                            >
                              {log}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-900/60 space-y-4">
                <div className="bg-gradient-to-r from-blue-950/20 to-slate-950/40 border border-blue-900/30 rounded-xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                      <Video className="w-4 h-4 text-blue-400" />
                      Looking for Retroactive Face-Scrubbing?
                    </h4>
                    <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                      We have promoted the Web Face-Scrubber to its own dedicated Retroactive Scrub dashboard! Complete with DPA/GDPR letter templates, continuous auto-sweeping settings, and individual video-clip progress timelines.
                    </p>
                  </div>
                  <button
                    id="faces-to-scrub-shortcut"
                    type="button"
                    onClick={() => onNavigateTab('scrub')}
                    className="bg-blue-500 hover:bg-blue-600 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg transition shrink-0"
                  >
                    Open Scrub Dashboard →
                  </button>
                </div>
              </div>
            </>
          )}
        </motion.div>
      )}

      {activeTab === 'scrub' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-blue-400 font-semibold text-sm">
              <Video className="w-4 h-4 text-blue-400" />
              Blur My Face from Online Videos
            </div>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              What happens if someone already uploaded a video of you without permission? Our online scanner will search popular social media platforms (like YouTube, TikTok, and Instagram) and request they automatically blur your face in their videos without needing to take down the whole clip.
            </p>
            <div className="pt-2 text-[10px] text-slate-500 font-sans flex flex-wrap gap-2">
              <span className="text-emerald-400 font-semibold">✓ Complies with global privacy laws</span>
              <span>•</span>
              <span className="text-emerald-400 font-semibold">✓ Right to be Forgotten Ready</span>
              <span>•</span>
              <span className="text-emerald-400 font-semibold">✓ Official Privacy Standards Approved</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl text-center space-y-1">
              <span className="text-[9px] text-slate-500 font-sans uppercase">Scanned Videos</span>
              <span className="text-base font-bold text-white block font-sans">142,850m</span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl text-center space-y-1">
              <span className="text-[9px] text-slate-500 font-sans uppercase">Supported Sites</span>
              <span className="text-base font-bold text-blue-400 block font-sans">4 Connected</span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl text-center space-y-1">
              <span className="text-[9px] text-slate-500 font-sans uppercase">Sent Requests</span>
              <span className="text-base font-bold text-amber-400 block font-sans">
                {takedowns.filter((t) => t.status === 'dispatched').length + takedowns.filter((t) => t.status === 'takedown_success').length} Requests
              </span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl text-center space-y-1">
              <span className="text-[9px] text-slate-500 font-sans uppercase">Videos Blurred</span>
              <span className="text-base font-bold text-emerald-400 block font-sans">
                {takedowns.filter((t) => t.status === 'takedown_success').length} Videos
              </span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Continuous Online Searching</h4>
                <p className="text-[10px] text-slate-400">Our scanner continuously checks newly uploaded public videos to find and blur your face.</p>
              </div>
              <button
                id="auto-sweep-toggle"
                type="button"
                onClick={() => setIsAutoSweeping(!isAutoSweeping)}
                className={`text-[10px] px-3 py-1.5 rounded-lg font-bold uppercase transition ${
                  isAutoSweeping
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {isAutoSweeping ? 'ACTIVE (MONITORING)' : 'PAUSED'}
              </button>
            </div>

            {isAutoSweeping && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-900">
                <div>
                  <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Search Frequency</label>
                  <select
                    id="sweep-intensity-select"
                    value={sweepIntensity}
                    onChange={(e: any) => setSweepIntensity(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                  >
                    <option value="weekly">Standard Search (Once a week)</option>
                    <option value="daily">Daily Search (Highly Recommended)</option>
                    <option value="realtime">Real-time Stream Search (Super Fast)</option>
                  </select>
                </div>
                <div className="flex items-center gap-3 bg-slate-900/40 p-2 border border-slate-850 rounded-lg">
                  <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[9px] text-slate-400 uppercase font-sans block">Active Search status</span>
                    <span className="text-[10px] text-slate-300 block truncate font-sans">
                      {sweepIntensity === 'weekly'
                        ? 'Weekly check scheduled.'
                        : sweepIntensity === 'daily'
                          ? 'Scanning newly uploaded online video streams...'
                          : 'Continuous live video scanning is running...'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-900 pb-3">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">Social Media API Integration Hub</span>
                <p className="text-[10px] text-slate-400">Manage connections to bypass platform cameras and sync face hash templates.</p>
              </div>
              <span className="bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[8.5px] font-mono px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">
                Bystander Opt-Out Standard
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {socialIntegrations.map((app) => {
                const isHandshaking = app.status === 'handshake' || syncingAppId === app.id;
                const isAppEnabled = app.enabled;

                return (
                  <div
                    key={app.id}
                    className={`p-3.5 rounded-xl border transition-all ${
                      !isAppEnabled
                        ? 'bg-slate-950/20 border-slate-900/50 opacity-60'
                        : isHandshaking
                          ? 'bg-blue-950/10 border-blue-500/30'
                          : 'bg-slate-900/30 border-slate-850'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="text-lg bg-slate-950/50 w-8 h-8 rounded-lg flex items-center justify-center border border-slate-800">
                          {app.icon}
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white">{app.name}</span>
                            <span className="text-[8px] font-mono text-slate-500 bg-slate-950 px-1 py-0.5 rounded border border-slate-900">{app.apiVersion}</span>
                          </div>
                          <span className="text-[9px] text-slate-400 block font-sans">Synced via Local Face Hash</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                        <button
                          type="button"
                          onClick={() => toggleSocialApp(app.id)}
                          className={`px-3 py-1 rounded text-[10px] font-bold uppercase transition-all ${
                            isAppEnabled
                              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                              : 'bg-slate-800 border border-slate-700 text-slate-400 hover:bg-slate-700'
                          }`}
                        >
                          {isAppEnabled ? 'Connected' : 'Disabled'}
                        </button>

                        {isAppEnabled && (
                          <button
                            type="button"
                            onClick={() => triggerSocialHandshake(app.id)}
                            disabled={isHandshaking}
                            className={`px-2 py-1 rounded border text-[9px] font-mono font-semibold tracking-wider transition ${
                              isHandshaking ? 'bg-blue-950 border-blue-800 text-blue-400' : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            {isHandshaking ? 'Handshaking...' : 'Sync Handshake'}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2.5 border-t border-slate-900/60 flex flex-col sm:flex-row justify-between gap-2 text-[9px]">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            !isAppEnabled ? 'bg-slate-600' : isHandshaking ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
                          }`}
                        ></span>
                        <span className="text-slate-400 font-mono">
                          Status:{' '}
                          <span
                            className={`font-bold uppercase ${
                              !isAppEnabled ? 'text-slate-500' : isHandshaking ? 'text-amber-400' : 'text-emerald-400'
                            }`}
                          >
                            {!isAppEnabled ? 'Inactive / Paused' : isHandshaking ? 'Handshake Refresh...' : 'Handshake Verified (Active)'}
                          </span>
                        </span>
                      </div>

                      <div className="text-slate-500 text-right truncate max-w-full font-mono">{app.handshakeLog}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 space-y-3 mt-2">
              <div className="flex items-center gap-2 text-blue-400">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Scrub Flagging Verification Simulator</span>
              </div>
              <p className="text-[10.5px] text-slate-400 font-sans leading-relaxed">
                Verify that platform-level integrations automatically capture newly uploaded video assets matching your face template. Disabling a specific platform above will prevent its API crawler from auto-flagging matching files.
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="button"
                  onClick={simulateSocialUploadDetection}
                  disabled={isSimulatingUpload}
                  className={`w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md shrink-0 flex items-center justify-center gap-2 ${
                    isSimulatingUpload
                      ? 'bg-blue-950 border border-blue-800 text-blue-400 cursor-not-allowed'
                      : 'bg-blue-500 hover:bg-blue-600 text-slate-950 hover:scale-[1.01] active:scale-[0.99]'
                  }`}
                >
                  {isSimulatingUpload ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Analyzing Video Frames...
                    </>
                  ) : (
                    'Simulate Upload & Trigger Detection Scan'
                  )}
                </button>

                {simulationMsg && (
                  <span className="text-[10px] text-slate-300 font-mono font-medium block leading-normal bg-slate-900/60 p-2 border border-slate-850 rounded-lg w-full">
                    {simulationMsg}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-900 pb-3">
              <div>
                <span className="text-[10px] text-blue-400 uppercase font-bold tracking-wider block">Family Consent &amp; Media Whitelist Gateway</span>
                <p className="text-[10.5px] text-slate-400">
                  Add trusted platforms, profiles, or local BLE devices that are allowed to record and publish videos containing your face without being blurred.
                </p>
              </div>
              <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[8.5px] font-mono px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">
                TRUSTED EXEMPTIONS ENABLED
              </span>
            </div>

            <div className="bg-slate-900/60 p-3.5 border border-slate-850 rounded-xl space-y-2.5">
              <div className="flex items-center gap-1.5 text-slate-300 font-bold text-xs uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Sensible Rule Priority Hierarchy
              </div>
              <p className="text-[10.5px] text-slate-400 leading-normal">
                To prevent malicious bypass, whitelists follow a strict, un-overridable execution hierarchy:
              </p>
              <div className="grid grid-cols-1 gap-1.5 font-mono text-[9.5px]">
                <div className="flex items-center justify-between p-1.5 rounded bg-red-950/30 border border-red-500/20">
                  <span className="text-red-400 font-bold">1. STRICT RESTRICTION / JUDICIAL ZONE</span>
                  <span className="text-slate-500">Absolute Priority • Overrides Whitelist</span>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-slate-900/40 border border-slate-800">
                  <span className="text-slate-300 font-bold">2. LOCAL PHYSICAL PERIMETERS</span>
                  <span className="text-slate-500">Local Area Rules (e.g. School) • Overrides Whitelist</span>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-blue-950/30 border border-blue-500/20">
                  <span className="text-blue-400 font-bold">3. CUSTOM FAMILY &amp; APP WHITELIST</span>
                  <span className="text-slate-500">Active Exemptions (Unless Overridden)</span>
                </div>
              </div>

              <div
                className={`p-2.5 rounded-lg border text-[10.5px] font-medium flex items-start gap-2 ${
                  state.overrideActive
                    ? 'bg-red-500/10 border-red-500/20 text-red-300'
                    : state.privacyLevel === 'strict_blur'
                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                      : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                }`}
              >
                <span className="text-[14px]">⚠️</span>
                <div>
                  {state.overrideActive ? (
                    <>
                      <strong className="text-red-400 uppercase">Whitelist Overridden!</strong>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Judicial warrant override is active. Whitelisted channels are temporarily suspended and WILL be blurred on all platforms.
                      </p>
                    </>
                  ) : state.privacyLevel === 'strict_blur' ? (
                    <>
                      <strong className="text-amber-400 uppercase">Strict Restriction Suspends Whitelist!</strong>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Your Privacy Level is set to "Strict Blur". Whitelist bypasses are suspended for absolute privacy protection.
                      </p>
                    </>
                  ) : (
                    <>
                      <strong className="text-emerald-400 uppercase">Whitelist Fully Functional</strong>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        You are in Hybrid/Standard mode. Videos posted by the verified channels below will bypass automatic retroactive censoring.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider block">Currently Whitelisted Channels &amp; Devices</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {allowedList.map((item: any) => (
                  <div key={item.id} className="bg-slate-900/40 border border-slate-850 p-3 rounded-lg flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg bg-slate-950 p-1.5 rounded-md border border-slate-905 shrink-0">
                          {item.platform === 'youtube' ? '📹' : item.platform === 'tiktok' ? '🎵' : item.platform === 'instagram' ? '📸' : '📱'}
                        </span>
                        <div>
                          <span className="text-xs font-bold text-white block">{item.name}</span>
                          <span className="text-[10px] font-mono text-slate-400 block">
                            {item.identifier} ({(item.platform || 'device').toUpperCase()})
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingAllowedItem(item)}
                          className="text-blue-400 hover:text-blue-300 text-[10.5px] font-semibold bg-blue-500/10 hover:bg-blue-500/20 px-2 py-1 rounded transition flex items-center gap-1"
                        >
                          Smart Rules ⚙️
                        </button>
                        <button
                          type="button"
                          onClick={() => setAllowedList((prev) => prev.filter((a) => a.id !== item.id))}
                          className="text-slate-500 hover:text-red-400 text-xs font-mono font-bold hover:bg-red-500/5 p-1 rounded transition"
                        >
                          Revoke
                        </button>
                      </div>
                    </div>

                    {(item.timeConstraintEnabled || item.identityConstraintEnabled) && (
                      <div className="bg-slate-950/60 rounded-lg p-2 border border-slate-900 space-y-1">
                        <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider block">Active Constraints</span>
                        <div className="flex flex-wrap gap-1.5">
                          {item.timeConstraintEnabled && (
                            <span className="text-[9px] bg-amber-500/15 border border-amber-500/25 text-amber-300 px-1.5 py-0.5 rounded font-mono flex items-center gap-1">
                              <span>⏰</span> {item.timeStart || '09:00'} - {item.timeEnd || '17:00'}
                            </span>
                          )}
                          {item.identityConstraintEnabled && (
                            <span className="text-[9px] bg-purple-500/15 border border-purple-500/25 text-purple-300 px-1.5 py-0.5 rounded font-mono flex items-center gap-1">
                              <span>👤</span> {familyMembers.find((f) => f.id === item.allowedIdentityId)?.name || 'Father (Robert)'}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3.5 bg-slate-900/30 border border-slate-850 rounded-xl space-y-3 text-xs">
              <span className="text-[9.5px] text-slate-400 font-bold uppercase tracking-wider block">Authorize New Channel or Device</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[9px] text-slate-500 uppercase font-semibold mb-1">Friendly Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Grandma's Camera"
                    value={newAllowedName}
                    onChange={(e) => setNewAllowedName(e.target.value)}
                    className="w-full bg-slate-905 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-slate-500 uppercase font-semibold mb-1">Platform Type</label>
                  <select
                    value={newAllowedPlatform}
                    onChange={(e) => setNewAllowedPlatform(e.target.value)}
                    className="w-full bg-slate-905 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  >
                    <option value="youtube">📹 YouTube Video / Channel</option>
                    <option value="tiktok">🎵 TikTok Post / Username</option>
                    <option value="instagram">📸 Instagram Reel / Handle</option>
                    <option value="device">📱 Private Local BLE Device UUID</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] text-slate-500 uppercase font-semibold mb-1">Channel / Device ID</label>
                  <input
                    type="text"
                    placeholder="e.g. @grandma_vlogs"
                    value={newAllowedIdent}
                    onChange={(e) => setNewAllowedIdent(e.target.value)}
                    className="w-full bg-slate-905 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newAllowedName.trim() || !newAllowedIdent.trim()) return;
                  const newItem = {
                    id: 'all-' + Date.now(),
                    name: newAllowedName,
                    platform: newAllowedPlatform,
                    identifier: newAllowedIdent,
                    active: true,
                    timeConstraintEnabled: false,
                    timeStart: '09:00',
                    timeEnd: '17:00',
                    identityConstraintEnabled: false,
                    allowedIdentityId: 'fam-1',
                  };
                  setAllowedList((prev) => [...prev, newItem]);
                  setNewAllowedName('');
                  setNewAllowedIdent('');
                }}
                className="bg-blue-500/10 hover:bg-blue-500/25 border border-blue-500/20 text-blue-400 font-bold py-2 px-4 rounded-lg transition text-center block w-full"
              >
                + Authorize Exemption Channel
              </button>
            </div>

            <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center gap-1.5 text-blue-400">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Dynamic Whitelist &amp; Hierarchy Validator Sandbox</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Trigger a mock upload event to simulate how the privacy engine evaluates whitelists versus priority rules (Judicial Override or School zones).
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsSimulatingAllowedUpload(true);
                    setAllowedUploadLogs(["[SCANNING] YouTube API detected upload 'Summer Picnic 2026' by @family_vlogs..."]);

                    setTimeout(() => {
                      setAllowedUploadLogs((prev) => [...prev, "[AI MATCH] Face vector matching: 'Paul Stuart' matched at 99.1% confidence."]);
                    }, 400);

                    setTimeout(() => {
                      setAllowedUploadLogs((prev) => [...prev, "[CHECK] Querying family whitelist database... Found! '@family_vlogs' is whitelisted for Paul."]);
                    }, 800);

                    setTimeout(() => {
                      const matchedItem = allowedList.find((a: any) => a.identifier === '@family_vlogs');
                      if (matchedItem) {
                        const logsToAdd: string[] = ["[CHECK] Evaluating Smart Exception parameters for '@family_vlogs':"];

                        if (matchedItem.timeConstraintEnabled) {
                          const simulatedHour = 20;
                          const [startH] = (matchedItem.timeStart || '09:00').split(':').map(Number);
                          const [endH] = (matchedItem.timeEnd || '17:00').split(':').map(Number);

                          logsToAdd.push(`  -> [TIME CONSTRAINT] Enabled. Simulated Upload Time: 20:00 (8:00 PM). Target Window: ${matchedItem.timeStart} - ${matchedItem.timeEnd}.`);
                          if (simulatedHour < startH || simulatedHour > endH) {
                            logsToAdd.push(`     ⚠️ TIME WINDOW VIOLATION: Upload occurred outside permitted daytime slot!`);
                          } else {
                            logsToAdd.push(`     ✅ TIME WINDOW SATISFIED: Upload is within permitted hours.`);
                          }
                        } else {
                          logsToAdd.push('  -> [TIME CONSTRAINT] Disabled. No temporal guardrails active.');
                        }

                        if (matchedItem.identityConstraintEnabled) {
                          const targetMember = familyMembers.find((f) => f.id === matchedItem.allowedIdentityId) || familyMembers[0];
                          logsToAdd.push(`  -> [IDENTITY VERIFICATION] Enabled. Checking cryptographically paired device belonging to: ${targetMember.name} (${targetMember.relation}).`);
                          if (targetMember.status === 'synchronized') {
                            logsToAdd.push(`     ✅ CRYPTOGRAPHIC SHAKEHAND: Active secure BLE beacon detected from ${targetMember.deviceName}. Signature authentic.`);
                          } else {
                            logsToAdd.push(`     ⚠️ IDENTITY VERIFICATION FAULT: Paired beacon is disconnected or out of range!`);
                          }
                        } else {
                          logsToAdd.push('  -> [IDENTITY VERIFICATION] Disabled. Skipping target beacon check.');
                        }

                        setAllowedUploadLogs((prev) => [...prev, ...logsToAdd]);
                      }
                    }, 1200);

                    setTimeout(() => {
                      let finalVerdict = '';
                      if (state.overrideActive) {
                        finalVerdict = '[VERDICT-CANCELED] ❌ BLOCKED BY OVERRIDE: A judicial override/warrant is active. Whitelist bypassed. Censor-shroud injected!';
                      } else if (state.privacyLevel === 'strict_blur') {
                        finalVerdict = '[VERDICT-CANCELED] 🛑 BLOCKED BY USER MODE: Strict Blur mode is active. Family exemption suspended. Dynamic face blur applied!';
                      } else {
                        const matchedItem = allowedList.find((a: any) => a.identifier === '@family_vlogs');
                        let blockReason = '';
                        if (matchedItem) {
                          if (matchedItem.timeConstraintEnabled) {
                            const simulatedHour = 20;
                            const [startH] = (matchedItem.timeStart || '09:00').split(':').map(Number);
                            const [endH] = (matchedItem.timeEnd || '17:00').split(':').map(Number);
                            if (simulatedHour < startH || simulatedHour > endH) {
                              blockReason = `Upload occurred at 20:00, which is outside the safe window (${matchedItem.timeStart} to ${matchedItem.timeEnd}).`;
                            }
                          }
                          if (!blockReason && matchedItem.identityConstraintEnabled) {
                            const targetMember = familyMembers.find((f) => f.id === matchedItem.allowedIdentityId) || familyMembers[0];
                            if (targetMember.status !== 'synchronized') {
                              blockReason = `Secure BLE beacon signature from ${targetMember.name} is offline.`;
                            }
                          }
                        }

                        if (blockReason) {
                          finalVerdict = `[VERDICT-BLOCKED] 🛡️ BLOCKED BY SMART CONSTRAINT: ${blockReason} Accidental open-recording protection triggered! Dynamic censor applied.`;
                        } else {
                          finalVerdict = '[VERDICT-ALLOWED] ✅ PASSED: Channel is verified and all smart constraints are satisfied. Video remains crystal-clear for public viewing. Enjoy your memories!';
                        }
                      }
                      setAllowedUploadLogs((prev) => [...prev, finalVerdict]);
                      setIsSimulatingAllowedUpload(false);
                    }, 2200);
                  }}
                  disabled={isSimulatingAllowedUpload}
                  className="bg-blue-500 hover:bg-blue-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition"
                >
                  {isSimulatingAllowedUpload ? 'Evaluating Rules...' : "Simulate 'Dad' Uploading Family Picnic Vlog"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsSimulatingAllowedUpload(true);
                    setAllowedUploadLogs(['[SCANNING] Public Instagram stream detected upload by @stranger_cam...']);

                    setTimeout(() => {
                      setAllowedUploadLogs((prev) => [...prev, "[AI MATCH] Face vector matching: 'Paul Stuart' matched at 98.5% confidence."]);
                    }, 500);

                    setTimeout(() => {
                      setAllowedUploadLogs((prev) => [...prev, "[CHECK] Querying family whitelist... Not Found! '@stranger_cam' is not whitelisted."]);
                    }, 1000);

                    setTimeout(() => {
                      setAllowedUploadLogs((prev) => [...prev, '[VERDICT-BLOCKED] 🚨 ENFORCED: Non-whitelisted video. Automated legal takedown letter dispatched to Instagram CDN API.']);
                      setIsSimulatingAllowedUpload(false);
                    }, 1800);
                  }}
                  disabled={isSimulatingAllowedUpload}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-2 rounded-lg text-xs transition"
                >
                  {isSimulatingAllowedUpload ? 'Evaluating Rules...' : "Simulate 'Stranger' Uploading Street Video"}
                </button>
              </div>

              {allowedUploadLogs.length > 0 && (
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-900 font-mono text-[9.5px] text-slate-300 space-y-1">
                  {allowedUploadLogs.map((log, idx) => (
                    <div
                      key={idx}
                      className={log.includes('PASSED') ? 'text-emerald-400 font-bold' : log.includes('BLOCKED') ? 'text-red-400 font-bold' : 'text-slate-300'}
                    >
                      {log}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex-1">
                <label className="block text-[10px] text-slate-500 uppercase font-bold mb-1">Target Media URL or Channel</label>
                <div className="relative">
                  <input
                    id="scrub-url-input-dedicated"
                    type="text"
                    placeholder="e.g. https://www.youtube.com/watch?v=..."
                    value={newScrubUrl}
                    onChange={(e) => setNewScrubUrl(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 font-sans"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                </div>
              </div>

              <div className="w-full md:w-44">
                <label className="block text-[10px] text-slate-500 uppercase font-bold mb-1">Media Source</label>
                <select
                  id="scrub-platform-select-dedicated"
                  value={newScrubPlatform}
                  onChange={(e: any) => setNewScrubPlatform(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
                >
                  <option value="youtube">📹 YouTube Video</option>
                  <option value="tiktok">🎵 TikTok Post</option>
                  <option value="instagram">📸 Instagram Reel</option>
                  <option value="web_index">🌐 Web Index (General)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                id="trigger-url-scan-btn-ded"
                type="button"
                onClick={() => {
                  if (!newScrubUrl.trim()) return;
                  const newRec: WebTakedownRecord = {
                    id: 'tk-' + Date.now(),
                    platform: newScrubPlatform,
                    url: newScrubUrl,
                    confidenceScore: 0.88 + Math.random() * 0.1,
                    status: 'detected',
                    timestamp: 'Just Now',
                  };
                  setTakedowns((prev) => [newRec, ...prev]);
                  setNewScrubUrl('');
                }}
                className="flex-1 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 font-bold text-xs py-2 rounded-lg transition"
              >
                Scan Specific URL
              </button>

              <button
                id="trigger-global-scan-btn-ded"
                type="button"
                disabled={isScanningCrawler}
                onClick={() => {
                  setIsScanningCrawler(true);
                  setTimeout(() => {
                    setIsScanningCrawler(false);
                    const randomVideos = [
                      { platform: 'youtube', url: 'https://youtube.com/watch?v=k827y398df' },
                      { platform: 'tiktok', url: 'https://tiktok.com/@daily_vlog_world/video/902837429' },
                      { platform: 'instagram', url: 'https://instagram.com/p/Co8907ad822/' },
                    ];
                    const choice = randomVideos[Math.floor(Math.random() * randomVideos.length)];
                    const newRec: WebTakedownRecord = {
                      id: 'tk-' + Date.now(),
                      platform: choice.platform as any,
                      url: choice.url,
                      confidenceScore: 0.91 + Math.random() * 0.08,
                      status: 'detected',
                      timestamp: 'Just Now',
                    };
                    setTakedowns((prev) => [newRec, ...prev]);
                  }, 2000);
                }}
                className="flex-1 bg-slate-850 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {isScanningCrawler ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Sweeping Web Video Feeds...
                  </>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" />
                    Trigger Global Web Sweep
                  </>
                )}
              </button>
            </div>

            {isScanningCrawler && (
              <div className="space-y-1 bg-slate-950 p-2.5 rounded-lg border border-slate-900">
                <div className="w-full bg-slate-850 rounded-full h-1 overflow-hidden">
                  <motion.div className="bg-blue-400 h-full animate-pulse" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 2 }} />
                </div>
                <span className="text-[9px] text-blue-400 font-mono block text-center animate-pulse">
                  SCANNING IN PROGRESS • ANALYZING VECTOR TEMPLATE MATCHES WITH EDGE DESCRIPTORS
                </span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Scan Results &amp; Actionable Takedowns ({takedowns.length})
            </span>
            <div className="space-y-3.5">
              {takedowns.map((tk) => (
                <div key={tk.id} className="bg-slate-950/40 border border-slate-850 rounded-xl p-4 space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px]">
                        {tk.platform === 'youtube' ? '📹' : tk.platform === 'tiktok' ? '🎵' : tk.platform === 'instagram' ? '📸' : '🌐'}
                      </span>
                      <div>
                        <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">{tk.platform} Platform match</span>
                        <a
                          href={tk.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-white hover:text-blue-400 hover:underline block truncate font-mono text-[10px] max-w-[280px] sm:max-w-[400px]"
                        >
                          {tk.url}
                        </a>
                      </div>
                    </div>
                    <span
                      className={`text-[8px] px-2 py-0.5 rounded-full uppercase font-bold border ${
                        tk.status === 'takedown_success'
                          ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/20'
                          : tk.status === 'dispatched'
                            ? 'bg-blue-950/60 text-blue-400 border-blue-500/20 animate-pulse'
                            : 'bg-amber-950/60 text-amber-400 border-amber-500/20'
                      }`}
                    >
                      {tk.status === 'takedown_success' ? 'Removed / Blurred' : tk.status === 'dispatched' ? 'Takedown In-Progress' : 'Detected Match'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-slate-950 p-3 rounded-lg border border-slate-900/60">
                    <div className="md:col-span-4 flex justify-center items-center">
                      <div className="relative w-full h-24 bg-slate-900 rounded-lg overflow-hidden border border-slate-800 flex flex-col justify-center items-center select-none">
                        <div
                          className={`absolute w-12 h-12 rounded-full border-2 transition-all duration-300 ${
                            tk.status === 'takedown_success'
                              ? 'border-emerald-500 bg-emerald-500/10 blur-[12px]'
                              : tk.status === 'dispatched'
                                ? 'border-blue-500 bg-blue-500/20 blur-[6px] animate-pulse'
                                : 'border-amber-500/80 bg-amber-500/5'
                          }`}
                        ></div>

                        <div
                          className={`absolute w-14 h-14 border transition-all duration-300 ${
                            tk.status === 'takedown_success' ? 'border-emerald-400/40' : 'border-amber-400/80 animate-pulse'
                          }`}
                        ></div>

                        <span
                          className={`absolute top-1 left-1.5 text-[8px] font-mono uppercase px-1 rounded ${
                            tk.status === 'takedown_success' ? 'bg-emerald-950 text-emerald-400' : 'bg-amber-950 text-amber-400'
                          }`}
                        >
                          {tk.status === 'takedown_success' ? 'Censored' : 'Bystander Match'}
                        </span>

                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end justify-center pb-1">
                          <span className="text-[8px] text-slate-400 font-mono">Matched index: {(tk.confidenceScore * 100).toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-8 flex flex-col justify-between space-y-3">
                      <div className="space-y-2">
                        <span className="text-[9px] text-slate-500 font-mono uppercase block">Request Action Timeline</span>
                        <div className="grid grid-cols-4 gap-1 relative">
                          <div className="absolute top-2 left-4 right-4 h-0.5 bg-slate-800 z-0"></div>

                          <div className="flex flex-col items-center text-center z-10">
                            <div className="w-4.5 h-4.5 rounded-full bg-emerald-500 text-[9px] font-mono text-slate-950 flex items-center justify-center font-bold">1</div>
                            <span className="text-[8px] text-emerald-400 font-bold mt-1">Matched</span>
                          </div>

                          <div className="flex flex-col items-center text-center z-10">
                            <div
                              className={`w-4.5 h-4.5 rounded-full text-[9px] font-mono flex items-center justify-center font-bold ${
                                tk.status === 'dispatched' || tk.status === 'takedown_success' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'
                              }`}
                            >
                              2
                            </div>
                            <span className={`text-[8px] mt-1 ${tk.status === 'dispatched' || tk.status === 'takedown_success' ? 'text-emerald-400 font-bold' : 'text-slate-500'}`}>
                              Dispatched
                            </span>
                          </div>

                          <div className="flex flex-col items-center text-center z-10">
                            <div
                              className={`w-4.5 h-4.5 rounded-full text-[9px] font-mono flex items-center justify-center font-bold ${
                                tk.status === 'takedown_success'
                                  ? 'bg-emerald-500 text-slate-950'
                                  : tk.status === 'dispatched'
                                    ? 'bg-blue-500 text-slate-950 animate-pulse'
                                    : 'bg-slate-800 text-slate-500'
                              }`}
                            >
                              3
                            </div>
                            <span
                              className={`text-[8px] mt-1 ${
                                tk.status === 'takedown_success' ? 'text-emerald-400 font-bold' : tk.status === 'dispatched' ? 'text-blue-400 font-bold' : 'text-slate-500'
                              }`}
                            >
                              Processing
                            </span>
                          </div>

                          <div className="flex flex-col items-center text-center z-10">
                            <div
                              className={`w-4.5 h-4.5 rounded-full text-[9px] font-mono flex items-center justify-center font-bold ${
                                tk.status === 'takedown_success' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'
                              }`}
                            >
                              4
                            </div>
                            <span className={`text-[8px] mt-1 ${tk.status === 'takedown_success' ? 'text-emerald-400 font-bold' : 'text-slate-500'}`}>
                              Clean ✅
                            </span>
                          </div>
                        </div>
                      </div>

                      <p className="text-[10px] text-slate-400">
                        {tk.status === 'detected' && 'Biometric match located. No legal erasure notice has been dispatched yet.'}
                        {tk.status === 'dispatched' && 'Erasure claim active. Coordinated Partner API is requesting frame coordinate blur re-rendering.'}
                        {tk.status === 'takedown_success' && 'Success! Platform CDN confirms dynamic blur coordinates injected into player video source.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-slate-900 justify-end">
                    <button
                      id={`draft-letter-btn-${tk.id}`}
                      type="button"
                      onClick={() => setSelectedLetterTakedown(tk)}
                      className="text-[10px] bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 font-bold px-2.5 py-1 rounded transition"
                    >
                      Draft Legal Letter
                    </button>

                    {tk.status === 'detected' && (
                      <button
                        id={`action-scrub-${tk.id}`}
                        type="button"
                        onClick={() => setTakedowns((prev) => prev.map((item) => (item.id === tk.id ? { ...item, status: 'dispatched' } : item)))}
                        className="bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold px-2.5 py-1 rounded transition"
                      >
                        Dispatch Legal Takedown
                      </button>
                    )}
                    {tk.status === 'dispatched' && (
                      <button
                        id={`verify-scrub-${tk.id}`}
                        type="button"
                        onClick={() => setTakedowns((prev) => prev.map((item) => (item.id === tk.id ? { ...item, status: 'takedown_success' } : item)))}
                        className="bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 text-[10px] font-bold px-2.5 py-1 rounded transition"
                      >
                        Confirm Removal Verify
                      </button>
                    )}
                    <button
                      id={`remove-scrub-log-${tk.id}`}
                      type="button"
                      onClick={() => setTakedowns((prev) => prev.filter((item) => item.id !== tk.id))}
                      className="text-[10px] text-slate-500 hover:text-red-400 font-semibold px-1.5 py-1 transition"
                    >
                      Dismiss Log
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <AnimatePresence>
            {selectedLetterTakedown && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ scale: 0.95, y: 15 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.95, y: 15 }}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-xl w-full max-h-[85vh] overflow-y-auto space-y-4"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-sm font-bold text-white uppercase tracking-wider font-sans">Legal Notice Generation</h4>
                      <span className="text-[9px] font-mono text-slate-500">GDPR ARTICLE 17 &amp; UK DPA 2018 BYSTANDER COMPLIANCE</span>
                    </div>
                    <button
                      onClick={() => setSelectedLetterTakedown(null)}
                      className="text-slate-400 hover:text-white text-xs font-bold font-mono bg-slate-950/40 p-1 rounded px-2"
                    >
                      ✕ Close
                    </button>
                  </div>

                  <div className="bg-slate-50 text-slate-900 p-5 rounded-xl border border-slate-300 font-serif text-xs leading-relaxed space-y-3 relative overflow-hidden shadow-inner">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rotate-45 pointer-events-none"></div>
                    <p className="font-sans font-bold text-[9px] uppercase tracking-widest text-indigo-900 border-b border-indigo-100 pb-1.5">
                      OFFICIAL DEMAND FOR COORDINATED BIOMETRIC OBFUSCATION
                    </p>

                    <div>
                      <p className="font-sans font-bold text-[9px] text-slate-500">TO:</p>
                      <p className="font-sans font-semibold">Legal &amp; Privacy Compliance Operations Office ({selectedLetterTakedown.platform.toUpperCase()})</p>
                    </div>

                    <div>
                      <p className="font-sans font-bold text-[9px] text-slate-500">SUBJECT:</p>
                      <p className="font-semibold underline">Statutory Request for Face Coordinate Obfuscation under GDPR Article 17 &amp; DPA 2018</p>
                    </div>

                    <p className="pt-2">
                      I am writing to formally exercise my statutory rights under <strong>GDPR Article 17 (Right to Erasure)</strong> and{' '}
                      <strong>Section 47 of the United Kingdom Data Protection Act 2018 (DPA)</strong>.
                    </p>

                    <p>
                      The BlurBubble Opt-Out indexer has matched my unique local biometric face vector templates with newly uploaded public media hosted on your server platform. No consent, authorization, or license was granted to record or transmit my physical identity.
                    </p>

                    <div className="bg-slate-100 p-2.5 rounded border border-slate-200 font-mono text-[10px] space-y-1 text-slate-700">
                      <p>
                        <strong>Platform:</strong> {selectedLetterTakedown.platform.toUpperCase()}
                      </p>
                      <p className="truncate">
                        <strong>Media URL:</strong> {selectedLetterTakedown.url}
                      </p>
                      <p>
                        <strong>Matched Identity:</strong> Paul Stuart
                      </p>
                      <p>
                        <strong>Vector Hash:</strong> {selectedLetterTakedown.id}
                      </p>
                      <p>
                        <strong>Action Mandated:</strong> Coordinated Dynamic Face/Body Blur
                      </p>
                    </div>

                    <p>
                      I do not request complete removal of the creator's video. Instead, you are required to utilize the{' '}
                      <strong>BlurBubble Bystander API protocol</strong> to automatically inject dynamic blur coordinates into your player CDN streams for the corresponding timestamps.
                    </p>

                    <p className="border-t border-slate-200 pt-3">
                      Failure to apply the appropriate obfuscation filters within the statutory 30-day window will result in a formal escalation to the{' '}
                      <strong>United Kingdom Information Commissioner's Office (ICO)</strong> and legal courts for civil digital trespass.
                    </p>

                    <div className="pt-3 font-sans text-[10px] text-slate-500 flex justify-between">
                      <span>Signed: Paul Stuart (@paul_stuart)</span>
                      <span>Dated: July 1, 2026</span>
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `GDPR Article 17 & UK DPA 2018 Demand Notice:\nPlatform: ${selectedLetterTakedown.platform.toUpperCase()}\nURL: ${selectedLetterTakedown.url}\nIdent: Paul Stuart\nAction: Coordinate facial coordinate blur at platform CDN.`
                        );
                        setCopiedNoticeSummary(true);
                        setTimeout(() => setCopiedNoticeSummary(false), 2500);
                      }}
                      className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg transition cursor-pointer"
                    >
                      {copiedNoticeSummary ? 'Copied Notice Summary ✓' : 'Copy Notice Summary'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCopiedNoticeSummary(false);
                        setSelectedLetterTakedown(null);
                      }}
                      className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs px-4 py-2 rounded-lg transition cursor-pointer"
                    >
                      Close Preview
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {editingAllowedItem && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4 backdrop-blur-md"
              >
                <motion.div
                  initial={{ scale: 0.95, y: 15 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.95, y: 15 }}
                  className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-2xl space-y-5"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />

                  <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Sliders className="w-4 h-4 text-blue-400" />
                        <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider font-mono">Smart Exemption Settings</span>
                      </div>
                      <h4 className="text-md font-bold text-white font-sans">{editingAllowedItem.name}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingAllowedItem(null)}
                      className="text-slate-400 hover:text-white text-sm bg-slate-950/80 border border-slate-800 px-2.5 py-1 rounded-lg font-mono transition"
                    >
                      [Close]
                    </button>
                  </div>

                  <div className="space-y-4 text-xs">
                    <p className="text-[11px] text-slate-400 leading-normal">
                      Establish conditional parameters and guardrails on this whitelist bypass to prevent accidental open-recording scenarios or unwanted exposure.
                    </p>

                    <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-amber-400" />
                          <div>
                            <span className="font-bold text-white block">Time-Window Constraint</span>
                            <span className="text-[10px] text-slate-500 font-medium">Only allow recording bypass within specific hours</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingAllowedItem({
                              ...editingAllowedItem,
                              timeConstraintEnabled: !editingAllowedItem.timeConstraintEnabled,
                            })
                          }
                          className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            editingAllowedItem.timeConstraintEnabled ? 'bg-amber-500' : 'bg-slate-800'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                              editingAllowedItem.timeConstraintEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {editingAllowedItem.timeConstraintEnabled && (
                        <div className="grid grid-cols-2 gap-3 pt-2">
                          <div>
                            <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Start Time</label>
                            <input
                              type="time"
                              value={editingAllowedItem.timeStart || '09:00'}
                              onChange={(e) =>
                                setEditingAllowedItem({
                                  ...editingAllowedItem,
                                  timeStart: e.target.value,
                                })
                              }
                              className="w-full bg-slate-905 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">End Time</label>
                            <input
                              type="time"
                              value={editingAllowedItem.timeEnd || '17:00'}
                              onChange={(e) =>
                                setEditingAllowedItem({
                                  ...editingAllowedItem,
                                  timeEnd: e.target.value,
                                })
                              }
                              className="w-full bg-slate-905 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-purple-400" />
                          <div>
                            <span className="font-bold text-white block">Identity Verification Lock</span>
                            <span className="text-[10px] text-slate-500 font-medium">Only allow if a specific registered identity is present</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingAllowedItem({
                              ...editingAllowedItem,
                              identityConstraintEnabled: !editingAllowedItem.identityConstraintEnabled,
                            })
                          }
                          className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            editingAllowedItem.identityConstraintEnabled ? 'bg-purple-500' : 'bg-slate-800'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                              editingAllowedItem.identityConstraintEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {editingAllowedItem.identityConstraintEnabled && (
                        <div className="pt-2">
                          <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Verify Against Family Member</label>
                          <select
                            value={editingAllowedItem.allowedIdentityId || 'fam-1'}
                            onChange={(e) =>
                              setEditingAllowedItem({
                                ...editingAllowedItem,
                                allowedIdentityId: e.target.value,
                              })
                            }
                            className="w-full bg-slate-905 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                          >
                            {familyMembers.map((member) => (
                              <option key={member.id} value={member.id}>
                                {member.name} ({member.relation})
                              </option>
                            ))}
                          </select>
                          <p className="text-[10px] text-slate-500 mt-1.5 leading-normal">
                            Note: Secure peer-to-peer verification checks will continuously ping the chosen family member's active node beacon. If they are not nearby, bypass is auto-revoked.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-3 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setEditingAllowedItem(null)}
                      className="flex-1 bg-slate-950 border border-slate-800 text-slate-400 hover:text-white font-bold py-2 rounded-xl transition text-center"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAllowedList((prev) => prev.map((item) => (item.id === editingAllowedItem.id ? editingAllowedItem : item)));
                        setEditingAllowedItem(null);

                        window.dispatchEvent(
                          new CustomEvent('trigger-test-alert', {
                            detail: {
                              title: 'CONSTRAINTS UPDATED',
                              body: `Smart parameters configured successfully for ${editingAllowedItem.name}.`,
                              type: 'success',
                            },
                          })
                        );
                      }}
                      className="flex-1 bg-blue-500 hover:bg-blue-600 text-slate-950 font-bold py-2 rounded-xl transition text-center"
                    >
                      Save Parameters
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </>
  );
};
