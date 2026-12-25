import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, MapPin, ShieldCheck, X } from 'lucide-react';
import type { UserLocationRecord } from '../../models/nsangizaModels';
import type { BrowserNotificationPermission } from '../../services/devicePermissions';
import { NsangizaLogo } from './NsangizaLogo';

const DISMISS_KEY = 'nsangiza_permissions_prompt_v1';

export function hasDismissedPermissionsPrompt(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function markPermissionsPromptDismissed(): void {
  try {
    localStorage.setItem(DISMISS_KEY, '1');
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

interface DevicePermissionsPromptModalProps {
  open: boolean;
  notificationPermission: BrowserNotificationPermission;
  locationRecord: UserLocationRecord | null;
  gpsWatching: boolean;
  gpsError: string | null;
  onEnableNotifications: () => Promise<void>;
  onEnableGpsOnce: () => Promise<void>;
  onToggleLiveGpsWatch: () => void;
  onRevokeGps: () => void;
  onClose: () => void;
}

export function DevicePermissionsPromptModal({
  open,
  notificationPermission,
  locationRecord,
  gpsWatching,
  gpsError,
  onEnableNotifications,
  onEnableGpsOnce,
  onToggleLiveGpsWatch,
  onRevokeGps,
  onClose,
}: DevicePermissionsPromptModalProps) {
  const [busyNotif, setBusyNotif] = useState(false);
  const [busyGps, setBusyGps] = useState(false);
  const [hintNotif, setHintNotif] = useState<string | null>(null);

  const notifOn = notificationPermission === 'granted';
  const gpsOn = Boolean(locationRecord) || gpsWatching;
  const bothOn = notifOn && gpsOn;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleToggleNotifications = async () => {
    setHintNotif(null);
    if (notificationPermission === 'unsupported') {
      setHintNotif('Notifications are not supported in this browser.');
      return;
    }
    if (notificationPermission === 'denied') {
      setHintNotif('Blocked in browser settings. Click the lock/settings icon in your address bar to allow.');
      return;
    }
    if (notifOn) {
      setHintNotif('Enabled! To turn off, update Notifications in your browser site settings.');
      return;
    }
    setBusyNotif(true);
    try {
      await onEnableNotifications();
    } finally {
      setBusyNotif(false);
    }
  };

  const handleToggleGps = async () => {
    if (gpsOn) {
      onRevokeGps();
      return;
    }
    setBusyGps(true);
    try {
      await onEnableGpsOnce();
      if (!gpsWatching) {
        onToggleLiveGpsWatch();
      }
    } finally {
      setBusyGps(false);
    }
  };

  const handleTurnOnBoth = async () => {
    if (
      !notifOn &&
      notificationPermission !== 'denied' &&
      notificationPermission !== 'unsupported'
    ) {
      await handleToggleNotifications();
    }
    if (!gpsOn) {
      await handleToggleGps();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="permissions-prompt-title"
      onClick={onClose}
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-[#0d210b]/55 p-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-[2px] sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-panel w-full max-w-[440px] rounded-[20px] border border-[#d6e9d5] bg-white p-5 shadow-[0_24px_60px_rgba(13,33,11,0.28)] sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <NsangizaLogo markOnly size={40} />
            <div>
              <h2
                id="permissions-prompt-title"
                className="text-[18px] font-semibold leading-tight text-[#0d210b]"
              >
                Enable Alerts &amp; GPS
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#4a5e48]">
                Direct updates on desktop &amp; mobile
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close permissions popup"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#4a5e48] hover:bg-[#e8f8e8] hover:text-[#173812]"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-[13px] leading-[1.5] text-[#354c33]">
          Turn on notifications for instant booking, chat, and call alerts, and allow GPS so we can match you with nearby support across Rwanda.
        </p>

        <div className="mt-4 space-y-3">
          {/* Notifications Switch */}
          <div
            className={`rounded-[14px] border p-3.5 transition-colors ${
              notifOn
                ? 'border-[#5db14d]/50 bg-[#f2fbf1]'
                : 'border-[#ddeadd] bg-[#f9fcf9]'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${
                    notifOn
                      ? 'bg-[#5db14d] text-white'
                      : 'bg-[#e8f8e8] text-[#173812]'
                  }`}
                >
                  <Bell className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#0d210b]">
                    Notifications
                  </p>
                  <p className="text-[12px] text-[#4a5e48]">
                    {notifOn
                      ? 'Active — call, message & booking alerts'
                      : notificationPermission === 'denied'
                        ? 'Blocked in browser settings'
                        : notificationPermission === 'unsupported'
                          ? 'Not supported on this device'
                          : 'Off — tap switch to turn on'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={notifOn}
                aria-label="Toggle notifications"
                disabled={busyNotif}
                onClick={() => void handleToggleNotifications()}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors disabled:opacity-60 ${
                  notifOn ? 'bg-[#5db14d]' : 'bg-[#cbd8ca]'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                    notifOn ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            {hintNotif && (
              <p className="mt-2 rounded-[8px] bg-white px-2.5 py-1.5 text-[11.5px] text-[#455b43]">
                {hintNotif}
              </p>
            )}
          </div>

          {/* GPS Switch */}
          <div
            className={`rounded-[14px] border p-3.5 transition-colors ${
              gpsOn
                ? 'border-[#5db14d]/50 bg-[#f2fbf1]'
                : 'border-[#ddeadd] bg-[#f9fcf9]'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${
                    gpsOn
                      ? 'bg-[#5db14d] text-white'
                      : 'bg-[#e8f8e8] text-[#173812]'
                  }`}
                >
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#0d210b]">
                    GPS Location
                  </p>
                  <p className="text-[12px] text-[#4a5e48]">
                    {busyGps
                      ? 'Detecting your district…'
                      : locationRecord
                        ? `Active near ${locationRecord.nearestCity}${gpsWatching ? ' (live)' : ''}`
                        : gpsWatching
                          ? 'Live GPS tracking enabled'
                          : 'Off — tap switch to allow GPS'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={gpsOn}
                aria-label="Toggle GPS location"
                disabled={busyGps}
                onClick={() => void handleToggleGps()}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors disabled:opacity-60 ${
                  gpsOn ? 'bg-[#5db14d]' : 'bg-[#cbd8ca]'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                    gpsOn ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            {gpsError && (
              <p className="mt-2 rounded-[8px] border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11.5px] text-amber-800">
                {gpsError}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-[42px] cursor-pointer rounded-[10px] border border-[#cfe2ce] bg-white px-4 text-[13px] font-medium text-[#173812] hover:bg-[#f4fbf3]"
          >
            {bothOn ? 'Continue' : 'Not now'}
          </button>
          <button
            type="button"
            disabled={busyNotif || busyGps}
            onClick={() => (bothOn ? onClose() : void handleTurnOnBoth())}
            className="inline-flex h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-[10px] bg-[#173812] px-5 text-[13px] font-semibold text-white hover:bg-[#102a0c] disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4 text-[#7fe06d]" aria-hidden="true" />
            {bothOn ? 'All Set — Continue' : 'Turn On Both'}
          </button>
        </div>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-[#5e735c]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#5db14d]" aria-hidden="true" />
          Private &amp; optional. Change anytime in your workspace Settings.
        </p>
      </div>
    </div>
  );
}
