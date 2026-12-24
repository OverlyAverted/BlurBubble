/**
 * Live Two-Device Beacon Link Panel (v2.5.0)
 *
 * Clean, zero-telemetry-noise interface for real peer-to-peer BB-BLE-v1 testing
 * between two browsers/phones via WebRTC DataChannel + WebSocket signaling,
 * alongside real Web Bluetooth device discovery.
 */

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Bluetooth,
  Copy,
  Check,
  Link2,
  Radio,
  Send,
  ShieldAlert,
  Unlink,
  Wifi,
} from 'lucide-react';
import { generateRoomCode, useLiveBeaconPeer } from '../hooks/useLiveBeaconPeer';
import type { DecodedRfc9402Frame } from '../lib/rfc9402WireProtocol';
import type { PrivacyLevel } from '../types';

export interface LiveBeaconLinkPanelProps {
  currentPrivacyLevel: PrivacyLevel;
  onIncomingPolicy?: (decoded: DecodedRfc9402Frame, hex: string) => void;
  onAddLog?: (log: {
    deviceModel: string;
    action: 'censored' | 'discovered' | 'broadcast_changed';
    shieldApplied: string;
    distance: number;
    rotatedId: string;
  }) => void;
}

export const LiveBeaconLinkPanel: React.FC<LiveBeaconLinkPanelProps> = ({
  currentPrivacyLevel,
  onIncomingPolicy,
  onAddLog,
}) => {
  const [inputCode, setInputCode] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const peer = useLiveBeaconPeer({
    onIncomingPolicy: (decoded, hex) => {
      onIncomingPolicy?.(decoded, hex);
      if (decoded.privacyLevel && onAddLog) {
        onAddLog({
          deviceModel: 'WEBRTC_BEACON_PEER',
          action: 'censored',
          shieldApplied: `RX_${decoded.privacyLevel.toUpperCase()}`,
          distance: 1,
          rotatedId: decoded.checksumHex || 'CRC_OK',
        });
      }
    },
  });

  useEffect(() => {
    if (!peer.roomCode) {
      setQrDataUrl(null);
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.set('beaconRoom', peer.roomCode);
    QRCode.toDataURL(url.toString(), {
      width: 148,
      margin: 1,
      color: { dark: '#e2e8f0', light: '#020617' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [peer.roomCode]);

  const handleHostNewRoom = () => {
    const code = generateRoomCode();
    setInputCode(code);
    peer.connectToRoom(code);
  };

  const handleCopyCode = async () => {
    if (!peer.roomCode) return;
    try {
      await navigator.clipboard.writeText(peer.roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const statusTone =
    peer.status === 'connected'
      ? 'text-emerald-400'
      : peer.status === 'waiting' || peer.status === 'connecting' || peer.status === 'reconnecting'
        ? 'text-amber-300'
        : peer.status === 'error'
          ? 'text-rose-400'
          : 'text-slate-400';

  const statusLabel =
    peer.status === 'connected'
      ? `CONNECTED · ${peer.peerLabel || 'PEER'}`
      : peer.status === 'waiting'
        ? 'WAITING FOR PEER'
        : peer.status === 'connecting'
          ? 'CONNECTING'
          : peer.status === 'reconnecting'
            ? 'RECONNECTING'
            : peer.status === 'error'
              ? 'ERROR'
              : 'IDLE';

  return (
    <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white tracking-tight">
              Live Two-Device Beacon Link
            </h3>
          </div>
          <p className="text-[11px] font-mono text-slate-400">
            WebRTC DataChannel · Ephemeral Signaling · Zero Media / PII Stored
          </p>
        </div>
        <span className={`text-[11px] font-mono font-bold tabular-nums ${statusTone}`}>
          {statusLabel}
        </span>
      </div>

      {/* Room Connect Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="input-beacon-room-code"
              type="text"
              maxLength={6}
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder="6-CHAR CODE"
              aria-label="Beacon room code"
              className="w-36 min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono font-bold text-white tracking-widest uppercase placeholder:text-slate-600 focus:outline-none focus:border-emerald-400"
            />
            <button
              id="btn-join-beacon-room"
              type="button"
              onClick={() => peer.connectToRoom(inputCode)}
              disabled={inputCode.length !== 6}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-100 flex items-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Join Room</span>
            </button>
            <button
              id="btn-host-beacon-room"
              type="button"
              onClick={handleHostNewRoom}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>New Room</span>
            </button>
            {peer.status !== 'idle' && (
              <button
                id="btn-disconnect-beacon-room"
                type="button"
                onClick={peer.disconnect}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-rose-950/50 border border-slate-800 text-xs font-semibold text-slate-400 hover:text-rose-300 flex items-center gap-1.5 transition cursor-pointer"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>Leave</span>
              </button>
            )}
          </div>

          {peer.roomCode && (
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-300">
              <span>
                Room: <strong className="text-emerald-300 tracking-widest">{peer.roomCode}</strong>
              </span>
              <span className="text-slate-600">·</span>
              <span className="tabular-nums">Peers: {peer.peerCount}</span>
              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-white cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Code'}</span>
              </button>
            </div>
          )}

          {peer.errorMessage && (
            <p className="text-[11px] font-mono text-rose-300 flex items-start gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{peer.errorMessage}</span>
            </p>
          )}

          {/* Transmit BB-BLE-v1 Binary Frame */}
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
              Transmit Live BB-BLE-v1 Frame to Connected Peer
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: `Current (${currentPrivacyLevel})`, level: currentPrivacyLevel, childTag: false },
                { label: 'Soft Blur (0x01)', level: 'strict_blur' as PrivacyLevel, childTag: false },
                { label: 'Pixelate (0x02)', level: 'pixelate' as PrivacyLevel, childTag: false },
                { label: 'Hard Bar (0x04)', level: 'black_bar' as PrivacyLevel, childTag: false },
                { label: 'Child Tag +40%', level: 'strict_blur' as PrivacyLevel, childTag: true },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  disabled={peer.status !== 'connected'}
                  onClick={() => {
                    const res = peer.sendRfc9402Broadcast(btn.level, { childTag: btn.childTag });
                    if (res.sent && onAddLog) {
                      onAddLog({
                        deviceModel: 'WEBRTC_BEACON_TX',
                        action: 'broadcast_changed',
                        shieldApplied: `TX_${btn.level.toUpperCase()}`,
                        distance: 1,
                        rotatedId: res.hex.slice(-5).replace(/\s/g, ''),
                      });
                    }
                  }}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] font-mono font-semibold text-slate-200 flex items-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
                >
                  <Send className="w-3 h-3 text-emerald-400" />
                  <span>{btn.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* QR Invite */}
        <div className="md:col-span-4 flex flex-col items-center justify-center p-3 rounded-xl bg-slate-950 border border-slate-800">
          {qrDataUrl ? (
            <>
              <img src={qrDataUrl} alt={`Room ${peer.roomCode} QR`} className="w-32 h-32 rounded-lg" />
              <span className="mt-2 text-[10px] font-mono text-slate-400 text-center">
                Scan on phone to link live
              </span>
            </>
          ) : (
            <div className="h-32 flex flex-col items-center justify-center text-center text-[11px] font-mono text-slate-500 px-2">
              Tap New Room to generate a scannable pairing code
            </div>
          )}
        </div>
      </div>

      {/* Live Packet Log */}
      {peer.packets.length > 0 && (
        <div className="pt-3 border-t border-slate-800 space-y-1.5 max-h-40 overflow-y-auto">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
            Recent Verified BB-BLE-v1 Frames ({peer.packets.length})
          </span>
          {peer.packets.map((pkt) => (
            <div
              key={pkt.id}
              className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono py-1 border-b border-slate-900 tabular-nums"
            >
              <span className={pkt.direction === 'rx' ? 'text-cyan-300' : 'text-emerald-300'}>
                {pkt.direction.toUpperCase()} · {pkt.timestamp}
              </span>
              <span className="text-slate-300 truncate">{pkt.hex}</span>
              <span className={pkt.decoded.valid ? 'text-emerald-400' : 'text-rose-400'}>
                {pkt.decoded.valid ? `CRC OK (${pkt.decoded.privacyLevel})` : 'CRC FAIL'}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Real Web Bluetooth Hardware Discovery */}
      <div className="pt-3 border-t border-slate-800 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Bluetooth className="w-3.5 h-3.5 text-cyan-400" />
            <span>Nearby BLE Hardware (Web Bluetooth)</span>
          </span>
          <button
            id="btn-scan-web-bluetooth"
            type="button"
            disabled={!peer.bleSupported || peer.bleScanning}
            onClick={() => void peer.scanWebBluetooth()}
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-300 disabled:opacity-40 cursor-pointer"
          >
            {peer.bleScanning ? 'Opening Picker...' : 'Scan BLE Devices'}
          </button>
        </div>

        {!peer.bleSupported && (
          <p className="text-[11px] font-mono text-slate-500">
            Web Bluetooth is unavailable in this browser (supported on Chrome/Edge for desktop &amp; Android). Use WebRTC Room Link above for cross-device testing anywhere.
          </p>
        )}

        {peer.bleNotice && (
          <p className="text-[11px] font-mono text-cyan-300">{peer.bleNotice}</p>
        )}

        {peer.bleDevices.length > 0 && (
          <div className="space-y-1">
            {peer.bleDevices.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between text-[11px] font-mono py-1.5 px-2.5 rounded-lg bg-slate-950 border border-slate-800"
              >
                <span className="text-slate-200 truncate">{d.name}</span>
                <span className="text-slate-500 shrink-0">
                  {d.connected ? 'GATT Connected' : 'Discovered'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
