import { Activity, Bluetooth, Cpu, RefreshCw, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { CitizenState, DetectionLog, PrivacyLevel, RegisteredEntity } from '../../types';

const WebSerialProvisioner = lazy(() => import('../WebSerialProvisioner'));

interface GattCharacteristicLike {
  readValue(): Promise<DataView>;
}

interface GattServiceLike {
  getCharacteristic(name: string): Promise<GattCharacteristicLike>;
}

interface GattServerLike {
  connected: boolean;
  getPrimaryService(name: string): Promise<GattServiceLike>;
}

interface ExtendedBleDevice extends BluetoothDeviceLike {
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

interface DiscoveredBleDevice {
  id: string;
  name: string;
  mac: string;
  type: RegisteredEntity['type'];
  rssi: number;
  desc: string;
  nativeDevice?: ExtendedBleDevice;
}

interface BeaconPairingSubTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onNavigateTab: (tab: 'overview') => void;
  onAddLog?: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

export const BeaconPairingSubTab: React.FC<BeaconPairingSubTabProps> = ({
  state,
  onChange,
  onNavigateTab,
  onAddLog,
  playLocalSoundTest,
}) => {
  const [isBleScanning, setIsBleScanning] = useState(false);
  const [bleProgress, setBleProgress] = useState(0);
  const [discoveredBleDevices, setDiscoveredBleDevices] = useState<DiscoveredBleDevice[]>([]);
  const [pairingBleDevice, setPairingBleDevice] = useState<DiscoveredBleDevice | null>(null);
  const [handshakeStepIdx, setHandshakeStepIdx] = useState<number>(-1);
  const [realBleError, setRealBleError] = useState<string | null>(null);
  const [handshakeLogs, setHandshakeLogs] = useState<string[]>([]);
  const [pairingSuccess, setPairingSuccess] = useState(false);
  const [pairedDeviceName, setPairedDeviceName] = useState('');
  const [realBleBatteryLevel, setRealBleBatteryLevel] = useState<number | null>(null);
  const bleDisconnectCleanupRef = useRef<(() => void) | null>(null);
  const [pairingSubTab, setPairingSubTab] = useState<'console' | 'diagnostics'>('console');
  const [selectedDiagDeviceId, setSelectedDiagDeviceId] = useState<string | null>(null);
  const [isPingTesting, setIsPingTesting] = useState(false);
  const [pingProgress, setPingProgress] = useState(0);
  const [pingLogs, setPingLogs] = useState<string[]>([]);
  const [txPowerSettings, setTxPowerSettings] = useState<Record<string, 'low' | 'medium' | 'high'>>({});
  const [pairedDeviceType, setPairedDeviceType] = useState<RegisteredEntity['type']>('smart_tag');
  const [pairedDevicePrivacy, setPairedDevicePrivacy] = useState<PrivacyLevel>('magic_removal');
  const [fwFlashStatus, setFwFlashStatus] = useState<'idle' | 'running' | 'success'>('idle');
  const [fwFlashProgress, setFwFlashProgress] = useState(0);
  const [fwFlashLogs, setFwFlashLogs] = useState<string[]>([]);

  useEffect(() => {
    return () => {
      bleDisconnectCleanupRef.current?.();
    };
  }, []);

  const startBleScan = () => {
    setIsBleScanning(true);
    setBleProgress(0);
    setDiscoveredBleDevices([]);
    setPairingBleDevice(null);
    setPairingSuccess(false);
    setRealBleError(null);

    const interval = setInterval(() => {
      setBleProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsBleScanning(false);
          setDiscoveredBleDevices([
            { id: 'ble-dev-1', name: 'BlurBubble Beacon v1-7A2F', mac: '00:1A:7D:DA:71:11', type: 'smart_tag', rssi: -48, desc: 'Simulated broadcast badge' },
            { id: 'ble-dev-2', name: 'BlurBubble KeyFob-1D90', mac: '24:0A:C4:F9:82:C4', type: 'key_fob', rssi: -62, desc: 'Simulated keychain toggle' },
            { id: 'ble-dev-3', name: 'BlurBubble Tag v2-C93B', mac: '80:E6:50:1C:BF:10', type: 'smart_tag', rssi: -75, desc: 'Simulated stitch-in fabric tag' },
          ]);
          return 100;
        }
        return prev + 10;
      });
    }, 220);
  };

  const startRealBleScan = async () => {
    if (typeof navigator === 'undefined' || !navigator.bluetooth) {
      setRealBleError('Web Bluetooth API is not supported in this browser or context (requires Chromium + HTTPS).');
      setIsBleScanning(false);
      return;
    }

    setIsBleScanning(true);
    setBleProgress(15);
    setDiscoveredBleDevices([]);
    setPairingBleDevice(null);
    setPairingSuccess(false);
    setRealBleError(null);

    try {
      setBleProgress(45);
      const device = (await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['battery_service', 'device_information', 0xfd70, 0xfe69, 0xfd23, '0000fd70-0000-1000-8000-00805f9b34fb'],
      })) as ExtendedBleDevice;

      setBleProgress(100);
      setIsBleScanning(false);
      const deviceId = device.id || `ble-${Date.now()}`;
      setDiscoveredBleDevices([
        {
          id: deviceId,
          name: device.name || 'Unidentified BlurBubble Beacon',
          mac: device.id ? `BLE:${String(device.id).slice(0, 12)}` : 'BLE_GATT_DEVICE',
          type: 'smart_tag',
          rssi: -55,
          desc: 'Physical BLE peripheral queried via Web Bluetooth API',
          nativeDevice: device,
        },
      ]);
    } catch (err: unknown) {
      const errObj = err as { name?: string; message?: string };
      const isCancelled = errObj?.name === 'NotFoundError' || errObj?.message?.includes('User cancelled');
      setRealBleError(isCancelled ? 'Device selection cancelled or no hardware chosen.' : errObj?.message || 'Bluetooth scan cancelled.');
      setIsBleScanning(false);
    }
  };

  const runHandshakeSequence = async (device: DiscoveredBleDevice) => {
    setPairingBleDevice(device);
    setHandshakeStepIdx(0);
    setPairingSuccess(false);
    setRealBleBatteryLevel(null);
    setPairedDeviceName(device.name.replace(/ v\d-\w+|-\w+/, ''));
    setPairedDeviceType(device.type);

    const steps = [
      'Establishing BLE GATT Connection...',
      'Discovering Opt-Out Service (0xFD70)...',
      'Querying Battery Service (0x180F)...',
      'Exchanging rotating token keys...',
      'Handshake completed!',
    ];

    setHandshakeLogs([`[INFO] Starting handshake with ${device.name}...`]);

    if (device.nativeDevice?.gatt) {
      try {
        bleDisconnectCleanupRef.current?.();
        const nativeDev = device.nativeDevice;
        const onDisconnected = () => setHandshakeLogs((prev) => [...prev, `[WARN] BLE peripheral disconnected.`]);
        if (typeof nativeDev.addEventListener === 'function') {
          nativeDev.addEventListener('gattserverdisconnected', onDisconnected);
          bleDisconnectCleanupRef.current = () => nativeDev.removeEventListener?.('gattserverdisconnected', onDisconnected);
        }

        const server = (await nativeDev.gatt!.connect()) as GattServerLike;
        setHandshakeStepIdx(1);
        setHandshakeLogs((prev) => [...prev, `[SUCCESS] GATT Server Connected: ${server.connected}`]);

        let measuredBattery: number | null = null;
        try {
          const battSvc = await server.getPrimaryService('battery_service');
          const battChar = await battSvc.getCharacteristic('battery_level');
          const battView = await battChar.readValue();
          measuredBattery = battView.getUint8(0);
          setRealBleBatteryLevel(measuredBattery);
          setHandshakeLogs((prev) => [...prev, `[GATT] Battery Service (0x180F): ${measuredBattery}%`]);
        } catch {
          setHandshakeLogs((prev) => [...prev, `[GATT] Battery Service not exposed by device.`]);
        }

        setHandshakeStepIdx(steps.length - 1);
        setPairingSuccess(true);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Bluetooth error';
        setHandshakeLogs((prev) => [...prev, `[ERROR] GATT connection aborted: ${msg}`]);
      }
    } else {
      let currentStep = 0;
      const interval = setInterval(() => {
        if (currentStep < steps.length) {
          setHandshakeStepIdx(currentStep);
          setHandshakeLogs((prev) => [...prev, `[SECURE] ${steps[currentStep]}`]);
          currentStep++;
        } else {
          clearInterval(interval);
          setPairingSuccess(true);
        }
      }, 450);
    }
  };

  const handleRegisterPairedDevice = () => {
    if (!pairedDeviceName.trim()) return;
    const isNativeHardware = Boolean(pairingBleDevice?.nativeDevice);
    const resolvedBattery = isNativeHardware ? realBleBatteryLevel ?? 100 : Math.floor(Math.random() * 20) + 80;
    const newDevice: RegisteredEntity = {
      id: (isNativeHardware ? 'ble-' : 'tag-') + Date.now(),
      name: pairedDeviceName,
      type: pairedDeviceType,
      isActive: true,
      privacyLevel: pairedDevicePrivacy,
      signalStrength: pairingBleDevice?.rssi || -60,
      batteryPercent: resolvedBattery,
    };
    onChange({ ...state, registeredEntities: [...state.registeredEntities, newDevice] });
    setPairingBleDevice(null);
    setPairingSuccess(false);
    onNavigateTab('overview');
  };

  const runFirmwareFlash = () => {
    if (fwFlashStatus === 'running') return;
    setFwFlashStatus('running');
    setFwFlashProgress(0);
    setFwFlashLogs(['[SYSTEM] Starting simulated calibration check...']);
    const messages = ['[RF-CORE] Querying PLL register...', '[MEM] Sector verification OK.', '[ALIGN] Advertising window 150ms aligned.', '[SYSTEM] Calibration complete.'];
    let currentStep = 0;
    const interval = setInterval(() => {
      currentStep++;
      setFwFlashProgress(Math.min(100, Math.round((currentStep / messages.length) * 100)));
      if (currentStep <= messages.length) setFwFlashLogs((prev) => [...prev, messages[currentStep - 1]]);
      if (currentStep >= messages.length) {
        clearInterval(interval);
        setFwFlashStatus('success');
        onAddLog?.({ deviceModel: 'BlurBubble Transceiver Core', action: 'discovered', shieldApplied: 'CALIBRATION_SEQUENCE_COMPLETED', distance: 0, rotatedId: '0xF3A9B2' });
      }
    }, 350);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
            <Bluetooth className="w-4 h-4 text-blue-400" />
            BLE Hardware Pairing &amp; ESP32 USB Console
          </h3>
          <span className="text-[10px] font-mono text-emerald-400 font-bold">Real Web Bluetooth + Web Serial</span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Use <strong>Real Web Bluetooth Scan</strong> or the <strong>USB Web Serial Flasher</strong> to connect physical BLE / ESP32 hardware, or test locally with <strong>Simulate Spectrum Scan</strong>.
        </p>
      </div>

      <div className="flex border-b border-slate-900 pb-px gap-1">
        <button
          id="pairing-subtab-console-btn"
          type="button"
          onClick={() => { setPairingSubTab('console'); playLocalSoundTest('tactical_click', 50); }}
          className={`px-4 py-2 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
            pairingSubTab === 'console' ? 'border-blue-500 text-blue-400 font-mono' : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <Bluetooth className="w-3.5 h-3.5" />
          Sync &amp; Pair Console
        </button>
        <button
          id="pairing-subtab-diag-btn"
          type="button"
          onClick={() => {
            setPairingSubTab('diagnostics');
            playLocalSoundTest('tactical_click', 50);
            if (!selectedDiagDeviceId && state.registeredEntities?.length > 0) setSelectedDiagDeviceId(state.registeredEntities[0].id);
          }}
          className={`px-4 py-2 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
            pairingSubTab === 'diagnostics' ? 'border-emerald-500 text-emerald-400 font-mono' : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          <Activity className="w-3.5 h-3.5 text-emerald-400" />
          Peripheral Diagnostics
        </button>
      </div>

      {pairingSubTab === 'console' ? (
        <>
          {!pairingBleDevice ? (
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-6 space-y-6">
              <div className="flex flex-col items-center justify-center p-6 bg-slate-900/30 border border-slate-850 rounded-2xl min-h-[220px] text-center space-y-4">
                {isBleScanning ? (
                  <>
                    <h4 className="text-sm font-bold text-white uppercase tracking-wider">Scanning For Hardware...</h4>
                    <div className="w-48 bg-slate-850 h-1.5 rounded-full mx-auto overflow-hidden">
                      <motion.div className="bg-blue-500 h-full" initial={{ width: '0%' }} animate={{ width: `${bleProgress}%` }} />
                    </div>
                    <span className="text-[10px] font-mono text-blue-400 tabular-nums">{bleProgress}% Scan Progress</span>
                  </>
                ) : (
                  <>
                    <Bluetooth className="w-7 h-7 text-blue-400 mx-auto" />
                    <h4 className="text-sm font-bold text-white uppercase tracking-wider">BLE Scanner Ready</h4>
                    <div className="flex flex-col sm:flex-row items-center gap-3 justify-center">
                      <button
                        id="simulate-ble-scan"
                        type="button"
                        onClick={startBleScan}
                        className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-lg transition border border-slate-700 flex items-center gap-2 whitespace-nowrap"
                      >
                        <Bluetooth className="w-4 h-4 text-blue-400" />
                        Simulate Spectrum Scan
                      </button>
                      <button
                        id="real-ble-scan"
                        type="button"
                        onClick={startRealBleScan}
                        className="px-5 py-2 bg-blue-500 hover:bg-blue-600 text-white font-bold text-xs rounded-lg transition flex items-center gap-2 border border-blue-400 whitespace-nowrap"
                      >
                        <Zap className="w-4 h-4 text-yellow-300" />
                        Real Web Bluetooth Scan
                      </button>
                    </div>
                    {realBleError && (
                      <div className="text-[10px] text-amber-400 font-mono mt-2 max-w-sm mx-auto bg-amber-500/10 border border-amber-500/30 p-2.5 rounded-lg text-left">
                        {realBleError}
                      </div>
                    )}
                  </>
                )}
              </div>

              {discoveredBleDevices.length > 0 && !isBleScanning && (
                <div className="grid grid-cols-1 gap-3">
                  {discoveredBleDevices.map((device) => (
                    <div key={device.id} className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <span className="font-bold text-white text-xs block">{device.name}</span>
                        <p className="text-[11px] text-slate-400">{device.desc}</p>
                        <div className="flex items-center gap-3 text-[10px] text-slate-500 font-mono tabular-nums">
                          <span>MAC: {device.mac}</span>
                          <span>RSSI: {device.rssi} dBm</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => runHandshakeSequence(device)}
                        className="px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/25 font-bold text-xs rounded-lg transition whitespace-nowrap"
                      >
                        Initialize Pair
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-6 space-y-5">
              <div className="bg-slate-950/80 rounded-xl p-4 border border-slate-900 font-mono text-[11px] space-y-2 max-h-[200px] overflow-y-auto">
                {handshakeLogs.map((log, idx) => (
                  <div key={idx} className={log.includes('[SECURE]') || log.includes('[SUCCESS]') ? 'text-blue-400' : 'text-slate-400'}>
                    {log}
                  </div>
                ))}
                {!pairingSuccess && (
                  <div className="flex items-center gap-2 text-blue-400 tabular-nums">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    <span>Step {handshakeStepIdx + 1}...</span>
                  </div>
                )}
              </div>

              {pairingSuccess && (
                <div className="space-y-4 border-t border-slate-900 pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Registered Asset Name</label>
                      <input
                        type="text"
                        value={pairedDeviceName}
                        onChange={(e) => setPairedDeviceName(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Category</label>
                      <select
                        value={pairedDeviceType}
                        onChange={(e) => setPairedDeviceType(e.target.value as RegisteredEntity['type'])}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white"
                      >
                        <option value="smart_tag">Smart Tag</option>
                        <option value="key_fob">Key Fob</option>
                        <option value="prototype">Business Prototype</option>
                        <option value="artwork">Artwork / Media</option>
                        <option value="valuable">High-Value Asset</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Default Shield Style</label>
                      <select
                        value={pairedDevicePrivacy}
                        onChange={(e) => setPairedDevicePrivacy(e.target.value as PrivacyLevel)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white"
                      >
                        <option value="magic_removal">Magic Eraser</option>
                        <option value="strict_blur">Gaussian Blur</option>
                        <option value="pixelate">Mosaic Pixelation</option>
                        <option value="emoji">Emoji Overlay</option>
                        <option value="black_bar">Black-Bar Mask</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setPairingBleDevice(null)}
                      className="flex-1 py-2 rounded-lg bg-slate-900 text-slate-400 font-bold text-xs border border-slate-800 whitespace-nowrap"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleRegisterPairedDevice}
                      className="flex-1 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold text-xs whitespace-nowrap"
                    >
                      Save &amp; Arm Asset
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-slate-950/60 border border-slate-900 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">Transceiver Calibration (Simulated)</span>
                </div>
                {fwFlashStatus === 'idle' && (
                  <button
                    type="button"
                    onClick={runFirmwareFlash}
                    className="w-full py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-bold whitespace-nowrap"
                  >
                    Run Simulated Calibration Check
                  </button>
                )}
                {fwFlashStatus !== 'idle' && (
                  <div className="space-y-2 font-mono text-[10px]">
                    <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-emerald-400 h-full transition-all" style={{ width: `${fwFlashProgress}%` }} />
                    </div>
                    <div className="bg-slate-950 border border-slate-900 rounded p-2 text-emerald-400/90 space-y-1">
                      {fwFlashLogs.map((l, i) => (
                        <div key={i}>{l}</div>
                      ))}
                    </div>
                    {fwFlashStatus === 'success' && (
                      <button type="button" onClick={() => setFwFlashStatus('idle')} className="text-slate-400 hover:text-white underline">
                        Reset
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <Suspense fallback={null}>
            <WebSerialProvisioner state={state} onAddLog={onAddLog} />
          </Suspense>
        </>
      ) : (
        <div className="space-y-6">
          {!state.registeredEntities || state.registeredEntities.length === 0 ? (
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-8 text-center space-y-4">
              <h4 className="text-sm font-bold text-white uppercase">No Registered Beacons Found</h4>
              <button type="button" onClick={() => setPairingSubTab('console')} className="px-5 py-2 bg-blue-500 text-white font-bold text-xs rounded-lg">
                Go to Pairing Console
              </button>
            </div>
          ) : (
            (() => {
              const selectedDevice = state.registeredEntities.find((d) => d.id === selectedDiagDeviceId) || state.registeredEntities[0];
              const powerSetting = txPowerSettings[selectedDevice.id] || 'medium';
              const latencyVal = powerSetting === 'low' ? 24.5 : powerSetting === 'high' ? 4.2 : 12.8;
              return (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-4 space-y-4">
                    <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2">
                      <span className="text-[10px] text-slate-500 uppercase font-bold block font-mono">1. Select Peripheral</span>
                      {state.registeredEntities.map((dev) => (
                        <button
                          id={`diag-select-dev-${dev.id}`}
                          key={dev.id}
                          type="button"
                          onClick={() => setSelectedDiagDeviceId(dev.id)}
                          className={`w-full text-left p-3 rounded-lg border transition-all ${
                            selectedDevice.id === dev.id ? 'bg-emerald-500/10 border-emerald-500/30 text-white' : 'bg-slate-900/30 border-slate-850 text-slate-400'
                          }`}
                        >
                          <div className="flex justify-between items-center text-xs font-bold">
                            <span className="truncate">{dev.name}</span>
                            <span className="font-mono text-[10px] tabular-nums">{dev.batteryPercent}%</span>
                          </div>
                        </button>
                      ))}
                    </div>
                    <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2">
                      <span className="text-[10px] text-slate-500 uppercase font-bold block font-mono">2. TX Power Profile</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['low', 'medium', 'high'] as const).map((pow) => (
                          <button
                            id={`diag-tx-power-${pow}`}
                            key={pow}
                            type="button"
                            onClick={() => setTxPowerSettings({ ...txPowerSettings, [selectedDevice.id]: pow })}
                            className={`py-2 rounded-lg border text-[10px] font-bold uppercase ${
                              powerSetting === pow ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-400' : 'bg-slate-900/30 border-slate-850 text-slate-400'
                            }`}
                          >
                            {pow}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="lg:col-span-8 bg-slate-950 border border-slate-900 rounded-xl p-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4 tabular-nums">
                      <div className="bg-slate-900/40 border border-slate-850 rounded-xl p-4">
                        <span className="text-[10px] font-mono text-slate-500 uppercase block">Model RTT</span>
                        <span className="text-2xl font-bold font-mono text-white">{latencyVal.toFixed(1)} ms</span>
                      </div>
                      <div className="bg-slate-900/40 border border-slate-850 rounded-xl p-4">
                        <span className="text-[10px] font-mono text-slate-500 uppercase block">Battery</span>
                        <span className="text-2xl font-bold font-mono text-emerald-400">{selectedDevice.batteryPercent}%</span>
                      </div>
                    </div>
                    <button
                      id="run-diag-ping-test-btn"
                      type="button"
                      disabled={isPingTesting}
                      onClick={() => {
                        setIsPingTesting(true);
                        setPingProgress(0);
                        playLocalSoundTest('sonar_chime', 80);
                        let prog = 0;
                        const interval = setInterval(() => {
                          prog += 25;
                          setPingProgress(prog);
                          if (prog >= 100) {
                            clearInterval(interval);
                            setIsPingTesting(false);
                            setPingLogs((prev) => [`[COMPLETE] ${selectedDevice.name}: ${latencyVal.toFixed(1)} ms model RTT`, ...prev]);
                          }
                        }, 200);
                      }}
                      className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold py-2.5 rounded-lg text-xs uppercase tracking-wider whitespace-nowrap"
                    >
                      {isPingTesting ? `Testing (${pingProgress}%)...` : 'Trigger Diagnostic Ping Test'}
                    </button>
                    <div className="h-28 bg-black/60 p-3 rounded-lg border border-slate-900 font-mono text-[10px] overflow-y-auto space-y-1 text-slate-300">
                      {pingLogs.length > 0 ? pingLogs.map((l, i) => <div key={i}>{l}</div>) : <span className="text-slate-600">No logs yet.</span>}
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}
    </motion.div>
  );
};
