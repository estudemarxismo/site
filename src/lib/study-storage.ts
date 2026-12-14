import { z } from 'astro/zod';
import { LAST_SECTION_STORAGE_KEY } from './last-section';
import {
  DEFAULT_READING_PREFS,
  READING_PREFS_STORAGE_KEY,
  parseReadingPrefs,
  saveReadingPrefs,
  type ReadingPrefs,
} from './reading-prefs';
import {
  ACTIVE_TRACK_STORAGE_KEY,
  QUIZ_ANSWERS_STORAGE_KEY,
  clearActiveTrack,
  clearAllQuizAnswers,
  quizAnswersMapSchema,
  readActiveTrack,
  readQuizAnswers,
  saveActiveTrack,
  type QuizAnswersMap,
} from './study-tracks';
import {
  THEME_STORAGE_KEY,
  isValidTheme,
  readThemePreference,
  saveThemePreference,
  type ThemeMode,
} from './theme';

export const STUDY_DB_NAME = 'estudemarxismo-db';
export const STUDY_DB_VERSION = 1;
export const PROGRESS_STORE_NAME = 'progress';
export const ANNOTATIONS_STORE_NAME = 'annotations';

export const LAST_READ_STORAGE_KEY = 'estudemarxismo:last-read';
export const STUDY_FALLBACK_STORAGE_KEY = 'estudemarxismo:study-fallback';
export const PARALLEL_MODE_STORAGE_KEY = 'estudemarxismo:parallel-mode';
export const STUDY_DATA_CHANGED_EVENT = 'estude:study-data-changed';

export type HighlightColor = 'ouro' | 'carmesim' | 'azul' | 'verde';
export type ParallelTextMode = 'pt' | 'side-by-side' | 'stacked';
export type StudyStorageBackend = 'indexeddb' | 'localstorage' | 'memory';

export const HIGHLIGHT_COLORS: readonly {
  id: HighlightColor;
  label: string;
  swatchVar: string;
}[] = [
  { id: 'ouro', label: 'Ouro', swatchVar: 'var(--hl-ouro-swatch)' },
  { id: 'carmesim', label: 'Carmesim', swatchVar: 'var(--hl-carmesim-swatch)' },
  { id: 'azul', label: 'Azul', swatchVar: 'var(--hl-azul-swatch)' },
  { id: 'verde', label: 'Verde', swatchVar: 'var(--hl-verde-swatch)' },
] as const;

export const KNOWN_STORAGE_KEYS: readonly {
  key: string;
  purpose: string;
}[] = [
  {
    key: THEME_STORAGE_KEY,
    purpose: 'Tema de leitura escolhido (Papel, Arquivo Escuro ou Sépia).',
  },
  {
    key: READING_PREFS_STORAGE_KEY,
    purpose: 'Tamanho de fonte, espaçamento entre linhas e comportamento da barra de leitura.',
  },
  {
    key: LAST_SECTION_STORAGE_KEY,
    purpose: 'Última seção editorial visitada no acordeão da página inicial.',
  },
  {
    key: LAST_READ_STORAGE_KEY,
    purpose: 'Resumo leve da última leitura para exibir "Continuar de onde parou".',
  },
  {
    key: PARALLEL_MODE_STORAGE_KEY,
    purpose: 'Preferência de exibição de textos paralelos (Português, Lado a lado ou Intercalado).',
  },
  {
    key: STUDY_FALLBACK_STORAGE_KEY,
    purpose: 'Fallback local automático usado somente quando o IndexedDB não está disponível.',
  },
] as const;

export const highlightColorSchema = z.enum(['ouro', 'carmesim', 'azul', 'verde']);
export const parallelModeSchema = z.enum(['pt', 'side-by-side', 'stacked']);

export const readingProgressSchema = z.object({
  slug: z.string().min(1).max(160),
  title: z.string().min(1).max(300),
  href: z.string().min(1).max(300),
  kind: z.enum(['texto', 'analise']).default('texto'),
  categoryTitle: z.string().min(1).max(120).default('Acervo'),
  percent: z.number().min(0).max(100),
  scrollY: z.number().min(0).default(0),
  completed: z.boolean().default(false),
  startedAt: z.string().min(10),
  updatedAt: z.string().min(10),
  completedAt: z.string().min(10).optional(),
});

