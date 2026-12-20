// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import JsonLd from '../../src/components/JsonLd.astro';
import { serializeJsonLd } from '../../src/lib/json-ld';

/**
 * Regressão do achado **S1** do review `site-publico` (card `t_8dbea73b`):
 * o JSON-LD era emitido com `set:html={JSON.stringify(schema)}`, que não escapa
 * `<`. Um `titulo`/`resumo` editorial com `</script><script>…</script>` fechava
 * o bloco e executava (a CSP tem `'unsafe-inline'`).
 *
 * Estes testes provam que a serialização escapa o payload e que o componente
 * usado pelo `BaseLayout` emite JSON-LD válido e inerte.
 */

const XSS_TITLE =
  'Probe </script><script>document.documentElement.dataset.xss="1"</script> — Hegemonia';

describe('serializeJsonLd — JSON-LD inerte dentro de <script>', () => {
  it('escapa `</script>` no título sem corromper o JSON', () => {
    const schema = { '@type': 'Book', headline: XSS_TITLE };
    const serialized = serializeJsonLd(schema);

    // O payload que fechava o bloco não pode sobreviver literal.
    expect(serialized).not.toContain('</script');
    expect(serialized).not.toContain('<');
    expect(serialized).toContain('\\u003c/script');
    // Continua sendo JSON válido e fiel ao dado original.
    expect(JSON.parse(serialized)).toEqual(schema);
  });

  it('escapa `<`, `>` e `&` (evita fechamento de tag e entidades)', () => {
    const serialized = serializeJsonLd({ name: 'a < b > c & d' });
    expect(serialized).toBe('{"name":"a \\u003c b \\u003e c \\u0026 d"}');
    expect(JSON.parse(serialized)).toEqual({ name: 'a < b > c & d' });
  });

  it('escapa U+2028/U+2029 (quebram literais em contexto de script)', () => {
    const serialized = serializeJsonLd({ text: 'linha\u2028outra\u2029fim' });
    expect(serialized).not.toMatch(/[\u2028\u2029]/);
    expect(serialized).toContain('\\u2028');
    expect(serialized).toContain('\\u2029');
    expect(JSON.parse(serialized)).toEqual({ text: 'linha\u2028outra\u2029fim' });
  });

  it('preserva estruturas aninhadas (arrays, listas de breadcrumb)', () => {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://x/' },
        { '@type': 'ListItem', position: 2, name: '</script>', item: 'https://x/y/' },
      ],
    };
    const serialized = serializeJsonLd(schema);
    expect(serialized).not.toContain('</script');
    expect(JSON.parse(serialized)).toEqual(schema);
  });

  it('rejeita valor não serializável em vez de emitir "undefined"', () => {
    expect(() => serializeJsonLd(undefined)).toThrow(TypeError);
  });
});

describe('JsonLd.astro — emissão usada pelo BaseLayout', () => {
  it('renderiza o bloco application/ld+json escapado (payload do review não fecha a tag)', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(JsonLd, {
      props: {
        schemas: [
          { '@context': 'https://schema.org', '@type': 'ScholarlyArticle', headline: XSS_TITLE },
        ],
      },
    });

    expect(html).toContain('type="application/ld+json"');
    expect(html).not.toContain('</script><script>');

    const match = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/.exec(html);
    expect(match, 'bloco JSON-LD presente e fechado no primeiro </script>').not.toBeNull();
    // O payload continua como texto, mas sem `<`: não consegue fechar a tag.
    expect(match![1]).not.toContain('<');
    const payload = JSON.parse(match![1]!);
    expect(payload.headline).toBe(XSS_TITLE);
  });

  it('emite um bloco por schema, na ordem recebida', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(JsonLd, {
      props: { schemas: [{ '@type': 'WebSite' }, { '@type': 'BreadcrumbList' }] },
    });
    const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
    expect(blocks).toHaveLength(2);
    expect(JSON.parse(blocks[0]![1]!)).toEqual({ '@type': 'WebSite' });
    expect(JSON.parse(blocks[1]![1]!)).toEqual({ '@type': 'BreadcrumbList' });
  });

  it('não emite nada quando a lista está vazia', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(JsonLd, { props: { schemas: [] } });
    expect(html).not.toContain('application/ld+json');
  });
});

describe('BaseLayout — fiação do serializador seguro', () => {
  const layoutSource = fs.readFileSync(
    path.join(process.cwd(), 'src/layouts/BaseLayout.astro'),
    'utf8',
  );

  it('usa JsonLd/serializeJsonLd e não voltou ao `JSON.stringify` cru em set:html', () => {
    expect(layoutSource).toContain('<JsonLd');
    expect(layoutSource).not.toMatch(/set:html=\{JSON\.stringify/);
  });
});
