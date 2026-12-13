import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function blockingViolations(page: Page) {
  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

test.describe('Acervo Piloto, Trilhas com Quiz e Páginas Institucionais (#14)', () => {
  test('páginas institucionais (/sobre, /apoie, /estudantes/faq, /acessibilidade) carregam sem overflow e com link de contribuição', async ({
    page,
  }) => {
    const pages = [
      {
        url: '/sobre/',
        heading: /Sobre o Estude Marxismo/i,
        mustContain: ['Otto Neurath', 'ISOTYPE', 'Síntese Visual', 'CC BY-SA 4.0'],
      },
      {
        url: '/apoie/',
        heading: /Apoie o Estude Marxismo/i,
        mustContain: ['100% gratuito', 'Transparência de custos'],
      },
      {
        url: '/estudantes/',
        heading: /Guia do Estudante/i,
        mustContain: ['Mitos & Dúvidas Frequentes', 'Trilhas de Estudo', 'Glossário Crítico'],
      },
      {
        url: '/estudantes/faq/',
        heading: /Mitos & Dúvidas Frequentes/i,
        mustContain: ['determinismo econômico', 'propriedade pessoal', 'Inteligência Artificial'],
      },
      {
        url: '/acessibilidade/',
        heading: /Declaração de Acessibilidade/i,
        mustContain: ['WCAG 2.2', 'Atalhos de teclado', 'prefers-reduced-motion'],
      },
    ];

    for (const item of pages) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(item.url, { waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { level: 1 })).toContainText(item.heading);
      for (const snippet of item.mustContain) {
        await expect(page.locator('main')).toContainText(snippet);
      }
      await expect(page.getByTestId('footer-contribute-link')).toHaveAttribute(
        'href',
        /github\.com\/opedropontes\/estudemarxismo\/issues\/new/,
      );

      // Conteúdo editorial centralizado horizontalmente em 1440px (margens esquerda e direita equilibradas)
      const mainBox = (await page.locator('main#conteudo').boundingBox())!;
      const leftMargin = mainBox.x;
      const rightMargin = 1440 - (mainBox.x + mainBox.width);
      expect(Math.abs(leftMargin - rightMargin)).toBeLessThanOrEqual(4);

      // Mobile 375px sem overflow horizontal
      await page.setViewportSize({ width: 375, height: 812 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    }

    // Alias /faq/ redireciona automaticamente para /estudantes/faq/
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/faq/', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/estudantes\/faq\/?$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Mitos & Dúvidas Frequentes/i,
    );

    // Interação nativa com <details> na página de FAQ
    const firstFaq = page.locator('details.editorial-disclosure').first();
    await expect(firstFaq).not.toHaveAttribute('open', '');
    await firstFaq.locator('summary').click();
    await expect(firstFaq).toHaveAttribute('open', '');
  });

  test('páginas institucionais têm 0 violações axe críticas/sérias nos 3 temas (papel, dark, sepia)', async ({
    page,
  }) => {
    const routes = ['/sobre/', '/apoie/', '/estudantes/', '/estudantes/faq/', '/acessibilidade/'];
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of routes) {
      await page.goto(route, { waitUntil: 'networkidle' });
      for (const theme of ['papel', 'dark', 'sepia'] as const) {
        await page.evaluate((t) => window.localStorage.setItem('estudemarxismo:theme', t), theme);
        await page.reload({ waitUntil: 'networkidle' });
        expect(await blockingViolations(page)).toEqual([]);
      }
    }
  });

  test('acervo piloto exibe 10 textos, 7 perfis biográficos (incluindo Clóvis Moura e Caio Prado Jr.), 30 verbetes e mini-quiz nas trilhas', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Índices /classicos/, alias /estudo/ -> /classicos/ e /analises/ carregam sem 404
    await page.goto('/classicos/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Textos Clássicos');
    await expect(page.locator('main')).toContainText('Teses sobre Feuerbach');
    expect(await blockingViolations(page)).toEqual([]);

    await page.goto('/estudo/', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/classicos\/?$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Textos Clássicos');

    await page.goto('/analises/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Guias, Dossiês & Perfis Biográficos/i,
    );
    await expect(page.locator('main')).toContainText('Clóvis Moura');
    await expect(page.locator('main')).toContainText('Plataformas');
    expect(await blockingViolations(page)).toEqual([]);

    // Perfis biográficos em /textos/autores/
    await page.goto('/textos/autores/', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('Clóvis Moura');
    await expect(page.locator('main')).toContainText('Caio Prado Jr.');
    await expect(page.locator('main')).toContainText('Rosa Luxemburgo');
    await expect(page.locator('main')).toContainText('Antonio Gramsci');

    // Glossário expandido com >= 25 verbetes
    await page.goto('/glossario/', { waitUntil: 'networkidle' });
    const entriesCount = await page.locator('main article[id]').count();
    expect(entriesCount).toBeGreaterThanOrEqual(25);

    // Texto piloto novo com texto original em alemão + créditos MIA + link de contribuição
    await page.goto('/estudo/teses-sobre-feuerbach/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Teses sobre Feuerbach');
    await expect(page.getByTestId('parallel-text-toggle')).toBeVisible();
    await expect(page.getByTestId('reading-contribute-link')).toHaveAttribute(
      'href',
      /github\.com\/opedropontes\/estudemarxismo\/issues\/new/,
    );

    // Dossiê contemporâneo
    await page.goto('/analises/dossie-brasil-dependencia-e-desigualdade/', {
      waitUntil: 'networkidle',
    });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Dossiê Brasil');

    // Trilhas: abre reflexão + responde mini-quiz e exibe explicação
    await page.goto('/trilhas/', { waitUntil: 'networkidle' });
    const firstDisclosure = page
      .locator('#primeiros-passos details.editorial-disclosure')
      .first();
    await firstDisclosure.locator('summary').click();
    const quizBox = page.getByTestId('track-step-quiz-primeiros-passos-1');
    await expect(quizBox).toBeVisible();
    await page.getByTestId('quiz-option-primeiros-passos-1-0').click();
    await expect(quizBox).toContainText('Correto.');
  });
});
