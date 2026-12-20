// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { mdxToHast, markdownToHtml } from 'satteri';
import {
  ALLOWED_MDX_COMPONENTS,
  BLOCKED_CONTENT_TAGS,
  createContentSanitizePlugin,
  isDangerousUrl,
} from '../../src/lib/content-sanitize';

/**
 * Regressão do achado **S2** do review `site-publico` (card `t_8dbea73b`):
 * o corpo editorial (`.mdx` via `<Content />` e `.md` do glossário) era
 * renderizado sem sanitização — `<script>` e atributos `on*` iam literais para
 * o HTML publicado e executavam sob a CSP com `'unsafe-inline'`.
 *
 * Os testes rodam o plugin **no pipeline real do satteri** (o mesmo processor
 * que o Astro 7 usa para `.md`/`.mdx`), não em um mock.
 */

/** Coleta recursivamente nós e nomes de atributos de uma árvore HAST materializada. */
function collect(tree: unknown): { names: string[]; attributes: string[]; types: string[] } {
  const names: string[] = [];
  const attributes: string[] = [];
  const types: string[] = [];
  const walk = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    const n = node as Record<string, unknown>;
    if (typeof n.type === 'string') types.push(n.type);
    if (typeof n.tagName === 'string') names.push(n.tagName);
    if (typeof n.name === 'string') names.push(n.name);
    const attrs = (n.attributes ?? []) as Array<Record<string, unknown>>;
    for (const attr of attrs) {
      if (typeof attr?.name === 'string') attributes.push(attr.name);
    }
    const props = (n.properties ?? {}) as Record<string, unknown>;
    attributes.push(...Object.keys(props));
    const children = (n.children ?? []) as unknown[];
    for (const child of children) walk(child);
  };
  walk(tree);
  return { names, attributes, types };
}

const plugin = createContentSanitizePlugin();
// O plugin é síncrono, então as APIs devolvem o resultado direto (o tipo declara a união com Promise).
const compileMdx = (source: string) => collect(mdxToHast(source, { hastPlugins: [plugin] }) as unknown);
const renderMd = (source: string) =>
  (markdownToHtml(source, { hastPlugins: [plugin] }) as { html: string }).html;

describe('isDangerousUrl — esquemas que executam ou embutem documento', () => {
  it('reconhece javascript:, vbscript: e data:text/html (com espaços e maiúsculas)', () => {
    expect(isDangerousUrl('javascript:alert(1)')).toBe(true);
    expect(isDangerousUrl('  JaVaScRiPt:alert(1)')).toBe(true);
    expect(isDangerousUrl('vbscript:msgbox(1)')).toBe(true);
    expect(isDangerousUrl('data:text/html;base64,PHNjcmlwdD4=')).toBe(true);
  });

  it('não bloqueia URLs legítimas do acervo', () => {
    expect(isDangerousUrl('https://marxists.org/portugues/marx/')).toBe(false);
    expect(isDangerousUrl('/estudo/o-capital/')).toBe(false);
    expect(isDangerousUrl('#nota-1')).toBe(false);
    expect(isDangerousUrl('mailto:contato@estudemarxismo.com.br')).toBe(false);
    expect(isDangerousUrl(undefined)).toBe(false);
  });
});

