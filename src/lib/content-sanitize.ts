/**
 * Sanitização do HTML editorial no pipeline de Markdown/MDX.
 *
 * O corpo dos textos é renderizado por `<Content />` sem sanitização e a CSP do
 * site libera `'unsafe-inline'`: qualquer `<script>` ou atributo `on*` que
 * chegasse ao HTML executaria na página de todos os visitantes (achado **S2**
 * do review `site-publico`). Este plugin roda no processor **satteri** (o mesmo
 * que o Astro 7 usa para `.md` e `.mdx`) e aplica uma política de **allowlist**:
 *
 * - elementos perigosos (`script`, `style`, `iframe`, `object`, `form`, …) são
 *   **removidos**;
 * - atributos de evento (`on*`), `srcdoc` e URLs `javascript:`/`vbscript:`/
 *   `data:text/html` são **neutralizados**;
 * - componentes MDX e tags HTML cruas só passam se estiverem na allowlist
 *   (nome fora dela **falha o build** com mensagem explícita);
 * - em `.md`, HTML cru só é aceito para formatação inline (`<br>`, `<em>`, …).
 *
 * A defesa final é o gate de publicação (`scripts/check-published-html.mjs`),
 * que inspeciona o `dist` gerado.
 *
 * @module content-sanitize
 */

import type { Element } from 'hast';
import type {
  HastPluginDefinition,
  HastRaw,
  HastVisitorContext,
  MdxJsxAttributeUnion,
  MdxJsxFlowElementHast,
  MdxJsxTextElementHast,
} from 'satteri';

/**
 * Tags que nunca podem aparecer em conteúdo editorial: executam código,
 * carregam documentos/plugins ou enviam dados.
 */
export const BLOCKED_CONTENT_TAGS: readonly string[] = [
  'script',
  'style',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'form',
  'input',
  'button',
  'select',
  'option',
  'textarea',
  'base',
  'link',
  'meta',
  'template',
  'noscript',
  'svg',
  'math',
  'canvas',
  'portal',
];

/** Componentes MDX autorizados no corpo editorial (importados pelo próprio arquivo). */
export const ALLOWED_MDX_COMPONENTS: readonly string[] = [
  'Termo',
  'NotaRef',
  'NotaItem',
  'TextoParalelo',
];

/** Tags HTML cruas autorizadas quando escritas como JSX dentro do MDX. */
export const ALLOWED_MDX_HTML_TAGS: readonly string[] = [
  'a',
  'abbr',
  'article',
  'aside',
  'b',
  'blockquote',
  'br',
  'caption',
  'cite',
  'code',
  'col',
  'colgroup',
  'dd',
  'div',
  'dl',
  'dt',
  'em',
  'figcaption',
  'figure',
  'footer',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'i',
  'img',
  'kbd',
  'li',
  'main',
  'mark',
  'nav',
  'ol',
  'p',
  'pre',
  'q',
  's',
  'samp',
  'section',
  'small',
  'span',
  'strong',
  'sub',
  'sup',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'time',
  'tr',
  'u',
  'ul',
  'var',
];

/** Tags inline aceitas como HTML cru em arquivos `.md` (sem atributos). */
export const ALLOWED_RAW_HTML_TAGS: readonly string[] = [
  'b',
  'br',
  'cite',
  'code',
  'em',
  'hr',
  'i',
  'kbd',
  'mark',
  'q',
  's',
  'samp',
  'small',
  'strong',
  'sub',
  'sup',
  'u',
  'var',
];

/** Atributos cujo valor é uma URL e por isso passam pela checagem de esquema. */
const URL_ATTRIBUTES = new Set([
  'action',
  'cite',
  'data',
  'formaction',
  'href',
  'longdesc',
  'poster',
  'src',
  'xlink:href',
]);

/** Atributos que carregam HTML/JS de forma indireta e são sempre recusados. */
const FORBIDDEN_ATTRIBUTES = new Set(['srcdoc', 'set:html', 'set:text', 'dangerouslysetinnerhtml']);

