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
/**
 * Revisão de identidade de 17/12/2026 (decisão do dono, verbatim: fundo = "Opção 3
 * cinza-papel"; títulos = "Opção B" Archivo 900). Os tokens vivem SÓ no CSS do tema
 * claro — o JS de tema não conhece cor nenhuma — então esta é a trava de regressão
 * no navegador: fundo computado do Papel, família/peso do H1 e o negrito inline do
 * corpo. Também prova que Arquivo e Sépia não mudaram de fundo.
 */
const PAPER_BG = 'rgb(242, 242, 240)';
const PAPER_BG_ELEVATED = '#fafafa';
const PAPER_BG_SUBTLE = '#e9e9e5';
const PAPER_INK = '#191918';
const PAPER_INK_SECONDARY = '#585751';
const PAPER_ACCENT = '#9e1526';
const PAPER_ACCENT_HOVER = '#7a0f1c';
const DARK_BG = 'rgb(16, 15, 10)';
const SEPIA_BG = 'rgb(251, 245, 230)';
const ARQUIVO_ROUTE = '/analises/biografia-karl-marx/';

function readPaperTokens(page: Page): Promise<Record<string, string>> {
  return page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    const read = (name: string) => cs.getPropertyValue(name).trim();
    return {
      bg: read('--color-bg'),
      bgElevated: read('--color-bg-elevated'),
      bgSubtle: read('--color-bg-subtle'),
      ink: read('--color-ink'),
      inkSecondary: read('--color-ink-secondary'),
      inkMuted: read('--color-ink-muted'),
      accent: read('--color-accent'),
      accentHover: read('--color-accent-hover'),
      border: read('--color-border'),
      borderStrong: read('--color-border-strong'),
      htmlBg: getComputedStyle(document.documentElement).backgroundColor,
      bodyBg: getComputedStyle(document.body).backgroundColor,
    };
  });
}

test.describe('Identidade 17/12/2026 — Papel Cinza-Papel #f2f2f0 + títulos Archivo', () => {
  test('aplica os tokens do Cinza-Papel em todas as rotas principais', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of MAIN_ROUTES) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const tokens = await readPaperTokens(page);

      expect(tokens.htmlBg, `fundo computado do <html> em ${route}`).toBe(PAPER_BG);
      expect(tokens.bodyBg, `fundo computado do <body> em ${route}`).toBe(PAPER_BG);
      expect(tokens.bg, `--color-bg em ${route}`).toBe('#f2f2f0');
      expect(tokens.bgElevated).toBe(PAPER_BG_ELEVATED);
      expect(tokens.bgSubtle).toBe(PAPER_BG_SUBTLE);
      expect(tokens.ink).toBe(PAPER_INK);
      expect(tokens.inkSecondary).toBe(PAPER_INK_SECONDARY);
      expect(tokens.accent).toBe(PAPER_ACCENT);
      expect(tokens.accentHover).toBe(PAPER_ACCENT_HOVER);
      expect(tokens.border).toBe('#c8c8c2');
      expect(tokens.borderStrong).toBe('#a9a9a2');
    }
  });

  test('o H1 usa Archivo 900 (variável) com largura 92% — nada de Fraunces', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const h1 = page.locator('h1').first();
    await expect(h1).toHaveText(/Estude Marxismo/);

    const style = await h1.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        fontFamily: cs.fontFamily,
        fontWeight: cs.fontWeight,
        fontStretch: cs.fontStretch,
        fontSize: parseFloat(cs.fontSize),
        letterSpacing: cs.letterSpacing,
        color: cs.color,
      };
    });

    expect(style.fontFamily, 'família computada do H1').toContain('Archivo');
    expect(style.fontFamily, 'Fraunces deve ter saído do bundle').not.toContain('Fraunces');
    expect(style.fontWeight).toBe('900');
    expect(style.fontStretch).toBe('92%');
    // clamp(32px, 5vw, 50px) com viewport de 1440px → teto de 50px.
    expect(style.fontSize).toBe(50);
    expect(style.letterSpacing).toBe('-1.1px');
    expect(style.color).toBe('rgb(25, 25, 24)');
  });

  test('o destaque inline (strong) da prosa é 700 do CORPO, não da display', async ({ page }) => {
    await page.goto(ARQUIVO_ROUTE, { waitUntil: 'networkidle' });

    const strong = page.locator('.reading-prose strong').first();
    await expect(strong).toBeVisible();

    const style = await strong.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { fontFamily: cs.fontFamily, fontWeight: cs.fontWeight };
    });

    expect(style.fontFamily).toContain('Source Serif 4');
    expect(style.fontWeight).toBe('700');
  });

  test('Arquivo e Sépia mantêm o fundo original (só herdam a fonte de título)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const [theme, expectedBg] of [
      ['dark', DARK_BG],
      ['sepia', SEPIA_BG],
    ] as const) {
      await page.addInitScript(
        ([key, value]) => window.localStorage.setItem(key, value),
        [THEME_STORAGE_KEY, theme] as const,
      );
      await page.goto('/', { waitUntil: 'domcontentloaded' });

      const html = page.locator('html');
      await expect(html).toHaveAttribute('data-theme', theme);
      const info = await page.evaluate(() => {
        const h1 = document.querySelector('h1');
        return {
          bg: getComputedStyle(document.documentElement).backgroundColor,
          fontFamily: h1 ? getComputedStyle(h1).fontFamily : '',
        };
      });
      expect(info.bg, `fundo do tema ${theme}`).toBe(expectedBg);
      expect(info.fontFamily, `fonte de título do tema ${theme}`).toContain('Archivo');
    }
  });
});

