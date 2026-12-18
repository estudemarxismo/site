import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

/**
 * Bug do dono (18/12/2026): `/manutencao → /` só redirecionava com `Ctrl+Shift+R`.
 * Causa: o Service Worker servia a **cópia cacheada** da página (cache-first via
 * *stale-while-revalidate*), então o gate do redirecionamento nem sempre era
 * executado — só o hard reload contornava o SW.
 *
 * Invariantes travadas aqui (ver `public/sw.js`):
 *  1. `/manutencao` (e subrotas) são **network-only**: nunca lidas nem gravadas no
 *     cache do SW, mesmo com uma cópia antiga já cacheada.
 *  2. `CACHE_VERSION` foi bumpada (caches antigos com a página sem gate são
 *     descartados no `activate`).
 *  3. Sem rede o SW entrega o fallback `/offline/` — jamais a página velha.
 *  4. O resto do site continua com a estratégia de leitura offline (sem regressão).
 */

const SW_SOURCE = fs.readFileSync(path.resolve('public/sw.js'), 'utf-8');
const ORIGIN = 'https://example.test';
const MAINTENANCE_URL = `${ORIGIN}/manutencao/`;
const STALE_PAGE_BODY = '<!doctype html><html><body>PAGINA VELHA SEM GATE</body></html>';

class FakeCache {
  store = new Map<string, Response>();

  /** Reproduz a resolução da Cache API: chave relativa resolve contra a origem. */
  private keyOf(key: Request | string): string {
    if (typeof key !== 'string') return key.url;
    return key.startsWith('/') ? `${ORIGIN}${key}` : key;
  }

  async match(key: Request | string): Promise<Response | undefined> {
    const hit = this.store.get(this.keyOf(key));
    return hit ? hit.clone() : undefined;
  }

  async put(key: Request | string, response: Response): Promise<void> {
    this.store.set(this.keyOf(key), response.clone());
  }

  async delete(key: Request | string): Promise<boolean> {
    return this.store.delete(this.keyOf(key));
  }

  async keys(): Promise<string[]> {
    return [...this.store.keys()];
  }
}

interface RuntimeStateSw {
  CACHE_VERSION: string;
  PAGES_CACHE: string;
  OFFLINE_URL: string;
  CORE_PRECACHE: string[];
  RUNTIME_STATE_ROUTE_RE: RegExp;
  isRuntimeStateRoute: (pathname: string) => boolean;
  fetchRuntimeStateRoute: (request: Request) => Promise<Response>;
  purgeRuntimeStateRoutes: () => Promise<void>;
  staleWhileRevalidatePage: (request: Request, isHtmlRequest: boolean) => Promise<Response>;
}

interface SwHarness {
  sw: RuntimeStateSw;
  stores: Map<string, FakeCache>;
  listeners: Record<string, (event: unknown) => void>;
  fetchMock: ReturnType<typeof vi.fn>;
}

function createHarness(options?: {
  fetchImpl?: (url: string, init?: RequestInit) => Promise<Response>;
}): SwHarness {
  const stores = new Map<string, FakeCache>();
  const cachesMock = {
    async open(name: string) {
      if (!stores.has(name)) stores.set(name, new FakeCache());
      return stores.get(name)!;
    },
    async keys() {
      return [...stores.keys()];
    },
    async delete(name: string) {
      return stores.delete(name);
    },
  };

  const listeners: Record<string, (event: unknown) => void> = {};
  const selfMock: Record<string, unknown> = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, fn: (event: unknown) => void) => {
      listeners[type] = fn;
    },
    skipWaiting: () => undefined,
    clients: { claim: () => undefined },
  };

  const fetchMock = vi.fn(async (input: Request | string, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.url;
    if (options?.fetchImpl) return options.fetchImpl(url, init);
    return new Response(`NETWORK:${url}`, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  });

  // Avalia o artefato estático do repositório (public/sw.js), lido do disco.
  // `new Function` é necessário porque o SW clássico usa `self`/`caches` no topo;
  // nenhuma entrada de usuário é interpolada aqui.
  const run = new Function('self', 'caches', 'fetch', SW_SOURCE) as (
    self: unknown,
    caches: unknown,
    fetch: unknown,
  ) => void;
  run(selfMock, cachesMock, fetchMock);

  return {
    sw: selfMock.__estudeRuntimeStateSw as RuntimeStateSw,
    stores,
    listeners,
    fetchMock,
  };
}

/** Simula um evento `fetch` do SW e devolve a resposta entregue ao navegador. */
async function dispatchFetch(
  harness: SwHarness,
  request: Request,
): Promise<Response | undefined> {
  let captured: Promise<Response> | undefined;
  harness.listeners.fetch({
    request,
    respondWith: (promise: Promise<Response>) => {
      captured = promise;
    },
  });
  return captured ? await captured : undefined;
}

function seedStaleMaintenancePage(harness: SwHarness): FakeCache {
  const cache = new FakeCache();
  void cache.put(
    MAINTENANCE_URL,
    new Response(STALE_PAGE_BODY, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    }),
  );
  harness.stores.set(harness.sw.PAGES_CACHE, cache);
  return cache;
}

