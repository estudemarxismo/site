#!/usr/bin/env node
// classify-scope.mjs — classificador ÚNICO de escopo (content × code) da faixa
// de conteúdo do CI/CD.
//
// É a fonte única da definição de "caminho de conteúdo" (spec
// `docs/specs/pipeline-conteudo.md` §2.4 / ADR-0020): usado pelo job `scope` do
// `ci.yml`/`security.yml`/`preview.yml` e importado por
// `scripts/check-gate2-review.mjs` (isenção content-only do GATE 2) — sem regex
// duplicada em nenhum outro lugar (R1).
//
// Contrato (CLI):
//   node scripts/ci/classify-scope.mjs [--source paths|pr-files|compare]
//     stdin  : um caminho repo-relativo por linha (formato GitHub: "/" e sem "./")
//     stdout : content | code          (sempre exatamente uma linha)
//     exit   : 0 sempre (erro interno ⇒ imprime "code" + ::warning no stderr)
//
// Regras (fail-safe, all-or-nothing):
//   - `content` sse a lista tem ≥ 1 caminho E todo caminho é de conteúdo;
//     qualquer outro ⇒ `code`;
//   - caminho de conteúdo: `^src/content/` + extensão ∈ {.md, .mdx, .json}
//     OU `^public/media/` + extensão de mídia (.html/.svg ⇒ `code`);
//   - caps de truncamento da API: `--source compare` (>= 300) e
//     `--source pr-files` (>= 3000) ⇒ `code`; `--source paths` sem cap;
//   - `--source` fora de {paths, pr-files, compare} ⇒ `code` + `::warning`
//     (fail-safe: sem cap conhecido, um change-set truncado da API não pode
//     ser classificado como `content`);
//   - normaliza `\` → `/` e remove `./` inicial; SEM fold de caixa;
//     `^src/content/` exige a barra (não casa `src/content.config.ts`);
//   - lista vazia / só linhas em branco ⇒ `code`;
//   - renames: o chamador passa `filename` E `previous_filename`; o
//     classificador não sabe de onde veio cada linha.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Extensões de conteúdo editorial (`src/content/**`).
export const CONTENT_EXTENSIONS = ['.md', '.mdx', '.json'];

// Allowlist de mídia publicada pelo CMS (`public/media/**`).
// `.html`/`.svg` de propósito FORA: página mesma-origem ⇒ `code`.
export const MEDIA_EXTENSIONS = [
  '.avif', '.webp', '.jpg', '.jpeg', '.png', '.gif',
  '.mp3', '.ogg', '.opus', '.m4a', '.wav',
  '.mp4', '.webm', '.pdf',
];

// Caps de truncamento das APIs do GitHub (compare trunca em 300 arquivos).
export const CAPS = { 'pr-files': 3000, compare: 300 };

// Fontes válidas do `--source` (spec §2.4). Qualquer outro valor é rejeitado
// fail-safe ⇒ `code` (nunca `content`), porque sem cap conhecido um change-set
// truncado da API passaria como `content`.
export const VALID_SOURCES = ['paths', 'pr-files', 'compare'];

// Definição única dos padrões de caminho de conteúdo (exportada para teste).
export const CONTENT_PATH_PATTERNS = {
  content: /^src\/content\/.+\.(md|mdx|json)$/,
  media: /^public\/media\/.+\.(avif|webp|jpg|jpeg|png|gif|mp3|ogg|opus|m4a|wav|mp4|webm|pdf)$/,
};

// Normalização: CRLF, `\` → `/` e `./` inicial removido. Sem fold de caixa.
export function normalizePath(input) {
  if (typeof input !== 'string') return '';
  let s = input.replace(/\r/g, '').replace(/\\/g, '/');
  while (s.startsWith('./')) s = s.slice(2);
  return s;
}

// `true` sse o caminho é de conteúdo (extensão + prefixo permitidos).
export function isContentPath(file) {
  const p = normalizePath(file);
  if (!p) return false;
  return CONTENT_PATH_PATTERNS.content.test(p) || CONTENT_PATH_PATTERNS.media.test(p);
}

// Classifica uma lista de caminhos como `content` | `code`.
export function classifyFiles(files, { source = 'paths' } = {}) {
  const list = (Array.isArray(files) ? files : [])
    .map((f) => normalizePath(f))
    .filter((f) => f !== '');
  // `--source` desconhecido: sem cap de truncamento definido ⇒ fail-safe `code`.
  if (!VALID_SOURCES.includes(source)) return 'code';
  const cap = CAPS[source];
  if (typeof cap === 'number' && list.length >= cap) return 'code';
  if (list.length === 0) return 'code';
  return list.every((f) => isContentPath(f)) ? 'content' : 'code';
}

function main() {
  const argv = process.argv.slice(2);
  const i = argv.indexOf('--source');
  const source = i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : 'paths';

  if (!VALID_SOURCES.includes(source)) {
    console.error(
      `::warning::classify-scope: --source inválido (${source}); esperado ${VALID_SOURCES.join('|')} — rebaixando para code`,
    );
  }

  let result;
  try {
    const input = readFileSync(0, 'utf8');
    result = classifyFiles(input.split(/\r?\n/), { source });
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    console.error(`::warning::classify-scope: erro interno — rebaixando para code (${msg})`);
    result = 'code';
  }

  process.stdout.write(`${result}\n`);
  process.exit(0);
}

// Só executa a CLI quando chamado diretamente (não quando importado).
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) main();
