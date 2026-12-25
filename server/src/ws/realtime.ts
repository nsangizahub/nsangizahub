import type http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { Appointment } from '../models/Appointment.js';
import { Professional } from '../models/Professional.js';
import { User } from '../models/User.js';
import { verifyAccessToken } from '../utils/auth.js';

const rooms = new Map<string, Set<WebSocket>>();

export function broadcastToRoom(appointmentId: string, payload: unknown): void {
  const clients = rooms.get(appointmentId);
  if (!clients || clients.size === 0) return;
  const data = JSON.stringify(payload);
  for (const socket of clients) {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(data);
    }
  }
}

async function canJoinRoom(
  userId: string,
  appointmentId: string
): Promise<{ allowed: boolean; displayName?: string }> {
  const user = await User.findOne({ id: userId });
  if (!user || user.status !== 'ACTIVE') return { allowed: false };
  const apt = await Appointment.findOne({ id: appointmentId });
  if (!apt) return { allowed: false };
  if (apt.userId === user.id) return { allowed: true, displayName: user.name };
  if (user.role === 'PROFESSIONAL') {
    if (user.linkedProfessionalId === apt.professionalId) {
      return { allowed: true, displayName: user.name };
    }
    const owned = await Professional.exists({
      id: apt.professionalId,
      ownerUserId: user.id,
    });
    if (owned) return { allowed: true, displayName: user.name };
  }
  return { allowed: false };
}

export function registerRealtimeServer(server: http.Server): void {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });

  server.on('upgrade', async (request, socket, head) => {
    try {
      const url = new URL(request.url ?? '/', 'http://localhost');
      if (url.pathname !== '/ws/chat') {
        socket.destroy();
        return;
      }
      const token = url.searchParams.get('token') ?? '';
      const room = (url.searchParams.get('room') ?? '').slice(0, 80);
      if (!token || !room) {
        socket.destroy();
        return;
      }
      const payload = verifyAccessToken(token);
      const access = await canJoinRoom(payload.sub, room);
      if (!access.allowed) {
        socket.destroy();
        return;
      }

      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request, { room, userId: payload.sub });
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws: WebSocket, _request: http.IncomingMessage, context: unknown) => {
    const { room } = context as { room: string; userId: string };
    let set = rooms.get(room);
    if (!set) {
      set = new Set();
      rooms.set(room, set);
    }
    set.add(ws);

    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(String(raw)) as { type?: string };
        if (parsed.type === 'ping') ws.send(JSON.stringify({ type: 'pong' }));
      } catch {
        // Ignore malformed client frames
      }
    });

    ws.on('close', () => {
      const clients = rooms.get(room);
      if (!clients) return;
      clients.delete(ws);
      if (clients.size === 0) rooms.delete(room);
    });
  });
}
