import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Baby,
  Beer,
  BellRing,
  Bluetooth,
  Briefcase,
  Calendar,
  Car,
  Clock,
  EyeOff,
  Fingerprint,
  FlaskConical,
  HelpCircle,
  Home,
  Lock,
  MicOff,
  Plus,
  Radio,
  RefreshCw,
  School,
  Shield,
  ShieldAlert,
  Sliders,
  Tag,
  Trash2,
  User,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { CitizenState, PrivacyLevel } from '../../types';

interface BeaconSignalTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: any) => void;
  setActiveTab: (tab: any) => void;
  setHelpTopic: (topic: string | null) => void;
  handleCoercionPurge: () => void;
  isHoldingWipe: boolean;
  setIsHoldingWipe: React.Dispatch<React.SetStateAction<boolean>>;
  wipeHoldSeconds: number;
  timeLeft: number;
  uuidTimeLeft: number;
  signalNoise: Record<string, number>;
  privacyOptions: {
    value: PrivacyLevel;
    label: string;
    desc: string;
    icon: React.ReactNode;
    colorClass: string;
  }[];
  familyMembers: Array<{
    id: string;
    name: string;
    relation: string;
    deviceName: string;
    status: string;
    battery: number;
  }>;
  simulationMode: 'real' | 'simulated';
  setSimulationMode: React.Dispatch<React.SetStateAction<'real' | 'simulated'>>;
  simulatedTime: string;
  setSimulatedTime: React.Dispatch<React.SetStateAction<string>>;
  simulatedDay: string;
  setSimulatedDay: React.Dispatch<React.SetStateAction<string>>;
  activeScheduledSlotName: string;
}

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const renderSlotIcon = (iconName: string, className = 'w-4 h-4') => {
  switch (iconName) {
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'baby':
      return <Baby className={className} />;
    case 'beer':
      return <Beer className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'school':
      return <School className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'shield':
      return <Shield className={className} />;
    default:
      return <Clock className={className} />;
  }
};

