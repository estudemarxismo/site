import { describe, it, expect } from 'vitest';
import {
  CATEGORIAS_PRINCIPAIS as SHARED_CATEGORIAS_PRINCIPAIS,
  LEVEL_LABELS as SHARED_LEVEL_LABELS,
  PROFILE_LABELS as SHARED_PROFILE_LABELS,
  formatAuthorsList as sharedFormatAuthorsList,
} from '@estudemarxismo/shared/content';
import {
  CATEGORIAS_PRINCIPAIS,
  CATEGORY_META,
  LEVEL_LABELS,
  PROFILE_LABELS,
  classifyHistoricalPeriod,
  formatAuthorsList,
} from '../../src/lib/catalog';

/**
 * `src/lib/catalog.ts` duplica constantes pequenas do pacote compartilhado para
 * manter o bundle do cliente livre de zod. Este teste trava a paridade: qualquer
 * divergência em relação a `@estudemarxismo/shared/content` quebra a suíte.
 */
describe('catalog (client-safe) — paridade com @estudemarxismo/shared/content', () => {
  it('CATEGORIAS_PRINCIPAIS espelha o pacote compartilhado', () => {
    expect([...CATEGORIAS_PRINCIPAIS]).toEqual([...SHARED_CATEGORIAS_PRINCIPAIS]);
  });

  it('LEVEL_LABELS espelha o pacote compartilhado', () => {
    expect(LEVEL_LABELS).toEqual(SHARED_LEVEL_LABELS);
  });

  it('PROFILE_LABELS espelha o pacote compartilhado', () => {
    expect(PROFILE_LABELS).toEqual(SHARED_PROFILE_LABELS);
  });

  it('CATEGORY_META cobre exatamente as categorias principais', () => {
    expect(Object.keys(CATEGORY_META).sort()).toEqual([...CATEGORIAS_PRINCIPAIS].sort());
    for (const slug of CATEGORIAS_PRINCIPAIS) {
      expect(CATEGORY_META[slug].slug).toBe(slug);
      expect(CATEGORY_META[slug].title.length).toBeGreaterThan(0);
    }
  });

  it('formatAuthorsList espelha o pacote compartilhado (0 a 4 autores)', () => {
    const cases: { nome: string }[][] = [
      [],
      [{ nome: 'Karl Marx' }],
      [{ nome: 'Karl Marx' }, { nome: 'Friedrich Engels' }],
      [{ nome: 'Ana' }, { nome: 'Bruno' }, { nome: 'Carla' }],
      [{ nome: ' Ana ' }, { nome: 'Bruno' }, { nome: 'Carla' }, { nome: 'Davi' }],
    ];
    for (const authors of cases) {
      expect(formatAuthorsList(authors)).toBe(sharedFormatAuthorsList(authors));
    }
    expect(formatAuthorsList([{ nome: 'Karl Marx' }, { nome: 'Friedrich Engels' }])).toBe(
      'Karl Marx e Friedrich Engels',
    );
    expect(formatAuthorsList([{ nome: 'Ana' }, { nome: 'Bruno' }, { nome: 'Carla' }])).toBe(
      'Ana, Bruno e Carla',
    );
  });

  it('classifyHistoricalPeriod mantém os limites de período', () => {
    expect(classifyHistoricalPeriod(1848).order).toBe(1);
    expect(classifyHistoricalPeriod(1869).order).toBe(1);
    expect(classifyHistoricalPeriod(1870).order).toBe(2);
    expect(classifyHistoricalPeriod(1916).order).toBe(2);
    expect(classifyHistoricalPeriod(1917).order).toBe(3);
    expect(classifyHistoricalPeriod(1945).order).toBe(3);
    expect(classifyHistoricalPeriod(1946).order).toBe(4);
    expect(classifyHistoricalPeriod(2026).order).toBe(4);
  });
});
