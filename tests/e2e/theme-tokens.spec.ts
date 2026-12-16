import { test, expect, type Page } from '@playwright/test';

/**
 * Fase 5.2 — Issue #36: o token de tema canônico é `dark` (não `escuro`).
 *
 * Garante, nas 8 rotas principais, que:
 *  1. uma preferência legada (`escuro`) no localStorage é migrada silenciosamente
 *     para `dark`, aplicando `data-theme="dark"` no `<html>` (sem flash de tema);
 *  2. a alternância pelo controle de tema persiste o token canônico.
 */
const MAIN_ROUTES = [
  '/',
  '/estudo/o-capital-a-mercadoria/',
  '/analises/',
  '/glossario/',
  '/linha-do-tempo/',
  '/mapa-do-conhecimento/',
  '/trilhas/',
  '/privacidade/',
] as const;

const THEME_STORAGE_KEY = 'estudemarxismo:theme';
const CANONICAL_DARK = 'dark';

function storedTheme(page: Page): Promise<string | null> {
  return page.evaluate((key) => window.localStorage.getItem(key), THEME_STORAGE_KEY);
}

test.describe('Fase 5.2 — Token de tema canônico `dark` nas rotas principais', () => {
  test('migra a preferência legada `escuro` → `dark` e aplica data-theme em cada rota', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of MAIN_ROUTES) {
      await page.addInitScript((key) => {
        window.localStorage.setItem(key, 'escuro');
      }, THEME_STORAGE_KEY);

      await page.goto(route, { waitUntil: 'networkidle' });

      const html = page.locator('html');
      await expect(html, `data-theme normalizado em ${route}`).toHaveAttribute(
        'data-theme',
        CANONICAL_DARK,
      );
      await expect(html, `classe .dark aplicada em ${route}`).toHaveClass(/dark/);
      expect(await storedTheme(page), `Valor persistido migrado em ${route}`).toBe(CANONICAL_DARK);
    }
  });

  test('alternância pelo controle de tema persiste o token canônico em cada rota', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of MAIN_ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' });

      await page.locator('header[data-site-header]').getByRole('radio', { name: 'Arquivo' }).click();

      const html = page.locator('html');
      await expect(html, `data-theme após alternar em ${route}`).toHaveAttribute(
        'data-theme',
        CANONICAL_DARK,
      );
      await expect(html, `classe .dark após alternar em ${route}`).toHaveClass(/dark/);
      expect(await storedTheme(page), `Valor persistido após alternar em ${route}`).toBe(
        CANONICAL_DARK,
      );
    }
  });
});
