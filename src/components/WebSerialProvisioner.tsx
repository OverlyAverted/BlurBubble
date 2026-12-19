import { Activity,AlertCircle,Check,Copy,Download,Send,ShieldCheck,Terminal,Usb } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import {
buildSerialProvisionCommand,
ESP32_BEACON_ARDUINO_INO,
PLATFORMIO_INI_CONFIG,
} from '../data/esp32BeaconFirmware';
import { DecodedRfc9402Frame,extractRfc9402HexFromSerialLine } from '../lib/rfc9402WireProtocol';
import type { CitizenState } from '../types';

interface WebSerialProvisionerProps {
  state: CitizenState;
  onAddLog?: (log: any) => void;
}

type SerialRolePreset = 'wearable_citizen' | 'venue_anchor' | 'school_gate';

const ROLE_PRESETS: Record<SerialRolePreset, { label: string; rangeMeters: number; privacyLevel: CitizenState['privacyLevel'] }> = {
  wearable_citizen: { label: 'Wearable Pebble (12m)', rangeMeters: 12, privacyLevel: 'strict_blur' },
  venue_anchor: { label: 'Venue Doorway Anchor (20m)', rangeMeters: 20, privacyLevel: 'pixelate' },
  school_gate: { label: 'School / Youth Gate (25m)', rangeMeters: 25, privacyLevel: 'emoji' },
};

