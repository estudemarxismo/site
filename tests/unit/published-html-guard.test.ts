// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  collectInlineScriptHashes,
  hashInlineScript,
  inspectHtmlDocument,
} from '../../scripts/lib/published-html-guard.mjs';

/**
 * Gate de publicação (achado **S1/S2**, card `t_8dbea73b`): depois do build,
 * todo `<script>` do `dist` precisa ser JSON-LD válido/escapado, bundle próprio
 * ou um inline conhecido (sha256 em allowlist). Qualquer `on*=` ou
 * `javascript:` também derruba o build.
 */

const benign = `<!doctype html><html><head>
<script type="application/ld+json">{"@type":"Book","headline":"Ok \\u003c/script"}</script>
<script src="/_astro/ClientRouter.abc123.js" type="module"></script>
<script>(function(){self.Astro=self.Astro||{}})();</script>
</head><body><div class="reading-prose"><p>texto</p></div></body></html>`;

const benignAllowlist = new Set([hashInlineScript('(function(){self.Astro=self.Astro||{}})();')]);

const inspect = (html: string, allowlist: Set<string> = benignAllowlist): string[] =>
  inspectHtmlDocument(html, { page: '/analises/teste/', allowedInlineHashes: allowlist });

describe('inspectHtmlDocument — documento legítimo', () => {
  it('aceita JSON-LD, bundle próprio e inline conhecido', () => {
    expect(inspect(benign)).toEqual([]);
  });
});

describe('inspectHtmlDocument — JSON-LD (S1)', () => {
  it('rejeita JSON-LD que fecha o bloco e injeta script', () => {
    const html = `<html><head><script type="application/ld+json">{"headline":"x</script><script>document.documentElement.dataset.xss=1</script>"}</script></head></html>`;
    const problems = inspect(html);
    expect(problems.join('\n')).toMatch(/JSON-LD/i);
  });

  it('rejeita JSON-LD com `<` mesmo quando o JSON é válido', () => {
    const html = `<script type="application/ld+json">{"headline":"a < b"}</script>`;
    expect(inspect(html).join('\n')).toMatch(/JSON-LD/i);
  });

  it('rejeita JSON-LD malformado', () => {
    const html = `<script type="application/ld+json">{headline: "x"}</script>`;
    expect(inspect(html).join('\n')).toMatch(/JSON-LD/i);
  });
});

describe('inspectHtmlDocument — scripts fora do esperado', () => {
  it('rejeita script inline desconhecido (payload injetado)', () => {
    const html = benign.replace(
      '<div class="reading-prose">',
      '<div class="reading-prose"><script>document.documentElement.dataset.bodyxss=1</script>',
    );
    const problems = inspect(html);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/script inline desconhecido/i);
  });

  it('rejeita script com src externo', () => {
    const html = benign.replace('/_astro/ClientRouter.abc123.js', 'https://evil.example/x.js');
    expect(inspect(html).join('\n')).toMatch(/src externo/i);
  });
});

describe('inspectHtmlDocument — atributos e URLs perigosos', () => {
  it('rejeita atributo de evento (on*) no HTML publicado', () => {
    const html = benign.replace('<p>texto</p>', '<p onclick="alert(1)">texto</p>');
    expect(inspect(html).join('\n')).toMatch(/onclick|atributo/i);
  });

  it('rejeita javascript: em href/src', () => {
    const html = benign.replace('<p>texto</p>', '<p><a href="javascript:alert(1)">x</a></p>');
    expect(inspect(html).join('\n')).toMatch(/javascript:/i);
  });
});

describe('inspectHtmlDocument — diferencial de parser', () => {
  it('não confunde payload de título dentro de atributo com um script real', () => {
    // Astro escapa `"` como `&quot;`: o texto abaixo é valor de atributo, inerte
    // (o navegador não interpreta tags dentro de aspas). Um regex ingênuo de
    // `<script>` acusaria falso positivo — daí a varredura ciente de aspas.
    const html = `<html><head><meta name="description" content="Probe </script><script>alert(1)</script> XSS"><title>a &lt;/title&gt; b</title></head><body><p>ok</p></body></html>`;
    expect(inspect(html)).toEqual([]);
  });

  it('ignora `</script>` dentro de string no corpo de um script conhecido', () => {
    const body = 'const tpl = "<div></div>";';
    const html = `<script>${body}</script>`;
    expect(inspect(html, new Set([hashInlineScript(body)]))).toEqual([]);
    expect(inspect(html).join('\n')).toMatch(/script inline desconhecido/i);
  });
});

describe('collectInlineScriptHashes — allowlist regenerável', () => {
  it('coleta só scripts inline (sem src) e ignora JSON-LD', () => {
    const extra = benign.replace(
      '</body>',
      '<script>(function(){self.Astro=self.Astro||{}})();</script></body>',
    );
    const hashes = collectInlineScriptHashes(extra);
    expect(hashes).toEqual([hashInlineScript('(function(){self.Astro=self.Astro||{}})();')]);
  });
});
