import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeftRight, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  TIMELINE_CATEGORY_FILTERS,
  filterMilestonesByCategory,
  findAdjacentMilestoneSlug,
  findSynchronizedMilestoneSlugs,
  formatYearSpan,
  groupMilestonesByYear,
  resolveInitialMilestoneSlug,
  type TimelineFilterValue,
  type TimelineMilestoneItem,
} from '../../lib/timeline';
import { TimelineIsotypeExplorer } from './TimelineIsotypeExplorer';

interface Props {
  milestones: TimelineMilestoneItem[];
}

function ExplorerPanelBody({
  milestone,
  synchronizedItems,
  onSelectMilestone,
  headingLevel = 'h2',
}: {
  milestone: TimelineMilestoneItem;
  synchronizedItems: TimelineMilestoneItem[];
  onSelectMilestone: (slug: string, options?: { scrollCard?: boolean }) => void;
  headingLevel?: 'h2' | 'h3';
}) {
  const Heading = headingLevel;
  const catText = `var(--cat-${milestone.token}-text)`;
  const trackLabel = milestone.track === 'teorico' ? 'Marco Teórico' : 'Marco Histórico';
  const subjectLabel = milestone.track === 'teorico' ? 'Autor' : 'Sujeito histórico';
  const placeLabel = milestone.track === 'teorico' ? 'Publicação' : 'Contexto';

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-0">
      {/* Coluna esquerda: Síntese editorial + metadados + CTAs */}
      <div className="flex flex-col justify-between gap-5 lg:border-r lg:border-[var(--color-border)] lg:pr-8">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.14em] uppercase">
            <span style={{ color: catText }}>
              Explorador ISOTYPE · {milestone.categoryTitle}
            </span>
            <span
              aria-hidden="true"
              className="text-[var(--color-border-strong)]"
            >
              /
            </span>
            <span className="text-[var(--color-ink-muted)]">{trackLabel}</span>
          </div>

          <Heading className="mt-2 font-display text-2xl leading-snug font-semibold text-[var(--color-ink)] sm:text-[1.7rem]">
            {milestone.isotype.titulo_explorador}
          </Heading>

          <p className="mt-3 font-serif text-base leading-relaxed text-[var(--color-ink-secondary)]">
            {milestone.summary}
          </p>

          <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-2.5 border-y border-[var(--color-border)] py-3.5 text-xs sm:grid-cols-2">
            <div>
              <dt className="inline font-mono text-[11px] text-[var(--color-ink-muted)]">
                {subjectLabel}:{' '}
              </dt>
              <dd className="inline font-sans font-semibold text-[var(--color-ink)]">
                {milestone.subtitle}
              </dd>
            </div>
            <div>
              <dt className="inline font-mono text-[11px] text-[var(--color-ink-muted)]">
                Conceito:{' '}
              </dt>
              <dd className="inline font-sans font-semibold text-[var(--color-ink)]">
                {milestone.highlightConcept}
              </dd>
            </div>
            <div>
              <dt className="inline font-mono text-[11px] text-[var(--color-ink-muted)]">
                {placeLabel}:{' '}
              </dt>
              <dd className="inline font-sans font-medium text-[var(--color-ink-secondary)]">
                {milestone.publicationPlace}
              </dd>
            </div>
            <div>
              <dt className="inline font-mono text-[11px] text-[var(--color-ink-muted)]">
                Impacto:{' '}
              </dt>
              <dd className="inline font-sans font-medium text-[var(--color-ink-secondary)]">
                {milestone.impact}
              </dd>
            </div>
          </dl>

          {synchronizedItems.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--color-ink-muted)]">
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                Sincronia dialética:
              </span>
              {synchronizedItems.map((pair) => (
                <button
                  key={pair.slug}
                  type="button"
                  onClick={() => onSelectMilestone(pair.slug, { scrollCard: true })}
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--color-ink)] transition-colors duration-[var(--duration-micro)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                >
                  <span>
                    {pair.year} · {pair.shortTitle}
                  </span>
                  <span className="text-[10px] uppercase text-[var(--color-ink-muted)]">
                    ({pair.track === 'teorico' ? 'Teórico' : 'Histórico'})
                  </span>
                </button>
              ))}
            </div>
          )}

          {milestone.concepts.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[11px] text-[var(--color-ink-muted)]">
                Conceitos-chave:
              </span>
              {milestone.concepts.map((concept) => (
                <a
                  key={concept.slug}
                  href={concept.href}
                  className="inline-flex min-h-7 items-center rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-subtle)] px-2 font-mono text-[11px] text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                >
                  {concept.title}
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {milestone.primaryCta && (
            <a
              href={milestone.primaryCta.href}
              data-testid="explorer-primary-cta"
              className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-[var(--color-ink)] px-5 py-2.5 font-sans text-sm font-semibold text-[var(--color-bg)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-ink)]"
            >
              <span>{milestone.primaryCta.label}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}

          {milestone.relatedWorks
            .filter((work) => work.href !== milestone.primaryCta?.href)
            .slice(0, 2)
            .map((work) => (
              <a
                key={work.slug}
                href={work.href}
                className="inline-flex min-h-11 items-center rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3.5 py-2 font-mono text-xs font-medium text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
              >
                {work.title} →
              </a>
            ))}
        </div>
      </div>

      {/* Coluna direita: Diagrama ISOTYPE interativo */}
      <div className="lg:pl-8">
        <TimelineIsotypeExplorer
          config={milestone.isotype}
          token={milestone.token}
          milestoneSlug={milestone.slug}
        />
      </div>
    </div>
  );
}

export function DialecticalTimeline({ milestones }: Props) {
  const reduced = Boolean(useReducedMotion());
  const [activeCategory, setActiveCategory] = useState<TimelineFilterValue>('todos');
  const [selectedSlug, setSelectedSlug] = useState<string>(() =>
    resolveInitialMilestoneSlug(milestones),
  );
  const [isMobileExpanded, setIsMobileExpanded] = useState(true);
  const [canScrollStart, setCanScrollStart] = useState(false);
  const [canScrollEnd, setCanScrollEnd] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const momentumRafRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    anchorX: number;
    anchorScrollLeft: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    anchorX: 0,
    anchorScrollLeft: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);

  const cancelMomentum = useCallback(() => {
    if (momentumRafRef.current !== null) {
      window.cancelAnimationFrame(momentumRafRef.current);
      momentumRafRef.current = null;
    }
  }, []);

  const visibleMilestones = useMemo(
    () => filterMilestonesByCategory(milestones, activeCategory),
    [milestones, activeCategory],
  );

  const yearColumns = useMemo(
    () => groupMilestonesByYear(visibleMilestones),
    [visibleMilestones],
  );

  const effectiveSelectedSlug = useMemo(() => {
    if (visibleMilestones.some((item) => item.slug === selectedSlug)) {
      return selectedSlug;
    }
    return resolveInitialMilestoneSlug(visibleMilestones);
  }, [visibleMilestones, selectedSlug]);

  const activeMilestone = useMemo(
    () =>
      visibleMilestones.find((item) => item.slug === effectiveSelectedSlug) ??
      visibleMilestones[0] ??
      null,
    [visibleMilestones, effectiveSelectedSlug],
  );

  const synchronizedSlugs = useMemo(
    () =>
      activeMilestone
        ? findSynchronizedMilestoneSlugs(milestones, activeMilestone.slug)
        : new Set<string>(),
    [milestones, activeMilestone],
  );

  const synchronizedItems = useMemo(
    () => milestones.filter((item) => synchronizedSlugs.has(item.slug)),
    [milestones, synchronizedSlugs],
  );

  const updateScrollAffordances = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollStart(el.scrollLeft > 4);
    setCanScrollEnd(maxScroll - el.scrollLeft > 4);
  }, []);

  const scrollCardIntoView = useCallback(
    (slug: string) => {
      cancelMomentum();
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const card = scroller.querySelector<HTMLElement>(`[data-milestone-slug="${slug}"]`);
      if (card && typeof card.scrollIntoView === 'function') {
        card.scrollIntoView({
          behavior: reduced ? 'auto' : 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      }
    },
    [reduced, cancelMomentum],
  );

  const selectMilestone = useCallback(
    (slug: string, options?: { scrollCard?: boolean; updateHash?: boolean }) => {
      // Se o marco clicado (ex.: par sincronizado) estiver fora do filtro atual, volta para "Todos"
      if (activeCategory !== 'todos' && !visibleMilestones.some((m) => m.slug === slug)) {
        setActiveCategory('todos');
      }
      setSelectedSlug(slug);
      setIsMobileExpanded(true);
      if (options?.updateHash !== false && typeof window !== 'undefined') {
        window.history.replaceState(null, '', `#${slug}`);
      }
      if (options?.scrollCard) {
        window.requestAnimationFrame(() => scrollCardIntoView(slug));
      }
    },
    [activeCategory, visibleMilestones, scrollCardIntoView],
  );

  // Resolve deep-link inicial via hash (#slug) e mudanças de hash
  useEffect(() => {
    const applyHash = () => {
      const hashSlug = window.location.hash.replace(/^#/, '').trim();
      if (!hashSlug) return;
      if (milestones.some((m) => m.slug === hashSlug)) {
        setActiveCategory('todos');
        setSelectedSlug(hashSlug);
        setIsMobileExpanded(true);
        window.requestAnimationFrame(() => scrollCardIntoView(hashSlug));
      }
    };

    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, [milestones, scrollCardIntoView]);

  // Monitora scrollability do trilho horizontal (fallback para browsers sem animation-timeline)
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    updateScrollAffordances();
    const onScroll = () => updateScrollAffordances();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelMomentum();
    };
  }, [updateScrollAffordances, yearColumns.length, cancelMomentum]);

  const handleTrackKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (visibleMilestones.length === 0) return;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = findAdjacentMilestoneSlug(visibleMilestones, effectiveSelectedSlug, 1);
      selectMilestone(next, { scrollCard: true });
      const nextBtn = scrollerRef.current?.querySelector<HTMLButtonElement>(
        `[data-milestone-slug="${next}"]`,
      );
      nextBtn?.focus({ preventScroll: true });
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = findAdjacentMilestoneSlug(visibleMilestones, effectiveSelectedSlug, -1);
      selectMilestone(prev, { scrollCard: true });
      const prevBtn = scrollerRef.current?.querySelector<HTMLButtonElement>(
        `[data-milestone-slug="${prev}"]`,
      );
      prevBtn?.focus({ preventScroll: true });
    } else if (event.key === 'Home') {
      event.preventDefault();
      const first = visibleMilestones[0].slug;
      selectMilestone(first, { scrollCard: true });
      scrollerRef.current
        ?.querySelector<HTMLButtonElement>(`[data-milestone-slug="${first}"]`)
        ?.focus({ preventScroll: true });
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = visibleMilestones[visibleMilestones.length - 1].slug;
      selectMilestone(last, { scrollCard: true });
      scrollerRef.current
        ?.querySelector<HTMLButtonElement>(`[data-milestone-slug="${last}"]`)
        ?.focus({ preventScroll: true });
    }
  };

  // Arraste suave 1:1 em tempo real no trilho horizontal + inércia física leve ao soltar
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;
    cancelMomentum();
    const now = performance.now();
    dragStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      anchorX: event.clientX,
      anchorScrollLeft: scroller.scrollLeft,
      lastX: event.clientX,
      lastTime: now,
      velocity: 0,
      moved: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const scroller = scrollerRef.current;
    if (!drag.active || !scroller) return;

    const now = performance.now();
    if (!drag.moved) {
      if (Math.abs(event.clientX - drag.startX) <= 4) return;
      drag.moved = true;
      drag.anchorX = event.clientX;
      drag.anchorScrollLeft = scroller.scrollLeft;
      drag.lastX = event.clientX;
      drag.lastTime = now;
      drag.velocity = 0;
      setIsDragging(true);
      if (drag.pointerId !== null) {
        try {
          scroller.setPointerCapture(drag.pointerId);
        } catch {
          // Alguns ambientes (ex.: testes jsdom) não implementam setPointerCapture
        }
      }
    }

    event.preventDefault();
    const nextScrollLeft = drag.anchorScrollLeft - (event.clientX - drag.anchorX);
    scroller.scrollLeft = nextScrollLeft;

    const dt = now - drag.lastTime;
    if (dt > 0) {
      const instantVelocity = (drag.lastX - event.clientX) / dt;
      drag.velocity = drag.velocity * 0.55 + instantVelocity * 0.45;
      drag.lastX = event.clientX;
      drag.lastTime = now;
    }
  };

  const handlePointerEnd = () => {
    const drag = dragStateRef.current;
    const scroller = scrollerRef.current;
    if (!drag.active) return;

    const wasMoved = drag.moved;
    const releaseVelocity = drag.velocity;
    const timeSinceLastMove = performance.now() - drag.lastTime;

    if (scroller && drag.pointerId !== null) {
      try {
        if (scroller.hasPointerCapture?.(drag.pointerId)) {
          scroller.releasePointerCapture(drag.pointerId);
        }
      } catch {
        // Ignora erro caso a captura já tenha sido encerrada pelo navegador
      }
    }

    drag.active = false;
    drag.moved = false;
    drag.pointerId = null;
    drag.velocity = 0;
    setIsDragging(false);

    if (wasMoved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);

      // Inércia suave após soltar o arraste (desligada se o usuário parou antes de soltar ou prefere movimento reduzido)
      if (!reduced && scroller && timeSinceLastMove < 80 && Math.abs(releaseVelocity) > 0.08) {
        let currentVelocity = Math.max(-2.4, Math.min(2.4, releaseVelocity));
        let prevTime = performance.now();

        const step = (now: number) => {
          const dt = Math.min(32, Math.max(1, now - prevTime));
          prevTime = now;
          const prevLeft = scroller.scrollLeft;
          scroller.scrollLeft = prevLeft + currentVelocity * dt;
          currentVelocity *= Math.pow(0.92, dt / 16);

          const hitEdge = Math.abs(scroller.scrollLeft - prevLeft) < 0.1;
          if (Math.abs(currentVelocity) > 0.02 && !hitEdge) {
            momentumRafRef.current = window.requestAnimationFrame(step);
          } else {
            momentumRafRef.current = null;
          }
        };

        momentumRafRef.current = window.requestAnimationFrame(step);
      }
    }
  };

  const scrollHorizontalBy = (delta: number) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    cancelMomentum();
    scroller.scrollBy({ left: delta, behavior: reduced ? 'auto' : 'smooth' });
  };

  const theoreticalCount = visibleMilestones.filter((m) => m.track === 'teorico').length;
  const historicalCount = visibleMilestones.filter((m) => m.track === 'historico').length;
  const activeIdx = visibleMilestones.findIndex((m) => m.slug === effectiveSelectedSlug);
  const canStepPrev = activeIdx > 0;
  const canStepNext = activeIdx >= 0 && activeIdx < visibleMilestones.length - 1;

  return (
    <div data-testid="dialectical-timeline" className="space-y-6">
      {/* Barra de filtros por categoria (6 correntes + Todos) e navegação rápida */}
      <div className="flex flex-col gap-4 border-b border-[var(--color-border-strong)] pb-5 xl:flex-row xl:items-center xl:justify-between">
        <div
          role="group"
          aria-label="Filtrar marcos por categoria"
          className="flex flex-wrap items-center gap-2"
        >
          {TIMELINE_CATEGORY_FILTERS.map((filter) => {
            const isActive = activeCategory === filter.value;
            const activeStyle =
              isActive && filter.token
                ? {
                    backgroundColor: `var(--cat-${filter.token}-bg)`,
                    color: `var(--cat-${filter.token}-ink)`,
                    borderColor: `var(--cat-${filter.token}-bg)`,
                  }
                : undefined;

            return (
              <button
                key={filter.value}
                type="button"
                aria-pressed={isActive}
                data-filter-category={filter.value}
                onClick={() => setActiveCategory(filter.value)}
                style={activeStyle}
                className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-xs font-semibold transition-colors duration-[var(--duration-micro)] ${
                  isActive
                    ? filter.token
                      ? ''
                      : 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-bg)]'
                    : 'border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]'
                }`}
              >
                {filter.token && (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: isActive
                        ? `var(--cat-${filter.token}-ink)`
                        : `var(--cat-${filter.token}-bg)`,
                    }}
                  />
                )}
                <span>{filter.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 xl:justify-end">
          <p
            aria-live="polite"
            data-testid="timeline-count"
            className="font-mono text-xs text-[var(--color-ink-muted)]"
          >
            {visibleMilestones.length}{' '}
            {visibleMilestones.length === 1 ? 'marco' : 'marcos'} · {theoreticalCount}{' '}
            {theoreticalCount === 1 ? 'teórico' : 'teóricos'} · {historicalCount}{' '}
            {historicalCount === 1 ? 'histórico' : 'históricos'}
          </p>

          <div className="hidden items-center gap-1.5 md:flex">
            <button
              type="button"
              disabled={!canStepPrev}
              onClick={() => {
                const prev = findAdjacentMilestoneSlug(
                  visibleMilestones,
                  effectiveSelectedSlug,
                  -1,
                );
                selectMilestone(prev, { scrollCard: true });
              }}
              aria-label="Marco anterior"
              data-tooltip="Marco anterior (←)"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:border-[var(--color-ink)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!canStepNext}
              onClick={() => {
                const next = findAdjacentMilestoneSlug(
                  visibleMilestones,
                  effectiveSelectedSlug,
                  1,
                );
                selectMilestone(next, { scrollCard: true });
              }}
              aria-label="Próximo marco"
              data-tooltip="Próximo marco (→)"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:border-[var(--color-ink)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          DESKTOP & TABLET (>= 768px): Grid Suíço Dual-Track Sincronizado
         ===================================================================== */}
      <section
        aria-label="Linha do tempo horizontal sincronizada"
        className="hidden md:block"
        data-testid="timeline-desktop-rail"
      >
        <div className="timeline-swiss-grid relative overflow-hidden rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)]">
          {/* Cabeçalhos fixos das duas trilhas */}
          <div className="flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)]/90 px-4 py-2 font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[var(--color-ink-muted)]">
            <span>Marcos Teóricos (acima) × Marcos Históricos (abaixo)</span>
            <span className="hidden lg:inline">
              Use clique, arraste ou setas ← → do teclado para navegar
            </span>
          </div>

          {/* Botões discretos de rolagem lateral quando há overflow */}
          {canScrollStart && (
            <button
              type="button"
              onClick={() => scrollHorizontalBy(-360)}
              aria-label="Rolar linha do tempo para a esquerda"
              data-tooltip="Rolar para anos anteriores"
              className="absolute top-1/2 left-2.5 z-20 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-ink)] shadow-[var(--shadow-card)] transition-colors duration-[var(--duration-micro)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          {canScrollEnd && (
            <button
              type="button"
              onClick={() => scrollHorizontalBy(360)}
              aria-label="Rolar linha do tempo para a direita"
              data-tooltip="Rolar para anos seguintes"
              data-tooltip-pos="left"
              className="absolute top-1/2 right-2.5 z-20 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-ink)] shadow-[var(--shadow-card)] transition-colors duration-[var(--duration-micro)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          )}

          {/* Container com rolagem horizontal nativa, drag contínuo 1:1 e fades CSS */}
          <div
            ref={scrollerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onWheel={cancelMomentum}
            data-testid="timeline-scroller"
            data-dragging={isDragging ? 'true' : 'false'}
            className={`timeline-scroller ${canScrollStart ? 'more-start' : ''} ${canScrollEnd ? 'more-end' : ''} ${isDragging ? 'cursor-grabbing select-none' : 'cursor-grab'} overflow-x-auto`}
          >
            <div className="relative min-w-max px-8 pt-4 pb-6">
              {/* Rótulo da trilha superior (permanece visível durante rolagem horizontal) */}
              <p className="sticky left-8 mb-2 inline-block font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[var(--color-ink-muted)]">
                Marcos Teóricos
              </p>

              {/* Grid de colunas sincronizadas por ano */}
              <div
                className="grid items-stretch"
                style={{
                  gridTemplateColumns: `repeat(${Math.max(yearColumns.length, 1)}, minmax(14.5rem, 1fr))`,
                }}
              >
                {/* LINHA 1: Cards de Marcos Teóricos */}
                {yearColumns.map((col) => {
                  const hasSelectedInCol = col.theoretical.some(
                    (m) => m.slug === effectiveSelectedSlug,
                  );
                  return (
                    <div
                      key={`top-${col.year}`}
                      className="flex min-h-[7.25rem] flex-col justify-end border-r border-[var(--color-border)]/70 px-3 pb-0 last:border-r-0"
                    >
                      {col.theoretical.map((item) => {
                        const isSelected = item.slug === effectiveSelectedSlug;
                        const isSynced = synchronizedSlugs.has(item.slug);
                        const catText = `var(--cat-${item.token}-text)`;
                        const catBg = `var(--cat-${item.token}-bg)`;

                        return (
                          <div key={item.slug} className="flex flex-col items-center">
                            <button
                              type="button"
                              data-milestone-slug={item.slug}
                              data-track="teorico"
                              data-selected={isSelected ? 'true' : 'false'}
                              data-synced={isSynced ? 'true' : 'false'}
                              aria-pressed={isSelected}
                              onKeyDown={handleTrackKeyDown}
                              onClick={() => {
                                if (suppressClickRef.current) return;
                                selectMilestone(item.slug, { scrollCard: true });
                              }}
                              style={
                                isSelected
                                  ? {
                                      borderColor: catText,
                                      backgroundColor: `color-mix(in srgb, ${catBg} 9%, var(--color-bg-elevated))`,
                                    }
                                  : isSynced
                                    ? { borderColor: catText }
                                    : undefined
                              }
                              className={`group w-full cursor-pointer rounded-sm border px-3.5 py-2.5 text-left transition-[transform,border-color,background-color,box-shadow] duration-[var(--duration-micro)] active:scale-[0.985] ${
                                isSelected
                                  ? 'border-2 shadow-[var(--shadow-card)]'
                                  : isSynced
                                    ? 'border-dashed bg-[var(--color-bg-elevated)] hover:shadow-[var(--shadow-card)]'
                                    : 'border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] hover:-translate-y-0.5 hover:border-[var(--color-ink)] hover:shadow-[var(--shadow-card)]'
                              }`}
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span
                                  className="font-mono text-xs font-bold tabular-nums"
                                  style={{ color: isSelected ? catText : 'var(--color-ink)' }}
                                >
                                  {formatYearSpan(item.year, item.endYear)}
                                </span>
                                {isSynced && (
                                  <span
                                    className="font-mono text-[9px] font-semibold tracking-wider uppercase"
                                    style={{ color: catText }}
                                  >
                                    Par dialético
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 font-sans text-[13px] leading-snug font-semibold text-[var(--color-ink)]">
                                {item.shortTitle}
                              </p>
                              <p className="mt-0.5 font-sans text-[11px] text-[var(--color-ink-muted)]">
                                {item.subtitle}
                              </p>
                            </button>

                            {/* Haste vertical ligando o card ao eixo central */}
                            <span
                              aria-hidden="true"
                              className="block w-[1.5px] transition-colors duration-[var(--duration-micro)]"
                              style={{
                                height: '1.25rem',
                                backgroundColor: isSelected
                                  ? catText
                                  : hasSelectedInCol
                                    ? catText
                                    : 'var(--color-border-strong)',
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  );
                })}

                {/* LINHA 2: Eixo Cronológico Central (Régua Suíça) */}
                {yearColumns.map((col) => {
                  const selectedInTop = col.theoretical.find(
                    (m) => m.slug === effectiveSelectedSlug,
                  );
                  const selectedInBottom = col.historical.find(
                    (m) => m.slug === effectiveSelectedSlug,
                  );
                  const selectedInCol = selectedInTop ?? selectedInBottom;
                  const topDotColor = col.theoretical[0]
                    ? `var(--cat-${col.theoretical[0].token}-text)`
                    : undefined;
                  const bottomDotColor = col.historical[0]
                    ? `var(--cat-${col.historical[0].token}-text)`
                    : undefined;
                  const selectedColor = selectedInCol
                    ? `var(--cat-${selectedInCol.token}-text)`
                    : undefined;

                  return (
                    <div
                      key={`axis-${col.year}`}
                      className="timeline-ruler-band relative flex h-12 items-center justify-center border-y border-[var(--color-border-strong)] bg-[var(--color-bg-subtle)]/75 px-3"
                    >
                      {/* Ponto de conexão superior (marco teórico) */}
                      {topDotColor && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-[4.5px] left-1/2 h-2 w-2 -translate-x-1/2 rounded-full"
                          style={{ backgroundColor: topDotColor }}
                        />
                      )}

                      {/* Badge do ano */}
                      <span
                        className={`relative z-10 rounded-sm px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums transition-colors duration-[var(--duration-micro)] ${
                          selectedInCol
                            ? 'border bg-[var(--color-bg-elevated)] shadow-xs'
                            : 'bg-[var(--color-bg-subtle)] text-[var(--color-ink-secondary)]'
                        }`}
                        style={
                          selectedInCol
                            ? { color: selectedColor, borderColor: selectedColor }
                            : undefined
                        }
                      >
                        {col.year}
                      </span>

                      {/* Ponto de conexão inferior (marco histórico) */}
                      {bottomDotColor && (
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-[4.5px] left-1/2 h-2 w-2 -translate-x-1/2 rounded-full"
                          style={{ backgroundColor: bottomDotColor }}
                        />
                      )}
                    </div>
                  );
                })}

                {/* LINHA 3: Cards de Marcos Históricos */}
                {yearColumns.map((col) => {
                  const selectedInTop = col.theoretical.find(
                    (m) => m.slug === effectiveSelectedSlug,
                  );
                  const selectedInBottom = col.historical.find(
                    (m) => m.slug === effectiveSelectedSlug,
                  );
                  const selectedInCol = selectedInTop ?? selectedInBottom;
                  const selectedColor = selectedInCol
                    ? `var(--cat-${selectedInCol.token}-text)`
                    : undefined;

                  return (
                    <div
                      key={`bottom-${col.year}`}
                      className="relative flex min-h-[7.25rem] flex-col justify-start border-r border-[var(--color-border)]/70 px-3 pt-0 last:border-r-0"
                    >
                      {/* Linha contínua até a base quando o marco selecionado está nesta coluna (como no mockup 1867!) */}
                      {selectedInCol && col.historical.length === 0 && (
                        <span
                          aria-hidden="true"
                          className="mx-auto block w-[2px] flex-1"
                          style={{ backgroundColor: selectedColor }}
                        />
                      )}

                      {col.historical.map((item) => {
                        const isSelected = item.slug === effectiveSelectedSlug;
                        const isSynced = synchronizedSlugs.has(item.slug);
                        const catText = `var(--cat-${item.token}-text)`;
                        const catBg = `var(--cat-${item.token}-bg)`;

                        return (
                          <div key={item.slug} className="flex flex-1 flex-col items-center">
                            {/* Haste vertical ligando o eixo central ao card */}
                            <span
                              aria-hidden="true"
                              className="block w-[1.5px] transition-colors duration-[var(--duration-micro)]"
                              style={{
                                height: '1.25rem',
                                backgroundColor: isSelected
                                  ? catText
                                  : selectedInCol
                                    ? selectedColor
                                    : 'var(--color-border-strong)',
                              }}
                            />

                            <button
                              type="button"
                              data-milestone-slug={item.slug}
                              data-track="historico"
                              data-selected={isSelected ? 'true' : 'false'}
                              data-synced={isSynced ? 'true' : 'false'}
                              aria-pressed={isSelected}
                              onKeyDown={handleTrackKeyDown}
                              onClick={() => {
                                if (suppressClickRef.current) return;
                                selectMilestone(item.slug, { scrollCard: true });
                              }}
                              style={
                                isSelected
                                  ? {
                                      borderColor: catText,
                                      backgroundColor: `color-mix(in srgb, ${catBg} 9%, var(--color-bg-elevated))`,
                                    }
                                  : isSynced
                                    ? { borderColor: catText }
                                    : undefined
                              }
                              className={`group w-full cursor-pointer rounded-sm border px-3.5 py-2.5 text-left transition-[transform,border-color,background-color,box-shadow] duration-[var(--duration-micro)] active:scale-[0.985] ${
                                isSelected
                                  ? 'border-2 shadow-[var(--shadow-card)]'
                                  : isSynced
                                    ? 'border-dashed bg-[var(--color-bg-elevated)] hover:shadow-[var(--shadow-card)]'
                                    : 'border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] hover:translate-y-0.5 hover:border-[var(--color-ink)] hover:shadow-[var(--shadow-card)]'
                              }`}
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span
                                  className="font-mono text-xs font-bold tabular-nums"
                                  style={{ color: isSelected ? catText : 'var(--color-ink)' }}
                                >
                                  {formatYearSpan(item.year, item.endYear)}
                                </span>
                                {isSynced && (
                                  <span
                                    className="font-mono text-[9px] font-semibold tracking-wider uppercase"
                                    style={{ color: catText }}
                                  >
                                    Par dialético
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 font-sans text-[13px] leading-snug font-semibold text-[var(--color-ink)]">
                                {item.shortTitle}
                              </p>
                              <p className="mt-0.5 font-sans text-[11px] text-[var(--color-ink-muted)]">
                                {item.subtitle}
                              </p>
                            </button>

                            {isSelected && (
                              <span
                                aria-hidden="true"
                                className="mt-0 block min-h-4 w-[2px] flex-1"
                                style={{ backgroundColor: catText }}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Rótulo da trilha inferior (permanece visível durante rolagem horizontal) */}
              <p className="sticky left-8 mt-2 inline-block font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[var(--color-ink-muted)]">
                Marcos Históricos
              </p>
            </div>
          </div>
        </div>

        {/* Painel inferior: Explorador ISOTYPE sincronizado com o marco selecionado */}
        {activeMilestone && (
          <motion.section
            key={activeMilestone.slug}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            aria-label={`Explorador ISOTYPE: ${activeMilestone.title}`}
            data-testid="isotype-explorer-panel"
            data-active-milestone={activeMilestone.slug}
            className="mt-5 rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-6 shadow-[var(--shadow-card)] lg:p-8"
          >
            <ExplorerPanelBody
              milestone={activeMilestone}
              synchronizedItems={synchronizedItems}
              onSelectMilestone={selectMilestone}
              headingLevel="h2"
            />
          </motion.section>
        )}
      </section>

      {/* =====================================================================
          MOBILE (< 768px): Layout Vertical Dialético Limpo (sem overflow X)
          Marcado com data-pagefind-ignore para não duplicar índice estático
         ===================================================================== */}
      <section
        aria-label="Linha do tempo vertical"
        data-testid="timeline-mobile-list"
        data-pagefind-ignore="all"
        className="md:hidden"
      >
        <ol className="relative space-y-5 border-l-2 border-[var(--color-border-strong)] pl-4">
          {yearColumns.map((col) => {
            const colItems = [...col.theoretical, ...col.historical];
            return (
              <li key={`mobile-year-${col.year}`} className="relative space-y-3">
                {/* Marcador do ano na espinha vertical */}
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-[var(--color-bg)] bg-[var(--color-ink)]"
                  />
                  <span className="font-mono text-xs font-bold tabular-nums text-[var(--color-ink)]">
                    {col.year}
                  </span>
                  {col.hasBothTracks && (
                    <span className="rounded-sm bg-[var(--color-bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--color-ink-muted)]">
                      Teórico × Histórico
                    </span>
                  )}
                </div>

                {colItems.map((item) => {
                  const isSelected = isMobileExpanded && item.slug === effectiveSelectedSlug;
                  const catText = `var(--cat-${item.token}-text)`;
                  const catBg = `var(--cat-${item.token}-bg)`;
                  const itemSynced = milestones.filter((m) =>
                    findSynchronizedMilestoneSlugs(milestones, item.slug).has(m.slug),
                  );

                  return (
                    <div
                      key={`mobile-${item.slug}`}
                      className="overflow-hidden rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)]"
                      style={isSelected ? { borderColor: catText } : undefined}
                    >
                      <button
                        type="button"
                        data-mobile-milestone={item.slug}
                        aria-expanded={isSelected}
                        onClick={() => {
                          if (isSelected) {
                            setIsMobileExpanded(false);
                            return;
                          }
                          selectMilestone(item.slug);
                        }}
                        style={
                          isSelected
                            ? {
                                backgroundColor: `color-mix(in srgb, ${catBg} 9%, var(--color-bg-elevated))`,
                              }
                            : undefined
                        }
                        className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-semibold tracking-wider uppercase">
                            <span style={{ color: catText }}>{item.categoryShortTitle}</span>
                            <span aria-hidden="true" className="text-[var(--color-border-strong)]">
                              ·
                            </span>
                            <span className="text-[var(--color-ink-muted)]">
                              {item.track === 'teorico' ? 'Teórico' : 'Histórico'}
                            </span>
                          </div>
                          <p className="mt-0.5 font-display text-lg leading-snug font-semibold text-[var(--color-ink)]">
                            {formatYearSpan(item.year, item.endYear)} · {item.shortTitle}
                          </p>
                          <p className="font-sans text-xs text-[var(--color-ink-muted)]">
                            {item.subtitle}
                          </p>
                        </div>

                        <span
                          aria-hidden="true"
                          className="shrink-0 font-mono text-xs font-semibold"
                          style={{ color: isSelected ? catText : 'var(--color-ink-muted)' }}
                        >
                          {isSelected ? '−' : '+'}
                        </span>
                      </button>

                      {isSelected && (
                        <div
                          data-testid="mobile-isotype-explorer"
                          className="border-t border-[var(--color-border)] p-4"
                        >
                          <ExplorerPanelBody
                            milestone={item}
                            synchronizedItems={itemSynced}
                            onSelectMilestone={selectMilestone}
                            headingLevel="h2"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