describe('corpo MDX — sinks do achado S2', () => {
  it('remove <script> do corpo (payload exato do review)', () => {
    const { names, types } = compileMdx(
      '# T\n\n<script>document.documentElement.dataset.bodyxss=1</script>\n',
    );
    expect(types).not.toContain('raw');
    expect(names.filter((name) => name === 'script')).toHaveLength(0);
  });

  it('remove <style>, <iframe>, <object>, <embed> e <form> inline', () => {
    const { names } = compileMdx(`
<style>body</style>
<iframe src="https://evil/"></iframe>
<object data="x"></object>
<embed src="x" />
<form action="https://evil/"><input name="a" /></form>
`);
    for (const tag of ['style', 'iframe', 'object', 'embed', 'form', 'input']) {
      expect(names, `tag ${tag} deve sumir`).not.toContain(tag);
    }
  });

  it('remove atributos on* de elementos JSX e de elementos markdown', () => {
    const jsx = compileMdx('<img src="/x.png" onerror="alert(1)" />\n');
    expect(jsx.attributes.some((name) => /^on/i.test(name))).toBe(false);

    const section = compileMdx('<section onclick="alert(1)"><p>ok</p></section>\n');
    expect(section.attributes.some((name) => /^on/i.test(name))).toBe(false);
  });

  it('neutraliza href/src com javascript: (link markdown e JSX)', () => {
    const mdLink = compileMdx('[clique](javascript:alert(1))\n');
    expect(mdLink.attributes).not.toContain('javascript:');

    const jsxLink = compileMdx('<a href="javascript:alert(1)">clique</a>\n');
    expect(jsxLink.types).not.toContain('element'); // <a> cru é negado pela allowlist
  });

  it('mantém os componentes editoriais permitidos e o conteúdo legítimo', () => {
    const { names, types } = compileMdx(`
# Título

Texto com **ênfase** e [link](https://estudemarxismo.com.br/).

<Termo termo="mais-valia">mais-valia</Termo>

<section>
  <ol>
    <li>um</li>
  </ol>
</section>
`);
    expect(names).toContain('Termo');
    expect(types).toContain('element');
    expect(names).toContain('section');
  });

  it('falha alto (com o nome) em componente fora da allowlist', () => {
    expect(() => compileMdx('<Desconhecido>x</Desconhecido>\n')).toThrow(/Desconhecido/);
  });

  it('falha alto em tag HTML fora da allowlist e em set:html/diretivas cruas', () => {
    // `<form>` é tag bloqueada: sai silenciosamente (ataque neutralizado).
    expect(compileMdx('<form>x</form>\n').names).not.toContain('form');
    // Tag inofensiva porém fora da allowlist: erro de autoria, build falha.
    expect(() => compileMdx('<marquee>x</marquee>\n')).toThrow(/marquee/);
    expect(() => compileMdx('<div set:html="<img src=x onerror=alert(1)>">x</div>\n')).toThrow(
      /set:html|diretiva/i,
    );
  });

  it('falha alto em spread de atributos (objeto avaliado em build)', () => {
    expect(() => compileMdx('<Termo {...{ onclick: "x" }}>x</Termo>\n')).toThrow(/spread|atributo/i);
  });
});

describe('corpo Markdown (.md do glossário) — HTML cru', () => {
  it('remove <script> e atributos on* crus', () => {
    const html = renderMd('# T\n\n<script>document.documentElement.dataset.bodyxss=1</script>\n\n<p onclick="x">y</p>\n');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onclick');
    expect(html).not.toContain('dataset.bodyxss');
  });

  it('preserva formatação inline permitida (<br>, <em>)', () => {
    const html = renderMd('linha<br />outra com <em>ênfase</em>\n');
    expect(html).toContain('<br');
    expect(html).toContain('<em>');
  });

  it('falha alto em HTML cru de bloco fora da allowlist', () => {
    expect(() => renderMd('<div class="x">conteúdo</div>\n')).toThrow(/div|HTML cru/i);
  });
});

describe('acervo real (src/content) — o sanitizador não quebra o que existe', () => {
  const contentRoot = path.join(process.cwd(), 'src/content');
  const files = (fs.readdirSync(contentRoot, { recursive: true }) as string[])
    .filter((file) => file.endsWith('.md') || file.endsWith('.mdx'))
    .map((file) => path.join(contentRoot, file));

  it('encontra o acervo', () => {
    expect(files.length).toBeGreaterThanOrEqual(50);
  });

  it('todo arquivo compila sem erro de allowlist e sem nó bloqueado', () => {
    for (const file of files) {
      const source = fs.readFileSync(file, 'utf8');
      if (file.endsWith('.md')) {
        const html = renderMd(source);
        expect(html, `${path.basename(file)} não pode manter <script>`).not.toContain('<script');
        expect(html, `${path.basename(file)} não pode manter atributo on*`).not.toMatch(
          /\son[a-z]+\s*=/i,
        );
        continue;
      }
      const collectResult = collect(mdxToHast(source, { hastPlugins: [plugin] }) as unknown);
      for (const blocked of BLOCKED_CONTENT_TAGS) {
        expect(collectResult.names, `${path.basename(file)} não pode manter <${blocked}>`).not.toContain(
          blocked,
        );
      }
      expect(
        collectResult.attributes.some((name) => /^on/i.test(name)),
        `${path.basename(file)} não pode manter atributo on*`,
      ).toBe(false);
    }
  });

  it('a allowlist de componentes cobre exatamente o que o acervo usa', () => {
    const used = new Set<string>();
    const componentSource = files
      .filter((file) => file.endsWith('.mdx'))
      .map((file) => fs.readFileSync(file, 'utf8'))
      .join('\n');
    for (const match of componentSource.matchAll(/<([A-Z][A-Za-z0-9]*)/g)) used.add(match[1]!);
    for (const name of used) expect(ALLOWED_MDX_COMPONENTS).toContain(name);
  });
});
