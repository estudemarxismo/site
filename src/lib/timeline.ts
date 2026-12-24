/**
 * Helpers puros da Linha do Tempo: filtro por categoria, agrupamento por ano,
 * navegação entre marcos (inicial, adjacente, sincronizado) e isotype de fallback.
 *
 * Sem `astro:content` e sem zod — consumido pela ilha `DialecticalTimeline`
 * (`client:load`) e por `timeline-milestones`. Toda função que recebe uma lista de
 * marcos ordena uma cópia e não muta a entrada; a ordem canônica é
 * `sortMilestonesChronologically` (ano ↑ → `teorico` antes de `historico` → título pt-BR).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
import { CATEGORY_META, CATEGORIAS_PRINCIPAIS } from './catalog';
import type {
  CategoriaPrincipal,
  CategoryToken,
  TimelineIsotypeConfig,
} from './content-schemas';

/**
 * Seleção do filtro de categoria da linha do tempo: `'todos'` ou o slug de uma
 * categoria principal.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export type TimelineFilterValue = 'todos' | CategoriaPrincipal;

/**
 * Recurso vinculado a um marco (conceito-chave ou obra relacionada) já resolvido
 * para exibição no painel do marco.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export interface TimelineLinkedResource {
  /** Slug do nó de origem no grafo. */
  slug: string;
  /** Título do nó. */
  title: string;
  /** Rota interna do nó (calculada por `resolveNodeHref`). */
  href: string;
  /** Tipo do nó no grafo. */
  type: 'texto' | 'analise' | 'glossario' | 'trilha' | 'timeline';
  /** Rótulo pt-BR do tipo (`NODE_TYPE_LABELS[type]`). */
  typeLabel: string;
}

/**
 * Marco da Linha do Tempo pronto para a ilha `DialecticalTimeline`. Produzido por
 * `buildMilestoneFromExplicit` (JSON explícito) ou `buildMilestoneFromTexto`
 * (marco derivado de um texto com `destacar_na_timeline: true`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export interface TimelineMilestoneItem {
  /** Slug do marco: id da entry (no derivado, id do texto). */
  slug: string;
  /** Ano de início do marco. */
  year: number;
  /** Ano de término, quando o marco cobre um intervalo (só no explícito com `ano_fim`). */
  endYear?: number;
  /** Título completo. */
  title: string;
  /** Título curto para cartões e navegação. */
  shortTitle: string;
  /** Linha de subtítulo: no derivado, `formatAuthorsList(autores)` ou `autor`; no explícito, `subtitulo` ou o default da trilha (`Elaboração teórica` / `Marco histórico`). */
  subtitle: string;
  /** Resumo editorial. */
  summary: string;
  /** Trilha temporal: `teorico` (elaboração teórica) ou `historico` (acontecimento). */
  track: 'teorico' | 'historico';
  /** Slug da categoria principal. */
  category: CategoriaPrincipal;
  /** Título da categoria (`CATEGORY_META[categoria].title`). */
  categoryTitle: string;
  /** Título curto da categoria, usado em filtros e etiquetas. */
  categoryShortTitle: string;
  /** Token de cor da categoria. */
  token: CategoryToken;
  /** Local de publicação (`local_publicacao`); default é o próprio ano em texto. */
  publicationPlace: string;
  /** Conceito em destaque: `conceito_destaque`; sem ele, os títulos de `concepts` unidos por ` · ` (no derivado, cai para o título da categoria quando não há conceito). */
  highlightConcept: string;
  /** Frase de impacto; default é a descrição da categoria. */
  impact: string;
  /** Conceitos-chave resolvidos em nós do grafo (slugs sem nó são descartados). */
  concepts: TimelineLinkedResource[];
  /** Obras relacionadas: nós relacionados de tipo diferente de `timeline`. */
  relatedWorks: TimelineLinkedResource[];
  /** Slugs de outros marcos citados em `relacionados` (usados na sincronia). */
  relatedTimelineSlugs: string[];
  /** CTA principal do painel; `null` quando o explícito não tem texto, análise, trilha nem conceito. */
  primaryCta: {
    label: string;
    href: string;
  } | null;
  /** Isotype do marco (`explorador_isotype` do conteúdo ou fallback de `buildFallbackIsotype`). */
  isotype: TimelineIsotypeConfig;
}

/**
 * Coluna de um ano na grade da linha do tempo, com os marcos separados por trilha.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export interface TimelineYearColumn {
  /** Ano da coluna. */
  year: number;
  /** Marcos da trilha teórica, em ordem cronológica. */
  theoretical: TimelineMilestoneItem[];
  /** Marcos da trilha histórica, em ordem cronológica. */
  historical: TimelineMilestoneItem[];
  /** `true` quando o ano tem pelo menos um marco de cada trilha. */
  hasBothTracks: boolean;
}

