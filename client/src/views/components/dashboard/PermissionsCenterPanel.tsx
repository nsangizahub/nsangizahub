import { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  MapPin,
  Navigation,
  ShieldCheck,
  Smartphone,
  XCircle,
} from 'lucide-react';
import type { UserLocationRecord } from '../../../models/nsangizaModels';
import type { BrowserNotificationPermission } from '../../../services/devicePermissions';
import { NsangizaLogo } from '../NsangizaLogo';

export function PermissionsCenterPanel({
  notificationPermission,
  locationRecord,
  gpsWatching,
  gpsError,
  onEnableNotifications,
  onSendTestNotification,
  onEnableGpsOnce,
  onToggleLiveGpsWatch,
  onRevokeGps,
}: {
  notificationPermission: BrowserNotificationPermission;
  locationRecord: UserLocationRecord | null;
  gpsWatching: boolean;
  gpsError: string | null;
  onEnableNotifications: () => Promise<void>;
  onSendTestNotification: () => Promise<void>;
  onEnableGpsOnce: () => Promise<void>;
  onToggleLiveGpsWatch: () => void;
  onRevokeGps: () => void;
}) {
  const [testing, setTesting] = useState(false);

  const handleTest = async () => {
    setTesting(true);
    try {
      await onSendTestNotification();
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[12px] border border-[#dcebdd] bg-white p-6">
        <h2 className="text-[20px] font-semibold text-[#0d210b]">
          Notifications &amp; Real-Time Location Preferences
        </h2>
        <p className="mt-1 text-[13.5px] text-[#4a5e48]">
          Nothing runs in the background without your explicit consent. Enable direct
          alerts for bookings, messages, calls, and payment updates, and share your
          location only when you choose.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Notifications Card */}
        <div className="flex flex-col justify-between rounded-[12px] border border-[#dcebdd] bg-white p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#e8f8e8] text-[#173812]">
                  <Bell className="h-5 w-5 text-[#5db14d]" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-[16px] font-semibold text-[#0d210b]">
                    Desktop &amp; Mobile Notifications
                  </h3>
                  <p className="text-[12.5px] text-[#4a5e48]">
                    Direct alerts with the Nsangiza Hub NH logo
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={notificationPermission === 'granted'}
                aria-label="Toggle desktop and mobile notifications"
                disabled={notificationPermission === 'unsupported'}
                onClick={() => {
                  if (notificationPermission !== 'granted') {
                    void onEnableNotifications();
                  }
                }}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors disabled:opacity-50 ${
                  notificationPermission === 'granted' ? 'bg-[#5db14d]' : 'bg-[#cbd8ca]'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                    notificationPermission === 'granted' ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Branded notification preview */}
            <div className="mt-5 rounded-[10px] border border-[#dcebdd] bg-[#f4fbf3] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4a5e48]">
                Notification Preview
              </p>
              <div className="mt-2.5 flex items-start gap-3 rounded-[8px] border border-[#e3efe2] bg-white p-3.5 shadow-sm">
                <NsangizaLogo markOnly size={36} />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#0d210b]">
                    Nsangiza Hub · New Booking Request
                  </p>
                  <p className="mt-0.5 text-[12px] leading-[1.45] text-[#4a5e48]">
                    A consultation request or private message is ready to review.
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-4 flex items-center gap-2 text-[12.5px] text-[#4a5e48]">
              <Smartphone className="h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
              Works on desktop browsers and supported mobile browsers via Service
              Worker.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            {notificationPermission !== 'granted' ? (
              <button
                type="button"
                onClick={onEnableNotifications}
                disabled={notificationPermission === 'unsupported'}
                className="inline-flex cursor-pointer items-center gap-2 rounded-[6px] bg-[#5db14d] px-4 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#4ea03f] disabled:opacity-50"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                Allow Notifications
              </button>
            ) : (
              <button
                type="button"
                onClick={handleTest}
                disabled={testing}
                className="inline-flex cursor-pointer items-center gap-2 rounded-[6px] bg-[#173812] px-4 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#102a0c] disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {testing ? 'Sending…' : 'Send Test Notification'}
              </button>
            )}
          </div>
        </div>

        {/* GPS Real-Time Consent Card */}
        <div className="flex flex-col justify-between rounded-[12px] border border-[#dcebdd] bg-white p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#e8f8e8] text-[#173812]">
                  <MapPin className="h-5 w-5 text-[#5db14d]" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-[16px] font-semibold text-[#0d210b]">
                    Real-Time GPS Location Consent
                  </h3>
                  <p className="text-[12.5px] text-[#4a5e48]">
                    Match nearby Rwanda specialists &amp; in-person sessions
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(locationRecord) || gpsWatching}
                aria-label="Toggle real-time GPS location"
                onClick={() => {
                  if (Boolean(locationRecord) || gpsWatching) {
                    onRevokeGps();
                  } else {
                    void onEnableGpsOnce().then(() => {
                      if (!gpsWatching) onToggleLiveGpsWatch();
                    });
                  }
                }}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors ${
                  Boolean(locationRecord) || gpsWatching ? 'bg-[#5db14d]' : 'bg-[#cbd8ca]'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                    Boolean(locationRecord) || gpsWatching ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {locationRecord ? (
              <div className="mt-5 grid grid-cols-2 gap-3 rounded-[10px] border border-[#dcebdd] bg-[#f4fbf3] p-4 text-[13px]">
                <div>
                  <p className="text-[11.5px] text-[#4a5e48]">Nearest Hub</p>
                  <p className="font-semibold text-[#0d210b]">
                    {locationRecord.nearestCity} ({locationRecord.distanceKm} km)
                  </p>
                </div>
                <div>
                  <p className="text-[11.5px] text-[#4a5e48]">Updated</p>
                  <p className="font-medium tabular-nums text-[#0d210b]">
                    {locationRecord.updatedAt}
                  </p>
                </div>
                <div>
                  <p className="text-[11.5px] text-[#4a5e48]">Coordinates</p>
                  <p className="font-mono text-[12px] text-[#173812]">
                    {locationRecord.lat}, {locationRecord.lng}
                  </p>
                </div>
                <div>
                  <p className="text-[11.5px] text-[#4a5e48]">Accuracy</p>
                  <p className="tabular-nums text-[#173812]">
                    ±{locationRecord.accuracyMeters} m
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-[10px] border border-[#dcebdd] bg-[#f8fcf7] p-4 text-[13px] leading-[1.55] text-[#4a5e48]">
                GPS tracking is turned off by default. Allow location access only if
                you want real-time distance updates and local hub recommendations.
              </div>
            )}

            {gpsError && (
              <p role="alert" className="mt-3 text-[12.5px] font-medium text-[#a93226]">
                {gpsError}
              </p>
            )}

            <p className="mt-4 flex items-center gap-2 text-[12.5px] text-[#4a5e48]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
              You can pause or revoke location sharing anytime with one click.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onEnableGpsOnce}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[6px] bg-[#173812] px-4 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#102a0c]"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              Allow Current GPS
            </button>
            <button
              type="button"
              onClick={onToggleLiveGpsWatch}
              className={`cursor-pointer rounded-[6px] border px-4 py-2.5 text-[13.5px] font-medium ${
                gpsWatching
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-[#cfe2ce] text-[#173812] hover:bg-[#e8f8e8]'
              }`}
            >
              {gpsWatching ? 'Pause Live GPS' : 'Start Live Tracking'}
            </button>
            {locationRecord && (
              <button
                type="button"
                onClick={onRevokeGps}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-rose-200 px-3.5 py-2.5 text-[13px] font-medium text-rose-700 hover:bg-rose-50"
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
