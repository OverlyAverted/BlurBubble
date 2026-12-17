import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Bluetooth,
  Check,
  Edit2,
  Fingerprint,
  Plus,
  Radio,
  Shield,
  ShieldAlert,
  Smartphone,
  Tag,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  DEFAULT_SCRAMBLED_TRACKERS,
} from '../../data/privacyBeaconMocks';
import {
  CitizenState,
  PrivacyLevel,
  RegisteredEntity,
} from '../../types';

interface BeaconTagsTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onNavigateTab: (tab: any) => void;
  onAddLog?: (log: any) => void;
  onTriggerHelpAlert: (alert: { tagId: string; tagName: string; time: string }) => void;
}

export const BeaconTagsTab: React.FC<BeaconTagsTabProps> = ({
  state,
  onChange,
  onNavigateTab,
  onAddLog,
  onTriggerHelpAlert,
}) => {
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

  return (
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
  );
};

export default BeaconTagsTab;
