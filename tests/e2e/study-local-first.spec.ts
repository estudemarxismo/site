import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function blockingViolations(page: Page) {
  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

test.describe('Progresso Local-First, Anotações Offline, Textos Paralelos & Privacidade (#13)', () => {
  test('progresso e notas sobrevivem ao reload, aparecem na Home ("Continuar de onde parou") e nas Trilhas sem tráfego de rede externo', async ({
    page,
  }) => {
    const externalWrites: string[] = [];
    page.on('request', (req) => {
      if (req.method() !== 'GET' && req.method() !== 'HEAD') {
        externalWrites.push(`${req.method()} ${req.url()}`);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/estudo/o-capital-a-mercadoria/', { waitUntil: 'networkidle' });

    // Marca leitura como concluída
    const toggleCompleted = page.getByTestId('toggle-completed-btn');
    await expect(toggleCompleted).toBeVisible();
    await toggleCompleted.click();
    await expect(toggleCompleted).toHaveAttribute('aria-pressed', 'true');
    await expect(toggleCompleted).toContainText('Leitura concluída');

    // Abre o Caderno de Anotações pelo atalho de teclado N e salva uma nota pessoal
    await page.keyboard.press('n');
    const drawer = page.getByTestId('notes-drawer-dialog');
    await expect(drawer).toBeVisible();

    await drawer.locator('textarea[name="general_note"]').fill('Valor de uso vs valor de troca.');
    await drawer.getByTestId('drawer-add-note-btn').click();
    await expect(drawer.getByTestId('drawer-notes-list')).toContainText(
      'Valor de uso vs valor de troca.',
    );

    await page.keyboard.press('Escape');
    await expect(drawer).not.toBeVisible();

    // Recarrega e confirma persistência local real (IndexedDB + localStorage)
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByTestId('toggle-completed-btn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('open-notes-drawer-btn')).toContainText('(1)');

    // Verifica "Continuar de onde parou" na Home
    await page.goto('/', { waitUntil: 'networkidle' });
    const banner = page.getByTestId('continue-studying-banner');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('O Capital, Livro I');
    await expect(banner).toContainText('1 leitura concluída');
    await expect(banner).toContainText('1 anotação salva');

    // Verifica progresso local refletido em /trilhas/
    await page.goto('/trilhas/', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('track-progress-guia-o-capital')).toContainText(
      '1 de 3 etapas concluídas',
    );

    // Zero requisições POST/PUT/DELETE na rede
    expect(externalWrites).toEqual([]);
  });

  test('seleção de trecho exibe barra flutuante, grifa no texto e persiste destaque após recarregar', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/estudo/o-capital-a-mercadoria/', { waitUntil: 'networkidle' });

    // Seleciona um trecho real dentro do segundo parágrafo da prosa (visível na viewport)
    await page.evaluate(() => {
      const prose = document.querySelector('#texto-estudo .reading-prose');
      const p = prose?.querySelector('h2 + p');
      if (!p || !p.firstChild) throw new Error('Parágrafo não encontrado');
      p.scrollIntoView({ behavior: 'instant', block: 'center' });
      const range = document.createRange();
      range.setStart(p.firstChild, 0);
      range.setEnd(p.firstChild, 36);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      prose?.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    });

    const toolbar = page.getByTestId('annotation-selection-toolbar');
    await expect(toolbar).toBeVisible();
    // Botão fechar (X) deve permanecer alinhado na mesma linha, à direita de "Nota"
    const noteBox = (await toolbar.getByTestId('toolbar-note-btn').boundingBox())!;
    const closeBox = (await toolbar.getByRole('button', { name: 'Fechar barra de grifo' }).boundingBox())!;
    expect(closeBox.x).toBeGreaterThanOrEqual(noteBox.x + noteBox.width);
    expect(Math.abs(closeBox.y + closeBox.height / 2 - (noteBox.y + noteBox.height / 2))).toBeLessThanOrEqual(4);

    await toolbar.getByTestId('toolbar-highlight-btn').click();

    await expect(page.locator('#texto-estudo mark[data-study-highlight-id]')).toHaveCount(1);

    // Recarrega e confirma restauração automática do <mark>
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('#texto-estudo mark[data-study-highlight-id]')).toHaveCount(1);
  });

  test('botão único Exibir Original alterna original em alemão (lado a lado no desktop, intercalado em 375px sem overflow)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/estudo/o-capital-a-mercadoria/', { waitUntil: 'networkidle' });

    const toggleBtn = page.getByTestId('parallel-text-toggle');
    await expect(toggleBtn).toBeVisible();
    await expect(toggleBtn).toHaveText('Exibir Original');
    await expect(toggleBtn).toHaveAttribute('data-showing-original', 'false');

    const assertControlsOnSingleLine = async () => {
      const tops = await Promise.all(
        [
          page.getByTestId('header-toc-btn'),
          page.getByTestId('open-notes-drawer-btn'),
          page.getByTestId('header-audio-btn'),
          page.getByTestId('parallel-text-toggle'),
          page.getByTestId('copy-abnt-btn'),
          page.getByTestId('print-handout-btn'),
        ].map(async (locator) => {
          const box = await locator.boundingBox();
          expect(box).not.toBeNull();
          return box!.y;
        }),
      );
      const minTop = Math.min(...tops);
      const maxTop = Math.max(...tops);
      expect(maxTop - minTop).toBeLessThanOrEqual(2);
    };

    // Barra única editorial mantém todos os 5 controles na mesma linha antes e depois do toggle (1440px e 768px)
    await assertControlsOnSingleLine();

    // Conceitos-chave ficam no rodapé (fora do cabeçalho) para manter abertura limpa
    await expect(page.locator('#texto-estudo header')).not.toContainText('Conceitos-chave');
    const keyConceptsSection = page.getByTestId('key-concepts-section');
    await expect(keyConceptsSection).toBeVisible();
    const proseBox = await page.locator('#texto-estudo .reading-prose').boundingBox();
    const conceptsBox = await keyConceptsSection.boundingBox();
    expect(proseBox && conceptsBox && conceptsBox.y > proseBox.y).toBe(true);

    const originalBlock = page.locator('[data-parallel-original]').first();
    await expect(originalBlock).not.toBeVisible();

    await toggleBtn.click();
    await expect(toggleBtn).toHaveText('Ocultar Original');
    await expect(toggleBtn).toHaveAttribute('data-showing-original', 'true');
    await expect(originalBlock).toBeVisible();
    await expect(originalBlock).toHaveAttribute('lang', 'de');
    await expect(originalBlock).toContainText('ungeheure Warensammlung');
    await assertControlsOnSingleLine();

    // Concluir leitura no rodapé sincroniza o selo discreto "Concluído" no cabeçalho sem quebrar a barra
    await page.getByTestId('toggle-completed-btn').click();
    await expect(page.getByTestId('toggle-completed-btn')).toContainText('Leitura concluída');
    await expect(page.getByTestId('header-completed-badge')).toContainText('Concluído');
    await assertControlsOnSingleLine();

    await page.setViewportSize({ width: 768, height: 900 });
    await assertControlsOnSingleLine();

    // Mobile 375px: original continua visível intercalado sem overflow horizontal
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(originalBlock).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    // Clicar novamente oculta o original e volta o rótulo para Exibir Original
    await toggleBtn.click();
    await expect(toggleBtn).toHaveText('Exibir Original');
    await expect(toggleBtn).toHaveAttribute('data-showing-original', 'false');
    await expect(originalBlock).not.toBeVisible();
  });

  test('/privacidade/: importa backup .json validado, exporta e limpa todos os dados locais com confirmação (0 violações axe nos 3 temas)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/privacidade/', { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacidade & Meu Progresso');
    await expect(page.locator('main')).not.toContainText('IndexedDB');
    await expect(page.locator('main')).not.toContainText('Transparência de Armazenamento Local');

    const validBackup = JSON.stringify({
      version: 1,
      source: 'estudemarxismo.com.br',
      exportedAt: '2026-12-13T18:00:00.000Z',
      progress: [
        {
          slug: 'manifesto-do-partido-comunista',
          title: 'Manifesto do Partido Comunista — Estudo Introdutório',
          href: '/estudo/manifesto-do-partido-comunista/',
          kind: 'texto',
          categoryTitle: 'Materialismo Histórico',
          percent: 100,
          scrollY: 900,
          completed: true,
          startedAt: '2026-12-13T17:00:00.000Z',
          updatedAt: '2026-12-13T17:30:00.000Z',
          completedAt: '2026-12-13T17:30:00.000Z',
        },
      ],
      annotations: [
        {
          id: 'ann-test-backup-1',
          slug: 'manifesto-do-partido-comunista',
          title: 'Manifesto do Partido Comunista — Estudo Introdutório',
          href: '/estudo/manifesto-do-partido-comunista/',
          quote: 'luta de classes',
          note: 'Nota importada via backup JSON.',
          color: 'ouro',
          contextBefore: '',
          contextAfter: '',
          createdAt: '2026-12-13T17:20:00.000Z',
          updatedAt: '2026-12-13T17:20:00.000Z',
        },
      ],
    });

    await page.getByTestId('import-json-input').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(validBackup, 'utf-8'),
    });

    await expect(page.getByTestId('local-data-feedback')).toContainText('Backup importado');
    await expect(page.getByTestId('kpi-completed-count')).toHaveText('1');
    await expect(page.getByTestId('kpi-annotations-count')).toHaveText('1');
    await expect(page.getByTestId('annotations-list')).toContainText(
      'Nota importada via backup JSON.',
    );

    // Audita acessibilidade nos 3 temas com dados populados
    for (const theme of ['papel', 'dark', 'sepia'] as const) {
      await page.evaluate((t) => window.localStorage.setItem('estudemarxismo:theme', t), theme);
      await page.reload({ waitUntil: 'networkidle' });
      expect(await blockingViolations(page)).toEqual([]);
    }

    // Limpeza completa com confirmação modal nativa
    await page.getByTestId('clear-local-data-btn').click();
    const confirmDialog = page.getByTestId('confirm-clear-dialog');
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByTestId('confirm-clear-submit-btn').click();
    await expect(confirmDialog).not.toBeVisible();

    await expect(page.getByTestId('kpi-started-count')).toHaveText('0');
    await expect(page.getByTestId('kpi-annotations-count')).toHaveText('0');
    await expect(page.getByTestId('local-data-feedback')).toContainText('apagados deste navegador');
  });

  test('/privacidade/: limpar dados locais sincroniza o ThemeToggle com o tema padrão do produto (Papel), independente do SO — inclusive após navegar', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/privacidade/', { waitUntil: 'networkidle' });

    // Seleciona Sépia explicitamente
    await page.getByRole('radio', { name: 'Sépia' }).click();
    await expect(page.locator('html')).toHaveClass(/sepia/);
    await expect(page.getByRole('radio', { name: 'Sépia' })).toHaveAttribute('aria-checked', 'true');

    // Limpa todos os dados locais
    await page.getByTestId('clear-local-data-btn').click();
    await page.getByTestId('confirm-clear-submit-btn').click();
    await expect(page.getByTestId('local-data-feedback')).toContainText('apagados deste navegador');

    // Documento e ThemeToggle voltam ao PADRÃO DO PRODUTO = Papel, mesmo com SO
    // escuro emulado (decisão do dono, 17/12/2026): a resolução inicial não
    // consulta mais `prefers-color-scheme`.
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.locator('html')).not.toHaveClass(/sepia/);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'papel');
    await expect(page.getByRole('radio', { name: 'Papel' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('radio', { name: 'Arquivo' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    await expect(page.getByRole('radio', { name: 'Sépia' })).toHaveAttribute('aria-checked', 'false');

    // Navega via View Transitions para a Home e confirma que toggle e tema permanecem sincronizados
    await page
      .getByRole('navigation', { name: 'Principal' })
      .getByRole('link', { name: 'Início', exact: true })
      .click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'papel');
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.getByRole('radio', { name: 'Papel' })).toHaveAttribute('aria-checked', 'true');
  });
});
