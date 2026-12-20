// @vitest-environment node
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import type { SSRLoadedRenderer } from 'astro';
import { createElement } from 'react';
import reactServerRenderer from '@astrojs/react/server.js';

/**
 * Prova que o `rel` de segurança é aplicado **de verdade** no HTML dos links da
 * estrutura (achado W3, follow-up no `site`).
 *
 * Os dados reais de `src/data/footer.ts` são todos internos, então o caminho
 * externo nunca seria exercitado pelo teste de paridade. Aqui o módulo de dados
 * é mockado com um link externo + um interno e o rodapé é renderizado pelo
 * container do Astro: o externo precisa sair com `rel="noopener noreferrer"` e
 * o interno **sem** `rel` (o atributo é omitido). Sem isso, um `rel` removido do
 * componente passaria despercebido (o build não reclama de atributo ausente).
 */

vi.mock('../../src/components/islands/InstallPwaButton', () => ({
  InstallPwaButton: () => createElement('span', { 'data-testid': 'pwa-stub' }),
}));

vi.mock('../../src/data/footer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/data/footer')>();
  return {
    ...actual,
    FOOTER_GROUPS: [
      {
        title: 'Parceiros',
        links: [
          { label: 'Arquivo parceiro', href: 'https://example.org/parceiro' },
          { label: 'Página interna', href: '/sobre/' },
        ],
      },
    ],
  };
});

import SiteFooter from '../../src/components/SiteFooter.astro';

const reactRenderer = {
  name: 'react',
  clientEntrypoint: undefined,
  serverEntrypoint: undefined,
  ssr: reactServerRenderer,
} as unknown as SSRLoadedRenderer;

/** Extrai a tag `<a>` que aponta para `href`. */
function anchorFor(html: string, href: string): string {
  const match = html.match(new RegExp(`<a\\s[^>]*href="${href}"[^>]*>`));
  expect(match, `link não renderizado para ${href}`).not.toBeNull();
  return match?.[0] ?? '';
}

describe('rodapé — rel dos links externos da estrutura (W3)', () => {
  let html: string;

  beforeAll(async () => {
    const container = await AstroContainer.create({
      renderers: [reactRenderer],
      astroConfig: { compressHTML: true },
    });
    html = await container.renderToString(SiteFooter);
  });

  it('o link externo sai com rel="noopener noreferrer"', () => {
    expect(anchorFor(html, 'https://example.org/parceiro')).toContain(
      'rel="noopener noreferrer"',
    );
  });

  it('o link interno não ganha rel', () => {
    expect(anchorFor(html, '/sobre/')).not.toContain('rel=');
  });
});
