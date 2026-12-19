/**
 * Registro canônico das **rotas internas** do portal.
 *
 * É a fonte de verdade usada para validar os links internos do cabeçalho
 * (`src/data/navigation.ts`) e de qualquer estrutura administrativa do CMS
 * (issue #12 — editor de Cabeçalho/Menus). O CMS mantém um **espelho** deste
 * registro para validar no momento da edição; o gate autoritativo é o
 * `npm run check` + testes no PR do site.
 *
 * Convenções (iguais às usadas por `src/data/navigation.ts`):
 *
 * - Todo caminho interno começa com `/` e termina com `/` (exceto a raiz `/`).
 * - Sem domínio, protocolo, query (`?`) ou âncora (`#`) — o validador remove os
 *   sufixos antes de comparar.
 */

/** Rotas **estáticas** (uma página → um caminho público). */
export const STATIC_ROUTES: readonly string[] = [
  '/',
  '/acessibilidade/',
  '/analises/',
  '/apoie/',
  '/classicos/',
  '/cursos/',
  '/estudantes/',
  '/estudantes/faq/',
  '/estudo/',
  '/faq/',
  '/glossario/',
  '/linha-do-tempo/',
  '/manutencao/',
  '/mapa-do-conhecimento/',
  '/offline/',
  '/privacidade/',
  // Feed público (rota de build, não uma página) — link de "Feed RSS" do rodapé (#13).
  '/rss.xml',
  '/sobre/',
  '/textos/',
  '/textos/autores/',
  '/textos/periodos/',
  '/textos/temas/',
  '/trilhas/',
];

/**
 * Prefixos de rotas **dinâmicas** (`[...slug]` / `[slug]`): um caminho é válido
 * quando começa pelo prefixo e tem um slug não vazio, ex.: `/estudo/o-capital/`.
 */
export const DYNAMIC_ROUTE_PREFIXES: readonly string[] = ['/analises/', '/estudo/', '/trilhas/'];

/** Resultado detalhado da validação de um href interno. */
export interface InternalRouteCheck {
  /** `true` quando o caminho aponta para uma rota conhecida do site. */
  valid: boolean;
  /** Caminho normalizado (sem query/âncora, com barra final). */
  normalized: string;
  /** Motivo legível (PT-BR) quando `valid === false`. */
  reason?: string;
}

/**
 * `true` quando o href é um **link externo** (absoluto ou não-interno), que não
 * precisa resolver para uma rota do portal. Espelha o helper homônimo do CMS.
 *
 * @param href Valor cru do href.
 * @returns `true` para `http(s)://`, `mailto:`, `tel:` ou caminhos sem `/` inicial.
 */
export function isExternalHref(href: string): boolean {
  const trimmed = href.trim();
  if (trimmed === '') return false;
  return /^[a-z][a-z0-9+.-]*:/i.test(trimmed) || !trimmed.startsWith('/');
}

/**
 * Remove query (`?…`) e âncora (`#…`) e normaliza a barra final.
 *
 * @param href Caminho cru vindo do editor.
 * @returns O caminho normalizado (`/x/`), ou a string aparada quando inválido.
 * @example
 * ```ts
 * normalizeInternalPath('/sobre?x=1'); // '/sobre/'
 * ```
 */
export function normalizeInternalPath(href: string): string {
  const withoutSuffix = href.split(/[?#]/, 1)[0] ?? '';
  const trimmed = withoutSuffix.trim();
  if (trimmed === '' || trimmed === '/') return '/';
  // Arquivos com extensão (ex.: `/rss.xml`) não recebem barra final.
  const lastSegment = trimmed.split('/').pop() ?? '';
  if (lastSegment.includes('.')) return trimmed;
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

/**
 * Valida um **link interno** (caminho relativo) contra o registro de rotas do
 * site. Links externos (`http(s)://`, `mailto:`) e âncoras puras (`#…`) NÃO são
 * de responsabilidade deste validador — devem ser tratados como externos.
 *
 * @param href Caminho interno a validar.
 * @returns `{ valid, normalized, reason? }`.
 * @example
 * ```ts
 * isInternalRoute('/estudo/o-capital/'); // { valid: true, normalized: '/estudo/o-capital/' }
 * isInternalRoute('/nao-existe/');      // { valid: false, … reason }
 * ```
 */
export function isInternalRoute(href: string): InternalRouteCheck {
  const normalized = normalizeInternalPath(href);

  if (!normalized.startsWith('/')) {
    return {
      valid: false,
      normalized,
      reason: 'Links internos devem começar com "/". Use uma URL absoluta para links externos.',
    };
  }

  if (STATIC_ROUTES.includes(normalized)) {
    return { valid: true, normalized };
  }

  for (const prefix of DYNAMIC_ROUTE_PREFIXES) {
    if (normalized.startsWith(prefix) && normalized.length > prefix.length) {
      return { valid: true, normalized };
    }
  }

  return {
    valid: false,
    normalized,
    reason: `A rota "${normalized}" não corresponde a nenhuma página do portal.`,
  };
}

/**
 * Atalho booleano de {@link isInternalRoute} para uso em condições.
 *
 * @param href Caminho interno a validar.
 * @returns `true` quando o caminho é uma rota interna conhecida.
 */
export function isValidInternalRoute(href: string): boolean {
  return isInternalRoute(href).valid;
}
