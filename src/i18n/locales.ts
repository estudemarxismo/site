export const DEFAULT_LOCALE = 'pt-br' as const;
export const SUPPORTED_LOCALES = ['pt-br', 'es', 'en'] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export interface LocaleMeta {
  code: SupportedLocale;
  htmlLang: string;
  hreflang: string;
  ogLocale: string;
  label: string;
  nativeLabel: string;
  prefix: string;
}

export const LOCALE_META: Record<SupportedLocale, LocaleMeta> = {
  'pt-br': {
    code: 'pt-br',
    htmlLang: 'pt-BR',
    hreflang: 'pt-BR',
    ogLocale: 'pt_BR',
    label: 'Português (Brasil)',
    nativeLabel: 'Português',
    prefix: '',
  },
  es: {
    code: 'es',
    htmlLang: 'es',
    hreflang: 'es',
    ogLocale: 'es_ES',
    label: 'Español',
    nativeLabel: 'Español',
    prefix: '/es',
  },
  en: {
    code: 'en',
    htmlLang: 'en',
    hreflang: 'en',
    ogLocale: 'en_US',
    label: 'English',
    nativeLabel: 'English',
    prefix: '/en',
  },
};

export function normalizePathname(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0] || '/';
  if (clean === '/') return '/';
  return clean.endsWith('/') ? clean : `${clean}/`;
}

export function getLocaleFromPath(pathname: string): SupportedLocale {
  const normalized = normalizePathname(pathname);
  if (normalized === '/es/' || normalized.startsWith('/es/')) return 'es';
  if (normalized === '/en/' || normalized.startsWith('/en/')) return 'en';
  return DEFAULT_LOCALE;
}

export function stripLocalePrefix(pathname: string): string {
  const normalized = normalizePathname(pathname);
  for (const locale of SUPPORTED_LOCALES) {
    const prefix = LOCALE_META[locale].prefix;
    if (!prefix) continue;
    if (normalized === `${prefix}/`) return '/';
    if (normalized.startsWith(`${prefix}/`)) {
      return normalized.slice(prefix.length);
    }
  }
  return normalized;
}

export function getLocalizedPath(pathname: string, locale: SupportedLocale): string {
  const basePath = stripLocalePrefix(pathname);
  const prefix = LOCALE_META[locale].prefix;
  if (!prefix) return basePath;
  return basePath === '/' ? `${prefix}/` : `${prefix}${basePath}`;
}

export interface AlternateLink {
  hreflang: string;
  href: string;
}

/**
 * Gera URLs canônicas e links hreflang com fallback seguro para o idioma padrão (PT-BR)
 * quando rotas traduzidas em /es/ ou /en/ ainda não estiverem publicadas.
 */
export function buildCanonicalAndAlternates(
  siteOrigin: string,
  pathname: string,
  availableLocales: readonly SupportedLocale[] = [DEFAULT_LOCALE],
): {
  locale: SupportedLocale;
  canonicalUrl: string;
  alternates: AlternateLink[];
} {
  const origin = siteOrigin.replace(/\/$/, '');
  const locale = getLocaleFromPath(pathname);
  const basePath = stripLocalePrefix(pathname);
  const canonicalPath = getLocalizedPath(basePath, locale);
  const canonicalUrl = `${origin}${canonicalPath}`;
  const defaultUrl = `${origin}${getLocalizedPath(basePath, DEFAULT_LOCALE)}`;

  const uniqueLocales = Array.from(new Set<SupportedLocale>([DEFAULT_LOCALE, ...availableLocales]));
  const alternates: AlternateLink[] = uniqueLocales.map((loc) => ({
    hreflang: LOCALE_META[loc].hreflang,
    href: `${origin}${getLocalizedPath(basePath, loc)}`,
  }));

  alternates.push({
    hreflang: 'x-default',
    href: defaultUrl,
  });

  return {
    locale,
    canonicalUrl,
    alternates,
  };
}
