import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Compass,
  Eye,
  Locate,
  Navigation,
  Plus,
  Radio,
  RefreshCw,
  Shield,
  Sliders,
  X,
} from 'lucide-react';
import { CitizenState } from '../types';

export type TacticalRadarVariant = 'beacon' | 'threat_map';

interface RadarNode {
  id: string;
  name: string;
  type: string;
  x: number; // percentage 8..92
  y: number; // percentage 8..92
  distanceMeters: number;
  batteryPercent: number;
  isActive: boolean;
  isCompliant: boolean;
  details?: string;
}

interface TacticalSignalRadarProps {
  variant?: TacticalRadarVariant;
  state: CitizenState;
  onChange: (updated: any) => void;
  onAddLog?: (log: any) => void;
}

const DEFAULT_THREAT_NODES: RadarNode[] = [
  { id: 'com-1', name: 'Community Beacon #140', type: 'community', x: 24, y: 28, distanceMeters: 9, batteryPercent: 84, isActive: true, isCompliant: true, details: 'Pocket RFC-9402 beacon actively shielding radius.' },
  { id: 'com-2', name: 'Community Beacon #281', type: 'community', x: 76, y: 66, distanceMeters: 11, batteryPercent: 71, isActive: true, isCompliant: true, details: 'Storefront doorway safe-zone beacon.' },
  { id: 'cam-1', name: 'Street Dome CCTV #09', type: 'camera', x: 30, y: 36, distanceMeters: 8, batteryPercent: 100, isActive: true, isCompliant: true, details: 'Redacting faces automatically inside beacon envelope.' },
  { id: 'cam-2', name: 'Retail AI Facerec Rig', type: 'camera', x: 72, y: 24, distanceMeters: 18, batteryPercent: 100, isActive: true, isCompliant: false, details: 'Unregulated scanner outside active beacon perimeter.' },
  { id: 'drone-1', name: 'Traffic Camera Drone', type: 'drone', x: 84, y: 42, distanceMeters: 21, batteryPercent: 68, isActive: true, isCompliant: false, details: 'Overhead optical scanner tracking crowd density.' },
];

