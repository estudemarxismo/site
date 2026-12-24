/**
 * Contrato de busca do portal: filtros, adaptador Pagefind, índice de fallback
 * em JSON e normalização de texto em português.
 *
 * O `SearchModal` carrega este módulo sob demanda (`loadSearchEngine`): no build
 * fala com o Pagefind gerado por `pagefind --site dist`; em `astro dev`, quando
 * `/pagefind/pagefind.js` não existe, cai no JSON leve de
 * `/api/search-fallback.json`. A normalização remove acentos e pontuação para
 * que "salario" encontre "salário".
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */

import { READING_TIME_BUCKETS, readingTimeBucket } from './reading';

/**
 * Estado dos filtros do `SearchModal` — uma string por faceta, vazia quando o
 * filtro não está ativo. `readingTime` usa os rótulos de `READING_TIME_BUCKETS`
 * (`≤5` / `5-10` / `>10`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export interface SearchFilters {
  /** Tipo de conteúdo (`Texto`, `Análise`, `Glossário`…). */
  tipo: string;
  /** Categoria principal exibida (ex.: `Economia Política`). */
  categoria: string;
  /** Nível de leitura (`Iniciante`, `Intermediário`, `Avançado`). */
  nivel: string;
  /** Autor principal. */
  autor: string;
  /** Ano de publicação (`pubDate`/`ano`) — filtro Pagefind `year`. */
  year: string;
  /** Faixa de tempo de leitura (`≤5` / `5-10` / `>10`) — filtro Pagefind `reading-time`. */
  readingTime: string;
}

/**
 * Filtros neutros (todas as facetas vazias): estado inicial do `SearchModal` e
 * base para limpar os filtros.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export const EMPTY_SEARCH_FILTERS: SearchFilters = {
  tipo: '',
  categoria: '',
  nivel: '',
  autor: '',
  year: '',
  readingTime: '',
};

/**
 * Valores disponíveis em cada faceta, já na ordem de exibição dos selects:
 * texto em ordem pt-BR, anos do mais recente ao mais antigo e faixas de tempo
 * de leitura na ordem canônica dos buckets.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export interface SearchFilterOptions {
  /** Valores de `tipo` em ordem pt-BR. */
  tipo: string[];
  /** Valores de `categoria` em ordem pt-BR. */
  categoria: string[];
  /** Valores de `nivel` em ordem pt-BR. */
  nivel: string[];
  /** Valores de `autor` em ordem pt-BR. */
  autor: string[];
  /** Anos em ordem decrescente. */
  year: string[];
  /** Faixas de tempo de leitura na ordem de `READING_TIME_BUCKETS`. */
  readingTime: string[];
}

/**
 * Sub-resultado de uma página (âncora `#…` dentro do documento indexado), até 3
 * por resultado, vindos de `sub_results` do Pagefind.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export interface SearchSubResult {
  /** Título da seção/âncora. */
  title: string;
  /** URL do documento com a âncora. */
  url: string;
  /** Trecho com `<mark>…</mark>` (parsear com `parseHighlightedExcerpt`). */
  excerpt: string;
}

/**
 * Resultado exibido no `SearchModal`. `excerpt` e `subResults[].excerpt` vêm
 * com `<mark>…</mark>` do Pagefind/fallback e são convertidos em segmentos por
 * `parseHighlightedExcerpt` — nada de `dangerouslySetInnerHTML`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export interface SearchResultItem {
  /** Identificador único do resultado na resposta. */
  id: string;
  /** Rota interna do conteúdo. */
  url: string;
  /** Título; cai na própria URL quando o índice não traz título. */
  title: string;
  /** Trecho com `<mark>…</mark>` (parsear com `parseHighlightedExcerpt`). */
  excerpt: string;
  /** Tipo de conteúdo (metadado Pagefind). */
  tipo?: string;
  /** Categoria principal (metadado Pagefind). */
  categoria?: string;
  /** Nível de leitura (metadado Pagefind). */
  nivel?: string;
  /** Autor (metadado Pagefind). */
  autor?: string;
  /** Ano (metadado Pagefind). */
  ano?: string;
  /** Tempo de leitura formatado (metadado Pagefind). */
  tempo?: string;
  /** Sub-resultados (âncoras internas do documento). */
  subResults: SearchSubResult[];
}