describe('Service Worker — /manutencao nunca é servida do cache', () => {
  it('bumpa a versão do cache (invalida caches antigos com a página sem gate)', () => {
    const { sw } = createHarness();
    expect(sw.CACHE_VERSION).toMatch(/^v\d+$/);
    expect(sw.CACHE_VERSION).not.toBe('v3');
    expect(Number(sw.CACHE_VERSION.slice(1))).toBeGreaterThanOrEqual(4);
    expect(sw.PAGES_CACHE).toBe(`estudemarxismo-pages-${sw.CACHE_VERSION}`);
  });

  it('não precacheia nenhuma URL de /manutencao', () => {
    const { sw } = createHarness();
    expect(sw.CORE_PRECACHE.filter((url) => url.includes('manutencao'))).toEqual([]);
    expect(sw.CORE_PRECACHE).toContain(sw.OFFLINE_URL);
  });

  describe('isRuntimeStateRoute', () => {
    const { sw } = createHarness();

    it('reconhece /manutencao com e sem barra, com subrotas e index', () => {
      for (const pathname of [
        '/manutencao',
        '/manutencao/',
        '/manutencao/index.html',
        '/manutencao/qualquer/coisa',
      ]) {
        expect(sw.isRuntimeStateRoute(pathname), pathname).toBe(true);
      }
    });

    it('não captura rotas parecidas nem o resto do site', () => {
      for (const pathname of ['/', '/manutencaozinho', '/textos/manutencao', '/offline/']) {
        expect(sw.isRuntimeStateRoute(pathname), pathname).toBe(false);
      }
    });
  });

  it('ignora a cópia cacheada e busca na rede com cache: no-store', async () => {
    const harness = createHarness();
    const cache = seedStaleMaintenancePage(harness);

    const response = await dispatchFetch(harness, new Request(MAINTENANCE_URL));

    expect(response).toBeDefined();
    expect(await response!.text()).toBe(`NETWORK:${MAINTENANCE_URL}`);
    // O fetch do SW nunca aceita cache HTTP (só a rede pode decidir o conteúdo).
    expect(harness.fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = harness.fetchMock.mock.calls[0] as [Request, RequestInit];
    expect(init.cache).toBe('no-store');
    // E a cópia velha continua no cache apenas porque não foi tocada: nunca é servida.
    expect(await cache.match(MAINTENANCE_URL)).toBeDefined();
  });

  it('nunca grava /manutencao no cache de páginas (nem na segunda visita)', async () => {
    const harness = createHarness();
    const cache = seedStaleMaintenancePage(harness);

    await dispatchFetch(harness, new Request(MAINTENANCE_URL));
    const cacheAfterFirst = harness.stores.get(harness.sw.PAGES_CACHE)!;
    expect(await cacheAfterFirst.keys()).toEqual([MAINTENANCE_URL]);

    // Segunda visita (sem hard reload): continua sendo rede, nunca cache.
    harness.fetchMock.mockClear();
    const second = await dispatchFetch(harness, new Request(MAINTENANCE_URL));
    expect(await second!.text()).toBe(`NETWORK:${MAINTENANCE_URL}`);
    expect(harness.fetchMock).toHaveBeenCalledTimes(1);
    expect(await cache.keys()).toEqual([MAINTENANCE_URL]);
  });

  it('sem rede entrega o fallback /offline/ — jamais a página velha', async () => {
    const harness = createHarness({
      fetchImpl: async () => {
        throw new TypeError('Failed to fetch');
      },
    });
    const cache = seedStaleMaintenancePage(harness);
    await cache.put(
      `${ORIGIN}/offline/`,
      new Response('<html>OFFLINE EDITORIAL</html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      }),
    );

    const response = await dispatchFetch(harness, new Request(MAINTENANCE_URL));

    expect(await response!.text()).toBe('<html>OFFLINE EDITORIAL</html>');
  });

  it('sem rede e sem /offline/ cacheada entrega o HTML inline 503 (não a página velha)', async () => {
    const harness = createHarness({
      fetchImpl: async () => {
        throw new TypeError('Failed to fetch');
      },
    });
    seedStaleMaintenancePage(harness);

    const response = await dispatchFetch(harness, new Request(MAINTENANCE_URL));

    expect(response!.status).toBe(503);
    const html = await response!.text();
    expect(html).toContain('Você está offline');
    expect(html).not.toContain('PAGINA VELHA');
  });

  it('a rota de manutenção nunca cai no stale-while-revalidate (rede de segurança interna)', async () => {
    const { sw } = createHarness();
    const cache = new FakeCache();
    await cache.put(MAINTENANCE_URL, new Response(STALE_PAGE_BODY));

    const response = await sw.staleWhileRevalidatePage(
      new Request(MAINTENANCE_URL),
      true,
    );

    expect(await response.text()).toBe(`NETWORK:${MAINTENANCE_URL}`);
  });

  it('purga cópias antigas de /manutencao do cache de páginas no activate', async () => {
    const harness = createHarness();
    const cache = seedStaleMaintenancePage(harness);
    await cache.put(`${ORIGIN}/manutencao`, new Response(STALE_PAGE_BODY));
    await cache.put(`${ORIGIN}/textos/outro/`, new Response('<html>ok</html>'));

    await harness.sw.purgeRuntimeStateRoutes();

    const remaining = await cache.keys();
    expect(remaining).not.toContain(MAINTENANCE_URL);
    expect(remaining).not.toContain(`${ORIGIN}/manutencao`);
    // Rotas comuns permanecem intactas (leitura offline preservada).
    expect(remaining).toContain(`${ORIGIN}/textos/outro/`);
  });

  it('não interfere nas rotas normais (leitura offline continua funcionando)', async () => {
    const harness = createHarness();
    const url = `${ORIGIN}/textos/o-capital/`;
    const cache = new FakeCache();
    await cache.put(url, new Response('<html>TEXTO CACHEADO</html>'));
    harness.stores.set(harness.sw.PAGES_CACHE, cache);

    const response = await dispatchFetch(harness, new Request(url));

    expect(await response!.text()).toBe('<html>TEXTO CACHEADO</html>');
  });
});
