import { test, expect } from '@playwright/test';

/**
 * Regressão de XSS armazenado no portal (achados **S1/S2** do review
 * `site-publico`, card `t_8dbea73b`).
 *
 * O gate de build (`scripts/check-published-html.mjs`) valida o HTML gerado;
 * este teste valida o **documento vivo** no navegador: nenhum bloco JSON-LD tem
 * `<`, nenhum elemento tem atributo de evento e a prosa não carrega `<script>`.
 */

const PAGES = [
  { path: '/', label: 'home', expectJsonLd: true },
  { path: '/analises/como-ler-o-capital/', label: 'análise (MDX)', expectJsonLd: true },
  { path: '/glossario/', label: 'glossário (MD)', expectJsonLd: false },
];

for (const { path, label, expectJsonLd } of PAGES) {
  test(`XSS hardening — ${label} (${path})`, async ({ page }) => {
    await page.goto(path);

    const report = await page.evaluate(() => {
      const jsonLd = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
      const eventAttributes = Array.from(document.querySelectorAll('*')).flatMap((element) =>
        Array.from(element.attributes)
          .filter((attribute) => /^on/i.test(attribute.name))
          .map((attribute) => `${element.tagName.toLowerCase()}[${attribute.name}]`),
      );
      return {
        jsonLdCount: jsonLd.length,
        jsonLdWithMarkup: jsonLd
          .filter((element) => (element.textContent ?? '').includes('<'))
          .map((element) => (element.textContent ?? '').slice(0, 60)),
        jsonLdInvalid: jsonLd.filter((element) => {
          try {
            JSON.parse(element.textContent ?? '');
            return false;
          } catch {
            return true;
          }
        }).length,
        eventAttributes,
        scriptsInProse: document.querySelectorAll('.reading-prose script').length,
      };
    });

    if (expectJsonLd) {
      expect(report.jsonLdCount, 'página com dados estruturados deve emitir JSON-LD').toBeGreaterThan(0);
    }
    expect(report.jsonLdWithMarkup).toEqual([]);
    expect(report.jsonLdInvalid).toBe(0);
    expect(report.eventAttributes).toEqual([]);
    expect(report.scriptsInProse).toBe(0);
  });
}
