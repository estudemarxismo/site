import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function blockingViolations(page: Page) {
  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

test.describe('Linha do Tempo Dialética & Explorador ISOTYPE (#12)', () => {
  test('desktop: exibe trilhas sincronizadas, inicia em 1867 · O Capital e atualiza Explorador ISOTYPE por clique e teclado', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/linha-do-tempo/', { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Linha do Tempo Dialética');

    const rail = page.getByTestId('timeline-desktop-rail');
    await expect(rail).toBeVisible();
    await expect(rail).toContainText('Marcos Teóricos');
    await expect(rail).toContainText('Marcos Históricos');

    // Estado inicial conforme mockup: 1867 · O Capital Vol. I selecionado com Síntese Visual de jornada 12h
    const explorer = page.getByTestId('isotype-explorer-panel');
    await expect(explorer).toBeVisible();
    await expect(explorer).toHaveAttribute('data-active-milestone', '1867-o-capital-livro-1');
    await expect(explorer).toContainText('Síntese Visual');
    await expect(explorer).toContainText('1867 · O Capital — Jornada de Trabalho e Mais-Valia');
    await expect(explorer.getByTestId('isotype-explorer-workday')).toBeVisible();
    await expect(explorer.getByTestId('explorer-primary-cta')).toHaveAttribute(
      'href',
      '/estudo/o-capital-a-mercadoria/',
    );

    // Clicar diretamente na metade direita do esquema SVG destaca Mais-Valia e atualiza o quadro explicativo
    await explorer.getByTestId('workday-zone-surplus').click();
    await expect(explorer.getByTestId('visual-synthesis-callout')).toContainText(
      'apropriado pelo capital como mais-valia',
    );

    // Clicar em 1848 Manifesto Comunista atualiza a Síntese Visual e destaca o par dialético (1848 Revoluções Europeias)
    const manifestoCard = rail.locator('[data-milestone-slug="1848-manifesto-comunista"]');
    await manifestoCard.click();
    await expect(explorer).toHaveAttribute('data-active-milestone', '1848-manifesto-comunista');
    await expect(explorer.getByTestId('isotype-explorer-polarity')).toBeVisible();
    await explorer.getByTestId('polarity-pole-b').click();
    await expect(explorer.getByTestId('visual-synthesis-callout')).toContainText('Proletariado');
    await expect(
      rail.locator('[data-milestone-slug="1848-revolucoes-europeias"]'),
    ).toHaveAttribute('data-synced', 'true');

    // Navegação por teclado (ArrowRight) avança para o par histórico 1848 Revoluções Europeias e permite clicar nas etapas do SVG
    await manifestoCard.focus();
    await page.keyboard.press('ArrowRight');
    await expect(explorer).toHaveAttribute('data-active-milestone', '1848-revolucoes-europeias');
    await expect(explorer.getByTestId('isotype-explorer-sequence')).toBeVisible();
    await explorer.getByTestId('sequence-step-1').click();
    await expect(explorer.getByTestId('visual-synthesis-callout')).toContainText('Barricadas');
  });

  test('desktop: arrastar o trilho horizontal acompanha o cursor em tempo real 1:1 sem saltos nem clique acidental', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/linha-do-tempo/', { waitUntil: 'networkidle' });

    const scroller = page.getByTestId('timeline-scroller');
    const explorer = page.getByTestId('isotype-explorer-panel');
    await expect(explorer).toHaveAttribute('data-active-milestone', '1867-o-capital-livro-1');

    const box = await scroller.boundingBox();
    expect(box).not.toBeNull();

    const startX = box!.x + box!.width * 0.72;
    const midY = box!.y + box!.height * 0.5;

    const beforeLeft = await scroller.evaluate((el) => el.scrollLeft);
    await page.mouse.move(startX, midY);
    await page.mouse.down();
    await page.mouse.move(startX - 80, midY, { steps: 8 });
    const midLeft = await scroller.evaluate((el) => el.scrollLeft);
    await page.mouse.move(startX - 220, midY, { steps: 12 });
    const endDragLeft = await scroller.evaluate((el) => el.scrollLeft);
    await page.mouse.up();

    // Rolagem progride continuamente em tempo real conforme o cursor se move
    expect(midLeft).toBeGreaterThan(beforeLeft + 40);
    expect(endDragLeft).toBeGreaterThan(midLeft + 90);
    // Sem scroll-snap brigando com o arraste
    const snapType = await scroller.evaluate((el) => getComputedStyle(el).scrollSnapType);
    expect(snapType).toBe('none');
    // Arrastar não dispara seleção acidental de outro marco
    await expect(explorer).toHaveAttribute('data-active-milestone', '1867-o-capital-livro-1');
  });

  test('filtros por todas as 6 categorias e deep-link via hash (#slug) funcionam corretamente', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/linha-do-tempo/#1929-cadernos-do-carcere', { waitUntil: 'networkidle' });

    const explorer = page.getByTestId('isotype-explorer-panel');
    await expect(explorer).toHaveAttribute('data-active-milestone', '1929-cadernos-do-carcere');
    await expect(explorer).toContainText('Antonio Gramsci');

    const filters = [
      { slug: 'materialismo-historico', expectedText: /Manifesto|Estado e a Revolução/i },
      { slug: 'economia-politica', expectedText: /O Capital|Salário|Grande Depressão/i },
      { slug: 'filosofia-dialetica', expectedText: /Feuerbach/i },
      { slug: 'historia-movimentos', expectedText: /Comuna de Paris|Revoluções|Revolução Russa/i },
      { slug: 'teoria-critica', expectedText: /Cadernos do Cárcere/i },
      { slug: 'questao-nacional-colonial', expectedText: /Bandung|Condenados da Terra/i },
    ] as const;

    for (const filter of filters) {
      await page.locator(`[data-filter-category="${filter.slug}"]`).click();
      await expect(explorer).toContainText(filter.expectedText);
    }

    // Voltar para Todos restaura todos os 12 marcos
    await page.locator('[data-filter-category="todos"]').click();
    await expect(page.getByTestId('timeline-count')).toContainText('12 marcos');
  });

  test('mobile 375px: renderiza layout vertical limpo sem overflow horizontal e expande Explorador ISOTYPE inline', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/linha-do-tempo/', { waitUntil: 'networkidle' });

    const mobileList = page.getByTestId('timeline-mobile-list');
    await expect(mobileList).toBeVisible();
    await expect(page.getByTestId('timeline-desktop-rail')).not.toBeVisible();
    await expect(mobileList.getByTestId('mobile-isotype-explorer')).toBeVisible();

    // Tocar em 1871 · Comuna de Paris expande o Explorador inline nesse marco
    const comunaBtn = mobileList.locator('[data-mobile-milestone="1871-comuna-de-paris"]');
    await comunaBtn.click();
    await expect(comunaBtn).toHaveAttribute('aria-expanded', 'true');
    await expect(mobileList.getByTestId('mobile-isotype-explorer')).toContainText(
      'Comuna de Paris',
    );

    // Tocar novamente no mesmo marco fecha-o sem precisar abrir outro
    await comunaBtn.click();
    await expect(comunaBtn).toHaveAttribute('aria-expanded', 'false');
    await expect(mobileList.getByTestId('mobile-isotype-explorer')).toHaveCount(0);
    await expect(mobileList.locator('[aria-expanded="true"]')).toHaveCount(0);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(await blockingViolations(page)).toEqual([]);
  });

  for (const theme of ['papel', 'dark', 'sepia'] as const) {
    test(`tema ${theme}: /linha-do-tempo/ possui 0 violações axe críticas/sérias`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/linha-do-tempo/', { waitUntil: 'networkidle' });
      await page.evaluate((t) => window.localStorage.setItem('estudemarxismo:theme', t), theme);
      await page.reload({ waitUntil: 'networkidle' });

      await expect(page.getByTestId('isotype-explorer-panel')).toBeVisible();
      expect(await blockingViolations(page)).toEqual([]);
    });
  }
});
