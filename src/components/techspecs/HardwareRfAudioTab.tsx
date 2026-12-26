import {
Activity,
AlertTriangle,
Battery,
Bluetooth,
CheckCircle2,
Edit2,
Radio,
RefreshCw,
Sliders,
Volume2,
Wifi,
} from 'lucide-react';
import { useEffect,useRef,useState } from 'react';
import { vocalScramblerAudio } from '../../lib/vocalScramblerAudio';
import { APP_VERSION_TAG } from '../../lib/appVersion';
import { FutureLabPanel } from './FutureLabPanel';

export function HardwareRfAudioTab() {
  const [rfFrequency, setRfFrequency] = useState<2.4 | 5.8>(2.4);
  const [rfBandwidth, setRfBandwidth] = useState<number>(40);
  const [rfAttenuation, setRfAttenuation] = useState<number>(10);

  const [scramblerActive, setScramblerActive] = useState<boolean>(false);
  const [scramblerLevel, setScramblerLevel] = useState<number>(65);
  const [scramblerMode, setScramblerMode] = useState<'white_noise' | 'ultrasonic' | 'spectral_inversion'>('white_noise');

  useEffect(() => {
    if (scramblerActive) {
      vocalScramblerAudio.start(scramblerMode, scramblerLevel);
    } else {
      vocalScramblerAudio.stop();
    }
    return () => {
      vocalScramblerAudio.stop();
    };
  }, [scramblerActive, scramblerMode, scramblerLevel]);

  const rfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!rfCanvasRef.current) return;
    const canvas = rfCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let offset = 0;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const width = canvas.width;
      const height = canvas.height;

      ctx.strokeStyle = 'rgba(6, 182, 212, 0.08)';
      ctx.lineWidth = 1;
      const gridSpacing = 20;
      for (let x = 0; x < width; x += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      ctx.lineWidth = 1.5;
      const waveColor = rfFrequency === 2.4 ? 'rgba(34, 211, 238, 0.85)' : 'rgba(168, 85, 247, 0.85)';
      ctx.strokeStyle = waveColor;

      const points: { x: number; y: number }[] = [];
      for (let x = 0; x < width; x++) {
        const frequencyScale = rfFrequency === 2.4 ? 0.04 : 0.08;
        const baseSine = Math.sin(x * frequencyScale + offset) * 12;
        const baseCos = Math.cos(x * 0.02 - offset * 0.5) * 6;
        const noiseFactor = rfAttenuation > 0 ? 15 / (rfAttenuation * 0.2 + 1) : 15;
        const noise = (Math.random() - 0.5) * noiseFactor;

        let beaconSpike = 0;
        const center = width / 2;
        const distFromCenter = Math.abs(x - center);
        const currentBandwidth = rfBandwidth || 40;
        if (distFromCenter < currentBandwidth) {
          const factor = Math.cos(((distFromCenter / currentBandwidth) * Math.PI) / 2);
          beaconSpike = factor * (50 + Math.sin(offset * 3) * 10);
        }

        let y = height - 40 - (baseSine + baseCos + noise + beaconSpike);
        if (y < 10) y = 10;
        if (y > height - 10) y = height - 10;
        points.push({ x, y });
      }

      ctx.beginPath();
      if (points.length > 0) {
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(points[i].x, points[i].y);
        }
      }
      ctx.stroke();

      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, rfFrequency === 2.4 ? 'rgba(34, 211, 238, 0.06)' : 'rgba(168, 85, 247, 0.06)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      if (points.length > 0) {
        ctx.moveTo(points[0].x, height);
        for (let i = 0; i < points.length; i++) {
          ctx.lineTo(points[i].x, points[i].y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
      }

      const sweepX = (offset * 120) % width;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.moveTo(sweepX, 0);
      ctx.lineTo(sweepX, height);
      ctx.stroke();

      offset += 0.03;
      animationId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationId);
  }, [rfFrequency, rfBandwidth, rfAttenuation]);

  const scramblerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!scramblerCanvasRef.current) return;
    const canvas = scramblerCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let tick = 0;

    const drawScrambler = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const width = canvas.width;
      const height = canvas.height;

      ctx.strokeStyle = 'rgba(244, 63, 94, 0.04)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 15) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      ctx.lineWidth = 1.5;
      const barCount = 30;
      const barWidth = width / barCount;

      ctx.fillStyle = scramblerActive ? 'rgba(244, 63, 94, 0.15)' : 'rgba(16, 185, 129, 0.1)';
      ctx.strokeStyle = scramblerActive ? 'rgba(244, 63, 94, 0.7)' : 'rgba(16, 185, 129, 0.5)';

      for (let i = 0; i < barCount; i++) {
        let amplitude = 0;
        if (scramblerActive) {
          const noiseBase = Math.random() * (scramblerLevel / 1.5);
          const highFreq = Math.sin(i * 1.8 + tick) * 15;
          amplitude = 20 + noiseBase + highFreq;
        } else {
          const voiceSine = Math.sin(i * 0.3 + tick * 0.3) * Math.cos(i * 0.1) * 20;
          const microNoise = (Math.random() - 0.5) * 4;
          amplitude = Math.max(5, 12 + voiceSine + microNoise);
        }

        const x = i * barWidth + 2;
        const y = height - amplitude - 10;

        ctx.fillRect(x, y, barWidth - 4, amplitude);
        ctx.strokeRect(x, y, barWidth - 4, amplitude);
      }

      tick += 0.15;
      animationId = requestAnimationFrame(drawScrambler);
    };

    drawScrambler();
    return () => cancelAnimationFrame(animationId);
  }, [scramblerActive, scramblerLevel, scramblerMode]);

  const [hardwareDevices, setHardwareDevices] = useState([
    {
      id: 'dev-1',
      name: 'Personal Shield Beacon (Phone)',
      model: 'BlurBubble Soft-Beacon v3.0',
      type: 'phone',
      battery: 94,
      signalStrength: -45,
      firmware: 'v3.0.2',
      status: 'active',
      lastPing: 'Just Now',
      isPinging: false,
      isUpdating: false,
      updateProgress: 0,
      serialNumber: 'BB-PHN-984A-7K2L',
    },
    {
      id: 'dev-2',
      name: "Lily's Schoolbag Smart Tag",
      model: 'BlurBubble Certified Micro-Tag T1',
      type: 'tag',
      battery: 82,
      signalStrength: -62,
      firmware: APP_VERSION_TAG,
      status: 'active',
      lastPing: '2 mins ago',
      isPinging: false,
      isUpdating: false,
      updateProgress: 0,
      serialNumber: 'BB-TAG-11A9-C93B',
    },
    {
      id: 'dev-3',
      name: "Leo's Jacket Smart Tag",
      model: 'BlurBubble Stitch-In Fabric Tag',
      type: 'tag',
      battery: 12,
      signalStrength: -78,
      firmware: 'v1.8.9',
      status: 'low_battery',
      lastPing: '5 mins ago',
      isPinging: false,
      isUpdating: false,
      updateProgress: 0,
      serialNumber: 'BB-STC-80E6-BF10',
    },
    {
      id: 'dev-4',
      name: 'Oakwood Entrance Gate Anchor',
      model: 'BlurBubble Long-Range AC Anchor',
      type: 'anchor',
      battery: 100,
      signalStrength: -50,
      firmware: 'v2.2.0',
      status: 'active',
      lastPing: 'Just Now',
      isPinging: false,
      isUpdating: false,
      updateProgress: 0,
      serialNumber: 'BB-ANC-4491-FFA2',
    },
  ]);

  const [editingDeviceId, setEditingDeviceId] = useState<string | null>(null);
  const [editingDeviceName, setEditingDeviceName] = useState<string>('');

  const handleSaveDeviceName = (id: string) => {
    if (editingDeviceName.trim()) {
      setHardwareDevices((prev) => prev.map((d) => (d.id === id ? { ...d, name: editingDeviceName.trim() } : d)));
    }
    setEditingDeviceId(null);
  };

  const [globalDiagnosticsActive, setGlobalDiagnosticsActive] = useState(false);
  const [globalDiagnosticsStatus, setGlobalDiagnosticsStatus] = useState('');
  const [diagnosticReport, setDiagnosticReport] = useState<{
    timestamp: string;
    totalDevices: number;
    activeDevices: number;
    warnings: string[];
    spectrumMhz: string;
    complianceStatus: string;
  } | null>(null);

  const handlePingDevice = (id: string) => {
    setHardwareDevices((prev) => prev.map((d) => (d.id === id ? { ...d, isPinging: true } : d)));
    setTimeout(() => {
      setHardwareDevices((prev) => prev.map((d) => (d.id === id ? { ...d, isPinging: false, lastPing: 'Just Now' } : d)));
    }, 1500);
  };

  const handleUpdateFirmware = (id: string) => {
    setHardwareDevices((prev) => prev.map((d) => (d.id === id ? { ...d, isUpdating: true, updateProgress: 0 } : d)));

    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setHardwareDevices((prev) =>
        prev.map((d) => {
          if (d.id === id) {
            if (progress >= 100) {
              clearInterval(interval);
              return {
                ...d,
                isUpdating: false,
                updateProgress: 100,
                firmware: 'v3.1.0',
                status: d.status === 'low_battery' ? 'low_battery' : 'active',
              };
            }
            return { ...d, updateProgress: progress };
          }
          return d;
        }),
      );
    }, 200);
  };

  const runGlobalDiagnostics = () => {
    setGlobalDiagnosticsActive(true);
    setGlobalDiagnosticsStatus('Scanning BlurBubble 2.4GHz frequencies...');
    setDiagnosticReport(null);

    setTimeout(() => {
      setGlobalDiagnosticsStatus('Verifying cryptographic token signatures...');
    }, 1000);

    setTimeout(() => {
      setGlobalDiagnosticsStatus('Measuring BLE battery capacity thresholds...');
    }, 2000);

    setTimeout(() => {
      setGlobalDiagnosticsActive(false);
      setDiagnosticReport({
        timestamp: new Date().toLocaleTimeString(),
        totalDevices: hardwareDevices.length,
        activeDevices: hardwareDevices.filter((d) => d.status === 'active' || d.battery > 20).length,
        warnings: hardwareDevices.filter((d) => d.battery <= 15).map((d) => `Low Battery Alert: ${d.name} (${d.battery}%)`),
        spectrumMhz: '2402 - 2480 MHz',
        complianceStatus: '100% Secure Handshakes Verified',
      });
    }, 3000);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <FutureLabPanel />
      {/* Header Dashboard Status */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <span className="text-[9px] font-mono font-bold text-cyan-400 uppercase tracking-widest">
            DEVICE DIAGNOSTICS CONTROL
          </span>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Bluetooth className="w-5 h-5 text-cyan-400" />
            BlurBubble-Certified Device Health
          </h3>
          <p className="text-xs text-slate-400">
            Monitor simulated battery thresholds, BLE signal levels, and secure firmware versions of paired hardware tags.
          </p>
        </div>

        <button
          id="btn-run-diagnostics"
          type="button"
          onClick={runGlobalDiagnostics}
          disabled={globalDiagnosticsActive}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-md cursor-pointer whitespace-nowrap ${
            globalDiagnosticsActive
              ? 'bg-cyan-950 border border-cyan-800 text-cyan-400 cursor-not-allowed'
              : 'bg-cyan-500 hover:bg-cyan-600 text-slate-950'
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${globalDiagnosticsActive ? 'animate-spin' : ''}`} />
          {globalDiagnosticsActive ? 'Scanning Channels...' : 'Run Global Diagnostics'}
        </button>
      </div>

      {/* Diagnostic Active Scanner Overlay */}
      {globalDiagnosticsActive && (
        <div className="bg-slate-950/80 border border-cyan-500/20 rounded-2xl p-6 text-center space-y-3 relative overflow-hidden">
          <div className="w-10 h-10 rounded-full bg-cyan-500/10 flex items-center justify-center mx-auto text-cyan-400">
            <Activity className="w-5 h-5" />
          </div>
          <span className="text-xs font-mono font-bold text-cyan-400 block">{globalDiagnosticsStatus}</span>
          <div className="w-48 bg-slate-900 h-1 rounded-full overflow-hidden mx-auto">
            <div className="h-full bg-cyan-400 w-2/3 rounded-full" />
          </div>
        </div>
      )}

      {/* Diagnostic Report Panel */}
      {diagnosticReport && (
        <div className="bg-slate-950/90 border border-emerald-500/30 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 font-mono">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              SYSTEM REPORT GENERATED ({diagnosticReport.timestamp})
            </span>
            <span className="text-[10px] text-slate-500 font-mono tabular-nums">
              Spectrum: {diagnosticReport.spectrumMhz}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs font-mono">
            <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800/60">
              <span className="text-slate-500 block text-[10px]">MONITORED HARDWARE</span>
              <span className="text-white font-bold tabular-nums">{diagnosticReport.totalDevices} Certified Devices Paired</span>
            </div>
            <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800/60">
              <span className="text-slate-500 block text-[10px]">OPERATIONAL STATE</span>
              <span className="text-emerald-400 font-bold">{diagnosticReport.complianceStatus}</span>
            </div>
            <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800/60 sm:col-span-2 md:col-span-1">
              <span className="text-slate-500 block text-[10px]">HARDWARE ALERTS</span>
              <span className={diagnosticReport.warnings.length > 0 ? 'text-amber-400 font-bold' : 'text-slate-400'}>
                {diagnosticReport.warnings.length > 0
                  ? `${diagnosticReport.warnings.length} Attention Required`
                  : '0 Alerts / All Nominal'}
              </span>
            </div>
          </div>
          {diagnosticReport.warnings.length > 0 && (
            <div className="bg-amber-950/20 border border-amber-900/40 p-3 rounded-xl text-xs text-amber-400 font-sans flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Actionable Battery Notice</span>
                <p className="text-[11px] text-amber-400/80 mt-0.5">
                  {diagnosticReport.warnings[0]}. Please charge the smart tag or replace its CR2032 button battery to prevent coverage blindspots.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {hardwareDevices.map((device) => {
          const isBatteryLow = device.battery <= 20;
          const isAcPowered = device.type === 'anchor';

          let signalLabel = 'Strong';
          let signalColor = 'text-emerald-400';
          if (device.signalStrength < -75) {
            signalLabel = 'Weak / Far';
            signalColor = 'text-red-400';
          } else if (device.signalStrength < -60) {
            signalLabel = 'Moderate';
            signalColor = 'text-amber-400';
          }

          return (
            <div
              key={device.id}
              className={`bg-slate-900/40 border rounded-2xl p-5 space-y-4 relative overflow-hidden transition-all duration-300 hover:border-slate-700 hover:bg-slate-900/60 ${
                device.isPinging ? 'ring-2 ring-cyan-500/40 border-cyan-500/50' : 'border-slate-800'
              }`}
            >
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {editingDeviceId === device.id ? (
                      <input
                        type="text"
                        value={editingDeviceName}
                        onChange={(e) => setEditingDeviceName(e.target.value)}
                        onBlur={() => handleSaveDeviceName(device.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveDeviceName(device.id);
                          if (e.key === 'Escape') setEditingDeviceId(null);
                        }}
                        className="bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-xs text-white font-sans focus:outline-none focus:border-cyan-500 w-full max-w-[200px]"
                        autoFocus
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDeviceId(device.id);
                          setEditingDeviceName(device.name);
                        }}
                        className="flex items-center gap-1.5 cursor-pointer text-left hover:text-cyan-400 group/name"
                        title="Click to rename"
                      >
                        <span className="text-xs font-bold text-white font-sans group-hover/name:text-cyan-400 transition-colors">
                          {device.name}
                        </span>
                        <Edit2 className="w-3 h-3 text-slate-500 group-hover/name:text-cyan-400 transition-colors shrink-0" />
                      </button>
                    )}
                    {isBatteryLow && (
                      <span className="text-red-400 text-[9px] font-mono font-bold uppercase">LOW BATTERY</span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 block font-mono">{device.model}</span>
                </div>

                <span
                  className={`text-[9px] font-mono uppercase tracking-wider font-bold ${
                    isBatteryLow ? 'text-red-400' : 'text-emerald-400'
                  }`}
                >
                  {isBatteryLow ? 'Low Power' : 'Nominal'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-950/40 p-3 rounded-xl border border-slate-800/80">
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase font-mono block">BATTERY THRESHOLD</span>
                  <div className="flex items-center gap-1.5">
                    <Battery className={`w-3.5 h-3.5 ${isBatteryLow ? 'text-red-400' : 'text-emerald-400'}`} />
                    <span className="font-bold text-white font-mono tabular-nums">
                      {isAcPowered ? 'AC (Powered)' : `${device.battery}%`}
                    </span>
                  </div>
                  {!isAcPowered && (
                    <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isBatteryLow ? 'bg-red-500' : device.battery > 50 ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                        style={{ width: `${device.battery}%` }}
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase font-mono block">SIGNAL POWER (RSSI)</span>
                  <div className="flex items-center gap-1.5">
                    <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="font-bold text-white font-mono tabular-nums">{device.signalStrength} dBm</span>
                  </div>
                  <span className={`text-[9px] font-medium block font-sans ${signalColor}`}>{signalLabel}</span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[9px] text-slate-500 uppercase font-mono block">FIRMWARE</span>
                  <span className="font-bold text-slate-300 font-mono tabular-nums">{device.firmware}</span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[9px] text-slate-500 uppercase font-mono block">SERIAL UNIQUE KEY</span>
                  <span className="font-mono text-[9px] text-slate-400 block truncate">{device.serialNumber}</span>
                </div>
              </div>

              <div className="flex gap-2 pt-1 justify-between items-center text-xs">
                <span className="text-[9px] text-slate-500 font-mono">Last ping: {device.lastPing}</span>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handlePingDevice(device.id)}
                    disabled={device.isPinging}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 transition cursor-pointer whitespace-nowrap"
                  >
                    {device.isPinging ? 'Pinging...' : 'Ping Tag'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleUpdateFirmware(device.id)}
                    disabled={device.isUpdating || isBatteryLow}
                    className={`px-2.5 py-1 rounded text-[10px] transition cursor-pointer whitespace-nowrap ${
                      isBatteryLow
                        ? 'bg-slate-900 text-slate-600 cursor-not-allowed'
                        : 'bg-cyan-950/60 hover:bg-cyan-900 border border-cyan-800/40 text-cyan-400'
                    }`}
                  >
                    {device.isUpdating ? `Updating ${device.updateProgress}%` : 'Check Updates'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive RF Spectrum & Vocal Scrambler Diagnostics Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5 space-y-4 relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider font-sans">RF Spectrum Analyzer</h4>
                <p className="text-[10px] text-slate-400">Simulated carrier wave sweep monitor</p>
              </div>
            </div>
            <span className="text-[9px] font-mono font-bold text-cyan-400 uppercase">RF Diagnostics</span>
          </div>

          <div className="relative bg-slate-950 border border-slate-900 rounded-xl p-3 flex flex-col items-center">
            <div className="w-full flex items-center justify-between text-[9px] font-mono text-slate-500 mb-1.5 tabular-nums">
              <span>
                FREQ: {rfFrequency === 2.4 ? '2.4 GHz' : '5.8 GHz'} &middot; BW: {rfBandwidth} MHz &middot; ATT: {rfAttenuation} dB
              </span>
              <span className="text-cyan-400 font-bold uppercase tracking-widest">RF_SCANNING</span>
            </div>

            <canvas
              ref={rfCanvasRef}
              width={380}
              height={130}
              className="w-full max-h-[130px] rounded bg-slate-950/80"
              title="Radio frequency carrier wave visualization"
            />

            <div className="w-full flex justify-between items-center text-[8px] font-mono text-slate-500 border-t border-slate-900 pt-1.5 mt-1 tabular-nums">
              <span>CH 1 (2412 MHz)</span>
              <span>CH 6 (2437 MHz)</span>
              <span>CH 11 (2462 MHz)</span>
            </div>
          </div>

          <div className="space-y-3.5 pt-1">
            <div className="space-y-1.5">
              <span className="text-[9px] text-slate-500 uppercase font-mono font-bold block">RF Carrier Band</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRfFrequency(2.4)}
                  className={`py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider border transition cursor-pointer ${
                    rfFrequency === 2.4
                      ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-400'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  2.4 GHz (BLE / WiFi-NAN)
                </button>
                <button
                  type="button"
                  onClick={() => setRfFrequency(5.8)}
                  className={`py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider border transition cursor-pointer ${
                    rfFrequency === 5.8
                      ? 'bg-purple-500/10 border-purple-500/50 text-purple-400'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  5.8 GHz (UAV / Lidar)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[9px] font-mono">
                  <span className="text-slate-500 uppercase font-bold">Signal Bandwidth</span>
                  <span className="text-cyan-400 font-bold tabular-nums">{rfBandwidth} MHz</span>
                </div>
                <div className="flex items-center gap-2">
                  <Sliders className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <input
                    type="range"
                    min={20}
                    max={80}
                    step={10}
                    value={rfBandwidth}
                    onChange={(e) => setRfBandwidth(Number(e.target.value))}
                    className="w-full accent-cyan-400 h-1 bg-slate-900 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[9px] font-mono">
                  <span className="text-slate-500 uppercase font-bold">Attenuation Filter</span>
                  <span className="text-cyan-400 font-bold tabular-nums">{rfAttenuation} dB</span>
                </div>
                <div className="flex items-center gap-2">
                  <Sliders className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={2}
                    value={rfAttenuation}
                    onChange={(e) => setRfAttenuation(Number(e.target.value))}
                    className="w-full accent-cyan-400 h-1 bg-slate-900 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5 space-y-4 relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-400">
                <Volume2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider font-sans">
                  Acoustic Vocal Scrambler
                </h4>
                <p className="text-[10px] text-slate-400">Web Audio API microphone saturation</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setScramblerActive((prev) => !prev)}
              className={`px-2.5 py-1 rounded text-[9px] font-mono font-bold uppercase border transition cursor-pointer whitespace-nowrap ${
                scramblerActive
                  ? 'bg-rose-500/10 border-rose-500/40 text-rose-400'
                  : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
            >
              {scramblerActive ? 'ACTIVE MASKING' : 'OFFLINE'}
            </button>
          </div>

          <div className="relative bg-slate-950 border border-slate-900 rounded-xl p-3 flex flex-col items-center">
            <div className="w-full flex items-center justify-between text-[9px] font-mono text-slate-500 mb-1.5 tabular-nums">
              <span>
                MODE: {scramblerMode.replace('_', ' ').toUpperCase()} &middot; POWER: {scramblerLevel}%
              </span>
              <span className={`font-bold uppercase tracking-widest ${scramblerActive ? 'text-rose-400' : 'text-slate-500'}`}>
                {scramblerActive ? 'JAMMING_MIC' : 'PASSIVE'}
              </span>
            </div>

            <canvas
              ref={scramblerCanvasRef}
              width={380}
              height={130}
              className="w-full max-h-[130px] rounded bg-slate-950/80"
              title="Vocal scrambler audio spectrum wave"
            />

            <div className="w-full flex justify-between items-center text-[8px] font-mono text-slate-500 border-t border-slate-900 pt-1.5 mt-1 tabular-nums">
              <span>20 Hz (Bass)</span>
              <span>1000 Hz (Midrange)</span>
              <span>22000 Hz (Ultrasonic)</span>
            </div>
          </div>

          <div className="space-y-3.5 pt-1">
            <div className="space-y-1.5">
              <span className="text-[9px] text-slate-500 uppercase font-mono font-bold block">Jamming Mode</span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setScramblerMode('white_noise')}
                  className={`py-1 rounded text-[9px] font-mono font-bold uppercase tracking-wide border transition cursor-pointer ${
                    scramblerMode === 'white_noise'
                      ? 'bg-rose-500/10 border-rose-500/50 text-rose-400'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  White Noise
                </button>
                <button
                  type="button"
                  onClick={() => setScramblerMode('ultrasonic')}
                  className={`py-1 rounded text-[9px] font-mono font-bold uppercase tracking-wide border transition cursor-pointer ${
                    scramblerMode === 'ultrasonic'
                      ? 'bg-rose-500/10 border-rose-500/50 text-rose-400'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Inaudible
                </button>
                <button
                  type="button"
                  onClick={() => setScramblerMode('spectral_inversion')}
                  className={`py-1 rounded text-[9px] font-mono font-bold uppercase tracking-wide border transition cursor-pointer ${
                    scramblerMode === 'spectral_inversion'
                      ? 'bg-rose-500/10 border-rose-500/50 text-rose-400'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Inversion
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[9px] font-mono">
                <span className="text-slate-500 uppercase font-bold">Jamming Signal Amplitude</span>
                <span className="text-rose-400 font-bold tabular-nums">{scramblerLevel}%</span>
              </div>
              <div className="flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={scramblerLevel}
                  onChange={(e) => setScramblerLevel(Number(e.target.value))}
                  disabled={!scramblerActive}
                  className={`w-full h-1 bg-slate-900 rounded-lg appearance-none cursor-pointer ${
                    scramblerActive ? 'accent-rose-500' : 'accent-slate-700 cursor-not-allowed opacity-50'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
