import { useEffect } from 'react';

export const OPEN_SEARCH_EVENT = 'estude:open-search';

export function isSearchShortcut(e: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey'>): boolean {
  return e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey);
}

export function SearchTrigger() {
  const open = () => window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isSearchShortcut(e)) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <button
      type="button"
      onClick={open}
      aria-keyshortcuts="Control+K Meta+K"
      className="inline-flex h-9 items-center gap-2 rounded-md border border-[var(--color-border-strong)] px-3 font-mono text-xs text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg-subtle)]"
    >
      <span>Buscar</span>
      <kbd className="rounded border border-[var(--color-border-strong)] px-1 text-[10px]">⌘K</kbd>
    </button>
  );
}
