import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function blockingViolations(page: Page) {
  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

test.describe('Busca Global Full-Text com Pagefind (⌘K) (#11)', () => {
  test('zero requisições ao índice Pagefind no carregamento inicial; carrega sob demanda ao abrir', async ({
    page,
  }) => {
    const searchRequests: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (url.includes('/pagefind/') || url.includes('search-fallback.json')) {
        searchRequests.push(url);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(searchRequests).toEqual([]);

    await page.keyboard.press('Control+k');
    const modal = page.getByTestId('search-modal');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('data-search-engine', 'pagefind');
    expect(searchRequests.some((u) => u.includes('/pagefind/pagefind.js'))).toBe(true);

    await page.keyboard.press('Escape');
    await expect(modal).not.toBeVisible();
  });

  test('busca PT-BR com e sem acentuação destaca trecho encontrado (<mark>) e aplica filtros multi-eixo', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.getByRole('button', { name: /Buscar/i }).click();
    const modal = page.getByTestId('search-modal');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('data-search-engine', 'pagefind');

    const input = modal.getByRole('searchbox');
    await input.fill('salário');

    const results = modal.getByTestId('search-results');
    await expect(results).toBeVisible();
    await expect(results).toContainText('Salário, Preço e Lucro');
    await expect(results.locator('[data-search-excerpt] mark').first()).toBeVisible();

    // Também funciona sem acento ("salario")
    await input.fill('salario');
    await expect(results).toContainText('Salário, Preço e Lucro');

    // Busca por termo presente em múltiplos tipos e aplica filtros multi-eixo
    await input.fill('mercadoria');
    await expect(results).toContainText('O Capital, Livro I');

    await modal.getByLabel('Tipo').selectOption('Texto');
    await modal.getByLabel('Categoria').selectOption('Economia Política');
    await modal.getByLabel('Nível').selectOption('Intermediário');
    await modal.getByLabel('Autor').selectOption('Karl Marx');

    await expect(results).toContainText('O Capital, Livro I');
    await expect(results).not.toContainText('Como ler O Capital');

    await modal.getByRole('button', { name: /Limpar filtros/i }).click();
    await expect(modal.getByLabel('Tipo')).toHaveValue('');
  });

  test('navegar nos resultados com as setas faz a rolagem da lista acompanhar o item ativo', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 680 });
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.keyboard.press('Control+k');
    const modal = page.getByTestId('search-modal');
    await expect(modal).toBeVisible();

    const input = modal.getByRole('searchbox');
    await input.fill('mercadoria');

    await expect(modal.getByTestId('search-results')).toBeVisible();
    const items = modal.locator('[data-testid="search-results"] > li');
    const count = await items.count();
    expect(count).toBeGreaterThanOrEqual(3);

    const scroller = modal.getByTestId('search-results-scroller');
    const hasOverflow = await scroller.evaluate((el) => el.scrollHeight > el.clientHeight);
    expect(hasOverflow).toBe(true);

    // Avança até o último item com ArrowDown e valida que a rolagem acompanhou
    for (let i = 1; i < count; i++) {
      await page.keyboard.press('ArrowDown');
    }

    const lastItem = items.nth(count - 1);
    await expect(lastItem).toHaveAttribute('data-active', 'true');

    await expect
      .poll(() => scroller.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);

    const [scrollerBox, lastBox] = await Promise.all([
      scroller.boundingBox(),
      lastItem.boundingBox(),
    ]);
    expect(lastBox!.y + lastBox!.height).toBeGreaterThan(scrollerBox!.y);
    expect(lastBox!.y).toBeLessThan(scrollerBox!.y + scrollerBox!.height);
    expect(lastBox!.y + lastBox!.height).toBeLessThanOrEqual(
      scrollerBox!.y + scrollerBox!.height + 4,
    );
  });

  test('filtra por Período (ano) e Tempo de leitura combinados via Pagefind JS API', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.keyboard.press('Control+k');
    const modal = page.getByTestId('search-modal');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('data-search-engine', 'pagefind');

    const periodo = modal.getByLabel('Período');
    await expect(periodo.locator('option[value="1867"]')).toHaveCount(1);
    const tempo = modal.getByLabel('Tempo de leitura');
    await expect(tempo.locator('option[value=">10"]')).toHaveCount(1);

    await periodo.selectOption('1867');
    await tempo.selectOption('>10');
    const results = modal.getByTestId('search-results');
    await expect(results).toBeVisible();
    await expect(results).toContainText('O Capital');

    // O ano 1867 só tem um texto, com >10 min → combinar com "5 a 10 min" esvazia
    await tempo.selectOption('5-10');
    await expect(modal.getByText(/Nenhum trecho correspondeu/i)).toBeVisible();
  });

  test('mobile 375px: abre busca pelo menu mobile sem overflow horizontal e filtra', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.locator('details[data-mobile-menu] summary').click();
    await page.getByRole('button', { name: /Buscar no acervo/i }).click();

    const modal = page.getByTestId('search-modal');
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: /Filtros/i }).click();
    await expect(modal.getByLabel('Tipo')).toBeVisible();

    await modal.getByRole('searchbox').fill('fetichismo');
    await expect(modal.getByTestId('search-results')).toContainText('O Capital');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  for (const theme of ['papel', 'dark', 'sepia'] as const) {
    test(`tema ${theme}: modal de busca aberto com resultados tem 0 violações axe críticas/sérias`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.evaluate((t) => window.localStorage.setItem('estudemarxismo:theme', t), theme);
      await page.reload({ waitUntil: 'networkidle' });

      await page.keyboard.press('Control+k');
      const modal = page.getByTestId('search-modal');
      await expect(modal).toBeVisible();
      await modal.getByRole('searchbox').fill('mais-valia');
      await expect(modal.getByTestId('search-results')).toBeVisible();

      expect(await blockingViolations(page)).toEqual([]);
    });
  }
});
