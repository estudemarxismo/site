import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function blockingViolations(page: Page) {
  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

test.describe('Home — Acordeão Espacial', () => {
  test('abre outra seção e anima sem overflow horizontal (desktop)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const acc = page.getByTestId('atlas-accordion');
    await expect(acc.getByRole('button', { expanded: true })).toHaveCount(1);
    await acc.getByRole('button', { name: /Materialismo Histórico/ }).click();
    await expect(acc.getByRole('button', { name: /Materialismo Histórico/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(page.getByRole('link', { name: 'Modo de Produção' })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test('mobile 375px: barras >= 44px, sem overflow, abre verticalmente', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const buttons = page.getByTestId('atlas-accordion').getByRole('button');
    await expect(buttons).toHaveCount(6);
    for (let i = 0; i < 6; i++) {
      const box = await buttons.nth(i).boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
    await buttons.nth(5).click();
    await expect(buttons.nth(5)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('link', { name: 'Colonialismo' })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test('navegação por teclado entre seções', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const first = page.getByRole('button', { name: /Materialismo Histórico/ });
    await first.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('button', { name: /Economia Política/ })).toBeFocused();
  });

  for (const theme of ['papel', 'dark', 'sepia'] as const) {
    test(`tema ${theme}: zero violações críticas/sérias de acessibilidade`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/');
      await page.evaluate((t) => window.localStorage.setItem('estudemarxismo:theme', t), theme);
      await page.reload();
      await expect(page.getByTestId('atlas-accordion')).toBeVisible();
      await page.waitForTimeout(700);
      expect(await blockingViolations(page)).toEqual([]);
    });
  }

  test('seletor de tema do cabeçalho troca e persiste o tema', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('radio', { name: 'Arquivo' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
  });

  test('respeita prefers-reduced-motion (sem transições perceptíveis)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /Teoria Crítica/ }).click();
    await expect(page.getByRole('link', { name: 'Hegemonia' })).toBeVisible({ timeout: 500 });
  });
});
