import { useCallback, useEffect, useId, useMemo, useState, type KeyboardEvent } from 'react';
import { ArrowRight, CheckCircle2, List, Network } from 'lucide-react';
import { NODE_TYPE_LABELS, type GraphEdge, type GraphNode } from '../../lib/content-graph';
import {
  computeLocalGraphLayout,
  getNodeConnections,
  type PositionedGraphNode,
} from '../../lib/graph-layout';
import { STUDY_DATA_CHANGED_EVENT, studyStorage } from '../../lib/study-storage';

interface Props {
  centerSlug: string;
  nodes: readonly GraphNode[];
  edges: readonly GraphEdge[];
}

const LOCAL_W = 680;
const LOCAL_H = 340;

function truncateLabel(text: string, max = 20): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export function LocalKnowledgeGraph({ centerSlug, nodes, edges }: Props) {
  const patternId = useId();
  const [mode, setMode] = useState<'graph' | 'list'>('graph');
  const [selectedSlug, setSelectedSlug] = useState<string>(centerSlug);
  const [completedSlugs, setCompletedSlugs] = useState<Set<string>>(() => new Set());

  const syncProgress = useCallback(async () => {
    const progress = await studyStorage.getAllProgress();
    setCompletedSlugs(new Set(progress.filter((p) => p.completed).map((p) => p.slug)));
  }, []);

  useEffect(() => {
    void syncProgress();
    const onChanged = () => {
      void syncProgress();
    };
    window.addEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
  }, [syncProgress]);

  const centerNode = useMemo(
    () => nodes.find((n) => n.slug === centerSlug) ?? null,
    [nodes, centerSlug],
  );

  const connections = useMemo(
    () => getNodeConnections(nodes, edges, centerSlug),
    [nodes, edges, centerSlug],
  );

  const uniqueNeighbors = useMemo(() => {
    const map = new Map<string, GraphNode>();
    for (const c of connections) {
      if (!map.has(c.node.slug)) map.set(c.node.slug, c.node);
    }
    return [...map.values()];
  }, [connections]);

  const positioned = useMemo(() => {
    if (!centerNode) return [];
    return computeLocalGraphLayout(centerNode, uniqueNeighbors, LOCAL_W, LOCAL_H, edges);
  }, [centerNode, uniqueNeighbors, edges]);

  const positionedBySlug = useMemo(
    () => new Map(positioned.map((n) => [n.slug, n])),
    [positioned],
  );

  const selectedNode = positionedBySlug.get(selectedSlug) ?? centerNode;
  const selectedRelation = useMemo(
    () => connections.find((c) => c.node.slug === selectedSlug)?.relationLabel ?? 'Leitura atual',
    [connections, selectedSlug],
  );

  if (!centerNode || uniqueNeighbors.length === 0) return null;

  const handleKeyDown = (e: KeyboardEvent<SVGGElement>, node: PositionedGraphNode) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      setSelectedSlug(node.slug);
    } else if (e.key === ' ') {
      e.preventDefault();
    }
  };

  const handleKeyUp = (e: KeyboardEvent<SVGGElement>, node: PositionedGraphNode) => {
    if (e.key === ' ') {
      setSelectedSlug(node.slug);
    }
  };

  return (
    <section
      aria-labelledby="titulo-grafo-local"
      data-testid="local-knowledge-graph"
      className="no-print mt-12 border-t border-[color:var(--color-border)] pt-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="titulo-grafo-local"
            className="font-mono text-xs font-semibold tracking-[0.14em] uppercase text-[var(--color-ink-muted)]"
          >
            Grafo local de conexões
          </h2>
          <p className="mt-0.5 font-serif text-sm text-[var(--color-ink-secondary)]">
            {uniqueNeighbors.length}{' '}
            {uniqueNeighbors.length === 1 ? 'item conectado' : 'itens conectados'} diretamente a
            esta leitura
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Formato do grafo local"
            className="inline-flex rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] p-0.5"
          >
            <button
              type="button"
              aria-pressed={mode === 'graph'}
              data-testid="local-graph-mode-visual"
              onClick={() => setMode('graph')}
              className={`inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-sm px-2.5 font-mono text-[11px] transition-colors ${
                mode === 'graph'
                  ? 'bg-[color:var(--color-accent)] font-semibold text-[var(--color-accent-ink)]'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
              }`}
            >
              <Network className="h-3 w-3" aria-hidden="true" />
              <span>Grafo</span>
            </button>
            <button
              type="button"
              aria-pressed={mode === 'list'}
              data-testid="local-graph-mode-list"
              onClick={() => setMode('list')}
              className={`inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-sm px-2.5 font-mono text-[11px] transition-colors ${
                mode === 'list'
                  ? 'bg-[color:var(--color-accent)] font-semibold text-[var(--color-accent-ink)]'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
              }`}
            >
              <List className="h-3 w-3" aria-hidden="true" />
              <span>Lista</span>
            </button>
          </div>

          <a
            href={`/mapa-do-conhecimento/?conceito=${centerSlug}`}
            data-testid="local-graph-open-global"
            className="inline-flex min-h-8 items-center gap-1 font-mono text-xs font-medium text-[var(--color-accent)] underline-offset-4 hover:underline"
          >
            <span>Mapa completo →</span>
          </a>
        </div>
      </div>

      {mode === 'graph' ? (
        <div className="mt-4 overflow-hidden rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)]">
          <svg
            role="group"
            aria-label={`Conexões diretas de ${centerNode.title}`}
            viewBox={`0 0 ${LOCAL_W} ${LOCAL_H}`}
            className="block h-64 w-full sm:h-80"
          >
            {/* Malha editorial pontilhada de fundo */}
            <defs>
              <pattern
                id={patternId}
                width="22"
                height="22"
                patternUnits="userSpaceOnUse"
              >
                <circle
                  cx="11"
                  cy="11"
                  r="1"
                  fill="var(--color-border-strong)"
                  opacity="0.48"
                />
              </pattern>
            </defs>
            <rect
              width={LOCAL_W}
              height={LOCAL_H}
              fill={`url(#${patternId})`}
              aria-hidden="true"
            />
            {/* Arestas conectadas ao nó central */}
            <g aria-hidden="true">
              {positioned
                .filter((n) => n.slug !== centerSlug)
                .map((neighbor) => {
                  const centerPos = positionedBySlug.get(centerSlug);
                  if (!centerPos) return null;
                  const isFocusedEdge = neighbor.slug === selectedSlug;
                  return (
                    <line
                      key={neighbor.slug}
                      x1={centerPos.x}
                      y1={centerPos.y}
                      x2={neighbor.x}
                      y2={neighbor.y}
                      stroke={isFocusedEdge ? 'var(--color-accent)' : 'var(--color-border-strong)'}
                      strokeWidth={isFocusedEdge ? 2 : 1.1}
                      opacity={isFocusedEdge ? 1 : 0.7}
                    />
                  );
                })}
            </g>

            {/* Nós interativos (sem <text> interno para conformidade WCAG 2.5.3) */}
            <g>
              {positioned.map((node) => {
                const isCenter = node.slug === centerSlug;
                const isSelected = node.slug === selectedSlug;
                const isDone = completedSlugs.has(node.slug);

                return (
                  <g
                    key={node.slug}
                    role="button"
                    tabIndex={0}
                    data-local-node={node.slug}
                    aria-label={`${node.title}, ${NODE_TYPE_LABELS[node.type]}${isDone ? ', concluído' : ''}`}
                    transform={`translate(${node.x.toFixed(1)} ${node.y.toFixed(1)})`}
                    onClick={() => setSelectedSlug(node.slug)}
                    onDoubleClick={() => {
                      if (!isCenter) window.location.assign(node.href);
                    }}
                    onKeyDown={(e) => handleKeyDown(e, node)}
                    onKeyUp={(e) => handleKeyUp(e, node)}
                    className="cursor-pointer outline-none"
                  >
                    {isDone && (
                      <circle
                        r={node.radius + 4.5}
                        fill="none"
                        stroke="var(--color-success)"
                        strokeWidth={2}
                      />
                    )}
                    {isSelected && (
                      <circle
                        r={node.radius + (isDone ? 8 : 5)}
                        fill="none"
                        stroke="var(--color-accent)"
                        strokeWidth={1.8}
                      />
                    )}
                    <circle
                      r={node.radius}
                      fill={`var(--cat-${node.token}-bg)`}
                      stroke="var(--color-bg-elevated)"
                      strokeWidth={isCenter ? 2.8 : 1.8}
                    />
                    {isDone && (
                      <path
                        d="M-3.5 0.2 L-1 2.7 L3.8 -2.5"
                        fill="none"
                        stroke={`var(--cat-${node.token}-ink)`}
                        strokeWidth={1.8}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      />
                    )}
                  </g>
                );
              })}
            </g>

            {/* Camada de rótulos sempre acima das formas */}
            <g aria-hidden="true" className="pointer-events-none">
              {positioned.map((node) => {
                const isCenter = node.slug === centerSlug;
                const isSelected = node.slug === selectedSlug;
                return (
                  <text
                    key={`local-label-${node.slug}`}
                    x={node.x}
                    y={node.y + node.radius + 14}
                    textAnchor="middle"
                    fontSize={isCenter ? 11.5 : 10}
                    fontWeight={isCenter || isSelected ? 600 : 500}
                    fill="var(--color-ink)"
                    style={{
                      paintOrder: 'stroke',
                      stroke: 'var(--color-bg-elevated)',
                      strokeWidth: 3.2,
                      strokeLinejoin: 'round',
                    }}
                  >
                    {truncateLabel(node.title, isCenter ? 26 : 19)}
                  </text>
                );
              })}
            </g>
          </svg>

          {selectedNode && (
            <div
              role="status"
              aria-live="polite"
              data-testid="local-graph-detail"
              className="flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--color-border)] bg-[color:var(--color-bg-subtle)] px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] tracking-[0.1em] uppercase text-[var(--color-ink-muted)]">
                  {selectedRelation} · {NODE_TYPE_LABELS[selectedNode.type]}
                  {completedSlugs.has(selectedNode.slug) && (
                    <span className="ml-1.5 font-semibold text-[var(--color-ink)]">
                      · ✓ Concluído
                    </span>
                  )}
                </p>
                <p className="mt-0.5 truncate font-display text-base font-semibold text-[var(--color-ink)]">
                  {selectedNode.title}
                </p>
              </div>
              {selectedNode.slug !== centerSlug && (
                <a
                  href={selectedNode.href}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-sm bg-[color:var(--color-ink)] px-3.5 font-mono text-xs font-semibold text-[var(--color-bg)] transition-colors hover:bg-[color:var(--color-accent)] hover:text-[var(--color-accent-ink)]"
                >
                  <span>Abrir</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      ) : (
        <ul
          data-testid="local-graph-list"
          className="mt-4 divide-y divide-[color:var(--color-border)] rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)]"
        >
          {connections.map((conn) => {
            const done = completedSlugs.has(conn.node.slug);
            return (
              <li
                key={`${conn.direction}-${conn.edgeType}-${conn.node.slug}`}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
              >
                <div className="min-w-0">
                  <span className="font-mono text-[10px] uppercase text-[var(--color-ink-muted)]">
                    {conn.relationLabel} · {NODE_TYPE_LABELS[conn.node.type]}
                  </span>
                  <a
                    href={conn.node.href}
                    className="mt-0.5 block font-display text-base font-semibold text-[var(--color-ink)] underline-offset-4 hover:text-[var(--color-accent)] hover:underline"
                  >
                    {conn.node.title}
                  </a>
                </div>
                {done && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--color-success)]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Concluído</span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
