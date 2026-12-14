export const SITE_ORIGIN = 'https://estudemarxismo.com.br';
export const DEFAULT_OG_IMAGE_PATH = '/og/atlas-dialetico.png';

export interface BreadcrumbItemInput {
  name: string;
  url: string;
}

function toAbsoluteUrl(urlOrPath: string, siteOrigin = SITE_ORIGIN): string {
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  const origin = siteOrigin.replace(/\/$/, '');
  const normalized = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  return `${origin}${normalized}`;
}

export function buildOrganizationReference(siteOrigin = SITE_ORIGIN) {
  return {
    '@type': 'EducationalOrganization',
    name: 'Estude Marxismo',
    url: toAbsoluteUrl('/', siteOrigin),
    sameAs: ['https://github.com/opedropontes/estudemarxismo'],
  };
}

export function buildWebSiteJsonLd(siteOrigin = SITE_ORIGIN) {
  const origin = siteOrigin.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Estude Marxismo',
    alternateName: 'Estude Marxismo — Atlas Dialético',
    url: `${origin}/`,
    inLanguage: 'pt-BR',
    isAccessibleForFree: true,
    license: 'https://creativecommons.org/licenses/by-sa/4.0/',
    publisher: buildOrganizationReference(origin),
  };
}

export function buildBreadcrumbJsonLd(
  items: BreadcrumbItemInput[],
  siteOrigin = SITE_ORIGIN,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.url, siteOrigin),
    })),
  };
}

export interface ArticleOrBookInput {
  title: string;
  description: string;
  url: string;
  authorName: string;
  year?: number | string;
  license?: string;
  keywords?: string[];
  imagePath?: string;
  inLanguage?: string;
}

function resolveLicenseUrl(license?: string): string {
  if (!license) return 'https://creativecommons.org/licenses/by-sa/4.0/';
  if (license.toLowerCase().includes('dominio') || license.toLowerCase().includes('domínio')) {
    return 'https://creativecommons.org/publicdomain/mark/1.0/';
  }
  return 'https://creativecommons.org/licenses/by-sa/4.0/';
}

export function buildBookJsonLd(input: ArticleOrBookInput, siteOrigin = SITE_ORIGIN) {
  const absUrl = toAbsoluteUrl(input.url, siteOrigin);
  return {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: input.title,
    headline: input.title,
    description: input.description,
    url: absUrl,
    mainEntityOfPage: absUrl,
    inLanguage: input.inLanguage ?? 'pt-BR',
    isAccessibleForFree: true,
    license: resolveLicenseUrl(input.license),
    image: toAbsoluteUrl(input.imagePath ?? DEFAULT_OG_IMAGE_PATH, siteOrigin),
    author: {
      '@type': 'Person',
      name: input.authorName,
    },
    publisher: buildOrganizationReference(siteOrigin),
    ...(input.year ? { datePublished: String(input.year) } : {}),
    ...(input.keywords && input.keywords.length > 0 ? { keywords: input.keywords.join(', ') } : {}),
  };
}

export function buildScholarlyArticleJsonLd(
  input: ArticleOrBookInput,
  siteOrigin = SITE_ORIGIN,
) {
  const absUrl = toAbsoluteUrl(input.url, siteOrigin);
  return {
    '@context': 'https://schema.org',
    '@type': 'ScholarlyArticle',
    headline: input.title,
    name: input.title,
    description: input.description,
    url: absUrl,
    mainEntityOfPage: absUrl,
    inLanguage: input.inLanguage ?? 'pt-BR',
    isAccessibleForFree: true,
    license: resolveLicenseUrl(input.license),
    image: toAbsoluteUrl(input.imagePath ?? DEFAULT_OG_IMAGE_PATH, siteOrigin),
    author: {
      '@type': 'Person',
      name: input.authorName,
    },
    publisher: buildOrganizationReference(siteOrigin),
    ...(input.year ? { datePublished: String(input.year) } : {}),
    ...(input.keywords && input.keywords.length > 0 ? { keywords: input.keywords.join(', ') } : {}),
  };
}

export interface CourseJsonLdInput {
  title: string;
  description: string;
  url: string;
  steps: Array<{ name: string; url?: string }>;
  inLanguage?: string;
}

export function buildCourseJsonLd(input: CourseJsonLdInput, siteOrigin = SITE_ORIGIN) {
  const absUrl = toAbsoluteUrl(input.url, siteOrigin);
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: input.title,
    description: input.description,
    url: absUrl,
    inLanguage: input.inLanguage ?? 'pt-BR',
    isAccessibleForFree: true,
    provider: buildOrganizationReference(siteOrigin),
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      courseWorkload: 'PT2H',
    },
    syllabusSections: input.steps.map((step) => ({
      '@type': 'Syllabus',
      name: step.name,
      ...(step.url ? { url: toAbsoluteUrl(step.url, siteOrigin) } : {}),
    })),
  };
}

export interface FaqJsonLdItem {
  question: string;
  answer: string;
}

export function buildFaqPageJsonLd(
  items: FaqJsonLdItem[],
  url: string,
  siteOrigin = SITE_ORIGIN,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    url: toAbsoluteUrl(url, siteOrigin),
    inLanguage: 'pt-BR',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
