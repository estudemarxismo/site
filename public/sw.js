/* Service Worker enxuto — Estude Marxismo (PWA Offline, zero telemetria)
 * - Cache-first para assets imutáveis e fontes (/_astro/*, /fonts/*, /brand/*, /icons/*, /pagefind/*)
 * - Stale-while-revalidate para páginas HTML visitadas (leitura offline no celular/transporte)
 * - Fallback editorial /offline/ quando sem rede em rota ainda não visitada
 */

const CACHE_VERSION = 'v2';
const ASSETS_CACHE = `estudemarxismo-assets-${CACHE_VERSION}`;
const PAGES_CACHE = `estudemarxismo-pages-${CACHE_VERSION}`;
const OFFLINE_URL = '/offline/';

const CORE_PRECACHE = ['/', OFFLINE_URL, '/manifest.webmanifest', '/favicon.svg'];

const IMMUTABLE_ASSET_RE =
  /^\/(_astro|fonts|brand|icons|pagefind)\/|^\/(favicon\.svg|manifest\.webmanifest)$/;

const INLINE_OFFLINE_HTML = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Modo Offline — Estude Marxismo</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #faf6ef; color: #1a1918; margin: 0; padding: 3rem 1.5rem; }
      main { max-width: 38rem; margin: 0 auto; }
      a { color: #c41e3a; font-weight: 600; }
    </style>
  </head>
  <body>
    <main>
      <h1>Você está offline neste momento</h1>
      <p>Esta página ainda não foi salva no cache do seu aparelho. Todas as leituras que você já abriu antes continuam disponíveis.</p>
      <p><a href="/">Voltar ao Início</a></p>
    </main>
  </body>
</html>`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PAGES_CACHE)
      .then((cache) =>
        Promise.allSettled(
          CORE_PRECACHE.map(async (url) => {
            const res = await fetch(url, { cache: 'reload' });
            if (res && res.ok) {
              await cache.put(url, res);
            }
          }),
        ),
      )
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([ASSETS_CACHE, PAGES_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key.startsWith('estudemarxismo-') && !validCaches.has(key)) {
              return caches.delete(key);
            }
            return Promise.resolve(false);
          }),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function cacheFirstAsset(request) {
  const cache = await caches.open(ASSETS_CACHE);
  const cached = await cache.match(request, { ignoreVary: true });
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok && response.type === 'basic') {
    cache.put(request, response.clone()).catch(() => undefined);
  }
  return response;
}

async function staleWhileRevalidatePage(request, isHtmlRequest) {
  const cache = await caches.open(PAGES_CACHE);
  const cached = await cache.match(request, { ignoreVary: true });

  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok && response.type === 'basic') {
        cache.put(request, response.clone()).catch(() => undefined);
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }

  const networkResponse = await networkPromise;
  if (networkResponse) {
    return networkResponse;
  }

  if (isHtmlRequest) {
    const offlineFallback = await cache.match(OFFLINE_URL, {
      ignoreSearch: true,
      ignoreVary: true,
    });
    if (offlineFallback) return offlineFallback;

    return new Response(INLINE_OFFLINE_HTML, {
      status: 503,
      statusText: 'Service Unavailable',
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  return new Response('Sem conexão.', {
    status: 503,
    statusText: 'Service Unavailable',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;

  if (IMMUTABLE_ASSET_RE.test(url.pathname)) {
    event.respondWith(cacheFirstAsset(request));
    return;
  }

  const accept = request.headers.get('accept') || '';
  const looksLikeRoute = !url.pathname.split('/').pop()?.includes('.');
  const isHtmlRequest =
    request.mode === 'navigate' ||
    request.destination === 'document' ||
    accept.includes('text/html') ||
    (looksLikeRoute && url.pathname !== '/rss.xml');

  if (isHtmlRequest || url.pathname === '/rss.xml') {
    event.respondWith(staleWhileRevalidatePage(request, isHtmlRequest));
  }
});
