import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const FIXTURE = '/audio/fixture-silence.mp3';

// Lê a versão do cache direto de `public/sw.js` (copiado para `dist/` no build):
// um bump de `CACHE_VERSION` no SW não deve quebrar este teste.
const SW_SOURCE = fs.readFileSync(path.resolve('public/sw.js'), 'utf-8');
const CACHE_VERSION = /const CACHE_VERSION = '([^']+)'/.exec(SW_SOURCE)?.[1];
if (!CACHE_VERSION) throw new Error('CACHE_VERSION não encontrada em public/sw.js');
const AUDIO_CACHE = `estudemarxismo-audio-${CACHE_VERSION}`;

/**
 * Prova de que o Service Worker cacheia `/audio/*` e serve o episódio (MP3 opcional)
 * offline — incluindo `Range` (206), necessário para seek/streaming em Chromium.
 *
 * O fixture (`tests/fixtures/public/audio/fixture-silence.mp3`, MPEG-1 Layer III de ~1 s)
 * é servido apenas no harness de testes por `scripts/serve-dist.mjs` (overlay de fixtures),
 * portanto nunca vai ao build de produção.
 */
test.describe('PWA offline — cache de /audio/ (#43)', () => {
  test('cacheia o episódio no SW e o serve offline, inclusive com Range (206)', async ({
    page,
    context,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    // Garante Service Worker ativo e a página sob seu controle.
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload({ waitUntil: 'networkidle' });
    expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

    // 1) Primeira carga (online): popula o cache de áudio.
    const online = await page.evaluate(async (url) => {
      const res = await fetch(url);
      return { status: res.status, bytes: (await res.arrayBuffer()).byteLength };
    }, FIXTURE);
    expect(online.status).toBe(200);
    expect(online.bytes).toBeGreaterThan(0);

    const cachedOnline = await page.evaluate(
      async ({ url, cacheName }) => {
        const cache = await caches.open(cacheName);
        const hit = await cache.match(new Request(url));
        return hit ? (await hit.arrayBuffer()).byteLength : 0;
      },
      { url: FIXTURE, cacheName: AUDIO_CACHE },
    );
    expect(cachedOnline).toBe(online.bytes);

    // 2) Offline: o SW responde do cache.
    await context.setOffline(true);
    try {
      const offline = await page.evaluate(async (url) => {
        const res = await fetch(url);
        return { status: res.status, bytes: (await res.arrayBuffer()).byteLength };
      }, FIXTURE);
      expect(offline.status).toBe(200);
      expect(offline.bytes).toBe(online.bytes);

      // 3) Range offline: o SW sintetiza 206 a partir do corpo cacheado.
      const ranged = await page.evaluate(async (url) => {
        const res = await fetch(url, { headers: { Range: 'bytes=0-9' } });
        return {
          status: res.status,
          contentRange: res.headers.get('content-range'),
          bytes: (await res.arrayBuffer()).byteLength,
        };
      }, FIXTURE);
      expect(ranged.status).toBe(206);
      expect(ranged.contentRange).toMatch(/^bytes 0-9\/\d+$/);
      expect(ranged.bytes).toBe(10);

      // 4) Elemento <audio> carrega o arquivo cacheado sem rede.
      const playable = await page.evaluate(
        async (url) =>
          await new Promise<boolean>((resolve) => {
            const audio = new Audio();
            audio.preload = 'metadata';
            audio.addEventListener('loadedmetadata', () => resolve(true), { once: true });
            audio.addEventListener('error', () => resolve(false), { once: true });
            audio.src = url;
            setTimeout(() => resolve(false), 4000);
          }),
        FIXTURE,
      );
      expect(playable).toBe(true);
    } finally {
      await context.setOffline(false);
    }
  });
});
