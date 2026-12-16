import { READING_TIME_BUCKETS, readingTimeBucket } from './reading';

export interface SearchFilters {
  tipo: string;
  categoria: string;
  nivel: string;
  autor: string;
  /** Ano de publicação (`pubDate`/`ano`) — filtro Pagefind `year`. */
  year: string;
  /** Faixa de tempo de leitura (`≤5` / `5-10` / `>10`) — filtro Pagefind `reading-time`. */
  readingTime: string;
}

export const EMPTY_SEARCH_FILTERS: SearchFilters = {
  tipo: '',
  categoria: '',
  nivel: '',
  autor: '',
  year: '',
  readingTime: '',
};

export interface SearchFilterOptions {
  tipo: string[];
  categoria: string[];
  nivel: string[];
  autor: string[];
  year: string[];
  readingTime: string[];
}

export interface SearchSubResult {
  title: string;
  url: string;
  excerpt: string;
}

export interface SearchResultItem {
  id: string;
  url: string;
  title: string;
  excerpt: string;
  tipo?: string;
  categoria?: string;
  nivel?: string;
  autor?: string;
  ano?: string;
  tempo?: string;
  subResults: SearchSubResult[];
}

export interface FallbackSearchRecord {
  id: string;
  url: string;
  title: string;
  summary: string;
  body: string;
  tipo: string;
  categoria: string;
  nivel: string;
  autor: string;
  ano?: string;
  tempo?: string;
  /** Minutos de leitura (base do filtro `reading-time` do fallback). */
  tempoMin?: number;
}

export interface SearchEngine {
  kind: 'pagefind' | 'fallback';
  getFilterOptions(): Promise<SearchFilterOptions>;
  search(query: string, filters: SearchFilters): Promise<SearchResultItem[]>;
}

export interface ExcerptSegment {
  text: string;
  highlighted: boolean;
}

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

export function hasActiveFilters(filters: SearchFilters): boolean {
  return countActiveFilters(filters) > 0;
}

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

export function resetCachedSearchEngineForTests(): void {
  cachedEnginePromise = undefined;
}
