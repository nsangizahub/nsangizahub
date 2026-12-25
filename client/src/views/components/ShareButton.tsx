import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, ExternalLink, Share2, X } from 'lucide-react';
import {
  applyOgMetaTags,
  buildShareUrl,
  buildSocialShareLinks,
  copyShareUrl,
  resolveAbsoluteOgImage,
  type SharePayload,
} from '../../services/shareLinks';
import { SafeImage } from './SafeImage';

export function ShareButton({
  payload,
  label = 'Share',
  compact = false,
  className = '',
}: {
  payload: SharePayload;
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = buildShareUrl(payload.kind, payload.id);
  const ogImage = resolveAbsoluteOgImage(payload.imageUrl);
  const links = buildSocialShareLinks(shareUrl, payload.title);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    applyOgMetaTags({
      title: `${payload.title} | Nsangiza Hub`,
      description: payload.description,
      imageUrl: payload.imageUrl,
      url: shareUrl,
      type: payload.kind === 'resource' ? 'article' : payload.kind === 'profile' || payload.kind === 'pro' ? 'profile' : 'website',
    });
    setOpen(true);
  };

  const handleClose = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setOpen(false);
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await copyShareUrl(shareUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleNativeShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: payload.title,
          text: payload.description,
          url: shareUrl,
        });
        setOpen(false);
      } catch {
        // user cancelled share sheet
      }
    }
  };

  return (
    <div className={`inline-block ${className}`} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={handleOpen}
        aria-expanded={open}
        aria-label={`Share ${payload.title}`}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#cfe2ce] bg-white font-medium text-[#173812] transition-colors hover:bg-[#e8f8e8] ${
          compact ? 'px-2.5 py-1.5 text-[12px]' : 'px-3.5 py-2 text-[13px]'
        }`}
      >
        <Share2 className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
        {label}
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-end justify-center bg-[#0d210b]/45 p-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-[2px] sm:items-center sm:p-4"
            onClick={handleClose}
            role="presentation"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Share options for ${payload.title}`}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[360px] overflow-hidden rounded-[18px] border border-[#cfe2ce] bg-white shadow-[0_24px_60px_rgba(13,33,11,0.28)]"
            >
              {/* Live OG-Image Social Preview */}
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#e8f8e8]">
                <SafeImage
                  src={ogImage}
                  alt={payload.title}
                  className="h-full w-full object-cover"
                  fallbackLabel={payload.title}
                />
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close share dialog"
                  className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#0d210b]/70 text-white backdrop-blur-sm transition-colors hover:bg-[#0d210b]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="p-4">
                <p className="line-clamp-1 text-[14.5px] font-semibold text-[#0d210b]">
                  {payload.title}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[12px] leading-[1.45] text-[#4a5e48]">
                  {payload.description}
                </p>
                <p className="mt-2 truncate rounded-[7px] bg-[#f4fbf3] px-2.5 py-1.5 font-mono text-[11px] text-[#355532]">
                  {shareUrl}
                </p>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => void handleCopy(e)}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] bg-[#173812] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#102a0c]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 text-[#7fe06d]" aria-hidden="true" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        Copy Link
                      </>
                    )}
                  </button>
                  {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                    <button
                      type="button"
                      onClick={(e) => void handleNativeShare(e)}
                      className="inline-flex cursor-pointer items-center justify-center rounded-[8px] border border-[#cfe2ce] px-3 py-2 text-[13px] font-medium text-[#173812] hover:bg-[#e8f8e8]"
                      aria-label="Open device share menu"
                    >
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11.5px] font-medium">
                  <a
                    href={links.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1 rounded-[7px] bg-[#eefaf0] py-2 text-[#173812] hover:bg-[#dcf3df]"
                  >
                    WhatsApp
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <a
                    href={links.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1 rounded-[7px] bg-[#eef5fb] py-2 text-[#1d4d73] hover:bg-[#deecf8]"
                  >
                    LinkedIn
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <a
                    href={links.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1 rounded-[7px] bg-[#f4f5f4] py-2 text-[#172117] hover:bg-[#e5e8e5]"
                  >
                    X / Post
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
