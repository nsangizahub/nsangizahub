import { estimateRwandaCity } from '../viewmodels/filters';
import type { UserLocationRecord } from '../models/nsangizaModels';

export type BrowserNotificationPermission = NotificationPermission | 'unsupported';

const BRAND_LOGO_PATH = '/nh-logo.jpg';

export function getBrowserNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export interface BrandNotificationInput {
  title: string;
  body: string;
  tag: string;
  url?: string;
}

/**
 * Displays a native desktop/mobile browser notification featuring the
 * Nsangiza Hub NH brandmark logo via Service Worker (or Notification API fallback).
 */
export async function sendBrandedBrowserNotification(
  input: BrandNotificationInput
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const options: NotificationOptions = {
    body: input.body,
    icon: BRAND_LOGO_PATH,
    badge: BRAND_LOGO_PATH,
    tag: input.tag,
    data: { url: input.url ?? '/' },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(input.title, options);
        return true;
      }
    }
    const notice = new Notification(input.title, options);
    notice.onclick = () => {
      window.focus();
      notice.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function isGeolocationSupported(): boolean {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

function positionToLocationRecord(pos: GeolocationPosition): UserLocationRecord {
  const lat = Number(pos.coords.latitude.toFixed(6));
  const lng = Number(pos.coords.longitude.toFixed(6));
  const nearest = estimateRwandaCity(lat, lng);
  return {
    lat,
    lng,
    accuracyMeters: Math.round(pos.coords.accuracy),
    nearestCity: nearest.city,
    distanceKm: nearest.distanceKm,
    sharingEnabled: true,
    updatedAt: new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  };
}

export function requestCurrentGpsLocation(): Promise<UserLocationRecord> {
  return new Promise((resolve, reject) => {
    if (!isGeolocationSupported()) {
      reject(new Error('Geolocation is not supported on this device or browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(positionToLocationRecord(pos)),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error('Location permission was denied. You can enable it anytime in your browser settings.')
          );
          return;
        }
        if (err.code === err.TIMEOUT) {
          reject(new Error('Location lookup timed out. Please try again with GPS enabled.'));
          return;
        }
        reject(new Error('Unable to read your current location right now.'));
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 15000,
      }
    );
  });
}

export function startGpsWatch(
  onUpdate: (record: UserLocationRecord) => void,
  onError: (message: string) => void
): number | null {
  if (!isGeolocationSupported()) {
    onError('Geolocation is not supported on this device or browser.');
    return null;
  }
  return navigator.geolocation.watchPosition(
    (pos) => onUpdate(positionToLocationRecord(pos)),
    (err) => {
      if (err.code === err.PERMISSION_DENIED) {
        onError('Real-time GPS tracking stopped because permission was revoked.');
      } else {
        onError('Waiting for a stronger GPS signal…');
      }
    },
    {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 10000,
    }
  );
}

export function stopGpsWatch(watchId: number | null): void {
  if (watchId !== null && isGeolocationSupported()) {
    navigator.geolocation.clearWatch(watchId);
  }
}
