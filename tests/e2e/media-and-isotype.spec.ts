import { test, expect } from '@playwright/test';

const STUDY_URL = '/estudo/o-capital-a-mercadoria/';

test.describe('Diagramas ISOTYPE, VideoCard privacy-first e Recursos Externos (#8)', () => {
  test('zero requisições para YouTube/terceiros e zero <iframe> no carregamento inicial', async ({
    page,
  }) => {
    const externalRequests: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith('http://127.0.0.1') && !url.startsWith('http://localhost')) {
        externalRequests.push(url);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    expect(externalRequests).toEqual([]);
    await expect(page.locator('iframe')).toHaveCount(0);
  });

  test('diagramas ISOTYPE (D-M-D’ e Jornada) avançam passo a passo e VideoCard abre lightbox no clique', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    const dmd = page.getByTestId('isotype-dmd');
    await dmd.scrollIntoViewIfNeeded();
    await expect(dmd).toBeVisible();
    await dmd.getByRole('button', { name: 'Próximo passo do diagrama' }).click();
    await expect(dmd).toContainText('2. Compra de Mercadorias');

    // Expandir diagrama em tela cheia e fechar com Esc
    await dmd.getByRole('button', { name: /Expandir diagrama/i }).click();
    const fs = page.getByTestId('isotype-dmd-fullscreen');
    await expect(fs).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(fs).not.toBeVisible();

    const jornada = page.getByTestId('isotype-jornada');
    await jornada.scrollIntoViewIfNeeded();
    await expect(jornada).toBeVisible();
    await jornada.getByRole('button', { name: 'Próximo passo do diagrama' }).click();
    await expect(jornada).toContainText('2. Trabalho Necessário');

    const videoCard = page.getByTestId('video-card');
    await videoCard.scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle');
    await videoCard.getByRole('button', { name: /Carregar vídeo/i }).click();

    const lightbox = page.getByTestId('media-lightbox');
    await expect(lightbox).toBeVisible();
    await expect(lightbox.locator('iframe')).toHaveAttribute(
      'src',
      /https:\/\/www\.youtube-nocookie\.com\/embed\//,
    );

    await page.keyboard.press('Escape');
    await expect(lightbox).not.toBeVisible();
    await expect(page.locator('iframe')).toHaveCount(0);
  });

  test('bloco de recursos externos e mobile 375px sem overflow horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    const ext = page.getByTestId('external-resources');
    await ext.scrollIntoViewIfNeeded();
    await expect(ext).toBeVisible();
    const links = ext.locator('a[rel="noopener noreferrer"]');
    expect(await links.count()).toBeGreaterThanOrEqual(3);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test('Modo Impressão (@media print): oculta vídeo e curadoria externa e exibe síntese completa dos diagramas', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });
    await page.emulateMedia({ media: 'print' });

    await expect(page.getByTestId('video-card')).toBeHidden();
    await expect(page.getByTestId('external-resources')).toBeHidden();

    const dmdPrint = page.getByTestId('isotype-dmd-print');
    await expect(dmdPrint).toBeVisible();
    await expect(dmdPrint).toContainText('1. Adiantamento de Dinheiro');
    await expect(dmdPrint).toContainText('4. Realização de Dinheiro Acrescido');
  });

  test('Sumário (tecla T) inclui os blocos de diagramas, videoaula e recursos externos', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(STUDY_URL, { waitUntil: 'networkidle' });

    await page.keyboard.press('t');
    const toc = page.getByRole('navigation', { name: 'Sumário do texto' });
    await expect(toc).toBeVisible();
    await expect(
      toc.getByRole('link', { name: 'Diagramas didáticos & apoio multimídia' }),
    ).toBeVisible();
    await expect(
      toc.getByRole('link', { name: "Fórmula Geral do Capital (D — M — D')" }),
    ).toBeVisible();
    await expect(toc.getByRole('link', { name: 'Videoaula complementar' })).toBeVisible();
    await expect(
      toc.getByRole('link', { name: 'Podcasts, aulas e referências externas' }),
    ).toBeVisible();
  });
});
