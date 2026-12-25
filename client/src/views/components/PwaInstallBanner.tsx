import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { NsangizaLogo } from './NsangizaLogo';

export function PwaInstallBanner({
  visible,
  isIosSafari,
  onInstall,
  onDismiss,
}: {
  visible: boolean;
  isIosSafari: boolean;
  onInstall: () => void;
  onDismiss: () => void;
}) {
  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Install Nsangiza Hub app"
      className="animate-modal-panel fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-[460px] rounded-[16px] border border-[#cfe7cd] bg-[#173812] p-4 text-white shadow-[0_18px_46px_rgba(13,33,11,0.34)] sm:bottom-6 sm:left-6 sm:right-auto"
    >
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss install prompt"
        className="absolute right-3 top-3 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="flex items-start gap-3.5 pr-6">
        <NsangizaLogo markOnly size={44} tone="light" />
        <div className="min-w-0">
          <p className="text-[14.5px] font-semibold leading-tight text-white">
            Install Nsangiza Hub App
          </p>
          <p className="mt-1 text-[12px] leading-[1.45] text-[#cde6cb]">
            {isIosSafari
              ? 'Add to your Home Screen for fast access, direct NH notifications, and a full mobile app experience.'
              : 'Launch straight from your phone or desktop with offline access, instant notifications, and private calls.'}
          </p>
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onDismiss}
          className="cursor-pointer rounded-[8px] px-3.5 py-2 text-[12.5px] font-medium text-[#d7ebd5] hover:bg-white/10"
        >
          Not now
        </button>
        <button
          type="button"
          onClick={onInstall}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#5db14d] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#4ea03f]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Install App
        </button>
      </div>
    </div>
  );
}

export function PwaInstallHelpModal({
  open,
  isIosSafari,
  onClose,
}: {
  open: boolean;
  isIosSafari: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How to install Nsangiza Hub"
      onClick={onClose}
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0d210b]/55 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] rounded-[16px] bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 text-[#5db14d]" aria-hidden="true" />
            <h2 className="text-[18px] font-semibold text-[#0d210b]">
              Install Nsangiza Hub
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="cursor-pointer rounded-full p-1 text-[#4a5e48] hover:bg-[#e8f8e8]"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <ol className="mt-4 space-y-2.5 text-[13.5px] leading-[1.55] text-[#324630]">
          {isIosSafari ? (
            <>
              <li className="flex items-start gap-2">
                <Share className="mt-0.5 h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
                <span>
                  1. Tap the <strong>Share</strong> button in Safari.
                </span>
              </li>
              <li>
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </li>
              <li>
                3. Tap <strong>Add</strong> — Nsangiza Hub opens like a native app.
              </li>
            </>
          ) : (
            <>
              <li>
                1. Open your browser menu (<strong>⋮</strong> or address bar icon).
              </li>
              <li>
                2. Choose <strong>Install Nsangiza Hub</strong> or{' '}
                <strong>Add to Home screen</strong>.
              </li>
              <li>
                3. Launch anytime directly from your phone or desktop.
              </li>
            </>
          )}
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 h-[42px] w-full cursor-pointer rounded-[8px] bg-[#173812] text-[13.5px] font-medium text-white hover:bg-[#102a0c]"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

export function OfflineNotice({ isOnline }: { isOnline: boolean }) {
  if (isOnline) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 top-3 z-50 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#173812] px-4 py-1.5 text-[12px] font-medium text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
      Offline mode — cached content active
    </div>
  );
}
