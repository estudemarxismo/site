import { test, expect } from '@playwright/test';

async function getJsonLdTypes(page: import('@playwright/test').Page): Promise<string[]> {
  return page.evaluate(() => {
    const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
    return scripts.flatMap((el) => {
      const parsed = JSON.parse(el.textContent || '{}');
      return Array.isArray(parsed)
        ? parsed.map((item) => String(item['@type']))
        : [String(parsed['@type'])];
    });
  });
}

test.describe('Fase 4.2 — SEO Acadêmico Técnico, Open Graph & Estrutura i18n (#16)', () => {
  test('robots.txt, sitemap-index.xml e imagem Open Graph 1200×630 são servidos corretamente', async ({
    request,
    page,
  }) => {
    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain('Disallow: /manutencao/');
    expect(robotsTxt).toContain('Disallow: /offline/');
    expect(robotsTxt).toContain('Sitemap: https://estudemarxismo.com.br/sitemap-index.xml');

    const sitemapIndexRes = await request.get('/sitemap-index.xml');
    expect(sitemapIndexRes.status()).toBe(200);
    const sitemapIndexXml = await sitemapIndexRes.text();
    expect(sitemapIndexXml).toContain('<sitemapindex');

    const sitemap0Res = await request.get('/sitemap-0.xml');
    expect(sitemap0Res.status()).toBe(200);
    const sitemap0Xml = await sitemap0Res.text();
    expect(sitemap0Xml).toContain('https://estudemarxismo.com.br/estudo/o-capital-a-mercadoria/');
    expect(sitemap0Xml).not.toContain('/manutencao');
    expect(sitemap0Xml).not.toContain('/offline');

    const ogRes = await request.get('/og/atlas-dialetico.png');
    expect(ogRes.status()).toBe(200);
    await page.goto('/og/atlas-dialetico.png', { waitUntil: 'load' });
    const dims = await page.locator('img').evaluate((img: HTMLImageElement) => ({
      width: img.naturalWidth,
      height: img.naturalHeight,
    }));
    expect(dims).toEqual({ width: 1200, height: 630 });
  });

  test('URLs canônicas, hreflang, Open Graph e JSON-LD válidos nas rotas representativas', async ({
    page,
  }) => {
    const cases = [
      {
        path: '/',
        expectedCanonical: 'https://estudemarxismo.com.br/',
        expectedTypes: ['WebSite'],
      },
      {
        path: '/estudo/o-capital-a-mercadoria/',
        expectedCanonical: 'https://estudemarxismo.com.br/estudo/o-capital-a-mercadoria/',
        expectedTypes: ['Book', 'BreadcrumbList'],
      },
      {
        path: '/analises/como-ler-o-capital/',
        expectedCanonical: 'https://estudemarxismo.com.br/analises/como-ler-o-capital/',
        expectedTypes: ['ScholarlyArticle', 'BreadcrumbList'],
      },
      {
        path: '/trilhas/primeiros-passos/',
        expectedCanonical: 'https://estudemarxismo.com.br/trilhas/primeiros-passos/',
        expectedTypes: ['Course', 'BreadcrumbList'],
      },
      {
        path: '/estudantes/faq/',
        expectedCanonical: 'https://estudemarxismo.com.br/estudantes/faq/',
        expectedTypes: ['FAQPage', 'BreadcrumbList'],
      },
    ];

    for (const item of cases) {
      await page.goto(item.path, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        item.expectedCanonical,
      );
      await expect(page.locator('link[rel="alternate"][hreflang="pt-BR"]')).toHaveAttribute(
        'href',
        item.expectedCanonical,
      );
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
        'href',
        item.expectedCanonical,
      );
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        'content',
        'https://estudemarxismo.com.br/og/atlas-dialetico.png',
      );
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        'content',
        'summary_large_image',
      );

      const types = await getJsonLdTypes(page);
      for (const expectedType of item.expectedTypes) {
        expect(types, `${item.path} deve conter JSON-LD ${expectedType}`).toContain(expectedType);
      }
    }
  });
});
