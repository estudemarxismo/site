import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type SyntheticEvent,
} from 'react';
import {
  Highlighter,
  NotebookPen,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  HIGHLIGHT_COLORS,
  STUDY_DATA_CHANGED_EVENT,
  studyStorage,
  type HighlightColor,
  type StudyAnnotationRecord,
} from '../../lib/study-storage';

export const TOGGLE_NOTES_EVENT = 'estude:toggle-notes';

interface Props {
  slug: string;
  title: string;
  href: string;
  articleId?: string;
}

interface PendingSelection {
  quote: string;
  contextBefore: string;
  contextAfter: string;
  top: number;
  left: number;
}

const SKIP_SELECTOR =
  '.footnotes, button, input, textarea, a.heading-anchor, [data-glossary-trigger], [data-footnote-ref], [data-parallel-original]';

function unwrapHighlights(container: HTMLElement): void {
  const marks = container.querySelectorAll<HTMLElement>('mark[data-study-highlight-id]');
  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark);
    }
    parent.removeChild(mark);
  });
  container.normalize();
}

function collectEligibleTextNodes(container: HTMLElement): Text[] {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    const textNode = current as Text;
    const parentEl = textNode.parentElement;
    if (
      textNode.nodeValue &&
      textNode.nodeValue.length > 0 &&
      parentEl &&
      !parentEl.closest(SKIP_SELECTOR) &&
      !parentEl.closest('mark[data-study-highlight-id]')
    ) {
      nodes.push(textNode);
    }
    current = walker.nextNode();
  }
  return nodes;
}

function applySingleHighlight(
  container: HTMLElement,
  annotation: StudyAnnotationRecord,
): boolean {
  const quote = annotation.quote.trim();
  if (quote.length < 2) return false;

  const textNodes = collectEligibleTextNodes(container);
  if (textNodes.length === 0) return false;

  // Tenta localizar dentro de um único TextNode (caso mais seguro, preserva <Termo> e <NotaRef>)
  let bestMatch: { node: Text; index: number; score: number } | null = null;

  for (const node of textNodes) {
    const content = node.nodeValue ?? '';
    let searchFrom = 0;
    while (searchFrom < content.length) {
      const idx = content.indexOf(quote, searchFrom);
      if (idx === -1) break;

      let score = 1;
      const before = content.slice(Math.max(0, idx - 40), idx);
      const after = content.slice(idx + quote.length, idx + quote.length + 40);
      if (annotation.contextBefore && before.endsWith(annotation.contextBefore.slice(-20))) {
        score += 3;
      }
      if (annotation.contextAfter && after.startsWith(annotation.contextAfter.slice(0, 20))) {
        score += 3;
      }

      if (!bestMatch || score > bestMatch.score) {
        bestMatch = { node, index: idx, score };
      }
      searchFrom = idx + quote.length;
    }
  }

  if (!bestMatch) return false;

  try {
    const range = document.createRange();
    range.setStart(bestMatch.node, bestMatch.index);
    range.setEnd(bestMatch.node, bestMatch.index + quote.length);

    const mark = document.createElement('mark');
    mark.dataset.studyHighlightId = annotation.id;
    mark.dataset.hlColor = annotation.color;
    mark.className = 'study-highlight';
    mark.title = annotation.note
      ? `Nota: ${annotation.note}`
      : 'Trecho grifado (clique para abrir no Caderno de Anotações)';
    range.surroundContents(mark);
    return true;
  } catch {
    return false;
  }
}

