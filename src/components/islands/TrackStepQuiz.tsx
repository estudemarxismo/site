import { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { TrilhaQuiz } from '../../lib/content-schemas';
import {
  TRACK_STATE_CHANGED_EVENT,
  clearQuizAnswer,
  readQuizAnswers,
  saveQuizAnswer,
} from '../../lib/study-tracks';

interface Props {
  stepKey: string;
  reflection?: string;
  quiz?: TrilhaQuiz;
}

export function TrackStepQuiz({ stepKey, reflection, quiz }: Props) {
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    const sync = () => {
      const saved = readQuizAnswers()[stepKey];
      if (saved && quiz && saved.selectedIndex < quiz.opcoes.length) {
        setSelected(saved.selectedIndex);
      } else {
        setSelected(null);
      }
    };

    sync();
    window.addEventListener(TRACK_STATE_CHANGED_EVENT, sync);
    return () => window.removeEventListener(TRACK_STATE_CHANGED_EVENT, sync);
  }, [stepKey, quiz]);

  if (!reflection && !quiz) return null;

  const isAnswered = selected !== null;
  const isCorrect = quiz ? selected === quiz.resposta_correta : false;

  const handleSelect = (idx: number) => {
    if (!quiz || isAnswered) return;
    setSelected(idx);
    saveQuizAnswer(stepKey, idx, idx === quiz.resposta_correta);
  };

  const handleReset = () => {
    setSelected(null);
    clearQuizAnswer(stepKey);
  };

  return (
    <div
      data-testid={`track-step-quiz-${stepKey}`}
      data-quiz-answered={isAnswered ? 'true' : 'false'}
      data-quiz-correct={isAnswered ? (isCorrect ? 'true' : 'false') : undefined}
      className="mt-3 space-y-4 border-t border-[color:var(--color-border)] pt-3.5 text-sm"
    >
      {reflection && (
        <div className="rounded-sm bg-[color:var(--color-bg-subtle)] px-3.5 py-2.5">
          <p className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--color-ink-muted)]">
            Pergunta de reflexão
          </p>
          <p className="mt-1 font-serif text-sm leading-relaxed text-[var(--color-ink)]">
            {reflection}
          </p>
        </div>
      )}

      {quiz && (
        <div>
          <p className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--color-ink-muted)]">
            Verificação rápida
          </p>
          <p className="mt-1 font-sans text-sm font-medium text-[var(--color-ink)]">
            {quiz.pergunta}
          </p>

          <ul className="mt-2.5 space-y-2">
            {quiz.opcoes.map((opcao, idx) => {
              const isSelected = selected === idx;
              const isRightOption = idx === quiz.resposta_correta;

              let styleClass =
                'border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-ink-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-ink)]';

              if (isAnswered) {
                if (isRightOption) {
                  styleClass =
                    'border-[var(--color-success)] bg-[var(--color-bg-subtle)] text-[var(--color-ink)] font-medium';
                } else if (isSelected) {
                  styleClass =
                    'border-[var(--color-error)] bg-[var(--color-bg-subtle)] text-[var(--color-ink)]';
                } else {
                  styleClass =
                    'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-ink-muted)] opacity-75';
                }
              }

              return (
                <li key={idx}>
                  <button
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelect(idx)}
                    data-testid={`quiz-option-${stepKey}-${idx}`}
                    className={`flex min-h-10 w-full cursor-pointer items-start gap-2.5 rounded-sm border px-3 py-2 text-left text-sm transition-colors duration-[var(--duration-micro)] disabled:cursor-default ${styleClass}`}
                  >
                    <span className="mt-0.5 font-mono text-xs font-semibold text-[var(--color-ink-muted)]">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="flex-1 leading-snug">{opcao}</span>
                    {isAnswered && isRightOption && (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]"
                        aria-hidden="true"
                      />
                    )}
                    {isAnswered && isSelected && !isRightOption && (
                      <XCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-error)]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          <div role="status" aria-live="polite" className="mt-3">
            {isAnswered && (
              <div className="flex flex-wrap items-start justify-between gap-3 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] p-3">
                <div className="flex-1 space-y-1">
                  <p className="font-serif text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                    <strong
                      className={
                        isCorrect
                          ? 'font-sans font-semibold text-[var(--color-success)]'
                          : 'font-sans font-semibold text-[var(--color-error)]'
                      }
                    >
                      {isCorrect ? 'Correto.' : 'Quase lá.'}
                    </strong>{' '}
                    {quiz.explicacao}
                  </p>
                  <p className="font-mono text-[10px] text-[var(--color-ink-muted)]">
                    Resposta salva neste navegador
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-sm border border-[var(--color-border-strong)] px-2.5 font-mono text-[11px] text-[var(--color-ink-secondary)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-ink)]"
                >
                  <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Refazer</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Alias semântico correspondente à especificação da Issue #21. */
export const StudyQuizCheck = TrackStepQuiz;
