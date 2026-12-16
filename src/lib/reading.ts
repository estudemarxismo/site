export interface AbntMetadata {
  author: string;
  title: string;
  year: number;
  translator?: string;
  url: string;
  accessDate?: Date;
}

export interface ReadingHeading {
  id: string;
  text: string;
  depth: 2 | 3;
}

export const CHRONO_MIN_YEAR = 1848;
export const CHRONO_MAX_YEAR = 2026;
export const CHRONO_MARKS: readonly number[] = [1848, 1867, 1917, 1945, 2026] as const;

/**
 * Faixas (buckets) estáveis de tempo de leitura usadas como valor do filtro
 * Pagefind `reading-time`. O rótulo PT-BR exibido na UI fica em
 * `READING_TIME_BUCKET_LABELS`, mantendo o valor do índice independente de idioma.
 */
export const READING_TIME_BUCKETS = ['≤5', '5-10', '>10'] as const;
export type ReadingTimeBucket = (typeof READING_TIME_BUCKETS)[number];

/** Mapeia minutos de leitura para a faixa (`≤5` / `5-10` / `>10`) do filtro Pagefind. */
export function readingTimeBucket(minutes: number): ReadingTimeBucket {
  if (!Number.isFinite(minutes) || minutes <= 5) return '≤5';
  if (minutes <= 10) return '5-10';
  return '>10';
}

/** Rótulo PT-BR (UI) de cada faixa de tempo de leitura. */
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

/** Formata um nome pessoal no padrão ABNT: "Karl Marx" -> "MARX, Karl". */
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

/** Formata uma data no padrão ABNT NBR 6023: "13 dez. 2026". */
export function formatAbntDate(date: Date): string {
  const day = date.getDate();
  const month = ABNT_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/** Gera citação bibliográfica completa no padrão ABNT NBR 6023. */
export function formatAbntCitation(meta: AbntMetadata): string {
  const authorStr = formatAbntAuthor(meta.author);
  const translatorPart = meta.translator ? ` Tradução de ${meta.translator}.` : '';
  const accessStr = formatAbntDate(meta.accessDate ?? new Date());
  return `${authorStr}. ${meta.title}. ${meta.year}.${translatorPart} Disponível em: ${meta.url}. Acesso em: ${accessStr}.`;
}

/** Constrói URL direta com âncora de seção (#id), substituindo qualquer hash anterior. */
export function buildSectionAnchorUrl(currentUrl: string, headingId: string): string {
  const base = currentUrl.split('#')[0];
  return `${base}#${encodeURIComponent(headingId)}`;
}

/** Calcula a posição percentual (0–100) de um ano na régua 1848–2026. */
export function computeChronoPosition(year: number): number {
  if (year <= CHRONO_MIN_YEAR) return 0;
  if (year >= CHRONO_MAX_YEAR) return 100;
  return Math.round(((year - CHRONO_MIN_YEAR) / (CHRONO_MAX_YEAR - CHRONO_MIN_YEAR)) * 1000) / 10;
}
