import fs from 'node:fs';
import path from 'node:path';
import { env } from './config/env.js';
import { EducationalResource, Book, Seminar } from './models/Content.js';
import { Professional } from './models/Professional.js';

export type SeoSchemaType = 'WebPage' | 'AboutPage' | 'CollectionPage';

export interface SeoPageSchema {
  type: SeoSchemaType;
  label: string;
}

export interface SeoPayload {
  title: string;
  description: string;
  url: string;
  imageUrl: string;
  type?: 'website' | 'article' | 'profile';
  robots?: string;
  page?: SeoPageSchema;
}

interface PageSeoEntry {
  title: string;
  description: string;
  label: string;
  schemaType: SeoSchemaType;
  indexable: boolean;
}

const DEFAULT_TITLE = 'Nsangiza Hub – Mental Health & Business Care Rwanda';
const DEFAULT_DESCRIPTION =
  'Connect with verified psychologists and business advisors across all 30 Rwanda districts. Book private sessions, check-ins, and seminars on Nsangiza Hub.';

const PAGE_SEO: Record<string, PageSeoEntry> = {
  '/': {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    label: 'Home',
    schemaType: 'WebPage',
    indexable: true,
  },
  '/about': {
    title: 'About Nsangiza Hub – Safe Support Across Rwanda',
    description:
      'Learn how Nsangiza Hub combines psychological wellbeing support and business development guidance with separate professional verification across Rwanda.',
    label: 'About Nsangiza Hub',
    schemaType: 'AboutPage',
    indexable: true,
  },
  '/services': {
    title: 'Services – Psychological & Business Support | Nsangiza Hub',
    description:
      'Explore confidential mental-health consultations, private check-ins, seminars, and practical business advisory services across all 30 districts of Rwanda.',
    label: 'Services',
    schemaType: 'WebPage',
    indexable: true,
  },
  '/directory': {
    title: 'Find Verified Professionals in Rwanda | Nsangiza Hub',
    description:
      'Browse psychologists, counsellors, and business advisors across Rwanda by district, language, consultation format, and verified category status.',
    label: 'Find a Professional',
    schemaType: 'CollectionPage',
    indexable: true,
  },
  '/resources': {
    title: 'Resources, Seminars & Books | Nsangiza Hub Rwanda',
    description:
      'Read psycholiteracy guides, explore wellbeing and entrepreneurship books, and register for online and in-person seminars across Rwanda.',
    label: 'Resources',
    schemaType: 'CollectionPage',
    indexable: true,
  },
  '/privacy': {
    title: 'Privacy Policy | Nsangiza Hub Rwanda',
    description:
      'How Nsangiza Hub protects personal data, private consultation chats, check-ins, GPS preferences, and professional credentials under Rwanda Law N° 058/2021.',
    label: 'Privacy Policy',
    schemaType: 'WebPage',
    indexable: true,
  },
  '/terms': {
    title: 'Terms & Conditions | Nsangiza Hub Rwanda',
    description:
      'Terms of use covering educational scope, separate professional verification tracks, dual-side payment confirmation, safety standards, and governing law in Rwanda.',
    label: 'Terms & Conditions',
    schemaType: 'WebPage',
    indexable: true,
  },
  '/workspace': {
    title: 'Workspace | Nsangiza Hub',
    description:
      'Manage your private appointments, check-ins, secure messages, payments, and learning resources inside Nsangiza Hub.',
    label: 'Workspace',
    schemaType: 'WebPage',
    indexable: false,
  },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function resolveAbsoluteImage(imageUrl?: string): string {
  const fallback = `${env.siteUrl}/og-image.jpg`;
  const raw = (imageUrl ?? '').trim();
  if (!raw) return fallback;
  if (raw.startsWith('data:')) return fallback;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('/')) return `${env.siteUrl}${raw}`;
  return `${env.siteUrl}/${raw}`;
}

