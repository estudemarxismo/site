import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Contrato do script inline anti-FOUC de `src/layouts/BaseLayout.astro`.
 *
 * Decisão do dono (17/12/2026, verbatim): "o tema visual padrão deve ser o Papel
 * e não o Arquivo". O script inline não pode importar `src/lib/theme.ts`, então
 * a regra é duplicada — este teste executa o script REAL extraído do `.astro`
 * contra o jsdom, com `prefers-color-scheme: dark` ligado, provando que a página
 * não abre em "Arquivo Escuro" (sem flash) quando não há preferência salva.
 */
const layoutSource = fs.readFileSync(path.resolve('src/layouts/BaseLayout.astro'), 'utf-8');

function extractAntiFoucScript(): string {
  const marker = 'Script crítico inline anti-FOUC';
  const markerIndex = layoutSource.indexOf(marker);
  expect(
    markerIndex,
    'comentário do script anti-FOUC não encontrado em src/layouts/BaseLayout.astro',
  ).toBeGreaterThan(-1);
  const openTagStart = layoutSource.indexOf('<script is:inline>', markerIndex);
  const openTagEnd = layoutSource.indexOf('>', openTagStart);
  const closeTagStart = layoutSource.indexOf('</script>', openTagEnd);
  return layoutSource.slice(openTagEnd + 1, closeTagStart);
}

const antiFoucScript = extractAntiFoucScript();

function runAntiFoucScript(): void {
  // Executa o script inline real do layout contra os globais do jsdom.
  // Seguro por construção: o corpo vem de `fs.readFileSync` de um arquivo
  // versionado do próprio repositório (src/layouts/BaseLayout.astro), nunca de
  // entrada de usuário/rede. Sem interpolação de valores dinâmicos.
  new Function('window', 'document', antiFoucScript)(window, document);
}

function stubMatchMedia(prefersDark: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      media: query,
      matches: prefersDark && query.includes('prefers-color-scheme: dark'),
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })),
  );
}

describe('anti-FOUC theme script (src/layouts/BaseLayout.astro)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = '';
    document.documentElement.removeAttribute('data-theme');
    stubMatchMedia(true);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not read prefers-color-scheme in code for the initial theme resolution', () => {
    // Comentários podem citar a API; o CÓDIGO do script não pode consultá-la.
    const scriptCode = antiFoucScript.replace(/^\s*\/\/.*$/gm, '');
    expect(scriptCode).not.toMatch(/prefers-color-scheme/);
    expect(scriptCode).not.toMatch(/matchMedia/);
  });

  it('applies Papel with no stored preference even when the OS prefers dark', () => {
    runAntiFoucScript();

    expect(document.documentElement.dataset.theme).toBe('papel');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.classList.contains('sepia')).toBe(false);
  });

  it('keeps an explicit stored preference (dark) untouched', () => {
    window.localStorage.setItem('estudemarxismo:theme', 'dark');
    runAntiFoucScript();

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('sepia')).toBe(false);
  });

  it('keeps an explicit stored preference (sepia) untouched', () => {
    window.localStorage.setItem('estudemarxismo:theme', 'sepia');
    runAntiFoucScript();

    expect(document.documentElement.dataset.theme).toBe('sepia');
    expect(document.documentElement.classList.contains('sepia')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('migrates legacy PT-BR tokens silently (escuro → dark)', () => {
    window.localStorage.setItem('estudemarxismo:theme', 'escuro');
    runAntiFoucScript();

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem('estudemarxismo:theme')).toBe('dark');
  });
});
