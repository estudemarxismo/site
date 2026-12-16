import { CATEGORY_META, CATEGORIAS_PRINCIPAIS } from './catalog';
import type {
  CategoriaPrincipal,
  CategoryToken,
  TimelineIsotypeConfig,
} from './content-schemas';

export type TimelineFilterValue = 'todos' | CategoriaPrincipal;

export interface TimelineLinkedResource {
  slug: string;
  title: string;
  href: string;
  type: 'texto' | 'analise' | 'glossario' | 'trilha' | 'timeline';
  typeLabel: string;
}

export interface TimelineMilestoneItem {
  slug: string;
  year: number;
  endYear?: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  summary: string;
  track: 'teorico' | 'historico';
  category: CategoriaPrincipal;
  categoryTitle: string;
  categoryShortTitle: string;
  token: CategoryToken;
  publicationPlace: string;
  highlightConcept: string;
  impact: string;
  concepts: TimelineLinkedResource[];
  relatedWorks: TimelineLinkedResource[];
  relatedTimelineSlugs: string[];
  primaryCta: {
    label: string;
    href: string;
  } | null;
  isotype: TimelineIsotypeConfig;
}

export interface TimelineYearColumn {
  year: number;
  theoretical: TimelineMilestoneItem[];
  historical: TimelineMilestoneItem[];
  hasBothTracks: boolean;
}

export const DEFAULT_FEATURED_MILESTONE_SLUG = '1867-o-capital-livro-1';

export const TIMELINE_CATEGORY_FILTERS: readonly {
  value: TimelineFilterValue;
  label: string;
  token?: CategoryToken;
}[] = [
  { value: 'todos', label: 'Todos' },
  ...CATEGORIAS_PRINCIPAIS.map((slug) => ({
    value: slug,
    label:
      slug === 'teoria-critica'
        ? 'Teoria Crítica'
        : CATEGORY_META[slug].shortTitle,
    token: CATEGORY_META[slug].token,
  })),
];

export function sortMilestonesChronologically(
  items: readonly TimelineMilestoneItem[],
): TimelineMilestoneItem[] {
  return [...items].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.track !== b.track) return a.track === 'teorico' ? -1 : 1;
    return a.title.localeCompare(b.title, 'pt-BR');
  });
}

export function filterMilestonesByCategory(
  items: readonly TimelineMilestoneItem[],
  category: TimelineFilterValue,
): TimelineMilestoneItem[] {
  const sorted = sortMilestonesChronologically(items);
  if (category === 'todos') return sorted;
  return sorted.filter((item) => item.category === category);
}

export function groupMilestonesByYear(
  items: readonly TimelineMilestoneItem[],
): TimelineYearColumn[] {
  const sorted = sortMilestonesChronologically(items);
  const byYear = new Map<number, TimelineYearColumn>();

  for (const item of sorted) {
    const col = byYear.get(item.year) ?? {
      year: item.year,
      theoretical: [],
      historical: [],
      hasBothTracks: false,
    };
    if (item.track === 'teorico') {
      col.theoretical.push(item);
    } else {
      col.historical.push(item);
    }
    col.hasBothTracks = col.theoretical.length > 0 && col.historical.length > 0;
    byYear.set(item.year, col);
  }

  return [...byYear.values()].sort((a, b) => a.year - b.year);
}

export function resolveInitialMilestoneSlug(
  items: readonly TimelineMilestoneItem[],
  rawHash = '',
): string {
  const sorted = sortMilestonesChronologically(items);
  if (sorted.length === 0) return '';

  const cleanedHash = rawHash.replace(/^#/, '').trim();
  if (cleanedHash && sorted.some((item) => item.slug === cleanedHash)) {
    return cleanedHash;
  }

  if (sorted.some((item) => item.slug === DEFAULT_FEATURED_MILESTONE_SLUG)) {
    return DEFAULT_FEATURED_MILESTONE_SLUG;
  }

  return sorted[0].slug;
}

export function findAdjacentMilestoneSlug(
  items: readonly TimelineMilestoneItem[],
  currentSlug: string,
  delta: -1 | 1,
): string {
  const sorted = sortMilestonesChronologically(items);
  if (sorted.length === 0) return '';
  const idx = sorted.findIndex((item) => item.slug === currentSlug);
  if (idx < 0) return sorted[0].slug;
  const nextIdx = Math.min(sorted.length - 1, Math.max(0, idx + delta));
  return sorted[nextIdx].slug;
}

/**
 * Encontra os marcos sincronizados com o marco ativo:
 * - Marcos no mesmo ano na trilha oposta (sincronia dialética direta);
 * - Marcos explicitamente ligados em `relacionados` (em qualquer direção).
 */
export function findSynchronizedMilestoneSlugs(
  items: readonly TimelineMilestoneItem[],
  activeSlug: string,
): Set<string> {
  const active = items.find((item) => item.slug === activeSlug);
  const synced = new Set<string>();
  if (!active) return synced;

  for (const item of items) {
    if (item.slug === active.slug) continue;
    const sameYearOppositeTrack = item.year === active.year && item.track !== active.track;
    const directlyLinked =
      active.relatedTimelineSlugs.includes(item.slug) ||
      item.relatedTimelineSlugs.includes(active.slug);

    if (sameYearOppositeTrack || directlyLinked) {
      synced.add(item.slug);
    }
  }

  return synced;
}

export function formatYearSpan(year: number, endYear?: number): string {
  if (endYear && endYear > year) {
    return `${year}–${endYear}`;
  }
  return String(year);
}

export function buildFallbackIsotype(
  title: string,
  track: 'teorico' | 'historico',
  categoryTitle: string,
): TimelineIsotypeConfig {
  return {
    variant: 'sequence',
    titulo_explorador: title,
    etapas: [
      {
        rotulo: 'Contexto Material',
        subrotulo: 'Condições históricas',
        icone: 'globe',
        nota: `Condições materiais e sociais em torno deste marco de ${categoryTitle}.`,
      },
      {
        rotulo: track === 'teorico' ? 'Elaboração Crítica' : 'Ação Coletiva',
        subrotulo: track === 'teorico' ? 'Produção teórica' : 'Luta social',
        icone: track === 'teorico' ? 'book' : 'assembly',
        nota: 'Articulação entre análise teórica e experiência concreta da classe trabalhadora.',
      },
      {
        rotulo: 'Legado Dialético',
        subrotulo: 'Desdobramentos',
        icone: 'scale',
        nota: 'Repercussões duradouras no pensamento marxista e nos movimentos sociais.',
      },
    ],
  };
}
