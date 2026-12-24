/**
 * Cálculos puros da folha de leitura: progresso percentual pelo scroll, régua
 * cronológica 1848–2026, citação ABNT NBR 6023, âncora de seção e faixas
 * (`buckets`) de tempo de leitura usadas como filtro Pagefind.
 *
 * Sem dependências (client-safe): consumido por `ChronoRuler`,
 * `StudyProgressTracker`, `ReadingActions` e pelo índice de busca.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */

/**
 * Metadados da obra usados por `formatAbntCitation` para montar a referência
 * ABNT NBR 6023.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface AbntMetadata {
  /** Autor(es) no formato de exibição; aceita `;` ou ` e ` entre múltiplos nomes. */
  author: string;
  /** Título completo da obra. */
  title: string;
  /** Ano de publicação. */
  year: number;
  /** Tradutor(es); quando presente, gera "Tradução de …". */
  translator?: string;
  /** URL da obra (Disponível em). */
  url: string;
  /** Data de acesso para "Acesso em:"; default é o momento da chamada. */
  accessDate?: Date;
}

/**
 * Heading de seção usado pelo sumário lateral (`SectionMinimap`) e pela cópia de
 * âncora.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface ReadingHeading {
  /** `id` do heading no HTML (âncora da seção). */
  id: string;
  /** Texto exibido do heading. */
  text: string;
  /** Nível do heading: `2` (h2) ou `3` (h3). */
  depth: 2 | 3;
}

/**
 * Ano mínimo da régua cronológica (`1848`); anos menores ou iguais ficam em 0%.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const CHRONO_MIN_YEAR = 1848;

/**
 * Ano máximo da régua cronológica (`2026`); anos maiores ou iguais ficam em 100%.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const CHRONO_MAX_YEAR = 2026;

/**
 * Marcos anotados na régua cronológica: `1848`, `1867`, `1917`, `1945` e `2026`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const CHRONO_MARKS: readonly number[] = [1848, 1867, 1917, 1945, 2026] as const;

/**
 * Faixas (buckets) estáveis de tempo de leitura usadas como valor do filtro
 * Pagefind `reading-time`. O rótulo PT-BR exibido na UI fica em
 * `READING_TIME_BUCKET_LABELS`, mantendo o valor do índice independente de idioma.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca (Pagefind + fallback)
 */
export const READING_TIME_BUCKETS = ['≤5', '5-10', '>10'] as const;

/**
 * Faixa de tempo de leitura em minutos: `'≤5'`, `'5-10'` ou `'>10'`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca (Pagefind + fallback)
 */
export type ReadingTimeBucket = (typeof READING_TIME_BUCKETS)[number];

/**
 * Mapeia minutos de leitura para a faixa (`≤5` / `5-10` / `>10`) do filtro Pagefind.
 *
 * @param minutes Tempo de leitura em minutos; valor não finito conta como `'≤5'`.
 * @returns `'≤5'` até 5 min, `'5-10'` acima de 5 até 10 min, `'>10'` acima de 10 min.
 * @example
 * readingTimeBucket(5); // '≤5'
 * readingTimeBucket(12); // '>10'
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca (Pagefind + fallback)
 */
export function readingTimeBucket(minutes: number): ReadingTimeBucket {
  if (!Number.isFinite(minutes) || minutes <= 5) return '≤5';
  if (minutes <= 10) return '5-10';
  return '>10';
}

/**
 * Rótulo PT-BR (UI) de cada faixa de tempo de leitura.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.7 — Busca (Pagefind + fallback)
 */
export const READING_TIME_BUCKET_LABELS: Record<ReadingTimeBucket, string> = {
  '≤5': 'Até 5 min',
  '5-10': '5 a 10 min',
  '>10': 'Mais de 10 min',
};

const ABNT_MONTHS = [
  'jan.',
  'fev.',
  'mar.',
  'abr.',
  'maio',
  'jun.',
  'jul.',
  'ago.',
  'set.',
  'out.',
  'nov.',
  'dez.',
] as const;

