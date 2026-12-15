import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award,
  Calendar,
  Clock,
  Cpu,
  FileText,
  History,
  Info,
  KeyRound,
  Lock,
  Plus,
  QrCode,
  Radio,
  RefreshCw,
  Scale,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  Zap,
} from 'lucide-react';
import { CitizenState, EscrowKeyHolder, HardwareLicense } from '../../types';
import { LEGAL_TUTORIAL_QUESTIONS } from '../../data/privacyBeaconMocks';

interface BeaconLegalAndComplianceTabsProps {
  activeTab: 'retention' | 'escrow' | 'licensing' | 'legal';
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  escrowHolders: EscrowKeyHolder[];
  setEscrowHolders: React.Dispatch<React.SetStateAction<EscrowKeyHolder[]>>;
}

export const BeaconLegalAndComplianceTabs: React.FC<BeaconLegalAndComplianceTabsProps> = ({
  activeTab,
  state,
  onChange,
  escrowHolders,
  setEscrowHolders,
}) => {
  // Law Enforcement Escrow Override states
  const [overrideActive, setOverrideActive] = useState(false);
  const [incidentHash, setIncidentHash] = useState('');
  const [overrideLogs, setOverrideLogs] = useState<string[]>([
    'System initialization: Multi-Sig Escrow loaded (ECC-384 keys).',
    'Escrow validation check: Bureau gateways online.',
  ]);
  const [newEscrowAgency, setNewEscrowAgency] = useState('');
  const [newEscrowName, setNewEscrowName] = useState('');
  const [newEscrowClearance, setNewEscrowClearance] = useState('Level-1 Public Safety Warrant Required');

  // Hardware Licensing states
  const [newLicDeviceName, setNewLicDeviceName] = useState('');
  const [newLicSerial, setNewLicSerial] = useState('');
  const [newLicCertType, setNewLicCertType] = useState<'FCC' | 'CE' | 'ISED' | 'MIC' | 'VCCI'>('FCC');
  const [newLicCertId, setNewLicCertId] = useState('');
  const [newLicMaxPower, setNewLicMaxPower] = useState(10);
  const [newLicLab, setNewLicLab] = useState('Bay Area Compliance Labs');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] = useState<{ [id: string]: 'idle' | 'verifying' | 'verified' | 'failed' }>({});
  const [renewingId, setRenewingId] = useState<string | null>(null);
  const [showRenewalModal, setShowRenewalModal] = useState<string | null>(null);
  const [complianceRegion, setComplianceRegion] = useState<'US' | 'EU' | 'CA' | 'JP'>('US');
  const [complianceTesting, setComplianceTesting] = useState<boolean>(false);
  const [complianceProgress, setComplianceProgress] = useState<number>(0);
  const [complianceReport, setComplianceReport] = useState<{
    fccStatus: 'PASSED' | 'WARNING' | 'PENDING';
    ceStatus: 'PASSED' | 'WARNING' | 'PENDING';
    eirpPower: string;
    freqRange: string;
    exemptions: string[];
  } | null>(null);

  // Legal & Compliance Declaration states
  const [declarantName, setDeclarantName] = useState('Paul Stuart');
  const [declarantEmail, setDeclarantEmail] = useState('overly.averted@icloud.com');
  const [declarantBeaconId, setDeclarantBeaconId] = useState<string>('all');
  const [declarantCustomDevice, setDeclarantCustomDevice] = useState('');
  const [declarantCustomSerial, setDeclarantCustomSerial] = useState('');
  const [declarationJurisdiction, setDeclarationJurisdiction] = useState<'USA' | 'EU' | 'CA' | 'JP' | 'Custom'>('USA');
  const [declarationPurpose, setDeclarationPurpose] = useState<'ai_optout' | 'anti_eavesdropping' | 'full_cloaking'>('ai_optout');
  const [declarationCustomNotes, setDeclarationCustomNotes] = useState('');
  const [isDeclarationGenerated, setIsDeclarationGenerated] = useState(false);
  const [declarationDocId, setDeclarationDocId] = useState('DEC-' + Math.floor(100000 + Math.random() * 900000));
  const [isPresenting, setIsPresenting] = useState(false);

  // Legal Tutorial Quiz states
  const [tutorialStep, setTutorialStep] = useState(0);
  const [tutorialAnswers, setTutorialAnswers] = useState<Record<number, number>>({});
  const [tutorialFeedback, setTutorialFeedback] = useState<string | null>(null);

  const handleTriggerOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentHash.trim()) return;
    const nowStr = new Date().toLocaleTimeString();

    setOverrideActive(true);
    onChange({ ...state, overrideActive: true });
    setIncidentHash('');
    setEscrowHolders((prev) =>
      prev.map((h) => (h.id === 'esc-1' || h.id === 'esc-2' ? { ...h, keyStatus: 'emergency_accessed', lastUsed: 'Just Now' } : h))
    );
    setOverrideLogs((prev) => [
      `[${nowStr}] EMERGENCY OVERRIDE ENGAGED: Incident hash verified by Bureau & Judge Sterling.`,
      `[${nowStr}] Cryptographic multi-sig keys decrypted. Optical hardware feed bypass activated.`,
      `[${nowStr}] Local AR HUD filters paused within authorized grid coordinates.`,
      ...prev,
    ]);
  };

  const handleRevokeOverride = () => {
    const nowStr = new Date().toLocaleTimeString();
    setOverrideActive(false);
    onChange({ ...state, overrideActive: false });
    setEscrowHolders((prev) =>
      prev.map((h) => (h.id === 'esc-1' || h.id === 'esc-2' ? { ...h, keyStatus: 'escrowed' } : h))
    );
    setOverrideLogs((prev) => [
      `[${nowStr}] EMERGENCY OVERRIDE REVOKED. Censor systems re-established.`,
      `[${nowStr}] Hardware firmware returned to strict bystander-compliance state.`,
      ...prev,
    ]);
  };

  const handleVerifyLicense = (id: string) => {
    setVerifyingId(id);
    setVerificationResult((prev) => ({ ...prev, [id]: 'verifying' }));
    setTimeout(() => {
      setVerifyingId(null);
      setVerificationResult((prev) => ({ ...prev, [id]: 'verified' }));
    }, 1200);
  };

  const handleRenewLicense = (id: string, years: number) => {
    setRenewingId(id);
    setTimeout(() => {
      const expDate = new Date();
      expDate.setFullYear(expDate.getFullYear() + years);
      const updated = state.hardwareLicenses?.map((lic) => {
        if (lic.id === id) {
          return {
            ...lic,
            status: 'active' as const,
            expirationDate: expDate.toISOString().split('T')[0],
            lastVerified: new Date().toISOString().split('T')[0],
          };
        }
        return lic;
      });
      onChange({ ...state, hardwareLicenses: updated });
      setRenewingId(null);
      setShowRenewalModal(null);
      setVerificationResult((prev) => ({ ...prev, [id]: 'verified' }));
    }, 1200);
  };

  const handleTriggerComplianceTest = () => {
    setComplianceTesting(true);
    setComplianceProgress(0);
    setComplianceReport(null);

    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += 10;
      setComplianceProgress(currentProgress);
      if (currentProgress >= 100) {
        clearInterval(interval);
        setComplianceTesting(false);
        setComplianceReport({
          fccStatus: 'PASSED',
          ceStatus: 'PASSED',
          eirpPower: complianceRegion === 'US' ? '+4 dBm' : '0 dBm',
          freqRange: '2402.0 MHz - 2480.0 MHz',
          exemptions: [
            complianceRegion === 'US' ? 'FCC Part 15.247 Exemption' : 'CE RED Directive Article 3',
            'Non-Trackable Active Refusal Authorization',
          ],
        });

        window.dispatchEvent(
          new CustomEvent('trigger-test-alert', {
            detail: {
              title: `Compliance Certified: ${complianceRegion}`,
              body: `Self-diagnostic completed successfully! EIRP power level (${complianceRegion === 'US' ? '+4 dBm' : '0 dBm'}) is fully compliant with regional radio spectrum regulations.`,
              type: 'blocking',
            },
          })
        );
      }
    }, 200);
  };

  return (
    <>
      {/* Tab: Data Handling & Ephemeral Preferences */}
      {activeTab === 'retention' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2">
            <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-emerald-400" />
              How Long My Data is Kept
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Select your preferred data-retention preference stored inside your local opt-out policy profile and signed compliance exports.
            </p>
          </div>

          <div className="space-y-2.5">
            {[
              {
                value: 'zero_retention',
                label: 'Keep Absolutely No Records (Recommended)',
                desc: 'Instructs compliant receivers to process your opt-out token ephemerally and discard frames immediately.',
              },
              {
                value: 'encrypted_cache',
                label: 'Encrypted Count Only',
                desc: 'Permits anonymized tallying of blurred requests without storing raw imagery or identity attributes.',
              },
              {
                value: 'bystander_anonymous',
                label: 'Anonymous General Statistics',
                desc: 'Allows aggregate area privacy metrics to measure how many shields are active in a venue.',
              },
            ].map((pref) => {
              const isActive = state.dataRetentionPref === pref.value;
              return (
                <button
                  id={`retention-pref-${pref.value}`}
                  key={pref.value}
                  type="button"
                  onClick={() => onChange({ ...state, dataRetentionPref: pref.value as any })}
                  className={`w-full flex flex-col p-4 rounded-xl border text-left transition cursor-pointer ${
                    isActive
                      ? 'border-emerald-500/60 bg-emerald-950/10 text-white'
                      : 'border-slate-800 bg-slate-950/10 hover:bg-slate-900/40 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                        isActive ? 'border-emerald-400 bg-emerald-400' : 'border-slate-600'
                      }`}
                    >
                      {isActive && <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />}
                    </div>
                    <span className="text-xs font-bold">{pref.label}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1.5 pl-5 leading-normal">{pref.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl flex items-start gap-3 mt-4 text-xs text-slate-400">
            <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed font-sans">
              <strong>Capability Note:</strong> Your selection is saved locally in your browser and included in generated RFC-9402 protocol declarations. External camera compliance depends on device adoption of the standard.
            </p>
          </div>
        </motion.div>
      )}

      {/* Tab: Law Enforcement Escrow Override */}
      {activeTab === 'escrow' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2">
            <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-amber-400" />
              Emergency Override Access
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              Demonstrates how multi-party warrant escrow could safely govern emergency overrides under verified court authorization while keeping every bypass event auditable.
            </p>
          </div>

          <div
            className={`border rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 transition-all duration-300 ${
              overrideActive
                ? 'bg-red-950/40 border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.15)]'
                : 'bg-emerald-950/20 border-emerald-500/20'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                  overrideActive ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/10 text-emerald-400'
                }`}
              >
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs uppercase tracking-wider font-bold text-slate-400">Emergency Override Status</h4>
                <p className={`text-sm font-bold mt-0.5 ${overrideActive ? 'text-red-400' : 'text-emerald-400'}`}>
                  {overrideActive ? 'OVERRIDE ACTIVE - BLURRING PAUSED (SIMULATION)' : 'ALL SHIELDS FULLY ACTIVE'}
                </p>
              </div>
            </div>

            <div>
              {overrideActive ? (
                <button
                  id="revoke-override-btn"
                  type="button"
                  onClick={handleRevokeOverride}
                  className="bg-red-500 hover:bg-red-600 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-lg transition-all duration-200 whitespace-nowrap"
                >
                  Revoke Override &amp; Turn Blur Back On
                </button>
              ) : (
                <span className="text-[10px] text-slate-500 uppercase font-sans tracking-wider font-semibold">
                  Requires Official Authorization Keys
                </span>
              )}
            </div>
          </div>

          {!overrideActive && (
            <form onSubmit={handleTriggerOverride} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Trigger Emergency Warrant Override (Simulation)</h4>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">
                    Warrant ID or Case Number
                  </label>
                  <input
                    id="incident-hash-input"
                    type="text"
                    placeholder="e.g. CR-2026-89042-WEST"
                    value={incidentHash}
                    onChange={(e) => setIncidentHash(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/60 font-sans"
                    required
                  />
                </div>

                <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-lg text-[11px] text-slate-400 font-sans">
                  <strong>Protocol Simulation:</strong> Submitting a case identifier simulates multi-party authorization locally so you can preview how override revocation and audit logging behave. No external agency servers are contacted.
                </div>

                <button
                  id="authorize-override-btn"
                  type="submit"
                  className="w-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Verify Simulated Authorization &amp; Pause Shield
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              Authorized Key Holders ({escrowHolders.length})
            </span>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {escrowHolders.map((holder) => (
                <div
                  key={holder.id}
                  className="bg-slate-950/40 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{holder.agency}</span>
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded font-mono uppercase font-bold border whitespace-nowrap ${
                          holder.keyStatus === 'emergency_accessed'
                            ? 'bg-red-950/60 text-red-400 border-red-500/20'
                            : holder.keyStatus === 'escrowed'
                            ? 'bg-amber-950/60 text-amber-400 border-amber-500/20'
                            : holder.keyStatus === 'revoked'
                            ? 'bg-slate-900 text-slate-500 border-slate-850 line-through'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {holder.keyStatus}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium font-sans">Officer: {holder.holderName}</p>
                    <p className="text-[10px] text-slate-400 font-mono leading-normal bg-slate-950/80 p-1.5 rounded border border-slate-900 mt-1">
                      {holder.authClearance}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-900 text-[10px]">
                    <div className="flex items-center gap-1.5 font-sans">
                      <button
                        id={`toggle-escrow-status-${holder.id}`}
                        type="button"
                        onClick={() => {
                          setEscrowHolders((prev) =>
                            prev.map((h) => {
                              if (h.id !== holder.id) return h;
                              const nextStatus = h.keyStatus === 'escrowed' ? 'locked' : 'escrowed';
                              return { ...h, keyStatus: nextStatus };
                            })
                          );
                        }}
                        className="text-slate-400 hover:text-white transition font-semibold"
                      >
                        {holder.keyStatus === 'escrowed' ? 'Hold' : 'Escrow'}
                      </button>
                      <span className="text-slate-700">|</span>
                      <button
                        id={`revoke-escrow-${holder.id}`}
                        type="button"
                        onClick={() => {
                          setEscrowHolders((prev) =>
                            prev.map((h) => {
                              if (h.id !== holder.id) return h;
                              return { ...h, keyStatus: 'revoked' };
                            })
                          );
                        }}
                        className="text-red-400 hover:text-red-300 transition font-semibold"
                      >
                        Revoke
                      </button>
                    </div>

                    <button
                      id={`delete-escrow-${holder.id}`}
                      type="button"
                      onClick={() => setEscrowHolders((prev) => prev.filter((h) => h.id !== holder.id))}
                      className="text-slate-500 hover:text-red-400 transition"
                      title="Remove Node"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newEscrowAgency.trim() || !newEscrowName.trim()) return;
              const newH: EscrowKeyHolder = {
                id: 'esc-' + Date.now(),
                agency: newEscrowAgency,
                holderName: newEscrowName,
                keyStatus: 'escrowed',
                authClearance: newEscrowClearance,
              };
              setEscrowHolders((prev) => [...prev, newH]);
              setNewEscrowAgency('');
              setNewEscrowName('');
            }}
            className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3"
          >
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Register Escrow Node (Local Model)</h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Agency Name</label>
                <input
                  id="escrow-agency-input"
                  type="text"
                  placeholder="e.g. County Sheriff Dept"
                  value={newEscrowAgency}
                  onChange={(e) => setNewEscrowAgency(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/60 font-sans"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Authorizing Officer Name</label>
                <input
                  id="escrow-officer-input"
                  type="text"
                  placeholder="e.g. Sheriff J. Miller"
                  value={newEscrowName}
                  onChange={(e) => setNewEscrowName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/60 font-sans"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1 font-sans">Cryptographic Warrant Threshold</label>
              <select
                id="escrow-clearance-select"
                value={newEscrowClearance}
                onChange={(e) => setNewEscrowClearance(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/60 font-sans"
              >
                <option value="Level-1 Public Safety Warrant Required">Level-1 Public Safety Warrant Required</option>
                <option value="Level-3 Public Safety Warrant Required">Level-3 Public Safety Warrant Required</option>
                <option value="Signed Court Order Token Required">Signed Court Order Token Required</option>
                <option value="Joint Multi-Agency Cryptographic Authorization Only">Joint Multi-Agency Cryptographic Authorization Only</option>
              </select>
            </div>

            <button
              id="add-escrow-holder-btn"
              type="submit"
              className="w-full bg-slate-850 hover:bg-slate-800 border border-slate-750 text-slate-300 font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Deploy Escrow Node
            </button>
          </form>

          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 font-sans">
              <History className="w-3.5 h-3.5 text-slate-500" />
              Escrow Key-Node Audit Console
            </span>
            <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 max-h-48 overflow-y-auto font-mono text-[10px] text-amber-500/90 space-y-1">
              {overrideLogs.map((logStr, i) => (
                <div key={i} className="leading-relaxed whitespace-pre-wrap">
                  {logStr}
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* Tab: Hardware Licensing & Device Pairing */}
      {activeTab === 'licensing' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-sans">
                <Award className="w-4 h-4 text-amber-400" />
                Hardware License &amp; RF Certificate Registry
              </h3>
              <span className="text-[10px] font-mono text-amber-300">Simulation &amp; Local Inventory</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              Track FCC Part 15, CE RED, and ISED RSS-210 reference metadata for physical beacons you register here. Verification and spectrum sweeps run locally as educational/compliance checklists.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl space-y-2">
              <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">Inventory Status</span>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-white font-sans uppercase">
                  {state.hardwareLicenses?.length || 0} Registered Units
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-sans">Local registry stored in browser persistence.</p>
            </div>

            <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl space-y-2">
              <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">Key Format</span>
              <div className="flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-xs font-mono text-emerald-400 font-bold uppercase">ECC P-256 / SHA-256</span>
              </div>
              <p className="text-[10px] text-slate-400 font-sans">Reference key metadata per beacon slot.</p>
            </div>

            <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl space-y-2">
              <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">BLE Reference Power</span>
              <div className="flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-bold text-white font-sans tabular-nums">1–10 mW (Part 15 Safe)</span>
              </div>
              <p className="text-[10px] text-slate-400 font-sans">Low-energy advertising target range.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block font-sans">
                Active Certifications Registry ({state.hardwareLicenses?.length || 0})
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Local Registry</span>
            </div>

            <div className="space-y-4">
              {state.hardwareLicenses?.map((lic) => {
                const isVerifying = verifyingId === lic.id || verificationResult[lic.id] === 'verifying';
                const isVerified = verificationResult[lic.id] === 'verified';
                const certColors = {
                  FCC: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
                  CE: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
                  ISED: 'bg-red-500/15 text-red-400 border-red-500/30',
                  MIC: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
                  VCCI: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
                }[lic.certType || 'FCC'];

                return (
                  <div
                    key={lic.id}
                    className={`bg-slate-950/40 border ${
                      isVerified ? 'border-emerald-500/55 shadow-[0_0_15px_rgba(16,185,129,0.05)]' : 'border-slate-800'
                    } rounded-xl p-5 flex flex-col gap-4 text-xs transition-all duration-300`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
                      <div className="space-y-1">
                        <h4 className="font-bold text-white text-sm flex items-center gap-2 font-sans">
                          <Cpu className="w-4 h-4 text-emerald-400" />
                          {lic.deviceName}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400">
                          <span className="font-sans">Serial:</span>
                          <span className="text-slate-300 font-mono bg-slate-900 px-1.5 py-0.5 rounded border border-slate-850">
                            {lic.serialNumber}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] px-2.5 py-0.5 rounded font-bold border ${certColors} font-mono uppercase tracking-wider whitespace-nowrap`}>
                          {lic.certType || 'FCC'} Ref
                        </span>
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded font-mono uppercase font-bold border whitespace-nowrap ${
                            lic.status === 'active'
                              ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/30'
                              : lic.status === 'revoked'
                              ? 'bg-red-950/60 text-red-400 border-red-500/30'
                              : 'bg-slate-900 text-slate-500 border-slate-800'
                          }`}
                        >
                          {lic.status}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[11px] font-sans">
                      <div>
                        <span className="text-slate-500 font-semibold block uppercase text-[9px] tracking-wider mb-0.5">Compliance Cert ID:</span>
                        <span className="text-emerald-400 font-mono font-semibold">{lic.rfComplianceCert}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-semibold block uppercase text-[9px] tracking-wider mb-0.5">Testing Laboratory:</span>
                        <span className="text-slate-200 font-medium truncate block">{lic.laboratory || 'Allied Compliance Labs'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-semibold block uppercase text-[9px] tracking-wider mb-0.5">Tx Power Cap:</span>
                        <span className="text-slate-200 font-mono font-medium tabular-nums">{lic.maxRFPowerDb || 10} mW (Max EIRP)</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-semibold block uppercase text-[9px] tracking-wider mb-0.5">Frequency Band:</span>
                        <span className="text-slate-200 font-mono font-medium tabular-nums">{lic.frequencyRangeMhz || '2402 - 2480 MHz'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-semibold block uppercase text-[9px] tracking-wider mb-0.5">Purchase / Sync Date:</span>
                        <span className="text-slate-300 font-mono flex items-center gap-1 tabular-nums">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          {lic.purchaseDate}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-semibold block uppercase text-[9px] tracking-wider mb-0.5">Expiration:</span>
                        <span className={`font-mono flex items-center gap-1 tabular-nums ${lic.status === 'active' ? 'text-slate-300' : 'text-red-400 font-semibold'}`}>
                          <Clock className="w-3 h-3 text-slate-500" />
                          {lic.expirationDate}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-semibold block uppercase text-[9px] tracking-wider mb-0.5">Authority Registrar:</span>
                        <span className="text-slate-200">{lic.authorityName || 'Federal Communications Commission'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-semibold block uppercase text-[9px] tracking-wider mb-0.5">Last Verified Check:</span>
                        <span className="text-slate-300 font-mono tabular-nums">{lic.lastVerified || 'N/A'}</span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-900/60">
                      <span className="text-[10px] text-slate-500 font-semibold block mb-1 uppercase tracking-wider">Public Key Fingerprint:</span>
                      <span className="text-[10px] text-slate-400 font-mono leading-normal block bg-slate-950/90 p-2.5 rounded border border-slate-900 overflow-x-auto whitespace-nowrap">
                        {lic.decryptedPubKey}
                      </span>
                    </div>

                    {isVerifying && (
                      <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-slate-900/60 border border-slate-800 rounded-lg flex items-center justify-center gap-3 font-mono text-xs">
                        <RefreshCw className="w-4 h-4 text-emerald-400 animate-spin" />
                        <span className="text-slate-300 font-semibold font-sans">Running local {lic.certType || 'FCC'} parameter check...</span>
                      </motion.div>
                    )}

                    {isVerified && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden">
                        <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-lg space-y-3">
                          <div className="flex items-center gap-2 text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
                            <ShieldCheck className="w-4 h-4" />
                            Local Parameter Check Passed (Simulated Registry)
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-slate-400 border-t border-emerald-500/10 pt-2">
                            <div>
                              <span className="text-slate-500 font-semibold">Registrar:</span> {lic.authorityName}
                            </div>
                            <div>
                              <span className="text-slate-500 font-semibold">Testing Lab:</span> {lic.laboratory}
                            </div>
                            <div>
                              <span className="text-slate-500 font-semibold">SAR Ceiling:</span> &le; 1.6 W/kg (Part 15 Low Power)
                            </div>
                            <div>
                              <span className="text-slate-500 font-semibold">Equipment Class:</span> Low-Power Transceiver
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-900/60">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleVerifyLicense(lic.id)}
                          disabled={isVerifying}
                          className={`px-3 py-1.5 rounded-lg font-bold text-[11px] transition flex items-center gap-1.5 whitespace-nowrap ${
                            isVerified
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800'
                          }`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {isVerified ? 'Checked' : isVerifying ? 'Checking...' : 'Check Compliance'}
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowRenewalModal(showRenewalModal === lic.id ? null : lic.id)}
                          className="px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 font-bold text-[11px] transition flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <RefreshCw className={`w-3 h-3 ${renewingId === lic.id ? 'animate-spin' : ''}`} />
                          Renew Entry
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const updated = state.hardwareLicenses?.map((l) =>
                              l.id === lic.id ? { ...l, status: (l.status === 'active' ? 'revoked' : 'active') as any } : l
                            );
                            onChange({ ...state, hardwareLicenses: updated });
                          }}
                          className={`px-3 py-1.5 rounded-lg font-bold text-[11px] transition whitespace-nowrap ${
                            lic.status === 'active'
                              ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20'
                              : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20'
                          }`}
                        >
                          {lic.status === 'active' ? 'Revoke Sync' : 'Re-Authorize'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const updated = state.hardwareLicenses?.filter((l) => l.id !== lic.id);
                            onChange({ ...state, hardwareLicenses: updated });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 text-slate-400 hover:text-red-400 border border-slate-800 transition whitespace-nowrap"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {showRenewalModal === lic.id && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden border-t border-slate-900 pt-3">
                        <div className="bg-slate-900/30 p-4 border border-slate-850 rounded-lg space-y-3">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-amber-400" />
                            <h5 className="font-semibold text-white text-xs">Simulated Certification Renewal</h5>
                          </div>
                          <p className="text-[11px] text-slate-400">
                            Update the local expiration window on this entry to model multi-year hardware compliance cycles.
                          </p>

                          <div className="flex flex-wrap gap-2 pt-1">
                            {[1, 2, 5].map((yrs) => (
                              <button
                                key={yrs}
                                type="button"
                                onClick={() => handleRenewLicense(lic.id, yrs)}
                                disabled={renewingId === lic.id}
                                className="px-3 py-1.5 rounded bg-slate-850 hover:bg-slate-800 text-slate-200 hover:text-white font-medium text-[11px] border border-slate-750 flex items-center gap-1.5 whitespace-nowrap"
                              >
                                {renewingId === lic.id && showRenewalModal === lic.id && <RefreshCw className="w-3 h-3 animate-spin" />}
                                Extend {yrs} {yrs === 1 ? 'Year' : 'Years'}
                              </button>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                );
              })}

              {(!state.hardwareLicenses || state.hardwareLicenses.length === 0) && (
                <div className="p-8 border border-dashed border-slate-800 text-center rounded-xl">
                  <p className="text-xs text-slate-400">No physical beacons registered yet. Add one below.</p>
                </div>
              )}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newLicDeviceName.trim() || !newLicSerial.trim()) return;

              const authorityDetails = {
                FCC: { name: 'Federal Communications Commission', prefix: 'FCC ID: 2A8R9-BB' },
                CE: { name: 'European Union Conformity Authority', prefix: 'CE-Ref: 2026-BB' },
                ISED: { name: 'Innovation, Science and Economic Development Canada', prefix: 'IC: 28310-BB' },
                MIC: { name: 'Ministry of Internal Affairs and Communications (Japan)', prefix: 'MIC ID: 211-BB' },
                VCCI: { name: 'Voluntary Control Council for Interference (Japan)', prefix: 'VCCI Cert: V-BB' },
              }[newLicCertType];

              const finalCertId = newLicCertId.trim() || authorityDetails.prefix + Math.floor(1000 + Math.random() * 9000);

              const newLic: HardwareLicense = {
                id: 'lic-' + Date.now(),
                deviceName: newLicDeviceName,
                serialNumber: newLicSerial.toUpperCase(),
                status: 'active',
                purchaseDate: new Date().toISOString().split('T')[0],
                expirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                decryptedPubKey:
                  'ecc-secp256k1:04' + Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
                rfComplianceCert: finalCertId,
                certType: newLicCertType,
                authorityName: authorityDetails.name,
                lastVerified: new Date().toISOString().split('T')[0],
                maxRFPowerDb: newLicMaxPower,
                frequencyRangeMhz: '2402 - 2480 MHz',
                laboratory: newLicLab,
              };

              onChange({
                ...state,
                hardwareLicenses: [...(state.hardwareLicenses || []), newLic],
              });

              setNewLicDeviceName('');
              setNewLicSerial('');
              setNewLicCertId('');
              setNewLicMaxPower(10);
              setNewLicLab('Bay Area Compliance Labs');
            }}
            className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-slate-900 pb-2">
              <Plus className="w-4 h-4 text-emerald-400" />
              <h4 className="text-xs font-bold text-white uppercase tracking-wider font-sans">Register Hardware Certification</h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Beacon Device Name</label>
                <input
                  type="text"
                  placeholder="e.g. BlurBubble Keychain Tag v3"
                  value={newLicDeviceName}
                  onChange={(e) => setNewLicDeviceName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Hardware Serial Number</label>
                <input
                  type="text"
                  placeholder="e.g. BB-KEY-99120-Z"
                  value={newLicSerial}
                  onChange={(e) => setNewLicSerial(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Certification Standard</label>
                <select
                  value={newLicCertType}
                  onChange={(e) => setNewLicCertType(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                >
                  <option value="FCC">FCC (USA Standards)</option>
                  <option value="CE">CE (European Conformity)</option>
                  <option value="ISED">ISED (Canada Standards)</option>
                  <option value="MIC">MIC (Japan Telecom Authority)</option>
                  <option value="VCCI">VCCI (Japan Interference Council)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Compliance ID (Optional)</label>
                <input
                  type="text"
                  placeholder="Auto-generated if blank"
                  value={newLicCertId}
                  onChange={(e) => setNewLicCertId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Max Transmit Power Limit (mW)</label>
                <input
                  type="number"
                  min="1"
                  max="25"
                  value={newLicMaxPower}
                  onChange={(e) => setNewLicMaxPower(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Testing Laboratory</label>
                <input
                  type="text"
                  placeholder="e.g. Allied Compliance Labs"
                  value={newLicLab}
                  onChange={(e) => setNewLicLab(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Hardware Entry
            </button>
          </form>

          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5 space-y-4 mt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800/80 pb-3 gap-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                  <Radio className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Regional RF Parameter Self-Check (Simulated)</h4>
                  <p className="text-[10px] text-slate-400">Preview regional unlicensed transmit power ceilings by jurisdiction</p>
                </div>
              </div>
              <span className="text-[9px] font-mono font-bold text-amber-400 bg-amber-950/40 border border-amber-900/40 px-2 py-0.5 rounded uppercase">
                RF Reference
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <span className="text-[9px] text-slate-500 uppercase font-mono font-bold block">Select Jurisdiction</span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'US', label: 'US (FCC Part 15)' },
                      { id: 'EU', label: 'EU (CE RED Art. 3)' },
                      { id: 'CA', label: 'Canada (ISED RSS)' },
                      { id: 'JP', label: 'Japan (MIC Art. 2)' },
                    ].map((reg) => (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => setComplianceRegion(reg.id as any)}
                        disabled={complianceTesting}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider border transition whitespace-nowrap ${
                          complianceRegion === reg.id
                            ? 'bg-amber-500/10 border-amber-500/50 text-amber-400'
                            : 'bg-slate-950 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {reg.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    id="run-compliance-selftest-btn"
                    onClick={handleTriggerComplianceTest}
                    disabled={complianceTesting}
                    className="w-full bg-slate-950 hover:bg-slate-900/80 border border-slate-800 text-slate-300 font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                  >
                    <Radio className="w-3.5 h-3.5 text-amber-400" />
                    {complianceTesting ? 'Checking Parameters...' : 'Run Diagnostic Self-Test'}
                  </button>

                  {complianceTesting && (
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-[8px] font-mono text-slate-500">
                        <span>EIRP POWER LIMIT SWEEP</span>
                        <span className="tabular-nums">{complianceProgress}%</span>
                      </div>
                      <div className="w-full h-1 bg-slate-950 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-400 transition-all duration-200" style={{ width: `${complianceProgress}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 flex flex-col justify-between">
                <span className="text-[10px] text-slate-400 uppercase font-mono font-bold block border-b border-slate-900 pb-1.5 mb-2">
                  Diagnostic Evaluation Card
                </span>

                {complianceReport ? (
                  <div className="space-y-2 font-mono text-[10px]">
                    <div className="flex justify-between items-center bg-slate-900/30 p-1 rounded">
                      <span className="text-slate-500">Jurisdiction:</span>
                      <span className="text-white font-bold">{complianceRegion} Standard</span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-900/30 p-1 rounded">
                      <span className="text-slate-500">Allowed Band Range:</span>
                      <span className="text-white font-bold">{complianceReport.freqRange}</span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-900/30 p-1 rounded">
                      <span className="text-slate-500">Max EIRP Limit:</span>
                      <span className="text-amber-400 font-bold">{complianceReport.eirpPower}</span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-900/30 p-1 rounded">
                      <span className="text-slate-500">Evaluation Result:</span>
                      <span className="text-emerald-400 font-bold">PARAMETERS WITHIN LIMIT</span>
                    </div>
                    <div className="text-[8px] text-slate-500 leading-normal pt-1.5 border-t border-slate-900">
                      Exemptions Checked: {complianceReport.exemptions.join(' & ')}
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-3 text-slate-500 text-[10px] leading-relaxed">
                    <Award className="w-6 h-6 text-slate-700 mb-2" />
                    <span>Click &ldquo;Run Diagnostic Self-Test&rdquo; to preview regional EIRP radio spectrum ceilings.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Tab: Legal & Compliance */}
      {activeTab === 'legal' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-sans">
                <Scale className="w-4 h-4 text-blue-400" />
                Privacy Signal Declaration &amp; Rights Learning Center
              </h3>
              <span className="text-[10px] text-blue-400 font-mono uppercase font-bold">Real Document Export + Quiz</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              Generate a printable Privacy Signal Declaration referencing GDPR Article 21, CCPA § 1798.120, or FCC Part 15, or complete the interactive privacy rights quiz below.
            </p>
          </div>

          {!isDeclarationGenerated ? (
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-900 pb-2">
                <Sliders className="w-4 h-4 text-blue-400" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Customize Declaration Template</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Link to Registered Beacon Device</label>
                  <select
                    value={declarantBeaconId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDeclarantBeaconId(val);
                      if (val !== 'custom' && val !== 'all') {
                        const found = state.hardwareLicenses?.find((l) => l.id === val);
                        if (found) {
                          setDeclarantCustomDevice(found.deviceName);
                          setDeclarantCustomSerial(found.serialNumber);
                          setDeclarationJurisdiction(
                            found.certType === 'FCC'
                              ? 'USA'
                              : found.certType === 'CE'
                              ? 'EU'
                              : found.certType === 'ISED'
                              ? 'CA'
                              : found.certType === 'MIC' || found.certType === 'VCCI'
                              ? 'JP'
                              : 'USA'
                          );
                        }
                      }
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60"
                  >
                    <option value="all">Declare All Registered Devices (Consolidated)</option>
                    {state.hardwareLicenses?.map((lic) => (
                      <option key={lic.id} value={lic.id}>
                        {lic.deviceName} ({lic.serialNumber} - {lic.certType || 'FCC'})
                      </option>
                    ))}
                    <option value="custom">Custom / Unlisted Hardware Device</option>
                  </select>
                </div>

                {declarantBeaconId === 'custom' && (
                  <>
                    <div>
                      <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Device Model Name</label>
                      <input
                        type="text"
                        placeholder="e.g. BlurBubble Keychain Tag"
                        value={declarantCustomDevice}
                        onChange={(e) => setDeclarantCustomDevice(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Hardware Serial Number</label>
                      <input
                        type="text"
                        placeholder="e.g. BB-KEY-99120-Z"
                        value={declarantCustomSerial}
                        onChange={(e) => setDeclarantCustomSerial(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60 font-mono"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Declarant Full Name</label>
                  <input
                    type="text"
                    value={declarantName}
                    onChange={(e) => setDeclarantName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Declarant Contact (Email/Phone)</label>
                  <input
                    type="text"
                    value={declarantEmail}
                    onChange={(e) => setDeclarantEmail(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Jurisdictional Law Standard</label>
                  <select
                    value={declarationJurisdiction}
                    onChange={(e) => setDeclarationJurisdiction(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60"
                  >
                    <option value="USA">United States (FCC Pt 15 / CCPA)</option>
                    <option value="EU">European Union (CE RED / GDPR Art 21)</option>
                    <option value="CA">Canada (ISED RSS-210 / PIPEDA)</option>
                    <option value="JP">Japan (MIC Telecom / APPI)</option>
                    <option value="Custom">International General Privacy Assertion</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Primary Shield Intent</label>
                  <select
                    value={declarationPurpose}
                    onChange={(e) => setDeclarationPurpose(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60"
                  >
                    <option value="ai_optout">AI Face-Scanning &amp; Scraping Opt-Out</option>
                    <option value="anti_eavesdropping">Eavesdropping Mitigation &amp; Voice Privacy</option>
                    <option value="full_cloaking">Complete Personal Space Security (Minors/Home)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Custom Directives &amp; Addendums (Optional)</label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Operated to assert biometric opt-out rights under local data protection rules."
                    value={declarationCustomNotes}
                    onChange={(e) => setDeclarationCustomNotes(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/60"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setDeclarationDocId('DEC-' + Math.floor(100000 + Math.random() * 900000));
                    setIsDeclarationGenerated(true);
                  }}
                  className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold text-xs py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition shadow-lg shadow-blue-500/10 whitespace-nowrap"
                >
                  <FileText className="w-4 h-4" />
                  Generate Printable Signal Declaration Document
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/40 p-4 border border-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setIsDeclarationGenerated(false)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-xs text-slate-300 font-semibold rounded-lg border border-slate-700 transition whitespace-nowrap"
                >
                  &larr; Edit Template Details
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPresenting(true)}
                    className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold rounded-lg transition flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Present Fullscreen Card
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 text-xs font-bold rounded-lg transition flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Print / Save PDF
                  </button>
                </div>
              </div>

              <div className="bg-white text-slate-900 rounded-2xl p-6 md:p-8 space-y-6 shadow-2xl border border-slate-300 relative overflow-hidden font-sans print:m-0 print:border-0 print:p-0">
                <div className="border-b-2 border-slate-900 pb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">Digital Rights &amp; Signal Notice</span>
                    <h1 className="text-lg md:text-xl font-black uppercase tracking-tight text-slate-900">Privacy Signal Declaration</h1>
                    <p className="text-[10px] text-slate-600 uppercase font-mono tracking-wider font-semibold tabular-nums">
                      DOCUMENT REF: {declarationDocId}
                    </p>
                  </div>

                  <div className="bg-slate-100 border border-slate-300 rounded px-2.5 py-1 text-right">
                    <span className="text-[9px] font-extrabold text-slate-500 uppercase block tracking-wider">Assertion Type</span>
                    <span className="text-[11px] font-mono font-bold text-emerald-700">RFC-9402 OPT-OUT NOTICE</span>
                  </div>
                </div>

                <div className="space-y-4 text-xs leading-relaxed text-slate-800">
                  <p>
                    This declaration notifies camera operators, venue staff, and device administrators that the undersigned citizen asserts biometric capture opt-out rights under applicable data-protection law.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 p-4 rounded-xl">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Authorized Declarant</span>
                      <span className="text-sm font-bold text-slate-950 block">{declarantName}</span>
                      <span className="text-[10px] text-slate-500 block">{declarantEmail || 'No contact provided'}</span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Asserted Jurisdiction</span>
                      <span className="text-sm font-bold text-slate-950 block">
                        {declarationJurisdiction === 'USA' && 'United States of America'}
                        {declarationJurisdiction === 'EU' && 'European Union'}
                        {declarationJurisdiction === 'CA' && 'Canada'}
                        {declarationJurisdiction === 'JP' && 'Japan'}
                        {declarationJurisdiction === 'Custom' && 'International Space'}
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        {declarationJurisdiction === 'USA' && 'CCPA § 1798.120 & FCC Part 15'}
                        {declarationJurisdiction === 'EU' && 'GDPR Article 21 & CE RED Directive'}
                        {declarationJurisdiction === 'CA' && 'PIPEDA § 5(1) & ISED RSS-210'}
                        {declarationJurisdiction === 'JP' && 'APPI Article 23 & MIC Ordinance'}
                        {declarationJurisdiction === 'Custom' && 'UDHR Art. 12 Privacy Principles'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-slate-200 pt-4">
                    <h3 className="font-bold uppercase text-[10px] text-slate-900 tracking-wider">Listed Hardware References</h3>
                    {declarantBeaconId === 'all' ? (
                      <div className="space-y-2">
                        {state.hardwareLicenses && state.hardwareLicenses.length > 0 ? (
                          state.hardwareLicenses.map((lic) => (
                            <div key={lic.id} className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-4">
                              <div>
                                <span className="font-bold text-slate-900 block">{lic.deviceName}</span>
                                <span className="text-[10px] text-slate-500 font-mono">
                                  Serial: {lic.serialNumber} / Authority Ref: {lic.rfComplianceCert}
                                </span>
                              </div>
                              <span className="text-[10px] text-emerald-700 font-bold uppercase whitespace-nowrap">{lic.certType || 'FCC'}</span>
                            </div>
                          ))
                        ) : (
                          <p className="text-[11px] text-slate-500 italic">No registered hardware items attached.</p>
                        )}
                      </div>
                    ) : (
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-4">
                        <div>
                          <span className="font-bold text-slate-900 block">
                            {declarantBeaconId === 'custom'
                              ? declarantCustomDevice || 'Unspecified Privacy Beacon'
                              : state.hardwareLicenses?.find((l) => l.id === declarantBeaconId)?.deviceName}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            Serial:{' '}
                            {declarantBeaconId === 'custom'
                              ? declarantCustomSerial || 'BB-GENERIC-TAG'
                              : state.hardwareLicenses?.find((l) => l.id === declarantBeaconId)?.serialNumber}
                          </span>
                        </div>
                        <span className="text-[10px] text-emerald-700 font-bold uppercase">{declarationJurisdiction}</span>
                      </div>
                    )}
                  </div>

                  {declarationCustomNotes && (
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-slate-700 text-[11px]">
                      <strong>Addendum:</strong> {declarationCustomNotes}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center border-t-2 border-slate-950 pt-6">
                    <div className="md:col-span-8 space-y-2">
                      <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tight">Declarant Record</p>
                      <div className="flex gap-6 pt-1">
                        <div>
                          <span className="text-[9px] uppercase font-bold text-slate-500 block">Declarant Signature</span>
                          <span className="text-base font-serif italic text-slate-900 font-bold block border-b border-slate-300 pr-12 pb-1">
                            {declarantName}
                          </span>
                          <span className="text-[9px] text-slate-400 font-mono block tabular-nums">
                            Issued {new Date().toISOString().split('T')[0]}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-4 flex flex-col items-center justify-center space-y-2">
                      <div className="bg-white p-3 rounded-xl border border-slate-300">
                        <QrCode className="w-20 h-20 text-slate-900" />
                      </div>
                      <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest text-center">
                        Ref: {declarationDocId}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Legal & Compliance Scenario Tutorial */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-900 pb-3">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-emerald-400" />
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Interactive Privacy Rights Quiz</h4>
                  <p className="text-[10px] text-slate-400">Learn rule precedence, RF compliance boundaries, and digital erasure rights.</p>
                </div>
              </div>
              <span className="text-blue-400 text-[10px] font-mono font-bold uppercase tracking-wider">3 Scenarios</span>
            </div>

            {tutorialStep === 0 ? (
              <div className="space-y-4 py-2">
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Test your understanding of biometric privacy, FCC Part 15 audio masking limits, and rule priority hierarchies across three short scenarios.
                </p>
                <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-lg space-y-1.5 text-[10.5px]">
                  <span className="font-bold text-slate-300 block">Topics Covered:</span>
                  <ul className="list-disc pl-4 space-y-1 text-slate-400">
                    <li>Rule Hierarchy (Warrant Override &gt; School Perimeter &gt; Family Whitelist)</li>
                    <li>FCC Part 15 wave-cancellation boundaries vs radio jamming</li>
                    <li>GDPR Article 17 dynamic obfuscation concepts</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTutorialStep(1);
                    setTutorialAnswers({});
                    setTutorialFeedback(null);
                  }}
                  className="w-full bg-blue-500 hover:bg-blue-600 text-slate-950 font-bold py-2 px-4 rounded-lg text-xs transition uppercase tracking-wider whitespace-nowrap"
                >
                  Begin Compliance Quiz
                </button>
              </div>
            ) : tutorialStep >= 1 && tutorialStep <= 3 ? (
              (() => {
                const qIdx = tutorialStep - 1;
                const question = LEGAL_TUTORIAL_QUESTIONS[qIdx];
                const selectedAnsIdx = tutorialAnswers[question.id];

                return (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-500 uppercase font-bold">{question.scenario}</span>
                      <span className="text-blue-400 tabular-nums">Scenario {tutorialStep} of 3</span>
                    </div>

                    <p className="text-xs font-bold text-white">{question.question}</p>

                    <div className="grid grid-cols-1 gap-2.5 pt-2">
                      {question.options.map((opt) => {
                        const isChosen = selectedAnsIdx === opt.idx;
                        const isRevealed = selectedAnsIdx !== undefined;

                        let btnStyle = 'bg-slate-900/40 border-slate-850 hover:bg-slate-900 hover:border-slate-800 text-slate-300';
                        if (isChosen) {
                          btnStyle = opt.isCorrect
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                            : 'bg-red-500/10 border-red-500/40 text-red-300';
                        } else if (isRevealed && opt.isCorrect) {
                          btnStyle = 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400';
                        }

                        return (
                          <button
                            key={opt.idx}
                            type="button"
                            disabled={isRevealed}
                            onClick={() => {
                              setTutorialAnswers((prev) => ({ ...prev, [question.id]: opt.idx }));
                              setTutorialFeedback(opt.feedback);
                            }}
                            className={`p-3 rounded-xl border text-left text-xs font-medium transition ${btnStyle}`}
                          >
                            <div className="flex items-start gap-2">
                              <span className="mt-0.5 select-none text-[10px] bg-slate-950/60 w-4 h-4 rounded-full flex items-center justify-center border border-slate-800 shrink-0 font-mono text-slate-400">
                                {String.fromCharCode(65 + opt.idx)}
                              </span>
                              <span>{opt.text}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedAnsIdx !== undefined && (
                      <div
                        className={`p-3 rounded-lg border text-[11px] leading-relaxed space-y-2 ${
                          question.options.find((o) => o.idx === selectedAnsIdx)?.isCorrect
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                            : 'bg-red-500/10 border-red-500/40 text-red-300'
                        }`}
                      >
                        <div className="font-bold">
                          {question.options.find((o) => o.idx === selectedAnsIdx)?.isCorrect ? 'Correct — Solution Breakdown:' : 'Incorrect — Guidance:'}
                        </div>
                        <p className="text-slate-300">{tutorialFeedback}</p>

                        <button
                          type="button"
                          onClick={() => {
                            setTutorialFeedback(null);
                            setTutorialStep(tutorialStep === 3 ? 4 : tutorialStep + 1);
                          }}
                          className="bg-slate-950/60 hover:bg-slate-950 border border-slate-800 text-white font-bold py-1 px-3 rounded text-[10px] font-mono tracking-wider transition ml-auto block whitespace-nowrap"
                        >
                          {tutorialStep === 3 ? 'View Final Score' : 'Next Scenario'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              (() => {
                let score = 0;
                if (tutorialAnswers[1] === 1) score++;
                if (tutorialAnswers[2] === 0) score++;
                if (tutorialAnswers[3] === 1) score++;

                return (
                  <div className="space-y-4 py-2 text-center">
                    <div className="w-16 h-16 bg-blue-500/10 border-2 border-blue-400 rounded-full flex items-center justify-center mx-auto">
                      <Scale className="w-7 h-7 text-blue-400" />
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">Assessment Completed</span>
                      <h4 className="text-base font-extrabold text-white">
                        {score === 3 ? 'Certified Privacy Jurist' : 'Privacy Rights Learner'}
                      </h4>
                      <span className="text-xs text-blue-400 font-mono font-bold block tabular-nums">
                        Score: {score} / 3 Scenarios Correct
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setTutorialStep(0);
                        setTutorialAnswers({});
                        setTutorialFeedback(null);
                      }}
                      className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition uppercase tracking-wider mx-auto block whitespace-nowrap"
                    >
                      Retake Quiz
                    </button>
                  </div>
                );
              })()
            )}
          </div>
        </motion.div>
      )}

      {/* Fullscreen Wallet Overlay for Presenting to Authorities */}
      <AnimatePresence>
        {isPresenting && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/95 z-50 flex items-center justify-center p-4 backdrop-blur-xl"
          >
            <div className="w-full max-w-sm bg-slate-900 border-2 border-emerald-500 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between shadow-[0_0_40px_rgba(16,185,129,0.15)] h-[580px]">
              <button
                type="button"
                onClick={() => setIsPresenting(false)}
                className="absolute top-4 right-4 bg-slate-950 border border-slate-800 text-slate-400 hover:text-white px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap"
              >
                Close
              </button>

              <div className="space-y-4 pt-4">
                <div className="flex items-center gap-2">
                  <Scale className="w-5 h-5 text-emerald-400" />
                  <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest font-mono">Digital Declaration</span>
                </div>

                <div className="border-b border-slate-800 pb-3">
                  <h2 className="text-lg font-black text-white uppercase tracking-tight">Privacy Declaration Card</h2>
                  <span className="text-[10px] font-mono text-slate-500 block uppercase mt-0.5">RFC-9402 OPT-OUT NOTICE</span>
                </div>
              </div>

              <div className="space-y-4 flex-1 py-4 justify-center flex flex-col">
                <div className="flex flex-col items-center gap-2">
                  <div className="bg-white p-4 rounded-2xl border-4 border-emerald-500">
                    <QrCode className="w-32 h-32 text-slate-900" />
                  </div>
                  <span className="text-[10px] text-emerald-400 font-bold font-mono uppercase tracking-widest tabular-nums">
                    ID: {declarationDocId}
                  </span>
                </div>

                <div className="space-y-2 text-xs bg-slate-950/60 p-4 border border-slate-850 rounded-xl mt-2">
                  <div className="flex justify-between border-b border-slate-900 pb-1">
                    <span className="text-slate-500">Declarant</span>
                    <span className="text-white font-bold">{declarantName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Jurisdiction</span>
                    <span className="text-white font-semibold font-mono">{declarationJurisdiction}</span>
                  </div>
                </div>
              </div>

              <p className="text-[9px] text-center text-slate-500 leading-snug font-mono">
                Asserted Rights: CCPA § 1798.120 / GDPR Art. 21 / FCC Part 15 notice.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
