import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Cpu,
  Radio,
  Binary,
  ShieldCheck,
  ShieldAlert,
  Copy,
  Check,
  RefreshCw,
  Battery,
  Wifi,
  Fingerprint,
  Download,
  Sliders,
  Key,
  Bluetooth,
  Smartphone,
} from 'lucide-react';
import type { CitizenState, PrivacyLevel } from '../types';
import {
  deriveEphemeralWireToken,
  buildRfc9402CompactFrame,
  buildRfc9402ExtendedAdFrame,
  decodeRfc9402HexFrame,
  calculateHardwarePowerProfile,
  bytesToHexSpaced,
  formatWireFrameAsCArray,
  runDeterministicHardwareVectorSelfTest,
  DecodedRfc9402Frame,
  HardwareVectorCheckResult,
} from '../lib/rfc9402WireProtocol';
import { computeBiometricZkmCommitment, BiometricZkmCommitment } from '../lib/biometricCommitment';
import {
  detectMobileBleRuntime,
  startNativeBleBroadcast,
  stopNativeBleBroadcast,
  probeNearbyBleRfc9402Device,
  CAPACITOR_CLI_BOOT_STEPS,
  BleGattProbeResult,
} from '../lib/nativeBleBridge';

interface ProtocolSiliconLabProps {
  citizenState?: CitizenState;
  onUpdateCitizenState?: React.Dispatch<React.SetStateAction<CitizenState>>;
  onAddLog?: (log: any) => void;
}

const MODE_OPTIONS: { value: PrivacyLevel; label: string; opcode: string }[] = [
  { value: 'strict_blur', label: 'Strict Blur', opcode: '0x01' },
  { value: 'pixelate', label: 'Mosaic Pixelate', opcode: '0x02' },
  { value: 'emoji', label: 'Child / Emoji', opcode: '0x03' },
  { value: 'black_bar', label: 'Blackout Bar', opcode: '0x04' },
  { value: 'magic_removal', label: 'Magic Removal', opcode: '0x05' },
  { value: 'none', label: 'Passive (Opt-In)', opcode: '0x00' },
];

