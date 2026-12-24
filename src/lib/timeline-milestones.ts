/**
 * Construtor puro dos marcos da Linha do Tempo (build-only, sem `astro:content` e sem zod).
 *
 * Mescla os marcos explícitos (JSONs em `src/content/timeline/`) com os marcos derivados
 * dos textos que trazem `destacar_na_timeline: true` no frontmatter (issue #28). O marco
 * derivado é uma projeção de build: não vira nó nem aresta do Grafo de Conhecimento e,
 * quando o texto já é citado em `relacionados` de um marco explícito, o explícito vence
 * (dedupe). Consumido apenas por `src/pages/linha-do-tempo/index.astro`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
import { CATEGORY_META, formatAuthorsList } from './catalog';
import { NODE_TYPE_LABELS, resolveNodeHref, type GraphNode } from './content-graph';
import type { TextoData, TimelineData } from './content-schemas';
import {
  buildFallbackIsotype,
  sortMilestonesChronologically,
  type TimelineLinkedResource,
  type TimelineMilestoneItem,
} from './timeline';

/**
 * Entrada mínima de collection usada pelo construtor: `id` normalizado + `data` validada.
 *
 * @template T Tipo dos dados da collection (`TimelineData` ou `TextoData`).
 * @example
 * const entry: TimelineSourceEntry<TimelineData> = { id: '1848-manifesto-comunista', data: timelineSchema.parse(json) };
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export interface TimelineSourceEntry<T> {
  /** Identificador normalizado da entry (slug sem o prefixo de idioma). */
  id: string;
  /** Dados validados pelo schema da collection. */
  data: T;
}

/**
 * Entrada de `buildTimelineMilestones`: as três collections já publicadas pelo `content-store`.
 *
 * @example
 * const input: BuildTimelineMilestonesInput = { timeline, textos, nodes: graph.nodes };
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export interface BuildTimelineMilestonesInput {
  /** Marcos explícitos publicados (`CollectionEntry<'timeline'>`). */
  timeline: readonly TimelineSourceEntry<TimelineData>[];
  /** Textos publicados (`CollectionEntry<'textos'>`). */
  textos: readonly TimelineSourceEntry<TextoData>[];
  /** Nós do Grafo de Conhecimento (`graph.nodes`), usados para resolver conceitos e relacionados. */
  nodes: readonly GraphNode[];
}

/** Resolve slugs em nós do grafo, descartando silenciosamente os que não existem. */
function resolveNodes(
  slugs: readonly string[],
  nodeBySlug: ReadonlyMap<string, GraphNode>,
): GraphNode[] {
  const resolved: GraphNode[] = [];
  for (const slug of slugs) {
    const node = nodeBySlug.get(slug);
    if (node) resolved.push(node);
  }
  return resolved;
}

/** Converte um nó do grafo no recurso linkado exibido no painel "Síntese Visual". */
function toLinkedResource(node: GraphNode): TimelineLinkedResource {
  return {
    slug: node.slug,
    title: node.title,
    href: node.href,
    type: node.type,
    typeLabel: NODE_TYPE_LABELS[node.type],
  };
}

