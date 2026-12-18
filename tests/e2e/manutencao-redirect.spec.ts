import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';

/**
 * Gate de `/manutencao` (pedido do dono 18/12/2026): a página estática consulta
 * `GET https://central.estudemarxismo.com.br/api/maintenance/state` e, quando o site
 * NÃO está em manutenção (`enabled === false`), devolve o visitante para a raiz.
 *
 * Todos os casos mockam a rede — o teste nunca depende da API real do CMS nem da
 * internet do runner. `access-control-allow-origin: *` é necessário porque o fetch é
 * cross-origin e a CSP libera o host do CMS em `connect-src`.
 *
 * O segundo bloco cobre o bug do SW (18/12/2026): a rota era servida do cache do
 * Service Worker, então o redirecionamento só acontecia com `Ctrl+Shift+R`.
 */

const STATE_URL = '**/api/maintenance/state';

// Versão do cache lida de `public/sw.js` (copiado para `dist/` no build) para que
// um bump de CACHE_VERSION não quebre o teste.
const SW_SOURCE = fs.readFileSync(path.resolve('public/sw.js'), 'utf-8');
const CACHE_VERSION = /const CACHE_VERSION = '([^']+)'/.exec(SW_SOURCE)?.[1];
if (!CACHE_VERSION) throw new Error('CACHE_VERSION não encontrada em public/sw.js');
const PAGES_CACHE = `estudemarxismo-pages-${CACHE_VERSION}`;
const STALE_PAGE_BODY =
  '<!doctype html><html lang="pt-BR"><body><h1>PAGINA VELHA SEM GATE</h1></body></html>';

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

test.describe('Service Worker — /manutencao nunca é servida do cache (bug 18/12/2026)', () => {
  /** Sobe o SW e garante que a página está sob seu controle (senão não há bug). */
  async function bootServiceWorker(page: Page) {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload({ waitUntil: 'networkidle' });
    expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  }

  /** Simula a cópia antiga de `/manutencao/` (sem gate) já guardada pelo SW. */
  async function poisonPagesCache(page: Page) {
    await page.evaluate(
      async ({ cacheName, html }) => {
        const cache = await caches.open(cacheName);
        await cache.put(
          new Request('/manutencao/'),
          new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
        );
      },
      { cacheName: PAGES_CACHE, html: STALE_PAGE_BODY },
    );
  }

  test('HTTP: /manutencao responde Cache-Control: no-store (paridade com o edge)', async ({
    request,
  }) => {
    for (const routePath of ['/manutencao', '/manutencao/']) {
      const res = await request.get(routePath);
      expect(res.status(), routePath).toBe(200);
      expect(res.headers()['cache-control'], routePath).toBe('no-store');
    }
  });

  test('página velha no cache não é servida: visita normal (sem hard reload) redireciona', async ({
    page,
  }) => {
    await mockState(page, { enabled: false, configured: true });
    await bootServiceWorker(page);
    await poisonPagesCache(page);

    await page.goto('/manutencao/', { waitUntil: 'domcontentloaded' });
    await page.waitForURL((url) => url.pathname === '/', { timeout: 10_000 });

    await expect(page.getByRole('heading', { name: 'Estude Marxismo' })).toBeVisible();
    expect(await page.evaluate(() => document.body.textContent)).not.toContain('PAGINA VELHA');
  });

  test('o SW não guarda /manutencao no cache de páginas', async ({ page }) => {
    await mockState(page, { enabled: true, configured: true });
    await bootServiceWorker(page);

    await page.goto('/manutencao/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Estamos organizando o acervo' })).toBeVisible();

    const cachedPaths = await page.evaluate(async (cacheName) => {
      const cache = await caches.open(cacheName);
      return (await cache.keys()).map((request) => new URL(request.url).pathname);
    }, PAGES_CACHE);

    expect(cachedPaths.filter((p) => p.includes('manutencao'))).toEqual([]);
  });

  test('offline: entrega o fallback /offline/, nunca a página velha do cache', async ({
    page,
    context,
  }) => {
    await mockState(page, { enabled: true, configured: true });
    await bootServiceWorker(page);
    await poisonPagesCache(page);

    await context.setOffline(true);
    try {
      await page.goto('/manutencao/', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1 })).toContainText(
        'Você está offline neste momento',
      );
      expect(await page.evaluate(() => document.body.textContent)).not.toContain('PAGINA VELHA');
    } finally {
      await context.setOffline(false);
    }
  });
});