import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bluetooth,
  Check,
  Copy,
  Download,
  History,
  Radio,
  Search,
  ShieldCheck,
  Trash2,
  Usb,
  Wifi,
} from 'lucide-react';
import {
  classifyNearbySignal,
  type ClassifiedNearbySignal,
  type SignalCategory,
} from '../../lib/nearbySignalClassifier';
import {
  exportSightingsAsCsv,
  getRepeatedSightings,
  isRepeatedFollowAlert,
  pruneSightingRecords,
  recordSighting,
  setSightingSafeFlag,
  updateSightingNote,
  type NearbySightingRecord,
} from '../../lib/nearbySightingLedger';
import {
  detectNearbyScanCapabilities,
  getNativeNearbyDevices,
  probeNearbyBleRfc9402Device,
  scanNativeWifiNetworks,
  startNativeNearbyScan,
  stopNativeNearbyScan,
} from '../../lib/nativeBleBridge';
import { extractRfc9402HexFromSerialLine } from '../../lib/rfc9402WireProtocol';
import { downloadJson, downloadText } from '../../lib/downloadBlob';
import { readLocalJson, writeLocalJson } from '../../lib/persistenceAdapter';
import {
  DEFAULT_FOLLOW_ALERT_SETTINGS,
  dispatchLocalFollowNotification,
  evaluateFollowAlerts,
  type FollowAlertSettings,
} from '../../lib/followAlertEngine';
import { FollowAlertSettingsStrip } from './FollowAlertSettingsStrip';

const SIGHTING_STORAGE_KEY = 'bb_nearby_sightings_v1';
const ALERT_SETTINGS_KEY = 'bb_follow_alert_settings_v1';
const ALERT_COOLDOWN_KEY = 'bb_follow_alert_cooldowns_v1';

const CATEGORY_TABS: Array<{ id: 'all' | SignalCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'bb_ble_v1', label: 'BB-BLE-v1' },
  { id: 'tracker', label: 'Trackers' },
  { id: 'glasses_cue', label: 'Glasses' },
  { id: 'ai_wearable', label: 'AI Pins' },
  { id: 'generic_ble', label: 'BLE' },
  { id: 'wifi_ap', label: 'Wi-Fi' },
];

const CATEGORY_LABELS: Record<SignalCategory, string> = {
  bb_ble_v1: 'Opt-Out Tag',
  tracker: 'Possible Tracker',
  glasses_cue: 'Possible Glasses',
  ai_wearable: 'Possible AI Wearable',
  generic_ble: 'Generic BLE',
  wifi_ap: 'Wi-Fi AP',
};

function confidenceText(conf: ClassifiedNearbySignal['confidence']): string {
  if (conf === 'verified') return 'CRC verified';
  if (conf === 'possible_cue') return 'Possible cue';
  return 'Generic';
}

function zoneText(zone: ClassifiedNearbySignal['zone']): string {
  if (zone === 'immediate') return 'Immediate';
  if (zone === 'near') return 'Near';
  if (zone === 'far') return 'Far';
  return 'Range unknown';
}

function categoryToneClass(cat: SignalCategory): string {
  switch (cat) {
    case 'bb_ble_v1':
      return 'text-emerald-400';
    case 'tracker':
      return 'text-rose-400';
    case 'glasses_cue':
      return 'text-amber-300';
    case 'ai_wearable':
      return 'text-amber-300';
    case 'wifi_ap':
      return 'text-amber-300';
    default:
      return 'text-slate-400';
  }
}

export interface RealNearbyScannerProps {
  onAddLog?: (message: string) => void;
}

