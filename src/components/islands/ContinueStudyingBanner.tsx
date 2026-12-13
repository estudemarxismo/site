import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, BookMarked, CheckCircle2, HardDrive } from 'lucide-react';
import {
  STUDY_DATA_CHANGED_EVENT,
  studyStorage,
  type StudySnapshot,
} from '../../lib/study-storage';

export function ContinueStudyingBanner() {
  const [snapshot, setSnapshot] = useState<StudySnapshot | null>(null);

  const load = useCallback(async () => {
    const next = await studyStorage.getSnapshot();
    if (!next.lastRead && next.progress.length === 0 && next.annotations.length === 0) {
      setSnapshot(null);
      return;
    }
    setSnapshot(next);
  }, []);

  useEffect(() => {
    void load();
    const onChanged = () => {
      void load();
    };
    window.addEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
  }, [load]);

  if (!snapshot || !snapshot.lastRead) {
    return null;
  }

  const { lastRead, progress, annotations } = snapshot;
  const completedCount = progress.filter((p) => p.completed).length;

  return (
    <section
      aria-labelledby="titulo-continuar-estudo"
      data-testid="continue-studying-banner"
      className="mb-8 rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--color-accent)]">
            Continuar de onde parou · {lastRead.categoryTitle}
          </p>
          <h2
            id="titulo-continuar-estudo"
            className="mt-1 font-display text-2xl leading-snug font-semibold text-[var(--color-ink)]"
          >
            {lastRead.title}
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex items-center gap-2.5">
              <div
                role="progressbar"
                aria-label="Progresso na última leitura"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(lastRead.percent)}
                className="h-2 w-36 overflow-hidden rounded-full bg-[var(--color-bg-subtle)]"
              >
                <div
                  className="h-full rounded-full bg-[var(--color-accent)] transition-[width] duration-300"
                  style={{ width: `${Math.max(4, Math.round(lastRead.percent))}%` }}
                />
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-[var(--color-ink-secondary)]">
                {lastRead.completed ? 'Concluído' : `${Math.round(lastRead.percent)}%`}
              </span>
            </div>

            <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--color-ink-muted)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-success)]" aria-hidden="true" />
              {completedCount}{' '}
              {completedCount === 1 ? 'leitura concluída' : 'leituras concluídas'}
            </span>

            <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--color-ink-muted)]">
              <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
              {annotations.length}{' '}
              {annotations.length === 1 ? 'anotação salva' : 'anotações salvas'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={lastRead.href}
            className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-[var(--color-ink)] px-5 py-2.5 font-sans text-sm font-semibold text-[var(--color-bg)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-ink)]"
          >
            <span>{lastRead.completed ? 'Rever leitura' : 'Continuar leitura'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>

          <a
            href="/privacidade/#meu-progresso"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3.5 py-2 font-mono text-xs font-medium text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          >
            <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Meu progresso &amp; backup</span>
          </a>
        </div>
      </div>
    </section>
  );
}
