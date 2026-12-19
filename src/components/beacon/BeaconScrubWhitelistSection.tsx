import { ShieldCheck, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import { CitizenState } from '../../types';

export interface AllowedListItem {
  id: string;
  name: string;
  platform: string;
  identifier: string;
  active?: boolean;
  timeConstraintEnabled?: boolean;
  timeStart?: string;
  timeEnd?: string;
  identityConstraintEnabled?: boolean;
  allowedIdentityId?: string;
}

interface BeaconScrubWhitelistSectionProps {
  state: CitizenState;
  allowedList: AllowedListItem[];
  setAllowedList: React.Dispatch<React.SetStateAction<AllowedListItem[]>>;
  familyMembers: Array<{ id: string; name: string; relation: string; deviceName: string; status: string; battery: number }>;
  onEditItem: (item: AllowedListItem) => void;
}

export const BeaconScrubWhitelistSection: React.FC<BeaconScrubWhitelistSectionProps> = ({
  state,
  allowedList,
  setAllowedList,
  familyMembers,
  onEditItem,
}) => {
  const [newAllowedName, setNewAllowedName] = useState('');
  const [newAllowedPlatform, setNewAllowedPlatform] = useState('youtube');
  const [newAllowedIdent, setNewAllowedIdent] = useState('');
  const [isSimulatingAllowedUpload, setIsSimulatingAllowedUpload] = useState(false);
  const [allowedUploadLogs, setAllowedUploadLogs] = useState<string[]>([]);

  return (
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
          {allowedList.map((item) => (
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
                    onClick={() => onEditItem(item)}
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
            const newItem: AllowedListItem = {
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
                const matchedItem = allowedList.find((a) => a.identifier === '@family_vlogs');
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
                  const matchedItem = allowedList.find((a) => a.identifier === '@family_vlogs');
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
  );
};
