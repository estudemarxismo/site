#!/usr/bin/env node
// `npm run lint:md:file` — guard FAIL-CLOSED sobre o markdownlint-cli2 (--no-globs).
//
// Motivos (achados S10, S14 e S17 do parecer `docs/reviews/markdownlint-site-review.md`):
// o markdownlint-cli2 0.24.2, com `--no-globs`, NÃO falha quando não recebe NENHUM
// arquivo para lintar: imprime `Linting: 0 files` · `Summary: 0 issues in 0 files`
// e sai com exit 0 (verde falso). Esse verde falso aparece em mais de um gatilho:
//
//   - S10: o chamador esquece os arquivos ou erra um caminho (sem alvo / inexistente);
//   - S14: o alvo EXISTE e é `.md`, mas está em `ignores` do `.markdownlint-cli2.jsonc`
//     (ex.: `AGENTS.md`, `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md`, `src/content/**`)
//     — o CLI o descarta e ainda sai 0. O CLI ainda trata alvo NÃO-`.md`
//     (ex.: `package.json`) ou DIRETÓRIO como se fosse Markdown, contando-os em
//     `Linting: N files` sem lintar Markdown de fato (o diretório `scripts`, por
//     exemplo, aparece como `Linting: 10 files` com `.mjs`/`.sh` lintados como Markdown);
//   - S17: em chamada MISTA, o alvo ignorado some em silêncio: `AGENTS.md README.md`
//     ⇒ `Linting: 1 file` · exit 0, o `AGENTS.md` descartado sem aviso. O `Linting: 0
//     files` do S14 só cobre o caso em que NENHUM alvo sobrevive; aqui sobram os não
//     ignorados e o contador do CLI fica ABAIXO do nº de alvos informados.
//
// Este wrapper garante o contrato fail-closed:
//
//   - sem NENHUM arquivo posicional          => exit 2 (nada a lintar);
//   - algum caminho informado não existe     => exit 2 (typo no caminho);
//   - algum alvo é DIRETÓRIO ou não é `.md`  => exit 2 (o CLI os trataria como
//     Markdown; exija arquivos `.md` explícitos — a árvore inteira é `npm run lint:md`);
//   - o CLI reporta `Linting: 0 files`       => exit 2 (alvo existente mas IGNORADO:
//     a delegação aconteceu e nada foi lintado);
//   - o CLI linta MENOS arquivos que alvos   => exit 2 (alvo IGNORADO em chamada MISTA:
//     ex.: `AGENTS.md README.md` ⇒ `Linting: 1 file`, o `AGENTS.md` descartado — S17);
//   - caso contrário, delega ao CLI PINADO   => `markdownlint-cli2@0.24.2 --no-globs`
//     e propaga o exit code dele (0 = limpo, 1 = issues encontradas).
//
// Sem dependência nova: continua usando o mesmo pin `markdownlint-cli2@0.24.2` via
// `npx` (decisão de pin — DT-001 / achados S1 S4 do mesmo parecer).
//
// Uso: `npm run lint:md:file -- <arquivo.md> [<arquivo.md> ...]`

import { spawnSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Pin do CLI (paridade com `estudemarxismo/cms`; sem devDependency — DT-001/S4). */
export const CLI_PKG = 'markdownlint-cli2@0.24.2';

/** Código de saída do guard (distinto de 0 = limpo e 1 = issues do CLI). */
export const GUARD_EXIT = 2;

/**
 * Separa os argumentos recebidos em flags (`-…`) e alvos (caminhos).
 * O `--` que o npm pode repassar é descartado.
 */
export function parseTargets(argv) {
  const args = argv.slice(2).filter((a) => a !== '--');
  return {
    flags: args.filter((a) => a.startsWith('-')),
    files: args.filter((a) => !a.startsWith('-')),
  };
}

/**
 * Valida os alvos de forma FAIL-CLOSED (antes de delegar).
 * @returns {{ok: true, files: string[]} | {ok: false, reason: string, files: string[]}}
 */
export function validateTargets(files) {
  if (files.length === 0) {
    return { ok: false, reason: 'nenhum arquivo informado', files };
  }
  const missing = files.filter((f) => !existsSync(f));
  if (missing.length > 0) {
    return { ok: false, reason: `caminho(s) inexistente(s): ${missing.join(', ')}`, files };
  }
  const dirs = files.filter((f) => statSync(f).isDirectory());
  if (dirs.length > 0) {
    return {
      ok: false,
      reason:
        `alvo(s) é(são) diretório(s): ${dirs.join(', ')} — informe arquivos .md explícitos ` +
        '(para a árvore inteira use `npm run lint:md`)',
      files,
    };
  }
  const nonMd = files.filter((f) => extname(f).toLowerCase() !== '.md');
  if (nonMd.length > 0) {
    return { ok: false, reason: `alvo(s) não é(são) Markdown (.md): ${nonMd.join(', ')}`, files };
  }
  return { ok: true, files };
}

/**
 * Extrai o contador `Linting: <n> file(s)` do resumo do markdownlint-cli2.
 * `null` = o CLI não imprimiu a linha (não dá para medir); `0` = nenhum arquivo
 * foi lintado (TODOS os alvos descartados, ex.: em `ignores`).
 */
export function lintedFileCount(cliOutput) {
  const m = /^Linting: (\d+) files?$/m.exec(cliOutput);
  return m ? Number(m[1]) : null;
}

/**
 * Detecta o verde falso do CLI: `Linting: 0 files` (nenhum arquivo lintado) —
 * o resumo do markdownlint-cli2 imprime `Linting: <n> file(s)`, e `0 files`
 * significa que TODOS os alvos foram descartados (ex.: em `ignores`) mesmo existindo.
 */
export function lintedZeroFiles(cliOutput) {
  return lintedFileCount(cliOutput) === 0;
}

/** Monta os argumentos do markdownlint-cli2 (pin mantido). */
export function cliArgv(files, flags = []) {
  return ['-y', CLI_PKG, '--no-globs', ...flags, ...files];
}

/**
 * Resolve como invocar o `npx` SEM shell (evita injeção por nome de arquivo).
 * No Windows, `spawn('npx')` falha com ENOENT — então apontamos para o
 * `npx-cli.js` ao lado do executável do Node. No POSIX, `npx` está no PATH e é
 * executável direto. Sem resolução possível => null (o chamador falha com erro claro).
 */
export function resolveNpx() {
  const cli = join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npx-cli.js');
  if (existsSync(cli)) {
    return { cmd: process.execPath, prefixArgs: [cli] };
  }
  if (process.platform !== 'win32') {
    return { cmd: 'npx', prefixArgs: [] };
  }
  return null;
}

function main() {
  const { flags, files } = parseTargets(process.argv);
  const check = validateTargets(files);
  if (!check.ok) {
    console.error(
      `[lint-md-file] ERRO: ${check.reason}.\n` +
        '[lint-md-file] Uso: npm run lint:md:file -- <arquivo.md> [<arquivo.md> ...]\n' +
        '[lint-md-file] Fail-closed: sem esta checagem o markdownlint-cli2 (--no-globs) ' +
        'sairia com 0 lintando 0 arquivos (verde falso) — achados S10/S14 do parecer markdownlint-site.',
    );
    process.exit(GUARD_EXIT);
  }

  const npx = resolveNpx();
  if (!npx) {
    console.error(
      '[lint-md-file] ERRO: não foi possível localizar o `npx` para executar o ' +
        `${CLI_PKG}. Instale o Node/npm com "npx" no PATH.`,
    );
    process.exit(GUARD_EXIT);
  }

  // Captura a saída (pipe) para inspecionar o contador `Linting: <n> files` do CLI
  // e, em seguida, repassa stdout/stderr intactos ao chamador.
  const run = spawnSync(npx.cmd, [...npx.prefixArgs, ...cliArgv(files, flags)], {
    encoding: 'utf8',
  });
  if (run.error) {
    console.error(`[lint-md-file] ERRO ao executar o markdownlint-cli2: ${run.error.message}`);
    process.exit(GUARD_EXIT);
  }

  const stdout = run.stdout ?? '';
  const stderr = run.stderr ?? '';
  if (stderr) process.stderr.write(stderr);
  if (stdout) process.stdout.write(stdout);

  // Alvos únicos informados: o CLI DEDUPLICA entradas repetidas (`README.md
  // README.md` ⇒ `Linting: 1 file`), então comparamos com o conjunto, não com o
  // comprimento bruto de `files`.
  const expected = new Set(files).size;
  const linted = lintedFileCount(`${stdout}${stderr}`);

  if (linted === 0) {
    console.error(
      '[lint-md-file] ERRO: o markdownlint-cli2 reportou `Linting: 0 files` — nenhum arquivo ' +
        'foi lintado. O(s) alvo(s) existe(m) e é(são) .md, mas está(ão) em `ignores` do ' +
        '.markdownlint-cli2.jsonc (ex.: AGENTS.md, src/content/**). Verde falso — achado S14 ' +
        'do parecer markdownlint-site.',
    );
    process.exit(GUARD_EXIT);
  }

  // S17: chamada MISTA — alguns alvos sobrevivem (não ignorados) e outros são
  // descartados em silêncio (ignorados). O CLI conta só os lintados; se o
  // contador ficar ABAIXO do nº de alvos únicos, algum alvo sumiu sem aviso.
  if (linted !== null && linted < expected) {
    console.error(
      `[lint-md-file] ERRO: ${expected} alvo(s) .md informado(s), mas o markdownlint-cli2 ` +
        `lintou apenas ${linted} — algum alvo foi descartado em silêncio (provável \`ignores\` ` +
        'do .markdownlint-cli2.jsonc, ex.: AGENTS.md, docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md, ' +
        'src/content/**). Verde falso com alvo ignorado em chamada MISTA — achado S17 do ' +
        'parecer markdownlint-site.',
    );
    process.exit(GUARD_EXIT);
  }

  process.exit(typeof run.status === 'number' ? run.status : GUARD_EXIT);
}

const invokedDirectly =
  Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  main();
}
