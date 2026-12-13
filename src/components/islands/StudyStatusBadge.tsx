import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, CornerDownRight } from 'lucide-react';
import {
  STUDY_DATA_CHANGED_EVENT,
  studyStorage,
  type ReadingProgressRecord,
} from '../../lib/study-storage';

interface Props {
  slug: string;
}

export function StudyStatusBadge({ slug }: Props) {
  const [record, setRecord] = useState<ReadingProgressRecord | null>(null);
  const [resumeTarget, setResumeTarget] = useState<{ scrollY: number; percent: number } | null>(
    null,
  );

  const loadStatus = useCallback(async () => {
    const all = await studyStorage.getAllProgress();
    const current = all.find((item) => item.slug === slug) ?? null;
    setRecord(current);
    return current;
  }, [slug]);

  useEffect(() => {
    let cancelled = false;

    void loadStatus().then((existing) => {
      if (cancelled) return;
      if (
        existing &&
        !existing.completed &&
        existing.scrollY > 180 &&
        existing.percent >= 8 &&
        !window.location.hash
      ) {
        setResumeTarget({ scrollY: existing.scrollY, percent: existing.percent });
      }
    });

    const onStudyChanged = () => {
      void loadStatus();
    };
    const onScroll = () => {
      if (window.scrollY > 180) {
        setResumeTarget(null);
      }
    };

    window.addEventListener(STUDY_DATA_CHANGED_EVENT, onStudyChanged);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelled = true;
      window.removeEventListener(STUDY_DATA_CHANGED_EVENT, onStudyChanged);
      window.removeEventListener('scroll', onScroll);
    };
  }, [loadStatus]);

  const handleResumePosition = () => {
    if (!resumeTarget) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: resumeTarget.scrollY,
      behavior: reduced ? 'auto' : 'smooth',
    });
    setResumeTarget(null);
  };

  if (record?.completed) {
    return (
      <>
        <span aria-hidden="true">·</span>
        <a
          href="/privacidade/#meu-progresso"
          data-testid="header-completed-badge"
          data-pagefind-ignore="all"
          data-tooltip="Leitura concluída — abrir Meu Progresso"
          data-tooltip-pos="bottom"
          className="inline-flex items-center gap-1 font-medium text-[var(--color-success)] underline-offset-4 transition-colors hover:underline"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Concluído</span>
        </a>
      </>
    );
  }

  if (resumeTarget) {
    return (
      <>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={handleResumePosition}
          data-testid="resume-reading-btn"
          data-pagefind-ignore="all"
          className="inline-flex cursor-pointer items-center gap-1 font-medium text-[var(--color-accent)] underline decoration-[color:var(--color-accent)]/40 underline-offset-4 transition-colors hover:decoration-[var(--color-accent)]"
        >
          <CornerDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Retomar ({resumeTarget.percent}%)</span>
        </button>
      </>
    );
  }

  return null;
}
