import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpenCheck, CheckCircle2 } from 'lucide-react';
import { calculateReadingProgress } from '../../lib/reading';
import {
  STUDY_DATA_CHANGED_EVENT,
  studyStorage,
  type ReadingProgressRecord,
} from '../../lib/study-storage';

interface Props {
  slug: string;
  title: string;
  href: string;
  kind?: 'texto' | 'analise';
  categoryTitle: string;
  articleId?: string;
}

export function StudyProgressTracker({
  slug,
  title,
  href,
  kind = 'texto',
  categoryTitle,
  articleId = 'texto-estudo',
}: Props) {
  const [record, setRecord] = useState<ReadingProgressRecord | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const lastSavedRef = useRef<{ percent: number; scrollY: number; time: number }>({
    percent: -1,
    scrollY: -1,
    time: 0,
  });

  const syncPrerequisiteBadges = useCallback((completedSlugs: Set<string>) => {
    const links = document.querySelectorAll<HTMLAnchorElement>('a[data-prereq-slug]');
    links.forEach((link) => {
      const prereqSlug = link.dataset.prereqSlug;
      if (!prereqSlug) return;
      const done = completedSlugs.has(prereqSlug);
      link.dataset.completed = done ? 'true' : 'false';
      const existingCheck = link.querySelector('[data-prereq-check]');
      if (done && !existingCheck) {
        const badge = document.createElement('span');
        badge.dataset.prereqCheck = 'true';
        badge.setAttribute('aria-label', 'Concluído');
        badge.className = 'ml-1.5 font-mono text-[10px] font-bold text-[var(--color-success)]';
        badge.textContent = '✓';
        link.appendChild(badge);
      } else if (!done && existingCheck) {
        existingCheck.remove();
      }
    });
  }, []);

  const refreshFromStorage = useCallback(async () => {
    const all = await studyStorage.getAllProgress();
    const completedSlugs = new Set(all.filter((p) => p.completed).map((p) => p.slug));
    syncPrerequisiteBadges(completedSlugs);

    const current = all.find((p) => p.slug === slug) ?? null;
    setRecord(current);
    return current;
  }, [slug, syncPrerequisiteBadges]);

  const computeCurrentMetrics = useCallback(() => {
    const article = document.getElementById(articleId);
    if (!article) return { percent: 0, scrollY: Math.max(0, Math.round(window.scrollY)) };
    const rect = article.getBoundingClientRect();
    const articleTop = rect.top + window.scrollY;
    const percent = Math.round(
      calculateReadingProgress(articleTop, article.offsetHeight, window.innerHeight, window.scrollY),
    );
    return {
      percent,
      scrollY: Math.max(0, Math.round(window.scrollY)),
    };
  }, [articleId]);

  useEffect(() => {
    let cancelled = false;

    void refreshFromStorage().then(async (existing) => {
      if (cancelled) return;
      if (!existing) {
        const { percent, scrollY } = computeCurrentMetrics();
        const saved = await studyStorage.upsertProgress({
          slug,
          title,
          href,
          kind,
          categoryTitle,
          percent: Math.max(percent, 1),
          scrollY,
        });
        if (!cancelled) setRecord(saved);
      }
    });

    const onStudyChanged = () => {
      void refreshFromStorage();
    };
    window.addEventListener(STUDY_DATA_CHANGED_EVENT, onStudyChanged);
    return () => {
      cancelled = true;
      window.removeEventListener(STUDY_DATA_CHANGED_EVENT, onStudyChanged);
    };
  }, [slug, title, href, kind, categoryTitle, refreshFromStorage, computeCurrentMetrics]);

  // Salva progresso local em scroll com debounce leve + ao sair da página
  useEffect(() => {
    let timer: number | null = null;

    const persistNow = () => {
      const { percent, scrollY } = computeCurrentMetrics();
      const now = Date.now();
      const prev = lastSavedRef.current;
      if (
        Math.abs(percent - prev.percent) < 2 &&
        Math.abs(scrollY - prev.scrollY) < 80 &&
        now - prev.time < 2000
      ) {
        return;
      }
      lastSavedRef.current = { percent, scrollY, time: now };
      void studyStorage
        .upsertProgress({
          slug,
          title,
          href,
          kind,
          categoryTitle,
          percent,
          scrollY,
        })
        .then((saved) => setRecord(saved));
    };

    const onScroll = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(persistNow, 450);
    };

    const onLeave = () => {
      if (timer !== null) window.clearTimeout(timer);
      persistNow();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', onLeave);
    document.addEventListener('astro:before-swap', onLeave);

    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', onLeave);
      document.removeEventListener('astro:before-swap', onLeave);
    };
  }, [slug, title, href, kind, categoryTitle, computeCurrentMetrics]);

  const handleToggleCompleted = async () => {
    const nextCompleted = !record?.completed;
    const saved = await studyStorage.setCompleted(
      { slug, title, href, kind, categoryTitle },
      nextCompleted,
    );
    setRecord(saved);
    setStatusMessage(
      nextCompleted
        ? 'Texto marcado como concluído no seu navegador.'
        : 'Texto marcado como em andamento.',
    );
    window.setTimeout(() => setStatusMessage(''), 2600);
  };

  const completed = Boolean(record?.completed);
  const percent = record?.percent ?? 0;

  return (
    <section
      aria-label="Conclusão da leitura e progresso"
      data-testid="study-progress-controls"
      data-pagefind-ignore="all"
      className="no-print mt-12 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p
            className={`font-mono text-[11px] font-semibold tracking-[0.14em] uppercase ${
              completed ? 'text-[var(--color-success)]' : 'text-[var(--color-ink-muted)]'
            }`}
          >
            {completed ? 'Leitura concluída' : 'Fim da leitura'}
          </p>
          <p className="mt-1 text-sm text-[var(--color-ink-secondary)]">
            {completed
              ? 'Este texto já está salvo como concluído no seu histórico de estudo.'
              : 'Marque esta leitura como concluída para acompanhar sua evolução nas trilhas.'}
          </p>
          <a
            href="/privacidade/#meu-progresso"
            data-testid="study-progress-link"
            className="mt-2 inline-flex items-center gap-1 font-mono text-xs text-[var(--color-ink-muted)] underline decoration-[color:var(--color-border-strong)] underline-offset-4 transition-colors hover:text-[var(--color-accent)] hover:decoration-[var(--color-accent)]"
          >
            <span>Meu progresso ({completed ? '100%' : `${percent}%`})</span>
            <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        </div>

        <button
          type="button"
          onClick={handleToggleCompleted}
          aria-pressed={completed}
          data-testid="toggle-completed-btn"
          data-tooltip={
            completed
              ? 'Desmarcar conclusão desta leitura'
              : 'Salvar esta leitura como concluída'
          }
          className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-sm border px-4 font-mono text-xs font-medium transition-colors duration-[var(--duration-micro)] ${
            completed
              ? 'border-[var(--color-success)] bg-[var(--color-bg-subtle)] text-[var(--color-success)]'
              : 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-bg)] hover:border-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-ink)]'
          }`}
        >
          {completed ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <BookOpenCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{completed ? 'Leitura concluída' : 'Concluir leitura'}</span>
        </button>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </span>
    </section>
  );
}
