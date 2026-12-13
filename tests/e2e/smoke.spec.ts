import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('home renders cleanly with zero critical/serious a11y violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Estude Marxismo' })).toBeVisible();
  await expect(page.getByRole('status')).toBeVisible();

  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  expect(blocking).toEqual([]);
});
