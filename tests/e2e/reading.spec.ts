import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const STUDY_URL = '/estudo/o-capital-a-mercadoria/';

async function blockingViolations(page: Page) {
  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

test.describe('Página de Leitura Longa (#5)', () => {
  test('entrega prosa 100% em HTML estático (zero astro-island no corpo) com medida <= 680px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL);

    const prose = page.locator('#texto-estudo .reading-prose');
    await expect(prose).toBeVisible();
    await expect(prose.locator('astro-island')).toHaveCount(0);

    const box = await prose.boundingBox();
    expect(box?.width ?? 9999).toBeLessThanOrEqual(681);

    const fontSize = await prose.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(19);
    expect(fontSize).toBeLessThanOrEqual(22);
  });

  test('Régua Cronológica exibe progresso e atualiza ao rolar o texto', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL);

    const bar = page.getByRole('progressbar', { name: 'Progresso de leitura' });
    await expect(bar).toBeVisible();
    const initial = Number(await bar.getAttribute('aria-valuenow'));

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(250);

    const after = Number(await bar.getAttribute('aria-valuenow'));
    expect(after).toBeGreaterThan(initial);
    expect(after).toBeGreaterThanOrEqual(90);
  });

  test('Minimapa abre o Sumário ao teclar T e fecha com Escape', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    await expect(page.getByTestId('section-minimap')).toBeVisible();
    await page.keyboard.press('t');
    const toc = page.getByRole('navigation', { name: 'Sumário do texto' });
    await expect(toc).toBeVisible();
    await expect(toc.getByRole('link', { name: 'O duplo caráter do trabalho' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(toc).not.toBeVisible();
  });

  test('elementos clicáveis (# de subtítulos, ações e minimapa) possuem tooltips explicativos', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL);

    const anchors = page.locator('#texto-estudo .heading-anchor');
    const count = await anchors.count();
    expect(count).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < count; i++) {
      await expect(anchors.nth(i)).toHaveAttribute('data-tooltip', /Copiar link/i);
    }

    await expect(page.getByRole('button', { name: /Copiar citação/i })).toHaveAttribute(
      'data-tooltip',
      /ABNT/i,
    );
    await expect(page.getByRole('button', { name: /Imprimir apostila/i })).toHaveAttribute(
      'data-tooltip',
      /apostila/i,
    );
    await expect(page.getByTestId('section-minimap').getByRole('button')).toHaveAttribute(
      'data-tooltip',
      /sumário/i,
    );
  });

  test('clicar na referência [1] abre popup e o link interno desliza para a nota abaixo da régua', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    await page.locator('#ref-1 a').click();
    const popover = page.getByTestId('reading-popover');
    await expect(popover).toBeVisible();
    await expect(popover).toContainText('Seção II do Livro I');

    await popover.getByRole('link', { name: /Ir para a nota no rodapé/i }).click();

    const rulerBottom = await page
      .locator('[data-chrono-ruler]')
      .evaluate((el) => el.getBoundingClientRect().bottom);

    await expect
      .poll(() => page.locator('#nota-1').evaluate((el) => el.getBoundingClientRect().top))
      .toBeLessThanOrEqual(rulerBottom + 160);

    const noteTop = await page.locator('#nota-1').evaluate((el) => el.getBoundingClientRect().top);
    expect(noteTop).toBeGreaterThanOrEqual(rulerBottom);
  });

  test('Modo Impressão (@media print) oculta chrome/menus e preserva prosa e créditos MIA', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL);
    await page.emulateMedia({ media: 'print' });

    await expect(page.locator('header[data-site-header]')).toBeHidden();
    await expect(page.locator('[data-chrono-ruler]')).toBeHidden();
    await expect(page.getByTestId('section-minimap')).toBeHidden();
    await expect(page.locator('#texto-estudo .reading-prose')).toBeVisible();
    await expect(page.locator('.provenance-block')).toBeVisible();
  });

  test('mobile 375px: leitura limpa sem overflow horizontal e Sumário acessível pelo botão', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(STUDY_URL);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    await page.getByTestId('mobile-reading-bar').getByRole('button', { name: 'Sumário' }).click();
    await expect(page.getByRole('navigation', { name: 'Sumário do texto' })).toBeVisible();
  });

  for (const theme of ['papel', 'dark', 'sepia'] as const) {
    test(`tema ${theme}: zero violações críticas/sérias de acessibilidade`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(STUDY_URL);
      await page.evaluate((t) => window.localStorage.setItem('estudemarxismo:theme', t), theme);
      await page.reload();
      await expect(page.locator('#texto-estudo')).toBeVisible();
      expect(await blockingViolations(page)).toEqual([]);
    });
  }
});
