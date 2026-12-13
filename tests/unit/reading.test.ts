import { describe, it, expect } from 'vitest';
import {
  buildSectionAnchorUrl,
  calculateReadingProgress,
  computeChronoPosition,
  formatAbntAuthor,
  formatAbntCitation,
  formatAbntDate,
} from '../../src/lib/reading';

describe('calculateReadingProgress', () => {
  it('retorna 0 quando articleHeight <= 0 ou inválido (proteção contra divisão por zero)', () => {
    expect(calculateReadingProgress(0, 0, 800, 100)).toBe(0);
    expect(calculateReadingProgress(0, -200, 800, 100)).toBe(0);
    expect(calculateReadingProgress(0, Number.NaN, 800, 100)).toBe(0);
  });

  it('retorna 100 para artigos curtos que cabem inteiros na viewport (docHeight <= 0)', () => {
    expect(calculateReadingProgress(100, 500, 900, 0)).toBe(100);
    expect(calculateReadingProgress(100, 800, 800, 0)).toBe(100);
  });

  it('calcula o percentual corretamente ao longo da rolagem e limita em [0, 100]', () => {
    // articleTop = 100, articleHeight = 2100, viewport = 900 -> scrollable = 1200
    expect(calculateReadingProgress(100, 2100, 900, 0)).toBe(0);
    expect(calculateReadingProgress(100, 2100, 900, 100)).toBe(0);
    expect(calculateReadingProgress(100, 2100, 900, 700)).toBe(50);
    expect(calculateReadingProgress(100, 2100, 900, 1300)).toBe(100);
    expect(calculateReadingProgress(100, 2100, 900, 2500)).toBe(100);
  });
});

describe('formatAbntCitation', () => {
  it('formata autor único e múltiplos autores no padrão ABNT', () => {
    expect(formatAbntAuthor('Karl Marx')).toBe('MARX, Karl');
    expect(formatAbntAuthor('Karl Marx e Friedrich Engels')).toBe('MARX, Karl; ENGELS, Friedrich');
    expect(formatAbntAuthor('Rosa Luxemburgo')).toBe('LUXEMBURGO, Rosa');
  });

  it('formata data no padrão ABNT (maio sem ponto, outros meses abreviados)', () => {
    expect(formatAbntDate(new Date(2026, 4, 5))).toBe('5 maio 2026');
    expect(formatAbntDate(new Date(2026, 11, 13))).toBe('13 dez. 2026');
  });

  it('gera citação ABNT NBR 6023 completa com tradutor e URL', () => {
    const out = formatAbntCitation({
      author: 'Karl Marx',
      title: 'O Capital, Livro I — Capítulo I: A Mercadoria',
      year: 1867,
      translator: 'MIA Português',
      url: 'https://estudemarxismo.com.br/estudo/o-capital-a-mercadoria/',
      accessDate: new Date(2026, 11, 13),
    });
    expect(out).toBe(
      'MARX, Karl. O Capital, Livro I — Capítulo I: A Mercadoria. 1867. Tradução de MIA Português. Disponível em: https://estudemarxismo.com.br/estudo/o-capital-a-mercadoria/. Acesso em: 13 dez. 2026.',
    );
  });
});

describe('buildSectionAnchorUrl & computeChronoPosition', () => {
  it('substitui hash anterior pela âncora da seção', () => {
    expect(
      buildSectionAnchorUrl('https://estudemarxismo.com.br/estudo/cap-1/#antiga', 'valor-de-uso'),
    ).toBe('https://estudemarxismo.com.br/estudo/cap-1/#valor-de-uso');
  });

  it('posiciona anos na régua 1848–2026 com limites seguros', () => {
    expect(computeChronoPosition(1848)).toBe(0);
    expect(computeChronoPosition(1800)).toBe(0);
    expect(computeChronoPosition(2026)).toBe(100);
    expect(computeChronoPosition(2050)).toBe(100);
    expect(computeChronoPosition(1867)).toBeGreaterThan(10);
    expect(computeChronoPosition(1867)).toBeLessThan(12);
  });
});
