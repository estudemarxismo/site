import { useEffect, useState } from 'react';
import {
  CHRONO_MARKS,
  calculateReadingProgress,
  computeChronoPosition,
} from '../../lib/reading';

interface Props {
  sectionNumber: string;
  sectionTitle: string;
  shortTitle: string;
  year: number;
  token: 'materialismo' | 'economia' | 'filosofia' | 'historia' | 'teoria' | 'nacional';
  articleId?: string;
}

export function ChronoRuler({
  sectionNumber,
  sectionTitle,
  shortTitle,
  year,
  token,
  articleId = 'texto-estudo',
}: Props) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const article = document.getElementById(articleId);
      if (!article) {
        setProgress(0);
        return;
      }
      const rect = article.getBoundingClientRect();
      const articleTop = rect.top + window.scrollY;
      const value = calculateReadingProgress(
        articleTop,
        article.offsetHeight,
        window.innerHeight,
        window.scrollY,
      );
      setProgress(value);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [articleId]);

  const accentBg = `var(--cat-${token}-bg)`;
  const accentText = `var(--cat-${token}-text)`;
  const yearPos = computeChronoPosition(year);
  const isExactMark = CHRONO_MARKS.includes(year);

  return (
    <div
      className="no-print category-graph-grid category-graph-grid--subtle sticky top-[var(--header-height-mobile)] z-30 border-b border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)]/95 backdrop-blur-xs lg:top-[var(--header-height)]"
      data-chrono-ruler
    >
      {/* Linha de progresso de 3px na cor da categoria */}
      <div
        role="progressbar"
        aria-label="Progresso de leitura"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        className="h-[3px] w-full bg-[var(--color-border)]"
      >
        <div
          className="h-full transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%`, backgroundColor: accentBg }}
        />
      </div>

      <div className="mx-auto flex h-[var(--ruler-height)] max-w-[90rem] items-center justify-between gap-4 px-4 lg:px-8">
        <p className="min-w-0 truncate font-mono text-[11px] tracking-[0.12em] uppercase text-[var(--color-ink-secondary)]">
          <span style={{ color: accentText }} className="font-semibold">
            {sectionNumber} // {sectionTitle}
          </span>
          <span aria-hidden="true" className="mx-2 text-[var(--color-ink-muted)]">
            /
          </span>
          <span className="text-[var(--color-ink)]">{shortTitle}</span>
        </p>

        {/* Régua cronológica histórica 1848 — 2026 */}
        <div
          className="hidden shrink-0 items-center gap-2 font-mono text-[11px] text-[var(--color-ink-muted)] md:flex"
          aria-label={`Linha histórica da obra: ano ${year}`}
        >
          {CHRONO_MARKS.map((mark, idx) => {
            const active = mark === year;
            return (
              <span key={mark} className="inline-flex items-center gap-1.5">
                <span
                  className={active ? 'font-semibold text-[var(--color-ink)]' : undefined}
                  aria-current={active ? 'date' : undefined}
                >
                  {mark}
                </span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: accentBg }}
                  />
                )}
                {idx < CHRONO_MARKS.length - 1 && (
                  <span aria-hidden="true" className="text-[var(--color-border-strong)]">
                    ·
                  </span>
                )}
              </span>
            );
          })}
          {!isExactMark && (
            <span
              className="ml-1 inline-flex items-center gap-1 rounded-sm border border-[var(--color-border-strong)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-ink)]"
              data-chrono-pos={yearPos}
            >
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: accentBg }}
              />
              {year}
            </span>
          )}
        </div>

        <span
          className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--color-ink-muted)]"
          aria-hidden="true"
        >
          {Math.round(progress)}%
        </span>
      </div>
    </div>
  );
}
