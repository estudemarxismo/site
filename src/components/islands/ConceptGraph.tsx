import { useId, useMemo, useState, type CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import type { SectionConcept } from '../../data/sections';
import { NODE_TYPE_LABELS, type GraphEdge, type GraphNode } from '../../lib/content-graph';
import type { CategoriaPrincipal, CategoryToken } from '../../lib/content-schemas';
import {
  computeCategoryGraphLayout,
  type CategoryGraphEdge,
  type CategoryGraphNode,
} from '../../lib/graph-layout';

interface Props {
  categoryId: CategoriaPrincipal;
  categoryTitle: string;
  /** Lista curada de conceitos usada como fallback quando o grafo completo não é injetado (ex.: testes isolados). */
  concepts: readonly SectionConcept[];
  /** Nós reais desta categoria vindos do grafo de conteúdo. */
  nodes?: readonly GraphNode[];
  /** Arestas internas deduplicadas desta categoria. */
  edges?: readonly CategoryGraphEdge[];
  /** Todas as arestas do acervo (usadas para dimensionar o raio proporcional às referências). */
  allEdges?: readonly GraphEdge[];
  /** Slugs concluídos localmente pelo leitor. */
  completedSlugs?: ReadonlySet<string>;
  /** Cor de tinta (texto) da categoria. */
  accentVar: string;
  /** Token da categoria (ex.: "economia"). */
  token: CategoryToken;
}

const STAGE_W = 760;
const STAGE_H = 264;

function truncateLabel(text: string, max = 24): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/**
 * Gera uma curva quadrática suave entre dois nós para evitar sobreposição visual de arestas.
 */
function buildCurvedEdgePath(a: CategoryGraphNode, b: CategoryGraphNode, index: number): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const bend = Math.min(18, dist * 0.09) * (index % 2 === 0 ? 1 : -1);
  const mx = (a.x + b.x) / 2 - (dy / dist) * bend;
  const my = (a.y + b.y) / 2 + (dx / dist) * bend;
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

/**
 * Mini-grafo dinâmico por categoria exibido dentro de cada seção expandida da página inicial.
 * Consome diretamente os nós e conexões reais da categoria no acervo (com fallback seguro para
 * os conceitos curados da seção caso o componente seja montado isoladamente).
 */
export function ConceptGraph({
  categoryId,
  categoryTitle,
  concepts,
  nodes,
  edges,
  allEdges = [],
  completedSlugs,
  accentVar,
  token,
}: Props) {
  const patternId = useId();

  const { resolvedNodes, resolvedEdges } = useMemo(() => {
    if (nodes && nodes.length > 0) {
      return {
        resolvedNodes: nodes,
        resolvedEdges: edges ?? [],
      };
    }

    const fallbackNodes: GraphNode[] = concepts.map((c) => ({
      id: `glossario:${c.slug}`,
      slug: c.slug,
      type: 'glossario',
      title: c.label,
      shortTitle: c.label,
      summary: `Conceito central de ${categoryTitle}.`,
      href: `/mapa-do-conhecimento/?conceito=${c.slug}`,
      category: categoryId,
      categoryTitle,
      token,
    }));

    const fallbackEdges: CategoryGraphEdge[] = [];
    for (let i = 0; i < fallbackNodes.length - 1; i += 1) {
      fallbackEdges.push({
        id: `${fallbackNodes[i].slug}::${fallbackNodes[i + 1].slug}`,
        source: fallbackNodes[i].slug,
        target: fallbackNodes[i + 1].slug,
        type: 'relacionado',
      });
    }

    return {
      resolvedNodes: fallbackNodes,
      resolvedEdges: fallbackEdges,
    };
  }, [nodes, edges, concepts, categoryId, categoryTitle, token]);

  const positioned = useMemo(
    () =>
      computeCategoryGraphLayout(
        resolvedNodes,
        resolvedEdges,
        allEdges,
        STAGE_W,
        STAGE_H,
      ),
    [resolvedNodes, resolvedEdges, allEdges],
  );

  const nodeBySlug = useMemo(
    () => new Map(positioned.map((n) => [n.slug, n])),
    [positioned],
  );

  const neighborsBySlug = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const n of positioned) map.set(n.slug, new Set());
    for (const edge of resolvedEdges) {
      map.get(edge.source)?.add(edge.target);
      map.get(edge.target)?.add(edge.source);
    }
    return map;
  }, [positioned, resolvedEdges]);

  const duplicateDisplayLabels = useMemo(() => {
    const counts = new Map<string, number>();
    for (const n of positioned) {
      const key = n.displayLabel.toLocaleLowerCase('pt-BR');
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [positioned]);

  const defaultSlug = positioned[0]?.slug ?? null;
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [focusedSlug, setFocusedSlug] = useState<string | null>(null);
  const [inspectedSlug, setInspectedSlug] = useState<string | null>(defaultSlug);

  const activeInteractionSlug = focusedSlug ?? hoveredSlug;
  const activeNeighbors = activeInteractionSlug
    ? (neighborsBySlug.get(activeInteractionSlug) ?? null)
    : null;

  const inspectedNode =
    (inspectedSlug ? nodeBySlug.get(inspectedSlug) : undefined) ?? positioned[0] ?? null;

  const doneCount = useMemo(() => {
    if (!completedSlugs || completedSlugs.size === 0) return 0;
    let count = 0;
    for (const n of positioned) {
      if (completedSlugs.has(n.slug)) count += 1;
    }
    return count;
  }, [positioned, completedSlugs]);

  const categoryStyle = {
    '--cat-accent': `var(${accentVar})`,
    '--cat-bg': `var(--cat-${token}-bg)`,
    '--cat-ink': `var(--cat-${token}-ink)`,
  } as CSSProperties;

  if (positioned.length === 0) return null;

  return (
    <div
      data-testid="category-mini-graph"
      data-category-graph={categoryId}
      style={categoryStyle}
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)]"
    >
      {/* Barra superior compacta com métricas reais do subgrafo e atalho para o Mapa 3D */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--color-border)] bg-[color:var(--color-bg-elevated)] px-3 py-1.5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-[var(--color-ink-muted)]">
          <span>
            {positioned.length} {positioned.length === 1 ? 'item' : 'itens'} ·{' '}
            {resolvedEdges.length} {resolvedEdges.length === 1 ? 'conexão' : 'conexões'}
          </span>
          {doneCount > 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-[var(--color-ink)]">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rounded-full bg-[var(--color-success)]"
              />
              {doneCount} {doneCount === 1 ? 'concluído' : 'concluídos'}
            </span>
          )}
        </p>

        <a
          href={`/mapa-do-conhecimento/?categoria=${categoryId}`}
          data-testid={`open-map-category-${categoryId}`}
          className="inline-flex min-h-7 items-center gap-1 font-mono text-[11px] font-medium text-[color:var(--cat-accent)] underline-offset-4 hover:underline"
        >
          <span>Mapa completo →</span>
        </a>
      </div>

      {/* Palco vetorial responsivo com grade técnica suíça + nós reais conectados */}
      <div className="category-graph-grid relative min-w-0 flex-1 overflow-hidden">
        <svg
          role="group"
          aria-label={`Rede conceitual de ${categoryTitle}: ${positioned.length} itens interligados`}
          data-testid={`category-graph-svg-${categoryId}`}
          viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
          preserveAspectRatio="xMidYMid meet"
          className="block aspect-[760/264] w-full lg:absolute lg:inset-0 lg:aspect-auto lg:h-full"
        >

          {/* Arestas reais entre itens da categoria */}
          <g aria-hidden="true">
            {resolvedEdges.map((edge, idx) => {
              const source = nodeBySlug.get(edge.source);
              const target = nodeBySlug.get(edge.target);
              if (!source || !target) return null;

              const touchesInteraction =
                activeInteractionSlug !== null &&
                (edge.source === activeInteractionSlug || edge.target === activeInteractionSlug);
              const touchesInspected =
                activeInteractionSlug === null &&
                inspectedNode !== null &&
                (edge.source === inspectedNode.slug || edge.target === inspectedNode.slug);

              const stroke = touchesInteraction
                ? 'var(--cat-accent)'
                : touchesInspected
                  ? 'var(--cat-accent)'
                  : 'var(--color-border-strong)';
              const strokeWidth = touchesInteraction ? 2 : touchesInspected ? 1.35 : 1.05;
              const opacity = activeInteractionSlug
                ? touchesInteraction
                  ? 0.95
                  : 0.14
                : touchesInspected
                  ? 0.52
                  : 0.45;

              return (
                <path
                  key={edge.id}
                  d={buildCurvedEdgePath(source, target, idx)}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  opacity={opacity}
                  className="transition-opacity duration-[var(--duration-micro)]"
                />
              );
            })}
          </g>

          {/* Nós interativos como links nativos (sem <text> interno para conformidade WCAG 2.5.3) */}
          <g>
            {positioned.map((node) => {
              const isFocused = focusedSlug === node.slug;
              const isHovered = hoveredSlug === node.slug;
              const isInspected = inspectedNode?.slug === node.slug;
              const isConnected =
                activeInteractionSlug === node.slug ||
                (activeNeighbors?.has(node.slug) ?? false);
              const isDimmed = activeInteractionSlug !== null && !isConnected;
              const isDone = completedSlugs?.has(node.slug) ?? false;
              const isWork = node.type === 'texto' || node.type === 'analise';

              const hasLabelCollision =
                (duplicateDisplayLabels.get(node.displayLabel.toLocaleLowerCase('pt-BR')) ?? 0) > 1;
              const accessibleName = hasLabelCollision
                ? `${node.displayLabel} (${NODE_TYPE_LABELS[node.type]})`
                : node.displayLabel;

              return (
                <g
                  key={node.slug}
                  transform={`translate(${node.x.toFixed(1)} ${node.y.toFixed(1)})`}
                  style={{ opacity: isDimmed ? 0.28 : 1 }}
                  className="transition-opacity duration-[var(--duration-micro)]"
                >
                  <a
                    href={node.href}
                    data-graph-node={node.slug}
                    aria-label={accessibleName}
                    aria-describedby={isFocused ? `${patternId}-inspector-meta` : undefined}
                    onMouseEnter={() => {
                      setHoveredSlug(node.slug);
                      setInspectedSlug(node.slug);
                    }}
                    onMouseLeave={() => {
                      setHoveredSlug((cur) => (cur === node.slug ? null : cur));
                    }}
                    onFocus={() => {
                      setFocusedSlug(node.slug);
                      setInspectedSlug(node.slug);
                    }}
                    onBlur={() => {
                      setFocusedSlug((cur) => (cur === node.slug ? null : cur));
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {/* Área de toque/clique confortável (WCAG 2.5.8) */}
                    <circle r={Math.max(node.radius + 8, 16)} fill="transparent" />

                    {isFocused && (
                      <circle
                        r={node.radius + 6.5}
                        fill="none"
                        stroke="var(--color-focus)"
                        strokeWidth={2.2}
                      />
                    )}

                    {isDone && (
                      <circle
                        r={node.radius + 3.8}
                        fill="none"
                        stroke="var(--color-success)"
                        strokeWidth={1.8}
                      />
                    )}

                    {(isHovered || isFocused || isInspected) && (
                      <circle
                        r={node.radius + (isDone ? 6.6 : 4.2)}
                        fill="none"
                        stroke="var(--cat-accent)"
                        strokeWidth={isHovered || isFocused ? 1.8 : 1.2}
                        opacity={isHovered || isFocused ? 1 : 0.65}
                      />
                    )}

                    {isWork && !isDone && (
                      <circle
                        r={node.radius + 2.2}
                        fill="none"
                        stroke="var(--cat-accent)"
                        strokeWidth={0.95}
                        opacity={0.45}
                      />
                    )}

                    <circle
                      r={isHovered || isFocused ? node.radius + 1.2 : node.radius}
                      fill="var(--cat-bg)"
                      stroke="var(--color-bg)"
                      strokeWidth={isHovered || isFocused || isInspected ? 2.3 : 1.7}
                    />

                    {isDone && (
                      <path
                        d="M-3.2 0.2 L-0.9 2.5 L3.4 -2.3"
                        fill="none"
                        stroke="var(--cat-ink)"
                        strokeWidth={1.7}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      />
                    )}
                  </a>
                </g>
              );
            })}
          </g>

          {/* Camada de rótulos sempre acima dos nós, sem colisões */}
          <g aria-hidden="true" className="pointer-events-none">
            {positioned.map((node) => {
              const isPrimaryActive = activeInteractionSlug === node.slug;
              const isActiveNeighbor = activeNeighbors?.has(node.slug) ?? false;
              const isInspected = inspectedNode?.slug === node.slug;

              const shouldShow = activeInteractionSlug
                ? isPrimaryActive || isActiveNeighbor
                : node.showLabelByDefault || isInspected;

              if (!shouldShow) return null;

              const labelY = node.y + node.radius + 13;
              const clampedY = Math.min(STAGE_H - 6, labelY);

              return (
                <text
                  key={`label-${node.slug}`}
                  x={node.x}
                  y={clampedY}
                  textAnchor="middle"
                  fontSize={isPrimaryActive || isInspected ? 10.8 : 9.6}
                  fontWeight={isPrimaryActive || isInspected ? 600 : 500}
                  fill="var(--color-ink)"
                  style={{
                    paintOrder: 'stroke',
                    stroke: 'var(--color-bg)',
                    strokeWidth: 3.4,
                    strokeLinejoin: 'round',
                  }}
                >
                  {truncateLabel(node.displayLabel, isPrimaryActive ? 28 : 24)}
                </text>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Faixa inferior com prévia do item em foco e acesso direto */}
      {inspectedNode && (
        <div
          data-testid={`category-graph-inspector-${categoryId}`}
          className="flex items-center justify-between gap-3 border-t border-[color:var(--color-border)] bg-[color:var(--color-bg-elevated)] px-3 py-2"
        >
          <div className="min-w-0 flex-1">
            <p
              id={`${patternId}-inspector-meta`}
              className="flex flex-wrap items-center gap-x-1.5 font-mono text-[10px] tracking-[0.08em] uppercase text-[var(--color-ink-muted)]"
            >
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--cat-bg)]"
              />
              <span>{NODE_TYPE_LABELS[inspectedNode.type]}</span>
              <span aria-hidden="true">·</span>
              <span>
                {inspectedNode.degree}{' '}
                {inspectedNode.degree === 1 ? 'conexão no acervo' : 'conexões no acervo'}
              </span>
              {completedSlugs?.has(inspectedNode.slug) && (
                <span className="font-semibold text-[var(--color-ink)]">· ✓ Concluído</span>
              )}
            </p>
            <p className="mt-0.5 truncate font-display text-sm font-semibold text-[var(--color-ink)]">
              {inspectedNode.title}
            </p>
          </div>

          <a
            href={inspectedNode.href}
            data-testid={`category-graph-open-${categoryId}`}
            className="relative inline-flex min-h-8 shrink-0 items-center gap-1 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] px-2.5 font-mono text-[11px] font-medium text-[var(--color-ink)] transition-colors duration-[var(--duration-micro)] hover:border-[color:var(--cat-bg)] hover:bg-[color:var(--cat-bg)] hover:text-[color:var(--cat-ink)] focus-visible:border-[color:var(--cat-bg)] focus-visible:bg-[color:var(--cat-bg)] focus-visible:text-[color:var(--cat-ink)]"
          >
            <span>
              Abrir<span className="sr-only"> item em destaque</span>
            </span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}
