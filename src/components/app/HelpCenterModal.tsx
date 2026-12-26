import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  FileText,
  HelpCircle,
  Eye,
  Sparkle,
  Shield,
  Sparkles,
  MessageSquare,
  Radio,
  Smile,
  Layers,
  Wifi,
  Camera,
  Smartphone,
  Cpu,
  Activity,
  CheckCircle2,
  Check,
  RefreshCw,
} from 'lucide-react';
import { CitizenState } from '../../types';
import { APP_VERSION_SHORT } from '../../lib/appVersion';
import { useModalBehavior } from '../../hooks/useModalBehavior';

export interface SupportTicket {
  id: string;
  category: string;
  message: string;
  email: string;
  status: 'open' | 'investigating' | 'resolved';
  timestamp: string;
  ticketNum: string;
}

export interface TourStepsState {
  shieldActivated: boolean;
  osLauncherOpened: boolean;
  webcamTested: boolean;
  complianceChecked: boolean;
  ticketSubmitted: boolean;
  diagnosticsRun: boolean;
}

export interface HelpCenterModalProps {
  showHelpCenter: boolean;
  setShowHelpCenter: (open: boolean) => void;
  guideCategory: 'intro' | 'shield' | 'hud' | 'audit' | 'faq' | 'tour' | 'support';
  setGuideCategory: React.Dispatch<React.SetStateAction<'intro' | 'shield' | 'hud' | 'audit' | 'faq' | 'tour' | 'support'>>;
  citizenState: CitizenState;
  setCitizenState: React.Dispatch<React.SetStateAction<CitizenState>>;
  tourSteps: TourStepsState;
  setTourSteps: React.Dispatch<React.SetStateAction<TourStepsState>>;
  supportTickets: SupportTicket[];
  setSupportTickets: React.Dispatch<React.SetStateAction<SupportTicket[]>>;
  feedbackEmail: string;
  setFeedbackEmail: (val: string) => void;
  feedbackCategory: string;
  setFeedbackCategory: (val: string) => void;
  feedbackMessage: string;
  setFeedbackMessage: (val: string) => void;
  feedbackSuccess: boolean;
  setFeedbackSuccess: (val: boolean) => void;
  isSubmittingFeedback: boolean;
  setIsSubmittingFeedback: (val: boolean) => void;
  diagnosticsLogs: string[];
  isDiagnosticsRunning: boolean;
  diagnosticsProgress: number;
  runSystemDiagnostics: () => void;
  onSystemFactoryReset: () => void;
  onLaunchApp: (view: 'citizen' | 'glasses' | 'tech', tab?: string) => void;
  addLog: (newLog: any) => void;
  triggerAlert: (title: string, body: string, type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning') => void;
}

export const HelpCenterModal: React.FC<HelpCenterModalProps> = ({
  showHelpCenter,
  setShowHelpCenter,
  guideCategory,
  setGuideCategory,
  citizenState,
  setCitizenState,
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
  onSystemFactoryReset,
  onLaunchApp,
  addLog,
  triggerAlert,
}) => {
  useModalBehavior(showHelpCenter, () => setShowHelpCenter(false));

  return (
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
            role="dialog"
            aria-modal="true"
            aria-label="Interactive User Guide"
            initial={{ opacity: 0, scale: 0.95, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 30 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className={`w-full max-w-4xl ${citizenState.theme === 'visibility' ? 'bg-zinc-100 border-zinc-300 text-zinc-900' : 'bg-slate-900 border-slate-800 text-white'} border rounded-2xl overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh]`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`p-6 border-b ${citizenState.theme === 'visibility' ? 'bg-zinc-200/50 border-zinc-300' : 'bg-slate-950/50 border-slate-800'} flex items-start justify-between gap-4 shrink-0`}>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-blue-400" />
                    Interactive User Guide
                  </span>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-mono">
                    {APP_VERSION_SHORT} Active
                  </span>
                </div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-400" />
                  Welcome to BlurBubble™ Privacy Hub
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
                  BlurBubble™ combines immediate on-device privacy tools (zero-EXIF photo/webcam redaction, ECDSA P-256 Privacy Passports, Safe-Zone doorway signage, and Web Serial ESP32 flashing) with interactive BB-BLE-v1 protocol simulators for camera manufacturers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHelpCenter(false)}
                className={`p-2 rounded-xl transition border whitespace-nowrap ${citizenState.theme === 'visibility' ? 'bg-zinc-300 hover:bg-zinc-400 border-zinc-400 text-zinc-800' : 'bg-slate-950 hover:bg-slate-850 border-slate-800 text-slate-400 hover:text-white'} text-xs font-bold`}
              >
                ✕ Close
              </button>
            </div>

            <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
              <div className={`w-full md:w-60 border-b md:border-b-0 md:border-r p-4 space-y-1.5 overflow-y-auto shrink-0 ${citizenState.theme === 'visibility' ? 'bg-zinc-200/30 border-zinc-300' : 'bg-slate-950/20 border-slate-850'}`}>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block mb-2 px-2">
                  Guide Index
                </span>

                {[
                  { id: 'audit' as const, label: '1. Check Safety Proof', icon: FileText, activeBg: 'bg-blue-500 text-slate-950 font-bold' },
                  { id: 'faq' as const, label: '2. Easy Q&A Help', icon: HelpCircle, activeBg: 'bg-blue-500 text-slate-950 font-bold' },
                  { id: 'hud' as const, label: '3. Camera & Redactor', icon: Eye, activeBg: 'bg-blue-500 text-slate-950 font-bold' },
                  { id: 'intro' as const, label: '4. Real vs Simulator', icon: Sparkle, activeBg: 'bg-blue-500 text-slate-950 font-bold' },
                  { id: 'shield' as const, label: '5. Safety Shield Setup', icon: Shield, activeBg: 'bg-blue-500 text-slate-950 font-bold' },
                  { id: 'tour' as const, label: '6. Interactive Tour', icon: Sparkles, activeBg: 'bg-emerald-500 text-slate-950 font-bold' },
                  { id: 'support' as const, label: '7. Help Desk & Reset', icon: MessageSquare, activeBg: 'bg-cyan-500 text-slate-950 font-bold' },
                ].map((item) => {
                  const IconComp = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setGuideCategory(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                        guideCategory === item.id
                          ? item.activeBg
                          : 'text-slate-400 hover:text-white hover:bg-slate-800/20'
                      }`}
                    >
                      <IconComp className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}

                <div className="pt-4 border-t border-slate-800/60 mt-4 space-y-2">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block px-2">
                    Quick Simulator Tests
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      triggerAlert(
                        'Simulated Shield Breach',
                        'A suspicious un-flagged recording node has approached your perimeter (7.2 meters away). Shield status optimized.',
                        'blocking'
                      )
                    }
                    className="w-full py-1.5 px-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-lg text-[10px] text-rose-400 text-left font-semibold transition flex items-center gap-1.5"
                  >
                    <span>🚨</span> Trigger Shield Alert
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerAlert(
                        'Smart Tag Shield Engaged',
                        "Bystander camera attempted scanning Lily's school-backpack. Decoy-hash and children opt-out broadcast successfully.",
                        'child_blocking'
                      )
                    }
                    className="w-full py-1.5 px-2 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 rounded-lg text-[10px] text-purple-400 text-left font-semibold transition flex items-center gap-1.5"
                  >
                    <span>🎒</span> Trigger Child Shield Alert
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerAlert(
                        'Web Crawler Match Found',
                        'Automatic social media indexer matched Paul face-vector signature in a public video upload. Simulated compliance request queued.',
                        'video_found'
                      )
                    }
                    className="w-full py-1.5 px-2 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-lg text-[10px] text-blue-400 text-left font-semibold transition flex items-center gap-1.5"
                  >
                    <span>🌐</span> Trigger Crawler Alert
                  </button>
                </div>
              </div>

              <div className="flex-1 p-6 overflow-y-auto space-y-6">
                {guideCategory === 'intro' && (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold flex items-center gap-2 text-blue-400">
                        Real Today vs. Future Protocol Simulator
                      </h4>
                      <p className="text-xs text-slate-400">
                        Transparent breakdown of what executes directly on your device today vs. ecosystem R&amp;D simulations.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-4 bg-emerald-950/15 border border-emerald-500/30 rounded-xl space-y-2">
                        <span className="text-emerald-400 text-xs font-bold block">Works Immediately On-Device Today</span>
                        <ul className="text-[11px] text-slate-300 space-y-1 list-disc pl-4">
                          <li>Offline Photo, Video &amp; Voice Redaction (MediaPipe WASM default + zero-EXIF PNG/MP4/ZIP export)</li>
                          <li>Two-Device <code className="text-emerald-300">BB-BLE-v1</code> Receiver Bench, 30s ESP32-C3 demo shot list &amp; serial-to-CSV logger</li>
                          <li>Public URL Inspector, local 64-bit dHash matcher, optional self-hosted SearXNG search &amp; takedown drafts</li>
                          <li>Real ECDSA P-256 Privacy Passports, C2PA-format manifests &amp; Safe-Zone doorway QR signage</li>
                          <li>Encrypted <code className="text-emerald-300">.bbvault.json</code> backups, optional self-hosted ciphertext sync &amp; WebAuthn/PIN App Lock</li>
                        </ul>
                      </div>
                      <div className="p-4 bg-amber-950/15 border border-amber-500/30 rounded-xl space-y-2">
                        <span className="text-amber-300 text-xs font-bold block">Future Prospects &amp; External Dependencies</span>
                        <ul className="text-[11px] text-slate-300 space-y-1 list-disc pl-4">
                          <li>Locked third-party smart glasses (Meta/Apple/Google) must adopt <code className="text-amber-200">BB-BLE-v1</code> to auto-blur automatically</li>
                          <li>Crowd-level face-to-tag precision moves next to BLE 6.0 Channel Sounding (nRF54L15 / Zephyr) or UWB silicon</li>
                          <li>Optional Gemini server AI, CA-backed C2PA trust-list enrollment &amp; SMTP email require server env configuration</li>
                          <li>Audio Crawlers, Street Bystander Walks &amp; RF Threat Maps are visual sandboxes; ESP32/BLE tags test real radio frames</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {guideCategory === 'shield' && (
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold flex items-center gap-2 text-emerald-400">
                      <Shield className="w-4 h-4" />
                      Citizen Settings &amp; Personal Protections
                    </h4>
                    <div className="space-y-3">
                      <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-1.5">
                        <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Radio className="w-3.5 h-3.5 text-blue-400" />
                          Active Signal Broadcasting
                        </h5>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Configures your rolling BB-BLE-v1 opt-out profile and broadcast range parameters for paired ESP32 hardware beacons and compatible smart-camera readers.
                        </p>
                      </div>
                      <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-1.5">
                        <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Smile className="w-3.5 h-3.5 text-purple-400" />
                          Local Face Redaction &amp; Signatures
                        </h5>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Upload photos or enable the local camera sandbox to blur faces privately in your browser before sharing images online.
                        </p>
                      </div>
                      <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-1.5">
                        <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-amber-400" />
                          Smart Protection Tags &amp; WiFi Rules
                        </h5>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Organize family protection presets, home WiFi exceptions, and GPS safe zones saved strictly in local browser storage.
                        </p>
                      </div>
                      <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-1.5">
                        <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                          Zero-Telemetry Local Storage
                        </h5>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Your preferences, face masks, and cryptographic private keys remain in IndexedDB and localStorage on your device.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {guideCategory === 'hud' && (
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold flex items-center gap-2 text-amber-400">
                      <Eye className="w-4 h-4" />
                      Camera HUD &amp; Offline Photo Redactor
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-2">
                        <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                          Photo &amp; Webcam Redactor (Real Today)
                        </h5>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Upload any photo or start your local camera, click/drag or auto-detect faces to blur them, and export an EXIF-stripped PNG file before posting online.
                        </p>
                      </div>
                      <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-2">
                        <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Camera className="w-3.5 h-3.5 text-blue-400" />
                          Street Simulator
                        </h5>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Interactive demonstration showing how compliant smart spectacles can respect nearby opt-out beacons automatically.
                        </p>
                      </div>
                      <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-2">
                        <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Cpu className="w-3.5 h-3.5 text-amber-400" />
                          Web Bluetooth Scanner
                        </h5>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Probe real nearby Bluetooth LE peripherals where supported by your browser alongside simulated camera device feeds.
                        </p>
                      </div>
                      <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-2">
                        <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-red-400" />
                          RF Signal Heatmap
                        </h5>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Interactive signal propagation visualizer modeling 2.4 GHz link margins across walls and crowds.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {guideCategory === 'audit' && (
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold flex items-center gap-2 text-indigo-400">
                      <FileText className="w-4 h-4" />
                      Compliance Audit &amp; Cryptographic Passports
                    </h4>
                    <div className="space-y-3">
                      <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-1.5">
                        <h5 className="text-xs font-bold text-white">Real ECDSA P-256 Privacy Passports</h5>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Generate a cryptographically signed opt-out statement with a QR code link anyone can verify offline using Web Crypto APIs.
                        </p>
                      </div>
                      <div className="p-4 bg-slate-950/30 border border-slate-800 rounded-xl space-y-1.5">
                        <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5 text-emerald-400" />
                          Local Activity Ledger
                        </h5>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Logs state transitions, manual overrides, geofence events, and protocol simulation handshakes locally on your device.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {guideCategory === 'faq' && (
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold flex items-center gap-2 text-blue-400">
                      Frequently Asked Questions
                    </h4>
                    <div className="space-y-3 divide-y divide-slate-800/60">
                      <div className="pt-2 space-y-1">
                        <h5 className="text-xs font-bold text-white">Q: Does this app physically block a stranger&apos;s locked smart glasses on its own?</h5>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          No. No phone app can override another person&apos;s closed-source camera sensor without the camera manufacturer supporting an opt-out standard like BB-BLE-v1 (or dedicated venue IR/RF hardware where legal). Today, BlurBubble gives you immediate local photo redaction, signed Privacy Passports, Safe-Zone signage for venues, and ESP32 hardware prototyping.
                        </p>
                      </div>
                      <div className="pt-3 space-y-1">
                        <h5 className="text-xs font-bold text-white">Q: How does the App Privacy Lock &amp; PIN work?</h5>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          There is no default PIN. You choose your own Lock PIN (salted PBKDF2-SHA256 hash) or enroll a platform WebAuthn passkey (Touch ID / Face ID / Windows Hello).
                        </p>
                      </div>
                      <div className="pt-3 space-y-1">
                        <h5 className="text-xs font-bold text-white">Q: Is photo/webcam processing kept private?</h5>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Yes. All camera frames and uploaded photos stay 100% inside browser canvas memory on your device, and exported PNGs strip EXIF camera metadata.
                        </p>
                      </div>
                      <div className="pt-3 space-y-1">
                        <h5 className="text-xs font-bold text-white">Q: How can I clear all data?</h5>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Use &quot;Factory Reset&quot; in Help Desk or Theme &amp; Camouflage Control to wipe stored settings, keys, PIN hashes, and logs immediately.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {guideCategory === 'tour' && (() => {
                  const completedCount = Object.values(tourSteps).filter(Boolean).length;
                  const totalSteps = Object.keys(tourSteps).length;
                  const pct = Math.round((completedCount / totalSteps) * 100);
                  return (
                    <div className="space-y-5">
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold flex items-center gap-2 text-emerald-400">
                          <Sparkles className="w-4 h-4 text-emerald-400" />
                          Interactive Application Walkthrough
                        </h4>
                        <p className="text-xs text-slate-400">
                          Explore the core privacy workflows in BlurBubble.
                        </p>
                      </div>

                      <div className="p-4 bg-slate-950/40 border border-slate-800 rounded-xl space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-slate-400 font-semibold">MASTERY PROGRESS</span>
                          <span className="text-emerald-400 font-bold tabular-nums">{pct}% ({completedCount}/{totalSteps} Steps)</span>
                        </div>
                        <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-850">
                          <div className="bg-gradient-to-r from-emerald-500 to-cyan-400 h-full rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                        </div>
                        {pct === 100 && (
                          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-[11px] text-emerald-400 font-bold flex items-center gap-2 mt-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                            <span>Walkthrough complete. You have explored all core BlurBubble modules.</span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-3">
                        {[
                          {
                            id: 'shieldActivated' as const,
                            label: '🛡️ Activate Shield Broadcast',
                            desc: 'Toggle your privacy shield on from the main dashboard.',
                            actionLabel: 'Go to Overview ➔',
                            target: () => { onLaunchApp('citizen', 'overview'); setShowHelpCenter(false); }
                          },
                          {
                            id: 'osLauncherOpened' as const,
                            label: '📱 Try Camouflage Launcher',
                            desc: 'Switch into the stealth disguise screen and back.',
                            actionLabel: 'Launch Stealth UI ➔',
                            target: () => { setCitizenState(prev => ({ ...prev, disguiseUiActive: true })); setShowHelpCenter(false); }
                          },
                          {
                            id: 'webcamTested' as const,
                            label: '📷 Test Photo & Camera Redactor',
                            desc: 'Open Camera & HUD to blur faces on uploaded photos or local webcam.',
                            actionLabel: 'Open Camera HUD ➔',
                            target: () => { onLaunchApp('glasses', 'webcam'); setShowHelpCenter(false); }
                          },
                          {
                            id: 'complianceChecked' as const,
                            label: '🔍 Check Official Audit Proof',
                            desc: 'Inspect compliance receipts and protocol verification state.',
                            actionLabel: 'Open Activity Log ➔',
                            target: () => {
                              setCitizenState(prev => ({ ...prev, interfaceMode: 'tactical', showAuditLogs: true }));
                              onLaunchApp('citizen', 'overview');
                              setShowHelpCenter(false);
                            }
                          },
                          {
                            id: 'ticketSubmitted' as const,
                            label: '📝 Submit Feedback Ticket',
                            desc: 'Log a local support ticket in Help Desk.',
                            actionLabel: 'Go to Help Desk ➔',
                            target: () => setGuideCategory('support')
                          },
                          {
                            id: 'diagnosticsRun' as const,
                            label: '⚙️ Run Diagnostics Check',
                            desc: 'Run the local diagnostics test suite.',
                            actionLabel: 'Run self-test ➔',
                            target: () => setGuideCategory('support')
                          }
                        ].map((step) => {
                          const isDone = tourSteps[step.id];
                          return (
                            <div
                              key={step.id}
                              className={`p-3.5 rounded-xl border transition flex items-start justify-between gap-4 ${
                                isDone ? 'bg-emerald-950/10 border-emerald-500/25 text-slate-300' : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex gap-3">
                                <div className="mt-0.5 shrink-0">
                                  {isDone ? (
                                    <div className="w-5 h-5 rounded-full bg-emerald-500/10 border-2 border-emerald-500 flex items-center justify-center text-emerald-400">
                                      <Check className="w-3.5 h-3.5 font-black" />
                                    </div>
                                  ) : (
                                    <div className="w-5 h-5 rounded-full border-2 border-slate-700" />
                                  )}
                                </div>
                                <div className="space-y-0.5 text-left">
                                  <h5 className={`text-xs font-bold ${isDone ? 'text-slate-200 line-through font-normal' : 'text-slate-300'}`}>{step.label}</h5>
                                  <p className="text-[11px] text-slate-400 leading-normal font-normal">{step.desc}</p>
                                </div>
                              </div>
                              {!isDone && (
                                <button
                                  type="button"
                                  onClick={step.target}
                                  className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 hover:text-white font-mono text-[9px] uppercase tracking-wide shrink-0 transition whitespace-nowrap"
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

                {guideCategory === 'support' && (
                  <div className="space-y-6">
                    <div className="space-y-1 text-left">
                      <h4 className="text-sm font-bold flex items-center gap-2 text-cyan-400">
                        <MessageSquare className="w-4 h-4 text-cyan-400" />
                        BlurBubble Help Desk &amp; Console
                      </h4>
                      <p className="text-xs text-slate-400">
                        Log local feedback notes, run simulated hardware diagnostics, or wipe local browser data.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-4 text-left">
                        <h5 className="text-xs font-bold text-slate-200 border-b border-slate-900 pb-2 flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-cyan-400" />
                          Submit Helpdesk Ticket
                        </h5>

                        {feedbackSuccess ? (
                          <div className="p-4 bg-cyan-950/20 border border-cyan-500/20 rounded-lg text-center space-y-2">
                            <div className="w-8 h-8 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto">
                              <Check className="w-4 h-4 font-black" />
                            </div>
                            <p className="text-xs font-bold text-slate-200">Ticket Logged Locally</p>
                            <button
                              type="button"
                              onClick={() => setFeedbackSuccess(false)}
                              className="mt-2 text-[10px] text-cyan-400 underline font-bold"
                            >
                              Submit another ticket
                            </button>
                          </div>
                        ) : (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (!feedbackMessage.trim()) return;
                              setIsSubmittingFeedback(true);
                              setTimeout(() => {
                                const ticketNum = `T-${Math.floor(1000 + Math.random() * 9000)}`;
                                setSupportTickets(prev => [{
                                  id: `ticket-${Date.now()}`,
                                  category: feedbackCategory,
                                  message: feedbackMessage,
                                  email: feedbackEmail || 'support@blurbubble.local',
                                  status: 'open',
                                  timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
                                  ticketNum
                                }, ...prev]);
                                addLog({
                                  deviceModel: 'SYSTEM_SUPPORT_DESK',
                                  action: 'censored',
                                  shieldApplied: `SUPPORT TICKET SUBMITTED (${ticketNum})`,
                                  distance: 0,
                                  rotatedId: ticketNum
                                });
                                setTourSteps(prev => ({ ...prev, ticketSubmitted: true }));
                                setIsSubmittingFeedback(false);
                                setFeedbackSuccess(true);
                                setFeedbackMessage('');
                              }, 600);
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
                                <option value="Feature Request">Feature Request</option>
                                <option value="Bug Report">Bug Report</option>
                                <option value="Hardware Help">Smart Glasses Help</option>
                                <option value="General Question">General Inquiry</option>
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
                              {isSubmittingFeedback ? 'Saving Ticket...' : 'Save Support Ticket'}
                            </button>
                          </form>
                        )}
                      </div>

                      <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4 text-left">
                        <div className="space-y-2">
                          <h5 className="text-xs font-bold text-slate-200 border-b border-slate-900 pb-2 flex items-center justify-between">
                            <span className="flex items-center gap-1.5 font-sans font-bold">
                              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                              System Diagnostics Self-Test
                            </span>
                          </h5>

                          <div className="bg-slate-950 border border-slate-900 rounded-lg p-3 min-h-[140px] max-h-[160px] overflow-y-auto space-y-1.5 font-mono select-text text-left">
                            {diagnosticsLogs.length > 0 ? (
                              diagnosticsLogs.map((log, i) => (
                                <div key={i} className="text-[9px] text-emerald-400 leading-normal border-b border-slate-900/30 pb-0.5 font-mono">
                                  {log}
                                </div>
                              ))
                            ) : (
                              <p className="text-[10px] text-slate-500 leading-normal font-mono font-normal">
                                System idle. Click &quot;Run Hardware Self-Test&quot; to validate Web Crypto rotation and local simulation engines.
                              </p>
                            )}
                          </div>

                          {isDiagnosticsRunning && (
                            <div className="w-full bg-slate-900 rounded-full h-1 overflow-hidden">
                              <div className="bg-emerald-500 h-full rounded-full transition-all duration-300" style={{ width: `${diagnosticsProgress}%` }} />
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={runSystemDiagnostics}
                          disabled={isDiagnosticsRunning}
                          className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-900/40 text-slate-950 font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isDiagnosticsRunning ? 'animate-spin' : ''}`} />
                          Run Hardware Self-Test
                        </button>
                      </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-800/60 text-left">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <h6 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Submitted Tickets Ledger</h6>
                          <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                            {supportTickets.map((ticket) => (
                              <div key={ticket.id} className="p-2.5 bg-slate-950/60 border border-slate-900 rounded-lg space-y-1 font-sans text-left font-normal text-slate-300">
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className="font-mono font-bold text-slate-300 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">{ticket.ticketNum}</span>
                                  <span className="px-2 py-0.5 rounded-full font-bold uppercase tracking-wider font-mono text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">{ticket.status}</span>
                                </div>
                                <p className="text-[10px] text-slate-200 line-clamp-1">&quot;{ticket.message}&quot;</p>
                                <div className="flex items-center justify-between text-[8px] text-slate-500 font-mono">
                                  <span>Category: {ticket.category}</span>
                                  <span>{ticket.timestamp}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="p-4 bg-rose-950/10 border border-rose-500/10 hover:border-rose-500/30 rounded-xl space-y-2 text-left transition duration-300">
                          <h6 className="text-xs font-bold text-rose-400">Factory Restore &amp; Wipe Cache</h6>
                          <p className="text-[10px] text-slate-400 leading-normal font-normal">
                            Purge customized rules, lock PIN hashes, IndexedDB ECDSA keys, tags, and activity logs.
                          </p>
                          <button
                            type="button"
                            onClick={onSystemFactoryReset}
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

            <div className={`p-4 border-t ${citizenState.theme === 'visibility' ? 'bg-zinc-200 border-zinc-300' : 'bg-slate-950/60 border-slate-800'} flex items-center justify-between gap-4 shrink-0`}>
              <span className="text-[10px] text-slate-500 font-sans hidden sm:inline">
                Click outside or hit Close to return to the dashboard.
              </span>
              <button
                type="button"
                onClick={() => setShowHelpCenter(false)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-slate-950 font-bold transition text-xs shadow-lg shadow-blue-500/15"
              >
                Close Guide
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default HelpCenterModal;
