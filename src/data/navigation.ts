export interface NavItem {
  label: string;
  href: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Início', href: '/' },
  { label: 'Conteúdos', href: '/textos/' },
  { label: 'Linha do Tempo', href: '/linha-do-tempo/' },
  { label: 'Mapa do Conhecimento', href: '/mapa-do-conhecimento/' },
  { label: 'Sobre', href: '/sobre/' },
] as const;

export const START_CTA: NavItem = { label: 'Por onde começar?', href: '/trilhas/#diagnostico' };

const CONTENT_PREFIXES = [
  '/textos/',
  '/classicos/',
  '/estudo/',
  '/analises/',
  '/trilhas/',
  '/glossario/',
] as const;

export function isCurrent(itemHref: string, pathname: string): boolean {
  if (itemHref === '/') return pathname === '/';
  if (itemHref === '/textos/') {
    return CONTENT_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix));
  }
  return pathname === itemHref || pathname.startsWith(itemHref);
}
