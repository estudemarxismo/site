import { useState } from 'react';
import { Shuffle } from 'lucide-react';
import { pickRandomConcept, type RandomizableItem } from '../../lib/study-tracks';

interface Props {
  items: readonly RandomizableItem[];
  excludeSlug?: string;
  label?: string;
  variant?: 'default' | 'compact';
  onPick?: (item: RandomizableItem) => void;
}

const LAST_RANDOM_KEY = 'estudemarxismo:last-random-slug';

export function RandomConceptButton({
  items,
  excludeSlug,
  label = 'Explorar um conceito aleatório',
  variant = 'default',
  onPick,
}: Props) {
  const [lastPickedTitle, setLastPickedTitle] = useState<string | null>(null);

  const handleClick = () => {
    let lastSlug = excludeSlug ?? null;
    if (!lastSlug && typeof window !== 'undefined') {
      try {
        lastSlug = window.sessionStorage.getItem(LAST_RANDOM_KEY);
      } catch {
        lastSlug = null;
      }
    }

    const chosen = pickRandomConcept(items, lastSlug);
    if (!chosen) return;

    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(LAST_RANDOM_KEY, chosen.slug);
      } catch {
        // Ignora indisponibilidade de sessionStorage
      }
    }

    setLastPickedTitle(chosen.title);

    if (onPick) {
      onPick(chosen);
      return;
    }

    if (typeof window !== 'undefined') {
      window.location.assign(chosen.href);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={items.length === 0}
      data-testid="random-concept-btn"
      data-last-picked={lastPickedTitle ?? undefined}
      className={
        variant === 'compact'
          ? 'inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:border-[color:var(--color-accent)] hover:text-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-50'
          : 'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-4 py-2 font-mono text-xs font-semibold text-[var(--color-ink)] transition-colors duration-[var(--duration-micro)] hover:border-[color:var(--color-accent)] hover:bg-[color:var(--color-bg-subtle)] hover:text-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-50'
      }
    >
      <Shuffle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