/**
 * Coleta os slugs de texto já ligados a marcos explícitos (união de `relacionados`).
 *
 * O chamador passa a coleção `timeline` já publicada pelo `content-store`; o conjunto
 * resultante é o critério de dedupe do marco derivado (o explícito vence).
 *
 * @param timeline Marcos explícitos publicados.
 * @returns Conjunto imutável de slugs de textos citados em `relacionados`.
 * @example
 * const linked = collectExplicitLinkedTextSlugs(timeline);
 * linked.has('manifesto-do-partido-comunista'); // true (1848-manifesto-comunista.json)
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export function collectExplicitLinkedTextSlugs(
  timeline: readonly TimelineSourceEntry<TimelineData>[],
): ReadonlySet<string> {
  const linked = new Set<string>();
  for (const entry of timeline) {
    for (const slug of entry.data.relacionados) {
      linked.add(slug);
    }
  }
  return linked;
}

/**
 * Mapeia um marco explícito (`timeline/*.json`) para `TimelineMilestoneItem`.
 *
 * Extração fiel do mapeamento que vivia inline em `src/pages/linha-do-tempo/index.astro`
 * — sem mudança de saída (inclusive a cadeia de fallback do CTA e o `highlightConcept`).
 *
 * @param entry Marco explícito publicado.
 * @param nodeBySlug Índice de nós do grafo por slug.
 * @returns Item de marco pronto para a ilha `DialecticalTimeline`.
 * @example
 * const milestone = buildMilestoneFromExplicit(
 *   { id: '1848-manifesto-comunista', data: timelineSchema.parse(json) },
 *   new Map(graph.nodes.map((node) => [node.slug, node])),
 * );
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export function buildMilestoneFromExplicit(
  entry: TimelineSourceEntry<TimelineData>,
  nodeBySlug: ReadonlyMap<string, GraphNode>,
): TimelineMilestoneItem {
  const { data } = entry;
  const cat = CATEGORY_META[data.categoria_principal];
  const concepts = resolveNodes(data.conceitos_chave, nodeBySlug).map(toLinkedResource);
  const resolvedRelated = resolveNodes(data.relacionados, nodeBySlug);
  const relatedWorks = resolvedRelated
    .filter((node) => node.type !== 'timeline')
    .map(toLinkedResource);
  const relatedTimelineSlugs = resolvedRelated
    .filter((node) => node.type === 'timeline')
    .map((node) => node.slug);

  const primaryText = relatedWorks.find((item) => item.type === 'texto');
  const primaryAnalysis = relatedWorks.find((item) => item.type === 'analise');
  const primaryTrack = relatedWorks.find((item) => item.type === 'trilha');

  const primaryCta = primaryText
    ? { label: 'Ler obra completa', href: primaryText.href }
    : primaryAnalysis
      ? { label: 'Ler guia relacionado', href: primaryAnalysis.href }
      : primaryTrack
        ? { label: 'Explorar trilha relacionada', href: primaryTrack.href }
        : concepts[0]
          ? { label: `Ver conceito: ${concepts[0].title}`, href: concepts[0].href }
          : null;

  return {
    slug: entry.id,
    year: data.ano,
    endYear: data.ano_fim,
    title: data.titulo,
    shortTitle: data.titulo_curto ?? data.titulo,
    subtitle:
      data.subtitulo ?? (data.trilha_temporal === 'teorico' ? 'Elaboração teórica' : 'Marco histórico'),
    summary: data.resumo,
    track: data.trilha_temporal,
    category: data.categoria_principal,
    categoryTitle: cat.title,
    categoryShortTitle: cat.shortTitle,
    token: cat.token,
    publicationPlace: data.local_publicacao ?? String(data.ano),
    highlightConcept: data.conceito_destaque ?? concepts.map((c) => c.title).join(' · ') ?? cat.title,
    impact: data.impacto ?? cat.description,
    concepts,
    relatedWorks,
    relatedTimelineSlugs,
    primaryCta,
    isotype:
      data.explorador_isotype ??
      buildFallbackIsotype(
        `${data.ano} · ${data.titulo_curto ?? data.titulo}`,
        data.trilha_temporal,
        cat.title,
      ),
  };
}

/**
 * Mapeia um texto destacado (`destacar_na_timeline: true`) para o marco derivado.
 *
 * Precedência de curadoria: `timeline_meta` → campo do próprio texto → default da spec
 * (R5). `slug`, ano, categoria e `primaryCta` nunca vêm de `timeline_meta` (R4/R6):
 * o CTA é sempre `Ler obra completa` apontando para `resolveNodeHref('texto', slug)`.
 *
 * @param entry Texto publicado e elegível (o filtro de elegibilidade fica em `buildTimelineMilestones`).
 * @param nodeBySlug Índice de nós do grafo por slug.
 * @returns Item de marco derivado (`track: 'teorico'`, `endYear: undefined`).
 * @example
 * const milestone = buildMilestoneFromTexto(
 *   { id: 'a-guerra-civil-na-franca', data: textoEntry.data },
 *   new Map(graph.nodes.map((node) => [node.slug, node])),
 * );
 * milestone.primaryCta?.href; // '/estudo/a-guerra-civil-na-franca/'
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export function buildMilestoneFromTexto(
  entry: TimelineSourceEntry<TextoData>,
  nodeBySlug: ReadonlyMap<string, GraphNode>,
): TimelineMilestoneItem {
  const { data } = entry;
  const meta = data.timeline_meta;
  const cat = CATEGORY_META[data.categoria_principal];
  const slug = entry.id;
  const concepts = resolveNodes(data.conceitos_chave, nodeBySlug).map(toLinkedResource);
  const resolvedRelated = resolveNodes(data.relacionados, nodeBySlug);
  const relatedWorks = resolvedRelated
    .filter((node) => node.type !== 'timeline')
    .map(toLinkedResource);
  const relatedTimelineSlugs = resolvedRelated
    .filter((node) => node.type === 'timeline')
    .map((node) => node.slug);
  const shortTitle = meta?.titulo_curto ?? data.titulo_curto ?? data.titulo;

  return {
    slug,
    year: data.ano,
    endYear: undefined,
    title: data.titulo,
    shortTitle,
    subtitle:
      data.autores && data.autores.length > 0 ? formatAuthorsList(data.autores) : data.autor,
    summary: data.resumo,
    track: 'teorico',
    category: data.categoria_principal,
    categoryTitle: cat.title,
    categoryShortTitle: cat.shortTitle,
    token: cat.token,
    publicationPlace: meta?.local_publicacao ?? String(data.ano),
    highlightConcept:
      meta?.conceito_destaque ??
      (concepts.length > 0 ? concepts.map((c) => c.title).join(' · ') : cat.title),
    impact: meta?.impacto ?? cat.description,
    concepts,
    relatedWorks,
    relatedTimelineSlugs,
    primaryCta: { label: 'Ler obra completa', href: resolveNodeHref('texto', slug) },
    isotype:
      meta?.explorador_isotype ??
      buildFallbackIsotype(`${data.ano} · ${shortTitle}`, 'teorico', cat.title),
  };
}

/**
 * Monta a lista final de marcos: explícitos + derivados elegíveis, ordenada cronologicamente.
 *
 * Um texto só gera marco derivado se `destacar_na_timeline === true` ∧ `status === 'publicado'`
 * ∧ `idioma === 'pt-br'` ∧ `id` fora de `collectExplicitLinkedTextSlugs(timeline)` (R2/R3/R13).
 * A ordenação é `sortMilestonesChronologically` (ano ↑ → `teorico` antes de `historico` → título
 * pt-BR; R10). Custo linear na soma dos textos e marcos explícitos.
 *
 * @param input Collections publicadas (`timeline`, `textos`) e os nós do grafo (`graph.nodes`).
 * @returns Lista ordenada de marcos (explícitos e derivados) para a página `/linha-do-tempo/`.
 * @example
 * const milestones = buildTimelineMilestones({ timeline, textos, nodes: graph.nodes });
 * milestones.some((m) => m.slug === 'a-guerra-civil-na-franca'); // true (piloto #28)
 * @see docs/ARQUITETURA_CODIGO.md §2.8 — Linha do Tempo
 */
export function buildTimelineMilestones(
  input: BuildTimelineMilestonesInput,
): TimelineMilestoneItem[] {
  const nodeBySlug = new Map(input.nodes.map((node) => [node.slug, node]));
  const explicitLinkedTextSlugs = collectExplicitLinkedTextSlugs(input.timeline);
  const explicitMilestones = input.timeline.map((entry) =>
    buildMilestoneFromExplicit(entry, nodeBySlug),
  );
  const derivedMilestones = input.textos
    .filter(
      (entry) =>
        entry.data.destacar_na_timeline === true &&
        entry.data.status === 'publicado' &&
        entry.data.idioma === 'pt-br' &&
        !explicitLinkedTextSlugs.has(entry.id),
    )
    .map((entry) => buildMilestoneFromTexto(entry, nodeBySlug));

  return sortMilestonesChronologically([...explicitMilestones, ...derivedMilestones]);
}
