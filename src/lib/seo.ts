/**
 * Construtores de dados estruturados schema.org (JSON-LD) usados no `<head>`
 * pelo `BaseLayout.astro`: Organization, WebSite, BreadcrumbList, Book,
 * ScholarlyArticle, Course e FAQPage.
 *
 * Tudo é síncrono e puro — devolve objetos prontos para `JSON.stringify`, com
 * URLs relativas absolutizadas sobre `SITE_ORIGIN` (ou a origem passada).
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */

/**
 * Origem canônica do portal (`https://estudemarxismo.com.br`), default de todos
 * os construtores JSON-LD. Igual ao `site` de `astro.config.mjs`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const SITE_ORIGIN = 'https://estudemarxismo.com.br';

/**
 * Caminho da imagem OG padrão (`/og/atlas-dialetico.png`), usada como `image`
 * do JSON-LD quando o conteúdo não informa `imagePath`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const DEFAULT_OG_IMAGE_PATH = '/og/atlas-dialetico.png';

/**
 * Item da trilha de navegação (breadcrumb) antes de virar `ListItem` do JSON-LD.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface BreadcrumbItemInput {
  /** Nome exibido na trilha. */
  name: string;
  /** Rota interna (`/glossario/`) ou URL absoluta. */
  url: string;
}

function toAbsoluteUrl(urlOrPath: string, siteOrigin = SITE_ORIGIN): string {
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  const origin = siteOrigin.replace(/\/$/, '');
  const normalized = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  return `${origin}${normalized}`;
}

/**
 * Referência à organização (`EducationalOrganization`) usada como `publisher`
 * (WebSite, Book, ScholarlyArticle) e `provider` (Course).
 *
 * @param siteOrigin origem do site; padrão `SITE_ORIGIN`.
 * @returns nó JSON-LD da organização com `name`, `url` e `sameAs` do repositório.
 * @example
 * buildOrganizationReference()['@type']; // 'EducationalOrganization'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function buildOrganizationReference(siteOrigin = SITE_ORIGIN) {
  return {
    '@type': 'EducationalOrganization',
    name: 'Estude Marxismo',
    url: toAbsoluteUrl('/', siteOrigin),
    sameAs: ['https://github.com/estudemarxismo/site'],
  };
}

/**
 * JSON-LD `WebSite` da home: nome, idioma `pt-BR`, acesso gratuito, licença
 * CC BY-SA 4.0 e publisher.
 *
 * @param siteOrigin origem do site; padrão `SITE_ORIGIN`.
 * @returns objeto JSON-LD `WebSite`.
 * @example
 * buildWebSiteJsonLd().isAccessibleForFree; // true
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * JSON-LD `BreadcrumbList` com `position` iniciando em 1, na ordem recebida
 * (do nível mais geral ao mais específico).
 *
 * @param items itens da trilha.
 * @param siteOrigin origem do site; padrão `SITE_ORIGIN`.
 * @returns objeto JSON-LD `BreadcrumbList`.
 * @example
 * buildBreadcrumbJsonLd([{ name: 'Início', url: '/' }, { name: 'Glossário', url: '/glossario/' }]).itemListElement[1].position; // 2
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * Entrada compartilhada por `Book` (textos clássicos) e `ScholarlyArticle`
 * (análises e guias): título, descrição, rota, autor e metadados opcionais.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface ArticleOrBookInput {
  /** Título do conteúdo. */
  title: string;
  /** Resumo/descrição em texto puro. */
  description: string;
  /** Rota interna (`/estudo/o-capital-a-mercadoria/`) ou URL absoluta. */
  url: string;
  /** Nome do autor exibido no JSON-LD (`Person.name`). */
  authorName: string;
  /** Ano de publicação; emitido como `datePublished` (string) quando presente. */
  year?: number | string;
  /** Licença textual; contém `domínio`/`dominio` → Public Domain Mark, senão CC BY-SA 4.0. */
  license?: string;
  /** Palavras-chave; emitidas como `keywords` separadas por vírgula quando há ao menos uma. */
  keywords?: string[];
  /** Caminho/URL da imagem; padrão `DEFAULT_OG_IMAGE_PATH`. */
  imagePath?: string;
  /** Idioma do conteúdo; padrão `pt-BR`. */
  inLanguage?: string;
}

