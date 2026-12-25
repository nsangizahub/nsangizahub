import type { SiteContentConfig } from '../../models/nsangizaModels';

export type SocialBrand =
  | 'linkedin'
  | 'x'
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'tiktok';

const BRAND_PATHS: Record<SocialBrand, string> = {
  linkedin:
    'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  x: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z',
  instagram:
    'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.146 4.659 1.65 4.806 4.806.058 1.266.07 1.646.07 4.85s-.012 3.584-.07 4.85c-.146 3.151-1.656 4.657-4.806 4.806-1.266.058-1.646.07-4.85.07s-3.584-.012-4.85-.07c-3.16-.15-4.66-1.66-4.806-4.806C2.175 15.784 2.163 15.404 2.163 12s.012-3.584.07-4.85c.146-3.151 1.65-4.659 4.806-4.806C8.416 2.175 8.796 2.163 12 2.163zM12 0C8.741 0 8.332.014 7.052.072 2.695.272.272 2.692.072 7.052.014 8.332 0 8.741 0 12s.014 3.668.072 4.948c.2 4.358 2.618 6.78 6.98 6.98C8.332 23.986 8.741 24 12 24s3.668-.014 4.948-.072c4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948s-.014-3.668-.072-4.948c-.198-4.352-2.616-6.78-6.978-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z',
  facebook:
    'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  youtube:
    'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  tiktok:
    'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
};

export function SocialBrandIcon({
  brand,
  className = 'h-4 w-4',
}: {
  brand: SocialBrand;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d={BRAND_PATHS[brand]} />
    </svg>
  );
}

export function getSocialLinks(siteContent: SiteContentConfig) {
  const links: { brand: SocialBrand; label: string; href: string }[] = [
    { brand: 'linkedin', label: 'LinkedIn', href: siteContent.socialLinkedin },
    { brand: 'x', label: 'X', href: siteContent.socialX },
    { brand: 'instagram', label: 'Instagram', href: siteContent.socialInstagram },
    { brand: 'facebook', label: 'Facebook', href: siteContent.socialFacebook },
    { brand: 'youtube', label: 'YouTube', href: siteContent.socialYoutube },
    { brand: 'tiktok', label: 'TikTok', href: siteContent.socialTiktok },
  ];
  return links.filter((item) => item.href.trim().length > 0);
}

export function SocialIconLinks({
  siteContent,
  className = '',
}: {
  siteContent: SiteContentConfig;
  className?: string;
}) {
  const socialLinks = getSocialLinks(siteContent);
  if (socialLinks.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`} aria-label="Social media">
      {socialLinks.map((social) => (
        <a
          key={social.brand}
          href={social.href}
          target="_blank"
          rel="noreferrer"
          aria-label={`Nsangiza Hub on ${social.label}`}
          title={social.label}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#cfe5cd] bg-white/85 text-[#173812] transition-colors hover:border-[#5db14d] hover:bg-white hover:text-[#5db14d]"
        >
          <SocialBrandIcon brand={social.brand} className="h-4 w-4" />
        </a>
      ))}
    </div>
  );
}
