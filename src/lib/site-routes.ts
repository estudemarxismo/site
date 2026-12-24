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
 *
 * O arquivo também carrega a **allowlist de esquema** dos hrefs da estrutura
 * (`classifyHref`/`isAllowedHref`, espelho do CMS). São duas camadas distintas:
 * a allowlist diz **que forma** um destino pode ter (`https://`, `http://`,
 * `mailto:`, `tel:`, `/…`, `#…`); o registro de rotas diz **para onde** um
 * caminho interno pode apontar. Os módulos `src/data/{navigation,footer,faq}.ts`
 * são renderizados crus em `<a href={…}>` — `tests/unit/href-allowlist.test.ts`
 * trava a allowlist no `npm test`, então um href perigoso não chega ao deploy.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */

/**
 * Rotas **estáticas** do portal (uma página → um caminho público), na forma
 * canônica com barra final — exceto `/rss.xml`, rota de build que não recebe
 * barra. Fonte de verdade para validar os links internos do cabeçalho, do
 * rodapé e da FAQ.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const DYNAMIC_ROUTE_PREFIXES: readonly string[] = ['/analises/', '/estudo/', '/trilhas/'];

/**
 * Classe de destino de um href aceito pela allowlist do portal.
 *
 * - `internal`: caminho do portal (`/…`) — ainda precisa resolver para uma rota
 *   conhecida ({@link isInternalRoute});
 * - `anchor`: âncora na própria página (`#…`);
 * - `external`: absoluta com esquema permitido (`https:`, `http:`, `mailto:`, `tel:`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type HrefTarget = 'internal' | 'anchor' | 'external';

/**
 * Instrução única (PT-BR) da allowlist de hrefs — a mesma mensagem usada pelo
 * CMS na borda (`VALIDATION_ERROR`) e nos serializadores, para não divergirem.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const HREF_POLICY_MESSAGE =
  'Use https://, http://, mailto:, tel:, um caminho interno iniciado por / ou uma âncora iniciada por #.';

/**
 * Esquemas absolutos aceitos: `http(s)://<host>` (host obrigatório), `mailto:` e
 * `tel:` com destino não vazio. Qualquer outro esquema (`javascript:`, `data:`,
 * `vbscript:`, `file:`, `blob:`…) é recusado.
 */
const ALLOWED_ABSOLUTE_HREF = /^(?:https?:\/\/[^/?#]+|(?:mailto|tel):[^?]+)/i;

/**
 * `true` quando a string tem caractere de controle C0/DEL — o parser de URL do
 * browser descarta TAB/CR/LF, então `java\tscript:` chegaria ao atributo como
 * `javascript:` (bypass clássico de allowlist por regex).
 *
 * @param value Valor cru a inspecionar.
 * @returns `true` se houver caractere de controle (código abaixo de 0x20) ou DEL (0x7f).
 * @example
 * ```ts
 * hasControlChar('java\tscript:alert(1)'); // true
 * hasControlChar('/sobre/');               // false
 * ```
 */
function hasControlChar(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

/**
 * Classifica um href contra a **allowlist de esquema** do portal.
 *
 * Espelho exato de `classifyHref` do CMS (`apps/api/src/services/site-routes.ts`):
 * é a segunda camada de defesa dos destinos de `src/data/{navigation,footer,faq}.ts`,
 * que o `SiteHeader`/`SiteFooter`/FAQ renderizam crus em `<a href={…}>`.
 *
 * O parser de URL do browser descarta TAB/CR/LF dentro do atributo e
 * percent-encoda espaço — `java\tscript:` viraria `javascript:` —, então
 * qualquer espaço ou caractere de controle já é motivo de recusa. URL
 * protocol-relative (`//host`) também é recusada: é host externo disfarçado de
 * caminho interno.
 *
 * @param href Valor cru do href.
 * @returns A classe do destino, ou `null` quando o href está fora da allowlist
 * (inclusive vazio, `#` sozinho e absoluta sem destino).
 * @example
 * classifyHref('https://www.marxists.org/'); // 'external'
 * classifyHref('/sobre/');                  // 'internal'
 * classifyHref('javascript:alert(1)');      // null
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function classifyHref(href: string): HrefTarget | null {
  const trimmed = href.trim();
  if (trimmed === '') return null;
  // Espaço cru (deve vir %20) ou controle (descartado pelo parser de URL): recusa.
  if (/\s/.test(trimmed) || hasControlChar(trimmed)) return null;
  if (trimmed.startsWith('#')) return trimmed.length > 1 ? 'anchor' : null;
  if (trimmed.startsWith('//')) return null;
  if (trimmed.startsWith('/')) return 'internal';
  if (ALLOWED_ABSOLUTE_HREF.test(trimmed)) return 'external';
  return null;
}

/**
 * `true` quando o href está **dentro** da allowlist de esquema do portal.
 *
 * Caminho interno ainda precisa passar por {@link isInternalRoute} para resolver
 * a uma rota; href vazio conta como "sem destino" (fora da allowlist) — quem
 * trata campo opcional deve checar o vazio antes.
 *
 * @param href Valor cru do href.
 * @returns `true` para `https://`, `http://`, `mailto:`, `tel:`, `/…` e `#…`.
 * @example
 * isAllowedHref('mailto:contato@estudemarxismo.com.br'); // true
 * isAllowedHref('data:text/html,<script>alert(1)</script>'); // false
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function isAllowedHref(href: string): boolean {
  return classifyHref(href) !== null;
}

/**
 * Valor de `rel` para um link cujo destino é **externo** (`https://`, `http://`,
 * `mailto:`, `tel:`): `'noopener noreferrer'`.
 *
 * Helper de apresentação (site-only — o CMS não renderiza HTML): mantém a
 * política de hrefs num único lugar, em vez de espalhar `classifyHref(…) ===
 * 'external'` por cada componente que renderiza dados do CMS. `noreferrer`
 * também omite o cabeçalho `Referer` na navegação, coerente com o aviso de
 * privacidade do rodapé. Destinos internos, âncoras e hrefs fora da allowlist
 * devolvem `undefined` (o Astro omite o atributo).
 *
 * @param href Valor cru do href.
 * @returns `'noopener noreferrer'` para links externos; `undefined` nos demais.
 * @example
 * externalLinkRel('https://www.marxists.org/'); // 'noopener noreferrer'
 * externalLinkRel('/sobre/');                   // undefined
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function externalLinkRel(href: string): 'noopener noreferrer' | undefined {
  return classifyHref(href) === 'external' ? 'noopener noreferrer' : undefined;
}

/**
 * Resultado detalhado da validação de um href interno.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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
 * precisa resolver para uma rota do portal.
 *
 * **Permissivo de propósito:** qualquer `esquema:` ou caminho sem `/` inicial
 * conta como externo (por isso `javascript:` também "passa"). É usado apenas
 * pelos testes de dados para pular a validação de rota — para decidir se um
 * destino é seguro use {@link isAllowedHref}/{@link classifyHref}.
 *
 * @param href Valor cru do href.
 * @returns `true` para `http(s)://`, `mailto:`, `tel:` ou caminhos sem `/` inicial.
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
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
 * normalizeInternalPath('/sobre?x=1'); // '/sobre/'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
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
 * isInternalRoute('/estudo/o-capital/'); // { valid: true, normalized: '/estudo/o-capital/' }
 * isInternalRoute('/nao-existe/');      // { valid: false, … reason }
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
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
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function isValidInternalRoute(href: string): boolean {
  return isInternalRoute(href).valid;
}
