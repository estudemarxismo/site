/**
 * Estrutura do cabeçalho do portal (`SiteHeader`).
 *
 * Consumido por `src/components/SiteHeader.astro`. O arquivo é gerado/atualizado
 * pelo CMS (issue #12 — editor de Cabeçalho/Menus) a partir dos itens do menu
 * `header`; editar à mão é possível, mas o CMS é a fonte da verdade quando o
 * webmaster publica uma alteração estrutural via Pull Request.
 */

export interface NavItem {
  label: string;
  href: string;
  /** Submenu (opcional): itens exibidos ao abrir o item pai. */
  children?: readonly NavItem[];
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
