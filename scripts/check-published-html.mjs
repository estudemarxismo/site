#!/usr/bin/env node
/**
 * Gate de publicação: falha o build se o `dist` contiver script/atributo fora
 * do esperado (achado **S1/S2** do review `site-publico`, card `t_8dbea73b`).
 *
 * Roda no fim de `npm run build` (e portanto no CI). Regras e motivos estão em
 * `scripts/lib/published-html-guard.mjs` e em `docs/SEGURANCA-CONTEUDO.md`.
 *
 * Uso:
 *   node scripts/check-published-html.mjs            # verifica dist/
 *   node scripts/check-published-html.mjs --update   # regenera a allowlist de inline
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
  collectInlineScriptHashes,
  hashInlineScript,
  inspectHtmlDocument,
} from './lib/published-html-guard.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const ALLOWLIST_PATH = path.join(ROOT, 'scripts/allowed-inline-scripts.json');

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

function updateAllowlist(files) {
  const hashes = new Set();
  for (const file of files) {
    const html = fs.readFileSync(path.join(DIST, file), 'utf8');
    for (const hash of collectInlineScriptHashes(html)) hashes.add(hash);
  }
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

  if (problems.length > 0) {
    console.error(`[published-html] ${problems.length} violação(ões) em ${files.length} páginas:`);
    for (const problem of problems.slice(0, 30)) console.error(`  - ${problem}`);
    if (problems.length > 30) console.error(`  … e mais ${problems.length - 30}`);
    console.error(
      'Corrija a origem (src/content, src/lib/content-sanitize.ts). Nunca regenere a allowlist ' +
        'sem revisar o script.',
    );
    process.exit(1);
  }
  console.log(
    `[published-html] ok: ${files.length} páginas, ${allowedInlineHashes.size} script(s) inline ` +
      'conhecidos, JSON-LD válido e sem atributo/URL perigoso.',
  );
  const expected = new Set();
  for (const file of files) {
    const html = fs.readFileSync(path.join(DIST, file), 'utf8');
    for (const hash of collectInlineScriptHashes(html)) expected.add(hash);
  }
  const orphan = [...allowedInlineHashes].filter((hash) => !expected.has(hash));
  if (orphan.length > 0) {
    console.warn(
      `[published-html] aviso: ${orphan.length} hash(es) da allowlist não aparecem mais no dist ` +
        `(ex.: ${orphan.map((hash) => hash.slice(0, 12)).join(', ')}) — rode --update para limpar.`,
    );
  }
  void hashInlineScript;
}

main();