/**
 * Registro do índice JSON de fallback (`/api/search-fallback.json`), gerado no
 * build a partir das Content Collections para `astro dev` e ambientes sem
 * Pagefind.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export interface FallbackSearchRecord {
  /** Identificador no formato `<tipo>:<slug>`. */
  id: string;
  /** Rota interna do conteúdo. */
  url: string;
  /** Título. */
  title: string;
  /** Resumo; vira o trecho quando o termo buscado não aparece no corpo. */
  summary: string;
  /** Texto integral do conteúdo, base da busca textual. */
  body: string;
  /** Tipo de conteúdo. */
  tipo: string;
  /** Categoria principal. */
  categoria: string;
  /** Nível de leitura. */
  nivel: string;
  /** Autor. */
  autor: string;
  /** Ano de publicação, como string (alimenta o filtro `year`). */
  ano?: string;
  /** Tempo de leitura formatado (ex.: `12 min`). */
  tempo?: string;
  /** Minutos de leitura (base do filtro `reading-time` do fallback). */
  tempoMin?: number;
}

/**
 * Interface comum aos dois backends de busca — Pagefind (`createPagefindAdapter`)
 * e fallback JSON (`loadSearchEngine`); o `kind` informa à UI qual deles está ativo.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export interface SearchEngine {
  /** Origem da busca: `pagefind` (índice do build) ou `fallback` (JSON). */
  kind: 'pagefind' | 'fallback';
  /** Facetas disponíveis, com os valores já ordenados para os selects. */
  getFilterOptions(): Promise<SearchFilterOptions>;
  /** Executa a busca com os filtros ativos; consulta vazia sem filtros devolve `[]`. */
  search(query: string, filters: SearchFilters): Promise<SearchResultItem[]>;
}

/**
 * Pedaço de trecho já decodificado: texto puro e se estava entre `<mark>`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export interface ExcerptSegment {
  /** Texto do segmento, sem HTML e com entidades decodificadas. */
  text: string;
  /** `true` quando o segmento veio de `<mark>…</mark>`. */
  highlighted: boolean;
}

/**
 * Normaliza texto para comparação de busca: decompõe acentos (NFD), remove
 * diacríticos, passa a minúsculas e troca pontuação por espaço. "Salário" e
 * "salario" viram o mesmo termo — a mesma regra vale para a consulta e para o
 * índice.
 *
 * @param text texto cru.
 * @returns texto normalizado (espaços colapsados, aparado).
 * @example
 * normalizePortugueseText('Salário, Preço & História!'); // 'salario preco historia'
 * normalizePortugueseText('Mais-valia');                // 'mais valia'
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export function normalizePortugueseText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

/**
 * Converte com segurança o excerpt com `<mark>...</mark>` emitido pelo Pagefind
 * (ou pelo fallback) em segmentos de texto puros, sem usar `dangerouslySetInnerHTML`.
 *
 * Qualquer outra tag é removida, entidades HTML são decodificadas e segmentos
 * vazios são descartados.
 *
 * @param rawExcerpt trecho com marcação `<mark>` (pode estar vazio).
 * @returns segmentos na ordem do texto; `[]` para entrada vazia.
 * @example
 * parseHighlightedExcerpt('Análise do <mark>fetichismo</mark>.'); // [{ text: 'Análise do ', highlighted: false }, { text: 'fetichismo', highlighted: true }, { text: '.', highlighted: false }]
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export function parseHighlightedExcerpt(rawExcerpt: string): ExcerptSegment[] {
  if (!rawExcerpt) return [];
  const cleaned = rawExcerpt.replace(/<(?!\/?mark\b)[^>]+>/gi, '');
  const segments: ExcerptSegment[] = [];
  const regex = /<mark>([\s\S]*?)<\/mark>/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      const plain = decodeHtmlEntities(cleaned.slice(lastIndex, match.index));
      if (plain) segments.push({ text: plain, highlighted: false });
    }
    const marked = decodeHtmlEntities(match[1]);
    if (marked) segments.push({ text: marked, highlighted: true });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < cleaned.length) {
    const rest = decodeHtmlEntities(cleaned.slice(lastIndex));
    if (rest) segments.push({ text: rest, highlighted: false });
  }

  return segments;
}

/**
 * Conta quantas facetas estão preenchidas; é o número exibido no selo de
 * filtros ativos do `SearchModal`.
 *
 * @param filters estado atual dos filtros.
 * @returns quantidade de campos não vazios (0–6).
 * @example
 * countActiveFilters({ ...EMPTY_SEARCH_FILTERS, year: '1867', readingTime: '≤5' }); // 2
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export function countActiveFilters(filters: SearchFilters): number {
  let count = 0;
  if (filters.tipo) count += 1;
  if (filters.categoria) count += 1;
  if (filters.nivel) count += 1;
  if (filters.autor) count += 1;
  if (filters.year) count += 1;
  if (filters.readingTime) count += 1;
  return count;
}

/**
 * `true` quando há ao menos uma faceta preenchida — evita disparar busca vazia
 * e controla a visibilidade do botão "Limpar".
 *
 * @param filters estado atual dos filtros.
 * @returns `true` se `countActiveFilters(filters) > 0`.
 * @example
 * hasActiveFilters(EMPTY_SEARCH_FILTERS); // false
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export function hasActiveFilters(filters: SearchFilters): boolean {
  return countActiveFilters(filters) > 0;
}

/**
 * Traduz os filtros da UI para o formato do Pagefind (`{ chave: [valor] }`),
 * descartando facetas vazias. A única renomeação é `readingTime` →
 * `reading-time`, o nome do filtro emitido no markup das páginas.
 *
 * @param filters estado atual dos filtros.
 * @returns objeto pronto para `search(query, { filters })`; `{}` sem filtros ativos.
 * @example
 * buildPagefindFilters({ ...EMPTY_SEARCH_FILTERS, year: '1867', readingTime: '≤5' });
 * // { year: ['1867'], 'reading-time': ['≤5'] }
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export function buildPagefindFilters(filters: SearchFilters): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (filters.tipo) out.tipo = [filters.tipo];
  if (filters.categoria) out.categoria = [filters.categoria];
  if (filters.nivel) out.nivel = [filters.nivel];
  if (filters.autor) out.autor = [filters.autor];
  if (filters.year) out.year = [filters.year];
  if (filters.readingTime) out['reading-time'] = [filters.readingTime];
  return out;
}

/** Ordena valores de faixa de tempo de leitura pela ordem canônica dos buckets. */
function compareReadingTimeBuckets(a: string, b: string): number {
  const order = (val: string) => {
    const idx = (READING_TIME_BUCKETS as readonly string[]).indexOf(val);
    return idx === -1 ? READING_TIME_BUCKETS.length : idx;
  };
  return order(a) - order(b);
}

