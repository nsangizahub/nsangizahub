import type { LanguageCode, PageId } from '../models/nsangizaModels';
import { absoluteSiteUrl, SITE_URL } from './routes';
import { DEFAULT_OG_IMAGE_PATH, resolveAbsoluteOgImage } from './shareLinks';

export type PageSchemaType = 'WebPage' | 'AboutPage' | 'CollectionPage';

export interface PageSeoEntry {
  title: string;
  description: string;
  label: string;
  schemaType: PageSchemaType;
  indexable: boolean;
}

export const PAGE_SEO: Record<PageId, PageSeoEntry> = {
  home: {
    title: 'Nsangiza Hub – Mental Health & Business Care Rwanda',
    description:
      'Connect with verified psychologists and business advisors across all 30 Rwanda districts. Book private sessions, check-ins, and seminars on Nsangiza Hub.',
    label: 'Home',
    schemaType: 'WebPage',
    indexable: true,
  },
  about: {
    title: 'About Nsangiza Hub – Safe Support Across Rwanda',
    description:
      'Learn how Nsangiza Hub combines psychological wellbeing support and business development guidance with separate professional verification across Rwanda.',
    label: 'About Nsangiza Hub',
    schemaType: 'AboutPage',
    indexable: true,
  },
  services: {
    title: 'Services – Psychological & Business Support | Nsangiza Hub',
    description:
      'Explore confidential mental-health consultations, private check-ins, seminars, and practical business advisory services across all 30 districts of Rwanda.',
    label: 'Services',
    schemaType: 'WebPage',
    indexable: true,
  },
  directory: {
    title: 'Find Verified Professionals in Rwanda | Nsangiza Hub',
    description:
      'Browse psychologists, counsellors, and business advisors across Rwanda by district, language, consultation format, and verified category status.',
    label: 'Find a Professional',
    schemaType: 'CollectionPage',
    indexable: true,
  },
  resources: {
    title: 'Resources, Seminars & Books | Nsangiza Hub Rwanda',
    description:
      'Read psycholiteracy guides, explore wellbeing and entrepreneurship books, and register for online and in-person seminars across Rwanda.',
    label: 'Resources',
    schemaType: 'CollectionPage',
    indexable: true,
  },
  workspace: {
    title: 'Workspace | Nsangiza Hub',
    description:
      'Manage your private appointments, check-ins, secure messages, payments, and learning resources inside Nsangiza Hub.',
    label: 'Workspace',
    schemaType: 'WebPage',
    indexable: false,
  },
  privacy: {
    title: 'Privacy Policy | Nsangiza Hub Rwanda',
    description:
      'How Nsangiza Hub protects personal data, private consultation chats, check-ins, GPS preferences, and professional credentials under Rwanda Law N° 058/2021.',
    label: 'Privacy Policy',
    schemaType: 'WebPage',
    indexable: true,
  },
  terms: {
    title: 'Terms & Conditions | Nsangiza Hub Rwanda',
    description:
      'Terms of use covering educational scope, separate professional verification tracks, dual-side payment confirmation, safety standards, and governing law in Rwanda.',
    label: 'Terms & Conditions',
    schemaType: 'WebPage',
    indexable: true,
  },
};

export const INDEXABLE_ROBOTS = 'index, follow, max-image-preview:large';
export const NOINDEX_ROBOTS = 'noindex, nofollow';

export interface PageStructuredDataInput {
  pageId: PageId;
  title: string;
  description: string;
  url: string;
  language?: LanguageCode;
  imageUrl?: string;
}

export interface StructuredDataGraph {
  '@context': 'https://schema.org';
  '@graph': Record<string, unknown>[];
}

export function buildPageStructuredData(
  input: PageStructuredDataInput
): StructuredDataGraph | null {
  const page = PAGE_SEO[input.pageId];
  if (!page?.indexable) return null;

  const imageUrl = resolveAbsoluteOgImage(input.imageUrl ?? DEFAULT_OG_IMAGE_PATH);
  const webPageId = `${input.url}#webpage`;
  const breadcrumbId = `${input.url}#breadcrumb`;
  const homeUrl = absoluteSiteUrl('/');
  const breadcrumbItems: Record<string, unknown>[] = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: homeUrl,
    },
  ];
  if (input.url !== homeUrl) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: page.label,
      item: input.url,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': page.schemaType,
        '@id': webPageId,
        url: input.url,
        name: input.title,
        description: input.description,
        inLanguage: input.language ?? 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#organization` },
        publisher: { '@id': `${SITE_URL}/#organization` },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: imageUrl,
          width: 1200,
          height: 630,
        },
        breadcrumb: { '@id': breadcrumbId },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: breadcrumbItems,
      },
    ],
  };
}

export function applyPageStructuredData(data: StructuredDataGraph | null): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('page-schema');
  if (!data) {
    existing?.remove();
    return;
  }
  let script: HTMLScriptElement;
  if (existing instanceof HTMLScriptElement) {
    script = existing;
  } else {
    existing?.remove();
    script = document.createElement('script');
    script.id = 'page-schema';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
}
