import { useEffect, useId, useRef, useState } from 'react';
import {
  autoUpdate,
  flip,
  offset,
  shift,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from '@floating-ui/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';

export const OPEN_GLOSSARY_SHEET_EVENT = 'estude:open-glossary-sheet';

interface GlossaryListItem {
  title: string;
  category: string;
  body: string;
  href?: string;
}

interface ActivePopover {
  kind: 'glossary' | 'footnote';
  trigger: HTMLElement;
  category: string;
  title: string;
  body: string;
  href?: string;
  linkLabel?: string;
}

const MOBILE_QUERY = '(max-width: 767px)';

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, []);
  return isMobile;
}

interface Props {
  articleId?: string;
}

/**
 * Controlador único para popovers de Glossário (?) e Notas de Rodapé ([1]) sobre
 * o HTML estático do artigo — mantém .reading-prose 100% livre de ilhas hidratadas.
 */
export function ReadingPopovers({ articleId = 'texto-estudo' }: Props) {
  const [active, setActive] = useState<ActivePopover | null>(null);
  const [glossaryList, setGlossaryList] = useState<GlossaryListItem[] | null>(null);
  const isMobile = useIsMobile();
  const reduced = useReducedMotion();
  const dialogId = useId();
  const headingId = useId();
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const open = active !== null;

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: (next) => {
      if (!next) setActive(null);
    },
    placement: 'top',
    whileElementsMounted: autoUpdate,
    middleware: [offset(10), flip({ padding: 12 }), shift({ padding: 12 })],
  });

  const dismiss = useDismiss(context, {
    outsidePress: isMobile
      ? false
      : (event) => {
          const target = event.target as HTMLElement | null;
          return !target?.closest('[data-glossary-trigger], a[role="doc-noteref"]');
        },
  });
  const role = useRole(context, { role: 'dialog' });
  const { getFloatingProps } = useInteractions([dismiss, role]);

  // Atualiza aria-expanded no gatilho ativo e vincula o elemento de referência ao Floating UI
  useEffect(() => {
    const prev = lastTriggerRef.current;
    if (prev && prev !== active?.trigger) {
      prev.setAttribute('aria-expanded', 'false');
      prev.removeAttribute('aria-controls');
    }
    if (active) {
      refs.setReference(active.trigger);
      active.trigger.setAttribute('aria-expanded', 'true');
      active.trigger.setAttribute('aria-controls', dialogId);
      lastTriggerRef.current = active.trigger;
    } else {
      lastTriggerRef.current = null;
    }
  }, [active, dialogId, refs]);

  // Delegação de clique nos gatilhos [data-glossary-trigger] e a[role="doc-noteref"]
  useEffect(() => {
    const article = document.getElementById(articleId);
    if (!article) return;

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const glossaryBtn = target.closest<HTMLElement>('[data-glossary-trigger]');
      if (glossaryBtn) {
        event.preventDefault();
        event.stopPropagation();
        refs.setReference(glossaryBtn);
        setActive((curr) => {
          if (curr?.trigger === glossaryBtn) return null;
          const word = glossaryBtn.previousElementSibling?.textContent?.trim() ?? 'Termo';
          const title = glossaryBtn.dataset.glossaryTitle || word;
          const category = glossaryBtn.dataset.glossaryCategory || 'Significado';
          const body = glossaryBtn.dataset.glossaryDef || '';
          const href = glossaryBtn.dataset.glossaryHref || undefined;
          return {
            kind: 'glossary',
            trigger: glossaryBtn,
            category,
            title,
            body,
            href,
            linkLabel: href ? 'Ver verbete →' : undefined,
          };
        });
        return;
      }

      const noteRef = target.closest<HTMLAnchorElement>('a[role="doc-noteref"][href^="#"]');
      if (noteRef) {
        const noteId = noteRef.getAttribute('href')?.slice(1);
        if (!noteId) return;
        const noteEl = document.getElementById(noteId);
        if (!noteEl) return;

        event.preventDefault();
        event.stopPropagation();
        refs.setReference(noteRef);

        setActive((curr) => {
          if (curr?.trigger === noteRef) return null;
          const clone = noteEl.cloneNode(true) as HTMLElement;
          clone.querySelectorAll('a[href^="#ref-"]').forEach((a) => a.remove());
          const body = clone.textContent?.trim() ?? '';
          const num = noteRef.textContent?.replace(/[^\d]/g, '') || '';
          return {
            kind: 'footnote',
            trigger: noteRef,
            category: 'Nota de rodapé',
            title: num ? `Nota ${num}` : 'Nota',
            body,
            href: `#${noteId}`,
            linkLabel: 'Ir para a nota no rodapé ↓',
          };
        });
      }
    };

    article.addEventListener('click', onClick);
    return () => article.removeEventListener('click', onClick);
  }, [articleId, refs]);

  // Abre o Bottom Sheet com o índice completo de termos marcados na página (barra mobile)
  useEffect(() => {
    const onOpenGlossarySheet = () => {
      setActive(null);
      const article = document.getElementById(articleId);
      if (!article) return;
      const seen = new Set<string>();
      const items: GlossaryListItem[] = [];
      article.querySelectorAll<HTMLElement>('[data-glossary-trigger]').forEach((btn) => {
        const word = btn.previousElementSibling?.textContent?.trim() ?? 'Termo';
        const title = btn.dataset.glossaryTitle || word;
        if (seen.has(title.toLowerCase())) return;
        seen.add(title.toLowerCase());
        items.push({
          title,
          category: btn.dataset.glossaryCategory || 'Significado',
          body: btn.dataset.glossaryDef || '',
          href: btn.dataset.glossaryHref || undefined,
        });
      });
      setGlossaryList(items);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && glossaryList !== null) {
        setGlossaryList(null);
      }
    };

    window.addEventListener(OPEN_GLOSSARY_SHEET_EVENT, onOpenGlossarySheet);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(OPEN_GLOSSARY_SHEET_EVENT, onOpenGlossarySheet);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [articleId, glossaryList]);

  const cardBody = active && (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-[var(--color-accent)]">
            {active.category}
          </p>
          <p
            id={headingId}
            className="mt-0.5 break-words font-display text-base font-semibold text-[var(--color-ink)]"
          >
            {active.title}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActive(null)}
          aria-label="Fechar balão"
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2 break-words font-sans text-sm leading-relaxed text-[var(--color-ink-secondary)]">
        {active.body}
      </p>
      {active.href && active.linkLabel && (
        <a
          href={active.href}
          onClick={(e) => {
            const href = active.href;
            if (href?.startsWith('#')) {
              e.preventDefault();
              e.stopPropagation();
              const targetId = href.slice(1);
              setActive(null);
              window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => {
                  const targetEl = document.getElementById(targetId);
                  if (!targetEl) return;
                  window.location.hash = targetId;
                  targetEl.scrollIntoView({
                    behavior: reduced ? 'auto' : 'smooth',
                    block: 'start',
                  });
                });
              });
            } else {
              setActive(null);
            }
          }}
          className="mt-3 inline-flex items-center font-mono text-xs font-medium text-[var(--color-accent)] hover:underline"
        >
          {active.linkLabel}
        </a>
      )}
    </>
  );

  return (
    <>
      <AnimatePresence>
        {open &&
          (isMobile ? (
          <div key="reading-sheet" className="no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.18 }}
              className="fixed inset-0 z-50 bg-[var(--color-desk-bg)]/50 backdrop-blur-[1px]"
              role="presentation"
              onClick={() => setActive(null)}
            />
            <motion.div
              id={dialogId}
              role="dialog"
              aria-modal="true"
              aria-labelledby={headingId}
              data-testid="reading-popover"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: reduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="fixed right-0 bottom-0 left-0 z-50 box-border max-h-[80dvh] overflow-y-auto rounded-t-lg border-t border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-5 shadow-[var(--shadow-modal)]"
            >
              <div
                aria-hidden="true"
                className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--color-border-strong)]"
              />
              {cardBody}
            </motion.div>
          </div>
        ) : (
          /* Wrapper externo recebe floatingStyles intacto (sem conflito de transform com Motion) */
          <div
            key="reading-popover"
            ref={refs.setFloating}
            id={dialogId}
            aria-labelledby={headingId}
            style={floatingStyles}
            className="no-print z-50"
            {...getFloatingProps()}
          >
            <motion.div
              data-testid="reading-popover"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: reduced ? 0 : 0.16 }}
              className="w-80 max-w-[calc(100vw-1.5rem)] rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-4 text-left shadow-[var(--shadow-popover)]"
            >
              {cardBody}
            </motion.div>
          </div>
        ))}
      </AnimatePresence>

      {/* Bottom Sheet de Glossário da página (acionado pela barra inferior mobile) */}
      <AnimatePresence>
        {glossaryList !== null && (
          <div key="glossary-index-sheet" className="no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.18 }}
              className="fixed inset-0 z-50 bg-[var(--color-desk-bg)]/50 backdrop-blur-[1px]"
              role="presentation"
              onClick={() => setGlossaryList(null)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Glossário desta leitura"
              data-testid="glossary-index-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: reduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="fixed right-0 bottom-0 left-0 z-50 box-border max-h-[80dvh] overflow-y-auto rounded-t-lg border-t border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-5 shadow-[var(--shadow-modal)]"
            >
              <div
                aria-hidden="true"
                className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--color-border-strong)]"
              />
              <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] pb-3">
                <div>
                  <p className="font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-[var(--color-accent)]">
                    Glossário crítico
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
                    Termos desta leitura
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setGlossaryList(null)}
                  aria-label="Fechar glossário"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-[var(--color-border-strong)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <ul className="mt-3 divide-y divide-[var(--color-border)]">
                {glossaryList.map((item) => (
                  <li key={item.title} className="py-3 first:pt-1 last:pb-0">
                    <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-[var(--color-ink-muted)]">
                      {item.category}
                    </p>
                    <p className="font-display text-base font-semibold text-[var(--color-ink)]">
                      {item.title}
                    </p>
                    <p className="mt-1 font-sans text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                      {item.body}
                    </p>
                    {item.href && (
                      <a
                        href={item.href}
                        onClick={() => setGlossaryList(null)}
                        className="mt-1.5 inline-flex font-mono text-xs font-medium text-[var(--color-accent)] hover:underline"
                      >
                        Ver verbete →
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
