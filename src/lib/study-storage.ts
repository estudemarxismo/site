/**
 * Adaptador local-first dos dados de estudo: progresso de leitura, anotações e
 * grifos, último lido, backup e inventário — com 3 backends resolvidos em cascata
 * (`indexeddb` → `localstorage` → `memory`).
 *
 * Módulo client-safe (sem zod e sem `astro:content`). O banco IndexedDB é
 * `estudemarxismo-db` v1 com as stores `progress` (keyPath `slug`) e `annotations`
 * (keyPath `id`, índice `bySlug`); quando o IndexedDB não existe ou falha, a
 * escrita cai em `localStorage` (`estudemarxismo:study-fallback`) e, sem ele, em
 * memória. Toda mutação notifica as ilhas pelo evento global
 * `estude:study-data-changed`. Nada sai do navegador.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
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
  readActiveTrack,
  readQuizAnswers,
  saveActiveTrack,
  type QuizAnswersMap,
} from './study-tracks';
import {
  isParallelMode,
  normalizeLastReadSummary,
  normalizeReadingProgress,
  normalizeStudyAnnotation,
  parseStudyBackup,
  type HighlightColor,
  type LastReadSummary,
  type ParallelTextMode,
  type ReadingProgressRecord,
  type StudyAnnotationRecord,
  type StudyBackupPayload,
} from './study-guards';
import {
  THEME_STORAGE_KEY,
  isValidTheme,
  readThemePreference,
  saveThemePreference,
  type ThemeMode,
} from './theme';

/**
 * Nome do banco IndexedDB (`'estudemarxismo-db'`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export const STUDY_DB_NAME = 'estudemarxismo-db';

/**
 * Versão do schema do IndexedDB (`1`). Incrementar exige tratar a migração em
 * `onupgradeneeded` (criação das stores `progress`/`annotations`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export const STUDY_DB_VERSION = 1;

/**
 * Nome da store de progresso de leitura no IndexedDB (`'progress'`, keyPath `slug`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export const PROGRESS_STORE_NAME = 'progress';

/**
 * Nome da store de anotações/grifos no IndexedDB (`'annotations'`, keyPath `id`,
 * índice `bySlug` em `slug`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export const ANNOTATIONS_STORE_NAME = 'annotations';

/**
 * Chave de `localStorage` do resumo da última leitura
 * (`'estudemarxismo:last-read'`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
export const LAST_READ_STORAGE_KEY = 'estudemarxismo:last-read';

/**
 * Chave de `localStorage` do fallback de progresso/anotações
 * (`'estudemarxismo:study-fallback'`), usado só quando o IndexedDB não está
 * disponível.
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
export const STUDY_FALLBACK_STORAGE_KEY = 'estudemarxismo:study-fallback';

/**
 * Chave de `localStorage` do modo de texto paralelo
 * (`'estudemarxismo:parallel-mode'`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
export const PARALLEL_MODE_STORAGE_KEY = 'estudemarxismo:parallel-mode';

/**
 * Evento global de `window` emitido por toda mutação dos dados locais
 * (`'estude:study-data-changed'`). É o que sincroniza as ilhas que exibem
 * progresso (`AtlasAccordionHome`, `ContinueStudyingBanner`, `StudyStatusBadge`,
 * `StudyProgressTracker`, `LocalKnowledgeGraph`, `TrackProgressBar`,
 * `ParallelTextToggle`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.2 — Eventos globais (`estude:*`)
 */
export const STUDY_DATA_CHANGED_EVENT = 'estude:study-data-changed';

/**
 * Backend efetivamente resolvido pelo adaptador: `'indexeddb'` → `'localstorage'`
 * → `'memory'` (nessa ordem de preferência).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export type StudyStorageBackend = 'indexeddb' | 'localstorage' | 'memory';

/**
 * Reexporta os tipos dos registros locais definidos em `./study-guards`
 * (`HighlightColor`, `ParallelTextMode`, `ReadingProgressRecord`,
 * `StudyAnnotationRecord`, `LastReadSummary`, `StudyBackupPayload`) para que os
 * consumidores do adaptador importem tudo de `./study-storage`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export type {
  HighlightColor,
  ParallelTextMode,
  ReadingProgressRecord,
  StudyAnnotationRecord,
  LastReadSummary,
  StudyBackupPayload,
} from './study-guards';

/**
 * Paleta canônica dos grifos: `id` (`HighlightColor`), rótulo PT-BR e variável
 * CSS do swatch (`var(--hl-<id>-swatch)`), na ordem exibida no seletor de cor.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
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

/**
 * Inventário das chaves de `localStorage` conhecidas pelo site, com o papel de
 * cada uma exibido no painel de dados locais (`LocalDataPanel`) e no
 * `getStorageInventory`. Não inclui `estudemarxismo:quiz-answers` nem
 * `estudemarxismo:active-track` (definidas em `study-tracks.ts` e removidas pela
 * limpeza via constantes próprias).
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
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

/* -------------------------------------------------------------------------- */
/*  Contratos de dados locais                                                  */
/*  (guards puros sem zod vivem em ./study-guards)                             */
/* -------------------------------------------------------------------------- */

