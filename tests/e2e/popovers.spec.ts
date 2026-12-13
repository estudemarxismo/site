import { test, expect } from '@playwright/test';

const STUDY_URL = '/estudo/o-capital-a-mercadoria/';

test.describe('Glossário Crítico (?) e Notas de Rodapé Popup (#7)', () => {
  test('clicar no ? de termo do glossário e de palavra incomum abre balão e fecha com Esc', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    // Termo do glossário (mais-valia) — valida que o balão abre PRÓXIMO ao botão clicado
    const maisValiaBtn = page.locator('[data-glossary-id="mais-valia"]');
    await maisValiaBtn.click();
    const popover = page.getByTestId('reading-popover');
    await expect(popover).toBeVisible();
    await expect(popover).toContainText('Mais-valia');
    await expect(popover.getByRole('link', { name: /Ver verbete/i })).toBeVisible();

    const triggerBox = (await maisValiaBtn.boundingBox())!;
    const popBox = (await popover.boundingBox())!;
    expect(Math.abs(popBox.y + popBox.height - triggerBox.y)).toBeLessThan(260);
    expect(popBox.x).toBeGreaterThan(100);

    await page.keyboard.press('Escape');
    await expect(popover).not.toBeVisible();

    // Palavra incomum com definição pontual inline (fantasmagórica)
    const inlineBtn = page.locator('[data-glossary-trigger][data-glossary-id=""]').first();
    await inlineBtn.click();
    await expect(popover).toBeVisible();
    await expect(popover).toContainText(/ilusório/i);
  });

  test('termos repetidos no texto não geram colisão de IDs no DOM', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    const duplicateIds = await page.evaluate(() => {
      const seen = new Set<string>();
      const dupes: string[] = [];
      document.querySelectorAll('[id]').forEach((el) => {
        if (seen.has(el.id)) dupes.push(el.id);
        seen.add(el.id);
      });
      return dupes;
    });
    expect(duplicateIds).toEqual([]);
  });

  test('mobile 375px: abre definição em bottom sheet acessível sem overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    await page.locator('[data-glossary-id="valor-de-uso"]').first().click();
    const sheet = page.getByTestId('reading-popover');
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveAttribute('aria-modal', 'true');

    const box = (await sheet.boundingBox())!;
    expect(Math.round(box.x)).toBe(0);
    expect(box.y + box.height).toBeGreaterThanOrEqual(800);
    expect(Math.round(box.width)).toBe(375);

    const sheetOverflow = await sheet.evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(sheetOverflow).toBe(false);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test('mobile 375px: clicar em "Ir para a nota no rodapé" fecha o sheet e desliza até a nota', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    await page.locator('#ref-1 a').click();
    const sheet = page.getByTestId('reading-popover');
    await expect(sheet).toBeVisible();

    // Aguarda fim da animação de entrada (240ms) e garante que pointerdown NÃO fecha o sheet antes do click
    await page.waitForTimeout(300);
    const link = sheet.getByRole('link', { name: /Ir para a nota no rodapé/i });
    const linkBox = (await link.boundingBox())!;
    await page.mouse.move(linkBox.x + linkBox.width / 2, linkBox.y + linkBox.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(120);
    await expect(sheet).toBeVisible();
    await page.mouse.up();

    await expect(sheet).not.toBeVisible();

    const rulerBottom = await page
      .locator('[data-chrono-ruler]')
      .evaluate((el) => el.getBoundingClientRect().bottom);

    await expect
      .poll(() => page.locator('#nota-1').evaluate((el) => el.getBoundingClientRect().top))
      .toBeLessThanOrEqual(rulerBottom + 200);

    const noteTop = await page.locator('#nota-1').evaluate((el) => el.getBoundingClientRect().top);
    expect(noteTop).toBeGreaterThanOrEqual(rulerBottom);
  });
});
