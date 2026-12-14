import { z } from 'astro/zod';
import type { PerfilTrilha } from './content-schemas';

export const QUIZ_ANSWERS_STORAGE_KEY = 'estudemarxismo:quiz-answers';
export const ACTIVE_TRACK_STORAGE_KEY = 'estudemarxismo:active-track';
export const TRACK_STATE_CHANGED_EVENT = 'estude:study-data-changed';

export const quizAnswerRecordSchema = z.object({
  selectedIndex: z.number().int().min(0).max(10),
  correct: z.boolean(),
  answeredAt: z.string().min(10),
});

export type QuizAnswerRecord = z.infer<typeof quizAnswerRecordSchema>;

export const quizAnswersMapSchema = z.record(z.string().min(1).max(120), quizAnswerRecordSchema);

export type QuizAnswersMap = Record<string, QuizAnswerRecord>;

let memoryQuizAnswers: QuizAnswersMap = {};
let memoryActiveTrack: string | null = null;

function resolveStorage(storage?: Storage | null): Storage | null {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function dispatchTrackStateChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(TRACK_STATE_CHANGED_EVENT));
  }
}

export function readQuizAnswers(storage?: Storage | null): QuizAnswersMap {
  const target = resolveStorage(storage);
  if (!target) return { ...memoryQuizAnswers };
  try {
    const raw = target.getItem(QUIZ_ANSWERS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = quizAnswersMapSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return { ...memoryQuizAnswers };
  }
}

export function saveQuizAnswer(
  stepKey: string,
  selectedIndex: number,
  correct: boolean,
  storage?: Storage | null,
): QuizAnswerRecord {
  const record: QuizAnswerRecord = {
    selectedIndex,
    correct,
    answeredAt: new Date().toISOString(),
  };
  const current = readQuizAnswers(storage);
  const next: QuizAnswersMap = { ...current, [stepKey]: record };
  memoryQuizAnswers = next;

  const target = resolveStorage(storage);
  if (target) {
    try {
      target.setItem(QUIZ_ANSWERS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Mantém em memória caso quota ou modo privado restrito bloqueiem escrita
    }
  }
  dispatchTrackStateChanged();
  return record;
}

export function clearQuizAnswer(stepKey: string, storage?: Storage | null): void {
  const current = readQuizAnswers(storage);
  if (!(stepKey in current)) return;
  const next = { ...current };
  delete next[stepKey];
  memoryQuizAnswers = next;

  const target = resolveStorage(storage);
  if (target) {
    try {
      if (Object.keys(next).length === 0) {
        target.removeItem(QUIZ_ANSWERS_STORAGE_KEY);
      } else {
        target.setItem(QUIZ_ANSWERS_STORAGE_KEY, JSON.stringify(next));
      }
    } catch {
      // Ignora erro de escrita
    }
  }
  dispatchTrackStateChanged();
}

export function clearAllQuizAnswers(storage?: Storage | null): void {
  memoryQuizAnswers = {};
  const target = resolveStorage(storage);
  if (target) {
    try {
      target.removeItem(QUIZ_ANSWERS_STORAGE_KEY);
    } catch {
      // Ignora erro de escrita
    }
  }
}

export function readActiveTrack(storage?: Storage | null): string | null {
  const target = resolveStorage(storage);
  if (!target) return memoryActiveTrack;
  try {
    const raw = target.getItem(ACTIVE_TRACK_STORAGE_KEY);
    return raw && /^[a-z0-9-]+$/.test(raw) ? raw : null;
  } catch {
    return memoryActiveTrack;
  }
}

export function saveActiveTrack(trackSlug: string, storage?: Storage | null): boolean {
  if (!/^[a-z0-9-]+$/.test(trackSlug)) return false;
  memoryActiveTrack = trackSlug;
  const target = resolveStorage(storage);
  if (target) {
    try {
      target.setItem(ACTIVE_TRACK_STORAGE_KEY, trackSlug);
    } catch {
      return false;
    }
  }
  dispatchTrackStateChanged();
  return true;
}

export function clearActiveTrack(storage?: Storage | null): void {
  memoryActiveTrack = null;
  const target = resolveStorage(storage);
  if (target) {
    try {
      target.removeItem(ACTIVE_TRACK_STORAGE_KEY);
    } catch {
      // Ignora
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  Diagnóstico "Por onde começar?" (3 perguntas -> trilha recomendada)       */
/* -------------------------------------------------------------------------- */

export type DiagnosticFamiliarity = 'nenhuma' | 'alguma' | 'regular';
export type DiagnosticTimeBudget = '15-min' | '20-30-min' | '45-min-mais';
export type DiagnosticGoal = 'fundamentos' | 'o-capital' | 'seculo-xx-brasil';

export interface DiagnosticAnswers {
  familiarity: DiagnosticFamiliarity;
  timeBudget: DiagnosticTimeBudget;
  goal: DiagnosticGoal;
}

export interface DiagnosticRecommendation {
  primarySlug: string;
  primaryPerfil: PerfilTrilha;
  alternativeSlug: string;
  reason: string;
}

export interface DiagnosticOption<T extends string> {
  value: T;
  label: string;
  hint: string;
}

export const DIAGNOSTIC_STEPS: {
  familiarity: {
    question: string;
    options: readonly DiagnosticOption<DiagnosticFamiliarity>[];
  };
  timeBudget: {
    question: string;
    options: readonly DiagnosticOption<DiagnosticTimeBudget>[];
  };
  goal: {
    question: string;
    options: readonly DiagnosticOption<DiagnosticGoal>[];
  };
} = {
  familiarity: {
    question: 'Qual é o seu contato atual com textos marxistas?',
    options: [
      {
        value: 'nenhuma',
        label: 'Estou começando do zero',
        hint: 'Quero explicações diretas, vocabulário explicado e ordem progressiva.',
      },
      {
        value: 'alguma',
        label: 'Já li resumos, aulas ou textos introdutórios',
        hint: 'Conheço noções gerais e quero aprofundar obras clássicas com método.',
      },
      {
        value: 'regular',
        label: 'Já leio clássicos com certa frequência',
        hint: 'Busco debates do século XX, imperialismo, hegemonia e realidade brasileira.',
      },
    ],
  },
  timeBudget: {
    question: 'Quanto tempo você costuma ter disponível por dia?',
    options: [
      {
        value: '15-min',
        label: 'Cerca de 15 minutos por dia',
        hint: 'Intervalos curtos, transporte ou leitura rápida antes de dormir.',
      },
      {
        value: '20-30-min',
        label: 'Entre 20 e 30 minutos por dia',
        hint: 'Ritmo constante para ler capítulos curtos com calma e anotações.',
      },
      {
        value: '45-min-mais',
        label: '45 minutos ou mais por sessão',
        hint: 'Sessões mais longas para textos densos, notas críticas e conexões.',
      },
    ],
  },
  goal: {
    question: 'O que mais desperta seu interesse neste momento?',
    options: [
      {
        value: 'fundamentos',
        label: 'Entender os fundamentos com clareza',
        hint: 'História, classes sociais, trabalho, salário e método materialista.',
      },
      {
        value: 'o-capital',
        label: 'Estudar O Capital e a crítica da economia política',
        hint: 'Mercadoria, valor, fetichismo, mais-valia e dinâmica do capital.',
      },
      {
        value: 'seculo-xx-brasil',
        label: 'Debates do século XX, Sul Global e Brasil',
        hint: 'Estado, imperialismo, hegemonia, colonialismo e formação brasileira.',
      },
    ],
  },
};

export function recommendStudyTrack(answers: DiagnosticAnswers): DiagnosticRecommendation {
  const { familiarity, timeBudget, goal } = answers;

  if (timeBudget === '15-min' && goal !== 'seculo-xx-brasil') {
    const alternativeSlug =
      goal === 'o-capital' && familiarity !== 'nenhuma' ? 'guia-o-capital' : 'primeiros-passos';
    return {
      primarySlug: 'estudo-em-pilulas',
      primaryPerfil: 'pouco-tempo',
      alternativeSlug,
      reason:
        'Com cerca de 15 minutos por dia, blocos curtos de 3 a 15 minutos garantem constância sem perder rigor conceitual — conectando clássicos, verbetes e temas contemporâneos.',
    };
  }

  if (goal === 'o-capital' && familiarity !== 'nenhuma') {
    return {
      primarySlug: 'guia-o-capital',
      primaryPerfil: 'intermediario',
      alternativeSlug: timeBudget === '15-min' ? 'estudo-em-pilulas' : 'primeiros-passos',
      reason:
        'Você já tem repertório inicial e quer enfrentar a crítica da economia política: esta trilha prepara o método antes de mergulhar no Capítulo I de O Capital.',
    };
  }

  if (
    goal === 'seculo-xx-brasil' &&
    (familiarity === 'regular' || timeBudget === '45-min-mais')
  ) {
    return {
      primarySlug: 'marxismo-no-seculo-xx',
      primaryPerfil: 'avancado',
      alternativeSlug: 'guia-o-capital',
      reason:
        'Seu interesse em Estado, imperialismo, hegemonia e pensamento crítico brasileiro combina diretamente com esta trilha avançada de leituras comparadas.',
    };
  }

  if (familiarity === 'regular' && timeBudget === '45-min-mais') {
    return {
      primarySlug: goal === 'o-capital' ? 'guia-o-capital' : 'marxismo-no-seculo-xx',
      primaryPerfil: goal === 'o-capital' ? 'intermediario' : 'avancado',
      alternativeSlug: goal === 'o-capital' ? 'marxismo-no-seculo-xx' : 'guia-o-capital',
      reason:
        'Com hábito de leitura e sessões mais longas, você aproveita melhor um percurso denso com conexões entre economia política, Estado e debates contemporâneos.',
    };
  }

  if (goal === 'seculo-xx-brasil' && familiarity === 'alguma') {
    return {
      primarySlug: 'marxismo-no-seculo-xx',
      primaryPerfil: 'avancado',
      alternativeSlug: 'primeiros-passos',
      reason:
        'Como você já conhece noções básicas e busca debates do século XX, Sul Global e Brasil, esta trilha conecta Lênin, Luxemburgo, Gramsci, Fanon e o dossiê brasileiro.',
    };
  }

  if (goal === 'o-capital' && familiarity === 'nenhuma') {
    return {
      primarySlug: 'primeiros-passos',
      primaryPerfil: 'total-iniciante',
      alternativeSlug: 'guia-o-capital',
      reason:
        'Para aproveitar O Capital sem travar logo no início, começar pelos Primeiros Passos constrói a base de materialismo, salário e valor — e termina justamente preparando a entrada em O Capital.',
    };
  }

  return {
    primarySlug: 'primeiros-passos',
    primaryPerfil: 'total-iniciante',
    alternativeSlug: timeBudget === '15-min' ? 'estudo-em-pilulas' : 'guia-o-capital',
    reason:
      'Um roteiro claro, em 5 etapas progressivas, que parte da biografia histórica de Marx até a preparação metodológica para O Capital sem pressupor leituras anteriores.',
  };
}

/* -------------------------------------------------------------------------- */
/*  Seletor "Explorar um conceito aleatório"                                  */
/* -------------------------------------------------------------------------- */

export interface RandomizableItem {
  slug: string;
  title: string;
  href: string;
  type?: string;
}

export function pickRandomConcept<T extends RandomizableItem>(
  items: readonly T[],
  excludeSlug?: string | null,
  rng: () => number = Math.random,
): T | null {
  if (items.length === 0) return null;
  if (items.length === 1) return items[0];

  const pool = excludeSlug ? items.filter((item) => item.slug !== excludeSlug) : items;
  const candidates = pool.length > 0 ? pool : items;
  const raw = rng();
  const clamped = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
  const index = Math.floor(clamped * candidates.length);
  return candidates[index] ?? candidates[0];
}
