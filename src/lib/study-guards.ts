/**
 * Guards de runtime para os dados locais do estudo — **100% livres de zod**.
 *
 * Substituem os schemas `astro/zod` que antes viviam em `study-storage.ts` e
 * `study-tracks.ts` (e que arrastavam ~90 KB de zod para o bundle do cliente via
 * as ilhas). Cada guard reproduz fielmente a semântica do schema original:
 * validação estrita dos campos presentes, aplicação dos mesmos valores padrão
 * para campos ausentes e rejeição do registro inteiro quando algo é inválido.
 *
 * A paridade é travada por `tests/unit/study-guards.test.ts`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */

/**
 * Cor de grifo aceita: `'ouro'` (padrão), `'carmesim'`, `'azul'` ou `'verde'`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type HighlightColor = 'ouro' | 'carmesim' | 'azul' | 'verde';

/**
 * Modo de exibição de texto paralelo: `'pt'` (só português, padrão),
 * `'side-by-side'` (lado a lado) ou `'stacked'` (intercalado).
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type ParallelTextMode = 'pt' | 'side-by-side' | 'stacked';

const HIGHLIGHT_COLORS = ['ouro', 'carmesim', 'azul', 'verde'] as const;
const PARALLEL_MODES = ['pt', 'side-by-side', 'stacked'] as const;

/**
 * Guard de tipo para a cor de grifo: aceita só os quatro literais de `HighlightColor`.
 *
 * @param value Valor desconhecido (ex.: campo vindo do IndexedDB ou de um backup).
 * @returns `true` quando `value` é `'ouro'`, `'carmesim'`, `'azul'` ou `'verde'`.
 * @example
 * isHighlightColor('carmesim'); // true
 * isHighlightColor('rosa'); // false
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function isHighlightColor(value: unknown): value is HighlightColor {
  return typeof value === 'string' && (HIGHLIGHT_COLORS as readonly string[]).includes(value);
}

/**
 * Guard de tipo para o modo de texto paralelo: aceita só os três literais de
 * `ParallelTextMode`.
 *
 * @param value Valor desconhecido.
 * @returns `true` quando `value` é `'pt'`, `'side-by-side'` ou `'stacked'`.
 * @example
 * isParallelMode('side-by-side'); // true
 * isParallelMode('lado-a-lado'); // false
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function isParallelMode(value: unknown): value is ParallelTextMode {
  return typeof value === 'string' && (PARALLEL_MODES as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStrBetween(value: unknown, min: number, max: number): value is string {
  return typeof value === 'string' && value.length >= min && value.length <= max;
}

function isStrMin(value: unknown, min: number): value is string {
  return typeof value === 'string' && value.length >= min;
}

function isNumBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function isNumMin(value: unknown, min: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min;
}

/* -------------------------------------------------------------------------- */
/*  Progresso de leitura                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Registro de progresso de leitura de um texto ou análise (store `progress` do
 * IndexedDB, keyPath `slug`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export interface ReadingProgressRecord {
  /** Slug normalizado do texto ou análise (1–160 caracteres). */
  slug: string;
  /** Título exibido (1–300 caracteres). */
  title: string;
  /** Rota interna do conteúdo (1–300 caracteres). */
  href: string;
  /** Coleção de origem: `'texto'` (padrão) ou `'analise'`. */
  kind: 'texto' | 'analise';
  /** Título da categoria principal (default `'Acervo'`). */
  categoryTitle: string;
  /** Progresso de leitura em % (`0`–`100`). */
  percent: number;
  /** Posição de rolagem em px (`≥ 0`, default `0`). */
  scrollY: number;
  /** `true` quando marcado como concluído (default `false`). */
  completed: boolean;
  /** Data/hora de início em ISO-8601 (mínimo 10 caracteres). */
  startedAt: string;
  /** Data/hora da última atualização em ISO-8601 (mínimo 10 caracteres). */
  updatedAt: string;
  /** Data/hora da conclusão em ISO-8601; presente só quando concluído. */
  completedAt?: string;
}

