import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const AUDIT_ROUTES = [
  '/',
  '/estudo/o-capital-a-mercadoria/',
  '/analises/',
  '/glossario/',
  '/linha-do-tempo/',
  '/mapa-do-conhecimento/',
  '/trilhas/',
  '/privacidade/',
];

const THEMES = ['papel', 'escuro', 'sepia'] as const;

async function runWcag22Audit(page: Page, contextLabel: string) {
  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  expect(blocking, `Violações WCAG 2.2 AA em ${contextLabel}`).toEqual([]);
}

test.describe('Fase 4.1 — Auditoria WCAG 2.2 AA, Privacidade LGPD/GDPR, Teclado & Reflow', () => {
  test('LGPD/GDPR: zero cookies, zero requisições externas e zero iframes automáticos nas rotas principais', async ({
    page,
    context,
  }) => {
    const externalRequests: string[] = [];

    page.on('request', (req) => {
      const url = req.url();
      if (
        !url.startsWith('http://127.0.0.1') &&
        !url.startsWith('http://localhost') &&
        !url.startsWith('data:') &&
        !url.startsWith('blob:')
      ) {
        externalRequests.push(`${req.resourceType()}: ${url}`);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of AUDIT_ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const iframeCount = await page.locator('iframe').count();
      expect(iframeCount, `Zero iframes automáticos em ${route}`).toBe(0);
    }

    const cookies = await context.cookies();
    expect(cookies, 'Zero cookies de rastreamento, sessão ou marketing').toEqual([]);
    expect(externalRequests, 'Zero vazamento para CDNs externas (Google Fonts, analytics, YouTube)').toEqual([]);
  });

  for (const theme of THEMES) {
    test(`WCAG 2.2 AA (axe-core) sem violações críticas/sérias no tema "${theme}"`, async ({
      page,
    }) => {
      await page.addInitScript((selectedTheme) => {
        window.localStorage.setItem('estudemarxismo:theme', selectedTheme);
      }, theme);

      await page.setViewportSize({ width: 1280, height: 800 });

      for (const route of AUDIT_ROUTES) {
        await page.goto(route, { waitUntil: 'networkidle' });
        await runWcag22Audit(page, `${route} [${theme}]`);
      }
    });
  }

  test('Navegação 100% por teclado: skip link, acordeão, busca Ctrl+K e bottom sheet mobile', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    // 1. Skip link deve ser o primeiro foco e levar para #conteudo
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: 'Pular para o conteúdo' });
    await expect(skipLink).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#conteudo$/);

    // 2. Acordeão na Home navegável por setas e Enter
    const firstAccordionTrigger = page.locator('[data-atlas-accordion] button[aria-controls]').first();
    await firstAccordionTrigger.focus();
    await expect(firstAccordionTrigger).toBeFocused();
    await page.keyboard.press('ArrowDown');
    const secondAccordionTrigger = page.locator('[data-atlas-accordion] button[aria-controls]').nth(1);
    await expect(secondAccordionTrigger).toBeFocused();

    // 3. Modal de busca abre com Ctrl+K e fecha com Escape
    await page.keyboard.press('Control+k');
    const searchDialog = page.getByRole('dialog');
    await expect(searchDialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(searchDialog).not.toBeVisible();

    // 4. Bottom sheet em leitura mobile (375px)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/estudo/o-capital-a-mercadoria/', { waitUntil: 'networkidle' });
    const mobileMenuBtn = page.getByRole('button', { name: /Ajustes/i }).first();
    if (await mobileMenuBtn.isVisible()) {
      await mobileMenuBtn.focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Escape');
    }
  });

  test('Zoom 200% (reflow 640px) e mobile (375px) sem scroll horizontal', async ({ page }) => {
    const viewports = [
      { width: 640, height: 720, label: 'Zoom 200% (1280/2)' },
      { width: 375, height: 812, label: 'Mobile 375px' },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of AUDIT_ROUTES) {
        await page.goto(route, { waitUntil: 'networkidle' });
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(
          overflow.scrollWidth,
          `Overflow horizontal em ${route} (${vp.label}): ${overflow.scrollWidth} > ${overflow.clientWidth}`,
        ).toBeLessThanOrEqual(overflow.clientWidth);
      }
    }
  });

  test('Core Web Vitals: LCP < 2.0s e CLS < 0.05 na Home e em leitura', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    for (const route of ['/', '/estudo/o-capital-a-mercadoria/']) {
      await page.addInitScript(() => {
        (window as unknown as { __cwv?: { lcp: number; cls: number } }).__cwv = { lcp: 0, cls: 0 };
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const cwv = (window as unknown as { __cwv: { lcp: number; cls: number } }).__cwv;
            cwv.lcp = Math.max(cwv.lcp, entry.startTime);
          }
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
            if (!entry.hadRecentInput && typeof entry.value === 'number') {
              const cwv = (window as unknown as { __cwv: { lcp: number; cls: number } }).__cwv;
              cwv.cls += entry.value;
            }
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });

      await page.goto(route, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);

      const metrics = await page.evaluate(
        () => (window as unknown as { __cwv: { lcp: number; cls: number } }).__cwv,
      );
      expect(metrics.lcp, `LCP em ${route} deve ser < 2000ms`).toBeLessThan(2000);
      expect(metrics.cls, `CLS em ${route} deve ser < 0.05`).toBeLessThan(0.05);
    }
  });
});
