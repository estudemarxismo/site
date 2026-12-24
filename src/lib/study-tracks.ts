/**
 * Estado local das trilhas: respostas do mini-quiz por etapa, trilha ativa,
 * diagnóstico "Por onde começar?" (3 perguntas → trilha recomendada) e sorteio de
 * conceito.
 *
 * Módulo client-safe (sem zod e sem `astro:content`; lê `PerfilTrilha` só como
 * tipo). A persistência usa `localStorage` com fallback em memória quando o
 * armazenamento está bloqueado, e toda escrita que altera o estado notifica as
 * ilhas pelo evento `estude:study-data-changed`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
import type { PerfilTrilha } from './content-schemas';
import { normalizeQuizAnswersMap, type QuizAnswerRecord, type QuizAnswersMap } from './study-guards';

/**
 * Reexporta os tipos do mapa de respostas do mini-quiz definidos em
 * `./study-guards` (`QuizAnswerRecord` e `QuizAnswersMap`) para os consumidores
 * de trilhas importarem tudo de `./study-tracks`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type { QuizAnswerRecord, QuizAnswersMap } from './study-guards';

/**
 * Chave de `localStorage` do mapa de respostas do mini-quiz
 * (`'estudemarxismo:quiz-answers'`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
export const QUIZ_ANSWERS_STORAGE_KEY = 'estudemarxismo:quiz-answers';

/**
 * Chave de `localStorage` do slug da trilha ativa (`'estudemarxismo:active-track'`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
export const ACTIVE_TRACK_STORAGE_KEY = 'estudemarxismo:active-track';

/**
 * Evento global de `window` emitido após gravar/limpar respostas do quiz ou a
 * trilha ativa (`'estude:study-data-changed'`). É o mesmo literal de
 * `STUDY_DATA_CHANGED_EVENT` em `study-storage.ts`, para que as ilhas ouçam uma
 * única notificação.
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.2 — Eventos globais (`estude:*`)
 */
export const TRACK_STATE_CHANGED_EVENT = 'estude:study-data-changed';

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

/**
 * Lê e valida (`normalizeQuizAnswersMap`) o mapa de respostas do mini-quiz.
 * Conteúdo inválido descarta o mapa (`{}`); sem armazenamento disponível (SSR ou
 * bloqueado), devolve o último estado em memória.
 *
 * @param storage Armazenamento alternativo; default é `window.localStorage` (quando existe).
 * @returns Mapa `stepKey → QuizAnswerRecord`; `{}` quando vazio ou inválido.
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function readQuizAnswers(storage?: Storage | null): QuizAnswersMap {
  const target = resolveStorage(storage);
  if (!target) return { ...memoryQuizAnswers };
  try {
    const raw = target.getItem(QUIZ_ANSWERS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = normalizeQuizAnswersMap(JSON.parse(raw));
    return parsed ?? {};
  } catch {
    return { ...memoryQuizAnswers };
  }
}

/**
 * Grava a resposta de uma etapa no mapa (`stepKey → { selectedIndex, correct,
 * answeredAt }`), preservando as demais. Falha de escrita no `localStorage` mantém
 * o registro em memória e não lança; a escrita bem-sucedida emite
 * `estude:study-data-changed`.
 *
 * @param stepKey Identificador da etapa (ex.: `'primeiros-passos-1'`).
 * @param selectedIndex Índice da alternativa escolhida.
 * @param correct Se a alternativa escolhida é a correta.
 * @param storage Armazenamento alternativo; default é `window.localStorage` (quando existe).
 * @returns Registro gravado, com `answeredAt` em ISO-8601.
 * @example
 * saveQuizAnswer('primeiros-passos-1', 0, true);
 * // { selectedIndex: 0, correct: true, answeredAt: '2026-12-16T12:00:00.000Z' }
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * Remove a resposta de uma etapa (e a chave do `localStorage` quando o mapa fica
 * vazio). No-op quando a etapa não tem resposta. Emite
 * `estude:study-data-changed` apenas quando remove.
 *
 * @param stepKey Identificador da etapa a remover.
 * @param storage Armazenamento alternativo; default é `window.localStorage` (quando existe).
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * Zera o mapa de respostas em memória e remove a chave do `localStorage`. Não
 * emite `estude:study-data-changed` (quem chama — `clearAllLocalData` em
 * `study-storage.ts` — notifica em seguida).
 *
 * @param storage Armazenamento alternativo; default é `window.localStorage` (quando existe).
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * Lê o slug da trilha ativa; só aceita o formato `[a-z0-9-]+` (senão `null`).
 * Sem armazenamento disponível, devolve o valor em memória.
 *
 * @param storage Armazenamento alternativo; default é `window.localStorage` (quando existe).
 * @returns Slug da trilha ativa ou `null` quando ausente/inválido.
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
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

/**
 * Valida o slug (`^[a-z0-9-]+$`), grava em memória e no `localStorage` e emite
 * `estude:study-data-changed`.
 *
 * @param trackSlug Slug da trilha a marcar como ativa.
 * @param storage Armazenamento alternativo; default é `window.localStorage` (quando existe).
 * @returns `true` quando o slug é válido e a gravação concluiu (ou não há armazenamento); `false` para slug inválido ou erro de escrita.
 * @example
 * saveActiveTrack('primeiros-passos'); // true
 * saveActiveTrack('Primeiros Passos'); // false (fora de [a-z0-9-]+)
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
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

/**
 * Limpa a trilha ativa da memória e do `localStorage`. Não emite
 * `estude:study-data-changed`.
 *
 * @param storage Armazenamento alternativo; default é `window.localStorage` (quando existe).
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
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

/**
 * Resposta da 1ª pergunta do diagnóstico: contato atual com textos marxistas.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type DiagnosticFamiliarity = 'nenhuma' | 'alguma' | 'regular';

/**
 * Resposta da 2ª pergunta do diagnóstico: tempo disponível por dia.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type DiagnosticTimeBudget = '15-min' | '20-30-min' | '45-min-mais';

/**
 * Resposta da 3ª pergunta do diagnóstico: objetivo de estudo.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type DiagnosticGoal = 'fundamentos' | 'o-capital' | 'seculo-xx-brasil';

/**
 * Respostas completas do diagnóstico "Por onde começar?" (uma por pergunta).
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface DiagnosticAnswers {
  /** Contato atual com textos marxistas. */
  familiarity: DiagnosticFamiliarity;
  /** Tempo disponível por dia. */
  timeBudget: DiagnosticTimeBudget;
  /** Objetivo de estudo. */
  goal: DiagnosticGoal;
}

