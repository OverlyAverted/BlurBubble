import React from 'react';
import { motion } from 'motion/react';
import { Activity, Check, CheckCircle, Play, QrCode, Radio, RefreshCw, Scan, Shield, Zap } from 'lucide-react';
import { CompatibleQrHardware, ScannedHardwareDevice } from '../../data/glassesHudData';

export interface LinkedQrDevice extends CompatibleQrHardware {
  timestamp: string;
}

export interface GlassesScannerViewportProps {
  scannerSubTab: 'radar' | 'qr';
  setScannerSubTab: React.Dispatch<React.SetStateAction<'radar' | 'qr'>>;
  scannedDevices: ScannedHardwareDevice[];
  selectedScannerDevice: string | null;
  setSelectedScannerDevice: React.Dispatch<React.SetStateAction<string | null>>;
  isScannerServiceRunning: boolean;
  setIsScannerServiceRunning: React.Dispatch<React.SetStateAction<boolean>>;
  handleBroadcastShield: (deviceId: string) => void;
  setScannedDevices: React.Dispatch<React.SetStateAction<ScannedHardwareDevice[]>>;
  playHudSound: (type: 'beep' | 'success' | 'sweep' | 'shutdown' | 'alarm' | 'static') => void;
  isQrScanning: boolean;
  isRealCameraActive: boolean;
  setIsRealCameraActive: React.Dispatch<React.SetStateAction<boolean>>;
  qrFacingMode: 'environment' | 'user';
  setQrFacingMode: React.Dispatch<React.SetStateAction<'environment' | 'user'>>;
  selectedQrCameraId: string;
  setSelectedQrCameraId: React.Dispatch<React.SetStateAction<string>>;
  availableCameras: MediaDeviceInfo[];
  qrVideoRef: React.RefObject<HTMLVideoElement | null>;
  qrScanProgress: number | null;
  qrScanMessage: string;
  qrScanResult: CompatibleQrHardware | null;
  setQrScanResult: React.Dispatch<React.SetStateAction<CompatibleQrHardware | null>>;
  selectedQrHardwareId: string;
  setSelectedQrHardwareId: React.Dispatch<React.SetStateAction<string>>;
  handleStartQrLink: (hardwareId: string) => void;
  compatibleHardwares: CompatibleQrHardware[];
  linkedQrDevices: LinkedQrDevice[];
}

