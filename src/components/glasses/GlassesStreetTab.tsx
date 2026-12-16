import React, { Suspense, lazy } from 'react';
import { motion } from 'motion/react';
import { Activity, Cpu, EyeOff, Lock, Radio, Scan, ShieldAlert, Sliders, Smile, Sparkles, Zap } from 'lucide-react';
import { CitizenState, Pedestrian, PrivacyLevel } from '../../types';

const GpuShaderCore = lazy(() => import('../GpuShaderCore'));

export interface GlassesStreetViewportProps {
  lidarModeActive: boolean;
  rfInterference: number;
  sandboxShowBackgroundGrid: boolean;
  sandboxShowSkyline: boolean;
  sandboxShowSidewalk: boolean;
  sandboxShowGlow: boolean;
  sandboxShowMesh: boolean;
  sandboxShow3DBoundingCage: boolean;
  sandboxShowBlur: boolean;
  sandboxShowTargetBrackets: boolean;
  sandboxShowLabels: boolean;
  sandboxAutoOscillateHead: boolean;
  sandboxHeadYaw: number;
  sandboxHeadPitch: number;
  activePedestriansList: Pedestrian[];
  selectedPedestrian: string | null;
  setSelectedPedestrian: React.Dispatch<React.SetStateAction<string | null>>;
  citizenState: CitizenState;
  whitelistRegistry: string[];
}