export function ProtocolSiliconLab({
  citizenState,
  onUpdateCitizenState,
  onAddLog,
}: ProtocolSiliconLabProps) {
  // 1. Live RFC-9402 Wire Packet State
  const [privacyLevel, setPrivacyLevel] = useState<PrivacyLevel>(
    citizenState?.privacyLevel || 'strict_blur'
  );
  const [emergencyOverride, setEmergencyOverride] = useState<boolean>(
    Boolean(citizenState?.emergencyPrivacyActive)
  );
  const [childProtectionTag, setChildProtectionTag] = useState<boolean>(false);
  const [rotationEpochSec, setRotationEpochSec] = useState<90 | 300>(300);
  const [nowSec, setNowSec] = useState<number>(() => Math.floor(Date.now() / 1000));

  const [compactHex, setCompactHex] = useState<string>('');
  const [extendedHex, setExtendedHex] = useState<string>('');
  const [cArraySnippet, setCArraySnippet] = useState<string>('');
  const [wifiSsid, setWifiSsid] = useState<string>('BlurBubble_OptOut_------');
  const [epochInfo, setEpochInfo] = useState<{ bucket: number; remaining: number }>({
    bucket: 0,
    remaining: 300,
  });

  // Decoder / Tamper Verification state
  const [decoderInput, setDecoderInput] = useState<string>('');
  const [decodedResult, setDecodedResult] = useState<DecodedRfc9402Frame | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // 2. Silicon Power & RF Link Budget Physics State
  const [socModel, setSocModel] = useState<'nrf52840' | 'esp32_c3'>('esp32_c3');
  const [batteryModel, setBatteryModel] = useState<'cr2032_220mah' | 'pebble_lipo_150mah'>('cr2032_220mah');
  const [advIntervalMs, setAdvIntervalMs] = useState<number>(850);
  const [rangeMeters, setRangeMeters] = useState<number>(citizenState?.rangeMeters || 12);
  const [environment, setEnvironment] = useState<'los' | 'indoor'>('indoor');

  // 3. 128-Landmark Zero-Knowledge Biometric Commitment State
  const [zkmCommitment, setZkmCommitment] = useState<BiometricZkmCommitment | null>(null);
  const [zkmBusy, setZkmBusy] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // 4. Native Capacitor Bridge + Live GATT Probe + Deterministic Vector Self-Test
  const runtimeCap = useMemo(() => detectMobileBleRuntime(), []);
  const [nativeTxMessage, setNativeTxMessage] = useState<string | null>(null);
  const [gattBusy, setGattBusy] = useState<boolean>(false);
  const [gattResult, setGattResult] = useState<BleGattProbeResult | null>(null);
  const [vectorReport, setVectorReport] = useState<HardwareVectorCheckResult | null>(null);

  // Tick every second so HOTT 90s / Citizen 300s epoch countdown stays live
  useEffect(() => {
    const id = window.setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Recompute real HMAC-SHA256 tokens + CRC-16/MODBUS byte frames
  useEffect(() => {
    let cancelled = false;
    const effectiveRotation: 90 | 300 = childProtectionTag ? 90 : rotationEpochSec;
    const rootSeed = citizenState?.anonymousId || 'BLURBUBBLE_DEFAULT_SEED';

    (async () => {
      try {
        const derived = await deriveEphemeralWireToken(rootSeed, nowSec, effectiveRotation, 16);
        if (cancelled) return;

        const compact = buildRfc9402CompactFrame({
          privacyLevel,
          emergencyOverride,
          childProtectionTag,
          tokenBytes: derived.tokenBytes.slice(0, 8),
        });
        const extended = buildRfc9402ExtendedAdFrame(derived.tokenBytes);
        const spacedCompact = bytesToHexSpaced(compact);

        setCompactHex(spacedCompact);
        setExtendedHex(bytesToHexSpaced(extended));
        setCArraySnippet(formatWireFrameAsCArray(compact));
        setWifiSsid(derived.wifiOptOutSsid);
        setEpochInfo({
          bucket: derived.epochBucket,
          remaining: derived.secondsRemainingInEpoch,
        });

        setDecoderInput((prev) => (prev.trim() ? prev : spacedCompact));
      } catch (err) {
        console.error('Wire protocol forge failed:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    citizenState?.anonymousId,
    privacyLevel,
    emergencyOverride,
    childProtectionTag,
    rotationEpochSec,
    nowSec,
  ]);

  const powerProfile = useMemo(
    () =>
      calculateHardwarePowerProfile({
        socModel,
        batteryModel,
        advIntervalMs,
        rangeMeters,
        environment,
      }),
    [socModel, batteryModel, advIntervalMs, rangeMeters, environment]
  );

  const handleDecodePacket = (hexToCheck?: string) => {
    const target = hexToCheck ?? decoderInput;
    const decoded = decodeRfc9402HexFrame(target);
    setDecodedResult(decoded);
  };

  const handleLoadActiveFrameToDecoder = () => {
    setDecoderInput(compactHex);
    handleDecodePacket(compactHex);
  };

  const handleApplyWireConfigToShield = () => {
    if (!onUpdateCitizenState) return;
    onUpdateCitizenState((prev) => ({
      ...prev,
      isBroadcasting: true,
      privacyLevel,
      rangeMeters,
      emergencyPrivacyActive: emergencyOverride,
      rfc9402ComplianceEnabled: true,
    }));
    onAddLog?.({
      id: `wire_${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      scannerDevice: 'RFC-9402 Silicon Workbench',
      deviceType: 'smart_glasses',
      actionTaken: 'WIRE_FRAME_SYNCED',
      privacyApplied: privacyLevel,
      distanceMeters: rangeMeters,
      details: `Synced live 12B packet (${compactHex.slice(0, 17)}...) SSID ${wifiSsid} @ ${powerProfile.txPowerDbm} dBm.`,
    });
    setStatusNotice(`Applied packet policy (${privacyLevel}, ${rangeMeters}m) to active shield.`);
  };

  const handleDeriveZkmCommitment = async () => {
    setZkmBusy(true);
    try {
      const sampleCoordinates = Array.from({ length: 128 }, () =>
        Number((Math.random() * 2 - 1).toFixed(5))
      );
      const commitment = await computeBiometricZkmCommitment(sampleCoordinates);
      setZkmCommitment(commitment);
      onAddLog?.({
        id: `zkm_${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        scannerDevice: '128-Landmark Enclave',
        deviceType: 'cctv',
        actionTaken: 'ZKM_COMMITMENT_DERIVED',
        privacyApplied: privacyLevel,
        distanceMeters: 0,
        details: `Derived PBKDF2-SHA256 128-D face commitment tag ${commitment.bleVectorTagHex} (0 raw pixels stored).`,
      });
      setStatusNotice(`Generated fresh PBKDF2 128-landmark tag ${commitment.bleVectorTagHex}.`);
    } catch (err) {
      console.error('Biometric commitment failed:', err);
    } finally {
      setZkmBusy(false);
    }
  };

  // Seed initial 128-landmark demo commitment once
  useEffect(() => {
    let cancelled = false;
    const deterministicBaseline = Array.from({ length: 128 }, (_, i) => ((i * 17) % 100) / 100);
    computeBiometricZkmCommitment(deterministicBaseline, '0123456789ABCDEF0123456789ABCDEF')
      .then((res) => {
        if (!cancelled) setZkmCommitment(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(id);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleTestNativeBroadcast = async () => {
    const res = await startNativeBleBroadcast({
      secretKey: citizenState?.anonymousId || 'BLURBUBBLE_DEFAULT_SEED',
      compactFrameHex: compactHex,
      extendedAdHex: extendedHex,
      rotationEpochSec: childProtectionTag ? 90 : rotationEpochSec,
    });
    setNativeTxMessage(res.message);
    if (res.started) {
      onAddLog?.({
        id: `native_${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        scannerDevice: 'Capacitor BLE Peripheral',
        deviceType: 'smart_glasses',
        actionTaken: 'NATIVE_BLE_PERIPHERAL_TX',
        privacyApplied: privacyLevel,
        distanceMeters: rangeMeters,
        details: res.message,
      });
    }
  };

  const handleStopNativeBroadcast = async () => {
    const res = await stopNativeBleBroadcast();
    setNativeTxMessage(res.message);
  };

  const handleProbeNearbyGatt = async (filterBlurBubbleOnly: boolean) => {
    setGattBusy(true);
    try {
      const probe = await probeNearbyBleRfc9402Device(filterBlurBubbleOnly);
      setGattResult(probe);
      if (probe.rawFrameHex) {
        setDecoderInput(probe.rawFrameHex);
        setDecodedResult(probe.decodedRfc9402);
      }
      if (probe.connected) {
        onAddLog?.({
          id: `gatt_${Date.now()}`,
          timestamp: new Date().toLocaleTimeString(),
          scannerDevice: probe.deviceName,
          deviceType: 'cctv',
          actionTaken: 'BLE_GATT_HARDWARE_PROBE',
          privacyApplied: probe.decodedRfc9402?.privacyLevel || privacyLevel,
          distanceMeters: 1,
          details: `Connected ${probe.deviceName}${probe.batteryPercent !== null ? ` · Battery ${probe.batteryPercent}%` : ''}${probe.decodedRfc9402?.valid ? ' · RFC-9402 Valid' : ''}`,
        });
      }
    } finally {
      setGattBusy(false);
    }
  };

  const handleRunVectorSelfTest = () => {
    const report = runDeterministicHardwareVectorSelfTest();
    setVectorReport(report);
    setStatusNotice(
      report.allPassed
        ? 'All 3 deterministic nRF52840 / ESP32 byte-parity vectors passed.'
        : 'One or more deterministic firmware vectors failed.'
    );
  };

  const handleDownloadZkmJson = () => {
    if (!zkmCommitment) return;
    const blob = new Blob([JSON.stringify(zkmCommitment, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blurbubble-zkm-${zkmCommitment.bleVectorTagHex}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6 text-slate-300"
    >
      {/* 1. RFC-9402 Binary Wire-Format Forge & CRC-16 Verifier */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
              <Binary className="w-4 h-4" />
              <span>RFC-9402 Binary Wire Protocol • Draft-03 &amp; nRF52840 Parity</span>
            </div>
            <h3 className="text-lg font-bold text-white">
              Live BLE Packet Forge, CRC-16 Validator &amp; Hardware Duty Calculator
            </h3>
            <p className="text-xs text-slate-400 max-w-2xl">
              Generates real HMAC-SHA256 rotating epoch tokens packed into the exact 12-byte <code className="text-emerald-300">0xFE69</code> and 28-byte <code className="text-cyan-300">0xFD70</code> binary frames consumed by compliant ESP32/nRF52840 firmware.
            </p>
          </div>

          {onUpdateCitizenState && (
            <button
              type="button"
              id="btn-sync-wire-to-shield"
              onClick={handleApplyWireConfigToShield}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer whitespace-nowrap self-start lg:self-center"
            >
              <Radio className="w-4 h-4" />
              <span>Sync Frame Policy to Shield</span>
            </button>
          )}
        </div>

        {statusNotice && (
          <div className="px-3.5 py-2 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-xs font-mono text-emerald-300 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{statusNotice}</span>
          </div>
        )}

        {/* Frame Builder Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-mono uppercase text-slate-400">
                Privacy Opcode (Flags Bits 2–4)
              </span>
              <select
                id="select-wire-privacy-opcode"
                value={privacyLevel}
                onChange={(e) => setPrivacyLevel(e.target.value as PrivacyLevel)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500/50"
              >
                {MODE_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.opcode} — {m.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setEmergencyOverride((v) => !v)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  emergencyOverride
                    ? 'bg-rose-950/35 border-rose-500/40 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div className="text-[10px] font-mono uppercase text-slate-400">Bit 0 Flag</div>
                <div className="text-xs font-bold mt-0.5">
                  Emergency: {emergencyOverride ? 'SET (1)' : 'CLEAR (0)'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !childProtectionTag;
                  setChildProtectionTag(next);
                  setRotationEpochSec(next ? 90 : 300);
                }}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  childProtectionTag
                    ? 'bg-cyan-950/35 border-cyan-500/40 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div className="text-[10px] font-mono uppercase text-slate-400">Bit 1 • 90s HOTT</div>
                <div className="text-xs font-bold mt-0.5">
                  Child Tag: {childProtectionTag ? 'ACTIVE (90s)' : 'OFF (300s)'}
                </div>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs font-mono">
              <div>
                <div className="text-[10px] text-slate-500 uppercase">Current UTC Epoch Slot</div>
                <div className="text-white font-bold tabular-nums">
                  #{epochInfo.bucket} ({childProtectionTag ? '90s HOTT' : '300s Std'})
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-slate-500 uppercase">Next Token Rotation</div>
                <div className="text-emerald-400 font-bold tabular-nums">
                  {epochInfo.remaining}s remaining
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs font-mono">
              <div className="flex items-center gap-2 min-w-0">
                <Wifi className="w-4 h-4 text-cyan-400 shrink-0" />
                <div className="truncate">
                  <div className="text-[10px] text-slate-500 uppercase">802.11 Wi-Fi Fallback SSID</div>
                  <div className="text-cyan-300 font-bold truncate">{wifiSsid}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(wifiSsid, 'ssid')}
                className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] hover:text-white cursor-pointer shrink-0"
              >
                {copiedKey === 'ssid' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Byte Output + CRC-16 Decoder */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-emerald-400">
                  12-Byte Compact Frame (Service UUID 0xFE69 • CRC-16/MODBUS)
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(cArraySnippet, 'c_array')}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-mono text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  {copiedKey === 'c_array' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'c_array' ? 'Copied C Array' : 'Copy C Header'}</span>
                </button>
              </div>
              <div className="p-3 rounded-lg bg-black/60 border border-slate-900 font-mono text-xs text-emerald-300 tracking-wider break-all">
                {compactHex || 'Deriving HMAC-SHA256 frame...'}
              </div>

              <div className="text-[11px] font-mono text-slate-400 pt-1">
                28-Byte Extended Hardware AD Packet (UUID 0xFD70 • Company 0x04BB):
              </div>
              <div className="p-3 rounded-lg bg-black/60 border border-slate-900 font-mono text-[11px] text-cyan-300 break-all">
                {extendedHex || 'Deriving AD packet...'}
              </div>
            </div>

            {/* Live Checksum & Hex Decoder */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-white">
                  BLE Packet Decoder &amp; CRC-16 Tamper Check
                </span>
                <button
                  type="button"
                  onClick={handleLoadActiveFrameToDecoder}
                  className="text-xs font-mono text-cyan-400 hover:text-cyan-300 cursor-pointer"
                >
                  Load Current 12B Frame
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="input-wire-hex-decoder"
                  type="text"
                  value={decoderInput}
                  onChange={(e) => setDecoderInput(e.target.value)}
                  placeholder="Paste 12-byte (0xFE69) or 28-byte (0xFD70) hex frame..."
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-white focus:outline-none focus:border-cyan-500/60"
                />
                <button
                  type="button"
                  id="btn-verify-wire-crc"
                  onClick={() => handleDecodePacket()}
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-bold text-xs cursor-pointer whitespace-nowrap"
                >
                  Verify &amp; Decode
                </button>
              </div>

              {decodedResult && (
                <div
                  className={`p-3 rounded-xl border text-xs font-mono space-y-1.5 ${
                    decodedResult.valid
                      ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/35 border-rose-500/40 text-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="flex items-center gap-1.5">
                      {decodedResult.valid ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-rose-400" />
                      )}
                      {decodedResult.valid ? 'VALID WIRE FRAME' : 'INVALID / CORRUPTED FRAME'}
                    </span>
                    <span>{decodedResult.frameFormat}</span>
                  </div>
                  {decodedResult.valid ? (
                    <div className="text-[11px] text-slate-300">
                      Mode: <strong className="text-white">{decodedResult.privacyLevel ?? 'Extended AD'}</strong>
                      {decodedResult.checksumHex ? ` • CRC-16: ${decodedResult.checksumHex} (OK)` : ''}
                      {decodedResult.childProtectionTag ? ' • Child HOTT Flag ACTIVE' : ''}
                      {decodedResult.emergencyOverride ? ' • Emergency Flag SET' : ''}
                    </div>
                  ) : (
                    <div className="text-[11px] text-rose-300">
                      {decodedResult.reason}
                      {decodedResult.expectedChecksumHex
                        ? ` Expected CRC-16: ${decodedResult.expectedChecksumHex}`
                        : ''}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Silicon Power Budget & ZKM 128-Landmark Enclave Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PCB Duty-Cycle & CR2032 Battery Simulator */}
        <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>PCB Power Duty-Cycle &amp; Link Budget</span>
            </h4>
            <span className="text-xs font-mono text-slate-400">TPS62740 360nA LDO</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="text-[11px] font-mono text-slate-400 uppercase">Target SoC</span>
              <select
                value={socModel}
                onChange={(e) => setSocModel(e.target.value as 'nrf52840' | 'esp32_c3')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="esp32_c3">ESP32-C3FN4 (1.8µA Sleep)</option>
                <option value="nrf52840">Nordic nRF52840 (4.5µA Sleep)</option>
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-mono text-slate-400 uppercase">Power Cell</span>
              <select
                value={batteryModel}
                onChange={(e) => setBatteryModel(e.target.value as 'cr2032_220mah' | 'pebble_lipo_150mah')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="cr2032_220mah">CR2032 Coin Cell (220 mAh)</option>
                <option value="pebble_lipo_150mah">Pebble LiPo Pouch (150 mAh)</option>
              </select>
            </label>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-mono mb-1">
                <span className="text-slate-400 flex items-center gap-1">
                  <Sliders className="w-3.5 h-3.5 text-emerald-400" /> Advertising Interval
                </span>
                <span className="text-emerald-400 font-bold tabular-nums">{advIntervalMs} ms</span>
              </div>
              <input
                type="range"
                min={500}
                max={5000}
                step={50}
                value={advIntervalMs}
                onChange={(e) => setAdvIntervalMs(Number(e.target.value))}
                className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-emerald-400 border border-slate-800"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex-1">
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-400">Target Radius</span>
                  <span className="text-cyan-400 font-bold tabular-nums">{rangeMeters} m</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={50}
                  value={rangeMeters}
                  onChange={(e) => setRangeMeters(Number(e.target.value))}
                  className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-400 border border-slate-800"
                />
              </div>

              <div className="flex rounded-xl bg-slate-950 border border-slate-800 p-1 gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setEnvironment('indoor')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                    environment === 'indoor' ? 'bg-slate-800 text-white' : 'text-slate-500'
                  }`}
                >
                  Indoor
                </button>
                <button
                  type="button"
                  onClick={() => setEnvironment('los')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                    environment === 'los' ? 'bg-slate-800 text-white' : 'text-slate-500'
                  }`}
                >
                  LOS
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[10px] font-mono text-slate-500 uppercase">Avg Draw</div>
              <div className="text-sm font-bold text-white font-mono tabular-nums">
                {powerProfile.averageCurrentUa} µA
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[10px] font-mono text-slate-500 uppercase flex items-center gap-1">
                <Battery className="w-3 h-3 text-emerald-400" /> Lifespan
              </div>
              <div className="text-sm font-bold text-emerald-400 font-mono tabular-nums">
                {powerProfile.estimatedDays}d ({powerProfile.estimatedMonths}mo)
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[10px] font-mono text-slate-500 uppercase">EIRP Power</div>
              <div className="text-sm font-bold text-cyan-400 font-mono tabular-nums">
                {powerProfile.txPowerDbm >= 0 ? `+${powerProfile.txPowerDbm}` : powerProfile.txPowerDbm} dBm
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[10px] font-mono text-slate-500 uppercase">Edge RSSI</div>
              <div
                className={`text-sm font-bold font-mono tabular-nums ${
                  powerProfile.meetsDraft70DbmThreshold ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {powerProfile.estimatedRssiAtBoundaryDbm} dBm
              </div>
            </div>
          </div>
        </div>

        {/* Patent Claim 6: 128-Landmark Zero-Knowledge Face Commitment Enclave */}
        <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-emerald-400" />
              <span>128-Landmark ZKM Face Commitment (Claim 6)</span>
            </h4>
            <span className="text-xs font-mono text-slate-400">PBKDF2 10k × SHA-256</span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Derives a one-way cryptographic commitment from a normalized 128-point facial landmark geometry array and a random 16-byte hardware salt—zero raw face images leave device memory.
          </p>

          {zkmCommitment && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase">BLE Matching Vector Tag</div>
                  <div className="text-sm font-bold text-emerald-400 mt-0.5 tabular-nums">
                    {zkmCommitment.bleVectorTagHex}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase">CSPRNG Salt (16 Bytes)</div>
                  <div className="text-xs font-bold text-slate-300 mt-0.5 truncate">
                    {zkmCommitment.saltHex}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] space-y-1">
                <div className="text-[10px] text-slate-500 uppercase flex items-center gap-1">
                  <Key className="w-3 h-3 text-cyan-400" />
                  SHA-256 Enclave Commitment Digest (256-Bit)
                </div>
                <div className="text-cyan-300 break-all">{zkmCommitment.commitmentHex}</div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              id="btn-derive-zkm-face-hash"
              onClick={handleDeriveZkmCommitment}
              disabled={zkmBusy}
              className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-mono font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${zkmBusy ? 'animate-spin' : ''}`} />
              <span>{zkmBusy ? 'Hashing 128 Vectors...' : 'Generate Salted 128-D Commitment'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadZkmJson}
              disabled={!zkmCommitment}
              className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>Export ZKM JSON</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Native Mobile Capacitor Bridge, Live GATT Prober & Firmware Test Vectors */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-cyan-400" />
              <span>Capacitor Mobile Shell, Live GATT Scanner &amp; Firmware Vectors</span>
            </h4>
            <p className="text-xs text-slate-400">
              {runtimeCap.summary}
            </p>
          </div>
          <span className="text-xs font-mono text-emerald-300 font-bold shrink-0">
            Host: {runtimeCap.platform}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Native Mobile Peripheral Bridge + Live Web Bluetooth GATT Probe */}
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                id="btn-test-native-ble"
                onClick={handleTestNativeBroadcast}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-bold text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Trigger Native 0xFE69 Broadcast</span>
              </button>

              {runtimeCap.canAdvertisePeripheral && (
                <button
                  type="button"
                  onClick={handleStopNativeBroadcast}
                  className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono font-bold text-xs transition cursor-pointer whitespace-nowrap"
                >
                  Stop Native TX
                </button>
              )}

              <button
                type="button"
                id="btn-probe-rfc9402-gatt"
                disabled={gattBusy}
                onClick={() => handleProbeNearbyGatt(true)}
                className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-mono font-bold text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <Bluetooth className="w-3.5 h-3.5" />
                <span>{gattBusy ? 'Scanning BLE...' : 'Scan RFC-9402 Beacons'}</span>
              </button>

              <button
                type="button"
                disabled={gattBusy}
                onClick={() => handleProbeNearbyGatt(false)}
                className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono font-bold text-xs transition cursor-pointer whitespace-nowrap"
              >
                Probe Any Nearby BLE
              </button>
            </div>

            {nativeTxMessage && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200">
                {nativeTxMessage}
              </div>
            )}

            {gattResult && (
              <div
                className={`p-3.5 rounded-xl border text-xs font-mono space-y-1.5 ${
                  gattResult.connected
                    ? 'bg-emerald-950/25 border-emerald-500/35 text-emerald-200'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">{gattResult.deviceName}</span>
                  <span className="text-[11px]">{gattResult.connected ? 'CONNECTED' : 'NOT CONNECTED'}</span>
                </div>
                {gattResult.reason && <div className="text-slate-400">{gattResult.reason}</div>}
                {gattResult.connected && (
                  <div className="text-[11px] text-slate-300 flex flex-wrap gap-3">
                    {gattResult.batteryPercent !== null && <span>Battery: {gattResult.batteryPercent}%</span>}
                    {gattResult.manufacturerName && <span>Mfg: {gattResult.manufacturerName}</span>}
                    {gattResult.firmwareRevision && <span>FW: {gattResult.firmwareRevision}</span>}
                    {gattResult.decodedRfc9402 && (
                      <span className={gattResult.decodedRfc9402.valid ? 'text-emerald-300' : 'text-rose-300'}>
                        {gattResult.decodedRfc9402.frameFormat} ({gattResult.decodedRfc9402.valid ? 'CRC Valid' : 'Invalid'})
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">
                Capacitor iOS &amp; Android Build Pipeline (dist/ → Native Store)
              </div>
              {CAPACITOR_CLI_BOOT_STEPS.map((cmd, idx) => (
                <div key={idx} className="text-[11px] font-mono text-cyan-300 break-all">
                  {idx + 1}. {cmd}
                </div>
              ))}
            </div>
          </div>

          {/* Deterministic Hardware Firmware Byte-Parity Self-Test */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-slate-300 font-bold">
                nRF52840 / ESP32 Byte-Parity Vector Check
              </span>
              <button
                type="button"
                id="btn-run-vector-selftest"
                onClick={handleRunVectorSelfTest}
                className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-emerald-500/40 text-emerald-300 font-mono font-bold text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Run Firmware Vectors</span>
              </button>
            </div>

            {vectorReport ? (
              <div className="space-y-2">
                {vectorReport.checks.map((chk) => (
                  <div
                    key={chk.name}
                    className={`p-3 rounded-xl border text-xs font-mono space-y-1 ${
                      chk.passed
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-200'
                        : 'bg-rose-950/20 border-rose-500/30 text-rose-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{chk.name}</span>
                      <span>{chk.passed ? 'PASS' : 'FAIL'}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 break-all">{chk.expectedHex}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 leading-relaxed">
                Click <strong>Run Firmware Vectors</strong> to verify byte-for-byte parity between the TypeScript wire forge and the packed C struct in <code className="text-cyan-300">nrf52840_beacon.cpp</code> (including CRC-16/MODBUS <code className="text-emerald-300">0xA001</code> tamper rejection and 28-byte <code className="text-cyan-300">0xFD70</code> frames).
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default ProtocolSiliconLab;