export default function WebSerialProvisioner({ state, onAddLog }: WebSerialProvisionerProps) {
  const isSerialSupported = typeof navigator !== 'undefined' && 'serial' in navigator;
  const [rolePreset, setRolePreset] = useState<SerialRolePreset>('wearable_citizen');
  const [usePresetOverride, setUsePresetOverride] = useState(false);
  const [isProvisioning, setIsProvisioning] = useState(false);
  const [isSniffingRx, setIsSniffingRx] = useState(false);
  const [copiedFirmware, setCopiedFirmware] = useState(false);
  const [showSketchPreview, setShowSketchPreview] = useState(false);
  const [serialStatus, setSerialStatus] = useState<string | null>(null);
  const [verifiedRxFrame, setVerifiedRxFrame] = useState<DecodedRfc9402Frame | null>(null);
  const [serialLogs, setSerialLogs] = useState<string[]>([
    'USB Serial Flasher ready (115200 baud, 8N1). Connect an ESP32/nRF52 board to provision.',
  ]);

  const effectiveConfig: CitizenState = usePresetOverride
    ? {
        ...state,
        rangeMeters: ROLE_PRESETS[rolePreset].rangeMeters,
        privacyLevel: ROLE_PRESETS[rolePreset].privacyLevel,
        isBroadcasting: true,
        facialRecognitionOptOut: true,
      }
    : state;

  const appendSerialLog = (line: string) => {
    setSerialLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${line}`, ...prev].slice(0, 30));
    const decoded = extractRfc9402HexFromSerialLine(line);
    if (decoded) {
      setVerifiedRxFrame(decoded);
    }
  };

  const handleProvisionOverUsb = async (commandOverride?: string) => {
    if (!isSerialSupported) {
      setSerialStatus('Web Serial requires Chrome/Edge desktop over HTTPS or localhost.');
      return;
    }

    setIsProvisioning(true);
    setSerialStatus(null);
    let port: WebSerialPortLike | null = null;
    let writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

    try {
      const serialApi = navigator.serial;
      if (!serialApi) {
        throw new Error('Web Serial API is unavailable in this browser.');
      }
      port = await serialApi.requestPort();
      await port.open({ baudRate: 115200 });
      appendSerialLog('USB Serial port opened @ 115200 baud.');

      const cmd = commandOverride || buildSerialProvisionCommand(effectiveConfig);
      if (port.writable) {
        const activeWriter = port.writable.getWriter();
        writer = activeWriter;
        await activeWriter.write(new TextEncoder().encode(cmd));
        activeWriter.releaseLock();
        writer = null;
        appendSerialLog(`TX >> ${cmd.trim()}`);
      }

      let ackText = '';
      if (port.readable) {
        const activeReader = port.readable.getReader();
        reader = activeReader;
        const deadline = Date.now() + 2000;
        const decoder = new TextDecoder();
        while (Date.now() < deadline) {
          const readPromise = activeReader.read();
          const timeoutPromise = new Promise<{ done: boolean; value?: Uint8Array }>((res) =>
            setTimeout(() => res({ done: true }), 450)
          );
          const result = await Promise.race([readPromise, timeoutPromise]);
          if (result.value) {
            ackText += decoder.decode(result.value, { stream: true });
            if (ackText.includes('\n')) break;
          }
          if (result.done) break;
        }
        try {
          await activeReader.cancel();
        } catch {
          // ignore cancel errors
        }
        activeReader.releaseLock();
        reader = null;
      }

      if (ackText.trim()) {
        ackText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .forEach((line) => appendSerialLog(`RX << ${line}`));
      } else {
        appendSerialLog('TX complete. Device flashed (no RX echo within 2s — verify firmware booted).');
      }

      setSerialStatus(
        commandOverride === 'BB_PING\n'
          ? 'USB hardware ping completed.'
          : 'Configuration written to hardware beacon over USB.'
      );
      onAddLog?.({
        deviceModel: 'USB_WEB_SERIAL_ESP32',
        action: 'censored',
        shieldApplied:
          commandOverride === 'BB_PING\n'
            ? 'SERIAL_DEVICE_PING'
            : `SERIAL_DEVICE_PROVISIONED (${effectiveConfig.privacyLevel.toUpperCase()})`,
        distance: 0,
        rotatedId: effectiveConfig.anonymousId,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'USB serial provisioning cancelled or failed.';
      setSerialStatus(msg);
      appendSerialLog(`ERR: ${msg}`);
    } finally {
      try {
        writer?.releaseLock();
      } catch {}
      try {
        await reader?.cancel();
        reader?.releaseLock();
      } catch {}
      try {
        await port?.close();
      } catch {}
      setIsProvisioning(false);
    }
  };

  const handleListenSerialTelemetry = async () => {
    if (!isSerialSupported) {
      setSerialStatus('Web Serial requires Chrome/Edge desktop over HTTPS or localhost.');
      return;
    }

    setIsSniffingRx(true);
    setSerialStatus(null);
    let port: WebSerialPortLike | null = null;
    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

    try {
      const serialApi = navigator.serial;
      if (!serialApi) {
        throw new Error('Web Serial API is unavailable in this browser.');
      }
      port = await serialApi.requestPort();
      await port.open({ baudRate: 115200 });
      appendSerialLog('Listening for hardware RX telemetry & RFC-9402 hex frames (4s window)...');

      if (port.readable) {
        const activeReader = port.readable.getReader();
        reader = activeReader;
        const deadline = Date.now() + 4000;
        const decoder = new TextDecoder();
        let buffer = '';
        while (Date.now() < deadline) {
          const timeoutPromise = new Promise<{ done: boolean; value?: Uint8Array }>((res) =>
            setTimeout(() => res({ done: true }), 600)
          );
          const result = await Promise.race([activeReader.read(), timeoutPromise]);
          if (result.value) {
            buffer += decoder.decode(result.value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? '';
            lines.map((l) => l.trim()).filter(Boolean).forEach((l) => appendSerialLog(`RX << ${l}`));
          }
          if (result.done) break;
        }
        if (buffer.trim()) {
          appendSerialLog(`RX << ${buffer.trim()}`);
        }
      }
      setSerialStatus('Completed 4s USB Serial telemetry capture.');
    } catch (err: any) {
      const msg = err?.message || 'USB serial listen cancelled or failed.';
      setSerialStatus(msg);
      appendSerialLog(`ERR: ${msg}`);
    } finally {
      try {
        await reader?.cancel();
        reader?.releaseLock();
      } catch {}
      try {
        await port?.close();
      } catch {}
      setIsSniffingRx(false);
    }
  };

  const handleDownloadSketch = () => {
    const blob = new Blob([ESP32_BEACON_ARDUINO_INO], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'BlurBubble_ESP32_RFC9402.ino';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    appendSerialLog('Downloaded BlurBubble_ESP32_RFC9402.ino sketch.');
  };

  const handleDownloadPlatformIo = () => {
    const blob = new Blob([PLATFORMIO_INI_CONFIG], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'platformio.ini';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    appendSerialLog('Downloaded PlatformIO multi-target build config (platformio.ini).');
  };

  const handleCopySketch = async () => {
    try {
      await navigator.clipboard.writeText(ESP32_BEACON_ARDUINO_INO);
      setCopiedFirmware(true);
      setTimeout(() => setCopiedFirmware(false), 1800);
      appendSerialLog('Copied ESP32 Arduino C++ sketch to clipboard.');
    } catch {
      appendSerialLog('Clipboard copy unavailable; use Download .ino button.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <Usb className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              USB Web Serial Hardware Provisioner (ESP32 / nRF52)
            </h4>
            <p className="text-[11px] text-slate-400">
              Flash pilot presets or live shield state ({effectiveConfig.rangeMeters}m · {effectiveConfig.privacyLevel}) to physical hardware at 115200 baud, or inspect RX telemetry.
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono font-bold text-emerald-300 shrink-0 self-start sm:self-center">
          {isSerialSupported ? 'Web Serial Ready' : 'Requires Chrome/Edge USB'}
        </span>
      </div>

      {/* Pilot Batch Role Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap rounded-lg bg-slate-900 border border-slate-800 p-1 gap-1">
          <button
            type="button"
            onClick={() => setUsePresetOverride(false)}
            className={`px-2.5 py-1 rounded text-[11px] font-mono transition cursor-pointer whitespace-nowrap ${
              !usePresetOverride ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Live Shield State
          </button>
          {(Object.keys(ROLE_PRESETS) as SerialRolePreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setRolePreset(key);
                setUsePresetOverride(true);
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-mono transition cursor-pointer whitespace-nowrap ${
                usePresetOverride && rolePreset === key
                  ? 'bg-cyan-500/20 text-cyan-300 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {ROLE_PRESETS[key].label}
            </button>
          ))}
        </div>
      </div>

      {/* Payload Preview */}
      <div className="bg-black/50 border border-slate-900 rounded-lg p-3 font-mono text-[10px] text-emerald-300 overflow-x-auto">
        <div className="text-[9px] text-slate-500 uppercase mb-1">Payload to flash @ 115200 baud:</div>
        <code>{buildSerialProvisionCommand(effectiveConfig).trim()}</code>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          id="web-serial-provision-btn"
          type="button"
          disabled={isProvisioning || isSniffingRx}
          onClick={() => handleProvisionOverUsb()}
          className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isProvisioning ? 'Provisioning USB Port...' : 'Connect & Flash Config'}</span>
        </button>

        <button
          type="button"
          disabled={isProvisioning || isSniffingRx}
          onClick={() => handleProvisionOverUsb('BB_PING\n')}
          className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          <span>Ping Beacon (BB_PING)</span>
        </button>

        <button
          id="web-serial-listen-btn"
          type="button"
          disabled={isProvisioning || isSniffingRx}
          onClick={handleListenSerialTelemetry}
          className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          <Terminal className="w-3.5 h-3.5 text-emerald-400" />
          <span>{isSniffingRx ? 'Reading Stream (4s)...' : 'Monitor RX Packets'}</span>
        </button>

        <button
          id="download-esp32-ino-btn"
          type="button"
          onClick={handleDownloadSketch}
          className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-cyan-400" />
          <span>Download .ino</span>
        </button>

        <button
          id="download-platformio-ini-btn"
          type="button"
          onClick={handleDownloadPlatformIo}
          className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-emerald-400" />
          <span>Download platformio.ini</span>
        </button>

        <button
          type="button"
          onClick={handleCopySketch}
          className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
        >
          {copiedFirmware ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Copied C++</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-400" />
              <span>Copy C++</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowSketchPreview((prev) => !prev)}
          className="px-3 py-2 rounded-lg bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-white text-xs font-mono transition cursor-pointer whitespace-nowrap"
        >
          {showSketchPreview ? 'Hide Sketch' : 'View C++ Source'}
        </button>
      </div>

      {verifiedRxFrame && (
        <div
          className={`p-3 rounded-lg border text-xs font-mono flex items-center justify-between gap-2 ${
            verifiedRxFrame.valid
              ? 'bg-emerald-950/30 border-emerald-500/35 text-emerald-200'
              : 'bg-rose-950/30 border-rose-500/35 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              RX Hardware Frame Detected: {verifiedRxFrame.frameFormat} · Token {verifiedRxFrame.ephemeralTokenHex?.slice(0, 12)}
            </span>
          </div>
          <span className="font-bold whitespace-nowrap">
            {verifiedRxFrame.valid ? 'CRC-16 VALID' : 'CRC-16 REJECTED'}
          </span>
        </div>
      )}

      {serialStatus && (
        <div className="flex items-center gap-2 text-[11px] font-mono bg-slate-900/90 border border-slate-800 text-cyan-300 px-3 py-2 rounded-lg">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{serialStatus}</span>
        </div>
      )}

      {showSketchPreview && (
        <pre className="bg-black/70 border border-slate-900 rounded-lg p-3 text-[10px] font-mono text-slate-300 max-h-60 overflow-y-auto leading-relaxed">
          {ESP32_BEACON_ARDUINO_INO}
        </pre>
      )}

      {/* Serial Console */}
      <div className="bg-black/50 border border-slate-900 rounded-lg p-3 space-y-1 font-mono text-[10px] max-h-28 overflow-y-auto">
        <div className="flex items-center gap-1.5 text-slate-500 uppercase text-[9px] pb-1 border-b border-slate-900">
          <Terminal className="w-3 h-3 text-emerald-400" />
          <span>Serial Provisioning Output</span>
        </div>
        {serialLogs.map((entry, idx) => (
          <div key={idx} className="text-slate-300 leading-tight">
            {entry}
          </div>
        ))}
      </div>
    </motion.div>
  );
}

