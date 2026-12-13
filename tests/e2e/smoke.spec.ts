import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('home renders cleanly with zero 404 fonts and zero critical/serious a11y violations', async ({
  page,
}) => {
  const failedFontRequests: string[] = [];
  page.on('response', (res) => {
    if (res.url().includes('/fonts/') && res.status() >= 400) {
      failedFontRequests.push(`${res.status()} ${res.url()}`);
    }
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Estude Marxismo' })).toBeVisible();
  await expect(page.getByRole('status')).toBeVisible();
  expect(failedFontRequests).toEqual([]);

  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  expect(blocking).toEqual([]);
});

test('persists sepia theme across reload without FOUC', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    window.localStorage.setItem('estudemarxismo:theme', 'sepia');
  });
  await page.reload();
  const hasSepia = await page.evaluate(() => document.documentElement.classList.contains('sepia'));
  expect(hasSepia).toBe(true);
});
