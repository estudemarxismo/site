import { test, expect } from '@playwright/test';

const STUDY_URL = '/estudo/o-capital-a-mercadoria/';

test.describe('Modo Foco, Lanterna e Controle Tipográfico (#6)', () => {
  test('atalho F ativa Modo Foco recolhendo cabeçalho suavemente e Escape sai', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    await page.keyboard.press('f');
    await expect(page.locator('html')).toHaveClass(/focus-mode/);
    await page.waitForTimeout(350);

    const headerOpacity = await page
      .locator('header[data-site-header]')
      .evaluate((el) => parseFloat(getComputedStyle(el).opacity));
    expect(headerOpacity).toBe(0);

    await page.keyboard.press('Escape');
    await expect(page.locator('html')).not.toHaveClass(/focus-mode/);
  });

  test('A+/A- e espaçamento alteram a prosa e persistem após recarregar', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    await page.getByRole('button', { name: /Aumentar tamanho da fonte/ }).click();
    await page.getByRole('button', { name: 'Alternar espaçamento entre linhas' }).click();

    await expect
      .poll(() =>
        page
          .locator('#texto-estudo .reading-prose')
          .evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
      )
      .toBe(23);

    await page.reload();
    const sizeAfter = await page
      .locator('#texto-estudo .reading-prose')
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(sizeAfter).toBe(23);
  });

  test('troca de tema na barra flutuante sincroniza com o cabeçalho e persiste', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    await page.getByRole('radio', { name: 'Tema Sépia' }).click();
    await expect(page.locator('html')).toHaveClass(/sepia/);
    await expect(
      page.locator('header[data-site-header]').getByRole('radio', { name: 'Sépia' }),
    ).toHaveAttribute('aria-checked', 'true');

    await page.reload();
    await expect(page.locator('html')).toHaveClass(/sepia/);
  });

  test('Lanterna de Leitura ativa pela tecla L, suaviza vizinhos (0.45) e destaca o ativo (1)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    await page.keyboard.press('l');
    await expect(page.locator('html')).toHaveClass(/focus-lantern-active/);
    await page.waitForTimeout(300);

    const opacities = await page.locator('#texto-estudo .reading-prose > p').evaluateAll((els) =>
      els.map((el) => ({
        focused: el.classList.contains('is-focused-block'),
        opacity: parseFloat(getComputedStyle(el).opacity),
      })),
    );
    expect(opacities.some((p) => p.focused && p.opacity === 1)).toBe(true);
    expect(opacities.some((p) => !p.focused && p.opacity < 0.6)).toBe(true);

    await page.keyboard.press('l');
    await expect(page.locator('html')).not.toHaveClass(/focus-lantern-active/);
  });

  test('barra flutuante pode ocultar ao rolar ou ficar sempre oculta (persistindo após recarregar)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    const toolbar = page.getByTestId('focus-toolbar');

    // Modo ocultar ao rolar
    await page.getByRole('button', { name: 'Ocultar barra durante a rolagem' }).click();
    await page.evaluate(() => window.scrollTo(0, 420));
    await expect(toolbar).toHaveAttribute('data-hidden', 'true');
    await page.evaluate(() => window.scrollTo(0, 260));
    await expect(toolbar).toHaveAttribute('data-hidden', 'false');

    // Modo ocultar sempre + persistência + restauração (botão fixo no canto inferior direito)
    await page.getByRole('button', { name: 'Ocultar barra sempre' }).click();
    await expect(toolbar).toHaveAttribute('data-hidden', 'true');
    const restore = page.getByTestId('restore-focus-toolbar');
    await expect(restore).toBeVisible();
    const pos = await restore.evaluate((el) => getComputedStyle(el).position);
    expect(pos).toBe('fixed');
    const box = (await restore.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(900);
    expect(box.x + box.width).toBeLessThanOrEqual(1440);

    await page.reload();
    await expect(page.getByTestId('focus-toolbar')).toHaveAttribute('data-hidden', 'true');
    await page.getByTestId('restore-focus-toolbar').click();
    await expect(page.getByTestId('focus-toolbar')).toHaveAttribute('data-hidden', 'false');
  });

  test('mobile 375px: barra inferior mobile cabe sem overflow horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    const mobileBar = page.getByTestId('mobile-reading-bar');
    await expect(mobileBar).toBeVisible();
    const box = await mobileBar.boundingBox();
    expect(box?.width ?? 999).toBeLessThanOrEqual(375);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });
});