export const GlassesStreetViewport: React.FC<GlassesStreetViewportProps> = ({
  lidarModeActive,
  rfInterference,
  sandboxShowBackgroundGrid,
  sandboxShowSkyline,
  sandboxShowSidewalk,
  sandboxShowGlow,
  sandboxShowMesh,
  sandboxShow3DBoundingCage,
  sandboxShowBlur,
  sandboxShowTargetBrackets,
  sandboxShowLabels,
  sandboxAutoOscillateHead,
  sandboxHeadYaw,
  sandboxHeadPitch,
  activePedestriansList,
  selectedPedestrian,
  setSelectedPedestrian,
  citizenState,
  whitelistRegistry,
}) => {
  return (
    <div className="relative w-full aspect-video min-h-[260px] bg-slate-950 overflow-hidden">
      {lidarModeActive && (
        <div className="absolute inset-0 z-20 pointer-events-none bg-emerald-950/20 mix-blend-screen overflow-hidden flex flex-col justify-between p-3 font-mono border-2 border-emerald-500/80 animate-pulse">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(16,185,129,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.15)_1px,transparent_1px)] bg-[size:16px_16px] opacity-70" />
          <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(52,211,153,0.3)_10%,transparent_80%)]" />

          <div className="absolute top-4 left-4 space-y-1 text-emerald-400 text-[10px] uppercase font-bold tracking-widest drop-shadow-[0_0_4px_rgba(52,211,153,0.6)]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>[ ACTIVE LIDAR DEPTH RANGE ]</span>
            </div>
            <div>RANGE LIMIT: 45m SPATIAL RESOLUTION</div>
            <div>FREQUENCY: 940nm INFRARED PULSED</div>
          </div>

          <div className="absolute bottom-4 right-4 text-right space-y-0.5 text-emerald-400 text-[8px] drop-shadow-[0_0_4px_rgba(52,211,153,0.6)]">
            <div>REFRESH: 120 Hz</div>
            <div>LATENCY: 1.2 ms NPU_PASS</div>
            <div>DENSITY: 2.4 MILLION POINTS/SEC</div>
          </div>

          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <motion.div
              className="w-48 h-48 border-2 border-dashed border-emerald-400/60 rounded-full"
              animate={{ rotate: 360 }}
              transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
            />
            <motion.div
              className="w-24 h-24 border border-dotted border-emerald-300/40 rounded-full"
              animate={{ rotate: -360 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            />
          </div>
        </div>
      )}

      {rfInterference > 0 && (
        <div
          className="absolute inset-0 z-40 pointer-events-none overflow-hidden mix-blend-screen bg-slate-950/20 flex items-center justify-center font-mono"
          style={{ opacity: rfInterference / 100 }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.15)_10%,transparent_90%)] bg-[size:3px_3px] opacity-80 animate-pulse" />
          <div className="absolute inset-y-0 w-full bg-[linear-gradient(rgba(255,255,255,0.08)_50%,transparent_50%)] bg-[size:100%_8px] opacity-70 animate-bounce" />
          <div
            className="absolute h-1 bg-white/40 w-full left-0 animate-ping"
            style={{ top: '42%', animationDuration: '0.15s' }}
          />
          <div className="px-3 py-1 bg-black/90 border border-amber-500/80 rounded text-amber-500 text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
            <span>[ ⚠️ SIGNAL INTERFERENCE DETECTED: {rfInterference}% ]</span>
          </div>
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
        {sandboxShowBackgroundGrid && (
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff,transparent_1px)] bg-[size:32px_32px] opacity-10" />
        )}
      </div>

      {sandboxShowBackgroundGrid && (
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-slate-900/10 border-t border-slate-800/40 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none transform origin-bottom perspective-1000 rotate-x-45" />
      )}

      {sandboxShowSkyline && (
        <div className="absolute bottom-1/3 inset-x-0 h-32 bg-gradient-to-t from-slate-950 to-transparent opacity-50 flex items-end justify-around px-8 border-b border-slate-800/30 pointer-events-none select-none overflow-hidden">
          <div className="w-20 h-24 bg-slate-900/60 border-t border-x border-slate-800/80 rounded-t-lg relative flex flex-wrap content-start gap-1 p-2">
            <div className="absolute -top-6 left-1/2 w-px h-6 bg-slate-800">
              <div className="w-1 h-1 bg-red-500 rounded-full -mt-0.5 -ml-0.5 animate-pulse" />
            </div>
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="w-1.5 h-1 bg-slate-700/20 rounded-xs" />
            ))}
          </div>
          <div className="w-16 h-36 bg-slate-900/40 border-t border-x border-slate-800/60 rounded-t-lg relative flex flex-wrap content-start gap-1 p-1">
            <div className="absolute -top-8 left-1/3 w-px h-8 bg-slate-700">
              <div className="w-1 h-1 bg-emerald-500 rounded-full -mt-0.5 -ml-0.5 animate-ping" />
            </div>
            {Array.from({ length: 16 }).map((_, i) => (
              <div key={i} className="w-2 h-1 bg-emerald-500/10 rounded-xs" />
            ))}
          </div>
          <div className="w-24 h-44 bg-slate-900/50 border-t border-x border-slate-800/80 rounded-t-xl relative flex flex-col justify-between p-2">
            <div className="absolute -top-12 left-1/2 w-px h-12 bg-emerald-500/30">
              <div className="w-1 h-1 bg-red-500 rounded-full -mt-0.5 -ml-0.5 animate-pulse" />
            </div>
            <div className="w-full h-1/2 border-b border-slate-800/40" />
            <div className="flex justify-between text-[6px] font-mono text-slate-700">
              <span>SYS_01</span>
              <span>MESH_09</span>
            </div>
          </div>
          <div className="w-12 h-28 bg-slate-900/35 border-t border-x border-slate-800/50 rounded-t-lg relative flex flex-wrap content-start gap-1.5 p-1">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="w-2 h-1 bg-slate-700/15 rounded-xs" />
            ))}
          </div>
          <div className="w-28 h-18 bg-slate-900/70 border-t border-x border-slate-800/80 rounded-t-md relative flex justify-center items-center">
            <div className="text-[7px] font-mono text-slate-600 select-none uppercase tracking-widest">[ BLURBUBBLE_HQ ]</div>
          </div>
        </div>
      )}

      {sandboxShowSidewalk && (
        <div className="absolute bottom-0 inset-x-0 h-1/3 bg-slate-950 border-t border-slate-800/60 overflow-hidden flex flex-col justify-between py-2 pointer-events-none select-none">
          <div className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent top-1/4 animate-pulse" />
          <div className="absolute inset-0 opacity-15 flex justify-center gap-6">
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                className="w-4 h-full bg-slate-700 transform"
                style={{
                  transform: `skewX(${(i - 4.5) * 6}deg) scaleY(1.5)`,
                  opacity: 0.15 + (1 - Math.abs(i - 4.5) / 5) * 0.3,
                }}
              />
            ))}
          </div>

          <div className="w-full text-center text-[8px] text-slate-500 font-mono tracking-widest uppercase flex items-center justify-center gap-2 relative z-10">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>SIMULATED CROSSWALK STAGE • ACTIVE COHERENCE MATRIX</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>

          <div className="flex justify-between items-center px-4 text-[7px] font-mono text-slate-600 relative z-10 border-t border-slate-900/60 pt-1">
            <span>LATENCY: 1.4ms</span>
            <span>BEACON REGISTRY: 4 NODE_OK</span>
            <span>BANDWIDTH: BLE ADV BROADCAST</span>
          </div>
        </div>
      )}

      {activePedestriansList.map((ped) => {
        const isSelected = selectedPedestrian === ped.id;
        const timeSec = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
        let headYaw = 0;
        let headPitch = 0;
        let headRoll = 0;

        if (sandboxAutoOscillateHead) {
          const baseDirYaw = ped.direction === 'right' ? 25 : -25;
          const sweep = Math.sin(timeSec * 1.5 + (ped.posX % 9)) * 30;
          headYaw = baseDirYaw + sweep;
          headPitch = Math.cos(timeSec * 3.0 + (ped.posX % 5)) * 6;
          headRoll = Math.sin(timeSec * 2.0 + (ped.posX % 3)) * 4;
        } else if (isSelected) {
          headYaw = sandboxHeadYaw;
          headPitch = sandboxHeadPitch;
        } else {
          headYaw = ped.direction === 'right' ? 25 : -25;
        }

        return (
          <motion.div
            key={ped.id}
            onClick={() => setSelectedPedestrian(ped.id)}
            style={{
              position: 'absolute',
              left: `${ped.posX}%`,
              top: `${ped.posY}%`,
            }}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{
              scale: isSelected ? 1.05 : 1,
              opacity: 1,
              y: [0, -4, 0],
              x: '-50%',
              translateY: '-50%',
            }}
            transition={{
              y: {
                repeat: Infinity,
                duration: 1.6 + (ped.id === 'citizen-alex' ? 0.2 : (ped.posX % 4) * 0.1),
                ease: 'easeInOut',
              },
              scale: { duration: 0.2 },
            }}
            className="cursor-pointer z-20 group"
          >
            <div className="relative flex flex-col items-center select-none font-sans">
              {sandboxShowGlow && (
                <div
                  className={`absolute inset-0 -m-4 bg-gradient-to-b rounded-full blur-xl opacity-20 pointer-events-none transition-all ${
                    ped.isChildTag
                      ? 'from-indigo-500/20 to-transparent'
                      : ped.isBroadcasting
                        ? 'from-emerald-500/20 to-transparent'
                        : 'from-slate-500/10 to-transparent'
                  }`}
                />
              )}

              {sandboxShowMesh && ped.isBroadcasting && !citizenState.overrideActive && (
                <div className="absolute -top-3 w-16 h-28 pointer-events-none z-30 animate-pulse" style={{ animationDuration: '4s' }}>
                  <svg className="w-full h-full text-emerald-400/80 drop-shadow-[0_0_2px_rgba(52,211,153,0.5)]" viewBox="0 0 60 100" fill="none">
                    <path
                      d="
                        M 30,12 L 20,24 L 30,32 Z 
                        M 30,12 L 40,24 L 30,32 Z 
                        M 20,24 L 12,38 L 22,46 L 30,32 Z 
                        M 40,24 L 48,38 L 38,46 L 30,32 Z 
                        M 22,46 L 30,52 L 38,46 L 30,32 Z 
                        M 12,38 L 10,64 L 20,68 L 22,46 Z 
                        M 48,38 L 50,64 L 40,68 L 38,46 Z 
                        M 20,68 L 30,82 L 40,68 L 30,52 Z 
                        M 20,68 L 16,98 M 40,68 L 44,98
                      "
                      stroke="currentColor"
                      strokeWidth="0.6"
                      className="opacity-70"
                    />
                    <circle cx="30" cy="12" r="1.5" fill="currentColor" />
                    <circle cx="30" cy="32" r="1" fill="currentColor" />
                    <circle cx="20" cy="24" r="1" fill="currentColor" />
                    <circle cx="40" cy="24" r="1" fill="currentColor" />
                    <circle cx="12" cy="38" r="1" fill="currentColor" />
                    <circle cx="48" cy="38" r="1" fill="currentColor" />
                    <circle cx="10" cy="64" r="1" fill="currentColor" className="animate-ping" style={{ animationDuration: '1.5s' }} />
                    <circle cx="50" cy="64" r="1" fill="currentColor" className="animate-ping" style={{ animationDuration: '1.5s' }} />
                    <circle cx="20" cy="68" r="1" fill="currentColor" />
                    <circle cx="40" cy="68" r="1" fill="currentColor" />
                    <line x1="30" x2="52" y1="32" y2="32" stroke="currentColor" strokeWidth="0.5" strokeDasharray="1 1" className="opacity-55" />
                    <text x="54" y="34" className="fill-emerald-300 font-mono text-[4px] font-bold">NODE_TRK</text>
                  </svg>
                </div>
              )}

              {sandboxShowMesh && citizenState.facialRecognitionOptOut && (ped.id === 'citizen-alex' || ped.isChildTag) && (
                <div className="absolute -top-10 bg-blue-500/90 text-slate-950 border border-blue-400 font-mono text-[7px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 shadow-lg animate-pulse whitespace-nowrap">
                  <Smile className="w-2.5 h-2.5" />
                  AI FACE MATCH 98%
                </div>
              )}

              {sandboxShow3DBoundingCage && (ped.isBroadcasting || (citizenState.targetedShieldingEnabled === false && ped.id !== 'citizen-alex')) && !citizenState.overrideActive && !whitelistRegistry.includes(ped.id) && (
                <div
                  className="absolute w-18 h-18 pointer-events-none z-30 transition-all duration-100 flex items-center justify-center"
                  style={{
                    transform: `perspective(180px) rotateY(${headYaw}deg) rotateX(${headPitch}deg) rotateZ(${headRoll}deg) translateZ(12px)`,
                    transformStyle: 'preserve-3d',
                  }}
                >
                  <div className={`absolute inset-0 border border-dashed rounded-lg transition-all ${isSelected ? 'border-emerald-400/80 bg-emerald-500/10' : 'border-emerald-500/30 bg-transparent'}`}>
                    <div className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-emerald-400" />
                    <div className="absolute top-0 right-0 w-2.5 h-2.5 border-t-2 border-r-2 border-emerald-400" />
                    <div className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b-2 border-l-2 border-emerald-400" />
                    <div className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-emerald-400" />
                  </div>
                </div>
              )}

              <div
                style={{
                  transform: `perspective(180px) rotateY(${headYaw}deg) rotateX(${headPitch}deg) rotateZ(${headRoll}deg)`,
                  transformStyle: 'preserve-3d',
                }}
                className={`w-14 h-14 rounded-full flex items-center justify-center relative overflow-hidden transition-all shadow-lg group-hover:shadow-[0_0_15px_rgba(52,211,153,0.15)] ${
                  ped.isChildTag
                    ? 'bg-slate-900 border-2 border-indigo-400'
                    : isSelected
                      ? 'bg-slate-900 border-2 border-emerald-400'
                      : 'bg-slate-900 border-2 border-slate-700'
                }`}
              >
                <span className="text-xs font-mono font-bold select-none text-slate-400 uppercase tracking-widest">
                  {ped.isChildTag ? '👶' : ped.avatarSeed.substring(0, 3)}
                </span>

                {citizenState.emergencyPrivacyActive && (ped.id === 'citizen-alex' || ped.isChildTag) ? (
                  <div className="absolute inset-0 w-full h-full rounded-full border-2 border-red-500 bg-red-950/95 flex flex-col items-center justify-center text-white z-10 animate-pulse">
                    <ShieldAlert className="w-5 h-5 text-red-500 animate-bounce" />
                    <span className="text-[5px] font-mono text-red-400 font-bold tracking-widest uppercase">HALT_CAM</span>
                  </div>
                ) : (
                  <>
                    {sandboxShowBlur && (ped.isBroadcasting || (citizenState.targetedShieldingEnabled === false && ped.id !== 'citizen-alex')) && !citizenState.overrideActive && !whitelistRegistry.includes(ped.id) && (
                      <div className="absolute inset-0 w-full h-full rounded-full transition-all z-10">
                        {(() => {
                          const activePrivacyLevel = ped.isBroadcasting ? ped.privacyLevel : 'strict_blur';
                          if (activePrivacyLevel === 'magic_removal') {
                            return (
                              <div className="w-full h-full rounded-full relative overflow-hidden bg-slate-950/90 flex flex-col items-center justify-center border border-emerald-500/40">
                                <div className="absolute inset-0 opacity-40 bg-[linear-gradient(45deg,#34d399_25%,transparent_25%),linear-gradient(-45deg,#34d399_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#34d399_75%),linear-gradient(-45deg,transparent_75%,#34d399_75%)] bg-[size:6px_6px] animate-pulse" />
                                <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/20 via-transparent to-emerald-500/10 animate-spin" style={{ animationDuration: '6s' }} />
                                <Sparkles className="w-5 h-5 text-emerald-400 relative z-10 animate-pulse" />
                                <span className="text-[5.5px] font-mono text-emerald-300 uppercase font-bold tracking-widest mt-0.5 relative z-10 bg-slate-950/80 px-1 py-0.2 rounded border border-emerald-500/20">LOCKED_MAGIC</span>
                              </div>
                            );
                          }
                          if (activePrivacyLevel === 'strict_blur') {
                            return (
                              <div
                                className="w-full h-full rounded-full bg-slate-950/40 border border-emerald-400/50 flex flex-col items-center justify-center shadow-[0_0_12px_rgba(52,211,153,0.25)] relative"
                                style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
                              >
                                <div className="absolute inset-1 border border-emerald-500/20 rounded-full animate-spin" style={{ animationDuration: '8s' }} />
                                <EyeOff className="w-4 h-4 text-emerald-400 animate-pulse relative z-10" />
                                <span className="text-[5.5px] font-mono text-emerald-300 uppercase font-bold tracking-widest mt-0.5 relative z-10 bg-slate-950/80 px-1 py-0.2 rounded border border-emerald-500/20">LOCKED_BLUR</span>
                              </div>
                            );
                          }
                          if (activePrivacyLevel === 'pixelate') {
                            return (
                              <div className="w-full h-full rounded-full bg-slate-950/85 border border-amber-500/40 flex flex-col items-center justify-center relative overflow-hidden">
                                <div className="absolute inset-0 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] bg-[size:4px_4px] opacity-40 animate-pulse" />
                                <Scan className="w-4 h-4 text-amber-400 animate-pulse relative z-10" />
                                <span className="text-[5.5px] font-mono text-amber-300 uppercase font-bold tracking-widest mt-0.5 relative z-10 bg-slate-950/80 px-1 py-0.2 rounded border border-amber-500/20">LOCKED_PXL</span>
                              </div>
                            );
                          }
                          if (activePrivacyLevel === 'emoji') {
                            return (
                              <div className="w-full h-full rounded-full bg-slate-950/95 border border-cyan-400/50 flex flex-col items-center justify-center">
                                <Smile className="w-5 h-5 text-cyan-400 animate-pulse" />
                                <span className="text-[6px] font-mono text-cyan-400 uppercase font-bold tracking-widest mt-0.5">MASKED</span>
                              </div>
                            );
                          }
                          if (activePrivacyLevel === 'black_bar') {
                            return (
                              <div className="w-full h-full rounded-full bg-slate-950/80 border border-red-500/40 flex flex-col items-center justify-center overflow-hidden">
                                <div className="w-full py-0.5 bg-black border-y border-red-500/60 flex items-center justify-center text-[7px] text-red-500 font-bold uppercase tracking-wider font-mono">
                                  REDACTED
                                </div>
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>
                    )}

                    {ped.isBroadcasting && citizenState.overrideActive && (
                      <div className="absolute inset-0 w-full h-full rounded-full border border-red-500/60 animate-pulse flex items-center justify-center bg-red-950/40 z-10">
                        <span className="text-[7px] text-red-400 uppercase tracking-wider font-bold font-mono">RAW_VFP</span>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div
                className={`w-8 h-12 border rounded-b-xl -mt-1 shadow-md relative overflow-hidden transition-all group-hover:border-slate-600 ${
                  ped.isChildTag
                    ? 'bg-gradient-to-b from-indigo-950 to-indigo-900/60 border-indigo-500/40'
                    : isSelected
                      ? 'bg-gradient-to-b from-slate-900 to-emerald-950/30 border-emerald-500/30'
                      : 'bg-gradient-to-b from-slate-900 to-slate-950 border-slate-800'
                }`}
              >
                <div className="absolute inset-x-0 h-0.5 bg-emerald-500/20 top-0 animate-bounce" style={{ animationDuration: '3s' }} />
                {ped.isChildTag && (
                  <div className="absolute inset-0 flex items-center justify-center text-[10px] drop-shadow-[0_0_2px_rgba(99,102,241,0.5)]">🎒</div>
                )}
                {ped.isBroadcasting && !citizenState.overrideActive && (
                  <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  </div>
                )}
              </div>

              {isSelected && sandboxShowTargetBrackets && (
                <div className="absolute -inset-5 border border-dashed border-emerald-500/50 rounded-xl animate-pulse pointer-events-none">
                  <div className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-emerald-400" />
                  <div className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-emerald-400" />
                  <div className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-emerald-400" />
                  <div className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-emerald-400" />
                  <div className="absolute -top-4 -left-6 bg-black/80 border border-slate-800 px-1 py-0.2 rounded text-[5px] text-emerald-400 font-mono scale-90">
                    TRK_X: {ped.posX.toFixed(1)}%
                  </div>
                  <div className="absolute -bottom-4 -right-6 bg-black/80 border border-slate-800 px-1 py-0.2 rounded text-[5px] text-emerald-400 font-mono scale-90">
                    TRK_Y: {ped.posY.toFixed(1)}%
                  </div>
                </div>
              )}

              {sandboxShowLabels && (
                <div
                  className={`mt-3 bg-slate-950/90 border rounded-full px-2.5 py-0.5 text-[8px] font-mono flex items-center gap-1.5 shadow-xl transition-all ${
                    isSelected ? 'border-emerald-500/50 text-emerald-300' : 'border-slate-850 text-slate-400 group-hover:border-slate-700'
                  }`}
                >
                  <span className={`w-1 h-1 rounded-full ${ped.isBroadcasting ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
                  <span className="text-slate-200 font-bold">{ped.isChildTag ? 'CHILD' : ped.name.split(' ')[0].toUpperCase()}</span>
                  <span className="text-slate-600">|</span>
                  <span className="font-semibold">{ped.signalStrength} dBm</span>
                  {whitelistRegistry.includes(ped.id) && (
                    <span className="text-[7px] text-cyan-400 font-bold px-1 bg-cyan-950/50 rounded-full">OK</span>
                  )}
                </div>
              )}

              {sandboxShowLabels && ped.isBroadcasting && ped.privacyLevel === 'none' && ped.socialProfile && (
                <div className="absolute bottom-20 w-44 bg-slate-900/95 border-2 border-emerald-400/80 rounded-xl p-3 shadow-2xl backdrop-blur-md pointer-events-auto transform transition duration-300">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="font-mono text-[10px] text-white font-bold tracking-tight">{ped.socialProfile.username}</span>
                  </div>
                  <p className="text-[9px] text-slate-300 font-sans leading-relaxed line-clamp-2">{ped.socialProfile.bio}</p>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {ped.socialProfile.interests.map((tag) => (
                      <span key={tag} className="text-[7px] bg-emerald-950/60 text-emerald-300 border border-emerald-900/50 px-1 py-0.1 rounded">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        );
      })}

      <div className="hidden sm:block absolute top-4 right-4 bg-slate-950/95 border border-slate-800 rounded-lg p-2.5 space-y-1 z-20 font-mono text-[9px] shadow-2xl max-w-[210px] pointer-events-none">
        <div className="flex items-center gap-1.5 justify-between">
          <span className="text-slate-400 font-bold uppercase">Shield Status</span>
          <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider ${citizenState.isBroadcasting ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'}`}>
            {citizenState.isBroadcasting ? 'ACTIVE' : 'STANDBY'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 justify-between">
          <span className="text-slate-500 font-semibold">Audio Shield:</span>
          <span className="text-slate-200">{citizenState.targetedShieldingEnabled !== false ? '🔊 Targeted' : '⚠️ Blanket'}</span>
        </div>
        <div className="flex items-center gap-1.5 justify-between">
          <span className="text-slate-500 font-semibold">Signal Cone:</span>
          <span className="text-emerald-400 font-bold">{citizenState.targetedSoundAngle || 45}° Beam</span>
        </div>
        <p className="text-[8px] text-slate-400 leading-normal border-t border-slate-900 pt-1.5 mt-1.5 font-sans">
          {citizenState.targetedShieldingEnabled !== false
            ? "Surgical Targeted Protection: Paul Stuart's face is blurred, voice is scrambled. Nearby bystanders remain 100% clear and untouched."
            : 'Blanket Protection Mode: Omnidirectional audio scrambling active. Innocent bystanders collateral-blurred.'}
        </p>
      </div>
    </div>
  );
};

export interface GlassesStreetInspectorProps {
  ped: Pedestrian;
  glassClarityMode: boolean;
  setGlassClarityMode: React.Dispatch<React.SetStateAction<boolean>>;
  togglePedestrianBroadcast: (id: string) => void;
  changePedestrianShield: (id: string, level: PrivacyLevel) => void;
  sandboxAutoOscillateHead: boolean;
  setSandboxAutoOscillateHead: React.Dispatch<React.SetStateAction<boolean>>;
  sandboxShow3DBoundingCage: boolean;
  setSandboxShow3DBoundingCage: React.Dispatch<React.SetStateAction<boolean>>;
  sandboxHeadYaw: number;
  setSandboxHeadYaw: React.Dispatch<React.SetStateAction<number>>;
  sandboxHeadPitch: number;
  setSandboxHeadPitch: React.Dispatch<React.SetStateAction<number>>;
  playHudSound: (type: 'beep' | 'success' | 'sweep' | 'shutdown' | 'alarm' | 'static') => void;
}

export const GlassesStreetInspector: React.FC<GlassesStreetInspectorProps> = ({
  ped,
  glassClarityMode,
  togglePedestrianBroadcast,
  changePedestrianShield,
  sandboxAutoOscillateHead,
  setSandboxAutoOscillateHead,
  sandboxShow3DBoundingCage,
  setSandboxShow3DBoundingCage,
  sandboxHeadYaw,
  setSandboxHeadYaw,
  sandboxHeadPitch,
  setSandboxHeadPitch,
  playHudSound,
}) => {
  const isCryptoLocked = ped.isChildTag || ped.id === 'citizen-alex';

  return (
    <motion.div
      key={ped.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={`border rounded-xl p-4 space-y-4 transition-all duration-300 ${
        glassClarityMode ? 'bg-slate-950/15 border-slate-800/40 backdrop-blur-md' : 'bg-slate-950/60 border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Target Identified</h4>
          <p className="text-sm font-bold text-white mt-0.5 truncate">{ped.name}</p>
        </div>
        <span className={`px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase shrink-0 ${ped.isBroadcasting ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-800 text-slate-400'}`}>
          {ped.isBroadcasting ? 'BROADCASTING' : 'OFFLINE'}
        </span>
      </div>

      {isCryptoLocked && (
        <div className="bg-red-950/30 border border-red-900/40 rounded-lg p-3 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-red-400">
            <Lock className="w-3.5 h-3.5" />
            Crypto Privacy Lock Active
          </div>
          <p className="text-[10px] text-slate-400 leading-normal">
            This user is broadcasting a legally binding privacy denial. Hardware firmware blocks the camera operator from disabling or bypassing the censor filter.
          </p>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Simulated Distance:</span>
          <span className="font-mono text-white">{(Math.abs(50 - ped.posX) * 0.3 + 1).toFixed(1)} meters</span>
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Signal strength:</span>
          <span className="font-mono text-white">{ped.signalStrength} dBm</span>
        </div>
        {ped.isChildTag && (
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Device Type:</span>
            <span className="text-indigo-400 font-semibold uppercase font-mono">Child Smart Tag</span>
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-slate-900 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400">Handshake Control</span>
          <button
            id="toggle-ped-broadcast-btn"
            type="button"
            onClick={() => togglePedestrianBroadcast(ped.id)}
            disabled={isCryptoLocked}
            className={`text-[10px] px-2.5 py-1.5 rounded font-semibold transition ${
              isCryptoLocked
                ? 'bg-slate-900 text-slate-600 border border-slate-850 cursor-not-allowed'
                : ped.isBroadcasting
                  ? 'bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25 cursor-pointer'
                  : 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 cursor-pointer'
            }`}
          >
            {isCryptoLocked ? 'Locked by Broadcast' : ped.isBroadcasting ? 'Revoke Beacon' : 'Grant Beacon'}
          </button>
        </div>

        <div className="space-y-1.5">
          <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Censor Technique</span>
          {isCryptoLocked ? (
            <div className="p-2 bg-slate-950 border border-slate-900 rounded-lg text-xs text-slate-400 font-mono">
              ENFORCED: <strong className="text-emerald-400">{ped.privacyLevel.toUpperCase().replace('_', ' ')}</strong>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {(['magic_removal', 'strict_blur', 'pixelate', 'emoji', 'black_bar', 'none'] as PrivacyLevel[]).map((level) => {
                const active = ped.privacyLevel === level;
                return (
                  <button
                    id={`override-shield-${level}`}
                    key={level}
                    type="button"
                    onClick={() => changePedestrianShield(ped.id, level)}
                    className={`min-h-[38px] text-[10px] py-1.5 px-2 rounded-lg border font-semibold text-center transition cursor-pointer ${
                      active ? 'bg-slate-800 border-slate-500 text-white shadow-sm' : 'bg-slate-950 border-slate-900 hover:bg-slate-900 text-slate-400'
                    }`}
                  >
                    {level === 'none' ? 'Social Opt-In' : level.toUpperCase().replace('_', ' ')}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-2.5 border-t border-slate-900/60 space-y-2 font-mono text-[9px]">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">3D Perspective Matrix Anchor</span>

          <div className="flex items-center justify-between bg-slate-950/40 p-2 rounded border border-slate-900">
            <span className="text-slate-400 font-sans">Head Sweeping Oscillation:</span>
            <button
              id="btn-toggle-oscillate-head"
              type="button"
              onClick={() => {
                setSandboxAutoOscillateHead(!sandboxAutoOscillateHead);
                playHudSound('beep');
              }}
              className={`px-2 py-1 rounded font-extrabold text-[8px] uppercase transition cursor-pointer ${
                sandboxAutoOscillateHead ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-900 text-slate-500 border border-slate-800'
              }`}
            >
              {sandboxAutoOscillateHead ? 'AUTO' : 'MANUAL'}
            </button>
          </div>

          <div className="flex items-center justify-between bg-slate-950/40 p-2 rounded border border-slate-900">
            <span className="text-slate-400 font-sans">Holographic 3D Cage:</span>
            <button
              id="btn-toggle-bounding-cage"
              type="button"
              onClick={() => {
                setSandboxShow3DBoundingCage(!sandboxShow3DBoundingCage);
                playHudSound('beep');
              }}
              className={`px-2 py-1 rounded font-extrabold text-[8px] uppercase transition cursor-pointer ${
                sandboxShow3DBoundingCage ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-900 text-slate-500 border border-slate-800'
              }`}
            >
              {sandboxShow3DBoundingCage ? 'ENABLED' : 'MUTED'}
            </button>
          </div>

          {!sandboxAutoOscillateHead && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-2 pt-1 border-t border-slate-900/40">
              <div className="space-y-0.5">
                <div className="flex justify-between text-slate-400 text-[8px]">
                  <span>3D Head Yaw (Rotate Y)</span>
                  <span className="text-emerald-400 font-bold">{sandboxHeadYaw}°</span>
                </div>
                <input
                  id="slider-head-yaw"
                  type="range"
                  min="-80"
                  max="80"
                  value={sandboxHeadYaw}
                  onChange={(e) => setSandboxHeadYaw(parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-400 bg-slate-950 rounded h-1.5 cursor-pointer"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-slate-400 text-[8px]">
                  <span>3D Head Pitch (Tilt X)</span>
                  <span className="text-emerald-400 font-bold">{sandboxHeadPitch}°</span>
                </div>
                <input
                  id="slider-head-pitch"
                  type="range"
                  min="-30"
                  max="30"
                  value={sandboxHeadPitch}
                  onChange={(e) => setSandboxHeadPitch(parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-400 bg-slate-950 rounded h-1.5 cursor-pointer"
                />
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export interface GlassesSandboxDisplayTogglesProps {
  glassClarityMode: boolean;
  setGlassClarityMode: React.Dispatch<React.SetStateAction<boolean>>;
  sandboxShowBlur: boolean;
  setSandboxShowBlur: React.Dispatch<React.SetStateAction<boolean>>;
  sandboxShowMesh: boolean;
  setSandboxShowMesh: React.Dispatch<React.SetStateAction<boolean>>;
  sandboxShowLabels: boolean;
  setSandboxShowLabels: React.Dispatch<React.SetStateAction<boolean>>;
  sandboxShowTargetBrackets: boolean;
  setSandboxShowTargetBrackets: React.Dispatch<React.SetStateAction<boolean>>;
  sandboxShowGlow: boolean;
  setSandboxShowGlow: React.Dispatch<React.SetStateAction<boolean>>;
  sandboxShowSkyline: boolean;
  setSandboxShowSkyline: React.Dispatch<React.SetStateAction<boolean>>;
  sandboxShowSidewalk: boolean;
  setSandboxShowSidewalk: React.Dispatch<React.SetStateAction<boolean>>;
  sandboxShowBackgroundGrid: boolean;
  setSandboxShowBackgroundGrid: React.Dispatch<React.SetStateAction<boolean>>;
  playHudSound: (type: 'beep' | 'success' | 'sweep' | 'shutdown' | 'alarm' | 'static') => void;
}

export const GlassesSandboxDisplayToggles: React.FC<GlassesSandboxDisplayTogglesProps> = ({
  glassClarityMode,
  setGlassClarityMode,
  sandboxShowBlur,
  setSandboxShowBlur,
  sandboxShowMesh,
  setSandboxShowMesh,
  sandboxShowLabels,
  setSandboxShowLabels,
  sandboxShowTargetBrackets,
  setSandboxShowTargetBrackets,
  sandboxShowGlow,
  setSandboxShowGlow,
  sandboxShowSkyline,
  setSandboxShowSkyline,
  sandboxShowSidewalk,
  setSandboxShowSidewalk,
  sandboxShowBackgroundGrid,
  setSandboxShowBackgroundGrid,
  playHudSound,
}) => {
  const toggles = [
    { id: 'sandbox-toggle-blur', title: '1. Censor Blur', val: sandboxShowBlur, set: setSandboxShowBlur },
    { id: 'sandbox-toggle-mesh', title: '2. Joint Mesh', val: sandboxShowMesh, set: setSandboxShowMesh },
    { id: 'sandbox-toggle-labels', title: '3. Social Labels', val: sandboxShowLabels, set: setSandboxShowLabels },
    { id: 'sandbox-toggle-brackets', title: '4. Target Brackets', val: sandboxShowTargetBrackets, set: setSandboxShowTargetBrackets },
    { id: 'sandbox-toggle-glow', title: '5. Ambient Glow', val: sandboxShowGlow, set: setSandboxShowGlow },
    { id: 'sandbox-toggle-skyline', title: '6. City Skyline', val: sandboxShowSkyline, set: setSandboxShowSkyline },
    { id: 'sandbox-toggle-sidewalk', title: '7. Sidewalk Stage', val: sandboxShowSidewalk, set: setSandboxShowSidewalk },
    { id: 'sandbox-toggle-grid', title: '8. Perspective Grid', val: sandboxShowBackgroundGrid, set: setSandboxShowBackgroundGrid },
  ];

  return (
    <>
      <div
        className={`border rounded-xl p-4 space-y-3.5 shadow-xl transition-all duration-300 font-mono text-[9px] ${
          glassClarityMode ? 'bg-slate-950/20 border-slate-800/40 backdrop-blur-md' : 'bg-slate-950/80 border-slate-900'
        }`}
      >
        <div className="flex items-center gap-1.5 border-b border-slate-900/60 pb-2">
          <Sliders className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span className="text-[10px] text-white font-bold uppercase tracking-wider">Sandbox Display Toggles</span>
        </div>

        <p className="text-[9px] text-slate-400 leading-normal font-sans">
          Quickly enable or disable individual elements to clean up your Street Sandbox simulation. Set <strong className="text-emerald-400">Glass Clarity</strong> to true to frosted-transparentize windows.
        </p>

        <div className="grid grid-cols-2 gap-2 pt-1">
          {toggles.map((item) => (
            <button
              key={item.id}
              id={item.id}
              type="button"
              onClick={() => {
                item.set(!item.val);
                playHudSound('beep');
              }}
              className={`p-2 rounded-lg border text-left flex flex-col justify-between min-h-[52px] transition-all duration-200 cursor-pointer ${
                item.val
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.08)]'
                  : 'bg-slate-950/40 border-slate-900 text-slate-500 hover:text-slate-400'
              }`}
            >
              <span className="font-bold uppercase tracking-wider block text-[8px] text-slate-400">{item.title}</span>
              <span className="text-[10px] font-black">{item.val ? '[🟢 ACTIVE]' : '[⚪ MUTED]'}</span>
            </button>
          ))}
        </div>

        <div className="bg-emerald-950/10 border border-emerald-900/30 rounded-lg p-2.5 flex items-center justify-between font-mono mt-1">
          <div className="text-left">
            <span className="text-[8px] text-slate-300 font-bold block uppercase">Glass Clarity Windows</span>
            <span className="text-[7px] text-slate-500 block">Frosted transparent HUD windows</span>
          </div>
          <button
            id="sandbox-toggle-glass-clarity"
            type="button"
            onClick={() => {
              setGlassClarityMode(!glassClarityMode);
              playHudSound('success');
            }}
            className={`text-[8px] px-2.5 py-1.5 rounded font-extrabold transition shrink-0 cursor-pointer ${
              glassClarityMode
                ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25'
                : 'bg-slate-900 border border-slate-800 text-slate-500 hover:text-slate-400'
            }`}
          >
            {glassClarityMode ? 'ENABLED' : 'DISABLED'}
          </button>
        </div>
      </div>

      <Suspense fallback={<div className="p-4 text-center text-xs font-mono text-slate-400">Initializing Shader Core...</div>}>
        <GpuShaderCore glassClarityMode={glassClarityMode} playHudSound={playHudSound} />
      </Suspense>
    </>
  );
};

export const GlassesArchitectureBento: React.FC<{ glassClarityMode: boolean }> = ({ glassClarityMode }) => (
  <div
    className={`border rounded-xl p-4 sm:p-5 space-y-4 shadow-2xl transition-all duration-300 ${
      glassClarityMode ? 'bg-slate-950/15 border-slate-800/40 shadow-xl' : 'bg-slate-950/80 border-slate-900'
    }`}
  >
    <div className="flex flex-col gap-1.5 border-b border-slate-900 pb-3">
      <span className="text-[9px] text-cyan-400 font-mono tracking-widest uppercase font-bold">Onboard Hardware Architecture</span>
      <h4 className="text-sm font-semibold text-white flex items-center gap-1.5">
        <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
        Self-Driving-Grade Vision &amp; Interception Stack
      </h4>
      <p className="text-[11px] text-slate-500 leading-normal font-mono">
        BlurBubble operates at the physical hardware interception layer. When a recording device captures video, raw frames are parsed locally in real-time inside onboard NPUs/GPUs before any storage write-out.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className={`border rounded-lg p-3.5 space-y-2 transition-all duration-300 ${glassClarityMode ? 'bg-slate-950/10 border-slate-900/40 backdrop-blur-sm' : 'bg-slate-900/30 border-slate-900'}`}>
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-cyan-950/50 rounded border border-cyan-500/20 text-cyan-400">
            <Activity className="w-3.5 h-3.5" />
          </div>
          <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wide font-mono">1. Optical Flow Compensation</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
          Tracks high-frequency motion vectors using predictive Lucas-Kanade optical flow. When you move, or the recording glasses/phone move, the tracking loops compensate in microseconds to lock the blur envelope on-target without lagging drift.
        </p>
      </div>

      <div className={`border rounded-lg p-3.5 space-y-2 transition-all duration-300 ${glassClarityMode ? 'bg-slate-950/10 border-slate-900/40 backdrop-blur-sm' : 'bg-slate-900/30 border-slate-900'}`}>
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-950/50 rounded border border-emerald-500/20 text-emerald-400">
            <Scan className="w-3.5 h-3.5" />
          </div>
          <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wide font-mono">2. Edge Neural 3D Mesh</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
          Runs lightweight edge computer vision pipelines directly on neural processing units (NPUs). It maps a dense 3D facial mesh (468 nodes) and 33 body skeleton joints, distinguishing you from background clutter, furniture, or bystanders.
        </p>
      </div>

      <div className={`border rounded-lg p-3.5 space-y-2 transition-all duration-300 ${glassClarityMode ? 'bg-slate-950/10 border-slate-900/40 backdrop-blur-sm' : 'bg-slate-900/30 border-slate-900'}`}>
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-purple-950/50 rounded border border-purple-500/20 text-purple-400">
            <Radio className="w-3.5 h-3.5" />
          </div>
          <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wide font-mono">3. Decentralized Beacons</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
          Your mobile app acts as an active cryptographic local beacon, broadcasting rotating anonymous public keys over Bluetooth Low Energy (BLE) and Wi-Fi. Recording devices intercept these and lookup opt-out choices over the air.
        </p>
      </div>

      <div className={`border rounded-lg p-3.5 space-y-2 transition-all duration-300 ${glassClarityMode ? 'bg-slate-950/10 border-slate-900/40 backdrop-blur-sm' : 'bg-slate-900/30 border-slate-900'}`}>
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-amber-950/50 rounded border border-amber-500/20 text-amber-400">
            <Zap className="w-3.5 h-3.5" />
          </div>
          <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wide font-mono">4. Direct GPU Shaders</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
          Before the camera stream is compressed or committed to physical memory, the recording device&apos;s graphics pipeline intercepts raw pixel layers and processes localized Gaussian blur, pixelation, or black-bar shaders dynamically.
        </p>
      </div>
    </div>
  </div>
);