export function RealNearbyScanner({ onAddLog }: RealNearbyScannerProps) {
  const caps = useMemo(() => detectNearbyScanCapabilities(), []);

  const [viewMode, setViewMode] = useState<'live' | 'sightings'>('live');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SignalCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [nativeScanning, setNativeScanning] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [wifiCooldownSec, setWifiCooldownSec] = useState(0);
  const [serialInput, setSerialInput] = useState('');
  const [showSerialBox, setShowSerialBox] = useState(false);

  const [liveSignals, setLiveSignals] = useState<ClassifiedNearbySignal[]>([]);
  const [rssiHistory, setRssiHistory] = useState<Record<string, number[]>>({});
  const [selectedFingerprint, setSelectedFingerprint] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [sightings, setSightings] = useState<NearbySightingRecord[]>(() =>
    pruneSightingRecords(readLocalJson<NearbySightingRecord[]>(SIGHTING_STORAGE_KEY, []))
  );
  const [alertSettings, setAlertSettings] = useState<FollowAlertSettings>(() =>
    readLocalJson<FollowAlertSettings>(ALERT_SETTINGS_KEY, DEFAULT_FOLLOW_ALERT_SETTINGS)
  );

  const pollTimerRef = useRef<number | null>(null);
  const alertCooldownRef = useRef<Record<string, number>>(
    readLocalJson<Record<string, number>>(ALERT_COOLDOWN_KEY, {})
  );

  useEffect(() => {
    writeLocalJson(SIGHTING_STORAGE_KEY, sightings);
    const due = evaluateFollowAlerts(sightings, alertSettings, alertCooldownRef.current);
    if (due.length > 0) {
      const first = due[0];
      alertCooldownRef.current = { ...alertCooldownRef.current, [first.fingerprint]: Date.now() };
      writeLocalJson(ALERT_COOLDOWN_KEY, alertCooldownRef.current);
      void dispatchLocalFollowNotification(first);
      onAddLog?.(`Follow-tracker alert triggered: ${first.title}`);
    }
  }, [sightings, alertSettings, onAddLog]);

  useEffect(() => {
    writeLocalJson(ALERT_SETTINGS_KEY, alertSettings);
  }, [alertSettings]);

  useEffect(() => {
    if (wifiCooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setWifiCooldownSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [wifiCooldownSec]);

  const ingestSignal = useCallback(
    (signal: ClassifiedNearbySignal) => {
      setLiveSignals((prev) => {
        const filtered = prev.filter((item) => item.fingerprint !== signal.fingerprint);
        return [signal, ...filtered].slice(0, 120);
      });
      if (signal.rssiDbm !== null) {
        setRssiHistory((prev) => {
          const prior = prev[signal.fingerprint] ?? [];
          return {
            ...prev,
            [signal.fingerprint]: [...prior, signal.rssiDbm as number].slice(-20),
          };
        });
      }
      setSightings((prev) => recordSighting(prev, signal));
      setSelectedFingerprint((prev) => prev ?? signal.fingerprint);
    },
    []
  );

  const pollNativeDevices = useCallback(async () => {
    const rawDevices = await getNativeNearbyDevices();
    for (const dev of rawDevices) {
      const classified = classifyNearbySignal({
        id: dev.id,
        transport: 'capacitor_ble',
        localName: dev.localName ?? null,
        rssiDbm: typeof dev.rssiDbm === 'number' ? dev.rssiDbm : null,
        serviceUuids: dev.serviceUuids,
        manufacturerCompanyIds: dev.manufacturerCompanyIds,
        manufacturerDataHexById: dev.manufacturerDataHexById,
        serviceDataHexByUuid: dev.serviceDataHexByUuid,
      });
      ingestSignal(classified);
    }
  }, [ingestSignal]);

  useEffect(() => {
    if (!nativeScanning) {
      if (pollTimerRef.current !== null) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      return;
    }
    void pollNativeDevices();
    pollTimerRef.current = window.setInterval(() => {
      void pollNativeDevices();
    }, 2500);
    return () => {
      if (pollTimerRef.current !== null) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [nativeScanning, pollNativeDevices]);

  useEffect(() => {
    return () => {
      if (nativeScanning) {
        void stopNativeNearbyScan();
      }
    };
  }, [nativeScanning]);

  const handleToggleNativeScan = async () => {
    setErrorMessage(null);
    if (nativeScanning) {
      await stopNativeNearbyScan();
      setNativeScanning(false);
      setStatusMessage('Continuous native BLE scan stopped.');
      return;
    }
    setBusyAction('native-ble');
    const res = await startNativeNearbyScan(-95);
    setBusyAction(null);
    if (!res.started) {
      setErrorMessage(res.message);
      return;
    }
    setNativeScanning(true);
    setStatusMessage('Scanning nearby BLE signals via native Capacitor bridge...');
    onAddLog?.('Started continuous native BLE nearby scan.');
  };

  const handleWebBluetoothPick = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setBusyAction('web-bt');
    const probe = await probeNearbyBleRfc9402Device(false);
    setBusyAction(null);
    if (!probe.connected) {
      setErrorMessage(probe.reason || 'Bluetooth picker closed without selecting a device.');
      return;
    }
    const serviceDataHexByUuid: Record<string, string> = {};
    const serviceUuids: string[] = [];
    if (probe.rawFrameHex) {
      serviceUuids.push('FE69');
      serviceDataHexByUuid.FE69 = probe.rawFrameHex;
    }
    const classified = classifyNearbySignal({
      id: probe.deviceId || probe.deviceName,
      transport: 'web_bluetooth',
      localName: probe.deviceName,
      rssiDbm: null, // Web Bluetooth requestDevice does not expose live RSSI
      serviceUuids,
      serviceDataHexByUuid,
    });
    ingestSignal(classified);
    setStatusMessage(`Inspected "${probe.deviceName}" via browser Bluetooth picker.`);
    onAddLog?.(`Inspected nearby BLE device (${probe.deviceName}).`);
  };

  const handleAndroidWifiScan = async () => {
    setErrorMessage(null);
    setBusyAction('wifi');
    const res = await scanNativeWifiNetworks(true);
    setBusyAction(null);
    if (!res.supported) {
      setErrorMessage(res.reason || caps.wifiNote);
      return;
    }
    if (res.throttled && res.nextScanAvailableInSec > 0) {
      setWifiCooldownSec(res.nextScanAvailableInSec);
      setStatusMessage(
        `Showing cached Wi-Fi results. Android allows next fresh scan in ${res.nextScanAvailableInSec}s.`
      );
    } else {
      setStatusMessage(`Received ${res.networks.length} nearby Wi-Fi network(s) from Android.`);
    }
    for (const net of res.networks) {
      const classified = classifyNearbySignal({
        id: net.bssid || net.ssid || `wifi-${Date.now()}`,
        transport: 'capacitor_wifi',
        ssid: net.ssid,
        bssid: net.bssid,
        rssiDbm: typeof net.rssiDbm === 'number' ? net.rssiDbm : null,
        wifiSecurity: net.security,
        ageSeconds: typeof net.ageSeconds === 'number' ? net.ageSeconds : null,
      });
      ingestSignal(classified);
    }
  };

  const handleDecodeSerialLine = () => {
    setErrorMessage(null);
    const trimmed = serialInput.trim();
    if (!trimmed) return;
    const decoded = extractRfc9402HexFromSerialLine(trimmed);
    const hexMatch = trimmed.replace(/BB_TX_HEX\s*=\s*/i, '');
    const classified = classifyNearbySignal({
      id: decoded?.ephemeralTokenHex || `serial-${Date.now()}`,
      transport: 'usb_serial',
      localName: 'USB Serial Receiver',
      rssiDbm: null,
      serviceUuids: ['FE69'],
      serviceDataHexByUuid: { FE69: hexMatch },
    });
    ingestSignal(classified);
    setSerialInput('');
    setStatusMessage(
      decoded?.valid
        ? `Decoded verified BB-BLE-v1 frame (${decoded.checksumHex}).`
        : 'Logged frame from serial line (CRC check failed or incomplete).'
    );
  };

  const filteredLive = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return liveSignals.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.detailLabel.toLowerCase().includes(q) ||
        item.matchedIdentifier.toLowerCase().includes(q)
      );
    });
  }, [liveSignals, categoryFilter, searchQuery]);

  const repeatedSightings = useMemo(() => getRepeatedSightings(sightings), [sightings]);
  const activeAlertsCount = useMemo(
    () => repeatedSightings.filter(isRepeatedFollowAlert).length,
    [repeatedSightings]
  );

  const selectedSignal = useMemo(
    () => liveSignals.find((item) => item.fingerprint === selectedFingerprint) ?? filteredLive[0] ?? null,
    [liveSignals, selectedFingerprint, filteredLive]
  );

  const selectedRecord = useMemo(
    () =>
      selectedSignal
        ? sightings.find((rec) => rec.fingerprint === selectedSignal.fingerprint) ?? null
        : null,
    [sightings, selectedSignal]
  );

  const handleCopyDetails = async (item: ClassifiedNearbySignal) => {
    const text = [
      `${item.label} (${CATEGORY_LABELS[item.category]})`,
      `Match: ${item.matchedIdentifier} · ${confidenceText(item.confidence)}`,
      `RSSI: ${item.rssiDbm === null ? 'unavailable' : `${item.rssiDbm} dBm`} (${zoneText(item.zone)})`,
      `Source: ${item.transport} · ${item.timestamp}`,
      item.reason,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.fingerprint);
      setTimeout(() => setCopiedId((prev) => (prev === item.fingerprint ? null : prev)), 1800);
    } catch {
      // Clipboard may be blocked
    }
  };

  const renderSparkline = (values: number[]) => {
    if (values.length < 2) return null;
    const min = -100;
    const max = -30;
    const width = 160;
    const height = 34;
    const points = values
      .map((val, idx) => {
        const x = (idx / (values.length - 1)) * width;
        const clamped = Math.max(min, Math.min(max, val));
        const y = height - ((clamped - min) / (max - min)) * height;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-9 overflow-visible"
        aria-label="Recent signal strength trend"
      >
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points}
          className="text-emerald-400"
        />
      </svg>
    );
  };

  return (
    <div className="space-y-4 font-sans">
      <FollowAlertSettingsStrip
        settings={alertSettings}
        onChange={setAlertSettings}
        onFeedback={(msg) => setStatusMessage(msg)}
      />

      {/* Honest OS Capability & Control Surface */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-white">Real Nearby Scanner</h3>
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
              {caps.bleNote} <span className="text-slate-500">·</span> {caps.wifiNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {caps.nativeAllBleScan && (
              <button
                type="button"
                id="btn-toggle-native-nearby-scan"
                disabled={busyAction === 'native-ble'}
                onClick={handleToggleNativeScan}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
                  nativeScanning
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'bg-slate-800 text-white hover:bg-slate-700 border border-slate-700'
                }`}
              >
                <Radio className="w-4 h-4 shrink-0" />
                <span>{nativeScanning ? 'Stop BLE Scan' : 'Start BLE Scan'}</span>
              </button>
            )}

            {caps.webBluetoothPicker && (
              <button
                type="button"
                id="btn-web-bluetooth-pick"
                disabled={busyAction === 'web-bt'}
                onClick={handleWebBluetoothPick}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bluetooth className="w-4 h-4 shrink-0" />
                <span>{busyAction === 'web-bt' ? 'Opening Picker...' : 'Pick Nearby BLE'}</span>
              </button>
            )}

            <button
              type="button"
              id="btn-scan-android-wifi"
              disabled={busyAction === 'wifi' || (!caps.nativeWifiScan && wifiCooldownSec > 0)}
              onClick={handleAndroidWifiScan}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wifi className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">
                {wifiCooldownSec > 0
                  ? `Wi-Fi (${wifiCooldownSec}s)`
                  : caps.nativeWifiScan
                    ? 'Scan Wi-Fi'
                    : 'Wi-Fi Info'}
              </span>
            </button>

            <button
              type="button"
              id="btn-toggle-serial-import"
              onClick={() => setShowSerialBox((prev) => !prev)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Usb className="w-4 h-4 shrink-0" />
              <span>USB Serial</span>
            </button>
          </div>
        </div>

        {showSerialBox && (
          <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={serialInput}
              onChange={(e) => setSerialInput(e.target.value)}
              placeholder="Paste BB_TX_HEX=... from ESP32-C3 / nRF52840 serial monitor"
              className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={handleDecodeSerialLine}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Decode Frame
            </button>
          </div>
        )}

        {statusMessage && (
          <p className="text-xs text-emerald-400">{statusMessage}</p>
        )}
        {errorMessage && (
          <p className="text-xs text-rose-400">{errorMessage}</p>
        )}

        {/* Active Repeat-Sighting Alert Strip */}
        {activeAlertsCount > 0 && (
          <button
            type="button"
            onClick={() => setViewMode('sightings')}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/35 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-rose-500/15 transition"
          >
            <span className="text-xs font-medium text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {activeAlertsCount} unrecognized tracker or device cue repeated across 10+ minutes.
              </span>
            </span>
            <span className="text-xs font-semibold text-rose-200 whitespace-nowrap shrink-0">
              Review
            </span>
          </button>
        )}
      </div>

      {/* View Switcher + Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl w-fit">
          <button
            type="button"
            id="btn-scanner-view-live"
            onClick={() => setViewMode('live')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
              viewMode === 'live'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Live Feed ({liveSignals.length})
          </button>
          <button
            type="button"
            id="btn-scanner-view-sightings"
            onClick={() => setViewMode('sightings')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'sightings'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5 shrink-0" />
            <span>Repeat Sightings ({repeatedSightings.length})</span>
          </button>
        </div>

        {viewMode === 'live' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto max-w-full">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition cursor-pointer ${
                    categoryFilter === tab.id
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <label className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by name or ID"
                className="min-h-[40px] pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-600"
              />
            </label>
          </div>
        )}
      </div>

      {/* Main Content */}
      {viewMode === 'live' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Signal List */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            {filteredLive.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-white">No real signals captured yet</p>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  {caps.nativeAllBleScan
                    ? 'Tap Start BLE Scan to detect nearby opt-out tags, trackers, possible smart-glasses cues, and generic BLE devices.'
                    : caps.webBluetoothPicker
                      ? 'Tap Pick Nearby BLE to inspect a real Bluetooth device, or paste a BB_TX_HEX line from an ESP32-C3 USB tag.'
                      : 'This browser blocks Web Bluetooth scanning. Use USB Serial on desktop Chrome or open the Capacitor iOS/Android build.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800">
                {filteredLive.map((item) => {
                  const isSelected = selectedSignal?.fingerprint === item.fingerprint;
                  const rec = sightings.find((s) => s.fingerprint === item.fingerprint);
                  return (
                    <button
                      key={item.fingerprint}
                      type="button"
                      onClick={() => setSelectedFingerprint(item.fingerprint)}
                      className={`w-full min-h-[64px] px-4 py-3 text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                        isSelected ? 'bg-slate-800/70' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-medium text-white truncate">
                          {item.label}
                          {rec?.isMarkedSafe && (
                            <span className="text-xs font-normal text-emerald-400"> · Marked safe</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          <span className={categoryToneClass(item.category)}>
                            {CATEGORY_LABELS[item.category]}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{confidenceText(item.confidence)}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono">{item.matchedIdentifier}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums font-mono">
                        <div className="text-xs font-semibold text-white">
                          {item.rssiDbm === null ? '—' : `${item.rssiDbm} dBm`}
                        </div>
                        <div className="text-[11px] text-slate-400 font-sans">
                          {zoneText(item.zone)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detail Inspector */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            {!selectedSignal ? (
              <div className="space-y-2 py-4">
                <p className="text-sm font-medium text-white">Signal Details</p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Select a detected device to inspect its matched Bluetooth SIG / Wi-Fi cue, signal trend, OS caveats, and safe-list options.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <div className="text-xs text-slate-400">
                    <span className={categoryToneClass(selectedSignal.category)}>
                      {CATEGORY_LABELS[selectedSignal.category]}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{confidenceText(selectedSignal.confidence)}</span>
                  </div>
                  <h4 className="text-base font-semibold text-white">{selectedSignal.label}</h4>
                  <p className="text-xs font-mono text-slate-400">
                    {selectedSignal.detailLabel} · {selectedSignal.matchedIdentifier}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800 text-xs tabular-nums">
                  <div>
                    <span className="text-slate-400 block">Signal Strength</span>
                    <span className="font-mono font-semibold text-white">
                      {selectedSignal.rssiDbm === null
                        ? 'Not exposed by browser'
                        : `${selectedSignal.rssiDbm} dBm`}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Estimated Zone</span>
                    <span className="font-semibold text-white">{zoneText(selectedSignal.zone)}</span>
                  </div>
                </div>

                {(rssiHistory[selectedSignal.fingerprint]?.length ?? 0) >= 2 && (
                  <div className="pt-2 border-t border-slate-800 space-y-1">
                    <span className="text-xs text-slate-400">Real RSSI History</span>
                    {renderSparkline(rssiHistory[selectedSignal.fingerprint])}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-800 space-y-1.5 text-xs leading-relaxed">
                  <p className="text-slate-200">{selectedSignal.reason}</p>
                  {selectedSignal.caveat && (
                    <p className="text-slate-400">{selectedSignal.caveat}</p>
                  )}
                </div>

                {selectedRecord && (
                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    <label className="text-xs text-slate-400 block" htmlFor="nearby-device-note">
                      Local Note (stays on this device)
                    </label>
                    <input
                      id="nearby-device-note"
                      type="text"
                      value={selectedRecord.userNote}
                      onChange={(e) =>
                        setSightings((prev) =>
                          updateSightingNote(prev, selectedRecord.fingerprint, e.target.value)
                        )
                      }
                      placeholder="e.g., My keychain tag"
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-500"
                    />
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
                  {selectedRecord && (
                    <button
                      type="button"
                      onClick={() =>
                        setSightings((prev) =>
                          setSightingSafeFlag(
                            prev,
                            selectedRecord.fingerprint,
                            !selectedRecord.isMarkedSafe
                          )
                        )
                      }
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{selectedRecord.isMarkedSafe ? 'Unmark Safe' : 'Mark as Mine / Safe'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopyDetails(selectedSignal)}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === selectedSignal.fingerprint ? (
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Copy className="w-4 h-4 shrink-0" />
                    )}
                    <span>{copiedId === selectedSignal.fingerprint ? 'Copied' : 'Copy Details'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Local-Only Repeat-Sighting Log */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-white">Local-Only Repeat Sightings (24h Window)</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Stored strictly on this device (max 200 entries, auto-pruned after 24 hours). Flags unrecognized trackers or cues seen across 3+ separate 5-minute windows.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={sightings.length === 0}
                onClick={() =>
                  downloadText(
                    exportSightingsAsCsv(sightings),
                    'blurbubble-nearby-sightings.csv',
                    'text/csv;charset=utf-8'
                  )
                }
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                disabled={sightings.length === 0}
                onClick={() => downloadJson(sightings, 'blurbubble-nearby-sightings.json')}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                disabled={sightings.length === 0}
                onClick={() => {
                  setSightings([]);
                  setLiveSignals([]);
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 disabled:opacity-40 border border-slate-700 text-xs font-semibold text-rose-300 flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>Clear All</span>
              </button>
            </div>
          </div>

          {repeatedSightings.length === 0 ? (
            <div className="py-8 text-center space-y-1.5 border-t border-slate-800">
              <p className="text-sm font-medium text-white">No repeated sightings yet</p>
              <p className="text-xs text-slate-400">
                Total logged signals in last 24h: <span className="tabular-nums font-mono">{sightings.length}</span>. Devices seen across 2 or more separate 5-minute windows appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800 border-t border-slate-800">
              {repeatedSightings.map((rec) => {
                const isAlert = isRepeatedFollowAlert(rec);
                return (
                  <div
                    key={rec.fingerprint}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-sm font-medium text-white">
                        {rec.label}
                        {isAlert && (
                          <span className="text-xs font-semibold text-rose-400"> · Repeat alert</span>
                        )}
                        {rec.isMarkedSafe && (
                          <span className="text-xs font-normal text-emerald-400"> · Safe</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 tabular-nums">
                        <span className="font-mono">{rec.matchedIdentifier}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{rec.sightingCount} sightings across {rec.distinctBuckets.length} windows</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono">
                          Peak {rec.peakRssiDbm === null ? '—' : `${rec.peakRssiDbm} dBm`}
                        </span>
                        {rec.userNote && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="text-slate-300">{rec.userNote}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSightings((prev) =>
                          setSightingSafeFlag(prev, rec.fingerprint, !rec.isMarkedSafe)
                        )
                      }
                      className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {rec.isMarkedSafe ? 'Undo Safe' : 'Mark Safe'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