/**
 * Retrato completo do estado local devolvido por `getSnapshot`: backend
 * resolvido, progresso, anotações e último lido.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export interface StudySnapshot {
  /** Backend resolvido na chamada (`indexeddb`, `localstorage` ou `memory`). */
  backend: StudyStorageBackend;
  /** Registros de progresso, por `updatedAt` decrescente. */
  progress: ReadingProgressRecord[];
  /** Anotações e grifos, por `createdAt` decrescente. */
  annotations: StudyAnnotationRecord[];
  /** Resumo de `estudemarxismo:last-read` ou, na falta dele, o primeiro item de `progress`; `null` quando não há nada. */
  lastRead: LastReadSummary | null;
}

/**
 * Linha do inventário de armazenamento de uma chave conhecida: se está presente
 * no `localStorage` e quantos bytes UTF-8 ocupa.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export interface StorageInventoryItem {
  /** Chave de `localStorage` (ex.: `'estudemarxismo:theme'`). */
  key: string;
  /** Descrição do papel da chave (de `KNOWN_STORAGE_KEYS`). */
  purpose: string;
  /** `true` quando a chave existe no `localStorage`. */
  present: boolean;
  /** Tamanho em bytes UTF-8 do valor; `0` quando ausente. */
  bytes: number;
}

/**
 * Opções de injeção de dependências de `createStudyStorage` (testes e SSR).
 * Omitir uma chave faz o adaptador usar o global do navegador; passar `null`
 * desliga aquele backend.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export interface StudyStorageAdapterOptions {
  /** Fábrica IndexedDB a usar; `null` desliga o IndexedDB; omitida usa `window.indexedDB`. */
  indexedDB?: IDBFactory | null;
  /** `Storage` a usar no lugar do `localStorage`; `null` desliga; omitido usa `window.localStorage`. */
  localStorage?: Storage | null;
  /** Nome do banco IndexedDB; default `STUDY_DB_NAME`. */
  dbName?: string;
}

interface FallbackBlob {
  progress: ReadingProgressRecord[];
  annotations: StudyAnnotationRecord[];
}

