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
 */

export type HighlightColor = 'ouro' | 'carmesim' | 'azul' | 'verde';
export type ParallelTextMode = 'pt' | 'side-by-side' | 'stacked';

const HIGHLIGHT_COLORS = ['ouro', 'carmesim', 'azul', 'verde'] as const;
const PARALLEL_MODES = ['pt', 'side-by-side', 'stacked'] as const;

export function isHighlightColor(value: unknown): value is HighlightColor {
  return typeof value === 'string' && (HIGHLIGHT_COLORS as readonly string[]).includes(value);
}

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

export interface ReadingProgressRecord {
  slug: string;
  title: string;
  href: string;
  kind: 'texto' | 'analise';
  categoryTitle: string;
  percent: number;
  scrollY: number;
  completed: boolean;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
}

/** Equivale a `readingProgressSchema.safeParse` (com defaults). */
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

export interface StudyAnnotationRecord {
  id: string;
  slug: string;
  title: string;
  href: string;
  quote: string;
  note: string;
  color: HighlightColor;
  contextBefore: string;
  contextAfter: string;
  createdAt: string;
  updatedAt: string;
}

/** Equivale a `studyAnnotationSchema.safeParse` (com defaults). */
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

export interface LastReadSummary {
  slug: string;
  title: string;
  href: string;
  categoryTitle: string;
  percent: number;
  scrollY: number;
  completed: boolean;
  updatedAt: string;
}

/** Equivale a `lastReadSummarySchema.safeParse` (sem defaults). */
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

export interface QuizAnswerRecord {
  selectedIndex: number;
  correct: boolean;
  answeredAt: string;
}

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

export interface BackupReadingPrefs {
  fontSize: 19 | 21 | 23;
  lineHeight: 'normal' | 'relaxed';
  toolbarMode: 'visible' | 'auto-hide' | 'hidden';
}

export interface BackupPreferences {
  theme?: 'papel' | 'dark' | 'sepia';
  lastSection?: string;
  parallelMode?: ParallelTextMode;
  activeTrack?: string;
  quizAnswers?: QuizAnswersMap;
  readingPrefs?: BackupReadingPrefs;
}

export interface StudyBackupPayload {
  version: 1;
  source: 'estudemarxismo.com.br';
  exportedAt: string;
  preferences?: BackupPreferences;
  progress: ReadingProgressRecord[];
  annotations: StudyAnnotationRecord[];
}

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

/** Equivale a `studyBackupSchema.safeParse`, preservando a mensagem de erro. */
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