/**
 * Equivale a `readingProgressSchema.safeParse` (com defaults).
 *
 * @param input Registro bruto (store do IndexedDB, fallback ou backup).
 * @returns Registro normalizado com defaults (`kind: 'texto'`, `categoryTitle: 'Acervo'`, `scrollY: 0`, `completed: false`) ou `null` quando qualquer campo presente é inválido.
 * @example
 * normalizeReadingProgress({ slug: 's', title: 't', href: '/h/', percent: 10, startedAt: ISO, updatedAt: ISO });
 * // { ...kind: 'texto', categoryTitle: 'Acervo', scrollY: 0, completed: false }
 * normalizeReadingProgress({ slug: 's', title: 't', href: '/h/', percent: 150, startedAt: ISO, updatedAt: ISO }); // null
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function normalizeReadingProgress(input: unknown): ReadingProgressRecord | null {
  if (!isRecord(input)) return null;
  const { slug, title, href, kind, categoryTitle, percent, scrollY, completed, startedAt, updatedAt, completedAt } =
    input;

  if (!isStrBetween(slug, 1, 160)) return null;
  if (!isStrBetween(title, 1, 300)) return null;
  if (!isStrBetween(href, 1, 300)) return null;
  if (kind !== undefined && kind !== 'texto' && kind !== 'analise') return null;
  if (categoryTitle !== undefined && !isStrBetween(categoryTitle, 1, 120)) return null;
  if (!isNumBetween(percent, 0, 100)) return null;
  if (scrollY !== undefined && !isNumMin(scrollY, 0)) return null;
  if (completed !== undefined && typeof completed !== 'boolean') return null;
  if (!isStrMin(startedAt, 10)) return null;
  if (!isStrMin(updatedAt, 10)) return null;
  if (completedAt !== undefined && !isStrMin(completedAt, 10)) return null;

  const record: ReadingProgressRecord = {
    slug,
    title,
    href,
    kind: kind ?? 'texto',
    categoryTitle: categoryTitle ?? 'Acervo',
    percent,
    scrollY: scrollY ?? 0,
    completed: completed ?? false,
    startedAt,
    updatedAt,
  };
  if (completedAt !== undefined) record.completedAt = completedAt;
  return record;
}

/* -------------------------------------------------------------------------- */
/*  Anotações / grifos                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Anotação/grifo de um trecho (store `annotations` do IndexedDB, keyPath `id`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export interface StudyAnnotationRecord {
  /** Identificador único da anotação (`randomUUID` ou `ann-…`, 4–120 caracteres). */
  id: string;
  /** Slug do texto/análise anotado (1–160 caracteres). */
  slug: string;
  /** Título do texto/análise (1–300 caracteres). */
  title: string;
  /** Rota interna do conteúdo (1–300 caracteres). */
  href: string;
  /** Trecho grifado (1–2000 caracteres). */
  quote: string;
  /** Nota pessoal (0–4000 caracteres; default `''`). */
  note: string;
  /** Cor do grifo (default `'ouro'`). */
  color: HighlightColor;
  /** Até 120 caracteres do texto imediatamente anterior ao grifo (default `''`). */
  contextBefore: string;
  /** Até 120 caracteres do texto imediatamente posterior ao grifo (default `''`). */
  contextAfter: string;
  /** Data/hora de criação em ISO-8601 (mínimo 10 caracteres). */
  createdAt: string;
  /** Data/hora da última edição em ISO-8601 (mínimo 10 caracteres). */
  updatedAt: string;
}