/**
 * Calcula o progresso de leitura (0–100) sobre o elemento <article>.
 * Protegido contra artigos curtos (articleHeight <= viewportHeight) e altura <= 0.
 *
 * @param articleTop Posição do topo do `<article>` em px (relativa ao documento).
 * @param articleHeight Altura do `<article>` em px; valor ≤ 0 ou não finito devolve `0`.
 * @param viewportHeight Altura da viewport em px (parte visível do artigo).
 * @param scrollY Scroll vertical atual em px.
 * @returns Percentual de 0 a 100 com uma casa decimal; artigo que cabe inteiro na viewport devolve `100`.
 * @example
 * calculateReadingProgress(100, 2100, 900, 700); // 50
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function calculateReadingProgress(
  articleTop: number,
  articleHeight: number,
  viewportHeight: number,
  scrollY: number,
): number {
  if (!Number.isFinite(articleHeight) || articleHeight <= 0) {
    return 0;
  }
  const safeViewport = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 0;
  const scrollable = articleHeight - safeViewport;
  if (scrollable <= 0) {
    return 100;
  }
  const safeScroll = Number.isFinite(scrollY) ? scrollY : 0;
  const safeTop = Number.isFinite(articleTop) ? articleTop : 0;
  const raw = ((safeScroll - safeTop) / scrollable) * 100;
  const clamped = Math.min(100, Math.max(0, raw));
  return Math.round(clamped * 10) / 10;
}

/**
 * Formata um nome pessoal no padrão ABNT: "Karl Marx" -> "MARX, Karl".
 *
 * @param author Nome único ou lista separada por `;` ou ` e ` (ex.: `'Karl Marx e Friedrich Engels'`).
 * @returns Nome(s) no formato `SOBRENOME, Nome` unidos por `; `; string vazia quando não há nome.
 * @example
 * formatAbntAuthor('Karl Marx e Friedrich Engels'); // 'MARX, Karl; ENGELS, Friedrich'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function formatAbntAuthor(author: string): string {
  const parts = author
    .split(/\s*(?:;| e )\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) return '';

  return parts
    .map((name) => {
      if (name.includes(',')) {
        const [surname, ...rest] = name.split(',');
        return `${surname.trim().toUpperCase()}, ${rest.join(',').trim()}`;
      }
      const tokens = name.split(/\s+/);
      if (tokens.length === 1) return tokens[0].toUpperCase();
      const surname = tokens[tokens.length - 1].toUpperCase();
      const given = tokens.slice(0, -1).join(' ');
      return `${surname}, ${given}`;
    })
    .join('; ');
}

/**
 * Formata uma data no padrão ABNT NBR 6023: "13 dez. 2026". Maio é escrito por
 * extenso (`maio`, sem ponto); os demais meses usam abreviação com ponto.
 *
 * @param date Data a formatar (fuso local).
 * @returns Dia, mês abreviado e ano: `'13 dez. 2026'`.
 * @example
 * formatAbntDate(new Date(2026, 4, 5)); // '5 maio 2026'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function formatAbntDate(date: Date): string {
  const day = date.getDate();
  const month = ABNT_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Gera citação bibliográfica completa no padrão ABNT NBR 6023.
 *
 * @param meta Metadados da obra: autor, título, ano, URL e, opcionalmente, tradutor e data de acesso.
 * @returns Referência completa: `AUTOR. Título. Ano. [Tradução de …. ]Disponível em: URL. Acesso em: data.`
 * @example
 * formatAbntCitation({
 *   author: 'Karl Marx',
 *   title: 'O Capital, Livro I — Capítulo I: A Mercadoria',
 *   year: 1867,
 *   translator: 'MIA Português',
 *   url: 'https://estudemarxismo.com.br/estudo/o-capital-a-mercadoria/',
 *   accessDate: new Date(2026, 11, 13),
 * });
 * // 'MARX, Karl. O Capital, Livro I — Capítulo I: A Mercadoria. 1867. Tradução de MIA Português. Disponível em: … Acesso em: 13 dez. 2026.'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function formatAbntCitation(meta: AbntMetadata): string {
  const authorStr = formatAbntAuthor(meta.author);
  const translatorPart = meta.translator ? ` Tradução de ${meta.translator}.` : '';
  const accessStr = formatAbntDate(meta.accessDate ?? new Date());
  return `${authorStr}. ${meta.title}. ${meta.year}.${translatorPart} Disponível em: ${meta.url}. Acesso em: ${accessStr}.`;
}

/**
 * Constrói URL direta com âncora de seção (#id), substituindo qualquer hash anterior.
 *
 * @param currentUrl URL atual (com ou sem hash).
 * @param headingId `id` do heading que vira âncora (é codificado com `encodeURIComponent`).
 * @returns URL sem o hash antigo, terminando em `#<headingId>`.
 * @example
 * buildSectionAnchorUrl('https://estudemarxismo.com.br/estudo/cap-1/#antiga', 'valor-de-uso');
 * // 'https://estudemarxismo.com.br/estudo/cap-1/#valor-de-uso'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function buildSectionAnchorUrl(currentUrl: string, headingId: string): string {
  const base = currentUrl.split('#')[0];
  return `${base}#${encodeURIComponent(headingId)}`;
}

/**
 * Calcula a posição percentual (0–100) de um ano na régua 1848–2026.
 *
 * @param year Ano a posicionar (pode estar fora do intervalo).
 * @returns Percentual de 0 a 100 com uma casa decimal; `≤ 1848` → `0`, `≥ 2026` → `100`.
 * @example
 * computeChronoPosition(1867); // 10.7
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function computeChronoPosition(year: number): number {
  if (year <= CHRONO_MIN_YEAR) return 0;
  if (year >= CHRONO_MAX_YEAR) return 100;
  return Math.round(((year - CHRONO_MIN_YEAR) / (CHRONO_MAX_YEAR - CHRONO_MIN_YEAR)) * 1000) / 10;
}
