import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, RotateCcw, Sparkles } from 'lucide-react';
import type { CategoryToken, PerfilTrilha } from '../../lib/content-schemas';
import {
  DIAGNOSTIC_STEPS,
  recommendStudyTrack,
  saveActiveTrack,
  type DiagnosticAnswers,
  type DiagnosticFamiliarity,
  type DiagnosticGoal,
  type DiagnosticTimeBudget,
} from '../../lib/study-tracks';

export interface DiagnosticTrackSummary {
  id: string;
  titulo: string;
  resumo: string;
  perfil: PerfilTrilha;
  perfilLabel: string;
  ritmoSugerido: string;
  duracaoFormatada: string;
  etapasCount: number;
  token: CategoryToken;
  firstStepHref: string;
  firstStepTitle: string;
}

interface Props {
  tracks: readonly DiagnosticTrackSummary[];
}

type WizardStep = 0 | 1 | 2 | 3;

const STEP_LABELS = ['Contato prévio', 'Tempo diário', 'Interesse'] as const;

function appendTrackQuery(href: string, trackId: string): string {
  if (!href.startsWith('/estudo/') && !href.startsWith('/analises/')) return href;
  const [base, hash] = href.split('#');
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}trilha=${encodeURIComponent(trackId)}${hash ? `#${hash}` : ''}`;
}

export function OnboardingQuiz({ tracks }: Props) {
  const [step, setStep] = useState<WizardStep>(0);
  const [familiarity, setFamiliarity] = useState<DiagnosticFamiliarity | null>(null);
  const [timeBudget, setTimeBudget] = useState<DiagnosticTimeBudget | null>(null);
  const [goal, setGoal] = useState<DiagnosticGoal | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  const trackById = new Map(tracks.map((t) => [t.id, t]));

  const focusStepHeading = () => {
    requestAnimationFrame(() => {
      headingRef.current?.focus();
    });
  };

  const handleSelectFamiliarity = (value: DiagnosticFamiliarity) => {
    setFamiliarity(value);
    setStep(1);
    focusStepHeading();
  };

  const handleSelectTimeBudget = (value: DiagnosticTimeBudget) => {
    setTimeBudget(value);
    setStep(2);
    focusStepHeading();
  };

  const handleSelectGoal = (value: DiagnosticGoal) => {
    setGoal(value);
    setStep(3);
    focusStepHeading();
  };

  const handleBack = () => {
    if (step === 0) return;
    setStep((prev) => (prev - 1) as WizardStep);
    focusStepHeading();
  };

  const handleReset = () => {
    setFamiliarity(null);
    setTimeBudget(null);
    setGoal(null);
    setStep(0);
    focusStepHeading();
  };

  const recommendation =
    step === 3 && familiarity && timeBudget && goal
      ? recommendStudyTrack({ familiarity, timeBudget, goal } satisfies DiagnosticAnswers)
      : null;

  const primaryTrack = recommendation
    ? (trackById.get(recommendation.primarySlug) ?? tracks[0])
    : null;
  const alternativeTrack = recommendation
    ? trackById.get(recommendation.alternativeSlug)
    : null;

  return (
    <div data-testid="onboarding-quiz" className="mt-4">
      {/* Indicador de progresso das 3 perguntas */}
      <nav aria-label="Etapas do diagnóstico" className="mb-5">
        <ol className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          {STEP_LABELS.map((label, idx) => {
            const isCurrent = step === idx;
            const isDone = step > idx;
            return (
              <li
                key={label}
                aria-current={isCurrent ? 'step' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 ${
                  isCurrent
                    ? 'border-[color:var(--color-accent)] bg-[color:var(--color-accent)] font-semibold text-[var(--color-accent-ink)]'
                    : isDone
                      ? 'border-[color:var(--color-success)] bg-[color:var(--color-bg-elevated)] text-[var(--color-success)]'
                      : 'border-[color:var(--color-border)] bg-[color:var(--color-bg-elevated)] text-[var(--color-ink-muted)]'
                }`}
              >
                <span aria-hidden="true">{isDone ? '✓' : `${idx + 1}.`}</span>
                <span>{label}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Pergunta 1 */}
      {step === 0 && (
        <div data-testid="diagnostic-step-1">
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-xl font-semibold text-[var(--color-ink)] focus:outline-none"
          >
            1 de 3 · {DIAGNOSTIC_STEPS.familiarity.question}
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {DIAGNOSTIC_STEPS.familiarity.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                data-testid={`diag-q1-${opt.value}`}
                onClick={() => handleSelectFamiliarity(opt.value)}
                className={`group flex min-h-24 cursor-pointer flex-col justify-between gap-2 rounded-sm border p-4 text-left transition-colors duration-[var(--duration-micro)] hover:border-[color:var(--color-accent)] hover:bg-[color:var(--color-bg)] ${
                  familiarity === opt.value
                    ? 'border-[color:var(--color-accent)] bg-[color:var(--color-bg)]'
                    : 'border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)]'
                }`}
              >
                <span className="font-sans text-sm font-semibold text-[var(--color-ink)] group-hover:text-[var(--color-accent)]">
                  {opt.label}
                </span>
                <span className="font-serif text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                  {opt.hint}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Pergunta 2 */}
      {step === 1 && (
        <div data-testid="diagnostic-step-2">
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-xl font-semibold text-[var(--color-ink)] focus:outline-none"
          >
            2 de 3 · {DIAGNOSTIC_STEPS.timeBudget.question}
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {DIAGNOSTIC_STEPS.timeBudget.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                data-testid={`diag-q2-${opt.value}`}
                onClick={() => handleSelectTimeBudget(opt.value)}
                className={`group flex min-h-24 cursor-pointer flex-col justify-between gap-2 rounded-sm border p-4 text-left transition-colors duration-[var(--duration-micro)] hover:border-[color:var(--color-accent)] hover:bg-[color:var(--color-bg)] ${
                  timeBudget === opt.value
                    ? 'border-[color:var(--color-accent)] bg-[color:var(--color-bg)]'
                    : 'border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)]'
                }`}
              >
                <span className="font-sans text-sm font-semibold text-[var(--color-ink)] group-hover:text-[var(--color-accent)]">
                  {opt.label}
                </span>
                <span className="font-serif text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                  {opt.hint}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-3 font-mono text-xs text-[var(--color-ink-secondary)] hover:border-[color:var(--color-accent)] hover:text-[var(--color-ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Voltar à pergunta 1</span>
            </button>
          </div>
        </div>
      )}

      {/* Pergunta 3 */}
      {step === 2 && (
        <div data-testid="diagnostic-step-3">
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-xl font-semibold text-[var(--color-ink)] focus:outline-none"
          >
            3 de 3 · {DIAGNOSTIC_STEPS.goal.question}
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {DIAGNOSTIC_STEPS.goal.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                data-testid={`diag-q3-${opt.value}`}
                onClick={() => handleSelectGoal(opt.value)}
                className={`group flex min-h-24 cursor-pointer flex-col justify-between gap-2 rounded-sm border p-4 text-left transition-colors duration-[var(--duration-micro)] hover:border-[color:var(--color-accent)] hover:bg-[color:var(--color-bg)] ${
                  goal === opt.value
                    ? 'border-[color:var(--color-accent)] bg-[color:var(--color-bg)]'
                    : 'border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)]'
                }`}
              >
                <span className="font-sans text-sm font-semibold text-[var(--color-ink)] group-hover:text-[var(--color-accent)]">
                  {opt.label}
                </span>
                <span className="font-serif text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                  {opt.hint}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-3 font-mono text-xs text-[var(--color-ink-secondary)] hover:border-[color:var(--color-accent)] hover:text-[var(--color-ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Voltar à pergunta 2</span>
            </button>
          </div>
        </div>
      )}

      {/* Resultado recomendado */}
      {step === 3 && recommendation && primaryTrack && (
        <div
          role="status"
          aria-live="polite"
          data-testid="diagnostic-result"
          data-recommended-slug={primaryTrack.id}
          className="rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] p-5 sm:p-6"
          style={{ borderLeftWidth: '4px', borderLeftColor: `var(--cat-${primaryTrack.token}-bg)` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-[0.12em] uppercase text-[var(--color-accent)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Trilha recomendada para o seu momento</span>
            </p>
            <button
              type="button"
              onClick={handleReset}
              data-testid="diagnostic-reset-btn"
              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-sm border border-[color:var(--color-border-strong)] px-2.5 font-mono text-[11px] text-[var(--color-ink-secondary)] hover:border-[color:var(--color-accent)] hover:text-[var(--color-ink)]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Refazer diagnóstico</span>
            </button>
          </div>

          <h3
            ref={headingRef}
            tabIndex={-1}
            className="mt-2 font-display text-2xl font-semibold text-[var(--color-ink)] focus:outline-none sm:text-3xl"
          >
            {primaryTrack.titulo}
          </h3>

          <p className="mt-1 font-mono text-xs text-[var(--color-ink-muted)]">
            {primaryTrack.perfilLabel} · {primaryTrack.ritmoSugerido} · {primaryTrack.duracaoFormatada}{' '}
            · {primaryTrack.etapasCount} etapas
          </p>

          <p className="mt-3 max-w-2xl font-serif text-base leading-relaxed text-[var(--color-ink-secondary)]">
            {recommendation.reason}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href={`/trilhas/${primaryTrack.id}/`}
              onClick={() => saveActiveTrack(primaryTrack.id)}
              data-testid="diagnostic-open-track"
              className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-[color:var(--color-accent)] px-4 py-2 font-mono text-xs font-semibold text-[var(--color-accent-ink)] transition-colors hover:bg-[color:var(--color-accent-hover)]"
            >
              <span>Abrir trilha recomendada</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <a
              href={appendTrackQuery(primaryTrack.firstStepHref, primaryTrack.id)}
              onClick={() => saveActiveTrack(primaryTrack.id)}
              className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] px-4 py-2 font-mono text-xs font-semibold text-[var(--color-ink)] transition-colors hover:border-[color:var(--color-accent)] hover:text-[var(--color-accent)]"
            >
              <span>Começar pela etapa 1 ({primaryTrack.firstStepTitle})</span>
            </a>

            <a
              href={`#${primaryTrack.id}`}
              onClick={() => saveActiveTrack(primaryTrack.id)}
              className="font-mono text-xs text-[var(--color-ink-muted)] underline underline-offset-4 hover:text-[var(--color-accent)]"
            >
              Ver roteiro abaixo ↓
            </a>
          </div>

          {alternativeTrack && alternativeTrack.id !== primaryTrack.id && (
            <p className="mt-4 border-t border-[color:var(--color-border)] pt-3 font-mono text-xs text-[var(--color-ink-muted)]">
              Outra boa alternativa:{' '}
              <a
                href={`/trilhas/${alternativeTrack.id}/`}
                onClick={() => saveActiveTrack(alternativeTrack.id)}
                className="font-semibold text-[var(--color-ink-secondary)] underline underline-offset-4 hover:text-[var(--color-accent)]"
              >
                {alternativeTrack.titulo} ({alternativeTrack.ritmoSugerido})
              </a>
            </p>
          )}
        </div>
      )}

      {/* Acesso direto por perfil para leitores que já sabem qual trilha querem */}
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-[color:var(--color-border)] pt-4 text-xs">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-[var(--color-ink-muted)]">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Acesso direto:</span>
        </span>
        {tracks.map((track) => (
          <a
            key={track.id}
            href={`/trilhas/${track.id}/`}
            onClick={() => saveActiveTrack(track.id)}
            className="font-mono text-xs text-[var(--color-ink-secondary)] underline decoration-[color:var(--color-border-strong)] underline-offset-4 transition-colors hover:text-[var(--color-accent)] hover:decoration-[var(--color-accent)]"
          >
            {track.titulo}
          </a>
        ))}
      </div>
    </div>
  );
}
