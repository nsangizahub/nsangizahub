import { NsangizaLogo } from './NsangizaLogo';

interface PreloaderProps {
  visible: boolean;
  fading: boolean;
}

export function Preloader({ visible, fading }: PreloaderProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Nsangiza Hub"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#f4fbf3] transition-opacity duration-400 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="relative flex h-[106px] w-[106px] items-center justify-center">
        <div
          aria-hidden="true"
          className="animate-preloader-spin absolute inset-0 rounded-full border-[3px] border-[#d3edd0] border-t-[#5db14d]"
        />
        <div className="flex h-[78px] w-[78px] items-center justify-center rounded-full bg-white shadow-[0_8px_24px_rgba(23,56,18,0.12)]">
          <NsangizaLogo markOnly size={46} />
        </div>
      </div>
      <div className="mt-5">
        <NsangizaLogo size={26} />
      </div>
    </div>
  );
}

export function RouteProgressBar({
  active,
  transitionKey,
}: {
  active: boolean;
  transitionKey: number;
}) {
  if (!active || transitionKey === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[90] h-[3px] bg-transparent"
    >
      <div
        key={transitionKey}
        className="animate-route-progress h-full w-full bg-[#5db14d]"
      />
    </div>
  );
}
