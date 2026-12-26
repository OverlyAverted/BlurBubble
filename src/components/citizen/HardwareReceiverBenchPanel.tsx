import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  Radio,
  Send,
  Terminal,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import type { CitizenState } from '../../types';
import {
  buildRfc9402CompactFrame,
  bytesToHexSpaced,
  decodeRfc9402HexFrame,
  deriveEphemeralWireToken,
  extractRfc9402HexFromSerialLine,
  type DecodedRfc9402Frame,
} from '../../lib/rfc9402WireProtocol';
import {
  createFieldTestRun,
  exportFieldTestRunsAsCsv,
  summarizeFieldTestRuns,
  type HardwareFieldTestRun,
} from '../../lib/hardwareFieldTest';
import {
  analyzeRssiByEnvironment,
  analyzeRssiThresholds,
  buildFirmwareCalibrationSnippet,
  CALIBRATED_RX_GATE_STORAGE_KEY,
  parseFieldTestImportText,
} from '../../lib/fieldTestAnalyzer';
import { downloadJson, downloadText } from '../../lib/downloadBlob';
import { readLocalJson, writeLocalJson } from '../../lib/persistenceAdapter';

const FIELD_TEST_STORAGE_KEY = 'bb_field_tests_v1';
const BROADCAST_CHANNEL_NAME = 'blurbubble-bb-ble-v1';

interface HardwareReceiverBenchPanelProps {
  state: CitizenState;
  onAddLog?: (log: { id: string; timestamp: string; type: string; message: string; severity: string }) => void;
  onOpenWebcam?: () => void;
}

interface BroadcastPacketMessage {
  hex: string;
  rssiDbm: number;
  source: string;
  sentAt: string;
}

