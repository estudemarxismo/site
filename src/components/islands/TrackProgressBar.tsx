import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { STUDY_DATA_CHANGED_EVENT, studyStorage } from '../../lib/study-storage';
import { saveActiveTrack } from '../../lib/study-tracks';

interface Props {
  trackId: string;
  stepRefs: string[];
  token: 'materialismo' | 'economia' | 'filosofia' | 'historia' | 'teoria' | 'nacional';
}

export function TrackProgressBar({ trackId, stepRefs, token }: Props) {
  const [completedCount, setCompletedCount] = useState(0);

  const syncTrack = useCallback(async () => {
    const progress = await studyStorage.getAllProgress();
    const completedSet = new Set(progress.filter((p) => p.completed).map((p) => p.slug));
    const count = stepRefs.filter((ref) => completedSet.has(ref)).length;
    setCompletedCount(count);

    const section = document.getElementById(trackId);
    if (!section) return;
    section.querySelectorAll<HTMLElement>('[data-track-step-ref]').forEach((el) => {
      const ref = el.dataset.trackStepRef;
      if (!ref) return;
      const done = completedSet.has(ref);
      el.dataset.stepCompleted = done ? 'true' : 'false';
      const badge = el.querySelector<HTMLElement>('[data-step-done-badge]');
      if (badge) {
        badge.classList.toggle('hidden', !done);
      }
    });
  }, [trackId, stepRefs]);

  useEffect(() => {
    void syncTrack();
    const onChanged = () => {
      void syncTrack();
    };
    const onStepActivate = (event: Event) => {
      const target = event.target as HTMLElement | null;
      const link = target?.closest<HTMLAnchorElement>('[data-track-step-ref]');
      if (!link) return;
      const owner = link.dataset.trackOwner;
      if (owner === trackId) {
        saveActiveTrack(trackId);
      }
    };
    window.addEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
    document.addEventListener('click', onStepActivate);
    return () => {
      window.removeEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
      document.removeEventListener('click', onStepActivate);
    };
  }, [syncTrack, trackId]);

  const total = Math.max(stepRefs.length, 1);
  const percent = Math.round((completedCount / total) * 100);

  return (
    <div
      data-testid={`track-progress-${trackId}`}
      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5"
    >
      <div className="flex items-center gap-2 font-mono text-xs text-[var(--color-ink-secondary)]">
        <CheckCircle2
          className="h-3.5 w-3.5"
          style={{
            color: completedCount > 0 ? 'var(--color-success)' : 'var(--color-ink-muted)',
          }}
          aria-hidden="true"
        />
        <span>
          Seu progresso:{' '}
          <strong className="text-[var(--color-ink)]">
            {completedCount} de {stepRefs.length}
          </strong>{' '}
          {stepRefs.length === 1 ? 'etapa concluída' : 'etapas concluídas'}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div
          role="progressbar"
          aria-label={`Progresso na trilha (${completedCount} de ${stepRefs.length} etapas)`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-2 w-32 overflow-hidden rounded-full bg-[var(--color-bg-subtle)]"
        >
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{
              width: `${percent}%`,
              backgroundColor: `var(--cat-${token}-bg)`,
            }}
          />
        </div>
        <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--color-ink-muted)]">
          {percent}%
        </span>
      </div>
    </div>
  );
}
