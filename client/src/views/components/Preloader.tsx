interface PreloaderProps {
  visible: boolean;
  fading?: boolean;
}

/**
 * Lightweight top progress indicator inspired by Google's page loader.
 * It never blocks the page or shows a brand splash overlay.
 */
export function Preloader({ visible, fading = false }: PreloaderProps) {
  if (!visible) return null;

  return (
    <div
      role="progressbar"
      aria-label="Loading Nsangiza Hub"
      className={`pointer-events-none fixed inset-x-0 top-0 z-[120] h-[3px] overflow-hidden transition-opacity duration-200 ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="animate-top-progress h-full w-1/3 rounded-r-full bg-[#5db14d]" />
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
