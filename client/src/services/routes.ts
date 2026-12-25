import type { PageId } from '../models/nsangizaModels';

function readEnv(key: string): string {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return (env?.[key] ?? '').trim();
  } catch {
    return '';
  }
}

export const SITE_URL = (readEnv('VITE_SITE_URL') || 'https://www.nsangizahub.rw').replace(
  /\/+$/,
  ''
);

export const PAGE_PATHS: Record<PageId, string> = {
  home: '/',
  about: '/about',
  services: '/services',
  directory: '/directory',
  resources: '/resources',
  privacy: '/privacy',
  terms: '/terms',
  workspace: '/workspace',
};

const PATH_TO_PAGE: Record<string, PageId> = Object.entries(PAGE_PATHS).reduce(
  (acc, [page, path]) => {
    acc[path] = page as PageId;
    return acc;
  },
  {} as Record<string, PageId>
);

export function pageFromPathname(pathname: string): PageId {
  const clean = `/${(pathname || '/').split('?')[0].replace(/^\/+|\/+$/g, '')}`;
  if (PATH_TO_PAGE[clean]) return PATH_TO_PAGE[clean];
  if (clean === '/index.html') return 'home';
  return 'home';
}

export function pathForPage(page: PageId): string {
  return PAGE_PATHS[page] ?? '/';
}

export function absoluteSiteUrl(path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${clean === '/' ? '/' : clean}`;
}
