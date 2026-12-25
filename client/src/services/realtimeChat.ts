import type { ConsultationMessage } from '../models/nsangizaModels';
import { getAccessToken, getApiBaseUrl, isBackendConfigured } from './apiClient';

export type SocketConnectionStatus =
  | 'CONNECTED'
  | 'CONNECTING'
  | 'AWAITING_BACKEND'
  | 'RECONNECTING';

type MessageListener = (message: ConsultationMessage) => void;
type StatusListener = (status: SocketConnectionStatus) => void;

function resolveSocketOrigin(): string {
  const raw = getApiBaseUrl();
  const absolute = /^https?:\/\//i.test(raw)
    ? raw
    : typeof window !== 'undefined'
      ? new URL(raw, window.location.origin).toString()
      : raw;
  return absolute
    .replace(/^http:\/\//i, 'ws://')
    .replace(/^https:\/\//i, 'wss://')
    .replace(/\/api\/?$/i, '')
    .replace(/\/+$/i, '');
}

/**
 * Room-isolated WebSocket client for private 1-to-1 consultation chat.
 * Each connection joins ONLY a single appointment room ID (`appointmentId`)
 * so messages are never broadcast across unrelated users or professionals.
 * The access token is verified by the server before the room is joined.
 */
export function buildChatSocketUrl(appointmentId: string): string | null {
  if (!isBackendConfigured()) return null;
  const token = getAccessToken();
  if (!token) return null;
  const base = resolveSocketOrigin();
  if (!base) return null;
  const params = new URLSearchParams({ room: appointmentId, token });
  return `${base}/ws/chat?${params.toString()}`;
}

export class PrivateRoomChatClient {
  private socket: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private closedManually = false;
  private attempts = 0;
  private readonly appointmentId: string;
  private readonly onMessage: MessageListener;
  private readonly onStatus: StatusListener;

  constructor(
    appointmentId: string,
    onMessage: MessageListener,
    onStatus: StatusListener
  ) {
    this.appointmentId = appointmentId;
    this.onMessage = onMessage;
    this.onStatus = onStatus;
  }

  connect(): void {
    const url = buildChatSocketUrl(this.appointmentId);
    if (!url) {
      this.onStatus('AWAITING_BACKEND');
      return;
    }

    this.closedManually = false;
    this.onStatus(this.attempts > 0 ? 'RECONNECTING' : 'CONNECTING');

    try {
      const ws = new WebSocket(url);
      this.socket = ws;

      ws.onopen = () => {
        this.attempts = 0;
        this.onStatus('CONNECTED');
        ws.send(
          JSON.stringify({
            type: 'room:join',
            appointmentId: this.appointmentId,
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as {
            type?: string;
            message?: ConsultationMessage;
          };
          if (
            parsed.type === 'message:created' &&
            parsed.message &&
            parsed.message.appointmentId === this.appointmentId
          ) {
            this.onMessage(parsed.message);
          }
        } catch {
          // Ignore malformed payloads
        }
      };

      ws.onclose = () => {
        this.socket = null;
        if (this.closedManually) return;
        this.scheduleReconnect();
      };

      ws.onerror = () => {
        // Close triggers reconnect cleanly
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.closedManually) return;
    if (this.attempts >= 5) {
      this.onStatus('AWAITING_BACKEND');
      return;
    }
    this.attempts += 1;
    const delayMs = Math.min(1000 * 2 ** this.attempts, 12000);
    this.onStatus('RECONNECTING');
    this.reconnectTimer = window.setTimeout(() => this.connect(), delayMs);
  }

  sendMessage(message: ConsultationMessage): boolean {
    // Messages are persisted through REST POST /api/messages; WebSocket is broadcast-only.
    void message;
    return false;
  }

  disconnect(): void {
    this.closedManually = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }
}
