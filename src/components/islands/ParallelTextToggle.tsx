import { useEffect, useState } from 'react';
import { Languages } from 'lucide-react';
import {
  STUDY_DATA_CHANGED_EVENT,
  readParallelMode,
  saveParallelMode,
  type ParallelTextMode,
} from '../../lib/study-storage';

interface Props {
  articleId?: string;
}

export function ParallelTextToggle({ articleId = 'texto-estudo' }: Props) {
  const [passageCount, setPassageCount] = useState(0);
  const [mode, setMode] = useState<ParallelTextMode>('pt');

  useEffect(() => {
    const article = document.getElementById(articleId);
    if (!article) return;

    const count = article.querySelectorAll('[data-parallel-passage]').length;
    setPassageCount(count);
    if (count === 0) return;

    const initial = readParallelMode();
    const normalized: ParallelTextMode = initial === 'pt' ? 'pt' : 'side-by-side';
    setMode(normalized);
    article.dataset.parallelMode = normalized;

    const onStudyChanged = () => {
      const next = readParallelMode();
      const nextNormalized: ParallelTextMode = next === 'pt' ? 'pt' : 'side-by-side';
      setMode(nextNormalized);
      article.dataset.parallelMode = nextNormalized;
    };
    window.addEventListener(STUDY_DATA_CHANGED_EVENT, onStudyChanged);
    return () => {
      window.removeEventListener(STUDY_DATA_CHANGED_EVENT, onStudyChanged);
      delete article.dataset.parallelMode;
    };
  }, [articleId]);

  if (passageCount === 0) {
    return null;
  }

  const isShowingOriginal = mode !== 'pt';

  const handleToggle = () => {
    const nextMode: ParallelTextMode = isShowingOriginal ? 'pt' : 'side-by-side';
    setMode(nextMode);
    saveParallelMode(nextMode);
    const article = document.getElementById(articleId);
    if (article) {
      article.dataset.parallelMode = nextMode;
    }
  };

  return (
    <button
      type="button"
      data-testid="parallel-text-toggle"
      data-showing-original={isShowingOriginal ? 'true' : 'false'}
      data-pagefind-ignore="all"
      data-tooltip={
        isShowingOriginal
          ? 'Ocultar trechos no idioma original'
          : `Comparar ${passageCount} ${passageCount === 1 ? 'trecho' : 'trechos'} com o idioma original`
      }
      data-tooltip-pos="bottom"
      onClick={handleToggle}
      className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 font-mono text-xs font-medium transition-colors duration-[var(--duration-micro)] ${
        isShowingOriginal
          ? 'bg-[var(--color-ink)] text-[var(--color-bg)]'
          : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]'
      }`}
    >
      <Languages
        className={`h-3.5 w-3.5 shrink-0 ${isShowingOriginal ? 'text-[var(--color-bg)]' : 'text-[var(--color-accent)]'}`}
        aria-hidden="true"
      />
      <span>{isShowingOriginal ? 'Ocultar Original' : 'Exibir Original'}</span>
    </button>
  );
}
