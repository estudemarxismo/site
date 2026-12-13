import { test, expect } from '@playwright/test';

const STUDY_URL = '/estudo/o-capital-a-mercadoria/';

test.describe('Botão Voltar ao Topo', () => {
  test('permanece oculto no topo, aparece ao descer a rolagem e retorna ao topo ao clicar', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    const btn = page.getByTestId('back-to-top');
    await expect(btn).toHaveAttribute('data-visible', 'false');
    await expect(btn).toHaveAttribute('aria-hidden', 'true');
    await expect(btn).toHaveAttribute('data-tooltip', 'Voltar ao topo');

    await page.evaluate(() => window.scrollTo(0, 700));
    await expect(btn).toHaveAttribute('data-visible', 'true');
    await expect(btn).toBeVisible();

    await btn.click();
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(0);
    await expect(btn).toHaveAttribute('data-visible', 'false');
  });

  test('funciona também nos índices longos (/glossario/) e fica oculto na impressão', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/glossario/', { waitUntil: 'networkidle' });

    const btn = page.getByTestId('back-to-top');
    await expect(btn).toHaveAttribute('data-visible', 'false');

    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(btn).toHaveAttribute('data-visible', 'true');
    await expect(btn).toBeVisible();

    await page.emulateMedia({ media: 'print' });
    await expect(btn).toBeHidden();
  });

  test('mobile 375px: posiciona-se acima da barra inferior mobile e do botão de restaurar barra sem sobreposição', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    await page.evaluate(() => window.scrollTo(0, 700));
    const btn = page.getByTestId('back-to-top');
    const mobileBar = page.getByTestId('mobile-reading-bar');
    await expect(btn).toBeVisible();
    await expect(mobileBar).toBeVisible();

    const btnBox = (await btn.boundingBox())!;
    const barBox = (await mobileBar.boundingBox())!;
    expect(btnBox.y + btnBox.height).toBeLessThanOrEqual(barBox.y - 4);

    // Ocultar barra mobile: botão de restaurar aparece no canto inferior direito e o Voltar ao topo fica acima dele
    await mobileBar.getByRole('button', { name: 'Ocultar barra mobile' }).click();
    const restoreBtn = page.getByTestId('restore-focus-toolbar');
    await expect(restoreBtn).toBeVisible();

    const btnBoxAfter = (await btn.boundingBox())!;
    const restoreBox = (await restoreBtn.boundingBox())!;
    expect(btnBoxAfter.y + btnBoxAfter.height).toBeLessThanOrEqual(restoreBox.y - 4);
  });
});
