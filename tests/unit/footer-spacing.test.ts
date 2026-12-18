// @vitest-environment node
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import type { SSRLoadedRenderer } from 'astro';
import { createElement } from 'react';
import reactServerRenderer from '@astrojs/react/server.js';

/**
 * Isola o rodapé da ilha React `InstallPwaButton` (que usa hooks e por isso
 * não pode ser inspecionada fora de um render React real). Substituímos por um
 * componente React trivial só para o Container API conseguir resolver o
 * renderer — o texto/licença (objeto do teste) é HTML do próprio Astro.
 */
vi.mock('../../src/components/islands/InstallPwaButton', () => ({
  InstallPwaButton: () => createElement('span', null),
}));

import SiteFooter from '../../src/components/SiteFooter.astro';

/**
 * `@astrojs/react/server.js` exporta o módulo SSR (check/renderToStaticMarkup)
 * exigido em `SSRLoadedRenderer.ssr`; o Container precisa do objeto completo.
 */
const reactRenderer = {
  name: 'react',
  clientEntrypoint: undefined,
  serverEntrypoint: undefined,
  ssr: reactServerRenderer,
} as unknown as SSRLoadedRenderer;

/**
 * Regressão do rodapé (bug do dono, 18/12): o `compressHTML` do build Astro
 * colapsa a quebra de linha do template e COME o espaço entre o texto e o
 * `<a>` inline, produzindo `do<a …>` / `licença<a …>` (grudado).
 *
 * Estes testes cobrem o componente isoladamente (Container API, sem build) e
 * garantem que o espaço antes/depois dos links é EXPLÍCITO no template — não
 * depende de whitespace de quebra de linha.
 */
describe('SiteFooter — espaçamento entre texto e links inline', () => {
  let html: string;

  beforeAll(async () => {
    // `compressHTML: true` reproduz o pipeline do build (é ele que "come" o
    // whitespace entre texto e `<a>` quando o espaço mora só na quebra de
    // linha do template) — sem isso o Container devolve o HTML cru e o teste
    // não pegaria a regressão real.
    const container = await AstroContainer.create({
      renderers: [reactRenderer],
      astroConfig: { compressHTML: true },
    });
    html = await container.renderToString(SiteFooter);
  });

  it('mantém espaço antes de "Marxists Internet Archive" (não "do<a")', () => {
    expect(html).not.toMatch(/do<a\s/);
    expect(html).toMatch(/a partir do\s+<a\s[^>]*>\s*Marxists Internet Archive/);
  });

  it('mantém espaço ao redor de "sob licença" e de "CC BY-SA 4.0"', () => {
    expect(html).not.toMatch(/ça<a\s/);
    // "…Archive</a> sob licença <a …>CC BY-SA 4.0</a>."
    expect(html).toMatch(
      /Marxists Internet Archive<\/a>\s+sob licença\s+<a\s[^>]*>\s*CC BY-SA 4\.0/,
    );
  });

  it('não deixa nenhum link inline colado a um caractere de palavra (âncoras de seção não existem no rodapé)', () => {
    const glued = html.match(/[a-z]<a\s/g) ?? [];
    expect(glued, `ocorrências coladas: ${glued.join(', ')}`).toEqual([]);
  });

  it('impede a quebra de linha da versão (whitespace-nowrap no container)', () => {
    const versionBlock = html.match(/<p[^>]*data-testid="footer-version"[^>]*>/)?.[0] ?? '';
    expect(versionBlock).toContain('whitespace-nowrap');
  });
});

/**
 * Regressão de layout (dono, 18/12): os dois primeiros blocos da barra
 * inferior ficavam "colados" no `lg` (flex + justify-between, sem gutter
 * uniforme). Agora a barra é um grid de 3 colunas de LARGURA IGUAL com gap
 * uniforme no `lg`, e continua empilhada (flex-col + gap-2) no mobile.
 */
describe('SiteFooter — barra inferior em 3 colunas de largura igual (lg)', () => {
  let html: string;

  beforeAll(async () => {
    const container = await AstroContainer.create({
      renderers: [reactRenderer],
      astroConfig: { compressHTML: true },
    });
    html = await container.renderToString(SiteFooter);
  });

  const barClasses = () =>
    html.match(
      /<div class="([^"]*mx-auto flex max-w-\[90rem\] flex-col gap-2[^"]*)"[^>]*>/,
    )?.[1] ?? '';

  it('usa grid de 3 colunas iguais com gap uniforme no lg', () => {
    const classes = barClasses();
    expect(classes).toContain('lg:grid');
    expect(classes).toContain('lg:grid-cols-3');
    expect(classes).toContain('lg:items-start');
    expect(classes).toContain('lg:gap-8');
  });

  it('não mantém o antigo flex-row/justify-between no lg', () => {
    const classes = barClasses();
    expect(classes).not.toContain('lg:flex-row');
    expect(classes).not.toContain('lg:justify-between');
  });

  it('mantém empilhamento (flex-col + gap-2) no mobile', () => {
    const classes = barClasses();
    expect(classes).toContain('flex');
    expect(classes).toContain('flex-col');
    expect(classes).toContain('gap-2');
  });

  it('alinha o bloco da versão à direita da própria coluna no lg', () => {
    const versionBlock = html.match(/<p[^>]*data-testid="footer-version"[^>]*>/)?.[0] ?? '';
    expect(versionBlock).toContain('lg:justify-self-end');
    expect(versionBlock).toContain('lg:text-right');
    expect(versionBlock).toContain('whitespace-nowrap');
  });
});