/**
 * Equivale a `studyAnnotationSchema.safeParse` (com defaults).
 *
 * @param input Anotação bruta (store do IndexedDB, fallback ou backup).
 * @returns Anotação normalizada com defaults (`note: ''`, `color: 'ouro'`, contextos `''`) ou `null` quando qualquer campo presente é inválido.
 * @example
 * normalizeStudyAnnotation({ id: 'ann-1234', slug: 's', title: 't', href: '/h/', quote: 'q', createdAt: ISO, updatedAt: ISO });
 * // { ...note: '', color: 'ouro', contextBefore: '', contextAfter: '' }
 * normalizeStudyAnnotation({ id: 'ann-1234', slug: 's', title: 't', href: '/h/', quote: 'q', color: 'rosa', createdAt: ISO, updatedAt: ISO }); // null
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function normalizeStudyAnnotation(input: unknown): StudyAnnotationRecord | null {
  if (!isRecord(input)) return null;
  const { id, slug, title, href, quote, note, color, contextBefore, contextAfter, createdAt, updatedAt } =
    input;

  if (!isStrBetween(id, 4, 120)) return null;
  if (!isStrBetween(slug, 1, 160)) return null;
  if (!isStrBetween(title, 1, 300)) return null;
  if (!isStrBetween(href, 1, 300)) return null;
  if (!isStrBetween(quote, 1, 2000)) return null;
  if (note !== undefined && !isStrBetween(note, 0, 4000)) return null;
  if (color !== undefined && !isHighlightColor(color)) return null;
  if (contextBefore !== undefined && !isStrBetween(contextBefore, 0, 120)) return null;
  if (contextAfter !== undefined && !isStrBetween(contextAfter, 0, 120)) return null;
  if (!isStrMin(createdAt, 10)) return null;
  if (!isStrMin(updatedAt, 10)) return null;

  return {
    id,
    slug,
    title,
    href,
    quote,
    note: note ?? '',
    color: color ?? 'ouro',
    contextBefore: contextBefore ?? '',
    contextAfter: contextAfter ?? '',
    createdAt,
    updatedAt,
  };
}

/* -------------------------------------------------------------------------- */
/*  Última leitura ("Continuar de onde parou")                                */
/* -------------------------------------------------------------------------- */

/**
 * Resumo leve da última leitura, exibido em "Continuar de onde parou"
 * (`estudemarxismo:last-read` no `localStorage`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export interface LastReadSummary {
  /** Slug do texto/análise (1–160 caracteres). */
  slug: string;
  /** Título exibido (1–300 caracteres). */
  title: string;
  /** Rota interna do conteúdo (1–300 caracteres). */
  href: string;
  /** Título da categoria principal (1–120 caracteres, obrigatório). */
  categoryTitle: string;
  /** Progresso de leitura em % (`0`–`100`). */
  percent: number;
  /** Posição de rolagem em px (`≥ 0`). */
  scrollY: number;
  /** `true` quando o texto está concluído. */
  completed: boolean;
  /** Data/hora da última atualização em ISO-8601 (mínimo 10 caracteres). */
  updatedAt: string;
}

/**
 * Equivale a `lastReadSummarySchema.safeParse` (sem defaults): todos os campos
 * são obrigatórios.
 *
 * @param input Objeto bruto lido de `estudemarxismo:last-read`.
 * @returns `LastReadSummary` quando todos os campos são válidos; `null` caso contrário.
 * @example
 * normalizeLastReadSummary({ slug: 's', title: 't', href: '/h/', categoryTitle: 'Acervo', percent: 30, scrollY: 0, completed: true, updatedAt: ISO });
 * // { slug: 's', title: 't', href: '/h/', categoryTitle: 'Acervo', percent: 30, scrollY: 0, completed: true, updatedAt: ISO }
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function normalizeLastReadSummary(input: unknown): LastReadSummary | null {
  if (!isRecord(input)) return null;
  const { slug, title, href, categoryTitle, percent, scrollY, completed, updatedAt } = input;

  if (!isStrBetween(slug, 1, 160)) return null;
  if (!isStrBetween(title, 1, 300)) return null;
  if (!isStrBetween(href, 1, 300)) return null;
  if (!isStrBetween(categoryTitle, 1, 120)) return null;
  if (!isNumBetween(percent, 0, 100)) return null;
  if (!isNumMin(scrollY, 0)) return null;
  if (typeof completed !== 'boolean') return null;
  if (!isStrMin(updatedAt, 10)) return null;

  return { slug, title, href, categoryTitle, percent, scrollY, completed, updatedAt };
}

/* -------------------------------------------------------------------------- */
/*  Mini-quiz de trilhas                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Resposta de uma etapa do mini-quiz de trilha.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface QuizAnswerRecord {
  /** Índice da alternativa escolhida (inteiro de `0` a `10`). */
  selectedIndex: number;
  /** `true` quando a alternativa escolhida é a correta. */
  correct: boolean;
  /** Data/hora da resposta em ISO-8601 (mínimo 10 caracteres). */
  answeredAt: string;
}

