import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { OPEN_SEARCH_EVENT } from './SearchTrigger';
import { READING_TIME_BUCKET_LABELS, type ReadingTimeBucket } from '../../lib/reading';
import {
  EMPTY_SEARCH_FILTERS,
  countActiveFilters,
  hasActiveFilters,
  loadSearchEngine,
  parseHighlightedExcerpt,
  type SearchEngine,
  type SearchFilterOptions,
  type SearchFilters,
  type SearchResultItem,
} from '../../lib/search';

const EMPTY_OPTIONS: SearchFilterOptions = {
  tipo: [],
  categoria: [],
  nivel: [],
  autor: [],
  year: [],
  readingTime: [],
};

const QUICK_SUGGESTIONS = ['mercadoria', 'mais-valia', 'fetichismo', 'luta de classes'] as const;

interface Props {
  engineLoader?: () => Promise<SearchEngine>;
}

function isPointOutsideRect(clientX: number, clientY: number, rect: DOMRect): boolean {
  return (
    clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom
  );
}

export function SearchModal({ engineLoader = loadSearchEngine }: Props) {
  const titleId = useId();
  const inputId = useId();
  const tipoId = useId();
  const categoriaId = useId();
  const nivelId = useId();
  const autorId = useId();
  const yearId = useId();
  const readingTimeId = useId();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultItemRefs = useRef<Array<HTMLLIElement | null>>([]);
  const navSourceRef = useRef<'keyboard' | 'mouse'>('mouse');
  const engineRef = useRef<SearchEngine | null>(null);
  const searchSeqRef = useRef(0);

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_SEARCH_FILTERS);
  const [options, setOptions] = useState<SearchFilterOptions>(EMPTY_OPTIONS);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loadingIndex, setLoadingIndex] = useState(false);
  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [engineKind, setEngineKind] = useState<'pagefind' | 'fallback' | null>(null);

  const openModal = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }
    setIsOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const closeModal = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
    setIsOpen(false);
  }, []);

  // Ouve evento global disparado pelo botão Buscar / Ctrl+K (alterna abrir/fechar)
  useEffect(() => {
    const onOpenEvent = () => {
      if (dialogRef.current?.open) {
        closeModal();
      } else {
        openModal();
      }
    };
    const onBeforeSwap = () => closeModal();

    window.addEventListener(OPEN_SEARCH_EVENT, onOpenEvent);
    document.addEventListener('astro:before-swap', onBeforeSwap);
    return () => {
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpenEvent);
      document.removeEventListener('astro:before-swap', onBeforeSwap);
    };
  }, [openModal, closeModal]);

  // Sincroniza estado ao fechar nativamente (Esc, closedby="any" ou botão) + fallback click-outside p/ Safari
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onClose = () => {
      dialog.returnValue = '';
      setIsOpen(false);
    };
    dialog.addEventListener('close', onClose);

    const supportsClosedBy =
      typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      if (!dialog.open) return;
      pressedOutside = isPointOutsideRect(e.clientX, e.clientY, dialog.getBoundingClientRect());
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!dialog.open) return;
      if (pressedOutside && isPointOutsideRect(e.clientX, e.clientY, dialog.getBoundingClientRect())) {
        closeModal();
      }
      pressedOutside = false;
    };

    if (!supportsClosedBy) {
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
    }

    return () => {
      dialog.removeEventListener('close', onClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      }
    };
  }, [closeModal]);

  // Carrega o índice Pagefind estritamente sob demanda na primeira abertura
  useEffect(() => {
    if (!isOpen || engineRef.current) return;
    let cancelled = false;
    setLoadingIndex(true);
    setErrorMsg(null);

    engineLoader()
      .then(async (engine) => {
        if (cancelled) return;
        engineRef.current = engine;
        setEngineKind(engine.kind);
        const filterOptions = await engine.getFilterOptions();
        if (!cancelled) {
          setOptions(filterOptions);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMsg('Não foi possível carregar o índice de busca agora.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingIndex(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, engineLoader]);

  // Executa busca com debounce suave sempre que query, filtros ou engine mudarem
  useEffect(() => {
    if (!isOpen) return;
    const engine = engineRef.current;
    if (!engine) return;

    const trimmed = query.trim();
    const active = hasActiveFilters(filters);

    if (!trimmed && !active) {
      setResults([]);
      setSearching(false);
      setActiveIndex(-1);
      return;
    }

    const seq = ++searchSeqRef.current;
    setSearching(true);
    setErrorMsg(null);

    const timer = window.setTimeout(() => {
      engine
        .search(trimmed, filters)
        .then((items) => {
          if (seq !== searchSeqRef.current) return;
          setResults(items);
          setActiveIndex(items.length > 0 ? 0 : -1);
        })
        .catch(() => {
          if (seq !== searchSeqRef.current) return;
          setErrorMsg('Erro ao executar a busca. Tente novamente.');
        })
        .finally(() => {
          if (seq === searchSeqRef.current) setSearching(false);
        });
    }, 90);

    return () => window.clearTimeout(timer);
  }, [isOpen, query, filters, engineKind]);

  const activeFilterCount = countActiveFilters(filters);
  const hasQueryOrFilters = query.trim().length > 0 || activeFilterCount > 0;

  // Faz a rolagem da lista acompanhar imediatamente o item ativo ao navegar pelas setas do teclado
  useEffect(() => {
    if (activeIndex < 0 || navSourceRef.current !== 'keyboard') return;
    const activeEl = resultItemRefs.current[activeIndex];
    if (!activeEl || typeof activeEl.scrollIntoView !== 'function') return;
    activeEl.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
  }, [activeIndex, results]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && results.length > 0) {
      e.preventDefault();
      navSourceRef.current = 'keyboard';
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp' && results.length > 0) {
      e.preventDefault();
      navSourceRef.current = 'keyboard';
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault();
      const targetUrl = results[activeIndex].url;
      closeModal();
      window.location.assign(targetUrl);
    }
  };

  const resetFilters = () => {
    setFilters(EMPTY_SEARCH_FILTERS);
  };

  const statusText = loadingIndex
    ? 'Carregando índice de busca…'
    : searching
      ? 'Buscando no acervo…'
      : errorMsg
        ? errorMsg
        : hasQueryOrFilters
          ? results.length === 0
            ? 'Nenhum resultado encontrado para os critérios atuais.'
            : `${results.length} ${results.length === 1 ? 'resultado encontrado' : 'resultados encontrados'}.`
          : 'Digite um termo ou selecione um filtro para pesquisar no acervo.';

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      data-testid="search-modal"
      data-search-engine={engineKind ?? 'idle'}
      className="no-print m-auto mt-[6vh] max-h-[86vh] w-[min(46rem,calc(100vw-1.25rem))] flex-col overflow-hidden rounded-md border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] p-0 text-[var(--color-ink)] shadow-[var(--shadow-modal)] open:flex"
    >
      {/* Cabeçalho do modal + campo de busca */}
      <div className="border-b border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] px-4 pt-4 pb-3 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <h1
            id={titleId}
            className="font-mono text-xs font-semibold tracking-[0.14em] uppercase text-[var(--color-ink-muted)]"
          >
            Busca Global no Acervo
          </h1>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={mobileFiltersOpen}
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-2.5 font-mono text-xs text-[var(--color-ink-secondary)] hover:border-[color:var(--color-accent)] hover:text-[var(--color-ink)] sm:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={closeModal}
              aria-label="Fechar busca"
              data-tooltip="Fechar busca (Esc)"
              data-tooltip-pos="left"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-[color:var(--color-border-strong)] text-[var(--color-ink-secondary)] transition-colors hover:border-[color:var(--color-accent)] hover:bg-[color:var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="relative mt-3 flex items-center">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--color-ink-muted)]"
          />
          <label htmlFor={inputId} className="sr-only">
            Pesquisar textos, conceitos, trilhas e análises
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Busque por obra, conceito ou trecho (ex.: mais-valia, fetichismo, salário)…"
            className="h-11 w-full rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] pr-10 pl-10 font-sans text-base text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[color:var(--color-accent)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Limpar termo pesquisado"
              className="absolute right-2.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-muted)] hover:bg-[color:var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Filtros multi-eixo: Tipo · Categoria · Nível · Autor · Período · Tempo de leitura */}
        <div
          data-testid="search-filters"
          className={`mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 ${
            mobileFiltersOpen ? 'grid' : 'hidden sm:grid'
          }`}
        >
          <div className="flex flex-col gap-1">
            <label
              htmlFor={tipoId}
              className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--color-ink-muted)]"
            >
              Tipo
            </label>
            <select
              id={tipoId}
              value={filters.tipo}
              onChange={(e) => setFilters((prev) => ({ ...prev, tipo: e.target.value }))}
              className="h-9 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-2 font-sans text-xs text-[var(--color-ink)]"
            >
              <option value="">Todos os tipos</option>
              {options.tipo.map((val) => (
                <option key={val} value={val}>
                  {val}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor={categoriaId}
              className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--color-ink-muted)]"
            >
              Categoria
            </label>
            <select
              id={categoriaId}
              value={filters.categoria}
              onChange={(e) => setFilters((prev) => ({ ...prev, categoria: e.target.value }))}
              className="h-9 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-2 font-sans text-xs text-[var(--color-ink)]"
            >
              <option value="">Todas as categorias</option>
              {options.categoria.map((val) => (
                <option key={val} value={val}>
                  {val}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor={nivelId}
              className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--color-ink-muted)]"
            >
              Nível
            </label>
            <select
              id={nivelId}
              value={filters.nivel}
              onChange={(e) => setFilters((prev) => ({ ...prev, nivel: e.target.value }))}
              className="h-9 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-2 font-sans text-xs text-[var(--color-ink)]"
            >
              <option value="">Todos os níveis</option>
              {options.nivel.map((val) => (
                <option key={val} value={val}>
                  {val}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor={autorId}
              className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--color-ink-muted)]"
            >
              Autor
            </label>
            <select
              id={autorId}
              value={filters.autor}
              onChange={(e) => setFilters((prev) => ({ ...prev, autor: e.target.value }))}
              className="h-9 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-2 font-sans text-xs text-[var(--color-ink)]"
            >
              <option value="">Todos os autores</option>
              {options.autor.map((val) => (
                <option key={val} value={val}>
                  {val}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor={yearId}
              className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--color-ink-muted)]"
            >
              Período
            </label>
            <select
              id={yearId}
              value={filters.year}
              onChange={(e) => setFilters((prev) => ({ ...prev, year: e.target.value }))}
              className="h-9 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-2 font-sans text-xs text-[var(--color-ink)]"
            >
              <option value="">Todos os anos</option>
              {options.year.map((val) => (
                <option key={val} value={val}>
                  {val}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor={readingTimeId}
              className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--color-ink-muted)]"
            >
              Tempo de leitura
            </label>
            <select
              id={readingTimeId}
              value={filters.readingTime}
              onChange={(e) => setFilters((prev) => ({ ...prev, readingTime: e.target.value }))}
              className="h-9 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-2 font-sans text-xs text-[var(--color-ink)]"
            >
              <option value="">Qualquer duração</option>
              {options.readingTime.map((val) => (
                <option key={val} value={val}>
                  {READING_TIME_BUCKET_LABELS[val as ReadingTimeBucket] ?? val}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <p aria-live="polite" className="font-mono text-[11px] text-[var(--color-ink-muted)]">
            {statusText}
          </p>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] font-medium text-[var(--color-accent)] hover:underline"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Limpar filtros ({activeFilterCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Área rolável de resultados */}
      <div
        data-testid="search-results-scroller"
        className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5"
      >
        {!hasQueryOrFilters ? (
          <div className="space-y-4 py-3">
            <p className="font-mono text-[11px] tracking-[0.12em] uppercase text-[var(--color-ink-muted)]">
              Sugestões rápidas
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setQuery(term);
                    inputRef.current?.focus();
                  }}
                  className="cursor-pointer rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] px-3 py-1.5 font-mono text-xs text-[var(--color-ink-secondary)] transition-colors hover:border-[color:var(--color-accent)] hover:text-[var(--color-accent)]"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        ) : results.length > 0 ? (
          <ul data-testid="search-results" className="space-y-3">
            {results.map((item, idx) => {
              const isSelected = idx === activeIndex;
              const segments = parseHighlightedExcerpt(item.excerpt);
              return (
                <li
                  key={item.id}
                  ref={(el) => {
                    resultItemRefs.current[idx] = el;
                  }}
                  data-active={isSelected}
                  className={`scroll-my-3 rounded-sm border transition-colors duration-[var(--duration-micro)] ${
                    isSelected
                      ? 'border-[color:var(--color-accent)] bg-[color:var(--color-bg-subtle)]'
                      : 'border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] hover:border-[color:var(--color-accent)]'
                  }`}
                >
                  <a
                    href={item.url}
                    onClick={closeModal}
                    onMouseEnter={() => {
                      navSourceRef.current = 'mouse';
                      setActiveIndex(idx);
                    }}
                    className="block p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--color-ink-muted)]">
                      {item.tipo && (
                        <span className="rounded-sm bg-[color:var(--color-bg-subtle)] px-1.5 py-0.5 font-semibold uppercase text-[var(--color-accent)]">
                          {item.tipo}
                        </span>
                      )}
                      {item.categoria && <span>{item.categoria}</span>}
                      {item.nivel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.nivel}</span>
                        </>
                      )}
                      {item.autor && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.autor}</span>
                        </>
                      )}
                      {item.ano && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.ano}</span>
                        </>
                      )}
                      {item.tempo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.tempo}</span>
                        </>
                      )}
                    </div>

                    <div className="mt-1.5 flex items-baseline justify-between gap-3">
                      <span className="font-display text-lg leading-snug font-semibold text-[var(--color-ink)]">
                        {item.title}
                      </span>
                      <ArrowRight
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[var(--color-accent)]"
                      />
                    </div>

                    {segments.length > 0 && (
                      <p
                        data-search-excerpt
                        className="mt-1.5 font-serif text-sm leading-relaxed text-[var(--color-ink-secondary)]"
                      >
                        {segments.map((seg, segIdx) =>
                          seg.highlighted ? (
                            <mark key={segIdx}>{seg.text}</mark>
                          ) : (
                            <span key={segIdx}>{seg.text}</span>
                          ),
                        )}
                      </p>
                    )}
                  </a>

                  {item.subResults.length > 0 && (
                    <ul className="border-t border-[color:var(--color-border)] bg-[color:var(--color-bg-elevated)]/70 px-4 py-2.5">
                      {item.subResults.map((sub) => (
                        <li key={sub.url} className="py-1">
                          <a
                            href={sub.url}
                            onClick={closeModal}
                            className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-accent)] underline-offset-2 hover:underline"
                          >
                            <span aria-hidden="true">↳</span>
                            <span>{sub.title}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          !loadingIndex &&
          !searching && (
            <div className="rounded-sm border border-dashed border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] p-6 text-center">
              <p className="font-serif text-base text-[var(--color-ink-secondary)]">
                Nenhum trecho correspondeu à combinação atual.
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--color-ink-muted)]">
                Experimente outro termo ou limpe um dos filtros acima.
              </p>
            </div>
          )
        )}
      </div>

      {/* Rodapé com dicas de teclado */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] px-4 py-2 font-mono text-[11px] text-[var(--color-ink-muted)] sm:px-5">
        <div className="flex items-center gap-3">
          <span>
            <kbd className="rounded border border-[color:var(--color-border-strong)] px-1">↑</kbd>{' '}
            <kbd className="rounded border border-[color:var(--color-border-strong)] px-1">↓</kbd>{' '}
            navegar
          </span>
          <span>
            <kbd className="rounded border border-[color:var(--color-border-strong)] px-1">
              Enter
            </kbd>{' '}
            abrir
          </span>
          <span>
            <kbd className="rounded border border-[color:var(--color-border-strong)] px-1">
              Esc
            </kbd>{' '}
            fechar
          </span>
        </div>
        <span>Busca local sem rastreamento</span>
      </div>
    </dialog>
  );
}