function buildFallbackHighlightedExcerpt(sourceText: string, queryTerms: string[]): string {
  const cleanText = sourceText.replace(/\s+/g, ' ').trim();
  if (!cleanText) return '';
  if (queryTerms.length === 0) {
    return cleanText.length > 180 ? `${cleanText.slice(0, 177).trim()}…` : cleanText;
  }

  const normalizedFull = normalizePortugueseText(cleanText);
  let bestPos = -1;
  for (const term of queryTerms) {
    const idx = normalizedFull.indexOf(term);
    if (idx >= 0 && (bestPos === -1 || idx < bestPos)) {
      bestPos = idx;
    }
  }

  const start = bestPos > 50 ? Math.max(0, bestPos - 50) : 0;
  const end = Math.min(cleanText.length, start + 190);
  let snippet = cleanText.slice(start, end).trim();
  if (start > 0) snippet = `…${snippet}`;
  if (end < cleanText.length) snippet = `${snippet}…`;

  const words = snippet.split(/(\s+)/);
  const highlighted = words.map((token) => {
    const normToken = normalizePortugueseText(token);
    if (!normToken) return token;
    const matched = queryTerms.some((term) => term.length >= 2 && normToken.includes(term));
    return matched ? `<mark>${token}</mark>` : token;
  });

  return highlighted.join('');
}

