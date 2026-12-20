/**
 * Utilitários da Content-Security-Policy de `public/_headers` (achado **S3** do
 * review `site-publico`, card `t_e557fb7e`).
 *
 * O site é um asset estático: não há servidor para injetar nonce por requisição,
 * então a única forma de dispensar `script-src 'unsafe-inline'` é liberar cada
 * script inline **conhecido** por hash sha256. Os hashes saem do `dist`
 * (`scripts/allowed-inline-scripts.json`, ver `scripts/check-published-html.mjs`);
 * a lista na CSP é **derivada** dessa allowlist — este módulo é o único lugar que
 * converte hex → `sha256-<base64>` e reescreve a diretiva.
 *
 * Nota de escopo: `<script type="application/ld+json">` é *data block* (não
 * executável) e **não** é avaliado pelo `script-src` — o JSON-LD continua inline
 * sem hash (comprovado em Chromium; ver `tests/e2e/csp-inline-hashes.spec.ts`).
 *
 * @module scripts/lib/csp-headers
 */

import { createHash } from 'node:crypto';

/** URL do beacon do Cloudflare Web Analytics — único script externo previsto. */
export const CF_INSIGHTS_BEACON_URL = 'https://static.cloudflareinsights.com/beacon.min.js';

/** Host do beacon, liberado em `script-src` **só** quando o beacon é emitido. */
export const CF_INSIGHTS_SCRIPT_HOST = 'https://static.cloudflareinsights.com';

/** Host de coleta do beacon, liberado em `connect-src` **só** com o beacon emitido. */
export const CF_INSIGHTS_CONNECT_HOST = 'https://cloudflareinsights.com';

const HEX_SHA256 = /^[0-9a-f]{64}$/i;
const HASH_TOKEN = /^'sha256-[A-Za-z0-9+/]{43}='$/;

/**
 * Converte o sha256 hexadecimal (formato da allowlist) no source CSP em base64.
 *
 * O navegador compara o hash do conteúdo do script com o token `sha256-<base64>`
 * da diretiva; a allowlist guarda o mesmo digest em hex (formato de `crypto`).
 *
 * @param {string} hexDigest sha256 hexadecimal (64 caracteres).
 * @returns {string} Token sem aspas, no formato `sha256-<base64>`.
 * @throws {TypeError} Quando o valor não é um sha256 hexadecimal.
 * @example
 * ```js
 * cspHashSource('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
 * // 'sha256-ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0='
 * ```
 */
export function cspHashSource(hexDigest) {
  if (typeof hexDigest !== 'string' || !HEX_SHA256.test(hexDigest)) {
    throw new TypeError(`cspHashSource: esperava sha256 hexadecimal, recebeu ${String(hexDigest)}`);
  }
  const base64 = Buffer.from(hexDigest, 'hex').toString('base64');
  return `sha256-${base64}`;
}

/**
 * Divide uma CSP em diretivas (`Map` nome → tokens, na ordem do texto).
 *
 * Tokens preservam as aspas simples dos keywords (`'self'`, `'sha256-…'`), então
 * a comparação com o texto do `_headers` é direta.
 *
 * @param {string} csp Valor do header `Content-Security-Policy` (uma linha).
 * @returns {Map<string, string[]>} Diretivas na ordem em que aparecem.
 * @example
 * ```js
 * parseCspDirectives("default-src 'self'; frame-src https://youtube-nocookie.com")
 *   .get('frame-src'); // ['https://youtube-nocookie.com']
 * ```
 */
export function parseCspDirectives(csp) {
  const directives = new Map();
  for (const rawSegment of String(csp ?? '').split(';')) {
    const segment = rawSegment.trim();
    if (!segment) continue;
    const [name, ...tokens] = segment.split(/\s+/);
    directives.set(name.toLowerCase(), tokens);
  }
  return directives;
}

/**
 * Extrai o valor da CSP de um arquivo no formato Cloudflare `_headers`.
 *
 * @param {string} headersText Conteúdo integral de `public/_headers`.
 * @returns {string | null} O valor do header, ou `null` quando ausente.
 * @example
 * ```js
 * readCspFromHeaders(fs.readFileSync('public/_headers', 'utf8'))?.slice(0, 15); // "default-src 'se"
 * ```
 */
