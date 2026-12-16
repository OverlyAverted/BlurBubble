import React, { Suspense, lazy } from 'react';
import { motion } from 'motion/react';
import { Activity, Map } from 'lucide-react';
import { CitizenState, DetectionLog } from '../../types';
import { SimulatedThreatBlip } from '../../data/glassesHudData';

const TacticalSignalRadar = lazy(() => import('../TacticalSignalRadar'));

export interface GlassesHeatmapViewportProps {
  citizenState: CitizenState;
  onChange?: (state: CitizenState | ((prev: CitizenState) => CitizenState)) => void;
  addLog: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
}

export const GlassesHeatmapViewport: React.FC<GlassesHeatmapViewportProps> = ({
  citizenState,
  onChange,
  addLog,
}) => {
  return (
    <div className="relative w-full bg-slate-950 p-4 sm:p-5 flex flex-col justify-between select-none font-sans">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-900 pb-3 z-10 shrink-0">
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
            <Map className="w-3.5 h-3.5 text-emerald-400" />
            Real-Time Privacy Threat Map
          </h3>
          <p className="text-[10px] text-slate-500 font-sans">
            Live D3.js sector simulation mapping geofenced safe-zones and unauthorized camera arrays around your location
          </p>
        </div>
      </div>

      <div className="my-3 flex-1 min-h-0 font-sans">
        <Suspense fallback={<div className="p-8 text-center text-xs font-mono text-slate-400">Loading Threat Map...</div>}>
          <TacticalSignalRadar
            variant="threat_map"
            state={citizenState}
            onChange={onChange || (() => {})}
            onAddLog={addLog}
          />
        </Suspense>
      </div>

      <div className="border-t border-slate-900 pt-3 z-10 shrink-0 flex flex-wrap items-center justify-between gap-2 text-[8px] font-mono text-slate-500">
        <span>D3 CLOUD FORCE ENGINE v3.1</span>
        <span className="text-emerald-400 font-bold uppercase animate-pulse">● SHIELD GEOMESH BROADCAST: LOCKED</span>
        <span>BLURBUBBLE COOPERATIVE CORE</span>
      </div>
    </div>
  );
};

export interface GlassesHeatmapInspectorProps {
  logs: DetectionLog[];
  citizenState: CitizenState;
  simulatedThreats: SimulatedThreatBlip[];
}

export const GlassesHeatmapInspector: React.FC<GlassesHeatmapInspectorProps> = ({
  logs,
  citizenState,
  simulatedThreats,
}) => {
  return (
    <motion.div
      key="heatmap-inspector"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3"
    >
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs text-slate-500 uppercase tracking-wider font-semibold font-mono">Heatmap Analytics</h4>
          <p className="text-xs font-bold text-white mt-0.5">Perimeter Guard</p>
        </div>
        <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded text-[8px] font-mono font-bold uppercase tracking-wider animate-pulse">
          ACTIVE
        </span>
      </div>

      <div className="space-y-2 text-xs text-slate-400 font-sans pt-1">
        <div className="flex items-center justify-between">
          <span>Total Historical Logs:</span>
          <span className="font-mono text-white font-semibold">{logs.length} events</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Clearance Zone Range:</span>
          <span className="text-emerald-400 font-mono font-bold">{citizenState.isBroadcasting ? `${citizenState.rangeMeters} Meters` : '0 Meters'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Active Threat Blips:</span>
          <span className="text-amber-400 font-mono font-bold">{simulatedThreats.length} devices</span>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-900">
        <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-2">Latest Intercept Incident</span>
        {logs.length > 0 ? (
          <div className="bg-slate-950/60 border border-slate-850 p-2.5 rounded-lg text-[10px] space-y-1 font-mono text-slate-300">
            <div className="flex justify-between items-center gap-2">
              <span className="text-white truncate font-bold">{logs[logs.length - 1].deviceModel}</span>
              <span className="text-slate-500 shrink-0">{logs[logs.length - 1].timestamp || 'Just now'}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Distance: {logs[logs.length - 1].distance}m</span>
              <span className="text-emerald-400 font-bold uppercase">{logs[logs.length - 1].action}</span>
            </div>
          </div>
        ) : (
          <p className="text-[10px] text-slate-500 italic">No events recorded yet. Use the &apos;INJECT THREAT&apos; button to test compliance.</p>
        )}
      </div>

      <div className="p-3 bg-emerald-950/10 border border-emerald-900/20 rounded-lg text-[10px] text-emerald-300 leading-relaxed font-sans flex gap-2">
        <Activity className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400 animate-pulse" />
        <p>
          <strong>Automatic Attenuation:</strong> Wearables within your {citizenState.rangeMeters}m boundary receive the opt-out payload in-buffer, blurring any facial/item details automatically.
        </p>
      </div>
    </motion.div>
  );
};
