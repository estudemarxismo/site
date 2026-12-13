import { useEffect, useState } from 'react';
import { Check, Link2, X } from 'lucide-react';
import { buildSectionAnchorUrl, type ReadingHeading } from '../../lib/reading';
import { TOGGLE_TOC_EVENT } from './ReadingActions';

interface Props {
  headings: readonly ReadingHeading[];
  token: 'materialismo' | 'economia' | 'filosofia' | 'historia' | 'teoria' | 'nacional';
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function SectionMinimap({ headings, token }: Props) {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? '');
  const [open, setOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Sincronização do heading ativo via IntersectionObserver
  useEffect(() => {
    if (headings.length === 0 || typeof IntersectionObserver === 'undefined') return;
    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: 0 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [headings]);

  // Atalho de teclado T para alternar o Sumário, Escape para fechar, e evento externo TOGGLE_TOC_EVENT
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        setOpen(false);
        return;
      }
      if (
        e.key.toLowerCase() === 't' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isEditableTarget(e.target)
      ) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    const onToggleEvent = () => setOpen((prev) => !prev);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(TOGGLE_TOC_EVENT, onToggleEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(TOGGLE_TOC_EVENT, onToggleEvent);
    };
  }, [open]);

  if (headings.length === 0) return null;

  const accentBg = `var(--cat-${token}-bg)`;
  const accentText = `var(--cat-${token}-text)`;

  const copySectionLink = async (id: string) => {
    const url = buildSectionAnchorUrl(window.location.href, id);
    try {
      await navigator.clipboard?.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      // fallback silencioso se clipboard estiver bloqueado
    }
  };

  return (
    <>
      {/* Trilha geométrica na borda direita (desktop) */}
      <aside
        aria-label="Minimapa de seções do texto"
        className="no-print fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-end gap-2 lg:flex xl:right-8"
        data-testid="section-minimap"
      >
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls="sumario-leitura"
          aria-label={open ? 'Fechar sumário do texto' : 'Abrir sumário do texto (tecla T)'}
          data-tooltip={open ? 'Fechar sumário (Esc)' : 'Abrir sumário do texto (tecla T)'}
          data-tooltip-pos="left"
          className="group flex cursor-pointer flex-col items-end gap-2.5 rounded-sm border border-transparent p-2.5 transition-colors duration-[var(--duration-micro)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-elevated)]"
        >
          {headings.map((h) => {
            const isActive = h.id === activeId;
            return (
              <span
                key={h.id}
                data-minimap-tick={h.id}
                data-active={isActive}
                className={`block rounded-full transition-all duration-[var(--duration-ui)] ${
                  h.depth === 2 ? 'h-[3px] w-6' : 'h-[2px] w-3.5'
                }`}
                style={{
                  backgroundColor: isActive ? accentBg : 'var(--color-border-strong)',
                  transform: isActive ? 'scaleX(1.25)' : 'scaleX(1)',
                  transformOrigin: 'right center',
                }}
              />
            );
          })}
          <span className="mt-1 font-mono text-[10px] tracking-[0.12em] uppercase text-[var(--color-ink-muted)] group-hover:text-[var(--color-ink)]">
            T
          </span>
        </button>
      </aside>

      {/* Painel do Sumário completo (abre ao clicar no minimapa, no botão Sumário ou teclar T) */}
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end bg-[var(--color-desk-bg)]/40 backdrop-blur-[1px]"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <nav
            id="sumario-leitura"
            aria-label="Sumário do texto"
            className="flex h-full w-full max-w-sm flex-col border-l border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-modal)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--color-border-strong)] px-5 py-4">
              <div>
                <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-[var(--color-ink-muted)]">
                  Navegação interna
                </p>
                <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
                  Sumário
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar sumário"
                data-tooltip="Fechar sumário (Esc)"
                data-tooltip-pos="left"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-[var(--color-border-strong)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="flex-1 space-y-1 overflow-y-auto p-4">
              {headings.map((h) => {
                const isActive = h.id === activeId;
                const isCopied = copiedId === h.id;
                return (
                  <li
                    key={h.id}
                    className={`flex items-center justify-between gap-2 rounded-sm ${
                      h.depth === 3 ? 'pl-4' : ''
                    } ${isActive ? 'bg-[var(--color-bg-subtle)]' : ''}`}
                  >
                    <a
                      href={`#${h.id}`}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={() => {
                        setActiveId(h.id);
                        setOpen(false);
                      }}
                      className="flex min-h-10 flex-1 items-center gap-2.5 px-2.5 py-1.5 text-sm transition-colors duration-[var(--duration-micro)] hover:text-[var(--color-ink)]"
                      style={{
                        color: isActive ? accentText : 'var(--color-ink-secondary)',
                        fontWeight: isActive ? 600 : 400,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: isActive ? accentBg : 'var(--color-border-strong)',
                        }}
                      />
                      <span>{h.text}</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => copySectionLink(h.id)}
                      aria-label={`Copiar link da seção ${h.text}`}
                      data-tooltip={isCopied ? 'Link copiado!' : 'Copiar link desta seção'}
                      data-tooltip-pos="left"
                      className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-muted)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg)] hover:text-[var(--color-ink)]"
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-[var(--color-success)]" aria-hidden="true" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="border-t border-[var(--color-border)] px-5 py-3 font-mono text-[11px] text-[var(--color-ink-muted)]">
              Atalho: pressione <kbd className="rounded border border-[var(--color-border-strong)] px-1">T</kbd> para abrir ou fechar.
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
