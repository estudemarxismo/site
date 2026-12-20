#!/usr/bin/env node
/**
 * Gate de publicação: falha o build se o `dist` contiver script/atributo fora
 * do esperado (achado **S1/S2** do review `site-publico`, card `t_8dbea73b`) ou
 * se a CSP do `_headers` não cobrir exatamente os scripts inline do `dist`
 * (achado **S3**, card `t_e557fb7e`).
 *
 * Roda no fim de `npm run build` (e portanto no CI). Regras e motivos estão em
 * `scripts/lib/published-html-guard.mjs`, `scripts/lib/csp-headers.mjs` e em
 * `docs/SEGURANCA-CONTEUDO.md`.
 *
 * Uso:
 *   node scripts/check-published-html.mjs            # verifica dist/ + CSP
 *   node scripts/check-published-html.mjs --update   # regenera allowlist e CSP
 *
 * @example
 * ```bash
 * npm run build   # astro build && pagefind … && node scripts/check-published-html.mjs
 * ```
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CF_INSIGHTS_BEACON_URL,
  cspCoverageProblems,
  readCspFromHeaders,
  withInlineScriptHashes,
} from './lib/csp-headers.mjs';
import { collectInlineScriptHashes, inspectHtmlDocument } from './lib/published-html-guard.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const ALLOWLIST_PATH = path.join(ROOT, 'scripts/allowed-inline-scripts.json');
const HEADERS_SOURCE = path.join(ROOT, 'public', '_headers');
const HEADERS_DEPLOYED = path.join(DIST, '_headers');

/** Lista todos os arquivos `.html` do `dist`, ordenada e com caminho relativo. */
function listHtmlFiles(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return listHtmlFiles(full, base);
      return entry.name.endsWith('.html') ? [path.relative(base, full)] : [];
    })
    .sort();
}

/** Converte o caminho relativo do `dist` na rota pública correspondente. */
function toRoute(relativePath) {
  const route = relativePath.replaceAll(path.sep, '/').replace(/\/?index\.html$/, '/');
  return `/${route}`.replace(/\/{2,}/g, '/');
}

function readAllowlist() {
  if (!fs.existsSync(ALLOWLIST_PATH)) {
    console.error(
      `[published-html] allowlist ausente: ${path.relative(ROOT, ALLOWLIST_PATH)}\n` +
        'Rode `node scripts/check-published-html.mjs --update` com um build confiável.',
    );
    process.exit(1);
  }
  const parsed = JSON.parse(fs.readFileSync(ALLOWLIST_PATH, 'utf8'));
  return new Set(parsed.hashes ?? []);
}

/** Lê o `_headers` que o deploy entrega (`dist`) com fallback para a fonte. */
function readDeployedHeaders() {
  for (const candidate of [HEADERS_DEPLOYED, HEADERS_SOURCE]) {
    if (fs.existsSync(candidate)) return fs.readFileSync(candidate, 'utf8');
  }
  return '';
}

/** `true` quando alguma página do `dist` carrega o beacon do Cloudflare Insights. */
function detectBeacon(files) {
  return files.some((file) =>
    fs.readFileSync(path.join(DIST, file), 'utf8').includes(CF_INSIGHTS_BEACON_URL),
  );
}

/**
 * Hashes sha256 (hex) distintos dos scripts inline de todas as páginas do `dist`.
 *
 * @param {string[]} files Arquivos `.html` do `dist`.
 * @returns {Set<string>} Digest hex de cada script inline executável (sem JSON-LD).
 * @example
 * ```js
 * [...collectDistInlineHashes(['index.html'])].length; // 10
 * ```
 */
function collectDistInlineHashes(files) {
  const hashes = new Set();
  for (const file of files) {
    const html = fs.readFileSync(path.join(DIST, file), 'utf8');
    for (const hash of collectInlineScriptHashes(html)) hashes.add(hash);
  }
  return hashes;
}

