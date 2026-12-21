/**
 * Ephemeral Zero-PII WebSocket Signaling Server for Live Two-Device Beacon Testing
 *
 * Mounted on the existing HTTP server (port 3000) at path `/ws/beacon-signal`.
 * Relays WebRTC SDP offers/answers, ICE candidates, and RFC-9402 test pings strictly
 * between peers sharing an ephemeral 6-character room code.
 *
 * Security & Hygiene Safeguards:
 * - Zero database writes, zero media relay, zero IP/PII logging
 * - Strict 16 KB message cap and per-socket rate limiting
 * - Max 4 peers per room and 15-minute idle room expiration
 * - Explicit room code & payload validation on every frame
 */

import type { Server as HttpServer } from 'node:http';
import crypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';

const SIGNAL_PATH = '/ws/beacon-signal';
const MAX_PAYLOAD_BYTES = 16 * 1024;
const MAX_PEERS_PER_ROOM = 4;
const MAX_ROOMS = 256;
const ROOM_IDLE_TTL_MS = 15 * 60 * 1000;
const RATE_WINDOW_MS = 10_000;
const MAX_MESSAGES_PER_WINDOW = 60;
const ROOM_CODE_REGEX = /^[A-Z0-9]{6}$/;

interface PeerMeta {
  id: string;
  label: string;
  socket: WebSocket;
  roomCode: string | null;
  windowStart: number;
  msgCount: number;
}

interface SignalRoom {
  code: string;
  peers: Map<string, PeerMeta>;
  lastActivityAt: number;
}

export interface SignalingServerHandle {
  wss: WebSocketServer;
  getRoomCount(): number;
  close(): void;
}

function safeSend(socket: WebSocket, payload: Record<string, unknown>): void {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

function sanitizeLabel(raw: unknown): string {
  if (typeof raw !== 'string') return 'BlurBubble Peer';
  return raw.replace(/[^\w\s.\-()]/g, '').trim().slice(0, 32) || 'BlurBubble Peer';
}

export function attachBeaconSignalingServer(httpServer: HttpServer): SignalingServerHandle {
  const rooms = new Map<string, SignalRoom>();
  const wss = new WebSocketServer({
    server: httpServer,
    path: SIGNAL_PATH,
    maxPayload: MAX_PAYLOAD_BYTES,
  });

  const leaveRoom = (peer: PeerMeta) => {
    if (!peer.roomCode) return;
    const room = rooms.get(peer.roomCode);
    const code = peer.roomCode;
    peer.roomCode = null;
    if (!room) return;

    room.peers.delete(peer.id);
    room.lastActivityAt = Date.now();
    for (const other of room.peers.values()) {
      safeSend(other.socket, { type: 'peer-left', peerId: peer.id, roomCode: code });
    }
    if (room.peers.size === 0) {
      rooms.delete(code);
    }
  };

  // Sweep idle rooms every 60 seconds
  const sweepTimer = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      if (room.peers.size === 0 || now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
        for (const peer of room.peers.values()) {
          try {
            peer.socket.close(1000, 'Room expired');
          } catch {}
        }
        rooms.delete(code);
      }
    }
  }, 60_000);
  sweepTimer.unref?.();

  wss.on('connection', (socket: WebSocket) => {
    const peer: PeerMeta = {
      id: crypto.randomBytes(6).toString('hex'),
      label: 'BlurBubble Peer',
      socket,
      roomCode: null,
      windowStart: Date.now(),
      msgCount: 0,
    };

    socket.on('message', (rawData) => {
      // Per-socket sliding window rate limit
      const now = Date.now();
      if (now - peer.windowStart > RATE_WINDOW_MS) {
        peer.windowStart = now;
        peer.msgCount = 0;
      }
      peer.msgCount += 1;
      if (peer.msgCount > MAX_MESSAGES_PER_WINDOW) {
        safeSend(socket, { type: 'error', message: 'Rate limit exceeded. Slow down signaling requests.' });
        return;
      }

      let message: Record<string, unknown>;
      try {
        const text = typeof rawData === 'string' ? rawData : rawData.toString('utf8');
        if (text.length > MAX_PAYLOAD_BYTES) {
          safeSend(socket, { type: 'error', message: 'Message exceeds 16 KB limit.' });
          return;
        }
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return;
        }
        message = parsed as Record<string, unknown>;
      } catch {
        safeSend(socket, { type: 'error', message: 'Invalid JSON signaling frame.' });
        return;
      }

      const type = typeof message.type === 'string' ? message.type : '';

      if (type === 'ping') {
        safeSend(socket, { type: 'pong', ts: now });
        return;
      }

      if (type === 'join') {
        const roomCode = typeof message.roomCode === 'string' ? message.roomCode.toUpperCase().trim() : '';
        if (!ROOM_CODE_REGEX.test(roomCode)) {
          safeSend(socket, { type: 'error', message: 'Room code must be 6 uppercase letters or digits.' });
          return;
        }

        if (peer.roomCode && peer.roomCode !== roomCode) {
          leaveRoom(peer);
        }

        let room = rooms.get(roomCode);
        if (!room) {
          if (rooms.size >= MAX_ROOMS) {
            safeSend(socket, { type: 'error', message: 'Signaling server room capacity reached.' });
            return;
          }
          room = { code: roomCode, peers: new Map(), lastActivityAt: now };
          rooms.set(roomCode, room);
        }

        if (!room.peers.has(peer.id) && room.peers.size >= MAX_PEERS_PER_ROOM) {
          safeSend(socket, { type: 'error', message: 'Room is full (max 4 peers).' });
          return;
        }

        peer.label = sanitizeLabel(message.label);
        peer.roomCode = roomCode;
        room.peers.set(peer.id, peer);
        room.lastActivityAt = now;

        const existingPeers = Array.from(room.peers.values())
          .filter((p) => p.id !== peer.id)
          .map((p) => ({ peerId: p.id, label: p.label }));

        safeSend(socket, {
          type: 'joined',
          peerId: peer.id,
          roomCode,
          peers: existingPeers,
        });

        for (const other of room.peers.values()) {
          if (other.id !== peer.id) {
            safeSend(other.socket, {
              type: 'peer-joined',
              peerId: peer.id,
              label: peer.label,
              roomCode,
            });
          }
        }
        return;
      }

      if (type === 'leave') {
        leaveRoom(peer);
        return;
      }

      if (type === 'offer' || type === 'answer' || type === 'ice') {
        if (!peer.roomCode) {
          safeSend(socket, { type: 'error', message: 'Join a room before sending signaling frames.' });
          return;
        }
        const room = rooms.get(peer.roomCode);
        if (!room) return;
        room.lastActivityAt = now;

        const targetId = typeof message.targetId === 'string' ? message.targetId : null;
        const relayPayload = {
          type,
          fromId: peer.id,
          fromLabel: peer.label,
          data: message.data ?? null,
        };

        if (targetId) {
          const target = room.peers.get(targetId);
          if (target) safeSend(target.socket, relayPayload);
        } else {
          for (const other of room.peers.values()) {
            if (other.id !== peer.id) safeSend(other.socket, relayPayload);
          }
        }
      }
    });

    socket.on('close', () => leaveRoom(peer));
    socket.on('error', () => leaveRoom(peer));
  });

  return {
    wss,
    getRoomCount: () => rooms.size,
    close: () => {
      clearInterval(sweepTimer);
      for (const room of rooms.values()) {
        for (const peer of room.peers.values()) {
          try {
            peer.socket.close(1001, 'Server shutting down');
          } catch {}
        }
      }
      rooms.clear();
      wss.close();
    },
  };
}
