// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import ContentImage from '../../src/components/mdx/ContentImage.astro';

/**
 * Testa o componente de conteúdo (issue `#47`) renderizando o `.astro` com a
 * Container API do Astro — sem navegador, sem build. Cobre:
 *  - degradação para `<img>` quando não há variantes (compatibilidade total);
 *  - `<picture>` (avif → webp → fallback) quando há variantes;
 *  - dimensões explícitas (anti-CLS) e defaults `loading`/`decoding`;
 *  - `priority` (hero/LCP) → `loading="eager"` + `fetchpriority="high"`.
 */
describe('ContentImage.astro (MDX <img> override)', () => {
  let container: Awaited<ReturnType<typeof AstroContainer.create>>;

  beforeAll(async () => {
    container = await AstroContainer.create();
  });

  it('sem variantes → degrada para <img> com dimensões e lazy/async', async () => {
    const html = await container.renderToString(ContentImage, {
      props: {
        src: '/media/inexistente.jpg',
        alt: 'Exemplo',
        width: 1200,
        height: 630,
        class: 'rounded',
      },
    });

    expect(html).not.toContain('<picture');
    expect(html).toContain('<img');
    expect(html).toContain('src="/media/inexistente.jpg"');
    expect(html).toContain('alt="Exemplo"');
    expect(html).toContain('width="1200"');
    expect(html).toContain('height="630"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('decoding="async"');
    expect(html).toContain('class="rounded"');
  });

  it('com variantes avif+webp → emite <picture> na ordem avif → webp → original', async () => {
    const html = await container.renderToString(ContentImage, {
      props: {
        src: '/media/foo.jpg',
        alt: 'Gráfico',
        width: 800,
        height: 600,
        variants: { avif: '/media/foo.avif', webp: '/media/foo.webp' },
      },
    });

    expect(html).toContain('<picture');
    const avif = html.indexOf('type="image/avif"');
    const webp = html.indexOf('type="image/webp"');
    const img = html.indexOf('<img');
    expect(avif).toBeGreaterThan(-1);
    expect(webp).toBeGreaterThan(-1);
    expect(avif).toBeLessThan(webp);
    expect(webp).toBeLessThan(img);
    expect(html).toContain('srcset="/media/foo.avif"');
    expect(html).toContain('srcset="/media/foo.webp"');
    expect(html).toContain('src="/media/foo.jpg"');
    // dimensões continuam no <img> de fallback (anti-CLS)
    expect(html).toContain('width="800"');
    expect(html).toContain('height="600"');
  });

  it('só a variante webp → <picture> com um único <source type="image/webp">', async () => {
    const html = await container.renderToString(ContentImage, {
      props: {
        src: '/media/foo.png',
        alt: 'Somente webp',
        width: 400,
        height: 300,
        variants: { webp: '/media/foo.webp' },
      },
    });

    expect(html).toContain('<picture');
    expect(html).not.toContain('type="image/avif"');
    expect(html).toContain('type="image/webp"');
    expect(html).toContain('src="/media/foo.png"');
  });

  it('priority → loading="eager" + fetchpriority="high" (hero/LCP)', async () => {
    const html = await container.renderToString(ContentImage, {
      props: {
        src: '/media/hero.jpg',
        alt: 'Hero',
        width: 1600,
        height: 900,
        priority: true,
      },
    });

    expect(html).toContain('loading="eager"');
    expect(html).toContain('fetchpriority="high"');
  });

  it('preserva atributos extras do markdown (ex.: title)', async () => {
    const html = await container.renderToString(ContentImage, {
      props: {
        src: '/media/foo.jpg',
        alt: 'Com título',
        width: 100,
        height: 100,
        title: 'Legenda',
      },
    });

    expect(html).toContain('title="Legenda"');
  });
});

/**
 * Autodetecção real (build time): cria arquivos temporários em `public/` para
 * provar que o componente detecta as variantes pelo filesystem — sem o prop
 * `variants` — e limpa tudo ao final.
 */
describe('ContentImage.astro · autodetecção de variantes em public/', () => {
  const relDir = '__imgtest__';
  const absDir = path.resolve(process.cwd(), 'public', relDir);

  beforeAll(() => {
    fs.mkdirSync(absDir, { recursive: true });
    // Só as variantes precisam existir; o original é referenciado pelo src.
    fs.writeFileSync(path.join(absDir, 'figura.avif'), 'avif');
    fs.writeFileSync(path.join(absDir, 'figura.webp'), 'webp');
  });

  afterAll(() => {
    fs.rmSync(absDir, { recursive: true, force: true });
  });

  it('detecta avif+webp no disco e emite <picture> sem receber o prop variants', async () => {
    const c = await AstroContainer.create();
    const html = await c.renderToString(ContentImage, {
      props: { src: `/${relDir}/figura.jpg`, alt: 'Auto', width: 640, height: 480 },
    });

    expect(html).toContain('<picture');
    expect(html).toContain(`srcset="/${relDir}/figura.avif"`);
    expect(html).toContain(`srcset="/${relDir}/figura.webp"`);
    expect(html).toContain(`src="/${relDir}/figura.jpg"`);
  });

  it('sem os arquivos no disco, degrada para <img> simples', async () => {
    const c = await AstroContainer.create();
    const html = await c.renderToString(ContentImage, {
      props: { src: `/${relDir}/ausente.jpg`, alt: 'Ausente', width: 640, height: 480 },
    });

    expect(html).not.toContain('<picture');
    expect(html).toContain('<img');
    expect(html).toContain(`src="/${relDir}/ausente.jpg"`);
  });
});
