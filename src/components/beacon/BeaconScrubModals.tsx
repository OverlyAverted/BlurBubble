import { Clock, Sliders, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import React, { useState } from 'react';
import { WebTakedownRecord } from '../../types';
import { AllowedListItem } from './BeaconScrubWhitelistSection';

interface BeaconScrubModalsProps {
  selectedLetterTakedown: WebTakedownRecord | null;
  setSelectedLetterTakedown: React.Dispatch<React.SetStateAction<WebTakedownRecord | null>>;
  editingAllowedItem: AllowedListItem | null;
  setEditingAllowedItem: React.Dispatch<React.SetStateAction<AllowedListItem | null>>;
  setAllowedList: React.Dispatch<React.SetStateAction<AllowedListItem[]>>;
  familyMembers: Array<{ id: string; name: string; relation: string; deviceName: string; status: string; battery: number }>;
}

export const BeaconScrubModals: React.FC<BeaconScrubModalsProps> = ({
  selectedLetterTakedown,
  setSelectedLetterTakedown,
  editingAllowedItem,
  setEditingAllowedItem,
  setAllowedList,
  familyMembers,
}) => {
  const [copiedNoticeSummary, setCopiedNoticeSummary] = useState(false);

  return (
    <>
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
    </>
  );
};