export function HardwareReceiverBenchPanel({
  state,
  onAddLog,
  onOpenWebcam,
}: HardwareReceiverBenchPanelProps) {
  const [receiverActive, setReceiverActive] = useState(false);
  const [manualHex, setManualHex] = useState('');
  const [simulatedRssi, setSimulatedRssi] = useState(-58);
  const [lastReceived, setLastReceived] = useState<{
    decoded: DecodedRfc9402Frame;
    rssiDbm: number;
    source: string;
    at: string;
    hex: string;
  } | null>(null);
  const [broadcastFeedback, setBroadcastFeedback] = useState<string | null>(null);

  const [runs, setRuns] = useState<HardwareFieldTestRun[]>(() =>
    readLocalJson<HardwareFieldTestRun[]>(FIELD_TEST_STORAGE_KEY, [])
  );
  const [broadcasterDevice, setBroadcasterDevice] =
    useState<HardwareFieldTestRun['broadcasterDevice']>('esp32_c3');
  const [receiverDevice, setReceiverDevice] = useState('Phone Camera Receiver');
  const [environment, setEnvironment] =
    useState<HardwareFieldTestRun['environment']>('outdoor_street');
  const [distanceMeters, setDistanceMeters] = useState(3);
  const [rssiInput, setRssiInput] = useState(-62);
  const [detectionRate, setDetectionRate] = useState(95);
  const [falsePositive, setFalsePositive] = useState(0);
  const [blurLatencyMs, setBlurLatencyMs] = useState(18);
  const [batteryPercent, setBatteryPercent] = useState(100);
  const [notes, setNotes] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [calibratedGateDbm, setCalibratedGateDbm] = useState<number>(() =>
    readLocalJson<number>(CALIBRATED_RX_GATE_STORAGE_KEY, -70)
  );
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [gateFeedback, setGateFeedback] = useState<string | null>(null);

  const serialConverterCmd =
    'node scripts/serial_to_field_test_csv.mjs --in bench_capture.log --out blurbubble-field-tests.csv --device esp32_c3 --receiver "Phone Camera" --env outdoor_street --distance 3';

  const handleCopySerialCmd = async () => {
    try {
      await navigator.clipboard.writeText(serialConverterCmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Clipboard may be unavailable
    }
  };

  const handleDownloadShotlist = () => {
    const checklist = [
      'BlurBubble 30-Second Two-Device Proof-of-Concept Shot List',
      'Protocol: BB-BLE-v1 (Open Draft, non-IETF) | Author: Paul Stuart',
      '',
      '0:00-0:05  Power ESP32-C3 SuperMini over USB; show BB_TX_HEX=... frames streaming at 115200 baud.',
      '0:05-0:12  Paste or stream frame into Receiver Bench; confirm CRC-16 OK and -70 dBm gate active.',
      '0:12-0:19  Open Camera Blur / Redactor with live RX bridge; verify local MediaPipe blur engages.',
      '0:19-0:25  Move tag outside -70 dBm gate (e.g. -82 dBm); confirm gate rejects and blur releases.',
      '0:25-0:30  Export CSV proof row with device, distance, RSSI, latency, and crcVerified=true.',
      '',
      'Serial log converter:',
      serialConverterCmd,
    ].join('\n');
    downloadText(checklist, 'DEMO_30S_SHOTLIST.txt', 'text/plain;charset=utf-8');
  };

  useEffect(() => {
    writeLocalJson(FIELD_TEST_STORAGE_KEY, runs);
  }, [runs]);

  useEffect(() => {
    if (!receiverActive || typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<BroadcastPacketMessage>) => {
      const payload = event.data;
      if (!payload?.hex) return;
      const decoded = decodeRfc9402HexFrame(payload.hex);
      setLastReceived({
        decoded,
        rssiDbm: typeof payload.rssiDbm === 'number' ? payload.rssiDbm : -60,
        source: payload.source || 'Cross-Tab Broadcaster',
        at: new Date().toLocaleTimeString(),
        hex: payload.hex,
      });
    };
    return () => channel.close();
  }, [receiverActive]);

  const summary = useMemo(() => summarizeFieldTestRuns(runs), [runs]);
  const rssiAnalysis = useMemo(() => analyzeRssiThresholds(runs, 6), [runs]);
  const envCalibration = useMemo(() => analyzeRssiByEnvironment(runs, 6), [runs]);

  const handleApplyCalibratedGate = (dbm: number) => {
    const safe = Math.max(-95, Math.min(-35, Math.round(dbm)));
    setCalibratedGateDbm(safe);
    writeLocalJson(CALIBRATED_RX_GATE_STORAGE_KEY, safe);
    setGateFeedback(`Saved calibrated RX gate: ${safe} dBm`);
  };

  const handleCopyFirmwareSnippet = async (thresholdDbm: number, envLabel: string, sampleCount: number, f1Score: number) => {
    const snippet = buildFirmwareCalibrationSnippet({
      thresholdDbm,
      environment: envLabel,
      sampleCount,
      f1Score,
    });
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 1800);
    } catch {
      // Clipboard may be unavailable
    }
  };

  const handleImportLogsFile = async (file: File | null) => {
    if (!file) return;
    try {
      const text = await file.text();
      const { runs: imported, errors } = parseFieldTestImportText(text);
      if (imported.length === 0) {
        setImportFeedback(errors[0] || 'No valid field-test runs found in file.');
        return;
      }
      setRuns((prev) => [...imported, ...prev].slice(0, 200));
      setImportFeedback(
        `Imported ${imported.length} run(s)${errors.length > 0 ? ` (${errors.length} row(s) skipped)` : ''}.`
      );
    } catch {
      setImportFeedback('Unable to read imported file.');
    }
  };

  const handleBroadcastTestFrame = async () => {
    try {
      const hasActiveChildTag = state.registeredEntities.some(
        (entity) => entity.isActive && (entity.type === 'smart_tag' || /child|kid|minor/i.test(entity.name))
      );
      const rotation = hasActiveChildTag ? 90 : 300;
      const rootSeed = state.anonymousId?.trim() || 'BLURBUBBLE_DEFAULT_SEED';
      const { tokenBytes } = await deriveEphemeralWireToken(
        rootSeed,
        Math.floor(Date.now() / 1000),
        rotation,
        8
      );
      const frame = buildRfc9402CompactFrame({
        privacyLevel: state.privacyLevel,
        emergencyOverride: Boolean(state.emergencyPrivacyActive),
        childProtectionTag: hasActiveChildTag,
        tokenBytes,
      });
      const hex = bytesToHexSpaced(frame);
      setManualHex(hex);
      const decoded = decodeRfc9402HexFrame(hex);
      setLastReceived({
        decoded,
        rssiDbm: simulatedRssi,
        source: 'Local Street Shield Test',
        at: new Date().toLocaleTimeString(),
        hex,
      });
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        const msg: BroadcastPacketMessage = {
          hex,
          rssiDbm: simulatedRssi,
          source: 'Street Shield Tab',
          sentAt: new Date().toISOString(),
        };
        ch.postMessage(msg);
        ch.close();
      }
      setBroadcastFeedback(`Sent 12B BB-BLE-v1 frame (${state.privacyLevel}) at ${simulatedRssi} dBm.`);
      onAddLog?.({
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: 'HARDWARE_POC',
        message: `Broadcasted live BB-BLE-v1 test frame (${hex.slice(0, 11)}...)`,
        severity: 'info',
      });
    } catch {
      setBroadcastFeedback('Web Crypto unavailable to derive rotating frame token.');
    }
  };

  const handleDecodeInput = () => {
    const cleaned = manualHex.trim();
    if (!cleaned) return;
    const fromSerial = extractRfc9402HexFromSerialLine(cleaned);
    const decoded = fromSerial ?? decodeRfc9402HexFrame(cleaned);
    setLastReceived({
      decoded,
      rssiDbm: simulatedRssi,
      source: fromSerial ? 'Serial Diagnostic Line' : 'Manual Hex Frame',
      at: new Date().toLocaleTimeString(),
      hex: cleaned,
    });
  };

  const handleRecordRun = () => {
    const run = createFieldTestRun({
      broadcasterDevice,
      receiverDevice,
      environment,
      distanceMeters,
      rssiDbm: rssiInput,
      detectionRatePercent: detectionRate,
      falsePositivePercent: falsePositive,
      blurLatencyMs,
      batteryPercent,
      crcVerified: Boolean(lastReceived?.decoded.valid),
      notes,
    });
    setRuns((prev) => [run, ...prev].slice(0, 100));
    setNotes('');
  };

  const meetsProximityGate = lastReceived !== null && lastReceived.rssiDbm >= -70;
  const triggerBlurActive = Boolean(lastReceived?.decoded.valid && meetsProximityGate);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Two-Device Live Receiver Mode */}
      <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400" />
              <span>Two-Device Live Receiver Test (BB-BLE-v1)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Test real opt-out frame decoding across two browser tabs or paste <code className="text-emerald-400">BB_TX_HEX=...</code> from an ESP32-C3 / nRF52840 USB tag. Enforces the <code className="text-slate-300">-70 dBm</code> proximity gate.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              id="btn-toggle-receiver-mode"
              onClick={() => setReceiverActive((prev) => !prev)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                receiverActive
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
              }`}
            >
              {receiverActive ? 'Listening for Broadcasts' : 'Enable Receiver Tab'}
            </button>
            <button
              type="button"
              id="btn-send-bb-test-frame"
              onClick={handleBroadcastTestFrame}
              className="px-3 py-2 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/40 text-blue-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Active Frame</span>
            </button>
            {onOpenWebcam && (
              <button
                type="button"
                onClick={onOpenWebcam}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-emerald-400" />
                <span>Open Camera Blur</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-end">
          <div className="lg:col-span-2 space-y-1">
            <label htmlFor="bb-receiver-hex-input" className="text-[11px] font-mono text-slate-400">
              Paste Hex Frame or ESP32 Serial Line (BB_TX_HEX=...)
            </label>
            <div className="flex gap-2">
              <input
                id="bb-receiver-hex-input"
                type="text"
                value={manualHex}
                onChange={(e) => setManualHex(e.target.value)}
                placeholder="01 04 AA BB CC DD 11 22 33 44 ..."
                className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={handleDecodeInput}
                className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition cursor-pointer"
              >
                Decode
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="bb-rssi-slider" className="text-[11px] font-mono text-slate-400 flex justify-between">
              <span>Test RSSI</span>
              <span className={simulatedRssi >= -70 ? 'text-emerald-400' : 'text-amber-400'}>
                {simulatedRssi} dBm {simulatedRssi >= -70 ? '(In Range)' : '(Too Far)'}
              </span>
            </label>
            <input
              id="bb-rssi-slider"
              type="range"
              min={-95}
              max={-35}
              value={simulatedRssi}
              onChange={(e) => setSimulatedRssi(Number(e.target.value))}
              className="w-full accent-emerald-400"
            />
          </div>
        </div>

        {broadcastFeedback && (
          <div className="text-[11px] font-mono text-emerald-300">{broadcastFeedback}</div>
        )}

        {lastReceived && (
          <div
            className={`rounded-xl border p-4 space-y-2 ${
              triggerBlurActive
                ? 'bg-emerald-500/10 border-emerald-500/35'
                : 'bg-amber-500/10 border-amber-500/35'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                {triggerBlurActive ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <XCircle className="w-4 h-4 text-amber-400" />
                )}
                <span>
                  {triggerBlurActive
                    ? `Receiver Action: Trigger ${lastReceived.decoded.privacyLevel ?? 'strict_blur'} Redaction`
                    : !lastReceived.decoded.valid
                      ? 'Rejected: Invalid Frame or CRC Mismatch'
                      : 'Ignored: Outside -70 dBm Proximity Gate'}
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-300">
                {lastReceived.source} · {lastReceived.rssiDbm} dBm · {lastReceived.at}
              </span>
            </div>
            <div className="text-[11px] font-mono text-slate-300 break-all">
              Format: {lastReceived.decoded.frameFormat} · CRC: {lastReceived.decoded.checksumHex ?? 'n/a'}{' '}
              ({lastReceived.decoded.checksumValid ? 'OK' : 'N/A'}) · Child Tag:{' '}
              {lastReceived.decoded.childProtectionTag ? 'Yes' : 'No'}
            </div>
          </div>
        )}
      </div>

      {/* Real Hardware Field-Test Benchmark Logger */}
      <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <span>Hardware Field-Test Benchmark Logger</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Log real measured bench or street tests (zero synthetic numbers). Stored locally until you export or enable optional cloud sync.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <label className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>Import CSV/JSON</span>
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  void handleImportLogsFile(file);
                  e.target.value = '';
                }}
              />
            </label>
            <button
              type="button"
              disabled={runs.length === 0}
              onClick={() => downloadText(exportFieldTestRunsAsCsv(runs), 'blurbubble-field-tests.csv', 'text/csv;charset=utf-8')}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              disabled={runs.length === 0}
              onClick={() => downloadJson(runs, 'blurbubble-field-tests.json')}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        {importFeedback && (
          <div className="text-[11px] font-mono text-amber-300">{importFeedback}</div>
        )}

        {/* Summary Metrics (strictly from user-recorded runs) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Recorded Runs</div>
            <div className="text-base font-bold text-white mt-0.5">{summary.totalRuns}</div>
          </div>
          <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Avg RSSI</div>
            <div className="text-base font-bold text-emerald-400 mt-0.5">
              {summary.avgRssiDbm === null ? '—' : `${summary.avgRssiDbm} dBm`}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Avg Detection</div>
            <div className="text-base font-bold text-cyan-300 mt-0.5">
              {summary.avgDetectionRatePercent === null ? '—' : `${summary.avgDetectionRatePercent}%`}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Avg Blur Latency</div>
            <div className="text-base font-bold text-white mt-0.5">
              {summary.avgBlurLatencyMs === null ? '—' : `${summary.avgBlurLatencyMs} ms`}
            </div>
          </div>
        </div>

        {rssiAnalysis && (
          <div className="rounded-xl bg-slate-900/60 border border-emerald-500/25 p-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
            <span className="text-emerald-300 font-bold">
              Empirical RSSI Gate (6 m target): {rssiAnalysis.recommendedThresholdDbm} dBm
            </span>
            <span className="text-slate-300">
              Precision {rssiAnalysis.bestPoint.precisionPercent}% · Recall {rssiAnalysis.bestPoint.recallPercent}% · F1 {rssiAnalysis.bestPoint.f1Score} ({rssiAnalysis.totalValidSamples} CRC-verified run{rssiAnalysis.totalValidSamples === 1 ? '' : 's'})
            </span>
          </div>
        )}

        {/* Entry Form */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <select
            aria-label="Broadcaster Device"
            value={broadcasterDevice}
            onChange={(e) => setBroadcasterDevice(e.target.value as HardwareFieldTestRun['broadcasterDevice'])}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          >
            <option value="esp32_c3">ESP32-C3 SuperMini</option>
            <option value="nrf52840">nRF52840 Tag</option>
            <option value="ios_phone">iPhone Broadcaster</option>
            <option value="android_phone">Android Broadcaster</option>
            <option value="browser_channel">Browser Tab Test</option>
          </select>
          <select
            aria-label="Environment"
            value={environment}
            onChange={(e) => setEnvironment(e.target.value as HardwareFieldTestRun['environment'])}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          >
            <option value="outdoor_street">Outdoor Street</option>
            <option value="indoor_venue">Indoor Venue</option>
            <option value="lab_bench">Lab Bench</option>
          </select>
          <input
            type="text"
            aria-label="Receiver Device"
            value={receiverDevice}
            onChange={(e) => setReceiverDevice(e.target.value)}
            placeholder="Receiver model"
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          />
          <input
            type="number"
            min={0.1}
            step={0.5}
            aria-label="Distance Meters"
            value={distanceMeters}
            onChange={(e) => setDistanceMeters(Number(e.target.value))}
            placeholder="Distance (m)"
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
          />
          <input
            type="number"
            aria-label="Measured RSSI"
            value={rssiInput}
            onChange={(e) => setRssiInput(Number(e.target.value))}
            placeholder="RSSI dBm"
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
          />
          <input
            type="number"
            min={0}
            max={100}
            aria-label="Detection Rate Percent"
            value={detectionRate}
            onChange={(e) => setDetectionRate(Number(e.target.value))}
            placeholder="Detect %"
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
          />
          <input
            type="number"
            min={0}
            max={100}
            aria-label="False Positive Percent"
            value={falsePositive}
            onChange={(e) => setFalsePositive(Number(e.target.value))}
            placeholder="False pos %"
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
          />
          <input
            type="number"
            min={0}
            aria-label="Blur Latency ms"
            value={blurLatencyMs}
            onChange={(e) => setBlurLatencyMs(Number(e.target.value))}
            placeholder="Latency ms"
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="number"
            min={0}
            max={100}
            aria-label="Battery Percent"
            value={batteryPercent}
            onChange={(e) => setBatteryPercent(Number(e.target.value))}
            placeholder="Battery %"
            className="sm:w-28 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional notes (e.g. crowded sidewalk, tag inside jacket pocket)"
            className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-600"
          />
          <button
            type="button"
            id="btn-record-field-test"
            onClick={handleRecordRun}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition cursor-pointer shrink-0"
          >
            Log Test Run
          </button>
        </div>

        {runs.length > 0 && (
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {runs.map((run) => (
              <div
                key={run.id}
                className="rounded-xl bg-slate-900/60 border border-slate-800 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-white">
                    {run.broadcasterDevice} → {run.receiverDevice} ({run.distanceMeters} m · {run.rssiDbm} dBm)
                  </div>
                  <div className="font-mono text-slate-400">
                    Detect {run.detectionRatePercent}% · FP {run.falsePositivePercent}% · Latency {run.blurLatencyMs} ms
                    {run.notes ? ` · ${run.notes}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Delete field test run"
                  onClick={() => setRuns((prev) => prev.filter((item) => item.id !== run.id))}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Environment-Split RSSI Calibration & Firmware Export */}
      <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Environment RSSI Calibration &amp; Firmware Export</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              Active RX gate: <span className="font-mono text-emerald-400">{calibratedGateDbm} dBm</span> · Compares real logged runs per environment (target ≤ 6 m, CRC verified).
            </p>
          </div>
          {rssiAnalysis && (
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                id="btn-apply-calibrated-gate"
                onClick={() => handleApplyCalibratedGate(rssiAnalysis.recommendedThresholdDbm)}
                className="min-h-[38px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                Apply {rssiAnalysis.recommendedThresholdDbm} dBm Gate
              </button>
              <button
                type="button"
                id="btn-copy-firmware-calibration"
                onClick={() =>
                  void handleCopyFirmwareSnippet(
                    rssiAnalysis.recommendedThresholdDbm,
                    'all_environments',
                    rssiAnalysis.totalValidSamples,
                    rssiAnalysis.bestPoint.f1Score
                  )
                }
                className="min-h-[38px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {copiedSnippet ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSnippet ? 'Copied #define' : 'Copy Firmware #define'}</span>
              </button>
            </div>
          )}
        </div>

        {gateFeedback && <div className="text-[11px] font-mono text-emerald-400">{gateFeedback}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          {envCalibration.map((entry) => {
            const label =
              entry.environment === 'outdoor_street'
                ? 'Outdoor Street'
                : entry.environment === 'indoor_venue'
                  ? 'Indoor Venue'
                  : 'Lab Bench';
            return (
              <div
                key={entry.environment}
                className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 space-y-1 tabular-nums"
              >
                <div className="font-semibold text-white">{label}</div>
                <div className="text-[11px] text-slate-400">
                  {entry.runCount} run{entry.runCount === 1 ? '' : 's'}
                  {entry.analysis && (
                    <>
                      {' · '}
                      Best {entry.analysis.recommendedThresholdDbm} dBm
                      {' · '}
                      F1 {entry.analysis.bestPoint.f1Score.toFixed(2)}
                    </>
                  )}
                </div>
                {entry.analysis && (
                  <button
                    type="button"
                    onClick={() => handleApplyCalibratedGate(entry.analysis!.recommendedThresholdDbm)}
                    className="mt-1 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                  >
                    Use {entry.analysis.recommendedThresholdDbm} dBm
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 30-Second Two-Device Demo Kit & Serial Converter */}
      <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span>Two-Device ESP32-C3 Demo Kit &amp; Serial Converter</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Record one unedited 30-second clip (<code className="text-slate-300">production_assets/firmware/DEMO_30S_SHOTLIST.md</code>) and convert raw UART logs straight into importable CRC-verified CSV rows.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              id="btn-download-demo-shotlist"
              onClick={handleDownloadShotlist}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>30s Shot List</span>
            </button>
            <button
              type="button"
              id="btn-copy-serial-cmd"
              onClick={handleCopySerialCmd}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-bold text-emerald-300 flex items-center gap-1.5 cursor-pointer"
            >
              {copiedCmd ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCmd ? 'Copied CLI' : 'Copy Converter CLI'}</span>
            </button>
          </div>
        </div>
        <pre className="rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-[11px] font-mono text-emerald-300/90 overflow-x-auto">
          <code>{serialConverterCmd}</code>
        </pre>
      </div>
    </div>
  );
}
