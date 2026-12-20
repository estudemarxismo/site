/**
 * Lógica do gate de publicação do site (`scripts/check-published-html.mjs`).
 *
 * O plugin de sanitização (`src/lib/content-sanitize.ts`) limpa o HTML durante
 * o build; este módulo **verifica o resultado** no `dist` — é a defesa final do
 * achado **S1/S2** do review `site-publico` (card `t_8dbea73b`):
 *
 * - todo bloco `application/ld+json` precisa ser JSON válido e sem `<`;
 * - todo `<script>` precisa ser bundle próprio (`/_astro/*`), beacon permitido
 *   pela CSP ou um inline **conhecido** (sha256 em `allowed-inline-scripts.json`);
 * - nenhum atributo `on*` nem URL `javascript:`/`vbscript:` pode sobrar no HTML.
 *
 * A varredura imita um tokenizador HTML: respeita aspas dentro de atributos e
 * trata `<script>`/`<style>` como conteúdo cru, para não confundir texto
 * escapado (ex.: um título que contém `</script>`) com marcação real.
 *
 * @module scripts/lib/published-html-guard
 */

import { createHash } from 'node:crypto';

/** Caminho do beacon do Cloudflare Insights já liberado na CSP (`public/_headers`). */
const ALLOWED_EXTERNAL_SCRIPT_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

/** Atributos cujo valor é uma URL (checagem de esquema executável). */
const URL_ATTRIBUTES = 'href|src|action|formaction|data|poster|xlink:href';

const EVENT_ATTRIBUTE = /(?:^|\s)on[a-z]+\s*=/i;
const EXECUTABLE_URL = /^\s*(?:javascript|vbscript)\s*:/i;
const EXECUTABLE_DATA_URL = /^\s*data:\s*(?:text\/html|text\/javascript|application\/javascript)/i;
const TAG_NAME = /^<\/?([a-zA-Z][a-zA-Z0-9-]*)/;
const RAW_TEXT_TAGS = new Set(['script', 'style']);

/**
 * Calcula o sha256 (hex) do conteúdo de um script inline.
 *
 * @param {string} content Conteúdo entre `<script>` e `</script>`.
 * @returns {string} Hash hexadecimal usado como identidade na allowlist.
 * @example
 * ```js
 * hashInlineScript('(function(){})();'); // '9f2c…'
 * ```
 */