/**
 * Deriva as facetas disponíveis a partir dos registros do índice de fallback —
 * valores de texto em ordem pt-BR, anos em ordem decrescente e faixas de leitura
 * na ordem de `READING_TIME_BUCKETS`.
 *
 * @param records registros do índice JSON de fallback.
 * @returns as opções de filtro no mesmo formato do adaptador Pagefind.
 * @example
 * extractFilterOptionsFromRecords(records).year; // ['2026', '1867', '1865']
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export function extractFilterOptionsFromRecords(
  records: readonly FallbackSearchRecord[],
): SearchFilterOptions {
  const uniq = (vals: string[]) =>
    [...new Set(vals.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

  const years = [...new Set(records.map((r) => r.ano).filter((v): v is string => Boolean(v)))].sort(
    (a, b) => Number(b) - Number(a),
  );
  const readingTimes = [
    ...new Set(
      records
        .map((r) => (typeof r.tempoMin === 'number' ? readingTimeBucket(r.tempoMin) : ''))
        .filter(Boolean),
    ),
  ].sort(compareReadingTimeBuckets);

  return {
    tipo: uniq(records.map((r) => r.tipo)),
    categoria: uniq(records.map((r) => r.categoria)),
    nivel: uniq(records.map((r) => r.nivel)),
    autor: uniq(records.map((r) => r.autor)),
    year: years,
    readingTime: readingTimes,
  };
}

/**
 * Busca em memória sobre o índice de fallback: casa **todos** os termos da
 * consulta (em título, resumo, corpo ou autor) após normalização, exige que
 * todos os filtros ativos batam exatamente e pontua os acertos (título 6,
 * resumo 3, autor 2, corpo 1). Devolve no máximo 20 resultados, por score ↓ e
 * título pt-BR ↑.
 *
 * @param records registros do índice de fallback.
 * @param query texto digitado (vazio com filtros ativos é válido).
 * @param filters filtros ativos (`EMPTY_SEARCH_FILTERS` para busca textual pura).
 * @returns resultados ordenados, com `excerpt` contendo `<mark>…</mark>`.
 * @example
 * searchFallbackRecords(records, 'salario', EMPTY_SEARCH_FILTERS)[0].url; // '/estudo/o-capital-a-mercadoria/'
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export function searchFallbackRecords(
  records: readonly FallbackSearchRecord[],
  query: string,
  filters: SearchFilters,
): SearchResultItem[] {
  const normQuery = normalizePortugueseText(query);
  const terms = normQuery ? normQuery.split(' ').filter(Boolean) : [];
  if (terms.length === 0 && !hasActiveFilters(filters)) {
    return [];
  }

  const scored: Array<{ score: number; item: SearchResultItem }> = [];

  for (const record of records) {
    if (filters.tipo && record.tipo !== filters.tipo) continue;
    if (filters.categoria && record.categoria !== filters.categoria) continue;
    if (filters.nivel && record.nivel !== filters.nivel) continue;
    if (filters.autor && record.autor !== filters.autor) continue;
    if (filters.year && record.ano !== filters.year) continue;
    if (
      filters.readingTime &&
      (typeof record.tempoMin !== 'number' ||
        readingTimeBucket(record.tempoMin) !== filters.readingTime)
    )
      continue;

    const normTitle = normalizePortugueseText(record.title);
    const normSummary = normalizePortugueseText(record.summary);
    const normBody = normalizePortugueseText(record.body);
    const normAuthor = normalizePortugueseText(record.autor);
    const haystack = `${normTitle} ${normSummary} ${normBody} ${normAuthor}`;

    let score = 1;
    let matchedAll = true;
    for (const term of terms) {
      if (!haystack.includes(term)) {
        matchedAll = false;
        break;
      }
      if (normTitle.includes(term)) score += 6;
      else if (normSummary.includes(term)) score += 3;
      else if (normAuthor.includes(term)) score += 2;
      else score += 1;
    }

    if (!matchedAll) continue;

    const excerptSource = terms.some((t) => normBody.includes(t))
      ? record.body
      : record.summary || record.body;

    scored.push({
      score,
      item: {
        id: record.id,
        url: record.url,
        title: record.title,
        excerpt: buildFallbackHighlightedExcerpt(excerptSource, terms),
        tipo: record.tipo,
        categoria: record.categoria,
        nivel: record.nivel,
        autor: record.autor,
        ano: record.ano,
        tempo: record.tempo,
        subResults: [],
      },
    });
  }

  scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'pt-BR'));
  return scored.slice(0, 20).map((entry) => entry.item);
}

interface PagefindSubResultRaw {
  title?: string;
  url?: string;
  excerpt?: string;
}

interface PagefindResultDataRaw {
  url: string;
  excerpt?: string;
  meta?: Record<string, string>;
  sub_results?: PagefindSubResultRaw[];
}

interface PagefindModule {
  init(): Promise<void>;
  filters(): Promise<Record<string, Record<string, number>>>;
  search(
    query: string | null,
    options?: { filters?: Record<string, string[]> },
  ): Promise<{ results: Array<{ id: string; data: () => Promise<PagefindResultDataRaw> }> }>;
}

function normalizePagefindUrl(rawUrl: string): string {
  const withoutIndex = rawUrl.replace(/index\.html(?=$|#)/, '');
  return withoutIndex.startsWith('/') ? withoutIndex : `/${withoutIndex}`;
}

/**
 * Adaptador do módulo Pagefind (`/pagefind/pagefind.js`) para o contrato
 * `SearchEngine`: consulta `pf.search`/`pf.filters`, hidrata os `data()` dos
 * resultados, normaliza URLs (`index.html` removido, barra inicial garantida),
 * limita a 15 resultados e coleta até 3 sub-resultados por página.
 *
 * @param pf módulo Pagefind já inicializado (`pf.init()` é chamado por `loadSearchEngine`).
 * @returns motor de busca com `kind: 'pagefind'`.
 * @example
 * const engine = createPagefindAdapter(pf);
 * (await engine.search('salario', EMPTY_SEARCH_FILTERS))[0]?.url; // '/estudo/salario-preco-e-lucro/'
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export function createPagefindAdapter(pf: PagefindModule): SearchEngine {
  return {
    kind: 'pagefind',
    async getFilterOptions(): Promise<SearchFilterOptions> {
      const raw = await pf.filters();
      const sortedKeys = (key: string) =>
        Object.keys(raw[key] ?? {}).sort((a, b) => a.localeCompare(b, 'pt-BR'));
      return {
        tipo: sortedKeys('tipo'),
        categoria: sortedKeys('categoria'),
        nivel: sortedKeys('nivel'),
        autor: sortedKeys('autor'),
        year: Object.keys(raw.year ?? {}).sort((a, b) => Number(b) - Number(a)),
        readingTime: Object.keys(raw['reading-time'] ?? {}).sort(compareReadingTimeBuckets),
      };
    },
    async search(query: string, filters: SearchFilters): Promise<SearchResultItem[]> {
      const trimmed = query.trim();
      const pfFilters = buildPagefindFilters(filters);
      if (!trimmed && Object.keys(pfFilters).length === 0) {
        return [];
      }

      const response = await pf.search(
        trimmed ? trimmed : null,
        Object.keys(pfFilters).length > 0 ? { filters: pfFilters } : undefined,
      );

      const top = response.results.slice(0, 15);
      const hydrated = await Promise.all(top.map((r) => r.data()));

      return hydrated.map((data, idx) => {
        const pageUrl = normalizePagefindUrl(data.url);
        const subResults = (data.sub_results ?? [])
          .filter((sub) => sub.url && sub.title && normalizePagefindUrl(sub.url) !== pageUrl)
          .slice(0, 3)
          .map((sub) => ({
            title: sub.title ?? '',
            url: normalizePagefindUrl(sub.url ?? pageUrl),
            excerpt: sub.excerpt ?? '',
          }));

        return {
          id: `${pageUrl}-${idx}`,
          url: pageUrl,
          title: data.meta?.title || pageUrl,
          excerpt: data.excerpt ?? '',
          tipo: data.meta?.tipo,
          categoria: data.meta?.categoria,
          nivel: data.meta?.nivel,
          autor: data.meta?.autor,
          ano: data.meta?.ano,
          tempo: data.meta?.tempo,
          subResults,
        };
      });
    },
  };
}

let cachedEnginePromise: Promise<SearchEngine> | undefined;

/**
 * Carrega o índice Pagefind estritamente sob demanda (zero custo no carregamento inicial).
 * Em `astro dev`, quando `/pagefind/pagefind.js` ainda não existe, recorre automaticamente
 * ao índice JSON leve gerado pelas Content Collections (`/api/search-fallback.json`).
 *
 * O módulo Pagefind é importado dinamicamente e inicializado com `pf.init()`; a
 * promise do motor fica em cache neste módulo — chamadas seguintes reutilizam o
 * mesmo motor.
 *
 * @returns motor `pagefind` ou `fallback`, em cache.
 * @throws `Error('Índice de busca indisponível.')` quando o Pagefind falha e o JSON de fallback responde não-ok.
 * @example
 * const engine = await loadSearchEngine();
 * engine.kind; // 'pagefind' no build; 'fallback' em astro dev
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export async function loadSearchEngine(): Promise<SearchEngine> {
  if (cachedEnginePromise) return cachedEnginePromise;

  cachedEnginePromise = (async () => {
    try {
      const pagefindUrl = '/pagefind/pagefind.js';
      const pf = (await import(/* @vite-ignore */ pagefindUrl)) as PagefindModule;
      await pf.init();
      return createPagefindAdapter(pf);
    } catch {
      const res = await fetch('/api/search-fallback.json');
      if (!res.ok) {
        throw new Error('Índice de busca indisponível.');
      }
      const records = (await res.json()) as FallbackSearchRecord[];
      const options = extractFilterOptionsFromRecords(records);
      return {
        kind: 'fallback',
        async getFilterOptions() {
          return options;
        },
        async search(query: string, filters: SearchFilters) {
          return searchFallbackRecords(records, query, filters);
        },
      };
    }
  })();

  return cachedEnginePromise;
}

/**
 * Zera a promise em cache de `loadSearchEngine`. Existe só para os testes
 * trocarem o backend entre casos — não é chamada pela aplicação.
 *
 * @returns nada (`void`).
 * @example
 * resetCachedSearchEngineForTests(); // a próxima loadSearchEngine() carrega do zero
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca
 */
export function resetCachedSearchEngineForTests(): void {
  cachedEnginePromise = undefined;
}
