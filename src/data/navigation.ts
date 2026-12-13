export interface NavItem {
  label: string;
  href: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Início', href: '/' },
  { label: 'Trilhas', href: '/trilhas/' },
  { label: 'Mapa do Conhecimento', href: '/mapa-do-conhecimento/' },
  { label: 'Linha do Tempo', href: '/linha-do-tempo/' },
  { label: 'Sobre', href: '/sobre/' },
] as const;

export const START_CTA: NavItem = { label: 'Por onde começar?', href: '/trilhas/#diagnostico' };

export function isCurrent(itemHref: string, pathname: string): boolean {
  if (itemHref === '/') return pathname === '/';
  return pathname === itemHref || pathname.startsWith(itemHref);
}