export async function buildSeoForRequest(pathname: string, query: URLSearchParams): Promise<SeoPayload> {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const pageEntry = PAGE_SEO[cleanPath];
  const base = pageEntry ?? PAGE_SEO['/'];
  const robots = cleanPath === '/workspace' ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';

  const entityHandlers: [string, () => Promise<SeoPayload | null>][] = [
    [
      'resource',
      async () => {
        const id = query.get('resource');
        if (!id) return null;
        const doc = await EducationalResource.findOne({ id }).lean();
        if (!doc) return null;
        return {
          title: `${doc.title} | Nsangiza Hub`,
          description: doc.excerpt || base.description,
          url: `${env.siteUrl}/?resource=${encodeURIComponent(id)}`,
          imageUrl: resolveAbsoluteImage(doc.imageUrl),
          type: 'article',
          robots,
        };
      },
    ],
    [
      'seminar',
      async () => {
        const id = query.get('seminar');
        if (!id) return null;
        const doc = await Seminar.findOne({ id }).lean();
        if (!doc) return null;
        return {
          title: `${doc.title} | Nsangiza Hub Seminar`,
          description: doc.description || base.description,
          url: `${env.siteUrl}/?seminar=${encodeURIComponent(id)}`,
          imageUrl: `${env.siteUrl}/og-image.jpg`,
          type: 'website',
          robots,
        };
      },
    ],
    [
      'book',
      async () => {
        const id = query.get('book');
        if (!id) return null;
        const doc = await Book.findOne({ id }).lean();
        if (!doc) return null;
        return {
          title: `${doc.title} | Nsangiza Hub`,
          description: doc.summary || base.description,
          url: `${env.siteUrl}/?book=${encodeURIComponent(id)}`,
          imageUrl: resolveAbsoluteImage(doc.imageUrl),
          type: 'website',
          robots,
        };
      },
    ],
    [
      'pro',
      async () => {
        const id = query.get('pro');
        if (!id) return null;
        const doc = await Professional.findOne({ id, active: { $ne: false } }).lean();
        if (!doc) return null;
        return {
          title: `${doc.name} — ${doc.providerType} | Nsangiza Hub`,
          description: doc.biography || base.description,
          url: `${env.siteUrl}/?pro=${encodeURIComponent(id)}`,
          imageUrl: resolveAbsoluteImage(doc.imageUrl),
          type: 'profile',
          robots,
        };
      },
    ],
  ];

  for (const [param, handler] of entityHandlers) {
    if (query.get(param)) {
      try {
        const payload = await handler();
        if (payload) return payload;
      } catch {
        // fall back to page SEO
      }
    }
  }

  return {
    title: base.title,
    description: base.description,
    url: `${env.siteUrl}${cleanPath === '/' ? '/' : cleanPath}`,
    imageUrl: `${env.siteUrl}/og-image.jpg`,
    type: 'website',
    robots,
    page:
      pageEntry?.indexable === true
        ? { type: pageEntry.schemaType, label: pageEntry.label }
        : undefined,
  };
}

function replaceMeta(html: string, attr: 'name' | 'property', key: string, content: string): string {
  const tag = `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`;
  const regex = new RegExp(`<meta\\s+${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`, 'i');
  if (regex.test(html)) return html.replace(regex, tag);
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

function buildStructuredDataForSeo(seo: SeoPayload): Record<string, unknown> | null {
  if (!seo.page) return null;
  const homeUrl = `${env.siteUrl}/`;
  const webPageId = `${seo.url}#webpage`;
  const breadcrumbId = `${seo.url}#breadcrumb`;
  const itemListElement: Record<string, unknown>[] = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: homeUrl,
    },
  ];
  if (seo.url !== homeUrl) {
    itemListElement.push({
      '@type': 'ListItem',
      position: 2,
      name: seo.page.label,
      item: seo.url,
    });
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': seo.page.type,
        '@id': webPageId,
        url: seo.url,
        name: seo.title,
        description: seo.description,
        inLanguage: 'en',
        isPartOf: { '@id': `${env.siteUrl}/#website` },
        about: { '@id': `${env.siteUrl}/#organization` },
        publisher: { '@id': `${env.siteUrl}/#organization` },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: seo.imageUrl,
          width: 1200,
          height: 630,
        },
        breadcrumb: { '@id': breadcrumbId },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement,
      },
    ],
  };
}

