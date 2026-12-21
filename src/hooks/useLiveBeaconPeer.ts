/**
 * Real Two-Device Live Beacon Link Hook (v2.5.0)
 *
 * Uses:
 *  - WebSocket signaling server at `/ws/beacon-signal` (same origin, port 3000)
 *  - WebRTC RTCDataChannel for direct peer-to-peer RFC-9402 12-byte frame exchange
 *  - Automatic reconnect with exponential backoff
 *  - Real Web Bluetooth (navigator.bluetooth) scan when supported by the browser
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildRfc9402CompactFrame,
  bytesToHexSpaced,
  decodeRfc9402HexFrame,
  type DecodedRfc9402Frame,
} from '../lib/rfc9402WireProtocol';
import type { PrivacyLevel } from '../types';

export type PeerLinkStatus = 'idle' | 'connecting' | 'waiting' | 'connected' | 'reconnecting' | 'error';

export interface PeerPacketEvent {
  id: string;
  direction: 'tx' | 'rx';
  timestamp: string;
  peerLabel: string;
  hex: string;
  decoded: DecodedRfc9402Frame;
}

export interface BleDiscoveryItem {
  id: string;
  name: string;
  rssi?: number;
  connected: boolean;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < 6; i++) buf[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(buf, (b) => chars[b % chars.length]).join('');
}

function getSignalingUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/beacon-signal`;
}

export function useLiveBeaconPeer(options: {
  deviceLabel?: string;
  onIncomingPolicy?: (decoded: DecodedRfc9402Frame, hex: string) => void;
}) {
  const [roomCode, setRoomCode] = useState<string>('');
  const [status, setStatus] = useState<PeerLinkStatus>('idle');
  const [peerLabel, setPeerLabel] = useState<string | null>(null);
  const [peerCount, setPeerCount] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [packets, setPackets] = useState<PeerPacketEvent[]>([]);

  // Web Bluetooth state
  const [bleSupported] = useState<boolean>(
    () => typeof navigator !== 'undefined' && 'bluetooth' in navigator
  );
  const [bleScanning, setBleScanning] = useState(false);
  const [bleDevices, setBleDevices] = useState<BleDiscoveryItem[]>([]);
  const [bleNotice, setBleNotice] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const selfIdRef = useRef<string | null>(null);
  const targetPeerIdRef = useRef<string | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptRef = useRef<number>(0);
  const activeRoomRef = useRef<string>('');
  const onIncomingRef = useRef(options.onIncomingPolicy);
  onIncomingRef.current = options.onIncomingPolicy;

  const deviceLabel = options.deviceLabel || 'BlurBubble Browser Node';

  const appendPacket = useCallback((evt: Omit<PeerPacketEvent, 'id' | 'timestamp'>) => {
    const entry: PeerPacketEvent = {
      ...evt,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toLocaleTimeString([], { hour12: false }),
    };
    setPackets((prev) => [entry, ...prev].slice(0, 30));
  }, []);

  const cleanupPeerConnection = useCallback(() => {
    try {
      dcRef.current?.close();
    } catch {}
    dcRef.current = null;
    try {
      pcRef.current?.close();
    } catch {}
    pcRef.current = null;
    targetPeerIdRef.current = null;
    setPeerLabel(null);
  }, []);

  const disconnect = useCallback(() => {
    activeRoomRef.current = '';
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    reconnectAttemptRef.current = 0;
    try {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'leave' }));
      }
      wsRef.current?.close();
    } catch {}
    wsRef.current = null;
    cleanupPeerConnection();
    setPeerCount(0);
    setStatus('idle');
    setErrorMessage(null);
  }, [cleanupPeerConnection]);

  const wireDataChannel = useCallback(
    (channel: RTCDataChannel, remoteLabel: string) => {
      dcRef.current = channel;
      channel.onopen = () => {
        setStatus('connected');
        setPeerLabel(remoteLabel);
        setErrorMessage(null);
      };
      channel.onclose = () => {
        if (activeRoomRef.current) {
          setStatus('waiting');
          setPeerLabel(null);
        }
      };
      channel.onmessage = (event) => {
        const text = typeof event.data === 'string' ? event.data : '';
        const decoded = decodeRfc9402HexFrame(text);
        appendPacket({
          direction: 'rx',
          peerLabel: remoteLabel,
          hex: text.trim().toUpperCase(),
          decoded,
        });
        if (decoded.valid && onIncomingRef.current) {
          onIncomingRef.current(decoded, text.trim().toUpperCase());
        }
      };
    },
    [appendPacket]
  );

  const ensurePeerConnection = useCallback(
    (remoteId: string, remoteLabel: string, isInitiator: boolean) => {
      cleanupPeerConnection();
      targetPeerIdRef.current = remoteId;
      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      pc.onicecandidate = (evt) => {
        if (evt.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: 'ice',
              targetId: remoteId,
              data: evt.candidate,
            })
          );
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setStatus('connected');
          setPeerLabel(remoteLabel);
        } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
          if (activeRoomRef.current) setStatus('waiting');
        }
      };

      if (isInitiator) {
        const channel = pc.createDataChannel('rfc9402-beacon', { ordered: true });
        wireDataChannel(channel, remoteLabel);
      } else {
        pc.ondatachannel = (evt) => {
          wireDataChannel(evt.channel, remoteLabel);
        };
      }

      return pc;
    },
    [cleanupPeerConnection, wireDataChannel]
  );

  const connectToRoom = useCallback(
    (rawCode: string) => {
      const code = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (code.length !== 6) {
        setErrorMessage('Enter a 6-character room code.');
        return;
      }

      disconnect();
      activeRoomRef.current = code;
      setRoomCode(code);
      setStatus('connecting');
      setErrorMessage(null);

      const openSocket = () => {
        if (!activeRoomRef.current) return;
        const ws = new WebSocket(getSignalingUrl());
        wsRef.current = ws;

        ws.onopen = () => {
          reconnectAttemptRef.current = 0;
          ws.send(
            JSON.stringify({
              type: 'join',
              roomCode: code,
              label: deviceLabel,
            })
          );
        };

        ws.onmessage = async (event) => {
          let msg: Record<string, any>;
          try {
            msg = JSON.parse(event.data);
          } catch {
            return;
          }

          if (msg.type === 'error') {
            setErrorMessage(String(msg.message || 'Signaling error.'));
            return;
          }

          if (msg.type === 'joined') {
            selfIdRef.current = msg.peerId;
            const peers = Array.isArray(msg.peers) ? msg.peers : [];
            setPeerCount(peers.length);
            if (peers.length === 0) {
              setStatus('waiting');
            } else {
              // Initiate WebRTC offer to the newest peer already waiting
              const target = peers[0];
              const pc = ensurePeerConnection(target.peerId, target.label || 'Remote Peer', true);
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              ws.send(
                JSON.stringify({
                  type: 'offer',
                  targetId: target.peerId,
                  data: offer,
                })
              );
            }
            return;
          }

          if (msg.type === 'peer-joined') {
            setPeerCount((c) => c + 1);
            setPeerLabel(msg.label || 'Remote Peer');
            return;
          }

          if (msg.type === 'peer-left') {
            setPeerCount((c) => Math.max(0, c - 1));
            if (msg.peerId === targetPeerIdRef.current) {
              cleanupPeerConnection();
              setStatus('waiting');
            }
            return;
          }

          if (msg.type === 'offer' && msg.fromId && msg.data) {
            const pc = ensurePeerConnection(msg.fromId, msg.fromLabel || 'Remote Peer', false);
            await pc.setRemoteDescription(new RTCSessionDescription(msg.data));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            ws.send(
              JSON.stringify({
                type: 'answer',
                targetId: msg.fromId,
                data: answer,
              })
            );
            return;
          }

          if (msg.type === 'answer' && msg.data && pcRef.current) {
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.data));
            return;
          }

          if (msg.type === 'ice' && msg.data && pcRef.current) {
            try {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.data));
            } catch {}
          }
        };

        ws.onclose = () => {
          if (!activeRoomRef.current) return;
          const attempt = reconnectAttemptRef.current;
          if (attempt < 5) {
            reconnectAttemptRef.current = attempt + 1;
            const delayMs = Math.min(8000, 800 * Math.pow(2, attempt));
            setStatus('reconnecting');
            reconnectTimerRef.current = setTimeout(openSocket, delayMs);
          } else {
            setStatus('error');
            setErrorMessage('Disconnected from signaling server after retries.');
          }
        };

        ws.onerror = () => {
          setErrorMessage('Unable to reach WebSocket signaling endpoint.');
        };
      };

      openSocket();
    },
    [cleanupPeerConnection, deviceLabel, disconnect, ensurePeerConnection]
  );

  const sendRfc9402Broadcast = useCallback(
    (level: PrivacyLevel, options?: { childTag?: boolean; emergency?: boolean }) => {
      const token = new Uint8Array([0x42, 0x4c, 0x55, 0x52, 0x94, 0x02, 0x02, 0x50]);
      const frame = buildRfc9402CompactFrame({
        privacyLevel: level,
        childProtectionTag: options?.childTag ?? false,
        emergencyOverride: options?.emergency ?? level === 'black_bar',
        tokenBytes: token,
      });
      const hex = bytesToHexSpaced(frame);
      const decoded = decodeRfc9402HexFrame(hex);

      if (dcRef.current && dcRef.current.readyState === 'open') {
        dcRef.current.send(hex);
        appendPacket({
          direction: 'tx',
          peerLabel: peerLabel || 'Remote Peer',
          hex,
          decoded,
        });
        return { sent: true, hex };
      }

      return { sent: false, hex };
    },
    [appendPacket, peerLabel]
  );

  const scanWebBluetooth = useCallback(async () => {
    if (!bleSupported) {
      setBleNotice('Web Bluetooth is not supported in this browser (use Chrome/Edge on desktop or Android).');
      return;
    }

    setBleScanning(true);
    setBleNotice(null);
    try {
      const nav = navigator as unknown as {
        bluetooth?: {
          requestDevice: (opts: { acceptAllDevices: boolean; optionalServices: string[] }) => Promise<{
            id?: string;
            name?: string;
            gatt?: { connected?: boolean };
          } | null>;
        };
      };
      const bt = nav.bluetooth;
      if (!bt) {
        setBleNotice('Web Bluetooth is unavailable in this browser context.');
        return;
      }
      const device = await bt.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['battery_service', 'device_information'],
      });
      if (device) {
        const entry: BleDiscoveryItem = {
          id: String(device.id || Date.now()),
          name: String(device.name || 'Unnamed BLE Device'),
          connected: Boolean(device.gatt?.connected),
        };
        setBleDevices((prev) => {
          const filtered = prev.filter((d) => d.id !== entry.id);
          return [entry, ...filtered].slice(0, 8);
        });
        setBleNotice(`Paired "${entry.name}" via real Web Bluetooth.`);
      }
    } catch (err: unknown) {
      const errorObj = err instanceof Error ? err : null;
      if (errorObj?.name === 'NotFoundError') {
        setBleNotice('Bluetooth picker closed — no device selected.');
      } else {
        setBleNotice(errorObj?.message || 'Unable to scan Bluetooth devices.');
      }
    } finally {
      setBleScanning(false);
    }
  }, [bleSupported]);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    roomCode,
    setRoomCode,
    status,
    peerLabel,
    peerCount,
    errorMessage,
    packets,
    connectToRoom,
    disconnect,
    sendRfc9402Broadcast,
    bleSupported,
    bleScanning,
    bleDevices,
    bleNotice,
    scanWebBluetooth,
  };
}
