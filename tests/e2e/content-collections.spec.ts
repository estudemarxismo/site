import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function blockingViolations(page: Page) {
  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

test.describe('Content Collections, Backlinks & Índices Multi-Eixo (#10)', () => {
  test('página MDX /estudo/o-capital-a-mercadoria/ exibe pré-requisitos, conceitos-chave, backlinks e créditos MIA', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/estudo/o-capital-a-mercadoria/', { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'O Capital, Livro I — Capítulo I: A Mercadoria',
    );

    const backlinks = page.getByTestId('backlinks-section');
    await expect(backlinks).toBeVisible();
    await expect(backlinks).toContainText('Mencionado em / Conectado a');
    await expect(backlinks.getByRole('link', { name: /Guia para O Capital/i })).toBeVisible();

    await expect(page.locator('.provenance-block')).toContainText('Transcrição MIA');
    await expect(page.locator('.provenance-block')).toContainText('CC BY-SA 4.0');
  });

  test('novos textos MDX e análises renderizam corretamente sem erros de console', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    for (const route of [
      '/estudo/manifesto-do-partido-comunista/',
      '/estudo/salario-preco-e-lucro/',
      '/analises/como-ler-o-capital/',
    ]) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('#texto-estudo .reading-prose')).toBeVisible();
      await expect(page.getByTestId('backlinks-section')).toBeVisible();
    }

    expect(errors).toEqual([]);
  });

  for (const route of [
    { url: '/textos/', heading: /Acervo de Textos/i, expectedText: /O Capital/i },
    { url: '/textos/autores/', heading: /Textos por Autor/i, expectedText: /Karl Marx/i },
    { url: '/textos/temas/', heading: /Textos por Tema/i, expectedText: /Economia Política/i },
    {
      url: '/textos/periodos/',
      heading: /Textos por Período Histórico/i,
      expectedText: /1840–1869/i,
    },
    { url: '/trilhas/', heading: /Trilhas de Estudo/i, expectedText: /Primeiros Passos/i },
    { url: '/glossario/', heading: /Glossário Crítico/i, expectedText: /Mais-valia/i },
  ]) {
    test(`índice ${route.url}: renderiza conteúdo, sem overflow mobile (375px) e 0 violações axe`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route.url, { waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { level: 1 })).toContainText(route.heading);
      await expect(page.locator('main')).toContainText(route.expectedText);
      expect(await blockingViolations(page)).toEqual([]);

      await page.setViewportSize({ width: 375, height: 812 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    });
  }

  test('alias /cursos/ redireciona para /trilhas/', async ({ page }) => {
    await page.goto('/cursos/', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/trilhas\/?$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Trilhas de Estudo');
  });

  test('glossário exibe backlinks automáticos clicáveis para os textos do acervo', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/glossario/', { waitUntil: 'networkidle' });

    const mercadoria = page.locator('#mercadoria');
    await expect(mercadoria).toBeVisible();
    const backlinks = mercadoria.getByTestId('glossary-backlinks');
    await expect(backlinks).toContainText('Mencionado em');
    await expect(
      backlinks.getByRole('link', { name: /O Capital, Livro I — Capítulo I/i }),
    ).toBeVisible();
  });
});
