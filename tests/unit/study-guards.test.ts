import { describe, it, expect } from 'vitest';
import { z } from 'astro/zod';
import {
  isHighlightColor,
  isParallelMode,
  normalizeLastReadSummary,
  normalizeQuizAnswersMap,
  normalizeReadingProgress,
  normalizeStudyAnnotation,
  parseStudyBackup,
} from '../../src/lib/study-guards';

/**
 * Estes testes garantem a **paridade** dos guards puros (sem zod) com os schemas
 * `astro/zod` que foram removidos de `study-storage.ts`/`study-tracks.ts`.
 * Os schemas originais são replicados abaixo apenas para servir de oráculo.
 */

const readingProgressSchema = z.object({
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

const studyAnnotationSchema = z.object({
  id: z.string().min(4).max(120),
  slug: z.string().min(1).max(160),
  title: z.string().min(1).max(300),
  href: z.string().min(1).max(300),
  quote: z.string().min(1).max(2000),
  note: z.string().max(4000).default(''),
  color: z.enum(['ouro', 'carmesim', 'azul', 'verde']).default('ouro'),
  contextBefore: z.string().max(120).default(''),
  contextAfter: z.string().max(120).default(''),
  createdAt: z.string().min(10),
  updatedAt: z.string().min(10),
});

const lastReadSummarySchema = z.object({
  slug: z.string().min(1).max(160),
  title: z.string().min(1).max(300),
  href: z.string().min(1).max(300),
  categoryTitle: z.string().min(1).max(120),
  percent: z.number().min(0).max(100),
  scrollY: z.number().min(0),
  completed: z.boolean(),
  updatedAt: z.string().min(10),
});

const quizAnswerRecordSchema = z.object({
  selectedIndex: z.number().int().min(0).max(10),
  correct: z.boolean(),
  answeredAt: z.string().min(10),
});
const quizAnswersMapSchema = z.record(z.string().min(1).max(120), quizAnswerRecordSchema);

const backupPreferencesSchema = z.object({
  theme: z.enum(['papel', 'dark', 'sepia']).optional(),
  lastSection: z.string().max(80).optional(),
  parallelMode: z.enum(['pt', 'side-by-side', 'stacked']).optional(),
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

const studyBackupSchema = z.object({
  version: z.literal(1),
  source: z.literal('estudemarxismo.com.br'),
  exportedAt: z.string().min(10),
  preferences: backupPreferencesSchema.optional(),
  progress: z.array(readingProgressSchema).max(500),
  annotations: z.array(studyAnnotationSchema).max(5000),
});

/** Compara o resultado do guard com o `safeParse` do schema equivalente. */
function expectReadingParity(input: unknown) {
  const parsed = readingProgressSchema.safeParse(input);
  const guarded = normalizeReadingProgress(input);
  if (parsed.success) {
    expect(guarded).toEqual(parsed.data);
  } else {
    expect(guarded).toBeNull();
  }
}

const ISO = '2026-12-16T12:00:00.000Z';

describe('study-guards — paridade com os schemas zod removidos', () => {
  it('normalizeReadingProgress: válidos (com defaults) e inválidos', () => {
    expectReadingParity({
      slug: 'o-capital',
      title: 'O Capital',
      href: '/estudo/o-capital/',
      kind: 'analise',
      categoryTitle: 'Economia Política',
      percent: 45,
      scrollY: 620,
      completed: false,
      startedAt: ISO,
      updatedAt: ISO,
      completedAt: ISO,
    });
    // Defaults aplicados para campos ausentes
    expectReadingParity({ slug: 's', title: 't', href: '/h/', percent: 10, startedAt: ISO, updatedAt: ISO });
    // Inválidos
    expectReadingParity({ slug: '', title: 't', href: '/h/', percent: 10, startedAt: ISO, updatedAt: ISO });
    expectReadingParity({ slug: 's', title: 't', href: '/h/', percent: 150, startedAt: ISO, updatedAt: ISO });
    expectReadingParity({ slug: 's', title: 't', href: '/h/', percent: 10, startedAt: ISO });
    expectReadingParity({ slug: 's', title: 't', href: '/h/', percent: '10', startedAt: ISO, updatedAt: ISO });
    expectReadingParity({ slug: 's', title: 't', href: '/h/', percent: 10, startedAt: ISO, updatedAt: ISO, kind: 'x' });
    expectReadingParity(null);
  });

  it('normalizeStudyAnnotation: válidos (com defaults) e inválidos', () => {
    const full = {
      id: 'ann-1234',
      slug: 'o-capital',
      title: 'O Capital',
      href: '/estudo/o-capital/',
      quote: 'citação',
      note: 'nota',
      color: 'carmesim',
      contextBefore: 'antes',
      contextAfter: 'depois',
      createdAt: ISO,
      updatedAt: ISO,
    };
    expect(normalizeStudyAnnotation(full)).toEqual(studyAnnotationSchema.parse(full));
    const minimal = { id: 'ann-1234', slug: 's', title: 't', href: '/h/', quote: 'q', createdAt: ISO, updatedAt: ISO };
    expect(normalizeStudyAnnotation(minimal)).toEqual(studyAnnotationSchema.parse(minimal));
    expect(normalizeStudyAnnotation({ ...full, id: 'ab' })).toBeNull();
    expect(normalizeStudyAnnotation({ ...full, quote: '' })).toBeNull();
    expect(normalizeStudyAnnotation({ ...full, color: 'rosa' })).toBeNull();
    expect(normalizeStudyAnnotation({ ...full, note: 'x'.repeat(4001) })).toBeNull();
  });

  it('normalizeLastReadSummary: válidos e inválidos', () => {
    const valid = {
      slug: 's',
      title: 't',
      href: '/h/',
      categoryTitle: 'Acervo',
      percent: 30,
      scrollY: 0,
      completed: true,
      updatedAt: ISO,
    };
    expect(normalizeLastReadSummary(valid)).toEqual(lastReadSummarySchema.parse(valid));
    expect(normalizeLastReadSummary({ ...valid, categoryTitle: undefined })).toBeNull();
    expect(normalizeLastReadSummary({ ...valid, percent: -1 })).toBeNull();
    expect(normalizeLastReadSummary({ ...valid, completed: 'yes' })).toBeNull();
  });

  it('normalizeQuizAnswersMap: válidos e inválidos (rejeição do mapa inteiro)', () => {
    const valid = {
      'primeiros-passos-1': { selectedIndex: 0, correct: true, answeredAt: ISO },
    };
    expect(normalizeQuizAnswersMap(valid)).toEqual(quizAnswersMapSchema.parse(valid));
    expect(normalizeQuizAnswersMap({})).toEqual({});
    // valor inválido rejeita o mapa inteiro (como o zod)
    expect(normalizeQuizAnswersMap({ k: { selectedIndex: 11, correct: true, answeredAt: ISO } })).toBeNull();
    // chave fora de 1..120 rejeita o mapa inteiro
    expect(normalizeQuizAnswersMap({ '': { selectedIndex: 0, correct: true, answeredAt: ISO } })).toBeNull();
    expect(normalizeQuizAnswersMap({ ['k'.repeat(121)]: { selectedIndex: 0, correct: true, answeredAt: ISO } })).toBeNull();
  });

  it('parseStudyBackup: válidos e inválidos', () => {
    const valid = {
      version: 1,
      source: 'estudemarxismo.com.br',
      exportedAt: ISO,
      preferences: {
        theme: 'dark',
        lastSection: 'sec-1',
        parallelMode: 'pt',
        activeTrack: 'primeiros-passos',
        quizAnswers: { k: { selectedIndex: 0, correct: true, answeredAt: ISO } },
        readingPrefs: { fontSize: 21, lineHeight: 'normal', toolbarMode: 'visible' },
      },
      progress: [
        { slug: 's', title: 't', href: '/h/', percent: 10, startedAt: ISO, updatedAt: ISO },
      ],
      annotations: [],
    };
    const oracle = studyBackupSchema.parse(valid);
    const result = parseStudyBackup(valid);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toEqual(oracle);

    expect(parseStudyBackup({ ...valid, version: 99 }).ok).toBe(false);
    expect(parseStudyBackup({ ...valid, source: 'outro' }).ok).toBe(false);
    expect(parseStudyBackup({ ...valid, progress: 'x' }).ok).toBe(false);
    expect(parseStudyBackup({ ...valid, progress: [{ slug: '', title: 't', href: '/h/', percent: 10, startedAt: ISO, updatedAt: ISO }] }).ok).toBe(false);
    expect(parseStudyBackup({ ...valid, preferences: { theme: 'roxo' } }).ok).toBe(false);
    expect(parseStudyBackup(null).ok).toBe(false);
    expect(parseStudyBackup('string').ok).toBe(false);
  });

  it('isHighlightColor / isParallelMode reconhecem apenas os literais válidos', () => {
    for (const c of ['ouro', 'carmesim', 'azul', 'verde']) expect(isHighlightColor(c)).toBe(true);
    expect(isHighlightColor('rosa')).toBe(false);
    expect(isHighlightColor(null)).toBe(false);
    for (const m of ['pt', 'side-by-side', 'stacked']) expect(isParallelMode(m)).toBe(true);
    expect(isParallelMode('lado-a-lado')).toBe(false);
  });
});
