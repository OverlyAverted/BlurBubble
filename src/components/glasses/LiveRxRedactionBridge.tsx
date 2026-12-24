import { useEffect, useRef, useState } from 'react';
import { Compass, Radio, ShieldCheck, ShieldOff } from 'lucide-react';
import {
  BbReceiverEngine,
  matchFacesToBeacons,
  type SpatialFaceDecision,
} from '../../lib/bbSpatialBinding';
import {
  buildRfc9402CompactFrame,
  bytesToHexSpaced,
} from '../../lib/rfc9402WireProtocol';
import type { RedactionZone } from '../../lib/redactedMediaExport';
import type { PrivacyLevel } from '../../types';

const BROADCAST_CHANNEL_NAME = 'blurbubble-bb-ble-v1';

interface LiveRxRedactionBridgeProps {
  zones: RedactionZone[];
  onApplyDirective: (params: {
    maskMode: PrivacyLevel;
    keptZoneIds: string[];
    summary: string;
  }) => void;
}

export function LiveRxRedactionBridge({
  zones,
  onApplyDirective,
}: LiveRxRedactionBridgeProps) {
  const engineRef = useRef<BbReceiverEngine>(new BbReceiverEngine(-70, 10_000, 32));
  const [rxEnabled, setRxEnabled] = useState(false);
  const [useBearing, setUseBearing] = useState(true);
  const [bearingDeg, setBearingDeg] = useState(-18);
  const [cameraHfovDeg, setCameraHfovDeg] = useState(78);
  const [simRssiDbm, setSimRssiDbm] = useState(-58);
  const [lastFrameNote, setLastFrameNote] = useState<string>('Waiting for BB-BLE-v1 frame...');
  const [activeCount, setActiveCount] = useState(0);
  const [lastDecisions, setLastDecisions] = useState<SpatialFaceDecision[]>([]);

  const applySpatialEvaluation = (sourceLabel?: string) => {
    const engine = engineRef.current;
    const now = Date.now();
    const directive = engine.getDirective(now);
    const activeEntries = engine.getActiveEntries(now);
    setActiveCount(activeEntries.length);

    if (zones.length === 0) {
      setLastDecisions([]);
      if (sourceLabel) setLastFrameNote(sourceLabel);
      return;
    }

    if (!directive.shouldRedact) {
      setLastDecisions([]);
      onApplyDirective({
        maskMode: 'strict_blur',
        keptZoneIds: zones.map((z) => z.id),
        summary: sourceLabel || 'No active opt-out signals inside -70 dBm / 10s TTL (all faces kept visible).',
      });
      if (sourceLabel) setLastFrameNote(sourceLabel);
      return;
    }

    const faces = zones.map((z) => ({
      xCenterNorm: Math.max(0, Math.min(1, z.xPercent / 100)),
      widthNorm: Math.max(0.04, Math.min(1, (z.rxPercent * 2) / 100)),
    }));
    const beacons = activeEntries.map((entry) => ({
      privacyOpcode: entry.privacyOpcode,
      childProtectionTag: entry.childProtectionTag,
      bearingDeg: useBearing ? (entry.bearingDeg ?? bearingDeg) : null,
      distanceMeters: entry.distanceMeters,
      rssiDbm: entry.rssiDbm,
    }));

    const decisions = matchFacesToBeacons(faces, beacons, {
      cameraHfovDeg,
      angleToleranceDeg: 12,
      maxRangeMeters: 8,
      minRssiDbm: -70,
    });
    setLastDecisions(decisions);

    const keptZoneIds = zones
      .filter((_, idx) => !decisions[idx]?.shouldRedact)
      .map((z) => z.id);
    const redactedCount = zones.length - keptZoneIds.length;
    const nextMask: PrivacyLevel =
      directive.privacyLevel === 'none' ? 'strict_blur' : directive.privacyLevel;
    const modeLabel = useBearing ? `AoA ${bearingDeg > 0 ? '+' : ''}${bearingDeg}°` : 'Omni RSSI';
    const note = `${sourceLabel ? `${sourceLabel} · ` : ''}${redactedCount}/${zones.length} face(s) matched (${modeLabel}) → ${nextMask}`;
    setLastFrameNote(note);

    onApplyDirective({
      maskMode: nextMask,
      keptZoneIds,
      summary: `Live RX: ${note}`,
    });
  };

  useEffect(() => {
    if (!rxEnabled) return;
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<{ hex?: string; rssiDbm?: number; source?: string }>) => {
      const payload = event.data;
      if (!payload?.hex) return;
      const rssi = typeof payload.rssiDbm === 'number' ? payload.rssiDbm : simRssiDbm;
      const result = engineRef.current.ingestHex(payload.hex, rssi, Date.now(), {
        bearingDeg: useBearing ? bearingDeg : null,
      });
      if (!result.accepted) {
        setLastFrameNote(result.reason || 'Frame rejected by receiver gate.');
        return;
      }
      applySpatialEvaluation(`RX ${payload.source || 'Broadcast'} (${rssi} dBm)`);
    };
    const timer = window.setInterval(() => {
      const prev = engineRef.current.getActiveEntries().length;
      engineRef.current.purgeExpired(Date.now());
      const next = engineRef.current.getActiveEntries().length;
      if (next !== prev) {
        applySpatialEvaluation(next === 0 ? 'Signal TTL expired (10s).' : undefined);
      }
    }, 1000);
    return () => {
      channel.close();
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rxEnabled, useBearing, bearingDeg, cameraHfovDeg, simRssiDbm, zones]);

  const handleInjectTestFrame = () => {
    const token = new Uint8Array([0x42, 0x4c, 0x55, 0x52, 0x01, 0x02, 0x03, 0x04]);
    const frame = buildRfc9402CompactFrame({
      privacyLevel: 'strict_blur',
      emergencyOverride: false,
      childProtectionTag: false,
      tokenBytes: token,
    });
    const hex = bytesToHexSpaced(frame);
    const result = engineRef.current.ingestHex(hex, simRssiDbm, Date.now(), {
      bearingDeg: useBearing ? bearingDeg : null,
    });
    if (!result.accepted) {
      setLastFrameNote(result.reason || 'Ignored by receiver.');
      return;
    }
    if (!rxEnabled) setRxEnabled(true);
    applySpatialEvaluation(`Test RX (${simRssiDbm} dBm)`);
  };

  const handleClearSignals = () => {
    engineRef.current.clear();
    applySpatialEvaluation('Cleared active RX cache.');
  };

  const directCount = lastDecisions.filter((d) => d.reason === 'bearing_direct').length;
  const ambigCount = lastDecisions.filter((d) => d.reason === 'bearing_ambiguous').length;
  const omniCount = lastDecisions.filter((d) => d.reason === 'omni_fallback').length;

  return (
    <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className={`w-4 h-4 ${rxEnabled ? 'text-emerald-400' : 'text-slate-400'}`} />
          <div>
            <h4 className="text-xs font-bold text-white">Live BB-BLE-v1 Receiver → Redactor Bridge</h4>
            <p className="text-[10px] font-mono text-slate-400">
              {activeCount} active beacon(s) · -70 dBm gate · 10s TTL · fail-closed spatial matcher
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            id="btn-toggle-live-rx-bridge"
            onClick={() => setRxEnabled((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer flex items-center gap-1.5 ${
              rxEnabled
                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
            }`}
          >
            {rxEnabled ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldOff className="w-3.5 h-3.5" />}
            <span>{rxEnabled ? 'RX Active' : 'Enable RX'}</span>
          </button>
          <button
            type="button"
            id="btn-inject-rx-frame"
            onClick={handleInjectTestFrame}
            className="px-2.5 py-1.5 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/40 text-blue-200 text-[11px] font-bold transition cursor-pointer"
          >
            Test Beacon
          </button>
          <button
            type="button"
            onClick={handleClearSignals}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-bold transition cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
        <label className="space-y-1">
          <div className="flex justify-between font-mono text-slate-400">
            <span>RSSI</span>
            <span className={simRssiDbm >= -70 ? 'text-emerald-400' : 'text-amber-400'}>
              {simRssiDbm} dBm
            </span>
          </div>
          <input
            type="range"
            min={-95}
            max={-35}
            value={simRssiDbm}
            onChange={(e) => setSimRssiDbm(Number(e.target.value))}
            className="w-full accent-emerald-400"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between font-mono text-slate-400">
            <span className="flex items-center gap-1">
              <Compass className="w-3 h-3 text-cyan-400" />
              <button
                type="button"
                onClick={() => setUseBearing((prev) => !prev)}
                className="underline decoration-dotted hover:text-white cursor-pointer"
              >
                {useBearing ? 'AoA Bearing' : 'Omni (No Angle)'}
              </button>
            </span>
            <span className="text-cyan-300">{useBearing ? `${bearingDeg > 0 ? '+' : ''}${bearingDeg}°` : 'All'}</span>
          </div>
          <input
            type="range"
            min={-55}
            max={55}
            disabled={!useBearing}
            value={bearingDeg}
            onChange={(e) => {
              const next = Number(e.target.value);
              setBearingDeg(next);
              if (activeCount > 0) applySpatialEvaluation();
            }}
            className="w-full accent-cyan-400 disabled:opacity-40"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between font-mono text-slate-400">
            <span>Camera HFOV</span>
            <span className="text-slate-200">{cameraHfovDeg}°</span>
          </div>
          <input
            type="range"
            min={55}
            max={110}
            value={cameraHfovDeg}
            onChange={(e) => setCameraHfovDeg(Number(e.target.value))}
            className="w-full accent-emerald-400"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
        <span className="text-emerald-300/90">{lastFrameNote}</span>
        {lastDecisions.length > 0 && (
          <span>
            direct: {directCount} · ambiguous: {ambigCount} · omni: {omniCount}
          </span>
        )}
      </div>
    </div>
  );
}
