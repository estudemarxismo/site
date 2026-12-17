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

/**
 * Decisão do dono (17/12/2026, verbatim): "o tema visual padrão deve ser o Papel
 * e não o Arquivo". Simulamos um **SO escuro** (`colorScheme: 'dark'`) e provamos
 * que o site abre em Papel — a resolução inicial não consulta mais
 * `prefers-color-scheme`. A asserção em `domcontentloaded` é o proxy de "sem
 * flash": o script inline do `<head>` já rodou e nada de `.dark` foi pintado.
 */
test.describe('Tema padrão = Papel (decisão do dono, 17/12/2026)', () => {
  test.use({ colorScheme: 'dark' });

  test('sem preferência salva, abre em Papel mesmo com SO escuro, em cada rota', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of MAIN_ROUTES) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });

      const html = page.locator('html');
      await expect(html, `data-theme em ${route}`).toHaveAttribute('data-theme', 'papel');
      await expect(html, `classe .dark em ${route}`).not.toHaveClass(/dark/);
      await expect(html, `classe .sepia em ${route}`).not.toHaveClass(/sepia/);
      expect(await storedTheme(page), `localStorage intocado em ${route}`).toBeNull();
    }
  });

  test('preferência explícita `dark` salva continua vencendo o padrão', async ({ page }) => {
    await page.addInitScript((key) => {
      window.localStorage.setItem(key, 'dark');
    }, THEME_STORAGE_KEY);

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(html).toHaveClass(/dark/);
  });
});