/**
 * Marco selecionado por padrão quando a URL não traz âncora válida:
 * `1867-o-capital-livro-1` (`Publicação de O Capital, Livro I`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export const DEFAULT_FEATURED_MILESTONE_SLUG = '1867-o-capital-livro-1';

/**
 * Opções do filtro de categoria da linha do tempo: `Todos` seguido de uma opção por
 * categoria principal (ordem de `CATEGORIAS_PRINCIPAIS`), com o token de cor.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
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

/**
 * Ordena marcos cronologicamente sem mutar a entrada: ano crescente; no mesmo ano,
 * `teorico` antes de `historico`; no mesmo ano e trilha, título em pt-BR. É a ordem
 * canônica usada pelas demais funções deste módulo e por `buildTimelineMilestones`.
 *
 * @param items Marcos em qualquer ordem.
 * @returns Nova lista ordenada.
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export function sortMilestonesChronologically(
  items: readonly TimelineMilestoneItem[],
): TimelineMilestoneItem[] {
  return [...items].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.track !== b.track) return a.track === 'teorico' ? -1 : 1;
    return a.title.localeCompare(b.title, 'pt-BR');
  });
}

/**
 * Filtra marcos pela categoria principal após ordená-los cronologicamente;
 * `'todos'` devolve a lista completa (já ordenada).
 *
 * @param items Marcos em qualquer ordem.
 * @param category Categoria principal desejada ou `'todos'`.
 * @returns Nova lista ordenada com os marcos da categoria (todos, quando `'todos'`).
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export function filterMilestonesByCategory(
  items: readonly TimelineMilestoneItem[],
  category: TimelineFilterValue,
): TimelineMilestoneItem[] {
  const sorted = sortMilestonesChronologically(items);
  if (category === 'todos') return sorted;
  return sorted.filter((item) => item.category === category);
}

/**
 * Agrupa marcos em colunas por ano (ano crescente), separando a trilha teórica da
 * histórica e marcando quando o ano tem as duas.
 *
 * @param items Marcos em qualquer ordem.
 * @returns Colunas ordenadas por ano crescente; cada uma traz `theoretical`, `historical` e `hasBothTracks`.
 * @example
 * const [coluna1848] = groupMilestonesByYear(milestones);
 * coluna1848.hasBothTracks; // true em 1848 na fixture de tests/unit/timeline.test.tsx
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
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

/**
 * Decide o marco ativo na carga da página: a âncora da URL (se corresponder a um
 * marco existente) → `DEFAULT_FEATURED_MILESTONE_SLUG` (se existir na lista) →
 * primeiro marco em ordem cronológica.
 *
 * @param items Marcos disponíveis.
 * @param rawHash Hash bruto da URL (`#slug` ou `slug`); `#` inicial e espaços são ignorados.
 * @returns Slug do marco inicial, ou string vazia quando `items` está vazio.
 * @example
 * resolveInitialMilestoneSlug(milestones, '#1848-revolucoes-europeias'); // '1848-revolucoes-europeias'
 * resolveInitialMilestoneSlug(milestones); // '1867-o-capital-livro-1' (default, quando presente na lista)
 * resolveInitialMilestoneSlug([]); // ''
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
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

/**
 * Navegação anterior/próximo na ordem cronológica, com limite nas pontas (no
 * primeiro marco, `delta: -1` devolve o próprio primeiro; no último, `delta: 1`
 * devolve o próprio último).
 *
 * @param items Marcos disponíveis.
 * @param currentSlug Slug do marco ativo; se não existir na lista, devolve o primeiro marco.
 * @param delta `-1` para o marco anterior, `1` para o próximo.
 * @returns Slug do marco adjacente, ou string vazia quando `items` está vazio.
 * @example
 * findAdjacentMilestoneSlug(milestones, '1848-manifesto-comunista', 1); // '1848-revolucoes-europeias'
 * findAdjacentMilestoneSlug(milestones, '1867-o-capital-livro-1', -1); // '1848-revolucoes-europeias'
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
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
 *
 * @param items Marcos disponíveis.
 * @param activeSlug Slug do marco ativo.
 * @returns Conjunto de slugs sincronizados (nunca inclui o próprio `activeSlug`); vazio quando `activeSlug` não existe na lista.
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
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

/**
 * Formata o intervalo de anos de um marco para exibição: `1848–1849` quando há
 * `endYear` maior que `year`; caso contrário, apenas o ano.
 *
 * @param year Ano de início.
 * @param endYear Ano de término opcional (só é usado quando maior que `year`).
 * @returns O ano ou o intervalo, com travessão (`–`).
 * @example
 * formatYearSpan(1867); // '1867'
 * formatYearSpan(1929, 1935); // '1929–1935'
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export function formatYearSpan(year: number, endYear?: number): string {
  if (endYear && endYear > year) {
    return `${year}–${endYear}`;
  }
  return String(year);
}

/**
 * Gera o isotype de fallback (variante `sequence`, três etapas) para marcos sem
 * `explorador_isotype` no conteúdo. A primeira etapa cita a categoria e a segunda
 * muda conforme a trilha (`Elaboração Crítica`/`book` no teórico;
 * `Ação Coletiva`/`assembly` no histórico).
 *
 * @param title Título do explorador (nos construtores: `<ano> · <titulo_curto>`).
 * @param track Trilha temporal do marco.
 * @param categoryTitle Título da categoria, citado na nota da primeira etapa.
 * @returns `TimelineIsotypeConfig` com `variant: 'sequence'` e três `etapas`.
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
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
