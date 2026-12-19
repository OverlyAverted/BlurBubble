import { Radio,RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import React,{ useState } from 'react';
import { CitizenState } from '../../types';

interface BeaconAudioMapTabProps {
  state: CitizenState;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

export const BeaconAudioMapTab: React.FC<BeaconAudioMapTabProps> = ({
  state,
  playLocalSoundTest,
}) => {
  // Acoustic Map & Heat States
  const [acousticLocation, setAcousticLocation] = useState<'dining' | 'classroom' | 'city_square' | 'cafe_inside'>('dining');
  const [acousticInterference, setAcousticInterference] = useState<'none' | 'wind' | 'wall' | 'ac_hum'>('none');
  const [acousticPinging, setAcousticPinging] = useState(false);
  const [acousticMapFrequency, setAcousticMapFrequency] = useState<number>(23.2);
  const [acousticLogs, setAcousticLogs] = useState<string[]>([
    'System Initialized: Acoustic Propagation Scanner active.',
    'Beacon Mode: Active Vocal Scrambler on channel A.',
  ]);
  const [selectedAcousticThreat, setSelectedAcousticThreat] = useState<string | null>(null);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
    <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-4">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-slate-900 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-emerald-400 font-semibold text-sm font-mono">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            Acoustic Mapping &amp; Saturation Heatmap
          </div>
          <p className="text-xs text-slate-400 leading-relaxed font-sans max-w-3xl">
            Visualize localized acoustic blind spots, sound shadow zones, and saturation coverage circles of your ultrasonic shielding. See how walls, ambient wind, and heavy background noises limit high-frequency deflection boundaries.
          </p>
        </div>
        <div className="pt-1 text-[10px] text-slate-500 font-sans flex flex-wrap gap-2">
          <span className="text-emerald-400 font-semibold">✓ OSHA Safety Compliant</span>
          <span>•</span>
          <span className="text-emerald-400 font-semibold">✓ Ultrasonic Decibel Saturation</span>
        </div>
      </div>

      {(() => {
        const locData: Record<
          string,
          {
            name: string;
            baseCoverage: number;
            desc: string;
            noiseDb: number;
            threats: Array<{ id: string; name: string; distance: number; angle: number; x: number; y: number; status: string; label: string }>;
            blindSectors: string[];
          }
        > = {
          dining: {
            name: 'Family Dining Room',
            baseCoverage: 94,
            desc: 'Quiet indoor room with wooden partitions and minimal background hum.',
            noiseDb: 32,
            threats: [
              { id: 'm1', name: 'Smart Speaker Mic', distance: 3.2, angle: 45, x: 26, y: -26, status: 'scrambled', label: 'SILENCED' },
              { id: 'm2', name: 'Smartphone Mic (Dad)', distance: 1.8, angle: 210, x: -16, y: 18, status: 'scrambled', label: 'SILENCED' },
            ],
            blindSectors: [],
          },
          classroom: {
            name: 'University Lecture Hall',
            baseCoverage: 76,
            desc: 'Large echoing lecture theater. Solid brick columns deflect high-frequency ultrasonic waves.',
            noiseDb: 48,
            threats: [
              { id: 'm3', name: 'Podium Boundary Mic', distance: 6.8, angle: 120, x: -38, y: -18, status: 'scrambled', label: 'SILENCED' },
              { id: 'm4', name: 'Student iPad Mic', distance: 4.5, angle: 300, x: 28, y: 32, status: 'weak', label: 'PARTIAL BLOCK' },
              { id: 'm5', name: 'CCTV Audio Feed', distance: 11.2, angle: 10, x: 44, y: -42, status: 'unshielded', label: 'UNSHIELDED' },
            ],
            blindSectors: ['North-East Column Pillar Shadow'],
          },
          city_square: {
            name: 'Urban Public Square',
            baseCoverage: 58,
            desc: 'Open air environment with continuous street traffic rumble and wind dissipation.',
            noiseDb: 72,
            threats: [
              { id: 'm6', name: 'Traffic Surveillance Mic', distance: 9.4, angle: 80, x: 36, y: -12, status: 'weak', label: 'PARTIAL BLOCK' },
              { id: 'm7', name: 'Stranger Smartphone', distance: 2.5, angle: 190, x: -20, y: 8, status: 'scrambled', label: 'SILENCED' },
              { id: 'm8', name: 'News Crew Shotgun Mic', distance: 8.1, angle: 330, x: 38, y: 26, status: 'unshielded', label: 'UNSHIELDED' },
            ],
            blindSectors: ['Open Space Dissipation Gaps'],
          },
          cafe_inside: {
            name: 'Busy Corner Cafe',
            baseCoverage: 83,
            desc: 'Moderate busy indoor chatter and background acoustic hum. Large storefront glass sheets reflect waves.',
            noiseDb: 58,
            threats: [
              { id: 'm9', name: 'POS Register Mic', distance: 4.1, angle: 135, x: -26, y: -26, status: 'scrambled', label: 'SILENCED' },
              { id: 'm10', name: 'Laptop Mic (Table 4)', distance: 3.0, angle: 260, x: -8, y: 30, status: 'scrambled', label: 'SILENCED' },
            ],
            blindSectors: ['Espresso Compressor shadow'],
          },
        };

        const currentLoc = locData[acousticLocation] || locData.dining;
        let activeCoverage = currentLoc.baseCoverage;
        let activeRange = state.rangeMeters || 12;
        let activeNoise = currentLoc.noiseDb;
        const activeBlindSpots = [...currentLoc.blindSectors];

        if (acousticInterference === 'wind') {
          activeCoverage = Math.max(30, Math.round(activeCoverage * 0.72));
          activeRange = Math.max(2, Math.round(activeRange * 0.7));
          activeNoise += 18;
          activeBlindSpots.push('Acoustic Wind Shear Dissipation (All Sectors)');
        } else if (acousticInterference === 'wall') {
          activeCoverage = Math.max(30, Math.round(activeCoverage * 0.65));
          activeRange = Math.max(2, Math.round(activeRange * 0.85));
          activeBlindSpots.push('Concrete Structural Pillar Shadow (East / Right Sector)');
        } else if (acousticInterference === 'ac_hum') {
          activeCoverage = Math.max(30, Math.round(activeCoverage * 0.84));
          activeNoise += 24;
          activeBlindSpots.push('Low Frequency Compressor Masking (Omnidirectional)');
        }

        return (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl space-y-1">
                <span className="text-[9px] text-slate-500 font-sans uppercase block font-semibold">Acoustic Saturation</span>
                <span className="text-lg font-bold font-mono text-emerald-400 flex items-center gap-1">
                  {state.isBroadcasting ? `${activeCoverage}%` : '0%'}
                  {state.isBroadcasting && <span className="text-[10px] text-slate-500 font-sans font-normal">coverage</span>}
                </span>
              </div>

              <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl space-y-1">
                <span className="text-[9px] text-slate-500 font-sans uppercase block font-semibold">Effective Shield Range</span>
                <span className="text-lg font-bold font-mono text-white">
                  {state.isBroadcasting ? `${activeRange} Meters` : '0 M (STANDBY)'}
                </span>
              </div>

              <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl space-y-1">
                <span className="text-[9px] text-slate-500 font-sans uppercase block font-semibold">Ambient Noise Floor</span>
                <span className="text-lg font-bold font-mono text-blue-400">{activeNoise} dB SPL</span>
              </div>

              <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl space-y-1">
                <span className="text-[9px] text-slate-500 font-sans uppercase block font-semibold">Active Blind Spots</span>
                <span className={`text-lg font-bold font-mono ${activeBlindSpots.length > 0 ? 'text-amber-400 animate-pulse' : 'text-emerald-400'}`}>
                  {activeBlindSpots.length > 0 ? `${activeBlindSpots.length} Zones` : 'NONE (CLEARED)'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-slate-950 border border-slate-900 rounded-xl p-4 flex flex-col justify-between relative overflow-hidden min-h-[420px]">
                <div className="flex items-center justify-between z-10">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-white block uppercase tracking-wider font-mono">
                      Acoustic Propagation Grid: {currentLoc.name}
                    </span>
                    <span className="text-[10px] text-slate-500 block leading-tight">{currentLoc.desc}</span>
                  </div>

                  <span className="text-[9px] text-slate-500 font-mono uppercase bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
                    Interference: {acousticInterference.toUpperCase()}
                  </span>
                </div>

                <div className="flex-1 flex items-center justify-center relative overflow-hidden my-4 min-h-[260px]">
                  <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-25" />

                  {acousticPinging && (
                    <div
                      className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent_35%,rgba(16,185,129,0.18))] pointer-events-none animate-spin"
                      style={{ animationDuration: '3.5s' }}
                    />
                  )}

                  <div className="absolute inset-x-0 h-[1px] bg-slate-900/60" />
                  <div className="absolute inset-y-0 w-[1px] bg-slate-900/60" />

                  <div className="absolute w-[85%] aspect-square rounded-full border border-slate-900/30 flex items-center justify-center pointer-events-none">
                    <span className="absolute top-1 text-[7px] font-mono text-slate-700">-60dB</span>
                    <div className="absolute w-[66%] aspect-square rounded-full border border-slate-900/40 flex items-center justify-center">
                      <span className="absolute top-1 text-[7px] font-mono text-slate-700">-40dB</span>
                      <div className="absolute w-[33%] aspect-square rounded-full border border-slate-900/50 flex items-center justify-center">
                        <span className="absolute top-1 text-[7px] font-mono text-slate-700">-20dB</span>
                      </div>
                    </div>
                  </div>

                  <span className="absolute top-2 left-1/2 -translate-x-1/2 text-[8px] font-mono text-slate-700 font-bold">000°</span>
                  <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[8px] font-mono text-slate-700 font-bold">180°</span>
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[8px] font-mono text-slate-700 font-bold">270°</span>
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[8px] font-mono text-slate-700 font-bold">090°</span>

                  {state.isBroadcasting ? (
                    <div
                      className="absolute rounded-full bg-emerald-500/[0.04] border border-emerald-400/20 shadow-[0_0_30px_rgba(16,185,129,0.06)] animate-pulse flex items-center justify-center pointer-events-none"
                      style={{
                        width: `${Math.max(30, Math.min((activeRange / 15) * 85, 95))}%`,
                        height: `${Math.max(30, Math.min((activeRange / 15) * 85, 95))}%`,
                        transition: 'all 500ms ease-out',
                        clipPath:
                          acousticInterference === 'wall'
                            ? 'polygon(0% 0%, 55% 0%, 55% 40%, 45% 50%, 55% 60%, 55% 100%, 0% 100%)'
                            : 'none',
                      }}
                    >
                      <div className="absolute inset-0 rounded-full border border-emerald-500/10 animate-ping" style={{ animationDuration: '4s' }} />
                      <span className="text-[7.5px] font-mono font-bold text-emerald-500/35 uppercase tracking-widest text-center leading-tight">
                        SATURATED SHIELD:
                        <br />
                        {activeRange} METERS
                      </span>
                    </div>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-rose-950/5 border border-rose-900/10 z-10 pointer-events-none">
                      <span className="text-[9px] font-mono font-bold text-rose-500 uppercase tracking-wider bg-slate-950 border border-rose-500/35 px-2.5 py-1.5 rounded shadow-lg">
                        ⚠️ ACOUSTIC SHIELD STANDBY (NO SATURATION ACTIVE)
                      </span>
                    </div>
                  )}

                  {acousticInterference === 'wall' && (
                    <div className="absolute right-1/4 top-1/3 bottom-1/3 w-3.5 bg-rose-950/80 border border-rose-500/40 rounded flex items-center justify-center pointer-events-none z-10 shadow-lg">
                      <span className="text-[7px] font-mono text-rose-400 font-bold -rotate-90 whitespace-nowrap uppercase tracking-wider">
                        WALL BARRIER
                      </span>
                    </div>
                  )}

                  {acousticInterference === 'wall' && state.isBroadcasting && (
                    <div className="absolute right-[10%] top-[40%] text-center pointer-events-none z-10 animate-pulse">
                      <span className="text-[8px] font-mono font-bold text-rose-500 bg-slate-950 border border-rose-500/20 px-1.5 py-0.5 rounded shadow">
                        BLIND SPOT AREA
                      </span>
                      <span className="block text-[6.5px] text-slate-500 font-mono mt-0.5">100% WAVE BLOCKED</span>
                    </div>
                  )}

                  {acousticInterference === 'wind' && state.isBroadcasting && (
                    <div className="absolute inset-x-8 top-12 flex justify-between pointer-events-none text-slate-600 font-mono text-[7px] select-none">
                      <span className="animate-pulse">💨 WIND DISPERSION WAVE LOSS</span>
                      <span className="animate-pulse">💨 ATTA_DECAY: +14dB/m</span>
                    </div>
                  )}

                  <div className="relative z-20 flex flex-col items-center">
                    <span className="relative flex h-4 w-4">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-400 border border-white/25 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
                    </span>
                    <span className="text-[8px] font-mono text-white bg-slate-950 border border-slate-800 px-1.5 py-0.5 rounded mt-2 font-bold shadow-md whitespace-nowrap">
                      LOCAL NODE (BEACON)
                    </span>
                  </div>

                  {currentLoc.threats.map((threat) => {
                    const isRightSide = threat.x > 0;
                    const isWallBlocked = acousticInterference === 'wall' && isRightSide;
                    const isOutOfRange = threat.distance > activeRange;
                    const isScrambled = state.isBroadcasting && !isWallBlocked && !isOutOfRange;

                    return (
                      <div
                        key={threat.id}
                        id={`acoustic-threat-${threat.id}`}
                        onClick={() => setSelectedAcousticThreat(threat.id)}
                        className="absolute z-20 flex flex-col items-center cursor-pointer group transition-transform hover:scale-110"
                        style={{
                          left: `calc(50% + ${threat.x}%)`,
                          top: `calc(50% + ${threat.y}%)`,
                          transition: 'all 500ms ease-out',
                        }}
                      >
                        <svg className="absolute overflow-visible pointer-events-none w-px h-px origin-center">
                          <line
                            x1={0}
                            y1={0}
                            x2={-threat.x * 2.8}
                            y2={-threat.y * 2.8}
                            stroke={isScrambled ? '#10b981' : isWallBlocked ? '#ef4444' : '#f59e0b'}
                            strokeWidth={selectedAcousticThreat === threat.id ? '1.5' : '1'}
                            strokeDasharray={isScrambled ? '3 3' : '1 2'}
                            className="opacity-40"
                          />
                        </svg>

                        <span className="relative flex h-3.5 w-3.5">
                          {isScrambled ? (
                            <>
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-40" />
                              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border border-white/10 shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
                            </>
                          ) : isWallBlocked ? (
                            <>
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-60" />
                              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-500 border border-white/10 shadow-[0_0_8px_rgba(239,68,68,0.9)] animate-pulse" />
                            </>
                          ) : (
                            <>
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-50" />
                              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-500 border border-white/10 shadow-[0_0_8px_rgba(245,158,11,0.9)]" />
                            </>
                          )}
                        </span>

                        <div className="absolute left-4 -top-3 bg-slate-950/95 border border-slate-900 group-hover:border-slate-700 text-[8px] font-mono p-1 rounded whitespace-nowrap text-white shadow-xl pointer-events-none select-none z-30 transition-all">
                          <span className="font-semibold block">{threat.name}</span>
                          <span className="text-slate-500 block text-[6.5px]">
                            {threat.distance}m •{' '}
                            <span className={isScrambled ? 'text-emerald-400 font-bold' : isWallBlocked ? 'text-rose-400 font-bold animate-pulse' : 'text-amber-400 font-bold'}>
                              {isScrambled ? 'SILENCED' : isWallBlocked ? 'BLIND SPOT' : 'UNSHIELDED'}
                            </span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="bg-slate-900/40 border border-slate-900 p-2.5 rounded-lg z-10">
                  {selectedAcousticThreat ? (
                    (() => {
                      const target = currentLoc.threats.find((t) => t.id === selectedAcousticThreat);
                      if (!target) {
                        return <span className="text-[10px] text-slate-500 font-mono">Select a microphone blip on the grid to inspect details</span>;
                      }

                      const isRightSide = target.x > 0;
                      const isWallBlocked = acousticInterference === 'wall' && isRightSide;
                      const isOutOfRange = target.distance > activeRange;
                      const isScrambled = state.isBroadcasting && !isWallBlocked && !isOutOfRange;

                      return (
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                          <div className="space-y-1">
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">Target Microphone Inspector</span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-white font-bold">{target.name}</span>
                              <span className="text-slate-500 font-mono">
                                ({target.distance}m range, angle {target.angle}°)
                              </span>
                            </div>
                            <p className="text-[10.5px] text-slate-400">
                              {isScrambled
                                ? '✅ Successfully scrambled by active ultrasonic emitter carrier. Capture is 100% white-noise blanked.'
                                : isWallBlocked
                                ? '🚨 BLIND SPOT: Concrete pillar completely blocks high-frequency watermarking and jamming signals in this direction. Wearer is vulnerable!'
                                : '⚠️ UNSHIELDED: Device is either out of signal range, or the acoustic broadcast shield is currently in standby mode.'}
                            </p>
                          </div>

                          <div className="shrink-0 flex gap-2">
                            <button
                              id="inspect-close-btn"
                              type="button"
                              onClick={() => setSelectedAcousticThreat(null)}
                              className="text-[9px] font-bold uppercase text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-950 border border-slate-850 hover:border-slate-700 transition"
                            >
                              Clear Inspector
                            </button>
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                      <span>💡 Select any interactive node (circle) on the grid to inspect wave attenuation.</span>
                      <span>Active Range: {activeRange}M</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-3">
                  <span className="text-xs font-bold text-white block">1. Select Acoustic Scenario</span>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { id: 'dining', label: '☕ Dining Room', key: 'dining' },
                      { id: 'classroom', label: '🏫 Lecture Hall', key: 'classroom' },
                      { id: 'city_square', label: '🏙️ Public Square', key: 'city_square' },
                      { id: 'cafe_inside', label: '🥤 Corner Cafe', key: 'cafe_inside' },
                    ] as const).map((item) => (
                      <button
                        id={`acoustic-loc-btn-${item.id}`}
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setAcousticLocation(item.key);
                          setSelectedAcousticThreat(null);
                          playLocalSoundTest('tactical_click', 50);
                          setAcousticLogs((prev) => [
                            `[LOCATION SWAP] Changed scan target to: ${locData[item.key].name}`,
                            `[DIAGNOSTIC] Noise floor reset to: ${locData[item.key].noiseDb} dB SPL. Base coverage capacity: ${locData[item.key].baseCoverage}%`,
                            ...prev,
                          ]);
                        }}
                        className={`text-[10px] font-bold py-2 px-3 rounded-lg border transition-all text-left ${
                          acousticLocation === item.key
                            ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-400'
                            : 'bg-slate-900/30 border-slate-850 text-slate-400 hover:text-white hover:bg-slate-900/60'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-white block">2. Inject Environmental Interference</span>
                    <span className="text-[10px] text-slate-500 block">See how different variables generate sound shadow blind spots</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { id: 'none', label: '✅ No Barriers', desc: 'Optimal line of sight' },
                      { id: 'wind', label: '💨 High Wind', desc: 'Severe signal dissipation' },
                      { id: 'wall', label: '🧱 Concrete Pillar', desc: 'Symmetric shadow blocks' },
                      { id: 'ac_hum', label: '❄️ AC Comp Hum', desc: 'Acoustic background hum' },
                    ] as const).map((item) => (
                      <button
                        id={`acoustic-interf-btn-${item.id}`}
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setAcousticInterference(item.id);
                          setSelectedAcousticThreat(null);
                          playLocalSoundTest('sonar_chime', 60);

                          let logMsg = '';
                          if (item.id === 'none') {
                            logMsg = '[CLEARED] Environmental factors cleared. Standard line-of-sight propagation restored.';
                          } else if (item.id === 'wind') {
                            logMsg = '[INJECT] Wind factor active. Attenuation penalty applied: -14dB/meter wave shear decay.';
                          } else if (item.id === 'wall') {
                            logMsg = '[INJECT] Concrete structural barrier detected. High frequency waves deflected. 100% blind spot in East Sector.';
                          } else {
                            logMsg = '[INJECT] Active AC hum compressor active. Saturated masking floor increased. SNR threshold margin narrowed.';
                          }

                          setAcousticLogs((prev) => [logMsg, ...prev]);
                        }}
                        className={`text-[10px] py-1.5 px-2.5 rounded-lg border transition-all text-left flex flex-col justify-between h-14 ${
                          acousticInterference === item.id
                            ? 'bg-amber-500/10 border-amber-500/35 text-amber-400'
                            : 'bg-slate-900/30 border-slate-850 text-slate-400 hover:text-white hover:bg-slate-900/60'
                        }`}
                      >
                        <span className="font-bold">{item.label}</span>
                        <span className="text-[8.5px] text-slate-500 font-sans block">{item.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-4">
                  <span className="text-xs font-bold text-white block">3. Ultrasonic Emitter Calibration</span>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-500 uppercase">Acoustic Carrier Frequency</span>
                      <span className="text-emerald-400 font-bold">{acousticMapFrequency.toFixed(1)} kHz (Inaudible)</span>
                    </div>
                    <input
                      id="acoustic-carrier-slider"
                      type="range"
                      min="20.0"
                      max="26.0"
                      step="0.2"
                      value={acousticMapFrequency}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setAcousticMapFrequency(val);
                        if (Math.random() < 0.3) {
                          setAcousticLogs((prev) => [
                            `[CALIBRATE] Adjusting ultrasonic oscillator carrier to: ${val.toFixed(1)} kHz (Operating margin)`,
                            ...prev,
                          ]);
                        }
                      }}
                      className="w-full h-1 bg-slate-900 border border-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                    />
                    <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                      <span>20.0 kHz (OSHA Bound)</span>
                      <span>26.0 kHz (Max transducer)</span>
                    </div>
                  </div>

                  <button
                    id="trigger-acoustic-calib-btn"
                    type="button"
                    disabled={acousticPinging}
                    onClick={() => {
                      setAcousticPinging(true);
                      playLocalSoundTest('sonar_chime', 85);
                      setAcousticLogs((prev) => [
                        `[CALIBRATION] Initiating multi-sector ultrasonic wave sweep...`,
                        `[CALIBRATION] Acoustic echoing envelope measured. Processing deflection coefficients...`,
                        ...prev,
                      ]);

                      setTimeout(() => {
                        setAcousticPinging(false);
                        setAcousticLogs((prev) => [
                          `[CALIBRATION SUCCESS] Refusal boundary calibrated: range matches safe bounds. Saturated output optimized!`,
                          ...prev,
                        ]);
                      }, 2500);
                    }}
                    className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-bold py-2 rounded-lg text-xs transition flex items-center justify-center gap-1.5"
                  >
                    {acousticPinging ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Sweeping Acoustic Spectrum...
                      </>
                    ) : (
                      <>
                        <span>🗺️</span>
                        Sweep &amp; Calibrate Acoustic Grid
                      </>
                    )}
                  </button>
                </div>

                <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-slate-500 uppercase font-semibold">Active Acoustic Telemetry Logs</span>
                    <button
                      id="clear-acoustic-logs-btn"
                      type="button"
                      onClick={() => setAcousticLogs([])}
                      className="text-slate-500 hover:text-white transition-colors uppercase text-[9px] bg-slate-900 border border-slate-850 px-1.5 py-0.5 rounded"
                    >
                      Clear Console
                    </button>
                  </div>

                  <div className="h-32 bg-black/60 p-3 rounded-lg border border-slate-900 font-mono text-[9.5px] overflow-y-auto space-y-1 scrollbar-thin">
                    {acousticLogs.length > 0 ? (
                      acousticLogs.map((log, idx) => (
                        <div
                          key={idx}
                          className={`leading-relaxed ${
                            log.includes('INJECT') || log.includes('BLIND')
                              ? 'text-amber-400 font-semibold'
                              : log.includes('SWAP') || log.includes('SUCCESS')
                              ? 'text-emerald-400'
                              : 'text-slate-300'
                          }`}
                        >
                          <span className="text-slate-600 mr-1.5">
                            [{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}]
                          </span>
                          {log}
                        </div>
                      ))
                    ) : (
                      <span className="text-slate-600 block text-center pt-8">
                        Console empty. Trigger a sweep or adjust parameters to view telemetry logs.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        );
      })()}
    </div>
  </motion.div>
  );
};

export default BeaconAudioMapTab;
