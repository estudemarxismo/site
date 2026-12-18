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
  await expect(page.getByRole('navigation', { name: 'Principal', exact: true })).toBeVisible();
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

test('maintenance page renders cleanly with noindex and zero critical/serious a11y violations', async ({
  page,
}) => {
  // A página consulta o flag público do CMS para devolver visitantes à raiz quando o
  // site já voltou. Mockamos `enabled: true` para o teste medir a tela de manutenção
  // de forma determinística (sem depender da API real nem da rede do runner).
  await page.route('**/api/maintenance/state', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ enabled: true, configured: true }),
    }),
  );

  await page.goto('/manutencao');
  await expect(page.getByRole('heading', { name: 'Estamos organizando o acervo' })).toBeVisible();
  const robots = await page.locator('meta[name="robots"]').getAttribute('content');
  expect(robots).toBe('noindex, nofollow');

  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  expect(blocking).toEqual([]);
});

test('404 page renders editorial fallback with link back to home', async ({ page }) => {
  await page.goto('/404');
  await expect(
    page.getByRole('heading', { name: 'Este conteúdo não foi encontrado no nosso acervo' }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /Voltar ao Início/i })).toHaveAttribute('href', '/');
});