const BLOCKED_TAG_SET = new Set(BLOCKED_CONTENT_TAGS);
const ALLOWED_COMPONENT_SET = new Set(ALLOWED_MDX_COMPONENTS);
const ALLOWED_MDX_HTML_SET = new Set(ALLOWED_MDX_HTML_TAGS);
const ALLOWED_RAW_HTML_SET = new Set(ALLOWED_RAW_HTML_TAGS);

const RAW_INLINE_ONLY = /^\s*(?:<\s*\/?\s*(?:[a-z][a-z0-9]*)\s*\/?>\s*)+$/i;
const RAW_TAG_NAME = /<\s*\/?\s*([a-z][a-z0-9]*)/gi;
const RAW_HTML_COMMENT = /^\s*<!--[\s\S]*-->\s*$/;
const DANGEROUS_SCHEME = /^(?:javascript|vbscript|data):/i;
const DANGEROUS_DATA_URL = /^data:\s*(?:text\/html|text\/javascript|application\/javascript)/i;

/**
 * Diz se um valor de atributo é uma URL que executa código ou embute documento.
 *
 * @param value Valor do atributo (qualquer tipo vindo do conteúdo).
 * @returns `true` para `javascript:`, `vbscript:` e `data:text/html|javascript`;
 * `false` para URLs relativas, `https:`, `mailto:`, `#anchor` e valores não-string.
 * @example
 * ```ts
 * isDangerousUrl('  JaVaScRiPt:alert(1)'); // true
 * isDangerousUrl('/estudo/o-capital/'); // false
 * ```
 */
export function isDangerousUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  // Remove espaços e caracteres de controle (`java\nscript:`), que o parser de URL ignora.
  const normalized = [...value]
    .filter((char) => char.charCodeAt(0) > 0x20)
    .join('')
    .toLowerCase();
  if (!normalized) return false;
  if (DANGEROUS_SCHEME.test(normalized)) {
    // `data:` só é perigoso quando o MIME é executável; imagens em data: seguem válidas.
    return !normalized.startsWith('data:') || DANGEROUS_DATA_URL.test(normalized);
  }
  return false;
}

function isEventAttribute(name: string): boolean {
  return /^on/i.test(name);
}

function fail(source: string, message: string): never {
  throw new Error(`[content-sanitize] ${message}${source ? ` (${source})` : ''}`);
}

/** Limpa propriedades de um elemento gerado pelo Markdown (aplica mutações no handle). */
function sanitizeElement(node: Readonly<Element>, ctx: HastVisitorContext): void {
  if (BLOCKED_TAG_SET.has(node.tagName)) {
    ctx.removeNode(node);
    return;
  }
  const properties = node.properties ?? {};
  for (const key of Object.keys(properties)) {
    if (isEventAttribute(key) || FORBIDDEN_ATTRIBUTES.has(key.toLowerCase())) {
      ctx.setProperty(node, key, Number.NaN);
      continue;
    }
    if (URL_ATTRIBUTES.has(key) && isDangerousUrl(properties[key])) {
      ctx.setProperty(node, key, '#');
    }
  }
}

