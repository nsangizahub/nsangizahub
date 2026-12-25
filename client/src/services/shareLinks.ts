import { LANGUAGE_CODES, type LanguageCode } from '../models/nsangizaModels';
import { optimizeCloudinaryUrl } from './cloudinary';
import { SITE_URL } from './routes';

export type ShareEntityKind = 'resource' | 'seminar' | 'book' | 'pro' | 'profile';

export const DEFAULT_OG_IMAGE_PATH = '/og-image.jpg';

export const OG_LOCALES: Record<LanguageCode, string> = {
  en: 'en_RW',
  rw: 'rw_RW',
  fr: 'fr_RW',
};

export function openGraphLocale(language: LanguageCode): string {
  return OG_LOCALES[language] ?? OG_LOCALES.en;
}

export function alternateOpenGraphLocales(language: LanguageCode): string[] {
  return LANGUAGE_CODES.filter((code) => code !== language).map((code) => OG_LOCALES[code]);
}

export function applyDocumentLanguage(language: LanguageCode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = language;
}

export interface SharePayload {
  kind: ShareEntityKind;
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
}

/**
 * Resolves an uploaded resource/profile image into a crisp absolute URL suitable
 * for OpenGraph (og:image) and Twitter Card previews. Falls back to the branded
 * 1200x630 Nsangiza Hub OG card on the public site domain.
 */
export function resolveAbsoluteOgImage(imageUrl?: string, origin?: string): string {
  const baseOrigin = (origin ?? SITE_URL).replace(/\/+$/, '');
  const raw = (imageUrl ?? '').trim();
  if (!raw) return `${baseOrigin}${DEFAULT_OG_IMAGE_PATH}`;
  if (raw.startsWith('data:')) {
    return `${baseOrigin}${DEFAULT_OG_IMAGE_PATH}`;
  }
  if (/^https?:\/\//i.test(raw)) {
    return optimizeCloudinaryUrl(raw, 1200);
  }
  if (raw.startsWith('/')) {
    return `${baseOrigin}${raw}`;
  }
  return `${baseOrigin}/${raw}`;
}

export function buildShareUrl(
  kind: ShareEntityKind,
  id: string,
  origin?: string
): string {
  const baseOrigin = (origin ?? SITE_URL).replace(/\/+$/, '');
  const params = new URLSearchParams();
  params.set(kind, id);
  return `${baseOrigin}/?${params.toString()}`;
}

export function buildSocialShareLinks(url: string, title: string): {
  whatsapp: string;
  twitter: string;
  linkedin: string;
} {
  const text = `${title} — Nsangiza Hub`;
  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  };
}

function setHeadMeta(selector: string, attrName: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function setCanonicalUrl(url: string, robots?: string): void {
  if (typeof document === 'undefined') return;
  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', url);
  if (robots) {
    setHeadMeta('meta[name="robots"]', 'name', 'robots', robots);
  }
}

function setAlternateOpenGraphLocales(language: LanguageCode): void {
  if (typeof document === 'undefined') return;
  document
    .querySelectorAll('meta[property="og:locale:alternate"]')
    .forEach((el) => el.remove());
  for (const locale of alternateOpenGraphLocales(language)) {
    const el = document.createElement('meta');
    el.setAttribute('property', 'og:locale:alternate');
    el.setAttribute('content', locale);
    document.head.appendChild(el);
  }
}

export function applyOgMetaTags(input: {
  title: string;
  description: string;
  imageUrl?: string;
  url: string;
  type?: 'website' | 'article' | 'profile';
  language?: LanguageCode;
  robots?: string;
}): void {
  if (typeof document === 'undefined') return;
  const ogImage = resolveAbsoluteOgImage(input.imageUrl);
  const cleanDesc = (input.description || '').replace(/\s+/g, ' ').trim().slice(0, 200);

  document.title = input.title;
  setHeadMeta('meta[name="description"]', 'name', 'description', cleanDesc);
  setHeadMeta('meta[property="og:type"]', 'property', 'og:type', input.type ?? 'website');
  setHeadMeta('meta[property="og:title"]', 'property', 'og:title', input.title);
  setHeadMeta('meta[property="og:description"]', 'property', 'og:description', cleanDesc);
  setHeadMeta('meta[property="og:url"]', 'property', 'og:url', input.url);
  setHeadMeta('meta[property="og:image"]', 'property', 'og:image', ogImage);
  setHeadMeta('meta[property="og:image:secure_url"]', 'property', 'og:image:secure_url', ogImage);
  setHeadMeta('meta[property="og:image:width"]', 'property', 'og:image:width', '1200');
  setHeadMeta('meta[property="og:image:height"]', 'property', 'og:image:height', '630');
  setHeadMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', input.title);
  setHeadMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
  setHeadMeta('meta[name="twitter:title"]', 'name', 'twitter:title', input.title);
  setHeadMeta('meta[name="twitter:description"]', 'name', 'twitter:description', cleanDesc);
  setHeadMeta('meta[name="twitter:image"]', 'name', 'twitter:image', ogImage);
  setHeadMeta('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', input.title);
  if (input.language) {
    applyDocumentLanguage(input.language);
    setHeadMeta('meta[property="og:locale"]', 'property', 'og:locale', openGraphLocale(input.language));
    setAlternateOpenGraphLocales(input.language);
  }
  setCanonicalUrl(input.url, input.robots);
}

export async function copyShareUrl(url: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      // fall through to textarea fallback
    }
  }
  try {
    const el = document.createElement('textarea');
    el.value = url;
    el.style.position = 'fixed';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    el.remove();
    return ok;
  } catch {
    return false;
  }
}
