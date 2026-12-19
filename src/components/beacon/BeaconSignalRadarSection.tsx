import { Bluetooth, Clock, Radio, RefreshCw, ShieldAlert } from 'lucide-react';
import React, { useState } from 'react';
import { DetectionLog, CitizenState, RegisteredEntity } from '../../types';

interface BeaconSignalRadarSectionProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  timeLeft: number;
  uuidTimeLeft: number;
  signalNoise: Record<string, number>;
  activeEntities: RegisteredEntity[];
}

export const BeaconSignalRadarSection: React.FC<BeaconSignalRadarSectionProps> = ({
  state,
  onChange,
  onAddLog,
  timeLeft,
  uuidTimeLeft,
  signalNoise,
  activeEntities,
}) => {
  const [isDraggingRange, setIsDraggingRange] = useState(false);
  const [customRadarNodes, setCustomRadarNodes] = useState<
    { id: string; name: string; type: 'beacon' | 'threat'; distance: number; angle: number; x: number; y: number }[]
  >([]);

  const handleSvgInteraction = (
    e: React.MouseEvent<SVGSVGElement> | React.TouchEvent<SVGSVGElement>,
    isStart = false
  ) => {
    const svg = e.currentTarget.closest('svg');
    if (!svg) return;

    const rect = svg.getBoundingClientRect();
    const isTouch = 'touches' in e && e.touches.length > 0;
    const clientX = isTouch ? e.touches[0].clientX : (e as React.MouseEvent<SVGSVGElement>).clientX;
    const clientY = isTouch ? e.touches[0].clientY : (e as React.MouseEvent<SVGSVGElement>).clientY;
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

  if (!state.isBroadcasting) return null;

  return (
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
  );
};