export default function TacticalSignalRadar({
  variant = 'beacon',
  state,
  onChange,
  onAddLog,
}: TacticalSignalRadarProps) {
  const [nodes, setNodes] = useState<RadarNode[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDrifting, setIsDrifting] = useState(true);
  const [placementMode, setPlacementMode] = useState<'none' | 'beacon' | 'threat'>('none');
  const [filterType, setFilterType] = useState<'all' | 'community' | 'threat'>('all');
  const [pingPos, setPingPos] = useState<{ x: number; y: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'locked' | 'simulated'>(
    state.gpsLockState === 'locked' ? 'locked' : 'simulated'
  );
  const [coords, setCoords] = useState({
    lat: state.gpsLatitude || 37.7749,
    lng: state.gpsLongitude || -122.4194,
    accuracy: state.gpsAccuracyMeters || 4.0,
  });

  // Initialize radar nodes from entities (beacon) or sector defaults (threat_map)
  useEffect(() => {
    if (variant === 'threat_map') {
      setNodes((prev) => (prev.length ? prev : DEFAULT_THREAT_NODES));
      return;
    }
    const entities = state.registeredEntities || [];
    setNodes(
      entities.map((ent, idx) => {
        const angle = (idx * Math.PI * 2) / Math.max(entities.length, 1) + 0.6;
        const dist = 5 + ((idx * 3.2) % 14);
        const radiusPct = Math.min(40, (dist / 25) * 40);
        return {
          id: ent.id,
          name: ent.name,
          type: ent.type,
          x: 50 + Math.cos(angle) * radiusPct,
          y: 50 + Math.sin(angle) * radiusPct,
          distanceMeters: Number(dist.toFixed(1)),
          batteryPercent: ent.batteryPercent,
          isActive: ent.isActive,
          isCompliant: ent.isActive && state.isBroadcasting && dist <= (state.rangeMeters || 12),
        };
      })
    );
  }, [variant, state.registeredEntities, state.isBroadcasting, state.rangeMeters]);

  // Subtle ambient drift when active
  useEffect(() => {
    if (!isDrifting) return;
    const timer = window.setInterval(() => {
      setNodes((prev) =>
        prev.map((n) => {
          if (!n.isActive) return n;
          const nx = Math.max(10, Math.min(90, n.x + (Math.random() - 0.5) * 1.4));
          const ny = Math.max(10, Math.min(90, n.y + (Math.random() - 0.5) * 1.4));
          const dist = Number(((Math.hypot(nx - 50, ny - 50) / 42) * 25).toFixed(1));
          const compliant =
            n.type === 'community' ||
            (state.isBroadcasting && dist <= (state.rangeMeters || 12));
          return { ...n, x: nx, y: ny, distanceMeters: dist, isCompliant: compliant };
        })
      );
    }, 900);
    return () => window.clearInterval(timer);
  }, [isDrifting, state.isBroadcasting, state.rangeMeters]);

  const handleResyncGps = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next = {
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
            accuracy: Math.round(pos.coords.accuracy || 5),
          };
          setCoords(next);
          setGpsStatus('locked');
          onChange({ ...state, gpsLatitude: next.lat, gpsLongitude: next.lng, gpsAccuracyMeters: next.accuracy, gpsLockState: 'locked' });
          onAddLog?.({
            deviceModel: 'PHONE_GPS_GNSS',
            action: 'discovered',
            shieldApplied: `GPS_LOCK: ${next.lat}°, ${next.lng}°`,
            distance: next.accuracy,
            rotatedId: 'GNSS_RECAL',
          });
        },
        () => {
          setGpsStatus('simulated');
          onAddLog?.({
            deviceModel: 'PHONE_GPS_FALLBACK',
            action: 'discovered',
            shieldApplied: 'GPS_FALLBACK_SECTOR_ACTIVE',
            distance: 4,
            rotatedId: 'GPS_FALLBACK',
          });
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    setPingPos({ x: xPct, y: yPct });
    window.setTimeout(() => setPingPos(null), 700);

    if (variant === 'threat_map' && placementMode !== 'none') {
      const dist = Number(((Math.hypot(xPct - 50, yPct - 50) / 42) * 25).toFixed(1));
      const newNode: RadarNode = {
        id: `${placementMode}-${Date.now()}`,
        name: placementMode === 'beacon' ? `Community Beacon #${nodes.length + 1}` : `Reported Scanner #${nodes.length + 1}`,
        type: placementMode === 'beacon' ? 'community' : 'camera',
        x: xPct,
        y: yPct,
        distanceMeters: dist,
        batteryPercent: 95,
        isActive: true,
        isCompliant: placementMode === 'beacon' || (state.isBroadcasting && dist <= (state.rangeMeters || 12)),
        details: placementMode === 'beacon' ? 'User-placed community shield beacon.' : 'Flagged unconsented camera node.',
      };
      setNodes((prev) => [...prev, newNode]);
      setSelectedId(newNode.id);
      setPlacementMode('none');
      onAddLog?.({
        deviceModel: 'THREAT_MAP_RADAR',
        action: placementMode === 'beacon' ? 'censored' : 'discovered',
        shieldApplied: placementMode === 'beacon' ? 'PLACED_COMMUNITY_BEACON' : 'FLAGGED_CAMERA_NODE',
        distance: Math.round(dist),
        rotatedId: newNode.id.slice(0, 12),
      });
    }
  };

  const visibleNodes = nodes.filter((n) => {
    if (filterType === 'all') return true;
    if (filterType === 'community') return n.type === 'community';
    return n.type !== 'community';
  });

  const selectedNode = nodes.find((n) => n.id === selectedId) || null;
  const shieldRadiusPct = Math.min(44, Math.max(10, ((state.rangeMeters || 12) / 50) * 44));
  const compliantCount = nodes.filter((n) => n.isCompliant).length;
  const healthPct = Math.round((compliantCount / Math.max(nodes.length, 1)) * 100);

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-extrabold text-white tracking-wider font-mono uppercase">
            {variant === 'threat_map' ? 'Sector Threat & Beacon Map' : 'Real-Time Spatial RF Radar'}
          </span>
          <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${gpsStatus === 'locked' ? 'bg-emerald-950 text-emerald-400 border-emerald-700' : 'bg-cyan-950 text-cyan-300 border-cyan-800'}`}>
            {gpsStatus === 'locked' ? 'GNSS LOCK' : 'SECTOR SIM'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleResyncGps}
            className="px-2.5 py-1 rounded-lg bg-cyan-950/70 border border-cyan-500/30 text-cyan-300 text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer"
          >
            <Locate className="w-3 h-3" /> Sync GPS
          </button>
          <button
            type="button"
            onClick={() => setIsDrifting((d) => !d)}
            className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 text-[10px] font-mono flex items-center gap-1 cursor-pointer"
          >
            <Sliders className="w-3 h-3" /> {isDrifting ? 'Live Drift' : 'Paused'}
          </button>
          {variant === 'beacon' && (
            <button
              type="button"
              onClick={() => onChange({ ...state, showSignalMap: false })}
              aria-label="Close Spatial Signal Radar"
              className="text-slate-400 hover:text-rose-400 text-xs font-bold font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* SVG Radar Viewport */}
        <div className="lg:col-span-8 p-4 space-y-3">
          {variant === 'threat_map' && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
              <div className="flex items-center gap-1.5">
                {(['all', 'community', 'threat'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilterType(f)}
                    className={`px-2.5 py-1 rounded-lg border uppercase cursor-pointer ${
                      filterType === f
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-bold'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlacementMode(placementMode === 'beacon' ? 'none' : 'beacon')}
                  className={`px-2.5 py-1 rounded-lg border flex items-center gap-1 cursor-pointer ${
                    placementMode === 'beacon' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  <Plus className="w-3 h-3" /> Place Beacon
                </button>
                <button
                  type="button"
                  onClick={() => setPlacementMode(placementMode === 'threat' ? 'none' : 'threat')}
                  className={`px-2.5 py-1 rounded-lg border flex items-center gap-1 cursor-pointer ${
                    placementMode === 'threat' ? 'bg-rose-500/20 border-rose-400 text-rose-300' : 'bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3" /> Report Threat
                </button>
              </div>
            </div>
          )}

          <div className="relative w-full h-72 sm:h-80 bg-slate-950 rounded-xl border border-slate-900 overflow-hidden">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="xMidYMid meet"
              onClick={handleCanvasClick}
              className={`w-full h-full ${placementMode !== 'none' ? 'cursor-crosshair' : 'cursor-pointer'}`}
            >
              {/* Concentric Range Rings */}
              {[15, 28, 42].map((r) => (
                <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#1e293b" strokeWidth="0.35" strokeDasharray="1.5 1.5" />
              ))}
              <line x1="50" y1="4" x2="50" y2="96" stroke="#0f172a" strokeWidth="0.3" />
              <line x1="4" y1="50" x2="96" y2="50" stroke="#0f172a" strokeWidth="0.3" />

              {/* Active Shield Envelope */}
              {state.isBroadcasting && (
                <circle
                  cx="50"
                  cy="50"
                  r={shieldRadiusPct}
                  fill="rgba(16,185,129,0.08)"
                  stroke="#34d399"
                  strokeWidth="0.55"
                />
              )}

              {/* Click Sonar Ping */}
              {pingPos && (
                <circle cx={pingPos.x} cy={pingPos.y} r="6" fill="none" stroke="#22d3ee" strokeWidth="0.6" />
              )}

              {/* Nodes */}
              {visibleNodes.map((node) => {
                const isSelected = node.id === selectedId;
                const fill = !node.isActive
                  ? '#475569'
                  : node.isCompliant
                  ? '#34d399'
                  : '#f43f5e';
                return (
                  <g
                    key={node.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(node.id);
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={isSelected ? 3.4 : 2.3}
                      fill={fill}
                      stroke={isSelected ? '#ffffff' : '#020617'}
                      strokeWidth="0.6"
                    />
                    <text
                      x={node.x}
                      y={node.y - 3.6}
                      textAnchor="middle"
                      fill="#cbd5e1"
                      fontSize="2.7"
                      fontFamily="monospace"
                    >
                      {node.name.slice(0, 14)}
                    </text>
                  </g>
                );
              })}

              {/* Center User Beacon */}
              <circle cx="50" cy="50" r="3" fill={state.isBroadcasting ? '#10b981' : '#64748b'} stroke="#ecfdf5" strokeWidth="0.6" />
              <text x="50" y="56.5" textAnchor="middle" fill="#6ee7b7" fontSize="2.8" fontFamily="monospace" fontWeight="bold">
                YOU ({state.rangeMeters || 12}m)
              </text>
            </svg>

            <div className="absolute top-2.5 right-2.5 bg-slate-950/90 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[10px] font-mono text-slate-300 space-y-0.5 pointer-events-none">
              <div className="flex items-center gap-1 text-cyan-300 font-bold">
                <Navigation className="w-3 h-3" /> {coords.lat}°, {coords.lng}°
              </div>
              <div className="text-slate-400">±{coords.accuracy}m &bull; Radius {state.rangeMeters || 12}m</div>
            </div>
          </div>
        </div>

        {/* Right Telemetry & Inspector */}
        <div className="lg:col-span-4 p-4 bg-slate-900/20 border-t lg:border-t-0 lg:border-l border-slate-900 flex flex-col justify-between space-y-4 text-left">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-emerald-400" /> Node Inspector
              </span>
              {selectedNode && (
                <button type="button" onClick={() => setSelectedId(null)} className="text-slate-500 hover:text-white cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {selectedNode ? (
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs font-mono">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <Shield className={`w-3.5 h-3.5 ${selectedNode.isCompliant ? 'text-emerald-400' : 'text-rose-400'}`} />
                  <span className="truncate">{selectedNode.name}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400 pt-1">
                  <div>Distance: <strong className="text-white">{selectedNode.distanceMeters}m</strong></div>
                  <div>Battery: <strong className="text-white">{selectedNode.batteryPercent}%</strong></div>
                  <div>Status: <strong className={selectedNode.isCompliant ? 'text-emerald-400' : 'text-rose-400'}>{selectedNode.isCompliant ? 'SHIELDED' : 'EXPOSED'}</strong></div>
                  <div>Type: <strong className="text-slate-200">{selectedNode.type}</strong></div>
                </div>
                {selectedNode.details && <p className="text-[10px] font-sans text-slate-400 pt-1">{selectedNode.details}</p>}
              </div>
            ) : (
              <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl text-center space-y-1.5">
                <Compass className="w-6 h-6 text-slate-600 mx-auto" />
                <p className="text-[11px] text-slate-400">Tap any radar dot to inspect distance, power, and shield compliance.</p>
              </div>
            )}
          </div>

          <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Sector Coverage</span>
              <span className="text-emerald-400 font-bold">{healthPct}% Shielded</span>
            </div>
            <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-400 transition-all" style={{ width: `${healthPct}%` }} />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
              <span>{nodes.length} tracked nodes</span>
              <span>{compliantCount} compliant</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