export function injectSeoIntoHtml(html: string, seo: SeoPayload): string {
  let out = html;
  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(seo.title)}</title>`);
  out = replaceMeta(out, 'name', 'description', seo.description);
  out = replaceMeta(out, 'name', 'robots', seo.robots ?? 'index, follow, max-image-preview:large');
  out = replaceMeta(out, 'property', 'og:type', seo.type ?? 'website');
  out = replaceMeta(out, 'property', 'og:title', seo.title);
  out = replaceMeta(out, 'property', 'og:description', seo.description);
  out = replaceMeta(out, 'property', 'og:url', seo.url);
  out = replaceMeta(out, 'property', 'og:image', seo.imageUrl);
  out = replaceMeta(out, 'property', 'og:image:secure_url', seo.imageUrl);
  out = replaceMeta(out, 'property', 'og:image:alt', seo.title);
  out = replaceMeta(out, 'name', 'twitter:card', 'summary_large_image');
  out = replaceMeta(out, 'name', 'twitter:title', seo.title);
  out = replaceMeta(out, 'name', 'twitter:description', seo.description);
  out = replaceMeta(out, 'name', 'twitter:image', seo.imageUrl);
  out = replaceMeta(out, 'name', 'twitter:image:alt', seo.title);

  const canonicalTag = `<link rel="canonical" href="${escapeHtml(seo.url)}" />`;
  const canonicalRegex = /<link\s+rel="canonical"[^>]*>/i;
  if (canonicalRegex.test(out)) out = out.replace(canonicalRegex, canonicalTag);
  else out = out.replace('</head>', `    ${canonicalTag}\n  </head>`);

  const structuredData = buildStructuredDataForSeo(seo);
  const pageSchemaRegex =
    /<script\b[^>]*\bid=["']page-schema["'][^>]*>[\s\S]*?<\/script>\s*/i;
  if (structuredData) {
    const json = JSON.stringify(structuredData).replace(/</g, '\\u003c');
    const pageSchemaTag = `<script id="page-schema" type="application/ld+json">${json}</script>\n`;
    if (pageSchemaRegex.test(out)) out = out.replace(pageSchemaRegex, pageSchemaTag);
    else out = out.replace('</head>', `    ${pageSchemaTag}  </head>`);
  } else {
    out = out.replace(pageSchemaRegex, '');
  }
  return out;
}

export function readClientHtml(clientDist: string): string | null {
  try {
    const file = path.join(clientDist, 'index.html');
    if (!fs.existsSync(file)) return null;
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

export async function buildSitemapXml(): Promise<string> {
  const base = env.siteUrl;
  const today = new Date().toISOString().slice(0, 10);
  const pages: { path: string; changefreq: string; priority: string }[] = [
    { path: '/', changefreq: 'weekly', priority: '1.0' },
    { path: '/about', changefreq: 'monthly', priority: '0.8' },
    { path: '/services', changefreq: 'weekly', priority: '0.9' },
    { path: '/directory', changefreq: 'daily', priority: '0.9' },
    { path: '/resources', changefreq: 'weekly', priority: '0.8' },
    { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
    { path: '/terms', changefreq: 'yearly', priority: '0.3' },
  ];

  const [resources, books, seminars, professionals] = await Promise.all([
    EducationalResource.find().select('id').lean(),
    Book.find().select('id').lean(),
    Seminar.find().select('id').lean(),
    Professional.find({ active: { $ne: false } }).select('id').lean(),
  ]);

  const entityUrl = (param: string, id: string) =>
    `${base}/?${param}=${encodeURIComponent(id)}`;

  const urls = [
    ...pages.map(
      (page) =>
        `  <url>\n    <loc>${base}${page.path}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority}</priority>\n  </url>`
    ),
    ...resources.map(
      (item) =>
        `  <url>\n    <loc>${escapeHtml(entityUrl('resource', item.id))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`
    ),
    ...books.map(
      (item) =>
        `  <url>\n    <loc>${escapeHtml(entityUrl('book', item.id))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`
    ),
    ...seminars.map(
      (item) =>
        `  <url>\n    <loc>${escapeHtml(entityUrl('seminar', item.id))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.6</priority>\n  </url>`
    ),
    ...professionals.map(
      (item) =>
        `  <url>\n    <loc>${escapeHtml(entityUrl('pro', item.id))}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`
    ),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}
