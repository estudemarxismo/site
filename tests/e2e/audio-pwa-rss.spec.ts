import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function blockingViolations(page: Page) {
  const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: axePage }).analyze();
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

test.describe('Player de Áudio, PWA Offline & Feed RSS (#23)', () => {
  test('player de leitura em voz alta abre pelo cabeçalho, narra parágrafos, salva velocidade e tem 0 violações axe nos 3 temas', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const spoken: Array<{ text: string; rate: number }> = [];
      (window as unknown as { __spokenLog: typeof spoken }).__spokenLog = spoken;

      class MockUtterance {
        text: string;
        lang = 'pt-BR';
        rate = 1;
        voice: unknown = null;
        onend: (() => void) | null = null;
        onerror: ((ev: unknown) => void) | null = null;
        constructor(text: string) {
          this.text = text;
        }
      }

      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        configurable: true,
        writable: true,
        value: MockUtterance,
      });
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        writable: true,
        value: {
          paused: false,
          speak(u: { text: string; rate: number }) {
            spoken.push({ text: u.text, rate: u.rate });
          },
          cancel() {},
          pause() {
            this.paused = true;
          },
          resume() {
            this.paused = false;
          },
          getVoices() {
            return [
              {
                voiceURI: 'voz-maria',
                lang: 'pt-BR',
                localService: true,
                name: 'Maria',
              },
              {
                voiceURI: 'voz-daniel',
                lang: 'pt-BR',
                localService: true,
                name: 'Daniel',
              },
            ];
          },
        },
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/estudo/o-capital-a-mercadoria/', { waitUntil: 'networkidle' });

    const audioBtn = page.getByTestId('header-audio-btn');
    await expect(audioBtn).toBeVisible();
    await audioBtn.click();

    const panel = page.getByTestId('audio-reader-panel');
    await expect(panel).toBeVisible();
    await expect(page.getByTestId('audio-segment-counter')).toContainText('Trecho 1 de');

    await page.getByTestId('audio-play-pause-btn').click();
    await expect(page.locator('#texto-estudo [data-audio-active="true"]')).toHaveCount(1);

    await page.getByTestId('audio-speed-select').selectOption('1.5');
    await page.getByTestId('audio-voice-select').selectOption('voz-daniel');
    await page.getByTestId('audio-next-btn').click();
    await expect(page.getByTestId('audio-segment-counter')).toContainText('Trecho 2 de');

    const spokenCount = await page.evaluate(
      () => (window as unknown as { __spokenLog: unknown[] }).__spokenLog.length,
    );
    expect(spokenCount).toBeGreaterThanOrEqual(2);

    // Audita acessibilidade com o player aberto nos 3 temas (Papel, Arquivo e Sépia)
    for (const theme of ['papel', 'dark', 'sepia'] as const) {
      await page.evaluate((t) => window.localStorage.setItem('estudemarxismo:theme', t), theme);
      await page.reload({ waitUntil: 'networkidle' });
      await page.getByTestId('header-audio-btn').click();
      await expect(page.getByTestId('audio-reader-panel')).toBeVisible();
      await expect(page.getByTestId('audio-speed-select')).toHaveValue('1.5');
      await expect(page.getByTestId('audio-voice-select')).toHaveValue('voz-daniel');
      expect(await blockingViolations(page)).toEqual([]);
    }
  });

  test('exibe fallback acessível sem erros quando Web Speech API não existe (inclusive em mobile 375px)', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });

    await page.addInitScript(() => {
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        writable: true,
        value: undefined,
      });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        configurable: true,
        writable: true,
        value: undefined,
      });
    });

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/estudo/manifesto-do-partido-comunista/', { waitUntil: 'networkidle' });
    await page.getByTestId('header-audio-btn').click();

    await expect(page.getByTestId('audio-speech-fallback')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(consoleErrors).toEqual([]);
  });

  test('Feed RSS (/rss.xml) entrega XML válido com textos, análises, trilhas e autodiscovery no <head>', async ({
    page,
    request,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
      'href',
      '/rss.xml',
    );
    await expect(page.getByTestId('footer-rss-link')).toHaveAttribute('href', '/rss.xml');

    const res = await request.get('/rss.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">');
    expect(xml).toContain('<language>pt-BR</language>');
    expect(xml).toContain('https://estudemarxismo.com.br/estudo/o-capital-a-mercadoria/');
    expect(xml).toContain('https://estudemarxismo.com.br/analises/como-ler-o-capital/');
    expect(xml).toContain('https://estudemarxismo.com.br/trilhas/primeiros-passos/');
  });

  test('PWA: manifest.webmanifest, ícones maskable, /sw.js, registro do Service Worker e página /offline/', async ({
    page,
    request,
  }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as {
      name: string;
      display: string;
      icons: Array<{ src: string; purpose?: string }>;
    };
    expect(manifest.name).toBe('Estude Marxismo');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);

    for (const icon of manifest.icons) {
      const iconRes = await request.get(icon.src);
      expect(iconRes.status(), `Ícone ${icon.src} deve responder 200`).toBe(200);
    }

    const swRes = await request.get('/sw.js');
    expect(swRes.status()).toBe(200);
    expect(await swRes.text()).toContain('estudemarxismo-pages-');

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      'href',
      '/manifest.webmanifest',
    );

    const swRegistered = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active);
    });
    expect(swRegistered).toBe(true);

    await page.goto('/offline/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('offline');
    expect(await blockingViolations(page)).toEqual([]);

    // Testa navegação offline real: rota visitada abre do cache, rota não visitada exibe /offline/
    await page.goto('/estudo/o-capital-a-mercadoria/', { waitUntil: 'networkidle' });
    await page.context().setOffline(true);
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1 })).toContainText('O Capital');

      await page.goto('/glossario/#forcas-produtivas', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1 })).toContainText(
        'Você está offline neste momento',
      );
    } finally {
      await page.context().setOffline(false);
    }
  });
});