/**
 * Contrato do adaptador local-first de dados de estudo, devolvido por
 * `createStudyStorage` (e instanciado em `studyStorage`). Todas as operações
 * assíncronas degradam para o próximo backend (IndexedDB → localStorage →
 * memória) em vez de lançar quando o armazenamento está indisponível.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export interface StudyStorage {
  /** Resolve o backend em cascata (`indexeddb` → `localstorage` → `memory`) e o memoiza. */
  getBackend(): Promise<StudyStorageBackend>;
  /** Todos os registros de progresso, ordenados por `updatedAt` decrescente. */
  getAllProgress(): Promise<ReadingProgressRecord[]>;
  /** Registro de progresso do slug, ou `null` quando não existe. */
  getProgress(slug: string): Promise<ReadingProgressRecord | null>;
  /**
   * Cria ou atualiza o progresso do slug: `percent` é limitado a 0–100 e arredondado,
   * e nunca regride em relação ao salvo; sem `completed` explícito, conclui ao
   * atingir 92%; concluir sem registro salvo grava 100%. Atualiza
   * `estudemarxismo:last-read` e emite `estude:study-data-changed`.
   *
   * @param input Slug, título, href e `percent` em %; `kind`, `categoryTitle`, `scrollY` e `completed` são opcionais e preservam o valor salvo quando omitidos.
   * @returns Registro gravado, com `startedAt`/`updatedAt` em ISO-8601.
   */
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
  /**
   * Marca o texto como concluído (`percent` 100, `completedAt` preenchido) ou
   * desmarca (`completed: false`; `completedAt` removido, `percent` limitado a 90).
   * Atualiza `estudemarxismo:last-read` e emite `estude:study-data-changed`.
   *
   * @param input Slug, título e href; `kind` e `categoryTitle` opcionais preservam o salvo.
   * @param completed `true` conclui, `false` desmarca.
   * @returns Registro gravado.
   */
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
  /** Resumo síncrono da última leitura (`estudemarxismo:last-read` → memória); `null` quando nunca houve leitura. */
  getLastReadSummary(): LastReadSummary | null;
  /** Todas as anotações/grifos, ordenados por `createdAt` decrescente. */
  getAllAnnotations(): Promise<StudyAnnotationRecord[]>;
  /** Anotações/grifos de um texto, na ordem de `getAllAnnotations`. */
  getAnnotationsForSlug(slug: string): Promise<StudyAnnotationRecord[]>;
  /**
   * Cria uma anotação/grifo com `id` gerado (`randomUUID` ou `ann-…`), `quote`
   * limitada a 2000 caracteres, `note` a 4000 e contextos a 120; `color` default
   * `'ouro'`. Emite `estude:study-data-changed`.
   *
   * @param input Slug, título, href e trecho; `note`, `color` e contextos são opcionais.
   * @returns Anotação gravada, com `createdAt`/`updatedAt` em ISO-8601.
   */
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
  /**
   * Atualiza `note` e/ou `color` de uma anotação e o `updatedAt`. Emite
   * `estude:study-data-changed` apenas quando o `id` existe.
   *
   * @param id Identificador da anotação.
   * @param patch Campos a alterar; `note` é truncada em 4000 caracteres.
   * @returns Anotação atualizada, ou `null` quando o `id` não existe.
   */
  updateAnnotation(
    id: string,
    patch: { note?: string; color?: HighlightColor },
  ): Promise<StudyAnnotationRecord | null>;
  /** Remove a anotação pelo `id` (no-op quando não existe) e emite `estude:study-data-changed`. */
  deleteAnnotation(id: string): Promise<void>;
  /** Backend resolvido, progresso, anotações e último lido em uma única chamada. */
  getSnapshot(): Promise<StudySnapshot>;
  /**
   * Serializa o backup JSON (indentado com 2 espaços) no formato `StudyBackupPayload`:
   * `progress`, `annotations` e as preferências presentes no `localStorage` (tema,
   * última seção, preferências de leitura, modo paralelo, trilha ativa, respostas
   * do quiz).
   *
   * @returns Conteúdo do arquivo `.json`.
   */
  exportBackupJson(): Promise<string>;
  /** Caderno Markdown (ver `formatStudyNotebookMarkdown`) com progresso e anotações. */
  exportNotesMarkdown(): Promise<string>;
  /**
   * Valida (`parseStudyBackupJson`) e importa o backup: `'merge'` mantém o que
   * existe e vence o registro mais recente por `updatedAt`; `'replace'` limpa
   * progresso e anotações antes. Reaplica as preferências do payload (tema, última
   * seção, preferências de leitura, modo paralelo, trilha ativa, quiz) e o último
   * lido; emite `estude:study-data-changed` só quando importa.
   *
   * @param rawJson Conteúdo bruto do arquivo `.json`.
   * @param mode `'merge'` (default) ou `'replace'`.
   * @returns `{ ok: true, importedProgress, importedAnnotations }` (contagem do payload recebido) ou `{ ok: false, error }` com a mensagem do guard.
   */
  importBackupJson(
    rawJson: string,
    mode?: 'merge' | 'replace',
  ): Promise<
    | { ok: true; importedProgress: number; importedAnnotations: number }
    | { ok: false; error: string }
  >;
  /**
   * Apaga tudo: stores do IndexedDB, mapas em memória e todas as chaves de
   * `localStorage` com prefixo `estudemarxismo:` (conhecidas, quiz e trilha ativa).
   * Emite `estude:study-data-changed`.
   */
  clearAllLocalData(): Promise<void>;
  /**
   * Inventário do armazenamento: backend resolvido, uma linha por chave de
   * `KNOWN_STORAGE_KEYS` (`present`/`bytes`) e as contagens de progresso e anotações.
   *
   * @returns Backend, chaves conhecidas com presença/tamanho e contagens.
   */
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