export type ReadingProgressRecord = z.infer<typeof readingProgressSchema>;

export const studyAnnotationSchema = z.object({
  id: z.string().min(4).max(120),
  slug: z.string().min(1).max(160),
  title: z.string().min(1).max(300),
  href: z.string().min(1).max(300),
  quote: z.string().min(1).max(2000),
  note: z.string().max(4000).default(''),
  color: highlightColorSchema.default('ouro'),
  contextBefore: z.string().max(120).default(''),
  contextAfter: z.string().max(120).default(''),
  createdAt: z.string().min(10),
  updatedAt: z.string().min(10),
});

export type StudyAnnotationRecord = z.infer<typeof studyAnnotationSchema>;

export const lastReadSummarySchema = z.object({
  slug: z.string().min(1).max(160),
  title: z.string().min(1).max(300),
  href: z.string().min(1).max(300),
  categoryTitle: z.string().min(1).max(120),
  percent: z.number().min(0).max(100),
  scrollY: z.number().min(0),
  completed: z.boolean(),
  updatedAt: z.string().min(10),
});

export type LastReadSummary = z.infer<typeof lastReadSummarySchema>;

const backupPreferencesSchema = z.object({
  theme: z.enum(['papel', 'dark', 'sepia']).optional(),
  lastSection: z.string().max(80).optional(),
  parallelMode: parallelModeSchema.optional(),
  activeTrack: z.string().max(80).optional(),
  quizAnswers: quizAnswersMapSchema.optional(),
  readingPrefs: z
    .object({
      fontSize: z.union([z.literal(19), z.literal(21), z.literal(23)]),
      lineHeight: z.enum(['normal', 'relaxed']),
      toolbarMode: z.enum(['visible', 'auto-hide', 'hidden']),
    })
    .optional(),
});

export const studyBackupSchema = z.object({
  version: z.literal(1),
  source: z.literal('estudemarxismo.com.br'),
  exportedAt: z.string().min(10),
  preferences: backupPreferencesSchema.optional(),
  progress: z.array(readingProgressSchema).max(500),
  annotations: z.array(studyAnnotationSchema).max(5000),
});

export type StudyBackupPayload = z.infer<typeof studyBackupSchema>;

export interface StudySnapshot {
  backend: StudyStorageBackend;
  progress: ReadingProgressRecord[];
  annotations: StudyAnnotationRecord[];
  lastRead: LastReadSummary | null;
}

export interface StorageInventoryItem {
  key: string;
  purpose: string;
  present: boolean;
  bytes: number;
}

export interface StudyStorageAdapterOptions {
  indexedDB?: IDBFactory | null;
  localStorage?: Storage | null;
  dbName?: string;
}

interface FallbackBlob {
  progress: ReadingProgressRecord[];
  annotations: StudyAnnotationRecord[];
}

export interface StudyStorage {
  getBackend(): Promise<StudyStorageBackend>;
  getAllProgress(): Promise<ReadingProgressRecord[]>;
  getProgress(slug: string): Promise<ReadingProgressRecord | null>;
  upsertProgress(input: {
    slug: string;
    title: string;
    href: string;
    kind?: 'texto' | 'analise';
    categoryTitle?: string;
    percent: number;
    scrollY?: number;
    completed?: boolean;
  }): Promise<ReadingProgressRecord>;
  setCompleted(
    input: {
      slug: string;
      title: string;
      href: string;
      kind?: 'texto' | 'analise';
      categoryTitle?: string;
    },
    completed: boolean,
  ): Promise<ReadingProgressRecord>;
  getLastReadSummary(): LastReadSummary | null;
  getAllAnnotations(): Promise<StudyAnnotationRecord[]>;
  getAnnotationsForSlug(slug: string): Promise<StudyAnnotationRecord[]>;
  addAnnotation(input: {
    slug: string;
    title: string;
    href: string;
    quote: string;
    note?: string;
    color?: HighlightColor;
    contextBefore?: string;
    contextAfter?: string;
  }): Promise<StudyAnnotationRecord>;
  updateAnnotation(
    id: string,
    patch: { note?: string; color?: HighlightColor },
  ): Promise<StudyAnnotationRecord | null>;
  deleteAnnotation(id: string): Promise<void>;
  getSnapshot(): Promise<StudySnapshot>;
  exportBackupJson(): Promise<string>;
  exportNotesMarkdown(): Promise<string>;
  importBackupJson(
    rawJson: string,
    mode?: 'merge' | 'replace',
  ): Promise<
    | { ok: true; importedProgress: number; importedAnnotations: number }
    | { ok: false; error: string }
  >;
  clearAllLocalData(): Promise<void>;
  getStorageInventory(): Promise<{
    backend: StudyStorageBackend;
    localStorageKeys: StorageInventoryItem[];
    progressCount: number;
    annotationsCount: number;
  }>;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ann-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function notifyStudyDataChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STUDY_DATA_CHANGED_EVENT));
  }
}