/** Limpa um elemento JSX do MDX: allowlist de nome + atributos. */
function sanitizeMdxElement(
  node: Readonly<MdxJsxFlowElementHast> | Readonly<MdxJsxTextElementHast>,
  ctx: HastVisitorContext,
  location: string,
): void {
  const name = typeof node.name === 'string' ? node.name : '';
  if (name) {
    if (BLOCKED_TAG_SET.has(name.toLowerCase())) {
      ctx.removeNode(node);
      return;
    }
    const isComponent = /^[A-Z]/.test(name);
    const allowed = isComponent
      ? ALLOWED_COMPONENT_SET.has(name)
      : ALLOWED_MDX_HTML_SET.has(name.toLowerCase());
    if (!allowed) {
      fail(
        location,
        `${isComponent ? 'componente' : 'tag HTML'} "${name}" não está na allowlist de conteúdo ` +
          `(src/lib/content-sanitize.ts)`,
      );
    }
  }

  const attributes = node.attributes ?? [];
  const cleaned: MdxJsxAttributeUnion[] = [];
  let changed = false;
  for (const attribute of attributes) {
    if (attribute.type === 'mdxJsxExpressionAttribute') {
      fail(location, 'spread de atributos não é permitido no corpo editorial');
    }
    if (attribute.type !== 'mdxJsxAttribute') {
      cleaned.push(attribute);
      continue;
    }
    const attributeName = String(attribute.name);
    const lowered = attributeName.toLowerCase();
    if (isEventAttribute(attributeName)) {
      changed = true;
      continue;
    }
    if (FORBIDDEN_ATTRIBUTES.has(lowered)) {
      fail(location, `atributo "${attributeName}" não é permitido no corpo editorial`);
    }
    if (URL_ATTRIBUTES.has(lowered)) {
      if (attribute.value !== null && typeof attribute.value === 'object') {
        fail(location, `atributo "${attributeName}" não aceita expressão JS (use URL literal)`);
      }
      if (isDangerousUrl(attribute.value)) {
        cleaned.push({ ...attribute, value: '#' });
        changed = true;
        continue;
      }
    }
    cleaned.push(attribute);
  }
  if (changed) {
    // Ambos os tipos JSX carregam `attributes`; o cast só evita a união no overload.
    ctx.setField(node as Readonly<MdxJsxFlowElementHast>, 'attributes', cleaned);
  }
}

/**
 * Classifica um nó de HTML cru (`.md`): mantém formatação inline, remove
 * payload perigoso e recusa HTML de bloco fora da allowlist.
 */
function sanitizeRawHtml(
  value: string,
  ctx: HastVisitorContext,
  location: string,
  node: Readonly<HastRaw>,
): void {
  if (RAW_HTML_COMMENT.test(value)) return;
  if (RAW_INLINE_ONLY.test(value)) {
    for (const match of value.matchAll(RAW_TAG_NAME)) {
      if (!ALLOWED_RAW_HTML_SET.has(match[1]!.toLowerCase())) {
        fail(location, `tag <${match[1]}> não permitida em HTML cru de \`.md\``);
      }
    }
    return;
  }
  // Payload executável: neutraliza sem derrubar o build (a allowlist acima é o gate de autoria).
  ctx.removeNode(node);
  if (/<(?:script|style|iframe|object|embed|form)|\son[a-z]+\s*=|javascript:/i.test(value)) return;
  fail(location, `HTML cru não permitido em conteúdo: "${value.trim().slice(0, 60)}"`);
}

/**
 * Cria o plugin de sanitização de conteúdo para o processor satteri.
 *
 * Deve ser registrado em `markdown.processor` (`astro.config.mjs`), o que cobre
 * `.md` e `.mdx` de uma vez.
 *
 * @returns Definição de plugin hast pronta para `satteri({ hastPlugins: [...] })`.
 * @throws {Error} Em tempo de build, quando o conteúdo usa componente/tag fora
 * da allowlist, `set:html`/spread de atributos ou URL expressão em atributo de link.
 * @example
 * ```ts
 * import { satteri } from '@astrojs/markdown-satteri';
 * import { createContentSanitizePlugin } from './src/lib/content-sanitize';
 *
 * export default defineConfig({
 *   markdown: { processor: satteri({ hastPlugins: [createContentSanitizePlugin()] }) },
 * });
 * ```
 */
export function createContentSanitizePlugin(): HastPluginDefinition {
  return {
    name: 'content-sanitize',
    element: {
      filter: [],
      visit(node, ctx) {
        sanitizeElement(node, ctx);
      },
    },
    mdxJsxFlowElement: {
      filter: [],
      visit(node, ctx) {
        sanitizeMdxElement(node, ctx, ctx.fileURL ? String(ctx.fileURL) : 'MDX');
      },
    },
    mdxJsxTextElement: {
      filter: [],
      visit(node, ctx) {
        sanitizeMdxElement(node, ctx, ctx.fileURL ? String(ctx.fileURL) : 'MDX');
      },
    },
    raw(node, ctx) {
      sanitizeRawHtml(
        String(node.value ?? ''),
        ctx,
        ctx.fileURL ? String(ctx.fileURL) : 'Markdown',
        node,
      );
    },
  };
}