/**
 * Mapa `stepKey → QuizAnswerRecord` do mini-quiz; a chave identifica a etapa
 * (ex.: `'primeiros-passos-1'`) e tem de 1 a 120 caracteres.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type QuizAnswersMap = Record<string, QuizAnswerRecord>;

function isQuizAnswerRecord(value: unknown): value is QuizAnswerRecord {
  return (
    isRecord(value) &&
    typeof value.selectedIndex === 'number' &&
    Number.isInteger(value.selectedIndex) &&
    value.selectedIndex >= 0 &&
    value.selectedIndex <= 10 &&
    typeof value.correct === 'boolean' &&
    isStrMin(value.answeredAt, 10)
  );
}

/**
 * Equivale a `quizAnswersMapSchema.safeParse`: qualquer chave fora de 1..120 ou
 * qualquer valor inválido rejeita o mapa inteiro (retorna `null`).
 *
 * @param input Objeto bruto lido de `estudemarxismo:quiz-answers`.
 * @returns Mapa validado (objeto vazio `{}` é válido) ou `null` quando alguma chave ou valor é inválido.
 * @example
 * normalizeQuizAnswersMap({ 'primeiros-passos-1': { selectedIndex: 0, correct: true, answeredAt: ISO } }); // válido
 * normalizeQuizAnswersMap({ k: { selectedIndex: 11, correct: true, answeredAt: ISO } }); // null
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function normalizeQuizAnswersMap(input: unknown): QuizAnswersMap | null {
  if (!isRecord(input)) return null;
  const out: QuizAnswersMap = {};
  for (const [key, value] of Object.entries(input)) {
    if (key.length < 1 || key.length > 120) return null;
    if (!isQuizAnswerRecord(value)) return null;
    out[key] = value;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Backup (.json)                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Preferências de leitura dentro do backup: os mesmos três campos de `ReadingPrefs`
 * (`src/lib/reading-prefs.ts`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export interface BackupReadingPrefs {
  /** Tamanho da fonte em px: `19`, `21` ou `23`. */
  fontSize: 19 | 21 | 23;
  /** Entrelinha: `'normal'` ou `'relaxed'`. */
  lineHeight: 'normal' | 'relaxed';
  /** Modo da barra de leitura: `'visible'`, `'auto-hide'` ou `'hidden'`. */
  toolbarMode: 'visible' | 'auto-hide' | 'hidden';
}

/**
 * Preferências opcionais exportadas no backup JSON (tema, última seção, modo
 * paralelo, trilha ativa, respostas do quiz e preferências de leitura).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export interface BackupPreferences {
  /** Tema salvo (`'papel' | 'dark' | 'sepia'`). */
  theme?: 'papel' | 'dark' | 'sepia';
  /** `id` da última seção aberta no acordeão da Home (0–80 caracteres). */
  lastSection?: string;
  /** Modo de texto paralelo salvo. */
  parallelMode?: ParallelTextMode;
  /** Slug da trilha ativa (0–80 caracteres). */
  activeTrack?: string;
  /** Respostas do mini-quiz por etapa. */
  quizAnswers?: QuizAnswersMap;
  /** Preferências tipográficas da leitura. */
  readingPrefs?: BackupReadingPrefs;
}

/**
 * Payload do backup `.json` exportado pelo `LocalDataPanel` (versão 1 do formato).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export interface StudyBackupPayload {
  /** Versão do formato: literal `1`. */
  version: 1;
  /** Origem do arquivo: literal `'estudemarxismo.com.br'`. */
  source: 'estudemarxismo.com.br';
  /** Data/hora da exportação em ISO-8601 (mínimo 10 caracteres). */
  exportedAt: string;
  /** Preferências opcionais; ausente quando nada estava salvo. */
  preferences?: BackupPreferences;
  /** Registros de progresso (até 500). */
  progress: ReadingProgressRecord[];
  /** Anotações e grifos (até 5000). */
  annotations: StudyAnnotationRecord[];
}

