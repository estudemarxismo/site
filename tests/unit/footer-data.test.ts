// @vitest-environment node
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import type { SSRLoadedRenderer } from 'astro';
import { createElement } from 'react';
import reactServerRenderer from '@astrojs/react/server.js';
import { FOOTER_GROUPS, FOOTER_LICENSE_LINKS, FOOTER_TEXTS } from '../../src/data/footer';
import { isExternalHref, isInternalRoute } from '../../src/lib/site-routes';

/**
 * Paridade e integridade do rodapé estruturado (issue #13 / Fase 3.2).
 *
 * O rodapé passou a consumir `src/data/footer.ts` (gerado pelo CMS). Estes testes
 * travam (a) a integridade dos links de cada coluna, (b) os textos obrigatórios e
 * (c) o HTML renderizado — normalizado apenas para o ano corrente e a versão do
 * app, que variam por build — como gate de paridade visual da refatoração.
 */

vi.mock('../../src/components/islands/InstallPwaButton', () => ({
  InstallPwaButton: () => createElement('span', { 'data-testid': 'pwa-stub' }),
}));

import SiteFooter from '../../src/components/SiteFooter.astro';

const reactRenderer = {
  name: 'react',
  clientEntrypoint: undefined,
  serverEntrypoint: undefined,
  ssr: reactServerRenderer,
} as unknown as SSRLoadedRenderer;

/** Normaliza o que varia por build: ano do copyright e a versão exibida. */
function normalizeHtml(html: string): string {
  return html
    .replace(/© \d{4} /, '© YEAR ')
    .replace(/(data-testid="footer-version-(?:link|text)"[\s\S]*?>)([^<]*)(<)/, '$1VERSION$3');
}

describe('rodapé estruturado — integridade dos links (#13)', () => {
  it('tem as colunas vigentes do portal, nesta ordem', () => {
    expect(FOOTER_GROUPS.map((group) => group.title)).toEqual(['Estudar', 'Projeto']);
    for (const group of FOOTER_GROUPS) {
      expect(group.links.length).toBeGreaterThan(0);
    }
  });

  it('todo link de coluna resolve para uma rota do portal (ou é externo explícito)', () => {
    for (const group of FOOTER_GROUPS) {
      for (const link of group.links) {
        expect(link.label.trim().length, `rótulo vazio em ${link.href}`).toBeGreaterThan(0);
        if (isExternalHref(link.href)) continue;
        const check = isInternalRoute(link.href);
        expect(check.valid, `${link.label} → ${link.href}: ${check.reason ?? ''}`).toBe(true);
      }
    }
  });

  it('não repete hrefs dentro de uma coluna', () => {
    for (const group of FOOTER_GROUPS) {
      const hrefs = group.links.map((link) => link.href);
      expect(new Set(hrefs).size, `hrefs duplicados em ${group.title}`).toBe(hrefs.length);
    }
  });

  it('o Feed RSS continua sendo um link do rodapé', () => {
    const hrefs = FOOTER_GROUPS.flatMap((group) => group.links.map((link) => link.href));
    expect(hrefs).toContain('/rss.xml');
  });
});

describe('rodapé estruturado — textos e licença (#13)', () => {
  it('nenhum texto institucional/licença/aviso está vazio', () => {
    for (const [key, value] of Object.entries(FOOTER_TEXTS)) {
      expect(value.trim().length, `texto vazio: ${key}`).toBeGreaterThan(0);
    }
  });

  it('os destinos de licença continuam externos e em https', () => {
    expect(FOOTER_LICENSE_LINKS.archive).toMatch(/^https:\/\/www\.marxists\.org\/$/);
    expect(FOOTER_LICENSE_LINKS.license).toMatch(/^https:\/\/creativecommons\.org\//);
  });
});

describe('rodapé estruturado — paridade visual do HTML (#13)', () => {
  let normalized: string;

  beforeAll(async () => {
    const container = await AstroContainer.create({
      renderers: [reactRenderer],
      astroConfig: { compressHTML: true },
    });
    normalized = normalizeHtml(await container.renderToString(SiteFooter));
  });

  it('renderiza as colunas, links e o aviso de privacidade', () => {
    for (const group of FOOTER_GROUPS) {
      expect(normalized).toContain(`aria-label="${group.title}"`);
      for (const link of group.links) {
        expect(normalized).toContain(`href="${link.href}"`);
        expect(normalized).toContain(link.label);
      }
    }
    expect(normalized).toContain(FOOTER_TEXTS.institutional);
    expect(normalized).toContain(FOOTER_TEXTS.privacyNotice);
    expect(normalized).toContain(FOOTER_TEXTS.contributeLabel);
    expect(normalized).toContain('data-testid="footer-rss-link"');
    expect(normalized).toContain('data-testid="footer-contribute-link"');
  });

  it('mantém a estrutura da barra inferior (copyright + licença com espaços explícitos)', () => {
    expect(normalized).toMatch(/© YEAR Estude Marxismo\. Textos curados a partir do\s+<a\s/);
    expect(normalized).toMatch(
      /Marxists Internet Archive<\/a>\s+sob licença\s+<a\s[^>]*>\s*CC BY-SA 4\.0/,
    );
    expect(normalized).toMatch(/<div class="[^"]*lg:grid-cols-3[^"]*"/);
  });

  it('o botão de PWA acompanha o último grupo (Projeto)', () => {
    const lastNav = normalized.lastIndexOf('data-testid="pwa-stub"');
    const projetoNav = normalized.indexOf('aria-label="Projeto"');
    expect(projetoNav).toBeGreaterThan(-1);
    expect(lastNav).toBeGreaterThan(projetoNav);
  });
});