export function readParallelMode(storage?: Pick<Storage, 'getItem'> | null): ParallelTextMode {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    const raw = target?.getItem(PARALLEL_MODE_STORAGE_KEY);
    const parsed = parallelModeSchema.safeParse(raw);
    return parsed.success ? parsed.data : 'pt';
  } catch {
    return 'pt';
  }
}

export function saveParallelMode(
  mode: ParallelTextMode,
  storage?: Pick<Storage, 'setItem'> | null,
): boolean {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return false;
    target.setItem(PARALLEL_MODE_STORAGE_KEY, mode);
    return true;
  } catch {
    return false;
  }
}

export function parseStudyBackupJson(
  rawJson: string,
): { ok: true; data: StudyBackupPayload } | { ok: false; error: string } {
  let decoded: unknown;
  try {
    decoded = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: 'O arquivo não contém um JSON válido. Verifique se selecionou um backup exportado.',
    };
  }

  const parsed = studyBackupSchema.safeParse(decoded);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const where = first?.path?.length ? ` (${first.path.join('.')})` : '';
    return {
      ok: false,
      error: `Estrutura de backup inválida${where}: ${first?.message ?? 'formato incompatível.'}`,
    };
  }

  return { ok: true, data: parsed.data };
}

export function formatStudyNotebookMarkdown(
  progress: readonly ReadingProgressRecord[],
  annotations: readonly StudyAnnotationRecord[],
  exportedAt = new Date().toISOString(),
): string {
  const lines: string[] = [
    '# Caderno de Estudos — Estude Marxismo',
    '',
    `Exportado em: ${exportedAt.slice(0, 10)} · Dados 100% locais (sem servidor).`,
    '',
    '## Progresso de leitura',
    '',
  ];

  if (progress.length === 0) {
    lines.push('_Nenhum texto registrado ainda._', '');
  } else {
    const sortedProgress = [...progress].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    for (const item of sortedProgress) {
      const check = item.completed ? 'x' : ' ';
      lines.push(
        `- [${check}] **${item.title}** (${item.categoryTitle}) — ${Math.round(item.percent)}% · \`${item.href}\``,
      );
    }
    lines.push('');
  }

  lines.push('## Grifos e anotações pessoais', '');

  if (annotations.length === 0) {
    lines.push('_Nenhum grifo ou nota pessoal registrada ainda._', '');
  } else {
    const grouped = new Map<string, { title: string; href: string; items: StudyAnnotationRecord[] }>();
    const sortedAnn = [...annotations].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    for (const ann of sortedAnn) {
      const group = grouped.get(ann.slug) ?? { title: ann.title, href: ann.href, items: [] };
      group.items.push(ann);
      grouped.set(ann.slug, group);
    }

    for (const group of grouped.values()) {
      lines.push(`### ${group.title}`, '', `Referência: \`${group.href}\``, '');
      for (const ann of group.items) {
        const colorLabel = HIGHLIGHT_COLORS.find((c) => c.id === ann.color)?.label ?? ann.color;
        lines.push(`> "${ann.quote}"`);
        lines.push('');
        if (ann.note.trim()) {
          lines.push(`**Nota (${colorLabel}):** ${ann.note.trim()}`);
        } else {
          lines.push(`_Grifo (${colorLabel}) — ${ann.createdAt.slice(0, 10)}_`);
        }
        lines.push('');
      }
    }
  }

  return lines.join('\n').trimEnd() + '\n';
}