/**
 * Lê o modo de texto paralelo de `estudemarxismo:parallel-mode`. Valor
 * desconhecido, ausente ou armazenamento indisponível devolve `'pt'`.
 *
 * @param storage Armazenamento alternativo; default é `window.localStorage` (quando existe).
 * @returns `ParallelTextMode` salvo ou `'pt'` (padrão).
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
export function readParallelMode(storage?: Pick<Storage, 'getItem'> | null): ParallelTextMode {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    const raw = target?.getItem(PARALLEL_MODE_STORAGE_KEY);
    return isParallelMode(raw) ? raw : 'pt';
  } catch {
    return 'pt';
  }
}

/**
 * Grava o modo de texto paralelo em `estudemarxismo:parallel-mode`. O valor não é
 * revalidado em runtime (a garantia é do tipo `ParallelTextMode`). Não lança:
 * devolve `false` sem armazenamento ou em erro de escrita.
 *
 * @param mode Modo a gravar (`'pt'`, `'side-by-side'` ou `'stacked'`).
 * @param storage Armazenamento alternativo; default é `window.localStorage` (quando existe).
 * @returns `true` quando gravou; `false` sem armazenamento ou em erro.
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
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

/**
 * Faz `JSON.parse` do backup e delega a validação a `parseStudyBackup`
 * (`study-guards.ts`). JSON malformado devolve mensagem própria em pt-BR; nunca
 * lança.
 *
 * @param rawJson Conteúdo bruto do arquivo `.json`.
 * @returns `{ ok: true, data }` com o payload normalizado ou `{ ok: false, error }`.
 * @example
 * parseStudyBackupJson('{invalido').ok; // false
 * parseStudyBackupJson(jsonExportado).ok; // true (backup íntegro)
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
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

  return parseStudyBackup(decoded);
}

/**
 * Formata o caderno de estudos em Markdown: seção de progresso (checklist
 * `- [x]`/`- [ ]`, ordenado por `updatedAt` decrescente) e seção de grifos e
 * anotações agrupada por texto (`slug`, ordem de `createdAt` crescente), com a
 * cor do grifo pelo rótulo de `HIGHLIGHT_COLORS`.
 *
 * @param progress Registros de progresso (qualquer ordem; a saída reordena).
 * @param annotations Anotações/grifos (qualquer ordem; a saída agrupa e reordena).
 * @param exportedAt Data/hora ISO-8601 exibida como `YYYY-MM-DD` na linha "Exportado em"; default é o instante da chamada.
 * @returns Markdown completo, terminando com uma quebra de linha.
 * @example
 * formatStudyNotebookMarkdown([], [], '2026-12-13T12:00:00.000Z');
 * // contém '# Caderno de Estudos — Estude Marxismo' e '_Nenhum texto registrado ainda._'
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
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

/**
 * Cria um adaptador com estado isolado (mapas de memória, promise de abertura do
 * IndexedDB e backend resolvido próprios). O backend é escolhido de forma lazy na
 * primeira operação assíncrona e memoizado: IndexedDB → localStorage (testado com
 * uma escrita/remoção de sonda) → memória. Falha de escrita em um backend cai para
 * o seguinte, sem lançar.
 *
 * @param options Injeção de `indexedDB`, `localStorage` e `dbName` (testes e SSR); default usa os globais do navegador.
 * @returns Adaptador `StudyStorage` pronto para uso.
 * @example
 * const store = createStudyStorage({ indexedDB: null, localStorage: window.localStorage });
 * await store.getBackend(); // 'localstorage'
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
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
            .map((p) => normalizeReadingProgress(p))
            .filter((r): r is ReadingProgressRecord => r !== null)
        : [];
      const annotations = Array.isArray(record.annotations)
        ? record.annotations
            .map((a) => normalizeStudyAnnotation(a))
            .filter((r): r is StudyAnnotationRecord => r !== null)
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
            .map((raw) => normalizeReadingProgress(raw))
            .filter((r): r is ReadingProgressRecord => r !== null)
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
      return normalizeLastReadSummary(JSON.parse(raw)) ?? memoryLastRead;
    } catch {
      return memoryLastRead;
    }
  };

  const getAllAnnotations = async (): Promise<StudyAnnotationRecord[]> => {
    const fromIdb = await idbReadAll<unknown>(ANNOTATIONS_STORE_NAME);
    const items =
      fromIdb !== null
        ? fromIdb
            .map((raw) => normalizeStudyAnnotation(raw))
            .filter((r): r is StudyAnnotationRecord => r !== null)
        : readFallbackBlob().annotations;

    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  };

  const getAnnotationsForSlug = async (slug: string): Promise<StudyAnnotationRecord[]> => {
    const all = await getAllAnnotations();
    return all.filter((item) => item.slug === slug);
  };

  const addAnnotation: StudyStorage['addAnnotation'] = async (input) => {
    const now = new Date().toISOString();
    const record: StudyAnnotationRecord = {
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
    };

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

    const payload: StudyBackupPayload = {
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
    };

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

/**
 * Instância única compartilhada por todas as ilhas (`createStudyStorage()` sem
 * opções): resolve IndexedDB → localStorage → memória a partir dos globais do
 * navegador.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local (zero cookies, zero backend)
 */
export const studyStorage = createStudyStorage();
