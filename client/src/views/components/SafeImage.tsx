import { useEffect, useState } from 'react';
import { optimizeCloudinaryUrl } from '../../services/cloudinary';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  priority?: boolean;
  maxWidth?: number;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  priority = false,
  maxWidth = 1200,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const optimizedSrc = optimizeCloudinaryUrl(src, maxWidth);

  if (!optimizedSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#e8f8e8] to-[#c7ebc5] text-[#173812] p-4 ${className}`}
      >
        <img
          src="/nh-logo.jpg"
          alt=""
          aria-hidden="true"
          className="mb-2 h-12 w-12 rounded-[10px] object-cover"
        />
        {fallbackLabel && (
          <span className="text-xs font-medium text-center leading-snug opacity-80">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={optimizedSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

