import { useCallback, useEffect, useState } from 'react';
import { Compass } from 'lucide-react';
import { STUDY_DATA_CHANGED_EVENT, studyStorage } from '../../lib/study-storage';
import { readActiveTrack, saveActiveTrack } from '../../lib/study-tracks';

export interface ActiveTrackStepContext {
  trackId: string;
  trackTitle: string;
  stepOrder: number;
  totalSteps: number;
  nextStep: { title: string; href: string } | null;
}

interface Props {
  studySlug: string;
  trackContexts: readonly ActiveTrackStepContext[];
}

function appendTrackParam(href: string, trackId: string): string {
  if (!href.startsWith('/estudo/') && !href.startsWith('/analises/')) return href;
  const [base, hash] = href.split('#');
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}trilha=${encodeURIComponent(trackId)}${hash ? `#${hash}` : ''}`;
}

export function ReadingContextBridge({ studySlug, trackContexts }: Props) {
  const [activeContext, setActiveContext] = useState<ActiveTrackStepContext | null>(null);

  const syncContext = useCallback(async () => {
    // 1. Sincroniza status ✓ em pré-requisitos (topo) e conceitos-chave (rodapé)
    const progress = await studyStorage.getAllProgress();
    const completedSet = new Set(progress.filter((p) => p.completed).map((p) => p.slug));

    document.querySelectorAll<HTMLElement>('[data-prereq-slug]').forEach((el) => {
      const slug = el.dataset.prereqSlug;
      if (!slug) return;
      const done = completedSet.has(slug);
      el.dataset.prereqCompleted = done ? 'true' : 'false';
      const mark = el.querySelector<HTMLElement>('[data-done-mark]');
      if (mark) mark.classList.toggle('hidden', !done);
    });

    document.querySelectorAll<HTMLElement>('[data-concept-slug]').forEach((el) => {
      const slug = el.dataset.conceptSlug;
      if (!slug) return;
      const done = completedSet.has(slug);
      el.dataset.conceptCompleted = done ? 'true' : 'false';
      const mark = el.querySelector<HTMLElement>('[data-done-mark]');
      if (mark) mark.classList.toggle('hidden', !done);
    });

    // 2. Identifica trilha ativa (prioriza ?trilha=<slug> da URL; senão usa trilha salva localmente)
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('trilha');
    let chosenTrackId = fromUrl;
    if (fromUrl && trackContexts.some((c) => c.trackId === fromUrl)) {
      saveActiveTrack(fromUrl);
    } else if (!fromUrl) {
      chosenTrackId = readActiveTrack();
    }

    const matched = chosenTrackId
      ? (trackContexts.find((ctx) => ctx.trackId === chosenTrackId) ?? null)
      : null;
    setActiveContext(matched);

    // 3. Atualiza o bloco "Próximo passo natural" no rodapé respeitando a trilha ativa
    const nextLink = document.querySelector<HTMLAnchorElement>('[data-testid="next-chapter-link"]');
    if (!nextLink) return;

    const labelEl = nextLink.querySelector<HTMLElement>('[data-next-chapter-label]');
    const titleEl = nextLink.querySelector<HTMLElement>('[data-next-chapter-title]');

    if (matched) {
      if (matched.nextStep) {
        nextLink.href = appendTrackParam(matched.nextStep.href, matched.trackId);
        nextLink.dataset.activeTrackStep = matched.trackId;
        if (labelEl) {
          labelEl.textContent = `Próximo na trilha (${matched.stepOrder + 1}/${matched.totalSteps}) →`;
        }
        if (titleEl) {
          titleEl.textContent = matched.nextStep.title;
        }
      } else {
        nextLink.href = `/trilhas/${matched.trackId}/`;
        nextLink.dataset.activeTrackStep = matched.trackId;
        if (labelEl) {
          labelEl.textContent = `Concluir trilha (${matched.stepOrder}/${matched.totalSteps}) →`;
        }
        if (titleEl) {
          titleEl.textContent = `Voltar à trilha "${matched.trackTitle}"`;
        }
      }
    }
  }, [trackContexts]);

  useEffect(() => {
    void syncContext();
    const onChanged = () => {
      void syncContext();
    };
    window.addEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
  }, [syncContext, studySlug]);

  if (!activeContext) return null;

  return (
    <div
      data-testid="active-track-banner"
      data-pagefind-ignore="all"
      className="no-print mt-3 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[color:var(--color-border)] bg-[color:var(--color-bg-subtle)] px-3 py-2 font-mono text-xs text-[var(--color-ink-secondary)]"
    >
      <span className="inline-flex items-center gap-1.5">
        <Compass className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
        <span>
          Trilha ativa:{' '}
          <a
            href={`/trilhas/${activeContext.trackId}/`}
            className="font-semibold text-[var(--color-ink)] underline decoration-[color:var(--color-border-strong)] underline-offset-4 hover:text-[var(--color-accent)]"
          >
            {activeContext.trackTitle}
          </a>{' '}
          (etapa {activeContext.stepOrder} de {activeContext.totalSteps})
        </span>
      </span>
      {activeContext.nextStep && (
        <a
          href={appendTrackParam(activeContext.nextStep.href, activeContext.trackId)}
          className="font-semibold text-[var(--color-accent)] underline-offset-4 hover:underline"
        >
          Próxima etapa →
        </a>
      )}
    </div>
  );
}
