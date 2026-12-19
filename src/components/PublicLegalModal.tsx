import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShieldCheck, Lock, FileText, ExternalLink, Download } from 'lucide-react';
import { useModalBehavior } from '../hooks/useModalBehavior';

interface PublicLegalModalProps {
  isOpen: boolean;
  initialTab?: 'privacy' | 'terms';
  onClose: () => void;
}

export default function PublicLegalModal({
  isOpen,
  initialTab = 'privacy',
  onClose,
}: PublicLegalModalProps) {
  const [tab, setTab] = useState<'privacy' | 'terms'>(initialTab);

  useModalBehavior(isOpen, onClose);

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab, isOpen]);

  const handleDownloadPolicy = () => {
    const markdown = `# BlurBubble Privacy Policy & Zero-PII Guarantee\n\n- Zero mandatory accounts or tracking SDKs.\n- Core shield state stored locally in browser localStorage and IndexedDB ECDSA P-256 keystore.\n- Camera, microphone, Bluetooth, USB Serial, and GPS permissions run locally on-device unless you explicitly submit an optional AI analysis or hardware pilot RFQ.\n- Community edition dual-licensed under GNU GPLv3 and Commercial Facility/OEM license tracks.\n`;
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'BLURBUBBLE_PRIVACY_AND_TERMS.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Public Privacy Policy and Terms"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
          >
            <div className="p-5 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    Public Privacy Policy &amp; Terms
                  </h2>
                  <p className="text-xs text-slate-400">
                    Zero-PII architecture · GNU GPLv3 &amp; Commercial Facility Licensing
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close legal modal"
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-2.5 bg-slate-950/40 border-b border-slate-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTab('privacy')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  tab === 'privacy'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Privacy Policy</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('terms')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  tab === 'terms'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Terms &amp; Dual License</span>
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
              {tab === 'privacy' ? (
                <>
                  <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/25 text-slate-200">
                    <strong className="text-emerald-300">App Store Data Nutrition Summary:</strong> Data Not Collected. All core privacy shield settings, RFC-9402 beacons, ECDSA P-256 keys, and visual redaction filters operate strictly on your device.
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-bold text-white">Local Storage &amp; Cryptography</h3>
                    <p>
                      Settings and registered tags persist locally in browser storage. Identity keys are generated inside browser IndexedDB (<code>blurbubble_crypto_keystore</code>) and can be rotated or wiped cleanly at any time via Factory Reset.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-bold text-white">Camera, Mic, GPS &amp; Bluetooth</h3>
                    <p>
                      Permissions are requested only when you activate Smart Glasses HUD redaction, acoustic testing, GPS Safe-Zone geofences, Web Bluetooth GATT scanning, or USB Serial beacon provisioning. Video streams and audio FFT buffers stay in local memory.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-bold text-white">Optional Server Actions</h3>
                    <p>
                      Submitting a commercial Hardware Pilot RFQ (<code>/api/venue/pilot-request</code>) or invoking optional AI diagnostic panels sends only the specific text or redacted frame you initiate in that request.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    <h3 className="font-bold text-white">Dual-License Distribution</h3>
                    <p>
                      BlurBubble software is open-source for personal, civic, academic, and community self-hosted deployment under <strong>GNU GPLv3</strong>. Commercial venues, OEM hardware integrators, and closed-source AR/eyewear vendors may license under the BlurBubble Commercial Facility &amp; OEM track.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-bold text-white">Selective Recording Protocol</h3>
                    <p>
                      RFC-9402 optical opt-out signals instruct compliant cameras to selectively mask opted-out faces without disabling bystander photography in lawful public spaces. Users remain responsible for local compliance signage and privacy laws.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-bold text-white">Hardware Flashing Disclaimer</h3>
                    <p>
                      Flashing custom firmware over USB Web Serial writes configuration to user-owned ESP32 or nRF52 development boards. Always verify local RF regulations before operating extended-range beacons.
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <a
                  href="/privacy.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-300 font-mono text-xs flex items-center gap-1.5 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open /privacy.html</span>
                </a>
                <button
                  type="button"
                  onClick={handleDownloadPolicy}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Download (.md)</span>
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-bold text-xs cursor-pointer whitespace-nowrap"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
