import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Calendar,
  Clock,
  Cpu,
  FileText,
  Plus,
  Radio,
  RefreshCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { CitizenState, HardwareLicense } from '../../types';

interface BeaconLicensingTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
}

export const BeaconLicensingTab: React.FC<BeaconLicensingTabProps> = ({
  state,
  onChange,
}) => {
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
                        l.id === lic.id ? { ...l, status: l.status === 'active' ? ('revoked' as const) : ('active' as const) } : l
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
            onChange={(e) => setNewLicCertType(e.target.value as HardwareLicense['certType'])}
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
              {([
                { id: 'US', label: 'US (FCC Part 15)' },
                { id: 'EU', label: 'EU (CE RED Art. 3)' },
                { id: 'CA', label: 'Canada (ISED RSS)' },
                { id: 'JP', label: 'Japan (MIC Art. 2)' },
              ] as const).map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => setComplianceRegion(reg.id)}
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
  );
};

export default BeaconLicensingTab;