export const GlassesScannerViewport: React.FC<GlassesScannerViewportProps> = ({
  scannerSubTab,
  setScannerSubTab,
  scannedDevices,
  selectedScannerDevice,
  setSelectedScannerDevice,
  isScannerServiceRunning,
  setIsScannerServiceRunning,
  handleBroadcastShield,
  setScannedDevices,
  playHudSound,
  isQrScanning,
  isRealCameraActive,
  setIsRealCameraActive,
  qrFacingMode,
  setQrFacingMode,
  selectedQrCameraId,
  setSelectedQrCameraId,
  availableCameras,
  qrVideoRef,
  qrScanProgress,
  qrScanMessage,
  qrScanResult,
  setQrScanResult,
  selectedQrHardwareId,
  setSelectedQrHardwareId,
  handleStartQrLink,
  compatibleHardwares,
  linkedQrDevices,
}) => {
  return (
    <div className="relative w-full min-h-[600px] lg:min-h-[600px] bg-slate-950 p-3 sm:p-4 rounded-2xl border border-slate-900/80 flex flex-col justify-between overflow-y-auto lg:overflow-hidden select-none font-sans">
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(15,23,42,0.1)_0%,rgba(2,6,23,0.9)_100%)]" />
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,24,38,0.06)_50%,rgba(0,0,0,0.2)_50%)] bg-[size:100%_4px]" />

      {/* Local Devices Finder View Switcher */}
      <div className="z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-900 pb-2 mb-2 relative shrink-0 font-mono">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">📡 Local Devices Finder</span>
        </div>
        <div className="flex bg-slate-900/80 p-1 rounded-xl border border-slate-800 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setScannerSubTab('radar')}
            className={`flex-1 sm:flex-initial min-h-[40px] sm:min-h-0 px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg tracking-wider transition-all cursor-pointer ${
              scannerSubTab === 'radar'
                ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30 font-extrabold'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            📡 BLE Radar
          </button>
          <button
            type="button"
            onClick={() => setScannerSubTab('qr')}
            className={`flex-1 sm:flex-initial min-h-[40px] sm:min-h-0 px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              scannerSubTab === 'qr'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-extrabold'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <QrCode className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
            📷 QR Linker
          </button>
        </div>
      </div>

      {scannerSubTab === 'radar' ? (
        <div className="z-10 flex flex-col lg:flex-row gap-5 flex-1 items-stretch lg:overflow-hidden min-h-0">
          {/* Visual Scanner Radar */}
          <div className="w-full lg:max-w-sm bg-slate-900/10 border border-slate-800/80 rounded-xl p-4 flex flex-col items-center justify-center relative overflow-hidden shrink-0 min-h-[260px] lg:min-h-0">
            <div className="absolute inset-0 flex items-center justify-center opacity-30">
              <div className="w-56 h-56 rounded-full border border-blue-500/20 flex items-center justify-center">
                <div className="w-40 h-40 rounded-full border border-blue-500/30 flex items-center justify-center">
                  <div className="w-24 h-24 rounded-full border border-blue-500/40 flex items-center justify-center">
                    <div className="w-8 h-8 rounded-full border border-blue-500/50" />
                  </div>
                </div>
              </div>
              <div className="absolute w-60 h-[1px] bg-blue-500/20" />
              <div className="absolute h-60 w-[1px] bg-blue-500/20" />
              <motion.div
                className="absolute w-56 h-56 rounded-full bg-gradient-to-tr from-blue-500/0 via-blue-500/0 to-blue-500/20"
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
              />
            </div>

            {scannedDevices.map((dev, idx) => {
              const angle = (idx * 72 * Math.PI) / 180;
              const distanceRatio = (dev.signalStrength + 100) / 70;
              const radius = 30 + (1 - distanceRatio) * 60;
              const x = Math.cos(angle) * radius;
              const y = Math.sin(angle) * radius;
              const isSelected = selectedScannerDevice === dev.id;

              return (
                <button
                  key={dev.id}
                  type="button"
                  onClick={() => setSelectedScannerDevice(dev.id)}
                  className="absolute z-20 p-2 -m-2 focus:outline-none transition group"
                  style={{
                    left: `calc(50% + ${x}px)`,
                    top: `calc(50% + ${y}px - 10px)`,
                  }}
                >
                  <span className="relative flex h-3 w-3">
                    {isSelected && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                    )}
                    <span
                      className={`relative inline-flex rounded-full h-3 w-3 ${
                        dev.complianceStatus === 'secured'
                          ? 'bg-emerald-400'
                          : dev.complianceStatus === 'handshaking'
                            ? 'bg-amber-400 animate-pulse'
                            : 'bg-red-400'
                      }`}
                    />
                  </span>

                  <div className="absolute left-4 -top-2 scale-0 group-hover:scale-100 transition-all origin-left bg-slate-950/95 border border-slate-800 text-[9px] font-mono p-1 rounded whitespace-nowrap text-white z-30 shadow-xl">
                    {dev.name} ({dev.signalStrength} dBm)
                  </div>
                </button>
              );
            })}

            <div className="mt-auto z-10 text-center space-y-1">
              <p className="font-mono text-[10px] uppercase text-blue-400 tracking-wider flex items-center justify-center gap-1.5 font-bold">
                <Radio className="w-3.5 h-3.5 animate-pulse text-blue-400" />
                BlurBubble Radar
              </p>
              <p className="text-[9px] text-slate-500 font-mono">Scanning nearby hardware nodes...</p>
            </div>
          </div>

          {/* Scanned Devices List & Details Split-View */}
          <div className="flex-1 bg-slate-900/10 border border-slate-800/60 rounded-xl p-3 sm:p-4 flex flex-col overflow-hidden min-h-[380px] lg:min-h-0">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-2.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Nearby Broadcast Modules ({scannedDevices.length})
              </span>
              <button
                id="toggle-ble-scanner-service"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsScannerServiceRunning(!isScannerServiceRunning);
                }}
                className={`px-2.5 py-1 rounded text-[9px] font-mono font-bold uppercase border tracking-wider transition-all flex items-center gap-1.5 ${
                  isScannerServiceRunning
                    ? 'bg-blue-500/15 border-blue-500/30 text-blue-400 animate-pulse'
                    : 'bg-slate-850 border-slate-800 text-slate-500 hover:text-slate-400 hover:bg-slate-800'
                }`}
                title={isScannerServiceRunning ? 'Pause Bluetooth scanner service' : 'Start Bluetooth scanner service'}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isScannerServiceRunning ? 'bg-blue-400 animate-ping' : 'bg-slate-500'}`} />
                Scanner Service: {isScannerServiceRunning ? 'ACTIVE' : 'PAUSED'}
              </button>
            </div>

            <div className="space-y-2 overflow-y-auto max-h-[220px] lg:max-h-[180px] flex-1 pr-1 border-b border-slate-900/65 pb-3 mb-3">
              {scannedDevices.map((dev) => {
                const isSelected = selectedScannerDevice === dev.id;
                return (
                  <div
                    key={dev.id}
                    onClick={() => setSelectedScannerDevice(dev.id)}
                    className={`w-full text-left p-2.5 rounded-lg border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-950/20 border-blue-500/40 text-white shadow-lg'
                        : 'bg-slate-950/30 border-slate-900 text-slate-400 hover:bg-slate-900/20 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded bg-slate-900 border border-slate-800 flex items-center justify-center text-xs shrink-0">
                        {dev.type === 'glasses' ? '🕶️' : dev.type === 'camera' ? '📷' : dev.type === 'drone' ? '🚁' : dev.type === 'smart_tv' ? '📺' : '📱'}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold truncate text-white">{dev.name}</h4>
                        <p className="text-[9px] text-slate-500 font-mono truncate">{dev.mac} • {dev.channel}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-right font-mono text-[9px] sm:block">
                        <span className={`${dev.signalStrength > -60 ? 'text-emerald-400 font-bold' : dev.signalStrength > -75 ? 'text-amber-400' : 'text-slate-500'}`}>
                          {dev.signalStrength} dBm
                        </span>
                      </div>

                      {dev.complianceStatus === 'unrestricted' ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleBroadcastShield(dev.id);
                          }}
                          className="min-h-[36px] sm:min-h-0 px-3 py-1.5 bg-red-500 hover:bg-emerald-500 text-white font-extrabold text-[10px] rounded border border-red-400 hover:border-emerald-400 transition flex items-center gap-1 shadow-md shadow-red-500/10"
                          title="Enforce immediate face-blurring opt-out on this device stream"
                        >
                          <Shield className="w-3 h-3" />
                          Broadcast Shield
                        </button>
                      ) : dev.complianceStatus === 'handshaking' ? (
                        <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[9px] font-bold rounded animate-pulse">
                          <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                          Connecting...
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 px-2.5 py-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[9px] font-bold rounded">
                          <CheckCircle className="w-2.5 h-2.5 text-emerald-400" />
                          Shield Active
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Device Signal Inspector Panel */}
            <div className="flex-1 min-h-0">
              {selectedScannerDevice ? (
                (() => {
                  const dev = scannedDevices.find((d) => d.id === selectedScannerDevice);
                  if (!dev) return null;
                  const distance = parseFloat((Math.abs(dev.signalStrength + 30) * 0.12).toFixed(1));
                  return (
                    <div className="bg-slate-950/80 border border-slate-900 rounded-xl p-3 h-full flex flex-col justify-between font-mono text-[10px]">
                      <div className="flex justify-between items-center border-b border-slate-900 pb-1.5 mb-2 gap-2">
                        <span className="text-blue-400 font-bold uppercase tracking-wider flex items-center gap-1.5 truncate">
                          <Activity className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          Signal Decryption Inspector
                        </span>
                        <span className="text-[8px] bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded border border-slate-850 shrink-0">
                          {dev.mac}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-2">
                        <div className="bg-slate-900/40 p-1.5 rounded border border-slate-900">
                          <span className="text-slate-500 block text-[8px] uppercase">Bystander Dist.</span>
                          <span className="text-slate-200 font-bold block mt-0.5">{distance} Meters</span>
                        </div>
                        <div className="bg-slate-900/40 p-1.5 rounded border border-slate-900">
                          <span className="text-slate-500 block text-[8px] uppercase">Radio Band</span>
                          <span className="text-slate-200 font-bold block mt-0.5 truncate">{dev.channel}</span>
                        </div>
                        <div className="bg-slate-900/40 p-1.5 rounded border border-slate-900">
                          <span className="text-slate-500 block text-[8px] uppercase">Signal Power</span>
                          <span className={`font-bold block mt-0.5 ${dev.signalStrength > -60 ? 'text-emerald-400' : dev.signalStrength > -75 ? 'text-amber-400' : 'text-slate-500'}`}>
                            {dev.signalStrength} dBm
                          </span>
                        </div>
                        <div className="bg-slate-900/40 p-1.5 rounded border border-slate-900">
                          <span className="text-slate-500 block text-[8px] uppercase">Handshake RFC</span>
                          <span className="text-blue-400 font-bold block mt-0.5">BB-BLE-v1 Compliant</span>
                        </div>
                      </div>

                      <div className="bg-slate-900/30 border border-slate-900 p-2 rounded-lg space-y-1.5 mb-2 flex-1 flex flex-col justify-center">
                        <div className="flex justify-between text-[8px] text-slate-500 gap-2">
                          <span>Signal Attenuation Gauge</span>
                          <span className="font-semibold text-slate-300 text-right">
                            {dev.signalStrength > -60 ? 'Excellent Coverage' : dev.signalStrength > -75 ? 'Average Penetration' : 'Fading Boundary Edge'}
                          </span>
                        </div>
                        <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden flex">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              dev.signalStrength > -60 ? 'bg-emerald-500' : dev.signalStrength > -75 ? 'bg-amber-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(10, (dev.signalStrength + 100) * 1.5))}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-900/85">
                        <span className="text-[8px] text-slate-500">
                          STATUS: {dev.complianceStatus === 'secured' ? '🔒 SECURE CRYPTO SYNCED' : '⚠️ UNPROTECTED FEED'}
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setScannedDevices((prev) => prev.map((d) => (d.id === dev.id ? { ...d, signalStrength: Math.min(-30, d.signalStrength + 8) } : d)));
                              playHudSound('beep');
                            }}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded text-[9px] font-bold uppercase transition"
                            title="Amplify broadcast energy to align coverage boundaries"
                          >
                            ⚡ Boost Power
                          </button>
                          {dev.complianceStatus === 'unrestricted' && (
                            <button
                              type="button"
                              onClick={() => handleBroadcastShield(dev.id)}
                              className="px-2.5 py-1 bg-blue-500/20 hover:bg-blue-500/35 border border-blue-500/30 text-blue-400 rounded text-[9px] font-bold uppercase transition"
                            >
                              🔒 Send Opt-Out
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="h-full border border-dashed border-slate-850 rounded-xl p-4 flex flex-col items-center justify-center text-center text-slate-500 font-mono text-[9px] leading-normal">
                  <Radio className="w-6 h-6 text-slate-600 mb-1 animate-pulse" />
                  <span>Select a broadcast module on the radar or the list to audit encryption packet streams and coverage coordinates.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="z-10 flex flex-col md:flex-row gap-5 flex-1 items-stretch md:overflow-hidden min-h-0">
          {/* Left Column: Cam Viewfinder / Scanner Overlay */}
          <div className="flex-1 w-full md:max-w-sm bg-slate-900/20 border border-slate-800/80 rounded-xl p-4 flex flex-col items-center justify-center relative overflow-hidden shrink-0 min-h-[280px]">
            <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-emerald-500/60 rounded-tl pointer-events-none" />
            <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-emerald-500/60 rounded-tr pointer-events-none" />
            <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-emerald-500/60 rounded-bl pointer-events-none" />
            <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-emerald-500/60 rounded-br pointer-events-none" />

            {isQrScanning ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 p-4">
                <motion.div
                  className="absolute left-0 right-0 h-[2px] bg-red-500 shadow-[0_0_8px_#ef4444] z-20 pointer-events-none"
                  animate={{ top: ['15%', '85%', '15%'] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                />

                {isRealCameraActive && (
                  <div className="absolute top-4 left-4 z-30 flex flex-col items-start gap-1 select-none">
                    <div className="bg-slate-950/90 border border-slate-800 rounded-md p-0.5 flex items-center gap-0.5 shadow-xl">
                      <button
                        type="button"
                        onClick={() => {
                          setQrFacingMode('user');
                          setSelectedQrCameraId('');
                        }}
                        className={`px-2 py-1 rounded text-[8px] font-mono font-bold transition-all uppercase cursor-pointer ${
                          qrFacingMode === 'user' && !selectedQrCameraId
                            ? 'bg-emerald-500 text-slate-950 font-extrabold shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Front
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQrFacingMode('environment');
                          setSelectedQrCameraId('');
                        }}
                        className={`px-2 py-1 rounded text-[8px] font-mono font-bold transition-all uppercase cursor-pointer ${
                          qrFacingMode === 'environment' && !selectedQrCameraId
                            ? 'bg-emerald-500 text-slate-950 font-extrabold shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Back
                      </button>
                    </div>
                  </div>
                )}

                {isRealCameraActive ? (
                  <video
                    ref={qrVideoRef}
                    className={`w-full h-full object-cover rounded-lg opacity-85 ${qrFacingMode === 'user' && !selectedQrCameraId ? 'scale-x-[-1]' : ''}`}
                    playsInline
                    muted
                  />
                ) : (
                  <div className="relative w-44 h-44 border border-dashed border-emerald-500/40 rounded-xl flex flex-col items-center justify-center overflow-hidden bg-slate-900/60">
                    <div className="absolute inset-3 border border-emerald-500/20 rounded-lg flex items-center justify-center">
                      <div className="w-28 h-28 opacity-40 flex flex-wrap p-2 gap-1 bg-slate-950 rounded">
                        {Array.from({ length: 36 }).map((_, i) => {
                          const isCorner = i === 0 || i === 5 || i === 30 || i === 35;
                          return (
                            <div
                              key={i}
                              className={`w-3.5 h-3.5 rounded-sm ${
                                isCorner ? 'bg-emerald-400 border-2 border-slate-950' : (i * 7) % 5 > 1 ? 'bg-slate-800' : 'bg-transparent'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/0 via-emerald-500/5 to-emerald-500/0 animate-pulse pointer-events-none" />
                  </div>
                )}

                {qrScanProgress !== null && (
                  <div className="absolute inset-x-4 bottom-4 bg-slate-950/95 border border-slate-850 p-3 rounded-xl space-y-1.5 z-30 shadow-2xl">
                    <div className="flex justify-between items-center text-[9px] font-mono font-bold uppercase tracking-wider">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
                        {qrScanMessage}
                      </span>
                      <span className="text-emerald-400 font-mono text-xs">{qrScanProgress}%</span>
                    </div>
                    <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-150" style={{ width: `${qrScanProgress}%` }} />
                    </div>
                  </div>
                )}
              </div>
            ) : qrScanResult ? (
              <div className="z-10 flex flex-col items-center justify-center p-4 text-center space-y-3.5 w-full">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 animate-bounce">
                  <Check className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-bold font-mono text-emerald-400 uppercase tracking-widest bg-emerald-500/5 border border-emerald-500/15 px-2 py-0.5 rounded-full">
                    Accessory Registered
                  </span>
                  <h4 className="text-xs font-bold text-white mt-1">{qrScanResult.name.split(' (')[0]}</h4>
                  <p className="text-[8px] font-mono text-slate-400">
                    MAC: <span className="text-slate-200">{qrScanResult.mac}</span>
                  </p>
                </div>

                <div className="bg-slate-950/80 border border-slate-850 p-2.5 rounded-xl w-full text-left font-mono space-y-1 text-[8px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">ENCRYPTION:</span>
                    <span className="text-emerald-400 font-bold">AES-GCM 256</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">DYNAMIC PASS:</span>
                    <span className="text-slate-300">0x{qrScanResult.code.replace('BB-', '')}FF9D</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">SIGNAL CH:</span>
                    <span className="text-slate-300">{qrScanResult.channel}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setQrScanResult(null)}
                  className="min-h-[40px] px-3 py-1.5 bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 rounded-lg text-[9px] font-bold font-mono uppercase tracking-wider transition-all duration-150 cursor-pointer"
                >
                  Scan Next Label
                </button>
              </div>
            ) : (
              <div className="z-10 flex flex-col items-center text-center space-y-3 w-full">
                <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-800/80 flex items-center justify-center text-slate-500 relative">
                  <QrCode className="w-8 h-8 text-slate-400/80" />
                  <div className="absolute inset-1.5 border border-dashed border-slate-800 rounded-lg pointer-events-none" />
                </div>
                <div className="space-y-1 max-w-[220px]">
                  <p className="font-mono text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Compliance QR Scanner</p>
                  <p className="text-[9px] text-slate-400 leading-normal">
                    Aim your camera at the companion QR label on any compliant third-party accessory to initiate secure hardware linking.
                  </p>
                </div>
                <div className="space-y-2 pt-1 w-full">
                  <button
                    type="button"
                    onClick={() => handleStartQrLink(selectedQrHardwareId)}
                    className="w-full min-h-[44px] py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-[11px] rounded-lg tracking-wider uppercase transition shadow-md shadow-emerald-500/10 cursor-pointer flex items-center justify-center gap-1.5 font-sans"
                  >
                    <Scan className="w-3.5 h-3.5" />
                    Scan Device Label
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsRealCameraActive((prev) => !prev)}
                    className={`w-full min-h-[38px] py-1.5 border rounded-lg text-[9px] font-mono font-bold uppercase transition flex items-center justify-center gap-1.5 ${
                      isRealCameraActive
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:bg-slate-850 hover:text-slate-300'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isRealCameraActive ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
                    Webcam: {isRealCameraActive ? 'CONNECTED' : 'DISCONNECTED (MOCK MODE)'}
                  </button>

                  {isRealCameraActive && (
                    <div className="space-y-1.5 border border-slate-850 rounded-lg p-2 bg-slate-950/40 font-mono text-[8px] w-full text-left">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 uppercase font-bold tracking-wider">Lens Direction:</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setQrFacingMode('user');
                              setSelectedQrCameraId('');
                            }}
                            className={`px-2 py-1 rounded text-[8px] font-bold uppercase transition cursor-pointer ${
                              qrFacingMode === 'user' && !selectedQrCameraId
                                ? 'bg-emerald-500 text-slate-950 font-extrabold'
                                : 'bg-slate-900 border border-slate-850 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            Front
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setQrFacingMode('environment');
                              setSelectedQrCameraId('');
                            }}
                            className={`px-2 py-1 rounded text-[8px] font-bold uppercase transition cursor-pointer ${
                              qrFacingMode === 'environment' && !selectedQrCameraId
                                ? 'bg-emerald-500 text-slate-950 font-extrabold'
                                : 'bg-slate-900 border border-slate-850 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            Back
                          </button>
                        </div>
                      </div>

                      {availableCameras.length > 0 && (
                        <div className="flex items-center gap-1 mt-1 justify-between">
                          <span className="text-slate-400 uppercase font-bold tracking-wider">Device:</span>
                          <select
                            id="qr-device-select"
                            value={selectedQrCameraId}
                            onChange={(e) => setSelectedQrCameraId(e.target.value)}
                            className="bg-slate-900 border border-slate-850 text-slate-300 rounded font-mono text-[9px] font-bold py-1 px-1.5 outline-none focus:ring-0 max-w-[150px] cursor-pointer"
                          >
                            <option value="" className="bg-slate-900 text-slate-300">
                              Auto ({qrFacingMode === 'user' ? 'Front' : 'Back'})
                            </option>
                            {availableCameras.map((device, i) => (
                              <option key={device.deviceId} value={device.deviceId} className="bg-slate-950 text-slate-300">
                                {device.label || `Camera ${i + 1}`}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Smart Hardware list selector and linked gear */}
          <div className="flex-1 bg-slate-900/10 border border-slate-800/60 rounded-xl p-4 flex flex-col overflow-hidden justify-between h-full min-h-0">
            <div className="space-y-2">
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">
                Select Third-Party Hardware to Scan
              </span>
              <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                {compatibleHardwares.map((hw) => {
                  const isSelected = selectedQrHardwareId === hw.id;
                  return (
                    <div
                      key={hw.id}
                      onClick={() => {
                        setSelectedQrHardwareId(hw.id);
                        setQrScanResult(null);
                      }}
                      className={`w-full p-2 rounded-lg border transition flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-950/15 border-emerald-500/40 text-white'
                          : 'bg-slate-950/30 border-slate-900 text-slate-400 hover:bg-slate-900/20'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded bg-slate-900 border border-slate-800 flex items-center justify-center text-xs shrink-0">
                          {hw.type === 'glasses' ? '🕶️' : hw.type === 'camera' ? '📷' : '🚁'}
                        </div>
                        <div className="min-w-0">
                          <h5 className="text-[10px] font-bold truncate text-white">{hw.name.split(' (')[0]}</h5>
                          <p className="text-[7.5px] text-slate-500 font-mono truncate">{hw.mac} • Code: {hw.code}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedQrHardwareId(hw.id);
                          handleStartQrLink(hw.id);
                        }}
                        className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[9px] font-extrabold uppercase rounded transition shrink-0 cursor-pointer"
                      >
                        Link
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-2.5 border-t border-slate-900/80 flex-1 flex flex-col justify-between min-h-0 mt-3">
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                Active QR Secured Accessory Registry ({linkedQrDevices.length})
              </span>
              <div className="space-y-1 overflow-y-auto flex-1 pr-1 min-h-[60px]">
                {linkedQrDevices.length === 0 ? (
                  <div className="border border-dashed border-slate-800 rounded-lg p-2.5 text-center text-slate-500 text-[9px] font-mono leading-normal flex items-center justify-center h-full">
                    ℹ️ Connect smart tag identifiers via the QR viewfinder to add them to your compliant opt-out group.
                  </div>
                ) : (
                  linkedQrDevices.map((dev, i) => (
                    <div key={i} className="bg-slate-950/80 border border-slate-900/50 p-2 rounded-lg flex items-center justify-between gap-2 text-[9px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span>{dev.type === 'glasses' ? '🕶️' : dev.type === 'camera' ? '📷' : '🚁'}</span>
                        <div className="truncate min-w-0">
                          <span className="text-white font-semibold block leading-tight truncate">{dev.name.split(' (')[0]}</span>
                          <span className="text-[8px] text-slate-500 font-mono">{dev.mac} • ID: {dev.code}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 text-emerald-400 font-bold bg-emerald-500/5 px-1.5 py-0.5 border border-emerald-500/10 rounded">
                        <CheckCircle className="w-2.5 h-2.5 text-emerald-400" />
                        <span>SECURED</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export interface GlassesScannerInspectorProps {
  scannedDevices: ScannedHardwareDevice[];
  selectedScannerDevice: string | null;
  handshakeProgress: number | null;
  handshakeLogs: string[];
  setScannedDevices: React.Dispatch<React.SetStateAction<ScannedHardwareDevice[]>>;
  setHandshakeProgress: React.Dispatch<React.SetStateAction<number | null>>;
  setHandshakeLogs: React.Dispatch<React.SetStateAction<string[]>>;
  handleBroadcastShield: (deviceId: string) => void;
  triggerHandshakeSimulation: (deviceId: string) => void;
}

export const GlassesScannerInspector: React.FC<GlassesScannerInspectorProps> = ({
  scannedDevices,
  selectedScannerDevice,
  handshakeProgress,
  handshakeLogs,
  setScannedDevices,
  setHandshakeProgress,
  setHandshakeLogs,
  handleBroadcastShield,
  triggerHandshakeSimulation,
}) => {
  const dev = scannedDevices.find((d) => d.id === selectedScannerDevice);
  if (!dev) {
    return (
      <div className="border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-500 space-y-2">
        <Radio className="w-6 h-6 mx-auto text-slate-600" />
        <p className="text-xs">No Device Selected</p>
        <p className="text-[10px] text-slate-600">Select any recording device on the scan list or radar sweep to inspect.</p>
      </div>
    );
  }

  const signalPower = dev.signalStrength;
  let efficacyPercentage = Math.round(100 - (Math.abs(signalPower) - 30) * 1.2);
  efficacyPercentage = Math.max(12, Math.min(efficacyPercentage, 99));

  let efficacyLabel = 'Excellent / Line of Sight';
  let efficacyColor = 'text-emerald-400';
  if (signalPower < -75) {
    efficacyLabel = 'Weak / Path Attenuation';
    efficacyColor = 'text-amber-500';
  } else if (signalPower < -60) {
    efficacyLabel = 'Good / Standard Range';
    efficacyColor = 'text-blue-400';
  }

  return (
    <motion.div
      key={dev.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4 font-sans"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Node Inspector</h4>
          <p className="text-sm font-bold text-white mt-0.5 truncate">{dev.name}</p>
        </div>
        <span
          className={`px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase shrink-0 ${
            dev.complianceStatus === 'secured'
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              : dev.complianceStatus === 'handshaking'
                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse'
                : 'bg-red-500/10 text-red-400 border border-red-500/20'
          }`}
        >
          {dev.complianceStatus.toUpperCase()}
        </span>
      </div>

      <div className="bg-slate-900/40 border border-slate-850 rounded-lg p-3 space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-slate-400">Transmission Efficacy:</span>
          <span className={`${efficacyColor} font-mono`}>{efficacyPercentage}%</span>
        </div>
        <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              signalPower > -60 ? 'bg-emerald-400' : signalPower > -75 ? 'bg-blue-400' : 'bg-amber-500'
            }`}
            style={{ width: `${efficacyPercentage}%` }}
          />
        </div>
        <p className="text-[10px] text-slate-500 leading-normal flex items-center gap-1 font-mono">
          <Zap className="w-3 h-3 text-amber-400 shrink-0" />
          <span>Quality: {efficacyLabel} ({dev.signalStrength} dBm)</span>
        </p>
      </div>

      <div className="space-y-2">
        {dev.complianceStatus === 'unrestricted' && (
          <div className="flex flex-col gap-2">
            <button
              id="broadcast-shield-btn-inspector"
              type="button"
              onClick={() => handleBroadcastShield(dev.id)}
              className="w-full min-h-[44px] bg-red-500 hover:bg-red-600 text-white font-extrabold text-xs py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition uppercase tracking-wide shadow-md shadow-red-500/15 border border-red-400/50 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-white" />
              Broadcast Shield (One-Tap Blur)
            </button>
            <button
              id="init-handshake-btn"
              type="button"
              onClick={() => triggerHandshakeSimulation(dev.id)}
              className="w-full min-h-[42px] bg-slate-900 hover:bg-slate-850 text-blue-400 border border-slate-850 hover:border-slate-800 font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition uppercase tracking-wide cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current text-blue-400" />
              Run Handshake Check
            </button>
          </div>
        )}

        {dev.complianceStatus === 'handshaking' && handshakeProgress !== null && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
              <span className="flex items-center gap-1">
                <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                Negotiating...
              </span>
              <span>{handshakeProgress}%</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
              <div className="bg-amber-400 h-full transition-all duration-300" style={{ width: `${handshakeProgress}%` }} />
            </div>
          </div>
        )}

        {dev.complianceStatus === 'secured' && (
          <div className="space-y-2">
            <div className="bg-emerald-950/10 border border-emerald-900/50 rounded-lg p-3 text-center space-y-1">
              <CheckCircle className="w-5 h-5 mx-auto text-emerald-400" />
              <p className="text-xs font-bold text-white uppercase tracking-wide">Optical Compliance Active</p>
              <p className="text-[10px] text-slate-400 leading-normal">Censor mask is being enforced on this node&apos;s live video stream buffer.</p>
            </div>
            <button
              id="reset-handshake-btn"
              type="button"
              onClick={() => {
                setScannedDevices((prev) => prev.map((d) => (d.id === dev.id ? { ...d, complianceStatus: 'unrestricted', complianceType: 'none' } : d)));
                setHandshakeProgress(null);
                setHandshakeLogs([]);
              }}
              className="w-full min-h-[40px] bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 text-[10px] py-1.5 rounded transition font-semibold cursor-pointer"
            >
              Reset Device Connection
            </button>
          </div>
        )}
      </div>

      {handshakeLogs.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider font-mono">Packet Console Logs</span>
          <div className="bg-black/80 border border-slate-900 rounded-lg p-2.5 max-h-32 overflow-y-auto font-mono text-[9px] text-slate-400 space-y-1">
            {handshakeLogs.map((logStr, i) => (
              <p key={i} className={logStr.includes('✅') ? 'text-emerald-400' : logStr.includes('🛡️') ? 'text-blue-400' : 'text-slate-400'}>
                {logStr}
              </p>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};