/**
 * Recomendação devolvida por `recommendStudyTrack`: trilha primária (slug +
 * perfil), alternativa e justificativa exibida ao leitor.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface DiagnosticRecommendation {
  /** Slug da trilha recomendada. */
  primarySlug: string;
  /** Perfil de trilha (`PerfilTrilha` de `@estudemarxismo/shared`) associado à recomendada. */
  primaryPerfil: PerfilTrilha;
  /** Slug da trilha alternativa sugerida. */
  alternativeSlug: string;
  /** Justificativa em pt-BR da recomendação. */
  reason: string;
}

/**
 * Opção de resposta de uma pergunta do diagnóstico.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface DiagnosticOption<T extends string> {
  /** Valor enviado em `DiagnosticAnswers`. */
  value: T;
  /** Rótulo visível no botão da opção. */
  label: string;
  /** Frase de apoio abaixo do rótulo. */
  hint: string;
}

/**
 * Perguntas e opções do diagnóstico "Por onde começar?", na ordem de exibição
 * (familiaridade → tempo → objetivo). Cada opção traz `value` (consumido por
 * `recommendStudyTrack`), `label` e `hint`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.1 — Inventário
 */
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

/**
 * Mapeia as três respostas do diagnóstico para uma trilha recomendada, seguindo
 * as regras nesta ordem (a primeira que casa vence):
 *
 * 1. `timeBudget === '15-min'` e objetivo diferente de `seculo-xx-brasil` → `estudo-em-pilulas` (perfil `pouco-tempo`); alternativa `guia-o-capital` (quando `o-capital` com alguma familiaridade) ou `primeiros-passos`.
 * 2. `goal === 'o-capital'` com familiaridade `alguma`/`regular` → `guia-o-capital` (`intermediario`).
 * 3. `goal === 'seculo-xx-brasil'` com familiaridade `regular` ou `45-min-mais` → `marxismo-no-seculo-xx` (`avancado`).
 * 4. familiaridade `regular` e `45-min-mais` → `guia-o-capital` (objetivo `o-capital`) ou `marxismo-no-seculo-xx`.
 * 5. `goal === 'seculo-xx-brasil'` com familiaridade `alguma` → `marxismo-no-seculo-xx` (`avancado`).
 * 6. `goal === 'o-capital'` sem familiaridade → `primeiros-passos` (`total-iniciante`).
 * 7. Qualquer outra combinação → `primeiros-passos` (`total-iniciante`).
 *
 * @param answers Respostas das três perguntas (`DiagnosticAnswers`).
 * @returns Trilha primária (slug + perfil), alternativa e justificativa em pt-BR.
 * @example
 * recommendStudyTrack({ familiarity: 'nenhuma', timeBudget: '15-min', goal: 'fundamentos' }).primarySlug; // 'estudo-em-pilulas'
 * recommendStudyTrack({ familiarity: 'alguma', timeBudget: '20-30-min', goal: 'o-capital' }).primarySlug; // 'guia-o-capital'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * Item sorteável pelo botão "Explorar um conceito aleatório" (glossário ou
 * catálogo): o mínimo necessário para exibir e navegar.
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.1 — Inventário
 */
export interface RandomizableItem {
  /** Slug do conceito/verbete. */
  slug: string;
  /** Título exibido. */
  title: string;
  /** Rota interna do item. */
  href: string;
  /** Tipo do item no grafo, quando houver. */
  type?: string;
}

/**
 * Sorteia um item da lista evitando repetir o slug atual na tela. Lista vazia
 * devolve `null`; lista com um único item devolve esse item; se o filtro de
 * exclusão esvaziar o pool, o `excludeSlug` é ignorado.
 *
 * @param items Itens elegíveis.
 * @param excludeSlug Slug a evitar (o item atualmente exibido); opcional.
 * @param rng Fonte de aleatoriedade em `[0, 1)`; default `Math.random` (injetável em teste).
 * @returns Item sorteado, ou `null` quando `items` está vazia.
 * @example
 * pickRandomConcept([{ slug: 'a', title: 'A', href: '/glossario/#a' }, { slug: 'b', title: 'B', href: '/glossario/#b' }], 'a', () => 0)?.slug; // 'b'
 * pickRandomConcept([], null); // null
 * @see docs/ARQUITETURA_CODIGO.md §4.1 — Inventário
 */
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