/**
 * Regenera a allowlist de scripts inline e a lista de hashes da CSP.
 *
 * Escreve em `scripts/allowed-inline-scripts.json` e em `public/_headers` (e na
 * cópia `dist/_headers`, quando existir, para o harness/E2E refletirem o build).
 *
 * @param {string[]} files Arquivos `.html` do `dist`.
 * @returns {void}
 */
function updateAllowlist(files) {
  const hashes = collectDistInlineHashes(files);
  const payload = {
    $comment:
      'Allowlist de scripts inline do dist (sha256 do conteúdo). Revise o diff antes de regenerar: ' +
      'um script novo aqui é código executando em todas as páginas.',
    hashes: [...hashes].sort(),
  };
  fs.writeFileSync(ALLOWLIST_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(
    `[published-html] allowlist atualizada: ${payload.hashes.length} script(s) inline em ` +
      `${path.relative(ROOT, ALLOWLIST_PATH)}`,
  );

  const nextHeaders = withInlineScriptHashes(
    fs.readFileSync(HEADERS_SOURCE, 'utf8'),
    payload.hashes,
  );
  fs.writeFileSync(HEADERS_SOURCE, nextHeaders, 'utf8');
  if (fs.existsSync(HEADERS_DEPLOYED)) fs.writeFileSync(HEADERS_DEPLOYED, nextHeaders, 'utf8');
  console.log(
    `[published-html] CSP atualizada: ${payload.hashes.length} hash(es) sha256 em ` +
      `${path.relative(ROOT, HEADERS_SOURCE)} (script-src sem 'unsafe-inline')`,
  );
}

function main() {
  if (!fs.existsSync(DIST)) {
    console.error('[published-html] dist/ não encontrado — rode o build antes.');
    process.exit(1);
  }
  const files = listHtmlFiles(DIST);
  if (files.length === 0) {
    console.error('[published-html] nenhum .html no dist — build vazio?');
    process.exit(1);
  }
  if (process.argv.includes('--update')) {
    updateAllowlist(files);
    return;
  }

  const allowedInlineHashes = readAllowlist();
  const problems = [];
  for (const file of files) {
    const html = fs.readFileSync(path.join(DIST, file), 'utf8');
    problems.push(...inspectHtmlDocument(html, { page: toRoute(file), allowedInlineHashes }));
  }

  // CSP ↔ dist (achado S3): hash faltando = script bloqueado no navegador;
  // hash órfão = allowlist morta; beacon sem host liberado = analytics quebrado.
  const csp = readCspFromHeaders(readDeployedHeaders());
  if (!csp) {
    problems.push('CSP ausente em public/_headers — nenhum script do site tem política');
  } else {
    problems.push(
      ...cspCoverageProblems({
        csp,
        inlineHashes: [...collectDistInlineHashes(files)],
        beaconPresent: detectBeacon(files),
      }),
    );
  }

  if (problems.length > 0) {
    console.error(`[published-html] ${problems.length} violação(ões) em ${files.length} páginas:`);
    for (const problem of problems.slice(0, 30)) console.error(`  - ${problem}`);
    if (problems.length > 30) console.error(`  … e mais ${problems.length - 30}`);
    console.error(
      'Corrija a origem (src/content, src/lib/content-sanitize.ts, public/_headers). Nunca ' +
        'regenere a allowlist sem revisar o script.',
    );
    process.exit(1);
  }
  console.log(
    `[published-html] ok: ${files.length} páginas, ${allowedInlineHashes.size} script(s) inline ` +
      'conhecidos, JSON-LD válido, CSP com hashes cobrindo o dist e sem atributo/URL perigoso.',
  );
  const present = collectDistInlineHashes(files);
  const orphan = [...allowedInlineHashes].filter((hash) => !present.has(hash));
  if (orphan.length > 0) {
    console.warn(
      `[published-html] aviso: ${orphan.length} hash(es) da allowlist não aparecem mais no dist ` +
        `(ex.: ${orphan.map((hash) => hash.slice(0, 12)).join(', ')}) — rode --update para limpar.`,
    );
  }
}

main();
