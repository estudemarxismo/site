import { test, expect, type Page } from '@playwright/test';

/**
 * Gate de `/manutencao` (pedido do dono 18/12/2026): a página estática consulta
 * `GET https://central.estudemarxismo.com.br/api/maintenance/state` e, quando o site
 * NÃO está em manutenção (`enabled === false`), devolve o visitante para a raiz.
 *
 * Todos os casos mockam a rede — o teste nunca depende da API real do CMS nem da
 * internet do runner. `access-control-allow-origin: *` é necessário porque o fetch é
 * cross-origin e a CSP libera o host do CMS em `connect-src`.
 */

const STATE_URL = '**/api/maintenance/state';

async function mockState(page: Page, body: Record<string, unknown>) {
  await page.route(STATE_URL, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(body),
    }),
  );
}

test('redireciona para / quando enabled === false (site fora de manutenção)', async ({ page }) => {
  await mockState(page, { enabled: false, configured: true });

  await page.goto('/manutencao');
  await page.waitForURL((url) => url.pathname === '/', { timeout: 10_000 });
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Estude Marxismo' })).toBeVisible();
});

test('permanece em /manutencao quando enabled === true', async ({ page }) => {
  await mockState(page, { enabled: true, configured: true });

  await page.goto('/manutencao');
  await expect(page.getByRole('heading', { name: 'Estamos organizando o acervo' })).toBeVisible();
  // Dá tempo para o fetch resolver; a URL não pode mudar.
  await page.waitForTimeout(2000);
  expect(new URL(page.url()).pathname).toContain('/manutencao');
});

test('fail-open: permanece quando enabled === null (estado não configurado)', async ({ page }) => {
  await mockState(page, { enabled: null, configured: false });

  await page.goto('/manutencao');
  await page.waitForTimeout(2000);
  await expect(page.getByRole('heading', { name: 'Estamos organizando o acervo' })).toBeVisible();
  expect(new URL(page.url()).pathname).toContain('/manutencao');
});

test('fail-open: permanece quando a chamada ao CMS falha na rede', async ({ page }) => {
  await page.route(STATE_URL, (route) => route.abort('failed'));

  await page.goto('/manutencao');
  await page.waitForTimeout(2000);
  await expect(page.getByRole('heading', { name: 'Estamos organizando o acervo' })).toBeVisible();
  expect(new URL(page.url()).pathname).toContain('/manutencao');
});

test('fail-open: permanece quando a resposta do CMS estoura o timeout de 1,5s', async ({
  page,
}) => {
  // fetch que nunca responde, mas respeita o AbortSignal do timeout da página.
  await page.addInitScript((stateUrlFragment: string) => {
    const originalFetch = window.fetch.bind(window);
    window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).includes(stateUrlFragment)) {
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('aborted', 'AbortError')),
          );
        });
      }
      return originalFetch(input, init);
    }) as typeof window.fetch;
  }, '/api/maintenance/state');

  await page.goto('/manutencao');
  await page.waitForTimeout(2500);
  await expect(page.getByRole('heading', { name: 'Estamos organizando o acervo' })).toBeVisible();
  expect(new URL(page.url()).pathname).toContain('/manutencao');
});