export function AnnotationLayer({
  slug,
  title,
  href,
  articleId = 'texto-estudo',
}: Props) {
  const dialogTitleId = useId();
  const quickNoteId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  const [annotations, setAnnotations] = useState<StudyAnnotationRecord[]>([]);
  const [selection, setSelection] = useState<PendingSelection | null>(null);
  const [selectedColor, setSelectedColor] = useState<HighlightColor>('ouro');
  const [showNoteComposer, setShowNoteComposer] = useState(false);
  const [draftNote, setDraftNote] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [newGeneralNote, setNewGeneralNote] = useState('');
  const [newGeneralColor, setNewGeneralColor] = useState<HighlightColor>('ouro');
  const [statusMessage, setStatusMessage] = useState('');

  const announce = useCallback((msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? '' : prev));
    }, 2600);
  }, []);

  const syncDomHighlights = useCallback(
    (items: StudyAnnotationRecord[]) => {
      const prose = document.querySelector<HTMLElement>(`#${articleId} .reading-prose`);
      if (!prose) return;
      unwrapHighlights(prose);
      for (const item of items) {
        if (item.quote === 'Nota geral da leitura') continue;
        applySingleHighlight(prose, item);
      }
    },
    [articleId],
  );

  const loadAnnotations = useCallback(async () => {
    const items = await studyStorage.getAnnotationsForSlug(slug);
    setAnnotations(items);
    syncDomHighlights(items);
  }, [slug, syncDomHighlights]);

  useEffect(() => {
    void loadAnnotations();
    const onStudyChanged = () => {
      void loadAnnotations();
    };
    window.addEventListener(STUDY_DATA_CHANGED_EVENT, onStudyChanged);
    return () => {
      window.removeEventListener(STUDY_DATA_CHANGED_EVENT, onStudyChanged);
      const prose = document.querySelector<HTMLElement>(`#${articleId} .reading-prose`);
      if (prose) unwrapHighlights(prose);
    };
  }, [loadAnnotations, articleId]);

  const openDrawer = useCallback((focusId?: string) => {
    setActiveNoteId(focusId ?? null);
    setDrawerOpen(true);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    setEditingId(null);
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, []);

  useEffect(() => {
    const onToggle = () => {
      if (dialogRef.current?.open) {
        closeDrawer();
      } else {
        openDrawer();
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key !== 'n' && event.key !== 'N') return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const otherOpenModal = document.querySelector('dialog[open]');
      if (otherOpenModal && otherOpenModal !== dialogRef.current) {
        return;
      }

      event.preventDefault();
      if (dialogRef.current?.open) {
        closeDrawer();
      } else {
        openDrawer();
      }
    };

    window.addEventListener(TOGGLE_NOTES_EVENT, onToggle);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(TOGGLE_NOTES_EVENT, onToggle);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openDrawer, closeDrawer]);

  // Fallback click-outside para browsers sem <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onClose = () => {
      setDrawerOpen(false);
      setEditingId(null);
    };
    dialog.addEventListener('close', onClose);

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e) && dialog.open) {
          closeDrawer();
        }
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      return () => {
        dialog.removeEventListener('close', onClose);
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => dialog.removeEventListener('close', onClose);
  }, [closeDrawer]);

  // Detecção de seleção de trecho dentro de .reading-prose e clique em <mark> grifado
  useEffect(() => {
    const prose = document.querySelector<HTMLElement>(`#${articleId} .reading-prose`);
    if (!prose) return;

    const inspectSelection = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        if (!showNoteComposer) setSelection(null);
        return;
      }

      const range = sel.getRangeAt(0);
      if (!prose.contains(range.commonAncestorContainer)) {
        if (!showNoteComposer) setSelection(null);
        return;
      }

      const anchorEl =
        range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
          ? (range.commonAncestorContainer as Element)
          : range.commonAncestorContainer.parentElement;
      if (anchorEl?.closest(SKIP_SELECTOR)) {
        setSelection(null);
        return;
      }

      const quote = sel.toString().replace(/\s+/g, ' ').trim();
      if (quote.length < 3) {
        setSelection(null);
        return;
      }

      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      const fullContainerText = range.startContainer.textContent ?? '';
      const contextBefore = fullContainerText.slice(Math.max(0, range.startOffset - 40), range.startOffset);
      const contextAfter = fullContainerText.slice(range.endOffset, range.endOffset + 40);

      const toolbarHalfWidth = Math.min(185, (window.innerWidth - 24) / 2);
      const clampedLeft = Math.min(
        window.innerWidth - toolbarHalfWidth - 12,
        Math.max(toolbarHalfWidth + 12, rect.left + rect.width / 2),
      );
      const rawTop = rect.top > 130 ? rect.top - 12 : rect.bottom + 54;
      const clampedTop = Math.min(window.innerHeight - 20, Math.max(88, rawTop));

      setSelection({
        quote,
        contextBefore,
        contextAfter,
        top: clampedTop,
        left: clampedLeft,
      });
    };

    const onProseClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const mark = target?.closest<HTMLElement>('mark[data-study-highlight-id]');
      if (mark?.dataset.studyHighlightId) {
        openDrawer(mark.dataset.studyHighlightId);
      }
    };

    const onDocumentPointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (toolbarRef.current && target && toolbarRef.current.contains(target)) {
        return;
      }
      if (!prose.contains(target)) {
        setSelection(null);
        setShowNoteComposer(false);
        setDraftNote('');
      }
    };

    prose.addEventListener('mouseup', inspectSelection);
    prose.addEventListener('keyup', inspectSelection);
    prose.addEventListener('click', onProseClick);
    document.addEventListener('mousedown', onDocumentPointerDown);

    return () => {
      prose.removeEventListener('mouseup', inspectSelection);
      prose.removeEventListener('keyup', inspectSelection);
      prose.removeEventListener('click', onProseClick);
      document.removeEventListener('mousedown', onDocumentPointerDown);
    };
  }, [articleId, openDrawer, showNoteComposer]);

  const handleSaveSelection = async (withNote: string) => {
    if (!selection) return;
    await studyStorage.addAnnotation({
      slug,
      title,
      href,
      quote: selection.quote,
      note: withNote,
      color: selectedColor,
      contextBefore: selection.contextBefore,
      contextAfter: selection.contextAfter,
    });
    window.getSelection()?.removeAllRanges();
    setSelection(null);
    setShowNoteComposer(false);
    setDraftNote('');
    announce(withNote.trim() ? 'Trecho grifado com nota salvo localmente.' : 'Trecho grifado localmente.');
  };

  const handleCreateGeneralNote = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = newGeneralNote.trim();
    if (!cleaned) return;
    await studyStorage.addAnnotation({
      slug,
      title,
      href,
      quote: 'Nota geral da leitura',
      note: cleaned,
      color: newGeneralColor,
    });
    setNewGeneralNote('');
    announce('Nota pessoal salva no seu navegador.');
  };

  const handleUpdateNote = async (id: string) => {
    await studyStorage.updateAnnotation(id, { note: editingText });
    setEditingId(null);
    setEditingText('');
    announce('Anotação atualizada.');
  };

  const handleDeleteNote = async (id: string) => {
    await studyStorage.deleteAnnotation(id);
    if (activeNoteId === id) setActiveNoteId(null);
    announce('Anotação removida.');
  };

  const handleJumpToHighlight = (id: string) => {
    closeDrawer();
    const mark = document.querySelector<HTMLElement>(`mark[data-study-highlight-id="${id}"]`);
    if (mark) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      mark.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      mark.dataset.pulse = 'true';
      window.setTimeout(() => {
        delete mark.dataset.pulse;
      }, 1200);
    }
  };

  return (
    <>
      {/* Botão discreto de acesso ao Caderno de Notas no fluxo do cabeçalho */}
      <div data-pagefind-ignore="all" className="contents">
        <button
          type="button"
          onClick={() => openDrawer()}
          aria-keyshortcuts="N"
          data-testid="open-notes-drawer-btn"
          data-tooltip="Abrir grifos e anotações (tecla N) — ou selecione um trecho do texto para grifar"
          data-tooltip-pos="bottom"
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 font-mono text-xs text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
        >
          <NotebookPen className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
          <span>
            Anotações{' '}
            <strong className="font-semibold text-[var(--color-ink)]">({annotations.length})</strong>
          </span>
          <kbd className="hidden rounded border border-[var(--color-border-strong)] px-1 text-[10px] text-[var(--color-ink-muted)] sm:inline">
            N
          </kbd>
        </button>

        <span role="status" aria-live="polite" className="sr-only">
          {statusMessage}
        </span>
      </div>

      {/* Barra flutuante de seleção de trecho */}
      {selection && (
        <div
          ref={toolbarRef}
          data-testid="annotation-selection-toolbar"
          data-pagefind-ignore="all"
          role="region"
          aria-label="Ferramentas para grifar e anotar trecho selecionado"
          style={{
            top: `${selection.top}px`,
            left: `${selection.left}px`,
          }}
          className="no-print fixed z-50 w-max max-w-[min(26rem,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-full rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-2 shadow-[var(--shadow-popover)] sm:p-2.5"
        >
          <div className="flex items-start justify-between gap-1.5 sm:items-center sm:gap-2">
            <div className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap sm:gap-2">
              <div className="flex items-center gap-1" role="group" aria-label="Cor do grifo">
                {HIGHLIGHT_COLORS.map((c) => {
                  const active = selectedColor === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-label={`Cor ${c.label}`}
                      aria-pressed={active}
                      onClick={() => setSelectedColor(c.id)}
                      className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition-transform ${
                        active
                          ? 'scale-110 border-[var(--color-ink)] ring-2 ring-[var(--color-focus)]/40'
                          : 'border-[var(--color-border-strong)] hover:scale-105'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-4 w-4 rounded-full"
                        style={{ backgroundColor: c.swatchVar }}
                      />
                    </button>
                  );
                })}
              </div>

              <span aria-hidden="true" className="h-5 w-px shrink-0 bg-[var(--color-border)]" />

              <button
                type="button"
                data-testid="toolbar-highlight-btn"
                onClick={() => void handleSaveSelection('')}
                className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-sm bg-[var(--color-ink)] px-2.5 font-mono text-xs font-semibold text-[var(--color-bg)] transition-colors hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-ink)]"
              >
                <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Grifar</span>
              </button>

              <button
                type="button"
                data-testid="toolbar-note-btn"
                onClick={() => setShowNoteComposer((prev) => !prev)}
                aria-expanded={showNoteComposer}
                className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-2.5 font-mono text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
              >
                <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Nota</span>
              </button>
            </div>

            <button
              type="button"
              aria-label="Fechar barra de grifo"
              onClick={() => {
                setSelection(null);
                setShowNoteComposer(false);
                setDraftNote('');
              }}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {showNoteComposer && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSaveSelection(draftNote);
              }}
              className="mt-2.5 space-y-2 border-t border-[var(--color-border)] pt-2.5"
            >
              <label
                htmlFor={quickNoteId}
                className="block font-mono text-[11px] font-medium text-[var(--color-ink-secondary)]"
              >
                Sua anotação sobre este trecho
              </label>
              <textarea
                id={quickNoteId}
                name="selection_note"
                rows={3}
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Escreva uma reflexão, dúvida ou conexão com outro texto..."
                className="w-full rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-2 font-sans text-sm text-[var(--color-ink)]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowNoteComposer(false);
                    setDraftNote('');
                  }}
                  className="min-h-8 cursor-pointer rounded-sm border border-[var(--color-border-strong)] px-2.5 font-mono text-xs text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  data-testid="toolbar-save-note-btn"
                  className="min-h-8 cursor-pointer rounded-sm bg-[var(--color-accent)] px-3 font-mono text-xs font-semibold text-[var(--color-accent-ink)] hover:bg-[var(--color-accent-hover)]"
                >
                  Salvar grifo e nota
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Modal/Gaveta nativa <dialog> do Caderno de Anotações */}
      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        data-testid="notes-drawer-dialog"
        data-pagefind-ignore="all"
        {...({ closedby: 'any' } as Record<string, string>)}
        className="no-print m-auto h-[min(88dvh,46rem)] w-[min(36rem,calc(100vw-1.5rem))] overflow-hidden rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-0 text-[var(--color-ink)] shadow-[var(--shadow-modal)] open:flex open:flex-col"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] px-5 py-4">
          <div>
            <p className="font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-[var(--color-accent)]">
              Caderno Offline · 100% Local
            </p>
            <h1 id={dialogTitleId} className="mt-0.5 font-display text-xl font-semibold text-[var(--color-ink)]">
              Anotações e Grifos ({annotations.length})
            </h1>
            <p className="mt-0.5 font-sans text-xs text-[var(--color-ink-muted)]">{title}</p>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Fechar caderno de anotações"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-[var(--color-border-strong)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Formulário de nota geral acessível por teclado/mobile */}
          <form
            onSubmit={handleCreateGeneralNote}
            className="rounded-sm border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5"
          >
            <label
              htmlFor={`${dialogTitleId}-new-note`}
              className="block font-mono text-xs font-semibold text-[var(--color-ink)]"
            >
              Nova anotação sobre esta leitura
            </label>
            <textarea
              id={`${dialogTitleId}-new-note`}
              name="general_note"
              rows={2}
              value={newGeneralNote}
              onChange={(e) => setNewGeneralNote(e.target.value)}
              placeholder="Anote ideias centrais, dúvidas ou citações importantes..."
              className="mt-2 w-full rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-2.5 font-sans text-sm text-[var(--color-ink)]"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5" role="group" aria-label="Etiqueta de cor">
                {HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`Etiqueta ${c.label}`}
                    aria-pressed={newGeneralColor === c.id}
                    onClick={() => setNewGeneralColor(c.id)}
                    className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border ${
                      newGeneralColor === c.id
                        ? 'border-[var(--color-ink)] ring-2 ring-[var(--color-focus)]/40'
                        : 'border-[var(--color-border-strong)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: c.swatchVar }}
                    />
                  </button>
                ))}
              </div>

              <button
                type="submit"
                data-testid="drawer-add-note-btn"
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm bg-[var(--color-ink)] px-3.5 font-mono text-xs font-semibold text-[var(--color-bg)] transition-colors hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-ink)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Salvar nota</span>
              </button>
            </div>
          </form>

          {/* Lista de grifos e notas */}
          {annotations.length === 0 ? (
            <p className="rounded-sm border border-dashed border-[var(--color-border-strong)] p-5 text-center font-serif text-sm text-[var(--color-ink-muted)]">
              Ainda não há grifos ou notas neste texto. Selecione qualquer trecho na página ou
              adicione uma anotação acima.
            </p>
          ) : (
            <ul className="space-y-3" data-testid="drawer-notes-list">
              {annotations.map((ann) => {
                const colorMeta =
                  HIGHLIGHT_COLORS.find((c) => c.id === ann.color) ?? HIGHLIGHT_COLORS[0];
                const isActive = activeNoteId === ann.id;
                const isEditing = editingId === ann.id;

                return (
                  <li
                    key={ann.id}
                    style={{ borderLeftColor: colorMeta.swatchVar }}
                    className={`rounded-sm border border-[var(--color-border-strong)] border-l-4 bg-[var(--color-bg)] p-3.5 ${
                      isActive ? 'ring-2 ring-[var(--color-focus)]/40' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold tracking-[0.1em] uppercase text-[var(--color-ink-muted)]">
                        {colorMeta.label} · {ann.createdAt.slice(0, 10)}
                      </span>
                      <div className="flex items-center gap-1">
                        {ann.quote !== 'Nota geral da leitura' && (
                          <button
                            type="button"
                            onClick={() => handleJumpToHighlight(ann.id)}
                            className="min-h-7 cursor-pointer rounded-sm border border-[var(--color-border)] px-2 font-mono text-[11px] text-[var(--color-ink-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                          >
                            Ir ao trecho
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Editar anotação"
                          onClick={() => {
                            setEditingId(ann.id);
                            setEditingText(ann.note);
                          }}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Excluir anotação"
                          onClick={() => void handleDeleteNote(ann.id)}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-error)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {ann.quote !== 'Nota geral da leitura' && (
                      <blockquote className="mt-2 font-serif text-sm italic text-[var(--color-ink-secondary)]">
                        “{ann.quote}”
                      </blockquote>
                    )}

                    {isEditing ? (
                      <div className="mt-2 space-y-2">
                        <textarea
                          rows={2}
                          aria-label="Editar texto da anotação"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          className="w-full rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-2 font-sans text-sm text-[var(--color-ink)]"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="min-h-8 cursor-pointer rounded-sm border border-[var(--color-border-strong)] px-2.5 font-mono text-xs text-[var(--color-ink-secondary)]"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleUpdateNote(ann.id)}
                            className="min-h-8 cursor-pointer rounded-sm bg-[var(--color-ink)] px-3 font-mono text-xs font-semibold text-[var(--color-bg)]"
                          >
                            Atualizar
                          </button>
                        </div>
                      </div>
                    ) : (
                      ann.note && (
                        <p className="mt-2 font-sans text-sm leading-relaxed text-[var(--color-ink)]">
                          {ann.note}
                        </p>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-5 py-3 text-xs">
          <span className="font-mono text-[11px] text-[var(--color-ink-muted)]">
            {drawerOpen ? 'Salvo apenas neste navegador' : ''}
          </span>
          <a
            href="/privacidade/#meu-progresso"
            onClick={closeDrawer}
            className="font-mono text-xs font-semibold text-[var(--color-accent)] underline underline-offset-2 hover:text-[var(--color-accent-hover)]"
          >
            Exportar .md / .json ou gerenciar dados →
          </a>
        </div>
      </dialog>
    </>
  );
}
