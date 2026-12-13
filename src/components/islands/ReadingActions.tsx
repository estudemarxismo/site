import { useEffect, useState } from 'react';
import { BookMarked, Check, List, Printer } from 'lucide-react';
import { buildSectionAnchorUrl, formatAbntCitation } from '../../lib/reading';

export const TOGGLE_TOC_EVENT = 'estude:toggle-toc';

interface Props {
  author: string;
  title: string;
  year: number;
  translator?: string;
  articleId?: string;
  showToc?: boolean;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function ReadingActions({
  author,
  title,
  year,
  translator,
  articleId = 'texto-estudo',
  showToc = true,
}: Props) {
  const [status, setStatus] = useState<string>('');
  const [copiedAbnt, setCopiedAbnt] = useState(false);

  const announce = (msg: string) => {
    setStatus(msg);
    window.setTimeout(() => {
      setStatus((prev) => (prev === msg ? '' : prev));
    }, 2600);
  };

  // Delegação leve para links de âncora (.heading-anchor) no HTML estático do artigo
  useEffect(() => {
    const article = document.getElementById(articleId);
    if (!article) return;

    const onArticleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const tocTrigger = target?.closest<HTMLButtonElement>('button[data-action="toggle-toc"]');
      if (tocTrigger) {
        window.dispatchEvent(new CustomEvent(TOGGLE_TOC_EVENT));
        return;
      }
      const anchor = target?.closest<HTMLAnchorElement>('a.heading-anchor[href^="#"]');
      if (!anchor) return;
      const id = anchor.getAttribute('href')?.slice(1);
      if (!id) return;
      const fullUrl = buildSectionAnchorUrl(window.location.href, id);
      void copyText(fullUrl).then((ok) => {
        if (ok) announce('Link direto da seção copiado.');
      });
    };

    article.addEventListener('click', onArticleClick);
    return () => article.removeEventListener('click', onArticleClick);
  }, [articleId]);

  // Agrupa cada h2/h3 + 1º parágrafo em .print-heading-group no beforeprint (corrige bug do Firefox que ignora break-after: avoid)
  useEffect(() => {
    const wrapForPrint = () => {
      const prose = document.querySelector<HTMLElement>(`#${articleId} .reading-prose`);
      if (!prose) return;
      const headings = Array.from(prose.querySelectorAll<HTMLElement>(':scope > h2, :scope > h3'));
      for (const heading of headings) {
        const next = heading.nextElementSibling;
        if (!next || (next.tagName !== 'P' && !next.classList.contains('parallel-passage'))) {
          continue;
        }
        const group = document.createElement('div');
        group.className = 'print-heading-group';
        heading.parentNode?.insertBefore(group, heading);
        group.appendChild(heading);
        group.appendChild(next);
      }
    };

    const unwrapAfterPrint = () => {
      const prose = document.querySelector<HTMLElement>(`#${articleId} .reading-prose`);
      if (!prose) return;
      prose.querySelectorAll<HTMLElement>(':scope > .print-heading-group').forEach((group) => {
        const parent = group.parentNode;
        if (!parent) return;
        while (group.firstChild) {
          parent.insertBefore(group.firstChild, group);
        }
        parent.removeChild(group);
      });
    };

    window.addEventListener('beforeprint', wrapForPrint);
    window.addEventListener('afterprint', unwrapAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', wrapForPrint);
      window.removeEventListener('afterprint', unwrapAfterPrint);
      unwrapAfterPrint();
    };
  }, [articleId]);

  const handleCopyAbnt = async () => {
    const citation = formatAbntCitation({
      author,
      title,
      year,
      translator,
      url: window.location.href.split('#')[0],
    });
    const ok = await copyText(citation);
    if (ok) {
      setCopiedAbnt(true);
      announce('Citação bibliográfica (ABNT) copiada.');
      window.setTimeout(() => setCopiedAbnt(false), 2400);
    } else {
      announce('Não foi possível copiar automaticamente a citação ABNT.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleToggleToc = () => {
    window.dispatchEvent(new CustomEvent(TOGGLE_TOC_EVENT));
  };

  return (
    <div
      className={
        showToc
          ? 'no-print mt-6 flex flex-wrap items-center gap-1 border-y border-[var(--color-border)] py-1.5'
          : 'flex items-center gap-0.5 sm:ml-auto'
      }
    >
      {showToc && (
        <button
          type="button"
          onClick={handleToggleToc}
          aria-keyshortcuts="T"
          data-tooltip="Abrir ou fechar o sumário das seções (tecla T)"
          data-tooltip-pos="bottom"
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 font-mono text-xs text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
        >
          <List className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Sumário</span>
          <kbd className="hidden rounded border border-[var(--color-border-strong)] px-1 text-[10px] text-[var(--color-ink-muted)] sm:inline">
            T
          </kbd>
        </button>
      )}

      <button
        type="button"
        onClick={handleCopyAbnt}
        data-testid="copy-abnt-btn"
        data-tooltip="Copia a referência formatada no padrão ABNT NBR 6023"
        data-tooltip-pos="bottom"
        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 font-mono text-xs text-[var(--color-ink-muted)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
      >
        {copiedAbnt ? (
          <Check className="h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
        ) : (
          <BookMarked className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
        )}
        {copiedAbnt ? (
          <span>
            <span className="sr-only">Citação ABNT </span>Copiada
          </span>
        ) : (
          <span>
            <span className="sr-only">Copiar citação (</span>ABNT
            <span className="sr-only">)</span>
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={handlePrint}
        data-testid="print-handout-btn"
        data-tooltip="Imprimir texto limpo como apostila (sem menus)"
        data-tooltip-pos="bottom"
        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 font-mono text-xs text-[var(--color-ink-muted)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
      >
        <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Imprimir <span className="sr-only">apostila</span>
        </span>
      </button>

      <span role="status" aria-live="polite" className="sr-only">
        {status}
      </span>
    </div>
  );
}
