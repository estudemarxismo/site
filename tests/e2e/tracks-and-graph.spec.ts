import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function blockingViolations(page: Page) {
  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

test.describe('Trilhas Interativas, Diagnóstico, Grafo Local e Mapa do Conhecimento (#21)', () => {
  test('diagnóstico "Por onde começar?" recomenda a trilha ideal em 3 cliques e filtros por perfil funcionam', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/trilhas/#diagnostico', { waitUntil: 'networkidle' });

    // 3 cliques no diagnóstico -> trilha Estudo em Pílulas
    await page.getByTestId('diag-q1-nenhuma').click();
    await page.getByTestId('diag-q2-15-min').click();
    await page.getByTestId('diag-q3-fundamentos').click();

    const result = page.getByTestId('diagnostic-result');
    await expect(result).toBeVisible();
    await expect(result).toHaveAttribute('data-recommended-slug', 'estudo-em-pilulas');
    await expect(result).toContainText('Estudo em Pílulas');

    // Filtro por perfil mostra apenas a trilha correspondente
    await page.getByTestId('filter-profile-avancado').click();
    await expect(page.locator('#marxismo-no-seculo-xx')).toBeVisible();
    await expect(page.locator('#primeiros-passos')).toBeHidden();

    // Limpa filtro voltando para todos
    await page.getByTestId('filter-profile-todos').click();
    await expect(page.locator('#primeiros-passos')).toBeVisible();

    // Botão "Explorar um conceito aleatório" visível na página
    await expect(page.getByTestId('random-concept-btn')).toBeVisible();
  });

  test('página dedicada /trilhas/[slug]/ persiste mini-quiz após reload e ativa contexto de trilha na leitura', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/trilhas/primeiros-passos/', { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Primeiros Passos');
    await expect(page.getByTestId('track-progress-primeiros-passos')).toBeVisible();

    // Abre mini-quiz da etapa 1, responde e confirma persistência após reload
    const firstDetails = page.locator('details.editorial-disclosure').first();
    await firstDetails.locator('summary').click();
    await page.getByTestId('quiz-option-primeiros-passos-1-0').click();
    await expect(page.getByTestId('track-step-quiz-primeiros-passos-1')).toContainText(
      'Resposta salva neste navegador',
    );

    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('details.editorial-disclosure').first().locator('summary').click();
    await expect(page.getByTestId('track-step-quiz-primeiros-passos-1')).toHaveAttribute(
      'data-quiz-answered',
      'true',
    );

    // Clicar em "Começar etapa 01" propaga ?trilha=primeiros-passos e atualiza o rodapé da leitura
    await page.getByTestId('start-track-btn').click();
    await page.waitForLoadState('networkidle');

    const activeBanner = page.getByTestId('active-track-banner');
    await expect(activeBanner).toBeVisible();
    await expect(activeBanner).toContainText('Primeiros Passos');
    await expect(page.getByTestId('next-chapter-link')).toContainText('Próximo na trilha (2/5)');
  });

  test('concluir pré-requisito marca ✓ automaticamente no topo da leitura e destaca nó no Grafo Local e Global', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Conclui o pré-requisito "Salário, Preço e Lucro"
    await page.goto('/estudo/salario-preco-e-lucro/', { waitUntil: 'networkidle' });
    await page.getByTestId('toggle-completed-btn').click();
    await expect(page.getByTestId('toggle-completed-btn')).toHaveAttribute('aria-pressed', 'true');

    // Abre "O Capital — A Mercadoria": pré-requisito aparece com ✓ e Grafo Local renderiza
    await page.goto('/estudo/o-capital-a-mercadoria/', { waitUntil: 'networkidle' });
    const prereqLink = page.locator('[data-prereq-slug="salario-preco-e-lucro"]');
    await expect(prereqLink).toHaveAttribute('data-prereq-completed', 'true');
    await expect(prereqLink.locator('[data-done-mark]')).toBeVisible();

    const localGraph = page.getByTestId('local-knowledge-graph');
    await localGraph.scrollIntoViewIfNeeded();
    await expect(localGraph).toBeVisible();

    // Alterna Grafo Local para Lista acessível
    await page.getByTestId('local-graph-mode-list').click();
    await expect(page.getByTestId('local-graph-list')).toBeVisible();
    await expect(page.getByTestId('local-graph-list')).toContainText('Concluído');

    // Link para o Mapa Global já chega focado em o-capital-a-mercadoria
    await page.getByTestId('local-graph-open-global').click();
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/\/mapa-do-conhecimento\/\?conceito=o-capital-a-mercadoria/);
    await expect(page.getByTestId('graph-inspector')).toContainText('O Capital');

    // Nó concluído aparece destacado no grafo global
    await expect(
      page.locator('[data-graph-node="salario-preco-e-lucro"]'),
    ).toHaveAttribute('data-node-completed', 'true');
  });

  test('/mapa-do-conhecimento/: busca, filtros, conceito aleatório, pausa de movimento, modo lista acessível e 0 violações axe nos 3 temas', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/mapa-do-conhecimento/', { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mapa do Conhecimento');
    const canvas = page.getByTestId('global-graph-canvas');
    await expect(canvas).toBeVisible();

    // Nós mais referenciados aparecem com raio maior que nós pouco referenciados
    const mercadoriaRadius = Number(
      await page.locator('[data-graph-node="mercadoria"]').getAttribute('data-node-radius'),
    );
    const timelineRadius = Number(
      await page
        .locator('[data-graph-node="1929-grande-depressao"]')
        .getAttribute('data-node-radius'),
    );
    expect(mercadoriaRadius).toBeGreaterThan(timelineRadius);

    // Movimento contínuo perceptível gira o globo no canvas antes de pausar
    const qyInitial = await canvas.getAttribute('data-globe-qy');
    await page.waitForTimeout(250);
    const qyAfterSpin = await canvas.getAttribute('data-globe-qy');
    expect(qyAfterSpin).not.toBe(qyInitial);

    // Controle WCAG 2.2.2 de play/pause junto aos controles de zoom/fit/expandir
    const motionBtn = page.getByTestId('graph-motion-toggle');
    await expect(motionBtn).toHaveAttribute('aria-label', 'Pausar movimento');
    await motionBtn.click();
    await expect(motionBtn).toHaveAttribute('aria-label', 'Retomar movimento');

    // Arraste 360° (vertical + diagonal) gira o globo em 3D mesmo com auto-rotação pausada
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    const beforeDragQx = await canvas.getAttribute('data-globe-qx');
    const beforeDragQy = await canvas.getAttribute('data-globe-qy');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 70, box.y + box.height / 2 + 80, { steps: 6 });
    await page.mouse.up();
    await expect.poll(() => canvas.getAttribute('data-globe-qx')).not.toBe(beforeDragQx);
    await expect.poll(() => canvas.getAttribute('data-globe-qy')).not.toBe(beforeDragQy);

    // Scroll do mouse sobre o grafo aumenta e diminui o zoom sem rolar a página
    const scrollBeforeWheel = await page.evaluate(() => window.scrollY);
    const zoomBeforeWheel = Number(await canvas.getAttribute('data-globe-zoom'));
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -120);
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-globe-zoom')))
      .toBeGreaterThan(zoomBeforeWheel);
    await page.mouse.wheel(0, 120);
    await page.mouse.wheel(0, 120);
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-globe-zoom')))
      .toBeLessThan(zoomBeforeWheel);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBeforeWheel);

    // Botões distintos: Encaixar grafo inteiro na view e Expandir apenas o grafo na viewport (+ Escape)
    await expect(page.getByTestId('graph-fit-view-btn')).toBeVisible();
    await page.getByTestId('graph-fit-view-btn').click();
    await expect.poll(async () => Number(await canvas.getAttribute('data-globe-zoom'))).toBe(1);

    await page.getByTestId('graph-fullscreen-btn').click();
    await expect(page.getByTestId('global-knowledge-graph')).toHaveAttribute(
      'data-fullscreen',
      'true',
    );
    const stageBox = (await page.getByTestId('graph-stage-figure').boundingBox())!;
    expect(Math.round(stageBox.width)).toBe(1440);
    expect(Math.round(stageBox.height)).toBe(900);
    expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('global-knowledge-graph')).toHaveAttribute(
      'data-fullscreen',
      'false',
    );

    // Botão conceito aleatório seleciona item e atualiza inspetor
    await page.getByTestId('random-concept-btn').click();
    await expect(page.getByTestId('inspector-open-link')).toBeVisible();

    // Busca e painel recolhível de filtros (com chips ativos removíveis)
    await page.getByTestId('graph-search-input').fill('Mais-valia');
    await expect(page.locator('[data-graph-node="mais-valia"]')).toHaveCount(1);
    await page.getByTestId('graph-search-input').fill('');

    await expect(page.getByTestId('graph-filters-panel')).toHaveCount(0);
    await page.getByTestId('graph-filters-toggle').click();
    await expect(page.getByTestId('graph-filters-panel')).toBeVisible();
    await page.getByTestId('graph-cat-economia-politica').click();
    await expect(page.getByTestId('graph-filters-count')).toHaveText('1');
    await expect(page.getByTestId('graph-active-filter-chips')).toContainText('Economia Política');
    await expect(page.locator('[data-graph-node="mercadoria"]')).toHaveCount(1);
    await page.getByTestId('graph-cat-all').click();
    await page.getByTestId('graph-filters-toggle').click();
    await expect(page.getByTestId('graph-filters-panel')).toHaveCount(0);

    // Alterna para Modo Lista Acessível 100% navegável por teclado
    await page.getByTestId('graph-mode-list').click();
    const listView = page.getByTestId('graph-accessible-list');
    await expect(listView).toBeVisible();
    await expect(listView.getByRole('table')).toBeVisible();
    await expect(listView.getByRole('link', { name: 'Mercadoria' }).first()).toBeVisible();

    // Volta ao modo visual e audita acessibilidade nos 3 temas (papel, dark, sepia)
    await page.getByTestId('graph-mode-visual').click();

    for (const route of ['/mapa-do-conhecimento/', '/trilhas/', '/trilhas/primeiros-passos/']) {
      await page.goto(route, { waitUntil: 'networkidle' });
      for (const theme of ['papel', 'dark', 'sepia'] as const) {
        await page.evaluate((t) => window.localStorage.setItem('estudemarxismo:theme', t), theme);
        await page.reload({ waitUntil: 'networkidle' });
        expect(await blockingViolations(page)).toEqual([]);
      }

      // Mobile 375px sem overflow horizontal
      await page.setViewportSize({ width: 375, height: 812 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
      await page.setViewportSize({ width: 1440, height: 900 });
    }

    // Respeita prefers-reduced-motion: inicia com movimento já pausado
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/mapa-do-conhecimento/', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('graph-motion-toggle')).toHaveAttribute(
      'aria-label',
      'Retomar movimento',
    );

    expect(errors).toEqual([]);
  });
});
