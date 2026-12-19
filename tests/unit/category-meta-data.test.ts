import { describe, it, expect } from 'vitest';
import { CATEGORIAS_PRINCIPAIS, CATEGORY_META } from '../../src/lib/catalog';
import { CATEGORY_META_DATA, type CategoryToken } from '../../src/data/category-meta';

/**
 * Integridade dos metadados de categoria estruturados (issue #14 / Fase 3.3).
 *
 * As categorias do Atlas passaram a consumir `src/data/category-meta.ts` (gerado
 * pelo CMS). Estes testes travam (a) a cobertura exata de `CATEGORIAS_PRINCIPAIS`,
 * (b) a unicidade de slug/número e (c) o domínio dos tokens de cor — de modo que
 * uma publicação estrutural que remova ou renomeie um slug quebre a suíte antes
 * de chegar ao ar.
 */
const VALID_TOKENS: readonly CategoryToken[] = [
  'materialismo',
  'economia',
  'filosofia',
  'historia',
  'teoria',
  'nacional',
];

describe('metadados de categoria — integridade (#14)', () => {
  it('cobre exatamente as categorias principais', () => {
    expect([...CATEGORY_META_DATA].map((m) => m.slug).sort()).toEqual(
      [...CATEGORIAS_PRINCIPAIS].sort(),
    );
  });

  it('CATEGORY_META (mapa por slug) espelha CATEGORY_META_DATA', () => {
    expect(Object.keys(CATEGORY_META).sort()).toEqual(
      CATEGORY_META_DATA.map((m) => m.slug).sort(),
    );
    for (const meta of CATEGORY_META_DATA) {
      expect(CATEGORY_META[meta.slug as keyof typeof CATEGORY_META]).toEqual(meta);
    }
  });

  it('não repete slug nem número', () => {
    const slugs = CATEGORY_META_DATA.map((m) => m.slug);
    const numbers = CATEGORY_META_DATA.map((m) => m.number);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  it('todo campo textual está preenchido e o token é conhecido', () => {
    for (const meta of CATEGORY_META_DATA) {
      expect(meta.slug.trim().length, `slug vazio`).toBeGreaterThan(0);
      expect(meta.number.trim().length, `número vazio em ${meta.slug}`).toBeGreaterThan(0);
      expect(meta.title.trim().length, `título vazio em ${meta.slug}`).toBeGreaterThan(0);
      expect(meta.shortTitle.trim().length, `subtítulo vazio em ${meta.slug}`).toBeGreaterThan(0);
      expect(meta.description.trim().length, `descrição vazia em ${meta.slug}`).toBeGreaterThan(0);
      expect(VALID_TOKENS, `token inválido em ${meta.slug}`).toContain(meta.token);
    }
  });
});
