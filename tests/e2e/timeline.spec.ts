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

    // Com o piloto, História & Movimentos também lista o derivado de 1871 (#28)
    await page.locator('[data-filter-category="historia-movimentos"]').click();
    const rail = page.getByTestId('timeline-desktop-rail');
    await expect(rail.locator('[data-milestone-slug="a-guerra-civil-na-franca"]')).toHaveCount(1);
    await expect(rail.locator('[data-milestone-slug="1871-comuna-de-paris"]')).toHaveCount(1);
    await expect(rail.locator('[data-milestone-slug="manifesto-do-partido-comunista"]')).toHaveCount(0);

    // Voltar para Todos restaura todos os 13 marcos (12 explícitos + 1 derivado do piloto)
    await page.locator('[data-filter-category="todos"]').click();
    await expect(page.getByTestId('timeline-count')).toContainText(
      '13 marcos · 8 teóricos · 5 históricos',
    );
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

    // Derivado do piloto existe 1x no acordeão; o texto deduplicado não vira card (#28)
    await expect(mobileList.locator('[data-mobile-milestone="a-guerra-civil-na-franca"]')).toHaveCount(1);
    await expect(mobileList.locator('[data-mobile-milestone="manifesto-do-partido-comunista"]')).toHaveCount(0);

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

    // O derivado expande o Explorador inline com os overrides de timeline_meta e o CTA da obra
    const guerraBtn = mobileList.locator('[data-mobile-milestone="a-guerra-civil-na-franca"]');
    await guerraBtn.click();
    await expect(guerraBtn).toHaveAttribute('aria-expanded', 'true');
    const guerraExplorer = mobileList.getByTestId('mobile-isotype-explorer');
    await expect(guerraExplorer).toContainText('1871 · A Guerra Civil na França');
    await expect(guerraExplorer).toContainText('Londres, jun. 1871');
    await expect(guerraExplorer).toContainText('Estado Operário & Democracia Direta');
    await expect(guerraExplorer.getByTestId('explorer-primary-cta')).toHaveAttribute(
      'href',
      '/estudo/a-guerra-civil-na-franca/',
    );
    await guerraBtn.click();
    await expect(guerraBtn).toHaveAttribute('aria-expanded', 'false');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(await blockingViolations(page)).toEqual([]);
  });

  test('derivado a-guerra-civil-na-franca (1871, Marcos Teóricos): seleção por clique, hash, CTA, timeline_meta e par dialético (#28)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/linha-do-tempo/', { waitUntil: 'networkidle' });

    await expect(page.getByTestId('timeline-count')).toContainText('13 marcos');
    const rail = page.getByTestId('timeline-desktop-rail');
    const derivedCard = rail.locator('[data-milestone-slug="a-guerra-civil-na-franca"]');
    await expect(derivedCard).toHaveCount(1);
    await expect(derivedCard).toHaveAttribute('data-track', 'teorico');
    await expect(derivedCard).toContainText('1871');
    await expect(derivedCard).toContainText('A Guerra Civil na França');
    await expect(derivedCard).toContainText('Karl Marx');

    // Dedupe (B3): o texto citado em 1848-manifesto-comunista.json não gera card próprio
    await expect(rail.locator('[data-milestone-slug="manifesto-do-partido-comunista"]')).toHaveCount(0);
    await expect(
      page.locator('[data-mobile-milestone="manifesto-do-partido-comunista"]'),
    ).toHaveCount(0);

    // Clique seleciona o derivado, atualiza o hash e abre o painel com timeline_meta
    await derivedCard.click();
    const explorer = page.getByTestId('isotype-explorer-panel');
    await expect(explorer).toHaveAttribute('data-active-milestone', 'a-guerra-civil-na-franca');
    await expect(page).toHaveURL(/#a-guerra-civil-na-franca$/);
    await expect(explorer).toContainText('1871 · A Guerra Civil na França');
    await expect(explorer).toContainText('Estado Operário & Democracia Direta');
    await expect(explorer).toContainText('Londres, jun. 1871');
    await expect(explorer.getByTestId('isotype-explorer-sequence')).toBeVisible();
    const cta = explorer.getByTestId('explorer-primary-cta');
    await expect(cta).toContainText('Ler obra completa');
    await expect(cta).toHaveAttribute('href', '/estudo/a-guerra-civil-na-franca/');

    // Par dialético 1871: derivado (teorico) × 1871-comuna-de-paris (historico)
    const comunaCard = rail.locator('[data-milestone-slug="1871-comuna-de-paris"]');
    await expect(comunaCard).toHaveAttribute('data-synced', 'true');
    await expect(comunaCard).toContainText('Par dialético');
    await expect(explorer).toContainText('Sincronia dialética');
    await expect(explorer).toContainText('1871 · Comuna de Paris');

    // A sincronia é recíproca: selecionar a Comuna marca o derivado como par dialético
    await comunaCard.click();
    await expect(explorer).toHaveAttribute('data-active-milestone', '1871-comuna-de-paris');
    await expect(derivedCard).toHaveAttribute('data-synced', 'true');
    await expect(derivedCard).toContainText('Par dialético');
  });

  test('deep-link: #a-guerra-civil-na-franca abre o marco derivado com o CTA da obra completa (#28)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/linha-do-tempo/#a-guerra-civil-na-franca', { waitUntil: 'networkidle' });

    const explorer = page.getByTestId('isotype-explorer-panel');
    await expect(explorer).toHaveAttribute('data-active-milestone', 'a-guerra-civil-na-franca');
    await expect(explorer.getByTestId('explorer-primary-cta')).toHaveAttribute(
      'href',
      '/estudo/a-guerra-civil-na-franca/',
    );
  });

  test('deep-link: #manifesto-do-partido-comunista (texto deduplicado) cai no marco padrão 1867-o-capital-livro-1 (#28, U1)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/linha-do-tempo/#manifesto-do-partido-comunista', { waitUntil: 'networkidle' });

    const explorer = page.getByTestId('isotype-explorer-panel');
    await expect(explorer).toHaveAttribute('data-active-milestone', '1867-o-capital-livro-1');
  });

  test('índice <noscript> (B13): sem JS lista os 13 marcos com o derivado e sem o texto deduplicado (#28)', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      javaScriptEnabled: false,
    });
    try {
      const page = await context.newPage();
      await page.goto('/linha-do-tempo/');

      const noscript = page.locator('noscript');
      await expect(noscript).toHaveCount(1);
      await expect(
        noscript.getByRole('heading', {
          level: 2,
          name: 'Índice completo de marcos (13)',
          exact: true,
        }),
      ).toBeVisible();

      const entries = noscript.locator('li');
      await expect(entries).toHaveCount(13);
      // O matcher de texto do Playwright ignora <noscript> por padrão (como <script>/<style>);
      // com o JS desligado o índice é renderizado de verdade, então useInnerText lê o texto visível.
      await expect(noscript).toContainText('A Guerra Civil na França', { useInnerText: true });
      // Dedupe (B3) também no índice sem JS: o texto já citado em 1848-manifesto-comunista não vira entrada própria
      await expect(noscript).not.toContainText(
        'Manifesto do Partido Comunista — Estudo Introdutório',
        { useInnerText: true },
      );
    } finally {
      await context.close();
    }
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
      await expect(page.locator('[data-milestone-slug="a-guerra-civil-na-franca"]')).toHaveCount(1);
      expect(await blockingViolations(page)).toEqual([]);
    });
  }
});
