import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Lock,
  Phone,
  Send,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import type {
  AppointmentItem,
  ConsultationMessage,
  Role,
} from '../../../models/nsangizaModels';
import {
  PrivateRoomChatClient,
  type SocketConnectionStatus,
} from '../../../services/realtimeChat';
import { canAccessAppointmentThread } from '../../../viewmodels/filters';

const QUICK_REPLIES_USER = [
  'I am ready to join now.',
  'Thank you, looking forward to our session.',
  'Could we move this session earlier?',
];

const QUICK_REPLIES_PRO = [
  'I am available — ready to start our call.',
  'Thank you for reaching out. See you soon.',
  'Please confirm once payment is sent.',
];

export function AppointmentThreadModal({
  appointment,
  messages,
  viewerId,
  viewerRole,
  linkedProfessionalId,
  onSend,
  onIncomingRemoteMessage,
  onStartCall,
  onClose,
}: {
  appointment: AppointmentItem;
  messages: ConsultationMessage[];
  viewerId: string;
  viewerRole: Role;
  linkedProfessionalId?: string;
  onSend: (appointmentId: string, body: string) => ConsultationMessage | null;
  onIncomingRemoteMessage: (msg: ConsultationMessage) => void;
  onStartCall?: (mode: 'AUDIO' | 'VIDEO') => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [socketStatus, setSocketStatus] =
    useState<SocketConnectionStatus>('AWAITING_BACKEND');
  const clientRef = useRef<PrivateRoomChatClient | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const authorized = canAccessAppointmentThread(
    { id: viewerId, role: viewerRole, linkedProfessionalId },
    appointment
  );

  // Strictly scope visible messages to ONLY this exact 1-to-1 appointment room
  const thread = authorized
    ? messages.filter((m) => m.appointmentId === appointment.id)
    : [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (!authorized) return;
    const client = new PrivateRoomChatClient(
      appointment.id,
      (incoming) => onIncomingRemoteMessage(incoming),
      (status) => setSocketStatus(status)
    );
    clientRef.current = client;
    client.connect();
    return () => {
      client.disconnect();
      clientRef.current = null;
    };
  }, [appointment.id, authorized, onIncomingRemoteMessage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread.length]);

  const sendText = (text: string) => {
    if (!authorized || !text.trim()) return;
    const created = onSend(appointment.id, text.trim());
    if (created) {
      clientRef.current?.sendMessage(created);
    }
    setDraft('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendText(draft);
  };

  const copyBody = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1400);
  };

  const partnerName =
    viewerRole === 'PROFESSIONAL'
      ? appointment.userName
      : appointment.professionalName;

  const quickReplies =
    viewerRole === 'PROFESSIONAL' ? QUICK_REPLIES_PRO : QUICK_REPLIES_USER;

  if (!authorized) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Private conversation restricted"
        onClick={onClose}
        className="animate-modal-backdrop fixed inset-0 z-[65] flex items-center justify-center bg-[#0d210b]/50 p-4 backdrop-blur-[2px]"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="animate-modal-panel w-full max-w-[420px] rounded-[16px] bg-white p-7 text-center shadow-2xl"
        >
          <ShieldCheck className="mx-auto h-10 w-10 text-[#5db14d]" aria-hidden="true" />
          <h2 className="mt-3 text-[19px] font-semibold text-[#0d210b]">
            Private 1-to-1 Conversation
          </h2>
          <p className="mt-2 text-[13.5px] leading-[1.55] text-[#4a5e48]">
            Only the requester and their assigned professional can access this
            message room. Platform administrators do not enter private user
            conversations.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-5 h-[42px] w-full cursor-pointer rounded-[10px] bg-[#173812] text-[13.5px] font-medium text-white"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Private 1-to-1 appointment messages"
      onClick={onClose}
      className="animate-modal-backdrop fixed inset-0 z-[65] flex h-[100dvh] items-center justify-end bg-[#0d210b]/45 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[100dvh] w-full flex-col bg-white shadow-2xl sm:max-w-[480px]"
      >
        {/* Header with Audio & Video Quick Launch */}
        <header className="flex shrink-0 items-start justify-between gap-2 border-b border-[#e4efe3] bg-white px-4 py-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] sm:px-6 sm:py-4">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#3b8a2f] sm:text-[11.5px]">
              <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Private 1-to-1</span>
              <span aria-hidden="true">·</span>
              <span
                className={`inline-flex items-center gap-1 ${
                  socketStatus === 'CONNECTED'
                    ? 'text-[#2e7d23]'
                    : 'text-[#5a6f58]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    socketStatus === 'CONNECTED'
                      ? 'bg-[#5db14d]'
                      : socketStatus === 'CONNECTING' || socketStatus === 'RECONNECTING'
                        ? 'bg-amber-500'
                        : 'bg-[#7aa776]'
                  }`}
                />
                {socketStatus === 'CONNECTED'
                  ? 'Live'
                  : socketStatus === 'RECONNECTING' || socketStatus === 'CONNECTING'
                    ? 'Connecting…'
                    : 'Ready'}
              </span>
            </p>
            <h2 className="mt-1 truncate text-[17px] font-semibold text-[#0d210b] sm:text-[18px]">
              {partnerName}
            </h2>
            <p className="truncate text-[11.5px] text-[#4a5e48] sm:text-[12px]">
              {appointment.scheduledDate} · {appointment.scheduledTime} CAT ·{' '}
              {thread.length} msg{thread.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {onStartCall && appointment.status !== 'CANCELLED' && (
              <>
                <button
                  type="button"
                  onClick={() => onStartCall('AUDIO')}
                  aria-label="Start audio call"
                  title="Start audio call"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#cde1cc] bg-[#f4fbf3] text-[#173812] transition-colors hover:bg-[#5db14d] hover:text-white"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onStartCall('VIDEO')}
                  aria-label="Start video call"
                  title="Start video call"
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full bg-[#173812] px-3 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#102a0c]"
                >
                  <Video className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Video</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close message thread"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#e8f8e8] text-[#173812] transition-colors hover:bg-[#5db14d] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Thread Body */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-[#f7fcf6] px-4 py-4 sm:px-6 sm:py-5">
          <div className="rounded-[10px] border border-[#dcebdd] bg-white px-3.5 py-2.5 text-[11.5px] leading-[1.45] text-[#4a5e48]">
            Scoped strictly between you and <strong>{partnerName}</strong>.
            Other users, other professionals, and administrators cannot read this chat.
          </div>

          {thread.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#cce1cb] bg-white p-6 text-center text-[13px] text-[#4a5e48]">
              No messages yet. Start your private conversation below or tap a quick reply.
            </div>
          ) : (
            thread.map((msg) => {
              const isMine =
                (viewerRole === 'PROFESSIONAL' &&
                  msg.senderRole === 'PROFESSIONAL') ||
                (viewerRole === 'USER' && msg.senderRole === 'USER');
              return (
                <div
                  key={msg.id}
                  className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-end gap-1.5 max-w-[90%]">
                    {isMine && (
                      <button
                        type="button"
                        onClick={() => copyBody(msg.id, msg.body)}
                        aria-label="Copy message"
                        className="mb-1 hidden cursor-pointer rounded-full p-1 text-[#718870] hover:bg-[#e8f8e8] hover:text-[#173812] group-hover:inline-flex"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    )}
                    <div
                      className={`rounded-[14px] px-4 py-2.5 text-[13.5px] leading-[1.55] shadow-[0_1px_2px_rgba(13,33,11,0.04)] ${
                        isMine
                          ? 'rounded-br-[3px] bg-[#173812] text-white'
                          : 'rounded-bl-[3px] border border-[#dcebdd] bg-white text-[#0d210b]'
                      }`}
                    >
                      <p className="break-words">{msg.body}</p>
                    </div>
                    {!isMine && (
                      <button
                        type="button"
                        onClick={() => copyBody(msg.id, msg.body)}
                        aria-label="Copy message"
                        className="mb-1 hidden cursor-pointer rounded-full p-1 text-[#718870] hover:bg-[#e8f8e8] hover:text-[#173812] group-hover:inline-flex"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3.5 w-3.5 text-[#5db14d]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                  <p className="mt-1 px-1 text-[10.5px] text-[#5e735c]">
                    {msg.senderName} · {msg.sentAt}
                  </p>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Replies + Input */}
        <div className="shrink-0 border-t border-[#e4efe3] bg-white px-4 py-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-5">
          <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
            {quickReplies.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => sendText(reply)}
                className="shrink-0 cursor-pointer rounded-full border border-[#d6e8d5] bg-[#f4fbf3] px-3 py-1 text-[11.5px] font-medium text-[#173812] transition-colors hover:border-[#5db14d] hover:bg-[#e8f8e8]"
              >
                {reply}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a private message..."
              className="h-[44px] flex-1 rounded-[10px] border border-[#cde1cc] px-3.5 text-[14px] text-[#0d210b] placeholder:text-[#7d917c] focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send message"
              className="inline-flex h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#5db14d] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#4ea03f] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
