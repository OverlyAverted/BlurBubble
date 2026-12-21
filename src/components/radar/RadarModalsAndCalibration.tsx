import { Crosshair, Download, Layers, MapPin, Plus, ShieldAlert, Sliders } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import React from 'react';

export type GeofenceCategory = 'high_surveillance' | 'government' | 'event' | 'custom' | 'corporate';
export type AttenuationMaterial = 'drywall' | 'glass' | 'concrete' | 'crowd';

interface AddGeofenceZoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  userPos: { lat: number; lng: number };
  newZoneName: string;
  setNewZoneName: (v: string) => void;
  newZoneRadius: number;
  setNewZoneRadius: (v: number) => void;
  newZoneCategory: GeofenceCategory;
  setNewZoneCategory: (v: GeofenceCategory) => void;
  onCenterOnUserGPS: () => void;
}

export const AddGeofenceZoneModal: React.FC<AddGeofenceZoneModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  userPos,
  newZoneName,
  setNewZoneName,
  newZoneRadius,
  setNewZoneRadius,
  newZoneCategory,
  setNewZoneCategory,
  onCenterOnUserGPS,
}) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.95 }}
          className="bg-slate-900 border border-rose-500/50 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl font-mono"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              Define High-Risk Geofence Trigger Zone
            </h3>
            <button type="button" onClick={onClose} className="text-slate-400 hover:text-white text-xs cursor-pointer">
              ✕
            </button>
          </div>

          <form onSubmit={onSubmit} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Zone Name / Label</label>
              <input
                type="text"
                required
                placeholder="e.g., Downtown CCTV Ring Corridor"
                value={newZoneName}
                onChange={(e) => setNewZoneName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:border-rose-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">Center Coordinates (Current Map Position)</label>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-300 flex items-center justify-between">
                <span>
                  GPS: {userPos.lat.toFixed(5)}, {userPos.lng.toFixed(5)}
                </span>
                <button
                  type="button"
                  onClick={onCenterOnUserGPS}
                  className="text-[10px] text-emerald-400 hover:underline flex items-center gap-1"
                >
                  <Crosshair className="w-3 h-3" /> Get Device GPS
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-slate-300 font-bold">Trigger Radius (Meters)</label>
                <span className="text-rose-400 font-bold">{newZoneRadius}m</span>
              </div>
              <input
                type="range"
                min="50"
                max="1000"
                step="25"
                value={newZoneRadius}
                onChange={(e) => setNewZoneRadius(Number(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">Risk Category</label>
              <select
                value={newZoneCategory}
                onChange={(e) => setNewZoneCategory(e.target.value as GeofenceCategory)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-rose-500"
              >
                <option value="high_surveillance">High CCTV / ALPR Density</option>
                <option value="government">Government / Checkpoint Facility</option>
                <option value="corporate">Corporate Tech Campus</option>
                <option value="event">Private Event / Convention</option>
                <option value="custom">Custom Area</option>
              </select>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 p-2.5 rounded-xl text-[10px] text-slate-400">
              Target Action: Automatically switches privacy shield to <strong className="text-emerald-300">STRICT BLUR</strong> upon entering radius.
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-1/2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2 rounded-xl transition cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-1/2 bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold py-2 rounded-xl transition cursor-pointer text-xs"
              >
                Create Geofence
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

export const MapsApiSetupModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.95 }}
          className="bg-slate-900 border border-emerald-500/50 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl font-mono"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400" />
              Google Maps API Setup Instructions
            </h3>
            <button type="button" onClick={onClose} className="text-slate-400 hover:text-white text-xs cursor-pointer">
              ✕
            </button>
          </div>

          <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
            <p>To enable live Google Maps satellite &amp; roadmap tiles with real-world Places search:</p>
            <ol className="list-decimal list-inside space-y-2 bg-slate-950 p-3 rounded-xl border border-slate-800 text-[11px] text-slate-300">
              <li>
                Get an API key from the{' '}
                <a
                  href="https://console.cloud.google.com/google/maps-apis/start?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 underline font-bold"
                >
                  Google Maps Platform Console
                </a>
              </li>
              <li>Open <strong>Settings</strong> (gear icon in the top-right corner)</li>
              <li>Select <strong>Secrets</strong></li>
              <li>
                Type secret name: <code className="bg-slate-800 px-1 py-0.5 rounded text-emerald-300">VITE_GOOGLE_MAPS_API_KEY</code>
              </li>
              <li>Paste your key as the secret value and press <strong>Enter</strong></li>
            </ol>
            <p className="text-[10px] text-slate-400">
              The application rebuilds automatically upon secret injection to render live maps!
            </p>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 rounded-xl transition cursor-pointer text-xs"
            >
              Got It
            </button>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

interface PolygonAndRssiCalibrationPanelProps {
  polygonName: string;
  setPolygonName: (name: string) => void;
  polygonVertices: Array<{ lat: number; lng: number }>;
  onAddVertex: () => void;
  onExportPolygonJSON: () => void;
  calculatedRSSI: number;
  selectedMaterial: AttenuationMaterial;
  setSelectedMaterial: (mat: AttenuationMaterial) => void;
  calibrationDistance: number;
  setCalibrationDistance: (dist: number) => void;
  pathLossExponent: number;
  setPathLossExponent: (exp: number) => void;
}

export const PolygonAndRssiCalibrationPanel: React.FC<PolygonAndRssiCalibrationPanelProps> = ({
  polygonName,
  setPolygonName,
  polygonVertices,
  onAddVertex,
  onExportPolygonJSON,
  calculatedRSSI,
  selectedMaterial,
  setSelectedMaterial,
  calibrationDistance,
  setCalibrationDistance,
  pathLossExponent,
  setPathLossExponent,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 bg-slate-900/40 p-4 rounded-xl border border-slate-800">
    <div className="space-y-3">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
            Multi-Point Polygon Geofence
          </span>
        </div>
        <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
          {polygonVertices.length} VERTICES
        </span>
      </div>

      <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
        Define custom property lines or complex building footprints with multi-vertex boundary coordinates.
      </p>

      <div className="space-y-2 bg-slate-950 p-2.5 rounded-lg border border-slate-850 text-[10px] font-mono">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Geofence Label:</span>
          <input
            type="text"
            value={polygonName}
            onChange={(e) => setPolygonName(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded px-2 py-0.5 text-slate-200 text-[10px] focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto pt-1">
          {polygonVertices.map((v, idx) => (
            <span key={idx} className="bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded text-[9px] text-slate-300">
              P{idx + 1}: {v.lat.toFixed(4)}, {v.lng.toFixed(4)}
            </span>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-900">
          <button
            type="button"
            onClick={onAddVertex}
            className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded cursor-pointer transition flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> Add GPS Vertex
          </button>

          <button
            type="button"
            onClick={onExportPolygonJSON}
            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[10px] font-bold rounded cursor-pointer transition flex items-center gap-1"
          >
            <Download className="w-3 h-3 text-cyan-400" /> Export JSON
          </button>
        </div>
      </div>
    </div>

    <div className="space-y-3">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
            Dynamic RSSI Attenuation Calibration
          </span>
        </div>
        <span className="text-[9px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/30 font-bold">
          {calculatedRSSI} dBm
        </span>
      </div>

      <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
        Simulates signal absorption through structural walls, glass, and dense crowds to dynamically calibrate BLE RSSI distance curves.
      </p>

      <div className="space-y-2 bg-slate-950 p-2.5 rounded-lg border border-slate-850 text-[10px] font-mono">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-slate-400 block mb-1">Obstacle Material:</label>
            <select
              value={selectedMaterial}
              onChange={(e) => setSelectedMaterial(e.target.value as AttenuationMaterial)}
              className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-200 text-[10px]"
            >
              <option value="drywall">Drywall Wall (-3 dB)</option>
              <option value="glass">Reinforced Glass (-8 dB)</option>
              <option value="concrete">Concrete Wall (-15 dB)</option>
              <option value="crowd">Dense Crowd (-12 dB)</option>
            </select>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Distance Calibration ({calibrationDistance}m):</label>
            <input
              type="range"
              min="1"
              max="50"
              value={calibrationDistance}
              onChange={(e) => setCalibrationDistance(parseInt(e.target.value, 10))}
              className="w-full accent-cyan-400 cursor-pointer h-1 bg-slate-900 rounded"
            />
          </div>
        </div>

        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-slate-400">
            <span>Path Loss Exponent (N):</span>
            <span className="text-cyan-400 font-bold">{pathLossExponent}</span>
          </div>
          <input
            type="range"
            min="1.8"
            max="4.5"
            step="0.1"
            value={pathLossExponent}
            onChange={(e) => setPathLossExponent(parseFloat(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer h-1 bg-slate-900 rounded"
          />
        </div>
      </div>
    </div>
  </div>
);
