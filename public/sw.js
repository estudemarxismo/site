/* Service Worker enxuto — Estude Marxismo (PWA Offline, zero telemetria)
 * - Cache-first para assets imutáveis e fontes (/_astro/*, /fonts/*, /brand/*, /icons/*, /pagefind/*)
 * - Stale-while-revalidate para páginas HTML visitadas (leitura offline no celular/transporte)
 * - Fallback editorial /offline/ quando sem rede em rota ainda não visitada
 * - Áudio (/audio/*): cache-first com orçamento limitado (LRU) e suporte a Range (MP3 offline)
 * - Rotas sensíveis a ESTADO EM RUNTIME (/manutencao): NUNCA cacheadas — network-only
 *   (ver RUNTIME_STATE_ROUTE_RE e docs/DEPLOY.md §7.1)
 */

const CACHE_VERSION = 'v4';
const ASSETS_CACHE = `estudemarxismo-assets-${CACHE_VERSION}`;
const PAGES_CACHE = `estudemarxismo-pages-${CACHE_VERSION}`;
const AUDIO_CACHE = `estudemarxismo-audio-${CACHE_VERSION}`;
const OFFLINE_URL = '/offline/';

// Chave sintética (fora de /audio/) onde guardamos o índice LRU dos episódios em cache.
const AUDIO_INDEX_KEY = '/__em-audio-index__';

// Orçamento explícito do cache de áudio: no máximo 10 arquivos e 50 MB no total.
// Ao estourar qualquer limite, os episódios menos recentemente usados são descartados (LRU).
const AUDIO_MAX_ENTRIES = 10;
const AUDIO_MAX_BYTES = 50 * 1024 * 1024;

const CORE_PRECACHE = ['/', OFFLINE_URL, '/manifest.webmanifest', '/favicon.svg'];

const IMMUTABLE_ASSET_RE =
  /^\/(_astro|fonts|brand|icons|pagefind)\/|^\/(favicon\.svg|manifest\.webmanifest)$/;

/**
 * Rotas sensíveis a ESTADO EM RUNTIME: o conteúdo estático delas só decide o que
 * fazer depois de consultar o CMS (ex.: `/manutencao` redireciona para `/` quando a
 * manutenção já foi desligada). Servir a cópia do cache prenderia o visitante numa
 * tela obsoleta — o bug relatado pelo dono em 18/12/2026 ("só redireciona com
 * Ctrl+Shift+R"). Por isso estas rotas são 100% **network-only** no Service Worker
 * e levam `Cache-Control: no-store` em `public/_headers`.
 *
 * Ao adicionar uma nova rota desse tipo, inclua-a aqui E no `_headers` (ver
 * docs/DEPLOY.md §7.1).
 */
const RUNTIME_STATE_ROUTE_RE = /^\/manutencao(?:\/|$)/;

function isRuntimeStateRoute(pathname) {
  return RUNTIME_STATE_ROUTE_RE.test(pathname);
}

const AUDIO_MIME_BY_EXT = {
  mp3: 'audio/mpeg',
  opus: 'audio/opus',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  wav: 'audio/wav',
  webm: 'audio/webm',
};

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
  const validCaches = new Set([ASSETS_CACHE, PAGES_CACHE, AUDIO_CACHE]);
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
      .then(() => purgeRuntimeStateRoutes())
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

function guessAudioMime(pathname) {
  const ext = pathname.split('.').pop()?.toLowerCase() ?? '';
  return AUDIO_MIME_BY_EXT[ext] ?? 'audio/mpeg';
}

/**
 * Interpreta um header `Range` (`bytes=start-end`, `bytes=start-` ou `bytes=-suffix`).
 * Retorna `{ start, end }` (end inclusivo) ou `{ unsatisfiable: true }` quando o início
 * excede o tamanho, ou `null` quando o header é inválido/ausente.
 */