export function readCspFromHeaders(headersText) {
  for (const rawLine of String(headersText ?? '').split(/\r?\n/)) {
    if (!rawLine.trimStart().startsWith('Content-Security-Policy:')) continue;
    return rawLine.slice(rawLine.indexOf(':') + 1).trim();
  }
  return null;
}

/**
 * Lista os hashes sha256 liberados em `script-src` (sem aspas, ordenados).
 *
 * @param {string} csp Valor do header `Content-Security-Policy`.
 * @returns {string[]} Tokens no formato `sha256-<base64>`.
 * @throws {TypeError} Quando a CSP não declara `script-src`.
 * @example
 * ```js
 * cspInlineScriptHashes(readCspFromHeaders(headers)); // ['sha256-AAAA…=']
 * ```
 */
export function cspInlineScriptHashes(csp) {
  const tokens = parseCspDirectives(csp).get('script-src');
  if (!tokens) throw new TypeError("cspInlineScriptHashes: CSP sem diretiva script-src");
  const hashes = tokens
    .filter((token) => token.startsWith("'sha256-"))
    .map((token) => token.replace(/'/g, ''));
  return [...new Set(hashes)].sort();
}

/**
 * Reescreve a diretiva `script-src` do `_headers` com os hashes dados.
 *
 * Regras (idempotentes): `'unsafe-inline'` sai de `script-src` (junto com um hash
 * ele seria inerte), hashes antigos são descartados, os novos entram ordenados ao
 * fim da diretiva e todo o resto do arquivo — comentários, outros headers, CRLF —
 * fica byte a byte igual.
 *
 * @param {string} headersText Conteúdo integral de `public/_headers`.
 * @param {string[]} hexDigests sha256 hex dos scripts inline do `dist`.
 * @returns {string} O arquivo completo com a CSP atualizada.
 * @throws {TypeError} Quando o arquivo não tem CSP ou `script-src`.
 * @example
 * ```js
 * const next = withInlineScriptHashes(headers, ['0df9a681…b78f']);
 * parseCspDirectives(readCspFromHeaders(next)).get('script-src');
 * ```
 */
export function withInlineScriptHashes(headersText, hexDigests) {
  const text = String(headersText ?? '');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const lineIndex = lines.findIndex((line) =>
    line.trimStart().startsWith('Content-Security-Policy:'),
  );
  if (lineIndex === -1) throw new TypeError('withInlineScriptHashes: CSP ausente no _headers');

  const line = lines[lineIndex];
  const indent = line.slice(0, line.length - line.trimStart().length);
  const csp = line.slice(line.indexOf(':') + 1).trim();
  const hashTokens = [...new Set(hexDigests)].sort().map((hex) => `'${cspHashSource(hex)}'`);

  let foundScriptSrc = false;
  const segments = csp
    .split(';')
    .map((segment) => segment.trim())
    .filter(Boolean)
    .map((segment) => {
      const [name, ...tokens] = segment.split(/\s+/);
      if (name.toLowerCase() !== 'script-src') return segment;
      foundScriptSrc = true;
      const kept = tokens.filter(
        (token) => token !== "'unsafe-inline'" && !token.startsWith("'sha256-"),
      );
      return [name, ...kept, ...hashTokens].join(' ');
    });
  if (!foundScriptSrc) throw new TypeError('withInlineScriptHashes: CSP sem script-src');

  lines[lineIndex] = `${indent}Content-Security-Policy: ${segments.join('; ')}`;
  return lines.join(eol);
}

/**
 * Compara o `dist` com a política declarada e devolve as divergências.
 *
 * O gate roda no fim de `npm run build`: um script inline novo no `dist` sem hash
 * na CSP seria **bloqueado no navegador** (site quebrado), então o build falha
 * antes do deploy. No sentido inverso, um hash que não existe mais no `dist` é
 * allowlist morta. O beacon do Cloudflare Insights obedece a mesma regra: a CSP
 * só libera os hosts dele quando o build realmente emite o beacon.
 *
 * @param {{ csp: string, inlineHashes: string[], beaconPresent: boolean }} input
 * CSP servida, hashes hex dos scripts inline do `dist` e presença do beacon.
 * @returns {string[]} Divergências legíveis; lista vazia significa política coerente.
 * @example
 * ```js
 * const problems = cspCoverageProblems({ csp, inlineHashes, beaconPresent: false });
 * problems.forEach((problem) => console.error(problem));
 * ```
 */
export function cspCoverageProblems({ csp, inlineHashes, beaconPresent }) {
  const directives = parseCspDirectives(csp);
  const scriptSrc = directives.get('script-src');
  if (!scriptSrc) return ['CSP: diretiva script-src ausente — scripts do site não têm política'];
  const connectSrc = directives.get('connect-src') ?? [];
  const defaultSrc = directives.get('default-src') ?? [];
  const problems = [];

  if (scriptSrc.includes("'unsafe-inline'")) {
    const hasHashes = scriptSrc.some((token) => token.startsWith("'sha256-"));
    problems.push(
      hasHashes
        ? "CSP: script-src declara 'unsafe-inline' junto de hashes — pela CSP3 o navegador " +
          'ignora o keyword (o inline do site segue coberto por hash), mas a diretiva fica ambígua ' +
          'e contraditória para quem audita. Remova o keyword ' +
          '(node scripts/check-published-html.mjs --update).'
        : "CSP: script-src aceita 'unsafe-inline' sem hash na lista — QUALQUER script inline " +
          '(incluindo payload de XSS) executa. Rode `node scripts/check-published-html.mjs ' +
          '--update` para liberar só os inline conhecidos.',
    );
  }
  if (defaultSrc.includes("'unsafe-inline'")) {
    problems.push("CSP: default-src aceita 'unsafe-inline' — diretivas ausentes caem nele");
  }
  const malformed = scriptSrc.filter((token) => token.startsWith("'sha256-") && !HASH_TOKEN.test(token));
  if (malformed.length > 0) {
    problems.push(`CSP: hash sha256 malformado em script-src: ${malformed.join(', ')}`);
  }

  const present = new Set(cspInlineScriptHashes(csp));
  const expected = new Set([...inlineHashes].map((hex) => cspHashSource(hex)));
  const uncovered = [...expected].filter((hash) => !present.has(hash));
  if (uncovered.length > 0) {
    problems.push(
      `CSP: ${uncovered.length} script(s) inline do dist sem hash na CSP ` +
        `(seriam bloqueados no navegador): ${uncovered.map((hash) => hash.slice(0, 18)).join(', ')}… ` +
        'Rode `node scripts/check-published-html.mjs --update` e revise o diff.',
    );
  }
  const orphan = [...present].filter((hash) => !expected.has(hash));
  if (orphan.length > 0) {
    problems.push(
      `CSP: ${orphan.length} hash(es) sha256 listados não existem no dist (órfãos): ` +
        `${orphan.map((hash) => hash.slice(0, 18)).join(', ')}… — rode \`--update\` para limpar.`,
    );
  }

  const beaconAllowedInScript = scriptSrc.some((token) => token.includes(CF_INSIGHTS_SCRIPT_HOST));
  const beaconAllowedInConnect = connectSrc.some((token) => token.includes(CF_INSIGHTS_CONNECT_HOST));
  if (beaconPresent && !(beaconAllowedInScript && beaconAllowedInConnect)) {
    problems.push(
      'CSP: o beacon do Cloudflare Insights está no build mas não está liberado em ' +
        'script-src/connect-src — o beacon seria bloqueado. Libere os hosts e declare o ' +
        'analytics em /privacidade/ (docs/SEGURANCA-CONTEUDO.md).',
    );
  } else if (!beaconPresent && (beaconAllowedInScript || beaconAllowedInConnect)) {
    problems.push(
      'CSP: libera cloudflareinsights.com sem beacon no build (allowlist sem uso). ' +
        'Remova os hosts ou ative PUBLIC_CF_WEB_ANALYTICS_TOKEN + declare em /privacidade/.',
    );
  }

  return problems;
}

/**
 * Calcula o sha256 hexadecimal de um trecho (atalho usado nos testes/gate).
 *
 * @param {string} content Texto cujo digest se quer.
 * @returns {string} sha256 hexadecimal.
 * @example
 * ```js
 * inlineSha256('abc'); // 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
 * ```
 */
export function inlineSha256(content) {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}
