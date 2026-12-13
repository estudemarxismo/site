import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const STUDY_URL = '/estudo/o-capital-a-mercadoria/';

async function blockingViolations(page: Page) {
  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

test.describe('View Transitions & Responsividade Multi-Viewport (#9)', () => {
  test('navegação Home → Leitura → Home preserva tema Sépia/fonte e limpa focus-mode no swap', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    // Escolhe tema Sépia na Home e confirma que não aplica filter: sepia(100%) do Tailwind no <html>
    await page.getByRole('radio', { name: 'Sépia' }).click();
    await expect(page.locator('html')).toHaveClass(/sepia/);
    const htmlFilter = await page.evaluate(() => getComputedStyle(document.documentElement).filter);
    expect(htmlFilter).toBe('none');

    await page.getByRole('button', { name: /Economia Política/ }).click();
    await page.getByRole('link', { name: /O Capital, Livro I/ }).click();

    await expect(page).toHaveURL(/\/estudo\/o-capital-a-mercadoria\/?$/);
    await expect(page.locator('html')).toHaveClass(/sepia/);
    await expect(page.getByTestId('focus-toolbar')).toBeVisible();
    await page.waitForLoadState('networkidle');

    // Ativa Modo Foco na leitura e navega de volta para Início
    await page.getByTestId('focus-toolbar').getByRole('button', { name: /Foco/ }).click();
    await expect(page.locator('html')).toHaveClass(/focus-mode/);

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveClass(/sepia/);
    await expect(page.locator('html')).not.toHaveClass(/focus-mode/);
  });

  test('barra inferior mobile (Sumário · Glossário · Tema · Foco) abre Glossário em Bottom Sheet nos 3 temas', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    const bar = page.getByTestId('mobile-reading-bar');
    await expect(bar).toBeVisible();

    // Abre Glossário pelo botão da barra mobile
    await bar.getByRole('button', { name: 'Glossário' }).click();
    const sheet = page.getByTestId('glossary-index-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText('Valor de uso');
    await expect(sheet).toContainText('Mais-valia');
    expect(await blockingViolations(page)).toEqual([]);

    // Fecha com botão X
    await sheet.getByRole('button', { name: 'Fechar glossário' }).click();
    await expect(sheet).not.toBeVisible();

    // Cicla temas pela barra mobile (Papel -> Arquivo -> Sépia)
    await bar.getByRole('button', { name: 'Papel' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await bar.getByRole('button', { name: 'Arquivo' }).click();
    await expect(page.locator('html')).toHaveClass(/sepia/);

    // Menu mobile fecha ao clicar fora na página
    const menu = page.locator('details[data-mobile-menu]');
    await menu.locator('summary').click();
    await expect(menu).toHaveAttribute('open', '');
    await page.mouse.click(20, 400);
    await expect(menu).not.toHaveAttribute('open', '');
  });

  test('menu em 1024px e 1280px mantém todos os links em uma única linha sem quebra', async ({
    page,
  }) => {
    for (const width of [1024, 1280] as const) {
      await page.setViewportSize({ width, height: 874 });
      await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

      const links = page.locator('header[data-site-header] nav[aria-label="Principal"] a');
      const count = await links.count();
      expect(count).toBe(5);
      for (let i = 0; i < count; i++) {
        const box = (await links.nth(i).boundingBox())!;
        expect(box.height).toBeLessThanOrEqual(36);
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    }
  });

  for (const width of [375, 768, 1024, 1440] as const) {
    test(`viewport ${width}px: zero overflow horizontal na Home e na Página de Leitura`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });

      for (const route of ['/', STUDY_URL]) {
        await page.goto(route, { waitUntil: 'networkidle' });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow, `overflow em ${route} @ ${width}px`).toBe(false);
      }
    });
  }
});