export function hashInlineScript(content) {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

/**
 * Varre o HTML devolvendo as tags reais (fora de comentários e de corpos
 * `script`/`style`, que são conteúdo cru).
 *
 * @param {string} html Documento completo.
 * @returns {Array<{ name: string, raw: string, content: string | null, start: number, end: number }>}
 * Nome em minúsculas, trecho cru (incluindo `>`), corpo (só para raw text) e offsets.
 */
function scanTags(html) {
  /** @type {Array<{ name: string, raw: string, content: string | null, start: number, end: number }>} */
  const tags = [];
  const lower = html.toLowerCase();
  let index = 0;

  while (index < html.length) {
    const start = html.indexOf('<', index);
    if (start === -1) break;
    if (html.startsWith('<!--', start)) {
      const commentEnd = html.indexOf('-->', start);
      index = commentEnd === -1 ? html.length : commentEnd + 3;
      continue;
    }

    let cursor = start + 1;
    let quote = '';
    while (cursor < html.length) {
      const char = html[cursor];
      if (quote) {
        if (char === quote) quote = '';
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === '>') {
        break;
      }
      cursor += 1;
    }
    const raw = html.slice(start, cursor + 1);
    const name = TAG_NAME.exec(raw)?.[1]?.toLowerCase() ?? '';
    const isClosing = raw.startsWith('</');

    if (!isClosing && RAW_TEXT_TAGS.has(name)) {
      const closeIndex = lower.indexOf(`</${name}`, cursor + 1);
      const contentEnd = closeIndex === -1 ? html.length : closeIndex;
      const closeTagEnd = closeIndex === -1 ? html.length : html.indexOf('>', closeIndex) + 1;
      tags.push({
        name,
        raw,
        content: html.slice(cursor + 1, contentEnd),
        start,
        end: closeTagEnd || html.length,
      });
      index = closeTagEnd || html.length;
      continue;
    }

    tags.push({ name, raw, content: null, start, end: cursor + 1 });
    index = cursor + 1;
  }

  return tags;
}

/**
 * Extrai os `<script>` de um documento HTML (com atributos e corpo).
 *
 * @param {string} html Documento completo.
 * @returns {Array<{ attrs: string, content: string, hasSrc: boolean, isJsonLd: boolean }>}
 * Atributos crus, corpo e flags de classificação.
 * @example
 * ```js
 * parseScripts('<script src="/_astro/a.js"></script>')[0].hasSrc; // true
 * ```
 */
export function parseScripts(html) {
  return scanTags(html)
    .filter((tag) => tag.name === 'script' && tag.content !== null && !tag.raw.startsWith('</'))
    .map((tag) => {
      const attrs = tag.raw.slice('<script'.length, -1);
      return {
        attrs,
        content: tag.content ?? '',
        hasSrc: /\ssrc\s*=/i.test(attrs),
        isJsonLd: /type\s*=\s*["']?application\/ld\+json/i.test(attrs),
      };
    });
}

/**
 * Coleta os hashes distintos dos scripts inline do documento (sem JSON-LD e sem `src`).
 *
 * @param {string} html Documento completo.
 * @returns {string[]} Hashes ordenados — insumo da allowlist regenerável.
 * @example
 * ```js
 * collectInlineScriptHashes(fs.readFileSync('dist/index.html', 'utf8'));
 * ```
 */
export function collectInlineScriptHashes(html) {
  const hashes = new Set();
  for (const script of parseScripts(html)) {
    if (script.hasSrc || script.isJsonLd) continue;
    hashes.add(hashInlineScript(script.content));
  }
  return [...hashes].sort();
}

/**
 * Remove os segmentos entre aspas de um trecho de tag (para distinguir
 * atributos reais de texto dentro de valores).
 *
 * @param {string} fragment Trecho da tag.
 * @returns {string} O mesmo trecho com os valores substituídos por `""`.
 */
function withoutAttributeValues(fragment) {
  return fragment.replace(/"[^"]*"|'[^']*'/g, '""');
}

/**
 * Lista URLs declaradas em atributos de uma tag.
 *
 * @param {string} raw Tag crua.
 * @returns {string[]} Valores encontrados (com o atributo normalizado).
 */
function attributeUrls(raw) {
  const pattern = new RegExp(`\\b(?:${URL_ATTRIBUTES})\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'gi');
  return [...raw.matchAll(pattern)].map((match) => (match[2] ?? match[3] ?? match[4] ?? '').trim());
}

/**
 * Inspeciona um HTML publicado e devolve a lista de violações encontradas.
 *
 * @param {string} html Documento completo.
 * @param {{ page: string, allowedInlineHashes: Set<string> }} options
 * Página (para a mensagem) e allowlist de hashes de scripts inline.
 * @returns {string[]} Violações legíveis; lista vazia significa documento aprovado.
 * @example
 * ```js
 * const problems = inspectHtmlDocument(html, { page: '/estudo/x/', allowedInlineHashes });
 * if (problems.length) process.exitCode = 1;
 * ```
 */
export function inspectHtmlDocument(html, options) {
  const { page, allowedInlineHashes } = options;
  const problems = [];

  for (const script of parseScripts(html)) {
    if (script.isJsonLd) {
      if (script.content.includes('<')) {
        problems.push(`${page}: bloco JSON-LD contém "<" (payload pode fechar o <script>)`);
        continue;
      }
      try {
        JSON.parse(script.content);
      } catch {
        problems.push(`${page}: bloco JSON-LD inválido (não é JSON parseável)`);
      }
      continue;
    }
    if (script.hasSrc) {
      const src = /src\s*=\s*["']([^"']+)["']/i.exec(script.attrs)?.[1] ?? '';
      if (!src.startsWith('/_astro/') && src !== ALLOWED_EXTERNAL_SCRIPT_SRC) {
        problems.push(`${page}: <script> com src externo não permitido: ${src || '(vazio)'}`);
      }
      continue;
    }
    if (!allowedInlineHashes.has(hashInlineScript(script.content))) {
      problems.push(
        `${page}: script inline desconhecido (${hashInlineScript(script.content).slice(0, 12)}…) — ` +
          'revise o HTML e, se for legítimo, rode `node scripts/check-published-html.mjs --update`',
      );
    }
  }

  // Atributos e URLs perigosos nas tags reais (corpo de script/style já é ignorado).
  for (const tag of scanTags(html)) {
    if (tag.name === 'script' || tag.name === 'style') continue;
    if (EVENT_ATTRIBUTE.test(withoutAttributeValues(tag.raw))) {
      problems.push(`${page}: atributo de evento (on*) no HTML publicado: ${tag.raw.slice(0, 120)}`);
      break;
    }
  }
  for (const tag of scanTags(html)) {
    if (tag.name === 'script') continue;
    const dangerous = attributeUrls(tag.raw).find(
      (url) => EXECUTABLE_URL.test(url) || EXECUTABLE_DATA_URL.test(url),
    );
    if (dangerous) {
      problems.push(`${page}: URL com esquema executável no HTML publicado: ${dangerous}`);
      break;
    }
  }

  return problems;
}