export function createStudyStorage(options: StudyStorageAdapterOptions = {}): StudyStorage {
  const dbName = options.dbName ?? STUDY_DB_NAME;

  const memoryProgress = new Map<string, ReadingProgressRecord>();
  const memoryAnnotations = new Map<string, StudyAnnotationRecord>();
  let memoryLastRead: LastReadSummary | null = null;

  let resolvedBackend: StudyStorageBackend | null = null;
  let dbPromise: Promise<IDBDatabase | null> | null = null;

  const getLocalStorage = (): Storage | null => {
    if ('localStorage' in options) {
      return options.localStorage ?? null;
    }
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  };

  const getIndexedDBFactory = (): IDBFactory | null => {
    if ('indexedDB' in options) {
      return options.indexedDB ?? null;
    }
    if (typeof window === 'undefined') return null;
    try {
      return window.indexedDB ?? null;
    } catch {
      return null;
    }
  };

  const canUseLocalStorage = (): boolean => {
    const ls = getLocalStorage();
    if (!ls) return false;
    try {
      const probeKey = 'estudemarxismo:__probe__';
      ls.setItem(probeKey, '1');
      ls.removeItem(probeKey);
      return true;
    } catch {
      return false;
    }
  };

  const openDb = async (): Promise<IDBDatabase | null> => {
    const factory = getIndexedDBFactory();
    if (!factory) return null;

    if (!dbPromise) {
      dbPromise = new Promise<IDBDatabase | null>((resolve) => {
        try {
          const req = factory.open(dbName, STUDY_DB_VERSION);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(PROGRESS_STORE_NAME)) {
              db.createObjectStore(PROGRESS_STORE_NAME, { keyPath: 'slug' });
            }
            if (!db.objectStoreNames.contains(ANNOTATIONS_STORE_NAME)) {
              const store = db.createObjectStore(ANNOTATIONS_STORE_NAME, { keyPath: 'id' });
              store.createIndex('bySlug', 'slug', { unique: false });
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
          req.onblocked = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    }

    const db = await dbPromise;
    if (!db) {
      dbPromise = null;
    }
    return db;
  };

  const resolveBackend = async (): Promise<StudyStorageBackend> => {
    const db = await openDb();
    if (db) {
      resolvedBackend = 'indexeddb';
      return 'indexeddb';
    }
    if (canUseLocalStorage()) {
      resolvedBackend = 'localstorage';
      return 'localstorage';
    }
    resolvedBackend = 'memory';
    return 'memory';
  };

  const readFallbackBlob = (): FallbackBlob => {
    const ls = getLocalStorage();
    if (!ls) {
      return {
        progress: [...memoryProgress.values()],
        annotations: [...memoryAnnotations.values()],
      };
    }
    try {
      const raw = ls.getItem(STUDY_FALLBACK_STORAGE_KEY);
      if (!raw) return { progress: [], annotations: [] };
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return { progress: [], annotations: [] };
      const record = parsed as Record<string, unknown>;
      const progress = Array.isArray(record.progress)
        ? record.progress
            .map((p) => readingProgressSchema.safeParse(p))
            .filter((r): r is { success: true; data: ReadingProgressRecord } => r.success)
            .map((r) => r.data)
        : [];
      const annotations = Array.isArray(record.annotations)
        ? record.annotations
            .map((a) => studyAnnotationSchema.safeParse(a))
            .filter((r): r is { success: true; data: StudyAnnotationRecord } => r.success)
            .map((r) => r.data)
        : [];
      return { progress, annotations };
    } catch {
      return {
        progress: [...memoryProgress.values()],
        annotations: [...memoryAnnotations.values()],
      };
    }
  };

  const writeFallbackBlob = (blob: FallbackBlob): void => {
    memoryProgress.clear();
    for (const p of blob.progress) memoryProgress.set(p.slug, p);
    memoryAnnotations.clear();
    for (const a of blob.annotations) memoryAnnotations.set(a.id, a);

    const ls = getLocalStorage();
    if (!ls) return;
    try {
      ls.setItem(STUDY_FALLBACK_STORAGE_KEY, JSON.stringify(blob));
    } catch {
      // Mantém em memória caso quota ou política do navegador bloqueiem localStorage
    }
  };

  const saveLastReadSummary = (record: ReadingProgressRecord): void => {
    const summary: LastReadSummary = {
      slug: record.slug,
      title: record.title,
      href: record.href,
      categoryTitle: record.categoryTitle,
      percent: record.percent,
      scrollY: record.scrollY,
      completed: record.completed,
      updatedAt: record.updatedAt,
    };
    memoryLastRead = summary;
    const ls = getLocalStorage();
    if (!ls) return;
    try {
      ls.setItem(LAST_READ_STORAGE_KEY, JSON.stringify(summary));
    } catch {
      // Ignora indisponibilidade de localStorage
    }
  };

  const idbReadAll = async <T,>(storeName: string): Promise<T[] | null> => {
    const db = await openDb();
    if (!db) return null;
    return new Promise<T[] | null>((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onsuccess = () => resolve((req.result as T[]) ?? []);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  };

  const idbPut = async <T,>(storeName: string, value: T): Promise<boolean> => {
    const db = await openDb();
    if (!db) return false;
    return new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(value);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  };

  const idbDelete = async (storeName: string, key: string): Promise<boolean> => {
    const db = await openDb();
    if (!db) return false;
    return new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  };

  const idbClearStore = async (storeName: string): Promise<boolean> => {
    const db = await openDb();
    if (!db) return false;
    return new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  };

  const getAllProgress = async (): Promise<ReadingProgressRecord[]> => {
    const fromIdb = await idbReadAll<unknown>(PROGRESS_STORE_NAME);
    const items =
      fromIdb !== null
        ? fromIdb
            .map((raw) => readingProgressSchema.safeParse(raw))
            .filter((r): r is { success: true; data: ReadingProgressRecord } => r.success)
            .map((r) => r.data)
        : readFallbackBlob().progress;

    return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  };

  const getProgress = async (slug: string): Promise<ReadingProgressRecord | null> => {
    const all = await getAllProgress();
    return all.find((item) => item.slug === slug) ?? null;
  };

  const upsertProgress: StudyStorage['upsertProgress'] = async (input) => {
    const existing = await getProgress(input.slug);
    const now = new Date().toISOString();
    const clampedPercent = Math.round(Math.min(100, Math.max(0, input.percent)));
    const completed =
      input.completed !== undefined
        ? input.completed
        : existing?.completed || clampedPercent >= 92;

    const record: ReadingProgressRecord = {
      slug: input.slug,
      title: input.title,
      href: input.href,
      kind: input.kind ?? existing?.kind ?? 'texto',
      categoryTitle: input.categoryTitle ?? existing?.categoryTitle ?? 'Acervo',
      percent: completed ? Math.max(clampedPercent, existing?.percent ?? 100) : Math.max(clampedPercent, existing?.percent ?? 0),
      scrollY: Math.max(0, Math.round(input.scrollY ?? existing?.scrollY ?? 0)),
      completed,
      startedAt: existing?.startedAt ?? now,
      updatedAt: now,
      completedAt: completed ? (existing?.completedAt ?? now) : undefined,
    };

    const storedInIdb = await idbPut(PROGRESS_STORE_NAME, record);
    if (!storedInIdb) {
      const blob = readFallbackBlob();
      const filtered = blob.progress.filter((p) => p.slug !== record.slug);
      writeFallbackBlob({ ...blob, progress: [record, ...filtered] });
    }

    saveLastReadSummary(record);
    notifyStudyDataChanged();
    return record;
  };

  const setCompleted: StudyStorage['setCompleted'] = async (input, completed) => {
    const existing = await getProgress(input.slug);
    const now = new Date().toISOString();
    const record: ReadingProgressRecord = {
      slug: input.slug,
      title: input.title,
      href: input.href,
      kind: input.kind ?? existing?.kind ?? 'texto',
      categoryTitle: input.categoryTitle ?? existing?.categoryTitle ?? 'Acervo',
      percent: completed ? 100 : Math.min(existing?.percent ?? 0, 90),
      scrollY: existing?.scrollY ?? 0,
      completed,
      startedAt: existing?.startedAt ?? now,
      updatedAt: now,
      completedAt: completed ? (existing?.completedAt ?? now) : undefined,
    };

    const storedInIdb = await idbPut(PROGRESS_STORE_NAME, record);
    if (!storedInIdb) {
      const blob = readFallbackBlob();
      const filtered = blob.progress.filter((p) => p.slug !== record.slug);
      writeFallbackBlob({ ...blob, progress: [record, ...filtered] });
    }

    saveLastReadSummary(record);
    notifyStudyDataChanged();
    return record;
  };

  const getLastReadSummary = (): LastReadSummary | null => {
    const ls = getLocalStorage();
    if (!ls) return memoryLastRead;
    try {
      const raw = ls.getItem(LAST_READ_STORAGE_KEY);
      if (!raw) return memoryLastRead;
      const parsed = lastReadSummarySchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : memoryLastRead;
    } catch {
      return memoryLastRead;
    }
  };

  const getAllAnnotations = async (): Promise<StudyAnnotationRecord[]> => {
    const fromIdb = await idbReadAll<unknown>(ANNOTATIONS_STORE_NAME);
    const items =
      fromIdb !== null
        ? fromIdb
            .map((raw) => studyAnnotationSchema.safeParse(raw))
            .filter((r): r is { success: true; data: StudyAnnotationRecord } => r.success)
            .map((r) => r.data)
        : readFallbackBlob().annotations;

    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  };

  const getAnnotationsForSlug = async (slug: string): Promise<StudyAnnotationRecord[]> => {
    const all = await getAllAnnotations();
    return all.filter((item) => item.slug === slug);
  };

  const addAnnotation: StudyStorage['addAnnotation'] = async (input) => {
    const now = new Date().toISOString();
    const record = studyAnnotationSchema.parse({
      id: generateId(),
      slug: input.slug,
      title: input.title,
      href: input.href,
      quote: input.quote.trim().slice(0, 2000),
      note: (input.note ?? '').trim().slice(0, 4000),
      color: input.color ?? 'ouro',
      contextBefore: (input.contextBefore ?? '').slice(-120),
      contextAfter: (input.contextAfter ?? '').slice(0, 120),
      createdAt: now,
      updatedAt: now,
    });

    const storedInIdb = await idbPut(ANNOTATIONS_STORE_NAME, record);
    if (!storedInIdb) {
      const blob = readFallbackBlob();
      writeFallbackBlob({ ...blob, annotations: [record, ...blob.annotations] });
    }

    notifyStudyDataChanged();
    return record;
  };

  const updateAnnotation: StudyStorage['updateAnnotation'] = async (id, patch) => {
    const all = await getAllAnnotations();
    const existing = all.find((item) => item.id === id);
    if (!existing) return null;

    const updated: StudyAnnotationRecord = {
      ...existing,
      note: patch.note !== undefined ? patch.note.trim().slice(0, 4000) : existing.note,
      color: patch.color ?? existing.color,
      updatedAt: new Date().toISOString(),
    };

    const storedInIdb = await idbPut(ANNOTATIONS_STORE_NAME, updated);
    if (!storedInIdb) {
      const blob = readFallbackBlob();
      const next = blob.annotations.map((item) => (item.id === id ? updated : item));
      writeFallbackBlob({ ...blob, annotations: next });
    }

    notifyStudyDataChanged();
    return updated;
  };

  const deleteAnnotation = async (id: string): Promise<void> => {
    const deletedInIdb = await idbDelete(ANNOTATIONS_STORE_NAME, id);
    if (!deletedInIdb) {
      const blob = readFallbackBlob();
      writeFallbackBlob({
        ...blob,
        annotations: blob.annotations.filter((item) => item.id !== id),
      });
    }
    notifyStudyDataChanged();
  };

  const getSnapshot = async (): Promise<StudySnapshot> => {
    const [backend, progress, annotations] = await Promise.all([
      resolveBackend(),
      getAllProgress(),
      getAllAnnotations(),
    ]);
    return {
      backend,
      progress,
      annotations,
      lastRead: getLastReadSummary() ?? (progress[0]
        ? {
            slug: progress[0].slug,
            title: progress[0].title,
            href: progress[0].href,
            categoryTitle: progress[0].categoryTitle,
            percent: progress[0].percent,
            scrollY: progress[0].scrollY,
            completed: progress[0].completed,
            updatedAt: progress[0].updatedAt,
          }
        : null),
    };
  };

  const exportBackupJson = async (): Promise<string> => {
    const [progress, annotations] = await Promise.all([getAllProgress(), getAllAnnotations()]);
    const ls = getLocalStorage();

    let theme: ThemeMode | undefined;
    let lastSection: string | undefined;
    let readingPrefs: ReadingPrefs | undefined;
    let parallelMode: ParallelTextMode | undefined;
    let activeTrack: string | undefined;
    let quizAnswers: QuizAnswersMap | undefined;

    if (ls) {
      const storedTheme = readThemePreference(ls);
      if (storedTheme) theme = storedTheme;
      try {
        const storedSec = ls.getItem(LAST_SECTION_STORAGE_KEY);
        if (storedSec) lastSection = storedSec;
        const storedPrefs = ls.getItem(READING_PREFS_STORAGE_KEY);
        if (storedPrefs) readingPrefs = parseReadingPrefs(storedPrefs);
      } catch {
        // Ignora erro de leitura pontual
      }
      parallelMode = readParallelMode(ls);
      const storedTrack = readActiveTrack(ls);
      if (storedTrack) activeTrack = storedTrack;
      const storedQuizzes = readQuizAnswers(ls);
      if (Object.keys(storedQuizzes).length > 0) quizAnswers = storedQuizzes;
    }

    const payload: StudyBackupPayload = studyBackupSchema.parse({
      version: 1,
      source: 'estudemarxismo.com.br',
      exportedAt: new Date().toISOString(),
      preferences: {
        ...(theme ? { theme } : {}),
        ...(lastSection ? { lastSection } : {}),
        ...(parallelMode ? { parallelMode } : {}),
        ...(activeTrack ? { activeTrack } : {}),
        ...(quizAnswers ? { quizAnswers } : {}),
        ...(readingPrefs ? { readingPrefs } : {}),
      },
      progress,
      annotations,
    });

    return JSON.stringify(payload, null, 2);
  };

  const exportNotesMarkdown = async (): Promise<string> => {
    const [progress, annotations] = await Promise.all([getAllProgress(), getAllAnnotations()]);
    return formatStudyNotebookMarkdown(progress, annotations);
  };

  const importBackupJson: StudyStorage['importBackupJson'] = async (rawJson, mode = 'merge') => {
    const parsed = parseStudyBackupJson(rawJson);
    if (!parsed.ok) return parsed;

    const { progress: incomingProgress, annotations: incomingAnnotations, preferences } = parsed.data;
    const db = await openDb();

    if (mode === 'replace') {
      if (db) {
        await idbClearStore(PROGRESS_STORE_NAME);
        await idbClearStore(ANNOTATIONS_STORE_NAME);
      } else {
        writeFallbackBlob({ progress: [], annotations: [] });
      }
    }

    const existingProgress = mode === 'replace' ? [] : await getAllProgress();
    const progressBySlug = new Map(existingProgress.map((p) => [p.slug, p]));
    for (const item of incomingProgress) {
      const prev = progressBySlug.get(item.slug);
      if (!prev || item.updatedAt >= prev.updatedAt) {
        progressBySlug.set(item.slug, {
          ...item,
          completed: item.completed || Boolean(prev?.completed && mode === 'merge'),
        });
      }
    }

    const existingAnnotations = mode === 'replace' ? [] : await getAllAnnotations();
    const annotationsById = new Map(existingAnnotations.map((a) => [a.id, a]));
    for (const item of incomingAnnotations) {
      const prev = annotationsById.get(item.id);
      if (!prev || item.updatedAt >= prev.updatedAt) {
        annotationsById.set(item.id, item);
      }
    }

    const finalProgress = [...progressBySlug.values()].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
    const finalAnnotations = [...annotationsById.values()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );

    if (db) {
      for (const item of finalProgress) {
        await idbPut(PROGRESS_STORE_NAME, item);
      }
      for (const item of finalAnnotations) {
        await idbPut(ANNOTATIONS_STORE_NAME, item);
      }
    } else {
      writeFallbackBlob({ progress: finalProgress, annotations: finalAnnotations });
    }

    if (finalProgress[0]) {
      saveLastReadSummary(finalProgress[0]);
    }

    const ls = getLocalStorage();
    if (preferences && ls) {
      if (preferences.theme && isValidTheme(preferences.theme)) {
        saveThemePreference(preferences.theme, ls);
      }
      if (preferences.lastSection) {
        try {
          ls.setItem(LAST_SECTION_STORAGE_KEY, preferences.lastSection);
        } catch {
          // Ignora indisponibilidade
        }
      }
      if (preferences.readingPrefs) {
        saveReadingPrefs({ ...DEFAULT_READING_PREFS, ...preferences.readingPrefs }, ls);
      }
      if (preferences.parallelMode) {
        saveParallelMode(preferences.parallelMode, ls);
      }
      if (preferences.activeTrack) {
        saveActiveTrack(preferences.activeTrack, ls);
      }
      if (preferences.quizAnswers) {
        try {
          const existingQuizzes = mode === 'replace' ? {} : readQuizAnswers(ls);
          const merged = { ...existingQuizzes, ...preferences.quizAnswers };
          ls.setItem(QUIZ_ANSWERS_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // Ignora indisponibilidade
        }
      }
    }

    notifyStudyDataChanged();
    return {
      ok: true,
      importedProgress: incomingProgress.length,
      importedAnnotations: incomingAnnotations.length,
    };
  };

  const clearAllLocalData = async (): Promise<void> => {
    await idbClearStore(PROGRESS_STORE_NAME);
    await idbClearStore(ANNOTATIONS_STORE_NAME);

    memoryProgress.clear();
    memoryAnnotations.clear();
    memoryLastRead = null;
    clearAllQuizAnswers(getLocalStorage());
    clearActiveTrack(getLocalStorage());

    const ls = getLocalStorage();
    if (ls) {
      try {
        const keysToRemove = new Set<string>([
          ...KNOWN_STORAGE_KEYS.map((k) => k.key),
          QUIZ_ANSWERS_STORAGE_KEY,
          ACTIVE_TRACK_STORAGE_KEY,
        ]);
        for (let i = 0; i < ls.length; i += 1) {
          const key = ls.key(i);
          if (key && key.startsWith('estudemarxismo:')) {
            keysToRemove.add(key);
          }
        }
        for (const key of keysToRemove) {
          ls.removeItem(key);
        }
      } catch {
        // Ignora indisponibilidade de localStorage
      }
    }

    notifyStudyDataChanged();
  };

  const getStorageInventory: StudyStorage['getStorageInventory'] = async () => {
    const [backend, progress, annotations] = await Promise.all([
      resolveBackend(),
      getAllProgress(),
      getAllAnnotations(),
    ]);
    const ls = getLocalStorage();

    const localStorageKeys: StorageInventoryItem[] = KNOWN_STORAGE_KEYS.map((entry) => {
      let raw: string | null = null;
      if (ls) {
        try {
          raw = ls.getItem(entry.key);
        } catch {
          raw = null;
        }
      }
      return {
        key: entry.key,
        purpose: entry.purpose,
        present: raw !== null,
        bytes: raw ? new TextEncoder().encode(raw).length : 0,
      };
    });

    return {
      backend: resolvedBackend ?? backend,
      localStorageKeys,
      progressCount: progress.length,
      annotationsCount: annotations.length,
    };
  };

  return {
    getBackend: resolveBackend,
    getAllProgress,
    getProgress,
    upsertProgress,
    setCompleted,
    getLastReadSummary,
    getAllAnnotations,
    getAnnotationsForSlug,
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    getSnapshot,
    exportBackupJson,
    exportNotesMarkdown,
    importBackupJson,
    clearAllLocalData,
    getStorageInventory,
  };
}

export const studyStorage = createStudyStorage();