function parseRangeHeader(header, totalSize) {
  if (!header) return null;
  const match = /bytes=(\d*)-(\d*)/.exec(String(header).trim());
  if (!match) return null;
  const [, startRaw, endRaw] = match;
  if (startRaw === '' && endRaw === '') return null;

  let start;
  let end;
  if (startRaw === '') {
    const suffix = Number(endRaw);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  } else {
    start = Number(startRaw);
    end = endRaw === '' ? totalSize - 1 : Number(endRaw);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  if (start >= totalSize) return { unsatisfiable: true };
  if (start > end) return null;
  end = Math.min(end, totalSize - 1);
  return { start, end };
}

/**
 * Monta a resposta de um arquivo de áudio a partir do corpo já em memória,
 * respondendo `206 Partial Content` quando o cliente pede um Range (necessário
 * para o seek/streaming de MP3 em navegadores Chromium).
 */
function buildAudioResponse(rangeHeader, buffer, contentType) {
  const total = buffer.byteLength;
  const baseHeaders = { 'Content-Type': contentType, 'Accept-Ranges': 'bytes' };

  if (!rangeHeader) {
    return new Response(buffer, {
      status: 200,
      headers: { ...baseHeaders, 'Content-Length': String(total) },
    });
  }

  const parsed = parseRangeHeader(rangeHeader, total);
  if (parsed && parsed.unsatisfiable) {
    return new Response(null, {
      status: 416,
      statusText: 'Range Not Satisfiable',
      headers: { 'Content-Range': `bytes */${total}`, 'Accept-Ranges': 'bytes' },
    });
  }
  if (!parsed) {
    return new Response(buffer, {
      status: 200,
      headers: { ...baseHeaders, 'Content-Length': String(total) },
    });
  }

  const { start, end } = parsed;
  const chunk = buffer.slice(start, end + 1);
  return new Response(chunk, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': contentType,
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': String(chunk.byteLength),
      'Accept-Ranges': 'bytes',
    },
  });
}

