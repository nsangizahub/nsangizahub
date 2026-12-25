interface NsangizaLogoProps {
  /** Render the compact NH emblem mark only (e.g. collapsed sidebar rail) */
  markOnly?: boolean;
  /** Light wordmark variant for dark pine backgrounds */
  tone?: 'dark' | 'light';
  /** Pixel height/width of the emblem mark */
  size?: number;
  className?: string;
}

const NH_BRANDMARK_URL = '/src/assets/images/nsangiza_nh_brandmark_1797967340467.jpg';

/**
 * Nsangiza Hub primary brand lockup featuring the bespoke NH leaf-monogram
 * emblem paired with clean single-line wordmark typography (no slogan).
 */
export function NsangizaLogo({
  markOnly = false,
  tone = 'dark',
  size = 40,
  className = '',
}: NsangizaLogoProps) {
  const isLight = tone === 'light';
  const wordmarkColor = isLight ? 'text-white' : 'text-[#0d210b]';
  const borderClass = isLight
    ? 'ring-1 ring-[#5db14d]/45 shadow-[0_2px_10px_rgba(0,0,0,0.22)]'
    : 'ring-1 ring-[#173812]/10 shadow-[0_2px_8px_rgba(23,56,18,0.12)]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        style={{ width: size, height: size }}
        className={`relative inline-flex shrink-0 overflow-hidden rounded-[11px] bg-[#173812] ${borderClass}`}
      >
        <img
          src={NH_BRANDMARK_URL}
          alt="NH — Nsangiza Hub logo"
          width={size}
          height={size}
          className="h-full w-full scale-[1.12] object-cover"
        />
      </span>

      {!markOnly && (
        <span
          className={`text-[20px] font-semibold tracking-[-0.025em] whitespace-nowrap leading-none ${wordmarkColor}`}
        >
          Nsangiza{' '}
          <span className="font-normal text-[#5db14d]">Hub</span>
        </span>
      )}
    </span>
  );
}
