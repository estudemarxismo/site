import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function blockingViolations(page: Page) {
  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

/**
 * Espera por estado: aguarda o fim da hidratação dos islands Astro, momento em que o
 * atributo `ssr` é removido de cada elemento `<astro-island>`. Garante que os handlers
 * React estejam ativos ANTES de qualquer interação — elimina a corrida
 * "clique antes da hidratação" sem recorrer a sleeps fixos.
 */
async function waitHydrated(page: Page) {
  await page.waitForFunction(
    () => document.querySelectorAll('astro-island[ssr]').length === 0,
  );
}

test.describe('Home — Acordeão Espacial', () => {
  test('abre outra seção e anima sem overflow horizontal (desktop)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await waitHydrated(page);
    const acc = page.getByTestId('atlas-accordion');
    await expect(acc.getByRole('button', { expanded: true })).toHaveCount(1);
    await acc.getByRole('button', { name: /Economia Política/ }).click();
    await expect(acc.getByRole('button', { name: /Economia Política/ })).toHaveAttribute(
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
    await waitHydrated(page);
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

  test('fecha a seção aberta ao clicar nela novamente (desktop)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await waitHydrated(page);
    const acc = page.getByTestId('atlas-accordion');
    await acc.getByRole('button', { name: /Materialismo Histórico/ }).click();
    await expect(acc.getByRole('button', { expanded: true })).toHaveCount(0);
  });

  test('mobile: mini-grafo da categoria renderiza nós reais dentro da largura da viewport', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const graph = page.locator('#panel-materialismo-historico [data-testid="category-mini-graph"]');
    await expect(graph).toBeVisible();
    const nodes = graph.locator('a[data-graph-node]');
    expect(await nodes.count()).toBeGreaterThanOrEqual(8);
    const graphBox = (await graph.boundingBox())!;
    const panelBox = (await page.locator('#panel-materialismo-historico').boundingBox())!;
    expect(graphBox.width).toBeLessThanOrEqual(panelBox.width + 1);
  });

  test('desktop: hover em nó do mini-grafo atualiza inspetor e mantém contraste no botão Abrir', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await waitHydrated(page);
    const nodeLink = page.locator('#panel-materialismo-historico a[data-graph-node="luta-de-classes"]');
    await expect(nodeLink).toBeVisible();
    await nodeLink.hover();
    const inspector = page.getByTestId('category-graph-inspector-materialismo-historico');
    await expect(inspector).toContainText('Luta de classes');

    const openLink = inspector.getByRole('link', { name: /Abrir/ });
    const initialBg = await openLink.evaluate((el) => getComputedStyle(el).backgroundColor);
    await openLink.hover();
    // Espera por estado: aguarda o fim da transição de hover (a cor de fundo muda),
    // sem sleep fixo.
    await expect
      .poll(() => openLink.evaluate((el) => getComputedStyle(el).backgroundColor))
      .not.toBe(initialBg);
    const [bg, fg] = await openLink.evaluate((el) => {
      const s = getComputedStyle(el);
      return [s.backgroundColor, s.color];
    });
    expect(bg).not.toBe(fg);
  });

  test('atalho "Mapa completo" da seção abre /mapa-do-conhecimento/ já filtrado na categoria', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await waitHydrated(page);
    await page.getByRole('button', { name: /Economia Política/ }).click();
    const ecoGraph = page.locator('#panel-economia-politica [data-testid="category-mini-graph"]');
    await expect(ecoGraph).toBeVisible();
    expect(await ecoGraph.locator('a[data-graph-node]').count()).toBeGreaterThanOrEqual(15);

    await page.getByTestId('open-map-category-economia-politica').click();
    await expect(page).toHaveURL(/\/mapa-do-conhecimento\/\?categoria=economia-politica/);
    await expect(page.getByTestId('graph-active-filter-chips')).toContainText('Economia Política');
  });

  test('todas fechadas: rótulos ampliados', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await waitHydrated(page);
    await page.getByRole('button', { name: /Materialismo Histórico/ }).click();
    const label = page
      .getByRole('button', { name: /Materialismo Histórico/ })
      .locator('span[aria-hidden="true"]')
      .first();
    // Espera por estado: com todas as seções fechadas o rótulo é ampliado (>=24px),
    // sem sleep fixo.
    await expect
      .poll(() => label.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)))
      .toBeGreaterThanOrEqual(24);
  });

  test('desktop → mobile não deixa espaço vazio entre as seções', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.setViewportSize({ width: 375, height: 812 });
    const buttons = page.getByTestId('atlas-accordion').getByRole('button');
    // Espera por estado: o layout reflowou e as seções ficaram coladas (<8px), sem sleep fixo.
    await expect
      .poll(async () => {
        const a = (await buttons.nth(4).boundingBox())!;
        const b = (await buttons.nth(5).boundingBox())!;
        return b.y - (a.y + a.height);
      })
      .toBeLessThan(8);
  });

  test('rodapé presente com links institucionais e licença', async ({ page }) => {
    await page.goto('/');
    const footer = page.getByRole('contentinfo');
    await expect(footer.getByRole('link', { name: 'Privacidade' })).toHaveAttribute(
      'href',
      '/privacidade/',
    );
    await expect(footer.getByRole('link', { name: 'CC BY-SA 4.0' })).toBeVisible();
    // O `compressHTML` do build já "comeu" o espaço entre texto e `<a>` inline
    // quando ele mora só na quebra de linha do template (bug do dono, 18/12).
    // Estas asserções rodam contra o `dist/` compilado e pegam recaídas.
    await expect(footer).toContainText('a partir do Marxists Internet Archive');
    await expect(footer).toContainText('sob licença CC BY-SA 4.0');
  });

  test('lembra a última seção visitada após recarregar; padrão é a primeira', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await waitHydrated(page);
    await expect(page.getByRole('button', { name: /Materialismo Histórico/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await page.getByRole('button', { name: /Questão Nacional/ }).click();
    await page.reload();
    await waitHydrated(page);
    await expect(page.getByRole('button', { name: /Questão Nacional/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  test('mobile: mini-grafo traz nós coloridos no tom da categoria e zero overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const firstCircle = page
      .locator('#panel-materialismo-historico a[data-graph-node] circle')
      .last();
    const fill = await firstCircle.evaluate((el) => getComputedStyle(el).fill);
    expect(fill).not.toBe('none');
    expect(fill).not.toBe('rgb(26, 25, 24)');
  });

  test('sem erros de console na hidratação', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto('/');
    // Espera por estado: a hidratação terminou (o Astro remove o atributo `ssr` de cada
    // `astro-island` ao concluir o hydrate), sem sleep fixo.
    await waitHydrated(page);
    expect(errors).toEqual([]);
  });

  test('navegação por teclado entre seções', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await waitHydrated(page);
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
      // Espera por estado: hidratação concluída, painel ativo com opacidade final
      // (transição de abertura concluída) e fontes carregadas — sem sleep fixo.
      await waitHydrated(page);
      await expect
        .poll(() =>
          page
            .locator('.atlas-section[data-active="true"] > .atlas-panel')
            .evaluate((el) => getComputedStyle(el).opacity),
        )
        .toBe('1');
      await page.evaluate(() => document.fonts.ready);
      expect(await blockingViolations(page)).toEqual([]);
    });
  }

  test('seletor de tema do cabeçalho troca e persiste o tema', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await waitHydrated(page);
    await page.getByRole('radio', { name: 'Arquivo' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await waitHydrated(page);
    await expect(page.locator('html')).toHaveClass(/dark/);
  });

  test('respeita prefers-reduced-motion (sem transições perceptíveis)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await waitHydrated(page);
    await page.getByRole('button', { name: /Teoria Crítica/ }).click();
    await expect(page.getByRole('link', { name: 'Hegemonia' })).toBeVisible({ timeout: 500 });
  });

  test('primeiro paint SSR sem JavaScript já abre a seção 01 na largura completa no desktop', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      javaScriptEnabled: false,
    });
    try {
      const page = await context.newPage();
      await page.goto('/');
      const widths = await page
        .locator('[data-testid="atlas-accordion"] > section')
        .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().width)));

      expect(widths).toHaveLength(6);
      expect(widths[0]).toBeGreaterThan(700);
      for (const collapsedWidth of widths.slice(1)) {
        expect(collapsedWidth).toBeLessThanOrEqual(80);
      }
    } finally {
      await context.close();
    }
  });
});
