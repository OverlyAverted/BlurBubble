import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  History,
  KeyRound,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { CitizenState, EscrowKeyHolder } from '../../types';

interface BeaconEscrowTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  escrowHolders: EscrowKeyHolder[];
  setEscrowHolders: React.Dispatch<React.SetStateAction<EscrowKeyHolder[]>>;
}

export const BeaconEscrowTab: React.FC<BeaconEscrowTabProps> = ({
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

  return (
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
  );
};

export default BeaconEscrowTab;
