import React from 'react';
import { Flame, Scan, ShieldAlert, ShieldX } from 'lucide-react';
import { APP_VERSION_SHORT } from '../../lib/appVersion';
import { CitizenState, DetectionLog } from '../../types';

interface GlassesHudViewportOverlaysProps {
  hardShutdownInProgress: boolean;
  hardShutdownComplete: boolean;
  wipingKeys: string[];
  setHardShutdownComplete: (complete: boolean) => void;
  setWipingKeys: React.Dispatch<React.SetStateAction<string[]>>;
  citizenState: CitizenState;
  onChange?: (state: CitizenState | ((prev: CitizenState) => CitizenState)) => void;
  addLog: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  showStatusBanners: boolean;
  hideAllOverlays: boolean;
  showLeftTelemetry: boolean;
  showRightTelemetry: boolean;
  gyroData: { alpha: number; beta: number; gamma: number };
  accelData: { x: number; y: number; z: number };
  simulatedTilt: { pitch: number; roll: number };
}

export const GlassesHudViewportOverlays: React.FC<GlassesHudViewportOverlaysProps> = ({
  hardShutdownInProgress,
  hardShutdownComplete,
  wipingKeys,
  setHardShutdownComplete,
  setWipingKeys,
  citizenState,
  onChange,
  addLog,
  showStatusBanners,
  hideAllOverlays,
  showLeftTelemetry,
  showRightTelemetry,
  gyroData,
  accelData,
  simulatedTilt,
}) => {
  return (
    <>
      {/* Hard Shutdown Shredding Animation Overlay */}
      {hardShutdownInProgress && (
        <div className="absolute inset-0 bg-red-950/95 border-2 border-red-500 z-50 flex flex-col items-center justify-center p-6 text-center select-none font-mono">
          <div
            className="w-16 h-16 rounded-full border-4 border-red-500 flex items-center justify-center mb-4 animate-spin border-t-transparent shadow-[0_0_15px_rgba(239,68,68,0.5)]"
            style={{ animationDuration: '1.5s' }}
          >
            <ShieldX className="w-8 h-8 text-red-500 animate-pulse" />
          </div>
          <h2 className="text-xl font-black text-red-500 tracking-widest uppercase mb-1 flex items-center gap-2">
            <Flame className="w-5 h-5 text-red-500 animate-bounce" />
            COERCION THREAT / EMERGENCY SEIZURE DETECTED
          </h2>
          <div className="bg-red-900/20 border border-red-500/40 rounded-lg px-4 py-2 text-xs text-red-400 font-mono font-bold uppercase tracking-wider mb-4 max-w-lg">
            ⚠️ WIPING ALL VOLATILE ENCLAVE PROTOCOLS &amp; CRYPTOGRAPHIC KEYS
          </div>

          <div className="w-full max-w-md bg-slate-950 border border-slate-900 rounded-lg p-4 text-left text-[10px] text-red-400 space-y-1 h-36 overflow-y-auto">
            <p className="text-white font-bold">&gt; [CORE_INIT] DESTROY_LOCAL_CRYPTO_STACK()...</p>
            {wipingKeys.map((key, i) => (
              <p key={i} className="text-red-400">
                &gt; ZERO_OUT: {key} ... [WIPED]
              </p>
            ))}
            <p className="text-red-500 animate-pulse">&gt; DELETING SECURE ENCLAVE CERTIFICATES...</p>
          </div>
        </div>
      )}

      {/* Hard Shutdown Complete Locked Overlay */}
      {hardShutdownComplete && (
        <div className="absolute inset-0 bg-black border-2 border-red-900 z-50 flex flex-col items-center justify-center p-6 text-center select-none font-mono">
          <div className="w-16 h-16 rounded-full bg-red-950/30 border border-red-950/60 flex items-center justify-center mb-4 text-red-600 animate-pulse shadow-[0_0_12px_rgba(220,38,38,0.3)]">
            <ShieldX className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-black text-red-700 tracking-widest uppercase mb-1">SYSTEM ZEROED</h2>
          <div className="text-[10px] text-slate-500 uppercase tracking-widest max-w-md leading-relaxed mb-6 font-mono">
            All secure hardware drivers disabled. Cryptographic key enclaves wiped. Local compliance handshakes
            revoked. No identifying data remains in volatile RAM.
          </div>
          <button
            id="hard-shutdown-restore-btn"
            type="button"
            onClick={() => {
              setHardShutdownComplete(false);
              setWipingKeys([]);
              if (onChange) {
                onChange((prev) => ({
                  ...prev,
                  isBroadcasting: true,
                  registeredEntities: prev.registeredEntities.map((e) => ({ ...e, isActive: true })),
                  anonymousId: 'BB-' + Math.floor(10000000 + Math.random() * 90000000),
                }));
              }
              addLog({
                deviceModel: 'BLE_BROADCASTER',
                action: 'discovered',
                shieldApplied: 'KEYS_RESTORED',
                distance: 1.0,
                rotatedId: 'RECONSTRUCTED',
              });
            }}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white text-[10px] rounded font-bold uppercase tracking-wider transition-all hover:scale-105 active:scale-95"
          >
            Re-Authorize &amp; Re-Generate Keys
          </button>
        </div>
      )}

      {/* Warrant Override Warning Bar */}
      {citizenState.overrideActive && !citizenState.emergencyPrivacyActive && showStatusBanners && !hideAllOverlays && (
        <div className="absolute top-0 inset-x-0 bg-red-950/90 border-b border-red-500/50 text-red-400 font-mono text-[9px] font-bold px-4 py-2 z-30 flex items-center justify-between gap-4 animate-pulse">
          <span className="flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-red-500 shrink-0" />
            ⚠️ EMERGENCY COURT ORDER: MULTI-SIG OVERRIDE ACTIVE
          </span>
          <span>HARDWARE OPTICAL BLURRING PAUSED</span>
        </div>
      )}

      {/* Emergency Privacy Mode Bar */}
      {citizenState.emergencyPrivacyActive && showStatusBanners && !hideAllOverlays && (
        <div className="absolute top-0 inset-x-0 bg-red-600 border-b border-red-400 text-white font-mono text-[10px] font-extrabold px-4 py-2.5 z-40 flex items-center justify-between gap-4 animate-pulse">
          <span className="flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-white shrink-0 animate-bounce" />
            🛑 BROADCAST INTERCEPT: HIGH-PRIORITY &apos;HARD OPT-OUT&apos; SIGNAL RECEIVED
          </span>
          <span className="bg-white text-red-600 px-1.5 py-0.5 rounded text-[8px] font-extrabold">EMERGENCY SHIELD ACTIVE</span>
        </div>
      )}

      {/* AR HUD static overlays */}
      {showLeftTelemetry && !hideAllOverlays && (
        <div
          className={`absolute ${
            citizenState.emergencyPrivacyActive ? 'top-14' : citizenState.overrideActive ? 'top-12' : 'top-4'
          } left-4 z-10 font-mono text-[10px] text-emerald-400 space-y-1 bg-black/40 p-2.5 rounded border border-emerald-500/15 backdrop-blur-sm pointer-events-none transition-all`}
        >
          <div className="flex items-center gap-1.5 font-bold">
            <Scan className="w-3 h-3 animate-spin" style={{ animationDuration: '10s' }} />
            BLUR_BUBBLE HUD {APP_VERSION_SHORT}
          </div>
          <div>FPS: 60 / LATENCY: 4.1ms</div>
          <div>
            SHIELD_PROTOCOL:{' '}
            {citizenState.emergencyPrivacyActive
              ? 'EMERGENCY_FORCE_OPT_OUT'
              : citizenState.overrideActive
              ? 'BYPASS_ENFORCED'
              : 'compliance_strict'}
          </div>
          {citizenState.facialRecognitionOptOut && (
            <div className="text-blue-400 font-semibold animate-pulse">LOCAL_AI_FACE_SCAN: ACTIVE</div>
          )}
          {citizenState.overrideActive && !citizenState.emergencyPrivacyActive && (
            <div className="text-red-500 font-bold animate-pulse">WARRANT_BYPASS: ACTIVE</div>
          )}
          {citizenState.emergencyPrivacyActive && (
            <div className="text-red-500 font-bold animate-pulse flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
              HARD_BLOCKOUT: ENFORCED
            </div>
          )}
          {citizenState.autoCalibrate && (
            <div className="text-cyan-400 font-mono text-[8px] border-t border-cyan-500/15 pt-1 mt-1 space-y-0.5 pointer-events-none">
              <div className="text-[9px] font-extrabold flex items-center gap-1 text-cyan-300">
                <span className="w-1.5 h-1.5 rounded bg-cyan-400 animate-pulse"></span>
                DYNAMIC ACCEL-GYRO CONTROLLER
              </div>
              <div>PITCH_BETA: {(gyroData.beta ? gyroData.beta : simulatedTilt.pitch + 45).toFixed(1)}°</div>
              <div>ROLL_GAMMA: {(gyroData.gamma ? gyroData.gamma : simulatedTilt.roll).toFixed(1)}°</div>
              <div>
                ACCEL_G_FORCE:{' '}
                {Math.abs(accelData.x + accelData.y + accelData.z || Math.sin(performance.now() * 0.005) * 0.2).toFixed(3)}{' '}
                G
              </div>
            </div>
          )}
        </div>
      )}

      {/* Right side preference info label overlay */}
      {showRightTelemetry && !hideAllOverlays && (
        <div className="absolute top-4 right-4 z-10 pointer-events-none flex flex-col items-end">
          <div className="bg-black/50 border border-slate-800/80 p-2 rounded-lg backdrop-blur-sm text-right">
            <span className="text-[8px] uppercase tracking-widest text-slate-500 font-mono">My Shield Pref</span>
            <div className="text-[11px] font-mono text-white flex items-center gap-1 mt-0.5 font-bold">
              {citizenState.isBroadcasting ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  {citizenState.privacyLevel.toUpperCase().replace('_', ' ')}
                </>
              ) : (
                'STEALTH / OFF'
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