function resolveLicenseUrl(license?: string): string {
  if (!license) return 'https://creativecommons.org/licenses/by-sa/4.0/';
  if (license.toLowerCase().includes('dominio') || license.toLowerCase().includes('domínio')) {
    return 'https://creativecommons.org/publicdomain/mark/1.0/';
  }
  return 'https://creativecommons.org/licenses/by-sa/4.0/';
}

/**
 * JSON-LD `Book` para textos clássicos: `url`/`mainEntityOfPage` saem
 * absolutizados, `license` vira URL (domínio público ou CC BY-SA 4.0) e
 * `datePublished`/`keywords` só entram quando informados.
 *
 * @param input dados do texto (ver `ArticleOrBookInput`).
 * @param siteOrigin origem do site; padrão `SITE_ORIGIN`.
 * @returns objeto JSON-LD `Book`.
 * @example
 * buildBookJsonLd({ title: 'O Capital — Cap. I', description: 'A mercadoria', url: '/estudo/o-capital-a-mercadoria/', authorName: 'Karl Marx', year: 1867, license: 'Dominio Publico' }).url;
 * // 'https://estudemarxismo.com.br/estudo/o-capital-a-mercadoria/'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * JSON-LD `ScholarlyArticle` para análises e guias — mesmos campos de `Book`,
 * com `@type: ScholarlyArticle`.
 *
 * @param input dados da análise (ver `ArticleOrBookInput`).
 * @param siteOrigin origem do site; padrão `SITE_ORIGIN`.
 * @returns objeto JSON-LD `ScholarlyArticle`.
 * @example
 * buildScholarlyArticleJsonLd({ title: 'Como ler O Capital', description: 'Guia de estudo', url: '/analises/como-ler-o-capital/', authorName: 'Estude Marxismo', year: 2026 }).isAccessibleForFree; // true
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * Entrada de `buildCourseJsonLd`: uma trilha de estudo e suas etapas.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface CourseJsonLdInput {
  /** Título da trilha. */
  title: string;
  /** Descrição da trilha. */
  description: string;
  /** Rota interna da trilha (`/trilhas/primeiros-passos/`). */
  url: string;
  /** Etapas da trilha: viram `syllabusSections`, com `url` absoluto opcional. */
  steps: Array<{ name: string; url?: string }>;
  /** Idioma do conteúdo; padrão `pt-BR`. */
  inLanguage?: string;
}

/**
 * JSON-LD `Course` para trilhas de estudo: `CourseInstance` online com carga
 * `PT2H` e uma `Syllabus` por etapa, na ordem recebida.
 *
 * @param input dados da trilha (ver `CourseJsonLdInput`).
 * @param siteOrigin origem do site; padrão `SITE_ORIGIN`.
 * @returns objeto JSON-LD `Course`.
 * @example
 * buildCourseJsonLd({ title: 'Primeiros Passos', description: 'Introdução ao marxismo', url: '/trilhas/primeiros-passos/', steps: [{ name: 'Etapa 1', url: '/estudo/teses-sobre-feuerbach/' }] }).syllabusSections.length; // 1
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * Pergunta e resposta da FAQ convertidas em `Question`/`Answer` por
 * `buildFaqPageJsonLd`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface FaqJsonLdItem {
  /** Pergunta exibida. */
  question: string;
  /** Resposta em texto puro. */
  answer: string;
}

/**
 * JSON-LD `FAQPage` da página de perguntas frequentes: cada item vira uma
 * `Question` com `acceptedAnswer`.
 *
 * @param items perguntas e respostas na ordem de exibição.
 * @param url rota da página de FAQ (ex.: `/estudantes/faq/`).
 * @param siteOrigin origem do site; padrão `SITE_ORIGIN`.
 * @returns objeto JSON-LD `FAQPage`.
 * @example
 * buildFaqPageJsonLd([{ question: 'Por onde começar?', answer: 'Pela trilha Primeiros Passos.' }], '/estudantes/faq/').mainEntity.length; // 1
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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