function audioOfflineResponse() {
  return new Response('Episódio de áudio indisponível sem conexão.', {
    status: 503,
    statusText: 'Service Unavailable',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

async function readAudioIndex(cache) {
  try {
    const res = await cache.match(AUDIO_INDEX_KEY, { ignoreVary: true });
    if (!res) return [];
    const data = await res.json();
    return Array.isArray(data) ? data.filter((e) => e && typeof e.key === 'string') : [];
  } catch {
    return [];
  }
}

async function writeAudioIndex(cache, entries) {
  try {
    await cache.put(
      AUDIO_INDEX_KEY,
      new Response(JSON.stringify(entries), {
        headers: { 'Content-Type': 'application/json' },
      }),
    );
  } catch {
    // Índice é apenas otimização de orçamento; falha é ignorada silenciosamente.
  }
}

/**
 * Aplica a política LRU: mantém no máximo `AUDIO_MAX_ENTRIES` arquivos e
 * `AUDIO_MAX_BYTES` no total, descartando os mais antigos (do fim da lista).
 */
async function trimAudioIndex(cache, entries) {
  let total = entries.reduce((sum, e) => sum + (Number(e.size) || 0), 0);
  while (entries.length > AUDIO_MAX_ENTRIES || total > AUDIO_MAX_BYTES) {
    const oldest = entries.pop();
    if (!oldest) break;
    total -= Number(oldest.size) || 0;
    try {
      await cache.delete(oldest.key, { ignoreVary: true });
    } catch {
      // ignore
    }
  }
  return entries;
}

async function putAudio(cache, key, buffer, contentType) {
  try {
    await cache.put(
      key,
      new Response(buffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(buffer.byteLength),
        },
      }),
    );
  } catch {
    return;
  }

  const entries = await readAudioIndex(cache);
  const reordered = [{ key, size: buffer.byteLength, at: Date.now() }].concat(
    entries.filter((e) => e.key !== key),
  );
  const trimmed = await trimAudioIndex(cache, reordered);
  await writeAudioIndex(cache, trimmed);
}

async function touchAudioEntry(cache, key) {
  try {
    const entries = await readAudioIndex(cache);
    const found = entries.find((e) => e.key === key);
    if (!found) return;
    found.at = Date.now();
    const reordered = [found].concat(entries.filter((e) => e.key !== key));
    await writeAudioIndex(cache, reordered);
  } catch {
    // ignore
  }
}

/**
 * Estratégia de `/audio/*`: cache-first com orçamento (LRU) e suporte a Range.
 * - Sem Range: serve o arquivo inteiro do cache; em miss, baixa, guarda e serve.
 * - Com Range: serve `206` fatiado do corpo (cache ou rede); o download de
 *   preenchimento é sempre feito sem Range para armazenar o arquivo completo.
 * - Sem rede e sem cache: `503` gracioso.
 */
async function handleAudioRequest(request) {
  const url = new URL(request.url);
  const key = url.origin + url.pathname;
  const rangeHeader = request.headers.get('range');
  const cache = await caches.open(AUDIO_CACHE);

  const cached = await cache.match(key, { ignoreVary: true });
  if (cached) {
    await touchAudioEntry(cache, key);
    const buffer = await cached.arrayBuffer();
    const contentType = cached.headers.get('content-type') || guessAudioMime(url.pathname);
    return buildAudioResponse(rangeHeader, buffer, contentType);
  }

  try {
    // Baixa sempre a representação completa (ignora Range) para poder cachear o arquivo inteiro.
    const response = await fetch(key, { method: 'GET' });
    if (!response || !response.ok) {
      return response || audioOfflineResponse();
    }
    const buffer = await response.arrayBuffer();
    const contentType = response.headers.get('content-type') || guessAudioMime(url.pathname);
    // Não guarda arquivos maiores que o orçamento inteiro (evita leitura inútil de cache).
    if (buffer.byteLength > 0 && buffer.byteLength <= AUDIO_MAX_BYTES) {
      await putAudio(cache, key, buffer, contentType);
    }
    return buildAudioResponse(rangeHeader, buffer, contentType);
  } catch {
    return audioOfflineResponse();
  }
}

/**
 * Fallback editorial quando não há rede e a rota não está no cache: a página
 * `/offline/` (precacheada) ou, em último caso, o HTML inline equivalente.
 */
async function offlineFallbackResponse() {
  try {
    const cache = await caches.open(PAGES_CACHE);
    const offlineFallback = await cache.match(OFFLINE_URL, {
      ignoreSearch: true,
      ignoreVary: true,
    });
    if (offlineFallback) return offlineFallback;
  } catch {
    // Cache indisponível (ex.: contexto restrito) ⇒ HTML inline abaixo.
  }

  return new Response(INLINE_OFFLINE_HTML, {
    status: 503,
    statusText: 'Service Unavailable',
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/**
 * Rotas sensíveis a estado em runtime (`/manutencao`): **network-only**.
 *
 * - Sempre busca na rede com `cache: 'no-store'` (nem o cache HTTP do navegador
 *   pode devolver uma versão anterior da página).
 * - Nunca lê nem grava no cache do SW: a versão antiga da tela de manutenção
 *   jamais volta a ser servida (era exatamente o bug: `Ctrl+Shift+R` funcionava
 *   porque só ele contornava o Service Worker).
 * - Sem rede, entrega o fallback `/offline/` — nunca a cópia cacheada da rota.
 */
async function fetchRuntimeStateRoute(request) {
  try {
    return await fetch(request, { cache: 'no-store' });
  } catch {
    return offlineFallbackResponse();
  }
}

/**
 * Descarta qualquer cópia de rota sensível a estado que uma versão anterior do SW
 * tenha guardado no cache de páginas (defesa em profundidade: o bump de
 * `CACHE_VERSION` já descarta os caches antigos por inteiro).
 */
async function purgeRuntimeStateRoutes() {
  try {
    const cache = await caches.open(PAGES_CACHE);
    await Promise.all(
      ['/manutencao', '/manutencao/', `${self.location.origin}/manutencao/`].map((key) =>
        cache.delete(key, { ignoreVary: true }),
      ),
    );
  } catch {
    // Sem cache disponível: nada a purgar.
  }
}

async function staleWhileRevalidatePage(request, isHtmlRequest) {
  // Rede de segurança (nunca deve acontecer: o listener de fetch desvia as rotas
  // sensíveis a estado antes de chegar aqui). Se chegar, não toca no cache.
  if (isRuntimeStateRoute(new URL(request.url).pathname)) {
    return fetchRuntimeStateRoute(request);
  }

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
    return offlineFallbackResponse();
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

  // Rotas sensíveis a estado em runtime: network-only, nunca cache-first.
  if (isRuntimeStateRoute(url.pathname)) {
    event.respondWith(fetchRuntimeStateRoute(request));
    return;
  }

  if (url.pathname.startsWith('/audio/')) {
    event.respondWith(handleAudioRequest(request));
    return;
  }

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

// Ganchos internos expostos para testes unitários no harness (Vitest/jsdom).
// Não afetam o comportamento em produção além de manter referências vivas.
self.__estudeAudioSw = {
  AUDIO_CACHE,
  AUDIO_MAX_ENTRIES,
  AUDIO_MAX_BYTES,
  AUDIO_INDEX_KEY,
  parseRangeHeader,
  buildAudioResponse,
  trimAudioIndex,
  handleAudioRequest,
};

// Ganchos das rotas sensíveis a estado em runtime (`/manutencao`).
self.__estudeRuntimeStateSw = {
  CACHE_VERSION,
  PAGES_CACHE,
  OFFLINE_URL,
  CORE_PRECACHE,
  RUNTIME_STATE_ROUTE_RE,
  isRuntimeStateRoute,
  fetchRuntimeStateRoute,
  purgeRuntimeStateRoutes,
  staleWhileRevalidatePage,
};
