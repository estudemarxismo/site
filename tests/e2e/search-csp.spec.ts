import { test, expect } from '@playwright/test';

/**
 * E2E REAL da busca sob a CSP de produção (issue P0 da busca).
 *
 * O `astro preview`/serve-dist antigo NÃO aplicava o `public/_headers`, então a busca
 * Pagefind passava verde nos testes mesmo com a CSP de produção bloqueando o WASM
 * (`'wasm-unsafe-eval'` ausente). Este spec roda contra `scripts/serve-dist.mjs` já
 * com os headers do `_headers` aplicados, exercita o caminho WASM real do Pagefind
 * (browser Chromium) e falha tanto se a CSP for removida/frouxa quanto se a busca
 * cair no índice de fallback (o que acontece quando o WASM é barrado — ver
 * `loadSearchEngine()` em `src/lib/search.ts`).
 */

/** Erros de console que indicam bloqueio de CSP/WebAssembly (o bug P0). */
const CSP_CONSOLE_PATTERN =
  /Content Security Policy|Refused to (compile|evaluate|load|create a worker)|wasm-unsafe-eval|WebAssembly\.(instantiate|compile)/i;

test.describe('Busca Pagefind sob a CSP real de produção (harness aplica _headers)', () => {
  test('o harness serve as respostas com a CSP do _headers (paridade de edge)', async ({ page }) => {
    const response = await page.goto('/', { waitUntil: 'networkidle' });
    expect(response, 'sem resposta de documento na home').toBeTruthy();

    const headers = response!.headers();
    const csp = headers['content-security-policy'];
    expect(csp, 'CSP ausente — o harness não aplicou o public/_headers').toBeTruthy();

    const scriptSrc = csp!
      .split(';')
      .map((d) => d.trim())
      .find((d) => d.startsWith('script-src '));
    expect(scriptSrc, 'diretiva script-src ausente na CSP servida').toBeDefined();
    expect(scriptSrc).toContain("'wasm-unsafe-eval'");
    expect(scriptSrc).not.toContain("'unsafe-eval'");

    // Headers de endurecimento do bloco /* também precisam estar presentes.
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['x-content-type-options']).toBe('nosniff');
  });

  test('query "capital" retorna resultados reais via Pagefind (WASM) com zero erro de CSP', async ({
    page,
  }) => {
    const cspConsoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error' && CSP_CONSOLE_PATTERN.test(msg.text())) {
        cspConsoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      if (CSP_CONSOLE_PATTERN.test(err.message)) pageErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    const response = await page.goto('/', { waitUntil: 'networkidle' });
    const csp = response?.headers()['content-security-policy'] ?? '';
    expect(csp).toContain("'wasm-unsafe-eval'");

    await page.keyboard.press('Control+k');
    const modal = page.getByTestId('search-modal');
    await expect(modal).toBeVisible();

    // Motor REAL do Pagefind — se o WASM fosse barrado pela CSP, o engine cairia no
    // índice de fallback JSON e este atributo viraria 'fallback'.
    await expect(modal).toHaveAttribute('data-search-engine', 'pagefind');

    await modal.getByRole('searchbox').fill('capital');

    const results = modal.getByTestId('search-results');
    await expect(results).toBeVisible();
    await expect
      .poll(async () => results.locator(':scope > li').count())
      .toBeGreaterThan(0);
    await expect(results).toContainText('O Capital');

    // Nenhum bloqueio de CSP/WebAssembly durante a compilação do índice.
    expect(cspConsoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
