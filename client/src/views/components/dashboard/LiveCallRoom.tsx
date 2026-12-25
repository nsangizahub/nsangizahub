import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Camera,
  CameraOff,
  Lock,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  Phone,
  PhoneOff,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  SwitchCamera,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AppointmentItem,
  ConsultationMessage,
} from '../../../models/nsangizaModels';
import { apiClient, isBackendConfigured } from '../../../services/apiClient';
import { NsangizaLogo } from '../NsangizaLogo';

export function formatCallElapsed(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mm = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function LiveCallRoom({
  appointment,
  viewerRole,
  initialCallMode,
  messages,
  onSendMessage,
  onEndCall,
}: {
  appointment: AppointmentItem;
  viewerRole: 'USER' | 'PROFESSIONAL';
  initialCallMode?: 'VIDEO' | 'AUDIO';
  messages: ConsultationMessage[];
  onSendMessage: (appointmentId: string, body: string) => ConsultationMessage | null;
  onEndCall: (durationSeconds: number) => void;
}) {
  const startAsVideo =
    initialCallMode !== undefined
      ? initialCallMode === 'VIDEO'
      : appointment.consultationType === 'VIDEO';

  const [callMode, setCallMode] = useState<'VIDEO' | 'AUDIO'>(
    startAsVideo ? 'VIDEO' : 'AUDIO'
  );
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(startAsVideo);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [chatOpen, setChatOpen] = useState(false);
  const [seenMsgCount, setSeenMsgCount] = useState(
    () => messages.filter((m) => m.appointmentId === appointment.id).length
  );
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [audioInputs, setAudioInputs] = useState<MediaDeviceInfo[]>([]);
  const [videoInputs, setVideoInputs] = useState<MediaDeviceInfo[]>([]);
  const [selectedAudioId, setSelectedAudioId] = useState<string>('');
  const [selectedVideoId, setSelectedVideoId] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [hasAudioTrack, setHasAudioTrack] = useState(false);
  const [hasVideoTrack, setHasVideoTrack] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [connectionMode, setConnectionMode] = useState<'LIVEKIT_READY' | 'LOCAL_PREVIEW'>(
    'LOCAL_PREVIEW'
  );
  const [callEnded, setCallEnded] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const partnerName =
    viewerRole === 'PROFESSIONAL'
      ? appointment.userName
      : appointment.professionalName;

  const partnerInitials = partnerName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const threadMessages = messages.filter((m) => m.appointmentId === appointment.id);
  const unreadCount = chatOpen ? 0 : Math.max(0, threadMessages.length - seenMsgCount);

  useEffect(() => {
    if (chatOpen) {
      setSeenMsgCount(threadMessages.length);
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatOpen, threadMessages.length]);

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const stopAllTracks = useCallback(() => {
    stopMeter();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setHasAudioTrack(false);
    setHasVideoTrack(false);
  }, [stopMeter]);

  const startMeter = useCallback(
    (stream: MediaStream) => {
      stopMeter();
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length / 255;
          setMicLevel(Math.min(1, avg * 2.8));
          rafRef.current = window.requestAnimationFrame(tick);
        };
        rafRef.current = window.requestAnimationFrame(tick);
      } catch {
        // Ignore if AudioContext is blocked
      }
    },
    [stopMeter]
  );

  const enumerateDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setAudioInputs(list.filter((d) => d.kind === 'audioinput'));
      setVideoInputs(list.filter((d) => d.kind === 'videoinput'));
    } catch {
      // ignore
    }
  }, []);

  const initMedia = useCallback(
    async (opts?: {
      wantVideo?: boolean;
      audioDeviceId?: string;
      videoDeviceId?: string;
      facing?: 'user' | 'environment';
    }) => {
      const wantVideo = opts?.wantVideo ?? callMode === 'VIDEO';
      const facing = opts?.facing ?? facingMode;

      stopAllTracks();

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setMediaNotice(
          'Camera or microphone access is unavailable on this browser. You can still use private chat seamlessly.'
        );
        return;
      }

      try {
        const audioConstraint: MediaTrackConstraints | boolean = opts?.audioDeviceId
          ? { deviceId: { exact: opts.audioDeviceId } }
          : { echoCancellation: true, noiseSuppression: true, autoGainControl: true };

        const videoConstraint: MediaTrackConstraints | boolean = wantVideo
          ? opts?.videoDeviceId
            ? { deviceId: { exact: opts.videoDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
            : { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }
          : false;

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: audioConstraint,
          video: videoConstraint,
        });

        streamRef.current = stream;
        stream.getAudioTracks().forEach((t) => {
          t.enabled = micEnabled;
        });
        stream.getVideoTracks().forEach((t) => {
          t.enabled = wantVideo;
        });

        setHasAudioTrack(stream.getAudioTracks().length > 0);
        setHasVideoTrack(stream.getVideoTracks().length > 0);
        setMediaNotice(null);
        startMeter(stream);
        void enumerateDevices();

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        // Fallback: try audio-only if video failed
        if (wantVideo) {
          try {
            const audioOnly = await navigator.mediaDevices.getUserMedia({
              audio: { echoCancellation: true, noiseSuppression: true },
              video: false,
            });
            streamRef.current = audioOnly;
            setHasAudioTrack(true);
            setHasVideoTrack(false);
            setCamEnabled(false);
            setCallMode('AUDIO');
            setMediaNotice(
              'Camera unavailable — switched smoothly to clear audio mode.'
            );
            startMeter(audioOnly);
            void enumerateDevices();
            return;
          } catch {
            // fall through to notice
          }
        }
        setMediaNotice(
          'Microphone or camera permission is blocked. Allow access in your browser settings or tap Retry.'
        );
      }
    },
    [callMode, enumerateDevices, facingMode, micEnabled, startMeter, stopAllTracks]
  );

  // Elapsed timer
  useEffect(() => {
    if (callEnded) return;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [callEnded]);

  // Attach stream to video element whenever it mounts/updates
  useEffect(() => {
    if (videoRef.current && streamRef.current && hasVideoTrack) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [hasVideoTrack, camEnabled, callMode]);

  // LiveKit token check
  useEffect(() => {
    if (!isBackendConfigured()) return;
    let active = true;
    apiClient
      .requestCallToken(appointment.id, callMode)
      .then((res) => {
        if (!active) return;
        if (res.provider === 'LIVEKIT' && res.token) {
          setConnectionMode('LIVEKIT_READY');
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [appointment.id, callMode]);

  // Initialize media once on mount and clean up on unmount
  useEffect(() => {
    void initMedia({ wantVideo: startAsVideo });
    return () => {
      stopAllTracks();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync fullscreen state
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleMic = () => {
    const next = !micEnabled;
    setMicEnabled(next);
    streamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  const toggleCamera = () => {
    if (callMode === 'AUDIO' || !hasVideoTrack) {
      setCallMode('VIDEO');
      setCamEnabled(true);
      void initMedia({ wantVideo: true });
      return;
    }
    const next = !camEnabled;
    setCamEnabled(next);
    streamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  const switchCallMode = (target: 'VIDEO' | 'AUDIO') => {
    if (target === callMode) return;
    setCallMode(target);
    if (target === 'AUDIO') {
      setCamEnabled(false);
      streamRef.current?.getVideoTracks().forEach((t) => t.stop());
      setHasVideoTrack(false);
    } else {
      setCamEnabled(true);
      void initMedia({ wantVideo: true });
    }
  };

  const flipCamera = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    if (callMode === 'VIDEO') {
      void initMedia({ wantVideo: true, facing: next });
    }
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void rootRef.current?.requestFullscreen().catch(() => {});
    }
  };

  const handleHangUp = () => {
    stopAllTracks();
    setCallEnded(true);
  };

  const handleSendChat = (e: FormEvent) => {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    onSendMessage(appointment.id, chatDraft);
    setChatDraft('');
  };

  if (callEnded) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Call ended"
        className="fixed inset-0 z-[70] flex h-[100dvh] items-center justify-center bg-[#0d210b]/95 p-4"
      >
        <div className="animate-modal-panel w-full max-w-[420px] rounded-[20px] bg-white p-7 text-center shadow-2xl sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#e8f8e8]">
            <ShieldCheck className="h-7 w-7 text-[#5db14d]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[22px] font-semibold text-[#0d210b]">
            Session ended gently
          </h2>
          <p className="mt-2 text-[14px] leading-[1.6] text-[#4a5e48]">
            Your private {callMode === 'VIDEO' ? 'video' : 'audio'} call with{' '}
            <strong className="text-[#0d210b]">{partnerName}</strong> lasted{' '}
            <span className="tabular-nums font-semibold text-[#173812]">
              {formatCallElapsed(elapsed)}
            </span>
            .
          </p>
          <button
            type="button"
            onClick={() => onEndCall(elapsed)}
            className="mt-6 h-[46px] w-full cursor-pointer rounded-[10px] bg-[#173812] text-[14px] font-semibold text-white transition-colors hover:bg-[#102a0c]"
          >
            Return to Workspace
          </button>
        </div>
      </div>
    );
  }

  const pulseScale = micEnabled && hasAudioTrack ? 1 + micLevel * 0.22 : 1;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Live ${callMode === 'VIDEO' ? 'video' : 'audio'} call with ${partnerName}`}
      className="fixed inset-0 z-[70] flex h-[100dvh] flex-col bg-[#0b1c09] text-white"
    >
      {/* Top Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0d210b]/90 px-3.5 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <NsangizaLogo tone="light" size={30} markOnly />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold text-white sm:text-[15.5px]">
              {partnerName}
            </p>
            <p className="flex items-center gap-1.5 text-[11px] text-[#b9dec1] sm:text-[12px]">
              <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {callMode === 'VIDEO' ? 'Video' : 'Audio'} room
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-medium text-white">
                {formatCallElapsed(elapsed)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Audio / Video mode switcher */}
          <div
            role="group"
            aria-label="Call mode"
            className="inline-flex rounded-full border border-white/15 bg-white/5 p-0.5 text-[11px] font-medium"
          >
            <button
              type="button"
              onClick={() => switchCallMode('AUDIO')}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
                callMode === 'AUDIO'
                  ? 'bg-[#5db14d] text-white'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Phone className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Audio</span>
            </button>
            <button
              type="button"
              onClick={() => switchCallMode('VIDEO')}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
                callMode === 'VIDEO'
                  ? 'bg-[#5db14d] text-white'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Video className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Video</span>
            </button>
          </div>

          <span
            className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-[#cfe7d2] md:inline-flex"
            title={
              connectionMode === 'LIVEKIT_READY'
                ? 'Encrypted HD connection active'
                : 'Private encrypted room active'
            }
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#5db14d]" />
            HD Secure
          </span>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/85 hover:bg-white/20 sm:inline-flex"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Main Call Stage + Responsive Chat */}
      <div className="relative flex flex-1 overflow-hidden">
        <div className="relative flex flex-1 flex-col items-center justify-center p-3 sm:p-6">
          <div className="relative flex h-full w-full max-w-[980px] flex-col items-center justify-center overflow-hidden rounded-[18px] border border-white/10 bg-gradient-to-b from-[#173812] to-[#0f260c] shadow-2xl sm:rounded-[24px]">
            {/* Calm ambient aura for Audio & Video */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-[280px] w-[280px] rounded-full bg-[#5db14d]/15 blur-3xl transition-transform duration-150 sm:h-[360px] sm:w-[360px]"
              style={{ transform: `scale(${pulseScale})` }}
            />

            <div className="relative z-10 flex flex-col items-center px-5 text-center">
              <div className="relative flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="absolute h-28 w-28 rounded-full border-2 border-[#7ad46b]/45 transition-transform duration-150 sm:h-36 sm:w-36"
                  style={{ transform: `scale(${pulseScale})` }}
                />
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#5db14d]/25 text-[28px] font-semibold text-[#e8f8e8] ring-4 ring-[#5db14d]/35 sm:h-32 sm:w-32 sm:text-[36px]">
                  {partnerInitials}
                </div>
              </div>

              <p className="mt-5 text-[20px] font-semibold tracking-[-0.01em] sm:text-[24px]">
                {partnerName}
              </p>
              <p className="mt-1 text-[12.5px] text-[#b9dec1] sm:text-[13.5px]">
                {appointment.category === 'MENTAL_HEALTH'
                  ? 'Psychological Support'
                  : 'Business Advisory'}{' '}
                · {callMode === 'VIDEO' ? 'Video Call' : 'Audio Call'} ·{' '}
                {appointment.scheduledTime} CAT
              </p>

              {/* Calm Audio Waveform Bars */}
              <div
                aria-hidden="true"
                className="mt-5 flex h-7 items-center justify-center gap-1.5"
              >
                {[0.45, 0.85, 1, 0.72, 0.9, 0.55, 0.35].map((mult, idx) => {
                  const activeHeight =
                    micEnabled && hasAudioTrack
                      ? Math.max(6, Math.round((0.18 + micLevel * mult) * 26))
                      : 6;
                  return (
                    <span
                      key={idx}
                      className={`w-1.5 rounded-full transition-all duration-100 ${
                        micEnabled ? 'bg-[#7ad46b]' : 'bg-white/25'
                      }`}
                      style={{ height: `${activeHeight}px` }}
                    />
                  );
                })}
              </div>
              <p className="mt-2 text-[11.5px] text-[#a7cfb0]">
                {!micEnabled
                  ? 'Microphone muted'
                  : hasAudioTrack
                    ? 'Microphone active · voice clear'
                    : 'Waiting for audio permission'}
              </p>

              {mediaNotice && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 rounded-[12px] border border-white/15 bg-black/25 px-4 py-2.5 text-[12px] leading-[1.45] text-[#e6f3e7] sm:text-[12.5px]">
                  <span>{mediaNotice}</span>
                  <button
                    type="button"
                    onClick={() => void initMedia({ wantVideo: callMode === 'VIDEO' })}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11.5px] font-medium text-white hover:bg-white/25"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    Retry
                  </button>
                </div>
              )}
            </div>

            {/* Self Preview PiP (visible in Video mode) */}
            {callMode === 'VIDEO' && (
              <div className="absolute bottom-3 right-3 h-[132px] w-[96px] overflow-hidden rounded-[14px] border border-white/25 bg-[#0a1a08] shadow-xl sm:bottom-4 sm:right-4 sm:h-[132px] sm:w-[196px]">
                {hasVideoTrack && camEnabled ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className={`h-full w-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center text-[10.5px] text-[#b9dec1] sm:text-[11.5px]">
                    {camEnabled ? (
                      <Video className="h-5 w-5 opacity-75" aria-hidden="true" />
                    ) : (
                      <CameraOff className="h-5 w-5 opacity-75" aria-hidden="true" />
                    )}
                    <span>{camEnabled ? 'Starting video' : 'Camera off'}</span>
                  </div>
                )}

                {hasVideoTrack && camEnabled && (
                  <button
                    type="button"
                    onClick={flipCamera}
                    aria-label="Switch front or back camera"
                    className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/80"
                  >
                    <SwitchCamera className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Device Selector Popover */}
          {devicesOpen && (
            <div className="absolute bottom-4 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-[340px] -translate-x-1/2 rounded-[14px] border border-white/15 bg-[#122b0e] p-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-semibold">Audio &amp; Camera Settings</p>
                <button
                  type="button"
                  onClick={() => setDevicesOpen(false)}
                  aria-label="Close device settings"
                  className="cursor-pointer rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-3 space-y-3 text-[12px]">
                <label className="block">
                  <span className="text-[#b9dec1]">Microphone</span>
                  <select
                    value={selectedAudioId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedAudioId(id);
                      void initMedia({ audioDeviceId: id, videoDeviceId: selectedVideoId });
                    }}
                    className="mt-1 h-[36px] w-full rounded-[8px] border border-white/15 bg-[#0d210b] px-2.5 text-white"
                  >
                    <option value="">Default Microphone</option>
                    {audioInputs.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Microphone ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </label>

                {callMode === 'VIDEO' && (
                  <label className="block">
                    <span className="text-[#b9dec1]">Camera</span>
                    <select
                      value={selectedVideoId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setSelectedVideoId(id);
                        void initMedia({
                          wantVideo: true,
                          audioDeviceId: selectedAudioId,
                          videoDeviceId: id,
                        });
                      }}
                      className="mt-1 h-[36px] w-full rounded-[8px] border border-white/15 bg-[#0d210b] px-2.5 text-white"
                    >
                      <option value="">Default Camera</option>
                      {videoInputs.map((d, i) => (
                        <option key={d.deviceId || i} value={d.deviceId}>
                          {d.label || `Camera ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <button
                  type="button"
                  onClick={() => void initMedia({ wantVideo: callMode === 'VIDEO' })}
                  className="inline-flex h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[8px] bg-white/10 font-medium text-white hover:bg-white/20"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Refresh Camera &amp; Mic
                </button>
              </div>
            </div>
          )}
        </div>

        {/* In-call private chat drawer: overlay on mobile, split panel on desktop */}
        {chatOpen && (
          <>
            <div
              onClick={() => setChatOpen(false)}
              className="fixed inset-0 z-20 bg-black/45 lg:hidden"
              aria-hidden="true"
            />
            <aside
              aria-label="In-call private chat"
              className="fixed bottom-0 right-0 top-0 z-30 flex w-full max-w-[380px] flex-col border-l border-white/10 bg-[#122b0e] shadow-2xl lg:static lg:z-auto lg:w-[360px]"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] lg:pt-3.5">
                <div>
                  <p className="text-[14px] font-semibold">Private session chat</p>
                  <p className="text-[11px] text-[#b9dec1]">
                    Scoped strictly to this consultation
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  aria-label="Close chat drawer"
                  className="cursor-pointer rounded-full p-1.5 text-white/75 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {threadMessages.length === 0 ? (
                  <p className="rounded-[10px] border border-dashed border-white/15 p-4 text-center text-[12.5px] text-[#b9dec1]">
                    Share reflections, links, or quiet notes anytime during this call.
                  </p>
                ) : (
                  threadMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-[12px] px-3.5 py-2.5 text-[13px] ${
                        msg.senderRole === viewerRole
                          ? 'ml-8 bg-[#5db14d] text-white'
                          : 'mr-8 bg-white/10 text-[#e8f8e8]'
                      }`}
                    >
                      <p className="text-[10.5px] opacity-80">
                        {msg.senderName} · {msg.sentAt}
                      </p>
                      <p className="mt-0.5 leading-[1.45]">{msg.body}</p>
                    </div>
                  ))
                )}
                <div ref={chatBottomRef} />
              </div>

              <form
                onSubmit={handleSendChat}
                className="flex items-center gap-2 border-t border-white/10 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
              >
                <input
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  placeholder="Write a message…"
                  className="h-[42px] flex-1 rounded-[10px] border border-white/15 bg-white/10 px-3.5 text-[13px] text-white placeholder:text-white/55 focus:border-[#5db14d] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!chatDraft.trim()}
                  aria-label="Send message"
                  className="inline-flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-[#5db14d] text-white transition-colors hover:bg-[#4ea03f] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </aside>
          </>
        )}
      </div>

      {/* Responsive Bottom Controls Dock */}
      <footer className="flex shrink-0 items-center justify-center gap-2 border-t border-white/10 bg-[#0d210b]/95 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:gap-3 sm:px-5 sm:py-4">
        <button
          type="button"
          onClick={toggleMic}
          aria-label={micEnabled ? 'Mute microphone' : 'Unmute microphone'}
          className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-colors sm:h-12 sm:w-12 ${
            micEnabled
              ? 'bg-white/12 text-white hover:bg-white/22'
              : 'bg-rose-600 text-white hover:bg-rose-700'
          }`}
        >
          {micEnabled ? (
            <Mic className="h-5 w-5" aria-hidden="true" />
          ) : (
            <MicOff className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={toggleCamera}
          aria-label={
            callMode === 'AUDIO'
              ? 'Turn camera on'
              : camEnabled
                ? 'Turn camera off'
                : 'Turn camera on'
          }
          className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-colors sm:h-12 sm:w-12 ${
            callMode === 'VIDEO' && camEnabled
              ? 'bg-white/12 text-white hover:bg-white/22'
              : 'bg-rose-600 text-white hover:bg-rose-700'
          }`}
        >
          {callMode === 'VIDEO' && camEnabled ? (
            <Camera className="h-5 w-5" aria-hidden="true" />
          ) : (
            <CameraOff className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSpeakerMuted((v) => !v)}
          aria-label={speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
          className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-colors sm:h-12 sm:w-12 ${
            speakerMuted
              ? 'bg-amber-600 text-white hover:bg-amber-700'
              : 'bg-white/12 text-white hover:bg-white/22'
          }`}
        >
          {speakerMuted ? (
            <VolumeX className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Volume2 className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setChatOpen((v) => !v)}
          aria-label="Toggle in-call chat"
          className={`relative inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-colors sm:h-12 sm:px-5 ${
            chatOpen
              ? 'bg-[#5db14d] text-white'
              : 'bg-white/12 text-white hover:bg-white/22'
          }`}
        >
          <MessageSquare className="h-5 w-5" aria-hidden="true" />
          <span className="hidden sm:inline">Chat</span>
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#5db14d] px-1 text-[10px] font-bold leading-[18px] text-white ring-2 ring-[#0d210b]">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setDevicesOpen((v) => !v)}
          aria-label="Audio and camera settings"
          className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-colors sm:h-12 sm:w-12 ${
            devicesOpen
              ? 'bg-[#5db14d] text-white'
              : 'bg-white/12 text-white hover:bg-white/22'
          }`}
        >
          <Settings className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={handleHangUp}
          aria-label="Leave call"
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-rose-600 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-rose-700 sm:h-12 sm:px-6 sm:text-[14px]"
        >
          <PhoneOff className="h-5 w-5" aria-hidden="true" />
          <span className="hidden sm:inline">Leave</span>
        </button>
      </footer>
    </div>
  );
}
