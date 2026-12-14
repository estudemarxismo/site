import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { SECTIONS, DEFAULT_SECTION_ID, type Section } from '../../data/sections';
import type { GraphEdge, GraphNode } from '../../lib/content-graph';
import type { CategoriaPrincipal } from '../../lib/content-schemas';
import { extractCategorySubgraph, type CategorySubgraph } from '../../lib/graph-layout';
import { STUDY_DATA_CHANGED_EVENT, studyStorage } from '../../lib/study-storage';
import { ConceptGraph } from './ConceptGraph';
import { readLastSection, saveLastSection } from '../../lib/last-section';

interface Props {
  sections?: readonly Section[];
  defaultId?: string;
  /** Nós reais do grafo de conteúdo (injetados pela Home a partir de `getContentBundle()`). */
  graphNodes?: readonly GraphNode[];
  /** Arestas reais do grafo de conteúdo. */
  graphEdges?: readonly GraphEdge[];
}

export function AtlasAccordionHome({
  sections = SECTIONS,
  defaultId = DEFAULT_SECTION_ID,
  graphNodes,
  graphEdges,
}: Props) {
  const [activeId, setActiveId] = useState<string | null>(defaultId);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const [instant, setInstant] = useState(false);
  const [completedSlugs, setCompletedSlugs] = useState<Set<string>>(() => new Set());

  const syncProgress = useCallback(async () => {
    const progress = await studyStorage.getAllProgress();
    const next = new Set(progress.filter((p) => p.completed).map((p) => p.slug));
    setCompletedSlugs((prev) => {
      if (prev.size === next.size && [...next].every((slug) => prev.has(slug))) {
        return prev;
      }
      return next;
    });
  }, []);

  useEffect(() => {
    void syncProgress();
    const onChanged = () => {
      void syncProgress();
    };
    window.addEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
  }, [syncProgress]);

  const subgraphsBySection = useMemo(() => {
    const map = new Map<string, CategorySubgraph>();
    if (!graphNodes || graphNodes.length === 0) return map;
    const safeEdges = graphEdges ?? [];
    for (const section of sections) {
      map.set(
        section.id,
        extractCategorySubgraph(graphNodes, safeEdges, section.id as CategoriaPrincipal),
      );
    }
    return map;
  }, [sections, graphNodes, graphEdges]);

  // Restaura a última seção visitada (somente no cliente, após a hidratação, para evitar mismatch com o SSR).
  useEffect(() => {
    const saved = readLastSection(sections.map((s) => s.id));
    if (saved && saved !== defaultId) {
      setInstant(true);
      setActiveId(saved);
    }
  }, [sections, defaultId]);

  useEffect(() => {
    if (!instant) return;
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setInstant(false)));
    return () => cancelAnimationFrame(raf);
  }, [instant]);

  const noneOpen = activeId === null;

  const focusAt = useCallback((index: number) => {
    buttons.current[index]?.focus();
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = sections.length - 1;
    let next: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    if (next !== null) {
      e.preventDefault();
      focusAt(next);
    }
  };

  return (
    <div
      className="flex flex-col gap-px overflow-hidden border border-[var(--color-border-strong)] bg-[var(--color-border-strong)] lg:h-[38.5rem] lg:flex-row"
      data-testid="atlas-accordion"
      data-atlas-accordion
      data-none-open={noneOpen}
      data-instant={instant}
    >
      {sections.map((section, index) => {
        const active = section.id === activeId;
        const panelId = `panel-${section.id}`;
        const buttonId = `tab-${section.id}`;
        const bg = `var(--cat-${section.token}-bg)`;
        const ink = `var(--cat-${section.token}-ink)`;
        const textVar = `--cat-${section.token}-text`;

        return (
          <section
            key={section.id}
            data-active={active}
            aria-label={`Seção ${section.number}: ${section.title}`}
            className="atlas-section relative flex min-h-14 min-w-0 flex-col overflow-hidden bg-[var(--color-bg-elevated)] lg:flex-row"
          >
            <h2 className="m-0 flex lg:contents">
              <button
                ref={(el) => {
                  buttons.current[index] = el;
                }}
                id={buttonId}
                type="button"
                aria-expanded={active}
                aria-controls={panelId}
                onClick={() => {
                  setActiveId(active ? null : section.id);
                  if (!active) saveLastSection(section.id);
                }}
                onKeyDown={(e) => onKeyDown(e, index)}
                className={`flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 text-left font-mono text-xs font-medium tracking-[0.14em] uppercase transition-[filter] duration-[var(--duration-micro)] hover:brightness-110 lg:h-full lg:shrink-0 lg:transition-[width] lg:duration-[460ms] lg:ease-[var(--ease-swiss-out)] ${active ? 'lg:w-[4.5rem]' : noneOpen ? 'lg:w-full' : 'lg:w-[4.5rem]'} lg:flex-col lg:justify-between lg:px-0 lg:py-5 lg:text-center`}
                style={{ backgroundColor: bg, color: ink }}
              >
                <span className={`text-base font-semibold ${noneOpen ? 'lg:text-5xl' : ''}`}>
                  {section.number}
                </span>
                <span
                  className={`flex-1 lg:flex-none lg:[writing-mode:vertical-rl] lg:rotate-180 ${noneOpen ? 'lg:text-3xl lg:tracking-[0.2em]' : ''}`}
                >
                  <span aria-hidden="true">{section.shortTitle}</span>
                  <span className="sr-only">{section.title}</span>
                </span>
                <span aria-hidden="true" className="text-base lg:hidden">
                  {active ? '−' : '+'}
                </span>
              </button>
            </h2>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              inert={!active}
              className="atlas-panel min-w-0 overflow-hidden"
            >
              <div className="atlas-panel-inner">
                <div className="flex h-full min-w-0 flex-col justify-between gap-4 p-5 sm:p-6 lg:min-w-[28rem] lg:p-7">
                  <header>
                    <p
                      className="font-mono text-xs tracking-[0.14em] uppercase"
                      style={{ color: `var(${textVar})` }}
                    >
                      {section.number} // {section.title}
                    </p>
                    <p className="mt-1.5 max-w-2xl font-serif text-base leading-snug text-[var(--color-ink-secondary)] sm:text-lg">
                      {section.summary}
                    </p>
                  </header>

                  <ConceptGraph
                    categoryId={section.id as CategoriaPrincipal}
                    categoryTitle={section.title}
                    concepts={section.concepts}
                    nodes={subgraphsBySection.get(section.id)?.nodes}
                    edges={subgraphsBySection.get(section.id)?.edges}
                    allEdges={graphEdges}
                    completedSlugs={completedSlugs}
                    accentVar={textVar}
                    token={section.token}
                  />

                  <ul className="grid gap-3 sm:grid-cols-2">
                    {section.entries.map((entry) => {
                      const isReadingRoute =
                        entry.href.startsWith('/estudo/') || entry.href.startsWith('/analises/');
                      const morphSlug = isReadingRoute
                        ? entry.href.replace(/^\/(estudo|analises)\/|\/$/g, '')
                        : undefined;
                      const shouldMorph = Boolean(active && morphSlug);
                      return (
                        <li key={entry.title}>
                          <a
                            href={entry.href}
                            style={{ '--hov': `var(${textVar})` } as CSSProperties}
                            className="group block h-full rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-4 transition-[transform,box-shadow,border-color,background-color] duration-[var(--duration-ui)] ease-[var(--ease-swiss-out)] hover:-translate-y-1 hover:border-[color:var(--hov)] hover:bg-[var(--color-bg-subtle)] hover:shadow-[var(--shadow-card)] focus-visible:-translate-y-1 focus-visible:border-[color:var(--hov)]"
                          >
                            <span className="flex items-start justify-between gap-3 font-display text-lg leading-tight text-[var(--color-ink)]">
                              <span
                                data-study-title-slug={morphSlug}
                                className={`w-fit${shouldMorph ? ' study-title-morph' : ''}`}
                                style={
                                  shouldMorph
                                    ? ({
                                        viewTransitionName: `study-title-${morphSlug}`,
                                      } as CSSProperties)
                                    : undefined
                                }
                              >
                                {entry.title}
                              </span>
                              <span
                                aria-hidden="true"
                                className="translate-x-[-4px] text-[color:var(--hov)] opacity-0 transition-[opacity,transform] duration-[var(--duration-ui)] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                              >
                                →
                              </span>
                            </span>
                            <span className="mt-1 block font-mono text-xs text-[var(--color-ink-muted)]">
                              {entry.meta}
                            </span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
