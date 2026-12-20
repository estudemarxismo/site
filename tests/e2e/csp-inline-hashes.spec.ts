import { test, expect } from '@playwright/test';

/**
 * E2E da CSP endurecida (achado **S3** do review `site-publico`, card `t_e557fb7e`).
 *
 * O harness (`scripts/serve-dist.mjs`) serve o `dist` aplicando o `public/_headers`
 * como a edge da Cloudflare; logo este spec exercita a política REAL de produção:
 *
 * 1. `script-src` não tem `'unsafe-inline'` — os scripts inline do Astro (anti-FOUC
 *    de tema/leitura, registro do Service Worker, loaders de hidratação) são
 *    liberados por hash sha256;
 * 2. tema, Service Worker, ilhas hidratadas e **busca Pagefind (WASM)** continuam
 *    funcionando, sem nenhuma violação de CSP no console;
 * 3. um `<script>` inline injetado (payload típico de XSS armazenado) é **bloqueado** —
 *    é a prova de que a diretiva realmente barra script desconhecido;
 * 4. COOP/CORP `same-origin` chegam ao navegador.
 */

const HARDENED_PAGES = [
  { path: '/', label: 'home' },
  { path: '/analises/como-ler-o-capital/', label: 'análise (MDX)' },
  { path: '/glossario/', label: 'glossário (MD)' },
  { path: '/estudo/', label: 'estudos' },
  { path: '/manutencao/', label: 'manutenção' },
];

const cspFrom = (headers: Record<string, string>): string => headers['content-security-policy'] ?? '';

const scriptSrcFrom = (csp: string): string =>
  csp
    .split(';')
    .map((directive) => directive.trim())
    .find((directive) => directive.startsWith('script-src ')) ?? '';

test.describe('CSP endurecida (hashes em vez de unsafe-inline)', () => {
  test('os headers de produção não aceitam script inline arbitrário e trazem COOP/CORP', async ({
    page,
  }) => {
    const response = await page.goto('/', { waitUntil: 'networkidle' });
    expect(response, 'sem resposta de documento na home').toBeTruthy();
    const headers = response!.headers();
    const csp = cspFrom(headers);
    expect(csp, 'CSP ausente — harness não aplicou o public/_headers').toBeTruthy();

    const scriptSrc = scriptSrcFrom(csp);
    expect(scriptSrc, 'diretiva script-src ausente').toBeTruthy();
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(scriptSrc).toMatch(/'sha256-[A-Za-z0-9+/]{43}='/);
    // O contrato do WASM (P0 da busca) continua de pé.
    expect(scriptSrc).toContain("'wasm-unsafe-eval'");

    expect(headers['cross-origin-opener-policy']).toBe('same-origin');
    expect(headers['cross-origin-resource-policy']).toBe('same-origin');
    expect(headers['x-frame-options']).toBe('DENY');
  });

  for (const { path, label } of HARDENED_PAGES) {
    test(`tema, Service Worker e hidratação vivos sem violação de CSP — ${label} (${path})`, async ({
      page,
    }) => {
      const violations: Array<{ directive: string; blockedURI: string }> = [];
      const cspConsoleErrors: string[] = [];

      await page.exposeFunction('__reportCspViolation', (violation: unknown) =>
        violations.push(violation as { directive: string; blockedURI: string }),
      );
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (event) => {
          const report = {
            directive: event.violatedDirective,
            blockedURI: event.blockedURI,
            sample: (event.sample ?? '').slice(0, 60),
          };
          (window as unknown as { __reportCspViolation: (value: unknown) => void })
            .__reportCspViolation(report);
        });
      });
      page.on('console', (message) => {
        if (message.type() === 'error' && /Content Security Policy|violates the following/i.test(message.text())) {
          cspConsoleErrors.push(message.text().slice(0, 200));
        }
      });

      const response = await page.goto(path, { waitUntil: 'networkidle' });
      expect(response, `sem resposta de documento em ${path}`).toBeTruthy();
      expect(scriptSrcFrom(cspFrom(response!.headers()))).not.toContain("'unsafe-inline'");

      // Anti-FOUC de tema: o script inline liberado por hash aplica o tema padrão.
      await expect
        .poll(async () => page.evaluate(() => document.documentElement.dataset.theme ?? null))
        .toMatch(/^(papel|dark|sepia)$/);

      // Registro do Service Worker (script inline liberado por hash).
      await expect
        .poll(
          async () =>
            page.evaluate(() =>
              Boolean((window as unknown as Record<string, unknown>).__estudeSwRegistered),
            ),
          { timeout: 5000 },
        )
        .toBe(true);

      // Ilhas React hidratadas (bundle `/_astro/*.js`, liberado por `'self'`).
      expect(await page.locator('astro-island').count()).toBeGreaterThan(0);

      // Nenhum bloqueio de CSP, em especial nos blocos JSON-LD (data block não executável).
      expect(violations, 'violações de CSP na página').toEqual([]);
      expect(cspConsoleErrors, 'erros de CSP no console').toEqual([]);
    });
  }

  test('busca Pagefind (WASM) segue funcionando sob a CSP endurecida', async ({ page }) => {
    const violations: unknown[] = [];
    await page.exposeFunction('__reportCspViolation', (violation: unknown) =>
      violations.push(violation),
    );
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (event) => {
        (window as unknown as { __reportCspViolation: (value: unknown) => void })
          .__reportCspViolation({ directive: event.violatedDirective, blockedURI: event.blockedURI });
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.keyboard.press('Control+k');
    const modal = page.getByTestId('search-modal');
    await expect(modal).toBeVisible();
    // Motor REAL do Pagefind: se o WASM fosse barrado, cairia no índice fallback.
    await expect(modal).toHaveAttribute('data-search-engine', 'pagefind');

    await modal.getByRole('searchbox').fill('capital');
    const results = modal.getByTestId('search-results');
    await expect(results).toBeVisible();
    await expect.poll(async () => results.locator(':scope > li').count()).toBeGreaterThan(0);
    await expect(results).toContainText('O Capital');
    expect(violations).toEqual([]);
  });

  test('script inline injetado é bloqueado (prova de que unsafe-inline saiu da política)', async ({
    page,
  }) => {
    const violations: Array<{ directive: string; blockedURI: string }> = [];
    await page.exposeFunction('__reportCspViolation', (violation: unknown) =>
      violations.push(violation as { directive: string; blockedURI: string }),
    );
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (event) => {
        (window as unknown as { __reportCspViolation: (value: unknown) => void })
          .__reportCspViolation({
            directive: event.violatedDirective,
            blockedURI: event.blockedURI,
          });
      });
    });

    await page.goto('/', { waitUntil: 'networkidle' });

    // Payload de XSS armazenado: script inline que não corresponde a nenhum hash.
    const injection = 'document.documentElement.dataset.injected = "1";';
    await expect(page.addScriptTag({ content: injection })).rejects.toThrow(/Content Security Policy/i);

    expect(
      await page.evaluate(() => document.documentElement.dataset.injected ?? null),
      'o script injetado foi executado — a CSP está frouxa',
    ).toBeNull();
    expect(violations.some((violation) => violation.directive.startsWith('script-src'))).toBe(true);
  });
});
