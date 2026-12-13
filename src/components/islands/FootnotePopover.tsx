import { useEffect, useId, useState, type ReactNode } from 'react';
import {
  autoUpdate,
  flip,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from '@floating-ui/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';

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

export interface FootnotePopoverProps {
  /** Número da nota (ex.: 1) */
  number: number;
  /** ID da nota no rodapé (ex.: "nota-1") */
  footnoteId: string;
  /** Conteúdo textual da nota */
  children: ReactNode;
}

export function FootnotePopover({ number, footnoteId, children }: FootnotePopoverProps) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const reduced = useReducedMotion();
  const dialogId = useId();
  const headingId = useId();

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: 'top',
    whileElementsMounted: autoUpdate,
    middleware: [offset(10), flip({ padding: 12 }), shift({ padding: 12 })],
  });

  const click = useClick(context);
  const dismiss = useDismiss(context, { outsidePress: !isMobile });
  const role = useRole(context, { role: 'dialog' });

  const { getReferenceProps, getFloatingProps } = useInteractions([click, dismiss, role]);

  const cardBody = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p
          id={headingId}
          className="font-mono text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--color-accent)]"
        >
          Nota {number}
        </p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={`Fechar nota ${number}`}
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-2 font-sans text-sm leading-relaxed text-[var(--color-ink-secondary)]">
        {children}
      </div>
      <a
        href={`#${footnoteId}`}
        onClick={() => setOpen(false)}
        className="mt-3 inline-flex items-center font-mono text-xs font-medium text-[var(--color-accent)] hover:underline"
      >
        Ir para a nota no rodapé ↓
      </a>
    </>
  );

  return (
    <sup className="inline-block">
      <button
        ref={refs.setReference}
        type="button"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        className="cursor-pointer font-mono text-[0.75em] font-semibold text-[var(--color-accent)] hover:underline"
        {...getReferenceProps()}
      >
        [{number}]<span className="sr-only"> Abrir nota de rodapé {number}</span>
      </button>

      <AnimatePresence>
        {open &&
          (isMobile ? (
            <div key="sheet" className="no-print">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.18 }}
                className="fixed inset-0 z-50 bg-[var(--color-desk-bg)]/50 backdrop-blur-[1px]"
                role="presentation"
                onClick={() => setOpen(false)}
              />
              <motion.div
                id={dialogId}
                role="dialog"
                aria-modal="true"
                aria-labelledby={headingId}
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
            <div
              key="popover"
              ref={refs.setFloating}
              id={dialogId}
              aria-labelledby={headingId}
              style={floatingStyles}
              className="no-print z-50"
              {...getFloatingProps()}
            >
              <motion.div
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
    </sup>
  );
}