export const BeaconSignalTab: React.FC<BeaconSignalTabProps> = ({
  state,
  onChange,
  onAddLog,
  setActiveTab,
  setHelpTopic,
  handleCoercionPurge,
  isHoldingWipe,
  setIsHoldingWipe,
  wipeHoldSeconds,
  timeLeft,
  uuidTimeLeft,
  signalNoise,
  privacyOptions,
  familyMembers,
  simulationMode,
  setSimulationMode,
  simulatedTime,
  setSimulatedTime,
  simulatedDay,
  setSimulatedDay,
  activeScheduledSlotName,
}) => {
  const [isDraggingRange, setIsDraggingRange] = useState(false);
  const [customRadarNodes, setCustomRadarNodes] = useState<
    { id: string; name: string; type: 'beacon' | 'threat'; distance: number; angle: number; x: number; y: number }[]
  >([]);

  const [acousticWaveType, setAcousticWaveType] = useState<'sine' | 'triangle' | 'square' | 'noise'>('sine');
  const [acousticFrequency, setAcousticFrequency] = useState<number>(850);
  const [acousticMode, setAcousticMode] = useState<'beamforming' | 'voice_isolation' | 'wide_jamming'>('beamforming');
  const [beamformingAngle, setBeamformingAngle] = useState(12);
  const [voicePrintOnly, setVoicePrintOnly] = useState(true);
  const [bystanderPass, setBystanderPass] = useState(true);

  const [isSyncingFamily, setIsSyncingFamily] = useState(false);

  const [newSlotLabel, setNewSlotLabel] = useState('');
  const [newSlotStartTime, setNewSlotStartTime] = useState('09:00');
  const [newSlotEndTime, setNewSlotEndTime] = useState('17:00');
  const [newSlotDays, setNewSlotDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [newSlotBroadcastEnabled, setNewSlotBroadcastEnabled] = useState(true);
  const [newSlotIcon, setNewSlotIcon] = useState<'briefcase' | 'baby' | 'beer' | 'home' | 'school' | 'car' | 'users' | 'shield'>('briefcase');
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [newSlotPrivacyLevel, setNewSlotPrivacyLevel] = useState<string>('default');

  const handleSvgInteraction = (e: any, isStart = false) => {
    const svg = e.currentTarget.closest('svg');
    if (!svg) return;

    const rect = svg.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const relativeX = clientX - rect.left;
    const relativeY = clientY - rect.top;

    const svgX = (relativeX / rect.width) * 280;
    const svgY = (relativeY / rect.height) * 280;
    const dx = svgX - 140;
    const dy = svgY - 140;
    const radius = Math.sqrt(dx * dx + dy * dy);
    const currentRadiusPx = state.rangeMeters * 3;
    const isCloseToEdge = Math.abs(radius - currentRadiusPx) < 15;

    if (isDraggingRange || isCloseToEdge) {
      if (isStart) setIsDraggingRange(true);
      const maxRadiusPx = 115;
      const calculatedMeters = Math.max(1, Math.min(25, Math.round((radius / maxRadiusPx) * 25)));
      onChange({ ...state, rangeMeters: calculatedMeters });
    } else if (isStart && state.isBroadcasting) {
      const distance = Math.round(radius / 3);
      const angle = Math.atan2(dy, dx);
      const chosenType: 'beacon' | 'threat' = Math.random() < 0.5 ? 'beacon' : 'threat';
      const names =
        chosenType === 'beacon'
          ? ['Smart Collar', 'Backpack Tag', 'Opt-Out Ring', 'Car Shielder', 'Key FOB', 'Acoustic Deflector']
          : ['Smart Glasses', 'Rogue Drone', 'CCTV Lens', 'Covert App', 'Snooping Mic', 'Camera Rig'];
      const name = names[Math.floor(Math.random() * names.length)] + ' #' + Math.floor(Math.random() * 900 + 100);

      setCustomRadarNodes((prev) => [
        ...prev,
        { id: Math.random().toString(), name, type: chosenType, distance, angle, x: svgX, y: svgY },
      ]);

      onAddLog?.({
        deviceModel: name,
        action: chosenType === 'beacon' ? 'discovered' : 'censored',
        shieldApplied: chosenType === 'beacon' ? 'ROUTING_ENCRYPTED_HANDSHAKE' : 'ACTIVE_PHASE_DEFLECTION',
        distance,
        rotatedId: '0x' + Math.floor(Math.random() * 16777215).toString(16).toUpperCase(),
      });
    }
  };

  const handleAddScheduleSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlotLabel.trim()) return;

    const newSlot = {
      id: 'slot-' + Math.floor(10000 + Math.random() * 90000),
      label: newSlotLabel,
      startTime: newSlotStartTime,
      endTime: newSlotEndTime,
      days: newSlotDays,
      broadcastEnabled: newSlotBroadcastEnabled,
      icon: newSlotIcon,
      isActive: true,
      ...(newSlotPrivacyLevel !== 'default' ? { privacyLevel: newSlotPrivacyLevel as any } : {}),
    };

    onChange({
      ...state,
      scheduleSlots: [...(state.scheduleSlots || []), newSlot],
    });

    setNewSlotLabel('');
    setNewSlotStartTime('09:00');
    setNewSlotEndTime('17:00');
    setNewSlotDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    setNewSlotBroadcastEnabled(true);
    setNewSlotIcon('briefcase');
    setNewSlotPrivacyLevel('default');

    window.dispatchEvent(
      new CustomEvent('trigger-test-alert', {
        detail: {
          title: 'Schedule Rule Created',
          body: `Rule "${newSlot.label}" registered successfully.`,
          type: 'schedule_update',
        },
      })
    );
  };

  const handleDeleteScheduleSlot = (id: string) => {
    onChange({
      ...state,
      scheduleSlots: (state.scheduleSlots || []).filter((s) => s.id !== id),
    });
  };

  const handleToggleScheduleSlotActive = (id: string) => {
    onChange({
      ...state,
      scheduleSlots: (state.scheduleSlots || []).map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s)),
    });
  };

  const handleSimulateSlot = (slot: any) => {
    setSimulationMode('simulated');
    setSimulatedDay(slot.days[0] || 'Mon');
    const [sh] = slot.startTime.split(':').map(Number);
    const [eh] = slot.endTime.split(':').map(Number);
    const midHour = sh <= eh ? Math.floor((sh + eh) / 2) : Math.floor((sh + eh + 24) / 2) % 24;
    setSimulatedTime(`${String(midHour).padStart(2, '0')}:00`);
  };

  const activeEntities = state.registeredEntities?.filter((e) => e.isActive) || [];
  const trackedBatteryEntity =
    activeEntities.find((e) => e.type === 'phone') || activeEntities[0] || state.registeredEntities?.[0];

  const allMasterActive =
    state.isBroadcasting &&
    state.wifiRulesEnabled &&
    state.acousticWatermarkingEnabled &&
    state.registeredEntities.every((e) => e.isActive) &&
    state.irDisruptionEnabled &&
    state.wifi7MacOptOutEnabled &&
    state.auracastSquelchEnabled &&
    state.uwbDistanceScramblerEnabled;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center justify-between p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
        <div className="space-y-1 pr-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Do Not Record Status (Signal Beacon)
          </span>
          <p className="text-sm font-semibold text-white">
            {state.isBroadcasting ? 'Broadcasting "Do Not Record" Signal' : 'Signal Offline / Hidden Mode'}
          </p>
          <p className="text-[10px] text-slate-400">
            Models RFC-9402 BLE/WiFi-NAN opt-out packets instructing nearby cameras and glasses to mask your coordinates.
          </p>
        </div>
        <button
          id="beacon-toggle-btn"
          type="button"
          onClick={() => onChange({ ...state, isBroadcasting: !state.isBroadcasting })}
          className={`px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wide transition shadow-lg shrink-0 ${
            state.isBroadcasting
              ? 'bg-emerald-500 hover:bg-emerald-600 text-slate-950'
              : 'bg-slate-850 hover:bg-slate-800 border border-slate-700 text-slate-300'
          }`}
        >
          {state.isBroadcasting ? 'Broadcasting ON' : 'Broadcasting OFF'}
        </button>
      </div>

      {state.isBroadcasting && (
        <div className="space-y-4">
          {/* Key Rotation Widgets */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="bg-slate-950/40 border border-slate-800/60 rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-slate-500 text-[10px] flex items-center gap-1.5 font-bold uppercase tracking-wider">
                  <Clock className="w-3.5 h-3.5 text-blue-400" />
                  Rolling Anonymous Local Key
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-blue-400 bg-blue-950/40 border border-blue-900/40 px-2 py-1 rounded">
                    {state.anonymousId.match(/.{1,4}/g)?.join('-') || state.anonymousId}
                  </span>
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                    <RefreshCw className="w-2.5 h-2.5 animate-spin text-blue-400" style={{ animationDuration: '6s' }} />
                    {timeLeft}s
                  </span>
                </div>
              </div>
              <div className="w-24 bg-slate-900 rounded-full h-1 overflow-hidden shrink-0">
                <div className="bg-blue-400 h-full transition-all duration-1000 ease-linear" style={{ width: `${(timeLeft / 30) * 100}%` }} />
              </div>
            </div>

            <div className="bg-slate-950/40 border border-slate-800/60 rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-slate-500 text-[10px] flex items-center gap-1.5 font-bold uppercase tracking-wider">
                  <ShieldAlert className="w-3.5 h-3.5 text-indigo-400" />
                  Decentralized BLE UUID Rotation
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-indigo-400 bg-indigo-950/40 border border-indigo-900/40 px-2 py-1 rounded">
                    UUID_CYCLE_{Math.floor(uuidTimeLeft / 60) + 1}
                  </span>
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono font-bold">
                    <RefreshCw className="w-2.5 h-2.5 animate-spin text-indigo-400" style={{ animationDuration: '15s' }} />
                    {Math.floor(uuidTimeLeft / 60)}:{(uuidTimeLeft % 60).toString().padStart(2, '0')}
                  </span>
                </div>
              </div>
              <div className="w-24 bg-slate-900 rounded-full h-1 overflow-hidden shrink-0">
                <div className="bg-indigo-400 h-full transition-all duration-1000 ease-linear" style={{ width: `${(uuidTimeLeft / 900) * 100}%` }} />
              </div>
            </div>
          </div>

          {/* Interactive SVG Signal Radar */}
          <div className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-4 flex flex-col items-center justify-center space-y-4 relative overflow-hidden">
            <div className="text-center space-y-1 w-full border-b border-slate-900 pb-3">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center justify-center gap-1.5">
                <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                Dynamic Signal Range Radar
              </h4>
              <p className="text-[10px] text-slate-400">
                Click &amp; drag the outer green boundary ring to scale your opt-out broadcast bubble.
              </p>
            </div>

            <div className="relative w-full max-w-[280px] aspect-square flex items-center justify-center">
              <svg
                viewBox="0 0 280 280"
                className="w-full h-full select-none"
                onMouseDown={(e) => handleSvgInteraction(e, true)}
                onMouseMove={(e) => {
                  if (isDraggingRange) handleSvgInteraction(e);
                }}
                onMouseUp={() => setIsDraggingRange(false)}
                onMouseLeave={() => setIsDraggingRange(false)}
                onTouchStart={(e) => handleSvgInteraction(e, true)}
                onTouchMove={(e) => {
                  if (isDraggingRange) handleSvgInteraction(e);
                }}
                onTouchEnd={() => setIsDraggingRange(false)}
              >
                <defs>
                  <radialGradient id="radarSweep" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="sweepGradient" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.25" />
                  </linearGradient>
                </defs>

                {[30, 60, 90, 120].map((r) => (
                  <circle key={r} cx="140" cy="140" r={r} fill="none" stroke="rgba(16, 185, 129, 0.08)" strokeWidth="1" strokeDasharray="3 3" />
                ))}
                <line x1="140" y1="10" x2="140" y2="270" stroke="rgba(16, 185, 129, 0.05)" strokeWidth="1" />
                <line x1="10" y1="140" x2="270" y2="140" stroke="rgba(16, 185, 129, 0.05)" strokeWidth="1" />

                <text x="140" y="105" fill="rgba(16, 185, 129, 0.35)" fontSize="8" fontFamily="monospace" textAnchor="middle">10m</text>
                <text x="140" y="75" fill="rgba(16, 185, 129, 0.35)" fontSize="8" fontFamily="monospace" textAnchor="middle">20m</text>
                <text x="140" y="45" fill="rgba(16, 185, 129, 0.35)" fontSize="8" fontFamily="monospace" textAnchor="middle">30m</text>
                <text x="140" y="15" fill="rgba(16, 185, 129, 0.35)" fontSize="8" fontFamily="monospace" textAnchor="middle">40m</text>

                {state.isBroadcasting && (
                  <g className="origin-[140px_140px] animate-[spin_5s_linear_infinite]">
                    <line x1="140" y1="140" x2="140" y2="20" stroke="#10b981" strokeWidth="1" strokeOpacity="0.25" />
                    <path d="M 140 140 L 140 20 A 120 120 0 0 1 224.8 55.2 Z" fill="url(#sweepGradient)" />
                  </g>
                )}

                <circle
                  cx="140"
                  cy="140"
                  r={state.rangeMeters * 3}
                  fill="url(#radarSweep)"
                  stroke="#10b981"
                  strokeWidth={isDraggingRange ? '3' : '1.5'}
                  strokeDasharray={isDraggingRange ? 'none' : '4 2'}
                  className="transition-all duration-75 ease-out cursor-ns-resize"
                  opacity={state.isBroadcasting ? 1 : 0.15}
                />

                {state.isBroadcasting && (
                  <circle
                    cx="140"
                    cy={140 - state.rangeMeters * 3}
                    r="6"
                    fill="#10b981"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className="cursor-ns-resize shadow-md"
                  />
                )}

                <circle cx="140" cy="140" r="7" fill={state.isBroadcasting ? '#10b981' : '#64748b'} />
                {state.isBroadcasting && (
                  <circle cx="140" cy="140" r="14" fill="none" stroke="#10b981" strokeWidth="1" className="animate-ping opacity-40" />
                )}

                {[
                  { dist: 22, angle: 2.3, shielded: '🔒 CCTV (Blurred)', exposed: '📹 CCTV (Recording)', dur: '1.5s' },
                  { dist: 35, angle: -0.5, shielded: '🔒 Drone (Blocked)', exposed: '🚁 Drone (Scanning)', dur: '1.8s' },
                  { dist: 12, angle: 4.2, shielded: '🔒 Glasses (Muted)', exposed: '🕶️ Smart Glasses', dur: '1.2s' },
                ].map((threat, idx) => {
                  const dx = 140 + Math.cos(threat.angle) * (threat.dist * 3);
                  const dy = 140 + Math.sin(threat.angle) * (threat.dist * 3);
                  const isShielded = state.isBroadcasting && state.rangeMeters >= threat.dist;
                  return (
                    <g key={idx}>
                      <circle cx={dx} cy={dy} r="5" fill={isShielded ? '#10b981' : '#ef4444'} className={isShielded ? '' : 'animate-pulse'} />
                      <circle
                        cx={dx}
                        cy={dy}
                        r="10"
                        fill="none"
                        stroke={isShielded ? '#10b981' : '#ef4444'}
                        strokeWidth="0.5"
                        className="animate-ping"
                        style={{ animationDuration: isShielded ? '3s' : threat.dur }}
                      />
                      <text x={dx} y={dy - 8} fill="#94a3b8" fontSize="6" fontFamily="sans-serif" textAnchor="middle" fontWeight="bold">
                        {isShielded ? threat.shielded : threat.exposed}
                      </text>
                    </g>
                  );
                })}

                {state.isBroadcasting &&
                  customRadarNodes.map((node) => {
                    const isShielded = state.isBroadcasting && state.rangeMeters >= node.distance;
                    const nodeColor = node.type === 'beacon' ? '#10b981' : isShielded ? '#10b981' : '#ef4444';
                    return (
                      <g
                        key={node.id}
                        className="cursor-pointer"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onAddLog?.({
                            deviceModel: node.name,
                            action: node.type === 'beacon' ? 'discovered' : 'censored',
                            shieldApplied: 'PERIMETER_RE-EVALUATED_SHAKEHAND',
                            distance: node.distance,
                            rotatedId: '0x' + Math.floor(Math.random() * 16777215).toString(16).toUpperCase(),
                          });
                        }}
                      >
                        <circle cx={node.x} cy={node.y} r="5.5" fill={nodeColor} />
                        <circle cx={node.x} cy={node.y} r="11" fill="none" stroke={nodeColor} strokeWidth="0.5" className="animate-ping" style={{ animationDuration: '3s' }} />
                        <text x={node.x} y={node.y - 8} fill="#a7f3d0" fontSize="5.5" fontFamily="sans-serif" textAnchor="middle" fontWeight="semibold">
                          {node.type === 'beacon' ? `📡 ${node.name}` : isShielded ? `🔒 ${node.name}` : `⚠️ ${node.name}`}
                        </text>
                      </g>
                    );
                  })}
              </svg>

              {!state.isBroadcasting && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-4">
                  <Radio className="w-8 h-8 text-slate-500 mb-2" />
                  <span className="text-xs font-bold text-slate-400">Telemetry Offline</span>
                  <p className="text-[10px] text-slate-500 mt-1">Activate Do Not Record Status above to view and drag your shield range perimeter.</p>
                </div>
              )}
            </div>
          </div>

          {/* Range Slider */}
          <div className="space-y-2 bg-slate-950/30 border border-slate-800/40 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 uppercase tracking-wider font-semibold">Broadcast Range (Fine Tune)</span>
              <span className="text-emerald-400 font-bold font-mono">{state.rangeMeters} Meters</span>
            </div>
            <input
              id="beacon-range-slider"
              type="range"
              min="3"
              max="40"
              value={state.rangeMeters}
              onChange={(e) => onChange({ ...state, rangeMeters: Number(e.target.value) })}
              className="w-full accent-emerald-400 cursor-pointer"
            />
            <p className="text-[10px] text-slate-500">
              Approximate simulated signal reach. Recording smart devices inside this boundary trigger obfuscation rules.
            </p>
          </div>

          {/* Real-time Signal Strength Console */}
          <div id="realtime-signal-visualizer-container" className="space-y-3 bg-slate-950/40 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between border-b border-slate-900 pb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Bluetooth className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
                Signal Strength Estimator (BLE Model)
              </span>
              <span className="text-[10px] font-mono text-blue-400 font-bold bg-blue-950/40 border border-blue-900/40 px-2 py-0.5 rounded">
                Scanning
              </span>
            </div>

            <div className="space-y-3">
              {activeEntities.length === 0 ? (
                <div id="no-active-beacons-warning" className="text-center py-4 text-slate-500 text-xs">
                  <p className="font-sans font-semibold">No active BlurBubble beacons nearby.</p>
                  <p className="text-[10px] text-slate-600 mt-1">
                    Activate tags in Protected Bags &amp; Devices or pair physical GATT hardware in Hardware Key Pairing.
                  </p>
                </div>
              ) : (
                activeEntities.map((tag) => {
                  const noise = signalNoise[tag.id] || 0;
                  const txPowerOffset = (state.rangeMeters - 12) * 1.1;
                  const rawStrength = (tag.signalStrength || -60) + txPowerOffset + noise;
                  const dbm = Math.min(-30, Math.max(-95, Math.round(rawStrength)));

                  let signalClass = 'text-emerald-400';
                  let bgBarClass = 'bg-emerald-500';
                  let ratingText = 'Optimal Coverage';
                  let recommendation = 'Coverage is solid. Your device triggers masks reliably in range.';

                  if (dbm < -80) {
                    signalClass = 'text-rose-400 animate-pulse';
                    bgBarClass = 'bg-rose-500';
                    ratingText = 'Critical Attenuation';
                    recommendation = 'Signal weak. Increase Broadcast Range (TX Power) or move closer.';
                  } else if (dbm < -65) {
                    signalClass = 'text-amber-400';
                    bgBarClass = 'bg-amber-500';
                    ratingText = 'Moderate / Fading';
                    recommendation = 'Intermittent drops possible. Slightly boost Broadcast Range.';
                  }

                  const strengthPercent = Math.round(((dbm - -95) / (-30 - -95)) * 100);

                  return (
                    <div key={tag.id} id={`signal-item-${tag.id}`} className="bg-slate-950/60 border border-slate-900 rounded-lg p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-sm">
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
                          </span>
                          <span className="font-semibold text-white">{tag.name}</span>
                          <span className="text-[9px] text-slate-500 font-mono">({tag.type})</span>
                        </div>
                        <div className="flex items-center gap-2 font-mono">
                          <span className={`font-bold ${signalClass}`}>{dbm} dBm</span>
                          <span className="text-slate-500 text-[10px]">•</span>
                          <span className="text-slate-400 font-sans text-[10px]">{ratingText}</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                          <div className={`h-full rounded-full transition-all duration-700 ease-out ${bgBarClass}`} style={{ width: `${strengthPercent}%` }} />
                        </div>
                        <div className="flex justify-between text-[8px] text-slate-600 font-mono px-0.5">
                          <span>-95 dBm (Limit)</span>
                          <span>-75 dBm</span>
                          <span>-55 dBm</span>
                          <span>-30 dBm (Max)</span>
                        </div>
                      </div>

                      <p className="text-[10px] text-slate-400 italic">💡 {recommendation}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Censor Shield Mode */}
      <div className="space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          Censor Shield Mode
          <button
            type="button"
            onClick={() => setHelpTopic('privacy-levels')}
            className="p-0.5 rounded-full text-slate-500 hover:text-blue-400 hover:bg-slate-800 transition"
            title="What are the shield modes?"
          >
            <HelpCircle className="w-3.5 h-3.5 text-blue-400/80 animate-pulse" />
          </button>
        </span>

        <div className="grid grid-cols-1 gap-2.5">
          {privacyOptions.map((opt) => {
            const isActive = state.privacyLevel === opt.value;
            return (
              <button
                id={`shield-option-${opt.value}`}
                key={opt.value}
                type="button"
                onClick={() => onChange({ ...state, privacyLevel: opt.value })}
                disabled={!state.isBroadcasting}
                className={`flex items-start gap-4 p-3.5 rounded-xl border text-left transition ${
                  isActive
                    ? opt.value === 'magic_removal'
                      ? 'border-emerald-500 bg-emerald-950/20 text-white'
                      : 'border-slate-300 bg-slate-850 text-white'
                    : 'border-slate-800 bg-slate-950/20 hover:bg-slate-900/40 text-slate-400'
                } ${!state.isBroadcasting ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <div className={`p-2 rounded-lg ${isActive ? 'bg-slate-850' : 'bg-slate-900'}`}>{opt.icon}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{opt.label}</span>
                    {isActive && (
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded-full uppercase font-bold ${
                          opt.value === 'magic_removal' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-white'
                        }`}
                      >
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-normal">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ethical Acoustic Shielding */}
      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-sans">
              <Volume2 className="w-4 h-4 text-emerald-400" />
              Ethical Acoustic Shielding &amp; Bystander Safety Core
            </h3>
            <p className="text-[11px] text-slate-400 font-sans">
              Models audio privacy without disrupting innocent bystander conversations.
            </p>
          </div>
          <span className="text-[10px] bg-blue-500/10 border border-blue-500/25 text-blue-400 px-2 py-0.5 rounded-full font-mono uppercase font-semibold">
            FCC Part 15 / CE RED Model
          </span>
        </div>

        <div className="space-y-4">
          <div className="bg-slate-900/40 border border-slate-850 p-3.5 rounded-lg text-xs leading-relaxed text-slate-300 font-sans">
            🚫 <strong className="text-white">Anti-Intrusive Protocol:</strong> Broad-spectrum omnidirectional jamming is locked. BlurBubble models <span className="text-emerald-400 font-semibold">Focused Acoustic Beamforming</span> and <span className="text-emerald-400 font-semibold">Phase Cancellation</span> targeting only recording sensors pointed at you.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setAcousticMode('beamforming')}
              className={`p-3 rounded-lg border text-left transition flex flex-col gap-1.5 ${
                acousticMode === 'beamforming'
                  ? 'bg-emerald-950/15 border-emerald-500/50 text-white'
                  : 'bg-slate-900/30 border-slate-800 hover:bg-slate-900/60 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold text-xs">
                <Volume2 className={`w-3.5 h-3.5 ${acousticMode === 'beamforming' ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span>Focused Beamforming</span>
              </div>
              <p className="text-[10px] text-slate-500 leading-snug">
                Targets the recording lens directly (±{beamformingAngle}°). Surrounding bystanders are unaffected.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setAcousticMode('voice_isolation')}
              className={`p-3 rounded-lg border text-left transition flex flex-col gap-1.5 ${
                acousticMode === 'voice_isolation'
                  ? 'bg-emerald-950/15 border-emerald-500/50 text-white'
                  : 'bg-slate-900/30 border-slate-800 hover:bg-slate-900/60 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold text-xs">
                <User className={`w-3.5 h-3.5 ${acousticMode === 'voice_isolation' ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span>Personal Voice Eraser</span>
              </div>
              <p className="text-[10px] text-slate-500 leading-snug">
                Calculates phase cancellation for your voice-print signature only. Ambient sounds pass clearly.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(
                  new CustomEvent('trigger-test-alert', {
                    detail: {
                      title: 'Access Restricted',
                      body: 'Wide-Area Jamming is hard-locked to prevent illegal ambient audio interference.',
                      type: 'restricted',
                    },
                  })
                );
              }}
              className="p-3 rounded-lg border border-slate-800/80 bg-slate-900/20 text-slate-500 cursor-not-allowed opacity-60 text-left flex flex-col gap-1.5 relative overflow-hidden group"
            >
              <div className="absolute top-1.5 right-1.5">
                <Lock className="w-3 h-3 text-red-500" />
              </div>
              <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-500">
                <VolumeX className="w-3.5 h-3.5 text-slate-600" />
                <span>Wide-Area Jamming</span>
              </div>
              <p className="text-[10px] text-slate-600 leading-snug">
                Omnidirectional ultrasound. Hard-locked to avoid interfering with bystanders.
              </p>
            </button>
          </div>

          {acousticMode === 'beamforming' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="bg-slate-900/20 border border-slate-850 p-4 rounded-xl space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-semibold flex items-center gap-1">
                  <Sliders className="w-3.5 h-3.5 text-slate-500" />
                  Acoustic Targeting Dispersion Angle
                </span>
                <span className="text-emerald-400 font-bold font-mono">±{beamformingAngle}° Directional Cone</span>
              </div>
              <input
                type="range"
                min="5"
                max="45"
                value={beamformingAngle}
                onChange={(e) => setBeamformingAngle(Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
              />
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <span>Narrow Beam (Pinpoint)</span>
                <span>Wide Protection (Slight spill)</span>
              </div>
            </motion.div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-xs">
            <label className="flex items-start gap-3 p-3 bg-slate-900/20 border border-slate-850 rounded-xl cursor-pointer group">
              <input
                type="checkbox"
                checked={bystanderPass}
                onChange={(e) => setBystanderPass(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
              />
              <div className="space-y-0.5">
                <span className="text-slate-300 font-semibold group-hover:text-white transition">Bystander Ambient Bypass</span>
                <p className="text-[10px] text-slate-500 leading-snug">
                  Allows adjacent bystander voices not facing you to record without distortion.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 bg-slate-900/20 border border-slate-850 rounded-xl cursor-pointer group">
              <input
                type="checkbox"
                checked={voicePrintOnly}
                onChange={(e) => setVoicePrintOnly(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
              />
              <div className="space-y-0.5">
                <span className="text-slate-300 font-semibold group-hover:text-white transition">Biometric Voice-Print Only</span>
                <p className="text-[10px] text-slate-500 leading-snug">
                  Matches your dynamic vocal signature while preserving environmental sounds.
                </p>
              </div>
            </label>
          </div>

          {/* Waveform Visualizer */}
          <div className="bg-slate-950/80 border border-slate-900 p-4 rounded-xl space-y-4 relative overflow-hidden">
            <div className="flex items-center justify-between text-[10px] uppercase font-bold tracking-wider text-slate-500">
              <span>Live Acoustic Protection Beam Visualizer &amp; Phase Modulator</span>
              <span className="text-emerald-400 flex items-center gap-1.5 font-mono animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Targeted Beam Active
              </span>
            </div>

            <div className="h-28 bg-slate-950 rounded border border-slate-900/50 relative flex items-center justify-between px-4 overflow-hidden">
              <div className="flex flex-col items-center gap-1 z-10">
                <User className="w-5 h-5 text-slate-500" />
                <span className="text-[9px] font-semibold text-slate-400 font-sans">Bystander</span>
                <span className="text-[8px] font-mono bg-blue-950 text-blue-400 px-1 rounded border border-blue-900/30">100% Crisp Audio</span>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center relative px-2">
                <div className="w-full relative flex items-center justify-center">
                  <svg viewBox="0 0 120 40" className="w-full h-10 overflow-visible text-emerald-400">
                    <path
                      d={(() => {
                        const points: string[] = [];
                        const width = 120;
                        const centerY = 20;
                        const freqFactor = (acousticFrequency / 500) * 2.5;
                        for (let x = 0; x <= width; x += 1.5) {
                          let y = 0;
                          const radians = (x / width) * Math.PI * 2 * freqFactor;
                          if (acousticWaveType === 'sine') y = Math.sin(radians) * 8;
                          else if (acousticWaveType === 'triangle') y = (Math.abs((radians % (Math.PI * 2)) - Math.PI) / Math.PI - 0.5) * 16;
                          else if (acousticWaveType === 'square') y = Math.sin(radians) >= 0 ? 8 : -8;
                          else y = (Math.random() - 0.5) * 14;
                          points.push(`${x},${centerY + y}`);
                        }
                        return `M ${points.join(' L ')}`;
                      })()}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      className={acousticWaveType !== 'noise' ? 'animate-pulse' : ''}
                    />
                  </svg>
                </div>
                <span className="text-[8px] text-slate-500 font-mono mt-2 uppercase tracking-widest bg-slate-900/60 px-1.5 py-0.5 rounded border border-slate-800">
                  {acousticWaveType.toUpperCase()} MODE: {acousticFrequency}Hz
                </span>
              </div>

              <div className="flex flex-col items-center gap-1 z-10">
                <div className="relative">
                  <User className="w-5 h-5 text-emerald-400" />
                  <div className="absolute -inset-1 rounded-full border border-emerald-500/30 animate-ping" style={{ animationDuration: '3s' }} />
                </div>
                <span className="text-[9px] font-semibold text-emerald-400 font-sans">You (User)</span>
                <span className="text-[8px] font-mono bg-emerald-950 text-emerald-400 px-1 rounded border border-emerald-900/30 uppercase tracking-wide">
                  Blurred Vocal Wave
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 bg-slate-950/40 p-3 rounded-lg border border-slate-900">
              <div className="space-y-1.5">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider font-bold">Encrypted Mask Waveform</span>
                <div className="grid grid-cols-4 gap-1">
                  {(['sine', 'triangle', 'square', 'noise'] as const).map((wt) => (
                    <button
                      key={wt}
                      type="button"
                      onClick={() => setAcousticWaveType(wt)}
                      className={`py-1 text-[9px] rounded font-mono uppercase font-bold border transition ${
                        acousticWaveType === wt
                          ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {wt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[9px] font-mono text-slate-500 uppercase tracking-wider font-bold">
                  <span>Modulation Frequency</span>
                  <span className="text-emerald-400">{acousticFrequency} Hz</span>
                </div>
                <input
                  type="range"
                  min="200"
                  max="2200"
                  step="50"
                  value={acousticFrequency}
                  onChange={(e) => setAcousticFrequency(Number(e.target.value))}
                  className="w-full accent-emerald-400 cursor-pointer h-1 bg-slate-900 rounded-lg appearance-none"
                />
              </div>
            </div>
          </div>

          {/* Vocal Signature Defense */}
          <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
              <MicOff className="w-4 h-4 text-emerald-400 animate-pulse" />
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Vocal Signature Defense &amp; Machine-Learning Countermeasures
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div
                className={`p-3 rounded-lg border transition-all flex flex-col justify-between gap-2 ${
                  state.ultrasonicMicSaturationEnabled
                    ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                    : 'bg-slate-950/20 border-slate-850/80 text-slate-400'
                }`}
              >
                <div className="space-y-1">
                  <span className="text-[11px] font-bold block text-white flex items-center gap-1">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Ultrasonic Mic Saturation
                  </span>
                  <span className="text-[10px] text-slate-400 block leading-normal">
                    Emits a simulated 22kHz–25kHz wave model to reject unauthorized voice transcription.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ ...state, ultrasonicMicSaturationEnabled: !state.ultrasonicMicSaturationEnabled })}
                  className={`w-full py-1 rounded text-[9px] font-bold font-mono uppercase border transition ${
                    state.ultrasonicMicSaturationEnabled
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {state.ultrasonicMicSaturationEnabled ? 'ACTIVE (Saturating)' : 'STANDBY'}
                </button>
              </div>

              <div
                className={`p-3 rounded-lg border transition-all flex flex-col justify-between gap-2 ${
                  state.acousticWatermarkingEnabled
                    ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                    : 'bg-slate-950/20 border-slate-850/80 text-slate-400'
                }`}
              >
                <div className="space-y-1">
                  <span className="text-[11px] font-bold block text-white flex items-center gap-1">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Biometric AI Watermarking
                  </span>
                  <span className="text-[10px] text-slate-400 block leading-normal">
                    Tags audio streams with crawler opt-out metadata to signal AI voice-cloners.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ ...state, acousticWatermarkingEnabled: !state.acousticWatermarkingEnabled })}
                  className={`w-full py-1 rounded text-[9px] font-bold font-mono uppercase border transition ${
                    state.acousticWatermarkingEnabled
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {state.acousticWatermarkingEnabled ? 'ACTIVE (Watermarked)' : 'STANDBY'}
                </button>
              </div>

              <div
                className={`p-3 rounded-lg border transition-all flex flex-col justify-between gap-2 ${
                  state.vocalScramblerEnabled
                    ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200'
                    : 'bg-slate-950/20 border-slate-850/80 text-slate-400'
                }`}
              >
                <div className="space-y-1">
                  <span className="text-[11px] font-bold block text-white flex items-center gap-1">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Vocal Resonance Scrambler
                  </span>
                  <span className="text-[10px] text-slate-400 block leading-normal">
                    Models micro-pitch perturbations that scramble automated speech-to-text biometrics.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ ...state, vocalScramblerEnabled: !state.vocalScramblerEnabled })}
                  className={`w-full py-1 rounded text-[9px] font-bold font-mono uppercase border transition ${
                    state.vocalScramblerEnabled
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {state.vocalScramblerEnabled ? 'ACTIVE (Scrambling)' : 'STANDBY'}
                </button>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-900 p-3 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="space-y-0.5 text-left">
                <span className="text-[11px] font-bold text-slate-200 block">Biometric Voice Harvester Repelled Test</span>
                <p className="text-[10px] text-slate-500 leading-snug">
                  Simulates a nearby smart-assistant attempting to harvest your voice conversation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!state.isBroadcasting) {
                    window.dispatchEvent(
                      new CustomEvent('trigger-test-alert', {
                        detail: {
                          title: 'Signal Offline',
                          body: 'You must activate your Signal Beacon before simulating an active acoustic harvest attempt.',
                          type: 'restricted',
                        },
                      })
                    );
                    return;
                  }
                  window.dispatchEvent(
                    new CustomEvent('trigger-test-alert', {
                      detail: {
                        title: 'Vocal Ingestion Blocked',
                        body: 'Simulated voice harvesting attempt rejected by acoustic watermark policy.',
                        type: 'success',
                      },
                    })
                  );
                  onAddLog?.({
                    deviceModel: 'ACOUSTIC_VOICE_HARVESTER',
                    action: 'censored',
                    shieldApplied: 'ACOUSTIC_WATERMARK_INJECT_&_ULTRASONIC_SATURATION',
                    distance: 2.5,
                    rotatedId: 'BLOCKLIST_SIGNAL_DEPLOYED_FOR_VOICE_INGEST',
                  });
                }}
                className="px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 hover:border-emerald-500/60 rounded text-xs font-bold text-emerald-400 transition font-mono uppercase tracking-wide cursor-pointer shrink-0"
              >
                ⚡ Simulate Voice Harvest
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Autonomous Smart Scheduling Engine */}
      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-sans">
              <Calendar className="w-4 h-4 text-emerald-400" />
              Autonomous Smart Scheduling Engine
            </h3>
            <p className="text-[11px] text-slate-400 font-sans">
              Automatically toggle broadcasting based on routines or time-of-day.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mr-1">Status:</span>
            <button
              type="button"
              onClick={() => onChange({ ...state, smartSchedulingEnabled: !state.smartSchedulingEnabled })}
              className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase border tracking-wider transition ${
                state.smartSchedulingEnabled
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-bold'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              {state.smartSchedulingEnabled ? 'AUTOMATION ENABLED' : 'DISABLED'}
            </button>
          </div>
        </div>

        {state.smartSchedulingEnabled && (
          <div className="space-y-5">
            <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-850/60 pb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                  Time-of-Day Simulator &amp; Router
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSimulationMode('real')}
                    className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase transition ${
                      simulationMode === 'real' ? 'bg-blue-500 text-white font-bold' : 'bg-slate-850 text-slate-400 hover:text-white'
                    }`}
                  >
                    Real Clock
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulationMode('simulated')}
                    className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase transition ${
                      simulationMode === 'simulated' ? 'bg-blue-500 text-white font-bold' : 'bg-slate-850 text-slate-400 hover:text-white'
                    }`}
                  >
                    Simulated Timeline
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                {simulationMode === 'simulated' ? (
                  <div className="md:col-span-8 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-semibold">Simulated Time</span>
                      <span className="text-emerald-400 font-bold font-mono">
                        {simulatedTime} ({simulatedDay})
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        value={simulatedDay}
                        onChange={(e) => setSimulatedDay(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                      >
                        {DAYS_OF_WEEK.map((d) => (
                          <option key={d} value={d} className="bg-slate-950 text-white">
                            {d}
                          </option>
                        ))}
                      </select>
                      <input
                        type="range"
                        min="0"
                        max="1439"
                        value={(() => {
                          const [h, m] = simulatedTime.split(':').map(Number);
                          return h * 60 + m;
                        })()}
                        onChange={(e) => {
                          const totalMin = Number(e.target.value);
                          const h = String(Math.floor(totalMin / 60)).padStart(2, '0');
                          const m = String(totalMin % 60).padStart(2, '0');
                          setSimulatedTime(`${h}:${m}`);
                        }}
                        className="flex-1 accent-emerald-400 cursor-pointer"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="md:col-span-8 py-2 text-xs text-slate-400 space-y-1">
                    <div className="flex items-center gap-2 text-white">
                      <Clock className="w-4 h-4 text-emerald-400 animate-spin" style={{ animationDuration: '30s' }} />
                      <span className="font-bold">Syncing Live Clock...</span>
                    </div>
                    <p className="text-[10px]">System triggers state changes as your device moves across calendar zones automatically.</p>
                  </div>
                )}

                <div className="md:col-span-4 bg-slate-950/60 border border-slate-850 p-2.5 rounded-lg flex flex-col justify-center text-center">
                  <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold">Active Shield Profile</span>
                  <span className="text-xs font-bold text-white mt-1 truncate">{activeScheduledSlotName}</span>
                  <span className={`text-[10px] font-bold font-mono mt-0.5 ${state.isBroadcasting ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {state.isBroadcasting ? 'BROADCASTING ON' : 'BATTERY SAVING (OFF)'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-900 pb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Configured Schedule Profiles ({state.scheduleSlots?.length || 0})
                </span>
                <button
                  type="button"
                  id="btn-create-new-schedule"
                  onClick={() => {
                    setNewSlotLabel('');
                    setNewSlotStartTime('09:00');
                    setNewSlotEndTime('17:00');
                    setNewSlotDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
                    setNewSlotBroadcastEnabled(true);
                    setNewSlotIcon('briefcase');
                    setNewSlotPrivacyLevel('default');
                    setIsScheduleModalOpen(true);
                  }}
                  className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-[10px] uppercase rounded-lg tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/10 active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create New Schedule
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {state.scheduleSlots?.map((slot) => {
                  const isCurrentlyMatching = activeScheduledSlotName === slot.label && state.smartSchedulingEnabled;
                  return (
                    <div
                      key={slot.id}
                      className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                        isCurrentlyMatching
                          ? 'border-emerald-500 bg-emerald-950/10 shadow-[0_0_15px_rgba(16,185,129,0.05)]'
                          : 'border-slate-800 bg-slate-950/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-2 rounded-lg shrink-0 ${isCurrentlyMatching ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-900 text-slate-400'}`}>
                          {renderSlotIcon(slot.icon, 'w-4 h-4')}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-bold text-white truncate">{slot.label}</h4>
                            {isCurrentlyMatching && (
                              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[8px] font-extrabold px-1.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400 mt-1">
                            <span className="font-mono bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800 text-slate-300">
                              {slot.startTime} - {slot.endTime}
                            </span>
                            <span className="text-slate-500">•</span>
                            <span className="text-slate-300 font-semibold">{slot.days.join(', ')}</span>
                            {slot.privacyLevel && (
                              <>
                                <span className="text-slate-500">•</span>
                                <span className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[8px] font-mono px-1.5 py-0.5 rounded uppercase font-bold">
                                  Privacy Override: {slot.privacyLevel.replace('_', ' ')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end border-t sm:border-0 border-slate-900 pt-2.5 sm:pt-0">
                        <button
                          type="button"
                          onClick={() => handleSimulateSlot(slot)}
                          className="px-2.5 py-1 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-[10px] font-bold uppercase rounded text-slate-300 transition"
                        >
                          Simulate
                        </button>
                        <div
                          className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                            slot.broadcastEnabled
                              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {slot.broadcastEnabled ? 'Beacon ON' : 'Beacon OFF'}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleScheduleSlotActive(slot.id)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            slot.isActive ? 'bg-emerald-500' : 'bg-slate-800'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                              slot.isActive ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteScheduleSlot(slot.id)}
                          className="p-1 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 rounded text-slate-500 hover:text-rose-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleAddScheduleSlot} className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-4">
              <div className="flex items-center gap-1.5 border-b border-slate-900 pb-2">
                <Plus className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[10px] font-bold text-white uppercase tracking-wider">Configure New Auto-Rule</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                <div className="sm:col-span-2 md:col-span-1">
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Rule Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Commute / Subway"
                    value={newSlotLabel}
                    onChange={(e) => setNewSlotLabel(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Start Time (24h)</label>
                  <input
                    type="time"
                    required
                    value={newSlotStartTime}
                    onChange={(e) => setNewSlotStartTime(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">End Time (24h)</label>
                  <input
                    type="time"
                    required
                    value={newSlotEndTime}
                    onChange={(e) => setNewSlotEndTime(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Beacon Action</label>
                  <select
                    value={newSlotBroadcastEnabled ? 'on' : 'off'}
                    onChange={(e) => setNewSlotBroadcastEnabled(e.target.value === 'on')}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                  >
                    <option value="on" className="bg-slate-950 text-white">
                      Beacon ON (Broadcasting)
                    </option>
                    <option value="off" className="bg-slate-950 text-white">
                      Beacon OFF (Battery Saver)
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Visual Icon Profile</label>
                  <div className="flex gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1 overflow-x-auto">
                    {(['briefcase', 'baby', 'beer', 'home', 'school', 'car', 'users', 'shield'] as const).map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => setNewSlotIcon(ic)}
                        className={`p-1 rounded transition shrink-0 ${
                          newSlotIcon === ic ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white hover:bg-slate-800'
                        }`}
                        title={ic}
                      >
                        {renderSlotIcon(ic, 'w-3.5 h-3.5')}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-2 md:col-span-3">
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Select Days</label>
                  <div className="flex flex-wrap gap-1">
                    {DAYS_OF_WEEK.map((day) => {
                      const isSelected = newSlotDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() =>
                            setNewSlotDays(isSelected ? newSlotDays.filter((d) => d !== day) : [...newSlotDays, day])
                          }
                          className={`flex-1 py-1 text-[10px] font-bold uppercase rounded border transition ${
                            isSelected
                              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 font-bold'
                              : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-1 text-right">
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs uppercase rounded-lg tracking-wider transition shadow-lg shadow-emerald-500/10"
                >
                  Add Custom Schedule Rule
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Haptic Alert & Push Notification Core */}
      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4 pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-emerald-400 animate-pulse" />
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Haptic Alert &amp; Push Notification Core</h4>
          </div>
          <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded text-[9px] font-mono">
            ACTIVE SENSORS SYNCED
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Configure pocket phone vibration feedback and alert notifications when nearby AI devices or trackers interact with your profile.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-900 text-xs">
          <div className="space-y-3.5">
            <label className="flex items-center justify-between cursor-pointer group">
              <div className="space-y-0.5 pr-2">
                <span className="text-slate-300 font-semibold group-hover:text-white transition">Pocket Phone Vibration Buzz</span>
                <p className="text-[10px] text-slate-500 leading-snug">Vibrates phone via Vibration API when shielding triggers.</p>
              </div>
              <input
                type="checkbox"
                checked={state.enablePhoneBuzz ?? true}
                onChange={(e) => onChange({ ...state, enablePhoneBuzz: e.target.checked })}
                className="w-4 h-4 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer group">
              <div className="space-y-0.5 pr-2">
                <span className="text-slate-300 font-semibold group-hover:text-white transition">In-App Push Notifications</span>
                <p className="text-[10px] text-slate-500 leading-snug">Displays pop-up banners for real-time compliance events.</p>
              </div>
              <input
                type="checkbox"
                checked={state.enablePushNotifications ?? true}
                onChange={(e) => onChange({ ...state, enablePushNotifications: e.target.checked })}
                className="w-4 h-4 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer group">
              <div className="space-y-0.5 pr-2">
                <span className="text-slate-300 font-semibold group-hover:text-white transition">Child &amp; Asset Protection Alerts</span>
                <p className="text-[10px] text-slate-500 leading-snug">Notifies you if protected dependent tags are targeted.</p>
              </div>
              <input
                type="checkbox"
                checked={state.notifyOnChildEngaged ?? true}
                onChange={(e) => onChange({ ...state, notifyOnChildEngaged: e.target.checked })}
                className="w-4 h-4 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
              />
            </label>
          </div>

          <div className="space-y-3.5 border-t md:border-t-0 md:border-l border-slate-900 pt-3.5 md:pt-0 md:pl-4">
            <label className="flex items-center justify-between cursor-pointer group">
              <div className="space-y-0.5 pr-2">
                <span className="text-slate-300 font-semibold group-hover:text-white transition">Online Video Discovery Alerts</span>
                <p className="text-[10px] text-slate-500 leading-snug">Alerts when the crawler simulator flags matching media.</p>
              </div>
              <input
                type="checkbox"
                checked={state.notifyOnVideoFound ?? true}
                onChange={(e) => onChange({ ...state, notifyOnVideoFound: e.target.checked })}
                className="w-4 h-4 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer group">
              <div className="space-y-0.5 pr-2">
                <span className="text-slate-300 font-semibold group-hover:text-white transition">Online Video Deletion/Blur Success</span>
                <p className="text-[10px] text-slate-500 leading-snug">Confirms when a simulated online match is blurred.</p>
              </div>
              <input
                type="checkbox"
                checked={state.notifyOnVideoDeleted ?? true}
                onChange={(e) => onChange({ ...state, notifyOnVideoDeleted: e.target.checked })}
                className="w-4 h-4 rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
              />
            </label>

            <div className="pt-2">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block mb-1.5">Simulation Playground</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const testModels = ['Meta Ray-Ban v3', 'Snap Spectacles Pro', 'Apple Vision Wear v2'];
                    const selectedModel = testModels[Math.floor(Math.random() * testModels.length)];
                    const distance = parseFloat((Math.random() * 5 + 1).toFixed(1));
                    window.dispatchEvent(
                      new CustomEvent('trigger-test-alert', {
                        detail: {
                          title: 'Bystander Alert (Mock)',
                          body: `Intercepted scanning by ${selectedModel} at ${distance}m. Active blur filter enforced.`,
                          type: 'blocking',
                        },
                      })
                    );
                  }}
                  className="bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 font-bold py-1.5 rounded text-[10px] transition text-center"
                >
                  Test Shield Alert
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const tagLabel = activeEntities.length > 0 ? activeEntities[0].name : "Lily's Backpack";
                    window.dispatchEvent(
                      new CustomEvent('trigger-test-alert', {
                        detail: {
                          title: 'Child Tag Security Event',
                          body: `Sensor detected nearby scan targeting "${tagLabel}". Active blurring engaged!`,
                          type: 'child_blocking',
                        },
                      })
                    );
                  }}
                  className="bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 text-purple-400 font-bold py-1.5 rounded text-[10px] transition text-center"
                >
                  Test Child Tag Alert
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Battery Saver & Family Shield Sync Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Battery Saver Mode */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4 relative overflow-hidden flex flex-col justify-between">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className={`w-4 h-4 ${state.batterySaverActive ? 'text-amber-400 animate-bounce' : 'text-slate-400'}`} />
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Battery Saver Mode</h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const active = !state.batterySaverActive;
                    const updatedMeters = active ? Math.min(state.rangeMeters, 8) : state.rangeMeters;
                    onChange({ ...state, batterySaverActive: active, rangeMeters: updatedMeters });
                    window.dispatchEvent(
                      new CustomEvent('trigger-test-alert', {
                        detail: {
                          title: active ? 'Battery Saver Active' : 'Battery Saver Disengaged',
                          body: active
                            ? 'Signal transmission interval throttled to 1.2s. Range capped to 8m to conserve active battery.'
                            : 'High-fidelity real-time scans re-established. Full signal range active.',
                          type: 'schedule_update',
                        },
                      })
                    );
                  }}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    state.batterySaverActive ? 'bg-amber-400' : 'bg-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                      state.batterySaverActive ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Optimizes modeled transmit interval and caps simulated broadcast radius to extend wearable runtime.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-850 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider transition-all duration-300 ${
                        state.intelligentBatteryOptimization ? 'text-emerald-400 font-extrabold' : 'text-slate-300 font-bold'
                      }`}
                    >
                      Battery Optimization
                    </span>
                    <AnimatePresence>
                      {state.intelligentBatteryOptimization && (
                        <motion.span
                          initial={{ opacity: 0, scale: 0.8, x: -5 }}
                          animate={{ opacity: 1, scale: 1, x: 0 }}
                          exit={{ opacity: 0, scale: 0.8, x: -5 }}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] font-mono font-black bg-emerald-500/15 border border-emerald-500/30 text-emerald-400"
                        >
                          ENERGY SAVING
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                  <span className="text-[9px] text-slate-500">
                    Scales modeled BLE broadcast frequency dynamically as device charge drops.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ ...state, intelligentBatteryOptimization: !state.intelligentBatteryOptimization })}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    state.intelligentBatteryOptimization ? 'bg-emerald-500' : 'bg-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                      state.intelligentBatteryOptimization ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {(() => {
                const battery = trackedBatteryEntity ? trackedBatteryEntity.batteryPercent : 88;
                const deviceName = trackedBatteryEntity ? trackedBatteryEntity.name : 'Companion Device';
                let frequency = '10.0 Hz';
                let intervalMs = '100 ms';
                let desc = 'Standard broadcast rate. Absolute coverage fidelity.';
                let colorClass = 'text-slate-300';

                if (state.intelligentBatteryOptimization && trackedBatteryEntity) {
                  if (battery >= 80) {
                    frequency = '10.0 Hz';
                    intervalMs = '100 ms';
                    desc = 'Optimal level. Peak transmit fidelity active.';
                    colorClass = 'text-emerald-400';
                  } else if (battery >= 60) {
                    frequency = '7.5 Hz';
                    intervalMs = '133 ms';
                    desc = 'High level. Adaptive frequency control active.';
                    colorClass = 'text-emerald-400/90';
                  } else if (battery >= 35) {
                    frequency = '5.0 Hz';
                    intervalMs = '200 ms';
                    desc = 'Moderate level. Throttling frequency to preserve battery.';
                    colorClass = 'text-emerald-500/80';
                  } else if (battery >= 15) {
                    frequency = '2.5 Hz';
                    intervalMs = '400 ms';
                    desc = 'Low battery. Extended sleep cycle active.';
                    colorClass = 'text-amber-400';
                  } else if (battery >= 10) {
                    frequency = '1.0 Hz';
                    intervalMs = '1000 ms';
                    desc = 'Battery warning. Emergency low pulse enabled.';
                    colorClass = 'text-rose-400 animate-pulse';
                  } else {
                    frequency = '0.2 Hz';
                    intervalMs = '5000 ms';
                    desc = 'Deep battery saver. Extreme standby preservation.';
                    colorClass = 'text-rose-500 font-bold animate-pulse';
                  }
                } else if (state.batterySaverActive) {
                  frequency = '1.2 Hz';
                  intervalMs = '830 ms';
                  desc = 'Eco-Pulse mode active (fixed throttle).';
                  colorClass = 'text-amber-400';
                }

                return (
                  <div className="p-3 bg-slate-950/70 border border-slate-900 rounded-lg space-y-1.5">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-500">TRACKED DEVICE</span>
                      <span className="text-white font-semibold truncate max-w-[150px]">
                        {deviceName} ({battery}%)
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-500">BLE TX FREQUENCY</span>
                      <span className={`font-bold ${colorClass}`}>
                        {frequency} ({intervalMs} interval)
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-400 italic pt-1 border-t border-slate-900/40">{desc}</p>
                  </div>
                );
              })()}
            </div>

            <div className="pt-3 border-t border-slate-900 space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-slate-500 uppercase font-mono">SIMULATE ACTIVE DEVICE BATTERY</span>
                <span className="text-white font-bold font-mono">
                  {trackedBatteryEntity ? `${trackedBatteryEntity.batteryPercent}%` : 'No Active Device'}
                </span>
              </div>
              {trackedBatteryEntity ? (
                <div className="space-y-1">
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={trackedBatteryEntity.batteryPercent}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onChange({
                        ...state,
                        registeredEntities: state.registeredEntities.map((t) =>
                          t.id === trackedBatteryEntity.id ? { ...t, batteryPercent: val } : t
                        ),
                      });
                    }}
                    className="w-full accent-emerald-500 bg-slate-950 h-1.5 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                    <span className="text-rose-500">1%</span>
                    <span className="text-rose-400 font-bold">10% Crit Alert</span>
                    <span className="text-amber-400 font-bold">15% Low Alert</span>
                    <span>100%</span>
                  </div>
                </div>
              ) : (
                <p className="text-[9px] text-slate-500 italic">No devices found. Add a smart tag or active phone in the Directory.</p>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-950 space-y-2">
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-slate-500">TAG DISCHARGE RATE</span>
              <span className={state.batterySaverActive ? 'text-emerald-400' : 'text-amber-400'}>
                {state.batterySaverActive ? '0.38%/hr (Eco-Pulse)' : '1.25%/hr (High-Fidelity)'}
              </span>
            </div>
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-slate-500">ESTIMATED RUNTIME</span>
              <span className="text-white font-bold">
                {state.batterySaverActive ? '48.5 Hours (+18h Saved)' : '14.8 Hours (Peak power)'}
              </span>
            </div>
          </div>
        </div>

        {/* Family Shield Sync & Coercion & IR/LiDAR & 8-Channel Suite */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className={`w-4 h-4 ${state.familyShieldSync ? 'text-blue-400 animate-pulse' : 'text-slate-400'}`} />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Family Shield Sync</h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  const active = !state.familyShieldSync;
                  onChange({
                    ...state,
                    familyShieldSync: active,
                    familyShieldSyncStatus: active ? 'synchronized' : 'disabled',
                  });
                  if (active) {
                    setIsSyncingFamily(true);
                    setTimeout(() => setIsSyncingFamily(false), 1600);
                  }
                }}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  state.familyShieldSync ? 'bg-blue-500' : 'bg-slate-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                    state.familyShieldSync ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Coordinated family mesh model sharing privacy rule profiles across linked household tags.
            </p>
          </div>

          {state.familyShieldSync ? (
            <div className="space-y-2.5 pt-3 border-t border-slate-950 text-[10px]">
              {isSyncingFamily ? (
                <div className="space-y-1 bg-slate-950 p-2.5 rounded border border-slate-900/80">
                  <div className="w-full bg-slate-850 h-1 rounded-full overflow-hidden">
                    <div className="bg-blue-400 h-full w-2/3 animate-pulse" />
                  </div>
                  <span className="text-[9px] font-mono text-blue-400 block text-center animate-pulse">
                    SYNCING FAMILY MESH PROFILES...
                  </span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 uppercase font-bold text-[9px]">Mesh Sync Group</span>
                    <span className="text-blue-400 font-mono font-bold">{familyMembers.length} Active Members</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 font-sans">
                    {familyMembers.map((member) => (
                      <div key={member.id} className="flex items-center justify-between p-1.5 bg-slate-900/40 border border-slate-800 rounded">
                        <div className="flex items-center gap-1.5">
                          <span>👤</span>
                          <span className="text-white font-semibold">
                            {member.name} ({member.relation})
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[9px] font-mono text-slate-400">
                          <span>{member.deviceName}</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span className="text-emerald-400 uppercase font-bold">Synced</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-2 text-slate-600 text-[10px] italic pt-3 border-t border-slate-950">
              Family synchronization is disabled. Engage toggle above to synchronize.
            </div>
          )}

          {/* Emergency Coercion Defense */}
          <div className="bg-red-950/10 border border-red-900/30 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-red-500">
              <ShieldAlert className="w-4 h-4 animate-pulse text-red-500" />
              <h4 className="text-xs font-black tracking-wider uppercase font-mono">Emergency Coercion Defense</h4>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
              Triggers a <strong>Local Sanitization Purge</strong> clearing registered face profiles, WiFi rules, synced tags, and logs from this device.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                id="simulate-shake-btn"
                onClick={handleCoercionPurge}
                className="flex-1 bg-red-950/40 hover:bg-red-950/75 border border-red-900/40 hover:border-red-500 text-red-400 font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition"
              >
                📳 Simulate Phone Shake (4.5G)
              </button>
              <button
                type="button"
                id="hold-purge-btn"
                onMouseDown={() => setIsHoldingWipe(true)}
                onMouseUp={() => setIsHoldingWipe(false)}
                onMouseLeave={() => setIsHoldingWipe(false)}
                onTouchStart={() => setIsHoldingWipe(true)}
                onTouchEnd={() => setIsHoldingWipe(false)}
                className={`flex-1 relative border font-extrabold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition overflow-hidden select-none ${
                  isHoldingWipe
                    ? 'bg-red-600 text-white border-red-500'
                    : 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/20'
                }`}
              >
                {isHoldingWipe ? (
                  <>
                    <div
                      className="absolute left-0 top-0 h-full bg-red-800 transition-all duration-1000"
                      style={{ width: `${(wipeHoldSeconds / 2) * 100}%`, zIndex: 0 }}
                    />
                    <span className="relative z-10 animate-pulse">HOLDING... {2 - wipeHoldSeconds}s</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Hold 2s to Wipe Device</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Optical IR & LiDAR Countermeasures */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-sans">
                  <EyeOff className="w-4 h-4 text-emerald-400" />
                  Optical &amp; Laser Countermeasures (IR / LiDAR)
                </h3>
                <p className="text-[11px] text-slate-400 font-sans">
                  Simulation models for near-infrared masking, lip-reading defense, and LiDAR point-cloud scattering.
                </p>
              </div>
              <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 px-2.5 py-0.5 rounded-full font-mono uppercase font-semibold">
                Optical Profile
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                className={`p-4 rounded-xl border transition-all ${
                  state.irDisruptionEnabled ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200' : 'bg-slate-950/20 border-slate-850/80 text-slate-400'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-emerald-400" />
                      940nm Infrared (IR) Pulse Jammer
                    </span>
                    <span className="text-[10px] text-slate-400 block leading-relaxed">
                      Models near-infrared optical noise for compatible wearable IR emitter hardware.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChange({ ...state, irDisruptionEnabled: !state.irDisruptionEnabled })}
                    className={`px-3 py-1 rounded text-[10px] font-bold font-mono uppercase border transition shrink-0 ${
                      state.irDisruptionEnabled
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-900 text-slate-400 border-slate-800'
                    }`}
                  >
                    {state.irDisruptionEnabled ? 'ACTIVE' : 'MUTED'}
                  </button>
                </div>
              </div>

              <div
                className={`p-4 rounded-xl border transition-all ${
                  state.lidarInterferenceEnabled ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-200' : 'bg-slate-950/20 border-slate-850/80 text-slate-400'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <span className="text-xs font-bold block text-white flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                      LiDAR Time-of-Flight Scrambler
                    </span>
                    <span className="text-[10px] text-slate-400 block leading-relaxed">
                      Models 3D depth scattering patterns for speculative optical hardware.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChange({ ...state, lidarInterferenceEnabled: !state.lidarInterferenceEnabled })}
                    className={`px-3 py-1 rounded text-[10px] font-bold font-mono uppercase border transition shrink-0 ${
                      state.lidarInterferenceEnabled
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-900 text-slate-400 border-slate-800'
                    }`}
                  >
                    {state.lidarInterferenceEnabled ? 'ACTIVE' : 'MUTED'}
                  </button>
                </div>
              </div>

              <div
                id="experimental-lab-link"
                onClick={() => setActiveTab('experimental')}
                className="p-4 rounded-xl border bg-slate-950/40 border-slate-900 hover:border-emerald-500/40 cursor-pointer transition flex flex-col justify-between group gap-3 col-span-1 md:col-span-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-xs font-bold block text-white flex items-center gap-1.5 group-hover:text-emerald-400 transition-colors">
                      <FlaskConical className="w-4 h-4 text-emerald-400 animate-pulse" />
                      🧪 Speculative &amp; Experimental Shielding Lab
                    </span>
                    <span className="text-[10px] text-slate-400 block leading-relaxed">
                      Explore FLIR thermal masking, retroreflective lens scramblers, 3D mesh projections, and anti-lip-reading concepts.
                    </span>
                  </div>
                  <span className="text-[10px] text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded font-mono font-bold uppercase transition group-hover:bg-emerald-500 group-hover:text-slate-950 shrink-0">
                    OPEN LAB →
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div className="bg-slate-950 border border-slate-900 p-3 rounded-lg md:col-span-2 space-y-2">
                <div className="flex items-center justify-between text-[9px] font-bold font-mono text-slate-500 uppercase">
                  <span>Optical Shield Telemetry</span>
                  <span className="text-emerald-400">Simulated Matrix</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-mono">
                  <div className="bg-slate-900/30 p-2 rounded border border-slate-900/40 space-y-0.5">
                    <span className="text-[9px] text-slate-500 block">IR PULSE SPEED</span>
                    <span className="font-bold text-slate-200">{state.irDisruptionEnabled ? '142 Hz' : 'OFF'}</span>
                  </div>
                  <div className="bg-slate-900/30 p-2 rounded border border-slate-900/40 space-y-0.5">
                    <span className="text-[9px] text-slate-500 block">LIDAR SCRAMBLE</span>
                    <span className="font-bold text-emerald-400">{state.lidarInterferenceEnabled ? '98.7%' : '0.0%'}</span>
                  </div>
                  <div className="bg-slate-900/30 p-2 rounded border border-slate-900/40 space-y-0.5">
                    <span className="text-[9px] text-slate-500 block">THERMAL BIOMASK</span>
                    <span className="font-bold text-emerald-400">{state.thermalPulseEnabled ? '41.2°C' : 'OFF'}</span>
                  </div>
                  <div className="bg-slate-900/30 p-2 rounded border border-slate-900/40 space-y-0.5">
                    <span className="text-[9px] text-slate-500 block">RETRO LENS</span>
                    <span className="font-bold text-slate-200">{state.retroScramblerEnabled ? 'ACTIVE' : 'OFF'}</span>
                  </div>
                  <div className="bg-slate-900/30 p-2 rounded border border-slate-900/40 space-y-0.5">
                    <span className="text-[9px] text-slate-500 block">LIP DEFLECTOR</span>
                    <span className="font-bold text-emerald-400">{state.antiLipReadingEnabled ? 'ACTIVE' : 'OFF'}</span>
                  </div>
                  <div className="bg-slate-900/30 p-2 rounded border border-slate-900/40 space-y-0.5">
                    <span className="text-[9px] text-slate-500 block">3D MESH FLOOD</span>
                    <span className="font-bold text-slate-200">{state.lidarMeshFloodEnabled ? '1024 pts/m²' : 'OFF'}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!state.isBroadcasting) {
                    window.dispatchEvent(
                      new CustomEvent('trigger-test-alert', {
                        detail: {
                          title: 'Signal Offline',
                          body: 'Activate your Signal Beacon before simulating an IR/LiDAR sensor probe.',
                          type: 'restricted',
                        },
                      })
                    );
                    return;
                  }
                  window.dispatchEvent(
                    new CustomEvent('trigger-test-alert', {
                      detail: {
                        title: 'Active LiDAR & IR Sweep Repelled',
                        body: 'Simulated IR & LiDAR depth probe repelled by optical countermeasure profile.',
                        type: 'success',
                      },
                    })
                  );
                  onAddLog?.({
                    deviceModel: 'IR_LIDAR_PROBE (Lip-Reading Target)',
                    action: 'censored',
                    shieldApplied: '940nm_IR_LED_PULSE_&_PHASE_DISTORTION_JAM',
                    distance: 1.2,
                    rotatedId: 'REPELLED_LIDAR_POINT_CLOUD_SCAN',
                  });
                }}
                className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 hover:from-emerald-500/20 hover:to-teal-500/20 border border-emerald-500/20 hover:border-emerald-500/50 p-3 rounded-lg flex flex-col items-center justify-center text-center gap-1 transition cursor-pointer group"
              >
                <span className="text-xs font-bold text-white group-hover:text-emerald-400 transition">⚡ Simulate IR/LiDAR Probe</span>
                <span className="text-[9px] text-slate-400">Test anti-lip-reading &amp; optical shield response.</span>
              </button>
            </div>
          </div>
        </div>

        {/* Universal Privacy Beacon Suite (8-channel matrix) */}
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-sans">
                <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                Universal Privacy Beacon Suite (Multi-Channel Matrix)
              </h3>
              <p className="text-[11px] text-slate-400 font-sans">
                Configure modeled spatial opt-out channels across RF, acoustic, WiFi-7, and UWB protocols.
              </p>
            </div>

            <div className="flex items-center gap-3 bg-slate-900/50 px-3 py-1.5 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">Master Switch</span>
              <button
                id="btn-master-beacon-toggle"
                type="button"
                role="switch"
                aria-checked={allMasterActive}
                onClick={() => {
                  const targetState = !allMasterActive;
                  onChange({
                    ...state,
                    isBroadcasting: targetState,
                    wifiRulesEnabled: targetState,
                    acousticWatermarkingEnabled: targetState,
                    irDisruptionEnabled: targetState,
                    wifi7MacOptOutEnabled: targetState,
                    auracastSquelchEnabled: targetState,
                    uwbDistanceScramblerEnabled: targetState,
                    registeredEntities: state.registeredEntities.map((e) => ({ ...e, isActive: targetState })),
                  });
                  onAddLog?.({
                    deviceModel: 'COORDINATED_BEACON_SUITE',
                    action: targetState ? 'broadcast_changed' : 'muted',
                    shieldApplied: targetState ? 'ALL_BEACONS_ACTIVE_8_CHANNEL' : 'ALL_BEACONS_SUSPENDED',
                    distance: 0,
                    rotatedId: 'MASTER_SUITE_SWEEP',
                  });
                }}
                className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  allMasterActive ? 'bg-emerald-500' : 'bg-slate-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                    allMasterActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {[
              {
                id: 'btn-beacon-toggle-ble',
                title: 'BLE (RFC-9402)',
                desc: '12-byte rotating ephemeral tokens on BLE UUID 0xFE69.',
                checked: state.isBroadcasting,
                onLabel: 'TRANSMITTING',
                icon: Bluetooth,
                toggle: () => {
                  onChange({ ...state, isBroadcasting: !state.isBroadcasting });
                  onAddLog?.({
                    deviceModel: 'BLE_TRANSMITTER (RFC-9402)',
                    action: state.isBroadcasting ? 'muted' : 'broadcast_changed',
                    shieldApplied: state.isBroadcasting ? 'BEACON_SUSPENDED' : 'BEACON_ARMED_ROTATING_UUID',
                    distance: 0,
                    rotatedId: '0xFE69_ACTIVE',
                  });
                },
              },
              {
                id: 'btn-beacon-toggle-wifi',
                title: 'WiFi SSID Opt-Out',
                desc: 'Ad-hoc opt-out SSID markers for wireless camera scanning.',
                checked: state.wifiRulesEnabled,
                onLabel: 'WIFI OPT-OUT ON',
                icon: Wifi,
                toggle: () => {
                  onChange({ ...state, wifiRulesEnabled: !state.wifiRulesEnabled });
                  onAddLog?.({
                    deviceModel: 'WIFI_SSID_BEACON',
                    action: state.wifiRulesEnabled ? 'muted' : 'broadcast_changed',
                    shieldApplied: state.wifiRulesEnabled ? 'SSID_OPT_OUT_SUSPENDED' : 'SSID_OPT_OUT_BROADCASTING',
                    distance: 0,
                    rotatedId: 'WIFI-OPT-OUT_ACTIVE',
                  });
                },
              },
              {
                id: 'btn-beacon-toggle-acoustic',
                title: 'Acoustic Beacon',
                desc: 'High-frequency (19.2kHz) audio opt-out watermark keys.',
                checked: state.acousticWatermarkingEnabled,
                onLabel: 'ULTRASONIC ON',
                icon: Volume2,
                toggle: () => {
                  onChange({ ...state, acousticWatermarkingEnabled: !state.acousticWatermarkingEnabled });
                  onAddLog?.({
                    deviceModel: 'ULTRASONIC_ACOUSTIC_BEACON',
                    action: state.acousticWatermarkingEnabled ? 'muted' : 'broadcast_changed',
                    shieldApplied: state.acousticWatermarkingEnabled ? 'ACOUSTIC_WATERMARK_SUSPENDED' : 'ACOUSTIC_WATERMARK_BROADCASTING',
                    distance: 0,
                    rotatedId: 'ACOUSTIC-9402_ACTIVE',
                  });
                },
              },
              {
                id: 'btn-beacon-toggle-commercial',
                title: 'Commercial Mappings',
                desc: 'Maps existing Apple AirTags & Tile signals as opt-out anchors.',
                checked: state.registeredEntities.length > 0 && state.registeredEntities.every((e) => e.isActive),
                onLabel: `${activeEntities.length} ACTIVE`,
                icon: Tag,
                toggle: () => {
                  const allOn = state.registeredEntities.every((e) => e.isActive);
                  onChange({
                    ...state,
                    registeredEntities: state.registeredEntities.map((e) => ({ ...e, isActive: !allOn })),
                  });
                  onAddLog?.({
                    deviceModel: 'COMMERCIAL_BEACON_MAPPER',
                    action: allOn ? 'muted' : 'broadcast_changed',
                    shieldApplied: allOn ? 'COMMERCIAL_TRACKER_OPT_OUT_UNMAPPED' : 'COMMERCIAL_TRACKER_OPT_OUT_MAPPED_ACTIVE',
                    distance: 0,
                    rotatedId: 'COMPAT-TAGS_CYCLE',
                  });
                },
              },
              {
                id: 'btn-beacon-toggle-ir',
                title: 'Optical IR Pulse',
                desc: 'Models 940nm pulsed IR illumination against depth lenses.',
                checked: state.irDisruptionEnabled,
                onLabel: 'IR PULSING ON',
                icon: Zap,
                toggle: () => {
                  onChange({ ...state, irDisruptionEnabled: !state.irDisruptionEnabled });
                  onAddLog?.({
                    deviceModel: 'OPTICAL_IR_EMITTER',
                    action: state.irDisruptionEnabled ? 'muted' : 'broadcast_changed',
                    shieldApplied: state.irDisruptionEnabled ? '940nm_IR_LED_PULSER_DEACTIVATED' : '940nm_IR_LED_PULSER_ACTIVE',
                    distance: 0,
                    rotatedId: 'LED-PULSE_ACTIVE',
                  });
                },
              },
              {
                id: 'btn-beacon-toggle-wifi7',
                title: 'Wi-Fi 7 MAC',
                desc: 'Randomized MAC headers with opt-out tagging over Wi-Fi 7 bands.',
                checked: state.wifi7MacOptOutEnabled,
                onLabel: 'RANDOM MAC ON',
                icon: Fingerprint,
                toggle: () => {
                  onChange({ ...state, wifi7MacOptOutEnabled: !state.wifi7MacOptOutEnabled });
                  onAddLog?.({
                    deviceModel: 'WIFI7_MAC_RANDOMIZER',
                    action: state.wifi7MacOptOutEnabled ? 'muted' : 'broadcast_changed',
                    shieldApplied: state.wifi7MacOptOutEnabled ? 'WIFI7_MAC_RAND_DISABLED' : 'WIFI7_MAC_RANDOMIZATION_ACTIVE_WITH_OPTOUT',
                    distance: 0,
                    rotatedId: 'WIFI7_MAC_RAND_ON',
                  });
                },
              },
              {
                id: 'btn-beacon-toggle-auracast',
                title: 'Auracast Squelch',
                desc: 'Models encrypted squelch blocks on nearby broadcast channels.',
                checked: state.auracastSquelchEnabled,
                onLabel: 'SQUELCH ACTIVE',
                icon: Radio,
                toggle: () => {
                  onChange({ ...state, auracastSquelchEnabled: !state.auracastSquelchEnabled });
                  onAddLog?.({
                    deviceModel: 'AURACAST_SQUELCH_BEACON',
                    action: state.auracastSquelchEnabled ? 'muted' : 'broadcast_changed',
                    shieldApplied: state.auracastSquelchEnabled ? 'AURACAST_SQUELCH_DISABLED' : 'AURACAST_SQUELCH_ACTIVE_WHITE_NOISE',
                    distance: 0,
                    rotatedId: 'AURACAST_SQUELCH_ACTIVE',
                  });
                },
              },
              {
                id: 'btn-beacon-toggle-uwb',
                title: 'UWB Scrambler',
                desc: 'Perturbs UWB time-of-flight ranges against micro-triangulation.',
                checked: state.uwbDistanceScramblerEnabled,
                onLabel: 'SCRAMBLING',
                icon: Lock,
                toggle: () => {
                  onChange({ ...state, uwbDistanceScramblerEnabled: !state.uwbDistanceScramblerEnabled });
                  onAddLog?.({
                    deviceModel: 'UWB_DISTANCE_SCRAMBLER',
                    action: state.uwbDistanceScramblerEnabled ? 'muted' : 'broadcast_changed',
                    shieldApplied: state.uwbDistanceScramblerEnabled ? 'UWB_SCRAMBLER_DISABLED' : 'UWB_TIME_OF_FLIGHT_PERTURBED',
                    distance: 0,
                    rotatedId: 'UWB_SCRAMBLER_ACTIVE',
                  });
                },
              },
            ].map((ch) => {
              const IconComp = ch.icon;
              return (
                <div
                  key={ch.id}
                  className={`p-4 rounded-xl border text-left transition flex flex-col justify-between gap-4 ${
                    ch.checked ? 'bg-emerald-950/10 border-emerald-500/30 text-white' : 'bg-slate-900/10 border-slate-850 text-slate-500'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <IconComp className={`w-4 h-4 ${ch.checked ? 'text-emerald-400' : 'text-slate-500'}`} />
                        <span className="text-xs font-bold block text-slate-200">{ch.title}</span>
                      </div>
                      <button
                        id={ch.id}
                        type="button"
                        role="switch"
                        aria-checked={ch.checked}
                        onClick={ch.toggle}
                        className={`relative inline-flex h-4.5 w-8.5 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          ch.checked ? 'bg-emerald-500' : 'bg-slate-800'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                            ch.checked ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-normal">{ch.desc}</p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-900/80 pt-2.5 mt-1">
                    <span className="text-[9px] font-mono text-slate-500 uppercase">Status</span>
                    <span
                      className={`text-[9px] font-bold font-mono px-1.5 py-0.5 rounded ${
                        ch.checked ? 'bg-emerald-500/10 text-emerald-400 animate-pulse' : 'bg-slate-900 text-slate-600'
                      }`}
                    >
                      {ch.checked ? ch.onLabel : 'OFF'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Create New Schedule Modal */}
      <AnimatePresence>
        {isScheduleModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
            onClick={() => setIsScheduleModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-slate-800 bg-slate-950/50 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                    Advanced Automation
                  </span>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2 mt-1">
                    <Clock className="w-4 h-4 text-emerald-400 animate-pulse" />
                    Create New Schedule Slot
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white transition text-xs"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddScheduleSlot(e);
                  setIsScheduleModalOpen(false);
                }}
                className="p-6 space-y-4 max-h-[70vh] overflow-y-auto"
              >
                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Schedule Label / Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Morning Commute, Dinner Shield"
                      value={newSlotLabel}
                      onChange={(e) => setNewSlotLabel(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Start Time (24h)</label>
                      <input
                        type="time"
                        required
                        value={newSlotStartTime}
                        onChange={(e) => setNewSlotStartTime(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">End Time (24h)</label>
                      <input
                        type="time"
                        required
                        value={newSlotEndTime}
                        onChange={(e) => setNewSlotEndTime(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Broadcast Transmit State</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewSlotBroadcastEnabled(true)}
                        className={`py-2 px-3 rounded-lg border text-center transition font-bold ${
                          newSlotBroadcastEnabled
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                            : 'bg-slate-950 border-slate-850 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        Beacon ON (Broadcasting)
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewSlotBroadcastEnabled(false)}
                        className={`py-2 px-3 rounded-lg border text-center transition font-bold ${
                          !newSlotBroadcastEnabled
                            ? 'bg-amber-500/10 border-amber-500/40 text-amber-400'
                            : 'bg-slate-950 border-slate-850 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        Beacon OFF (Battery Saver)
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Privacy Settings Override</label>
                    <select
                      value={newSlotPrivacyLevel}
                      onChange={(e) => setNewSlotPrivacyLevel(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                    >
                      <option value="default">Default Behavior (Inherit Global State)</option>
                      <option value="strict_blur">Strict Blur (Full anonymization)</option>
                      <option value="pixelate">Pixelate (Heavy pixelation)</option>
                      <option value="emoji">Emoji Overlay</option>
                      <option value="black_bar">Black Bar</option>
                      <option value="magic_removal">AI Magic Removal</option>
                      <option value="none">None (Allow filming)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Visual Profile Icon</label>
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {(['briefcase', 'baby', 'beer', 'home', 'school', 'car', 'users', 'shield'] as const).map((ic) => (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setNewSlotIcon(ic)}
                          className={`p-2.5 rounded-lg border transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            newSlotIcon === ic
                              ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-bold'
                              : 'bg-slate-950 border-slate-850 text-slate-400 hover:text-white hover:bg-slate-900'
                          }`}
                        >
                          {renderSlotIcon(ic, 'w-4 h-4')}
                          <span className="text-[8px] uppercase tracking-tighter opacity-80 mt-0.5">{ic}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Specific Broadcast Days</label>
                    <div className="flex flex-wrap gap-1">
                      {DAYS_OF_WEEK.map((day) => {
                        const isSelected = newSlotDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() =>
                              setNewSlotDays(isSelected ? newSlotDays.filter((d) => d !== day) : [...newSlotDays, day])
                            }
                            className={`flex-1 min-w-[40px] py-2 text-[10px] font-bold uppercase rounded-lg border transition cursor-pointer text-center ${
                              isSelected
                                ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-bold'
                                : 'bg-slate-950 border-slate-850 text-slate-500 hover:text-slate-300'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row justify-end gap-2 bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setIsScheduleModalOpen(false)}
                    className="px-5 py-2 rounded-xl bg-slate-950 border border-slate-850 hover:bg-slate-900 text-slate-400 hover:text-white transition text-xs font-bold font-mono uppercase tracking-wider cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold transition text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/15"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Save Schedule Rule
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