/**
 * Resultado do parse do backup: união discriminada por `ok` — sucesso traz o
 * payload normalizado; falha traz a mensagem em pt-BR com o caminho do campo.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export type BackupParseResult =
  | { ok: true; data: StudyBackupPayload }
  | { ok: false; error: string };

function failBackup(path: string, message: string): BackupParseResult {
  const where = path ? ` (${path})` : '';
  return { ok: false, error: `Estrutura de backup inválida${where}: ${message}` };
}

function normalizeBackupPreferences(input: unknown): BackupPreferences | null {
  if (!isRecord(input)) return null;
  const out: BackupPreferences = {};
  const { theme, lastSection, parallelMode, activeTrack, quizAnswers, readingPrefs } = input;

  if (theme !== undefined) {
    if (theme !== 'papel' && theme !== 'dark' && theme !== 'sepia') return null;
    out.theme = theme;
  }
  if (lastSection !== undefined) {
    if (!isStrBetween(lastSection, 0, 80)) return null;
    out.lastSection = lastSection;
  }
  if (parallelMode !== undefined) {
    if (!isParallelMode(parallelMode)) return null;
    out.parallelMode = parallelMode;
  }
  if (activeTrack !== undefined) {
    if (!isStrBetween(activeTrack, 0, 80)) return null;
    out.activeTrack = activeTrack;
  }
  if (quizAnswers !== undefined) {
    const parsed = normalizeQuizAnswersMap(quizAnswers);
    if (!parsed) return null;
    out.quizAnswers = parsed;
  }
  if (readingPrefs !== undefined) {
    if (!isRecord(readingPrefs)) return null;
    const { fontSize, lineHeight, toolbarMode } = readingPrefs;
    if (fontSize !== 19 && fontSize !== 21 && fontSize !== 23) return null;
    if (lineHeight !== 'normal' && lineHeight !== 'relaxed') return null;
    if (toolbarMode !== 'visible' && toolbarMode !== 'auto-hide' && toolbarMode !== 'hidden') {
      return null;
    }
    out.readingPrefs = { fontSize, lineHeight, toolbarMode };
  }
  return out;
}

/**
 * Equivale a `studyBackupSchema.safeParse`, preservando a mensagem de erro.
 *
 * @param decoded Objeto já decodificado de JSON (ver `parseStudyBackupJson` em `study-storage.ts`).
 * @returns `{ ok: true, data }` com o payload normalizado (progresso e anotações passam pelos guards de registro) ou `{ ok: false, error }` com o caminho do campo inválido (ex.: `version`, `source`, `progress`).
 * @example
 * parseStudyBackup({ version: 99, source: 'outro', progress: [] }).ok; // false
 * parseStudyBackup({ version: 1, source: 'estudemarxismo.com.br', exportedAt: ISO, progress: [], annotations: [] }).ok; // true
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export function parseStudyBackup(decoded: unknown): BackupParseResult {
  if (!isRecord(decoded)) return failBackup('', 'o conteúdo não é um objeto.');
  if (decoded.version !== 1) return failBackup('version', 'esperado o literal 1.');
  if (decoded.source !== 'estudemarxismo.com.br') {
    return failBackup('source', "esperado o literal 'estudemarxismo.com.br'.");
  }
  if (!isStrMin(decoded.exportedAt, 10)) {
    return failBackup('exportedAt', 'data de exportação inválida.');
  }
  if (!Array.isArray(decoded.progress)) {
    return failBackup('progress', 'lista de progresso ausente.');
  }
  if (decoded.progress.length > 500) {
    return failBackup('progress', 'limite de 500 registros de progresso excedido.');
  }
  if (!Array.isArray(decoded.annotations)) {
    return failBackup('annotations', 'lista de anotações ausente.');
  }
  if (decoded.annotations.length > 5000) {
    return failBackup('annotations', 'limite de 5000 anotações excedido.');
  }

  const progress: ReadingProgressRecord[] = [];
  for (const item of decoded.progress) {
    const record = normalizeReadingProgress(item);
    if (!record) return failBackup('progress', 'registro de progresso inválido.');
    progress.push(record);
  }

  const annotations: StudyAnnotationRecord[] = [];
  for (const item of decoded.annotations) {
    const record = normalizeStudyAnnotation(item);
    if (!record) return failBackup('annotations', 'anotação inválida.');
    annotations.push(record);
  }

  let preferences: BackupPreferences | undefined;
  if (decoded.preferences !== undefined) {
    const parsed = normalizeBackupPreferences(decoded.preferences);
    if (!parsed) return failBackup('preferences', 'preferências inválidas.');
    preferences = parsed;
  }

  const data: StudyBackupPayload = {
    version: 1,
    source: 'estudemarxismo.com.br',
    exportedAt: decoded.exportedAt,
    progress,
    annotations,
  };
  if (preferences) data.preferences = preferences;
  return { ok: true, data };
}
