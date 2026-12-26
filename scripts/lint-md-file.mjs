#!/usr/bin/env node
// `npm run lint:md:file` — guard FAIL-CLOSED sobre o markdownlint-cli2 (--no-globs).
//
// Motivo (achado S10 do parecer `docs/reviews/markdownlint-site-review.md`, rodada 3):
// o markdownlint-cli2 0.24.2, com `--no-globs`, NÃO falha quando não recebe NENHUM
// arquivo para lintar: imprime `Linting: 0 files` · `Summary: 0 issues in 0 files`
// e sai com exit 0 (verde falso). Isso torna o critério "0 issues nas docs tocadas"
// da spec §8 medível com falso positivo quando o chamador esquece os arquivos ou erra
// um caminho. Este wrapper garante o contrato fail-closed:
//
//   - sem NENHUM arquivo posicional          => exit 2 (nada a lintar);
//   - algum caminho informado não existe     => exit 2 (typo no caminho);
//   - caso contrário, delega ao CLI PINADO   => `markdownlint-cli2@0.24.2 --no-globs`
//     e propaga o exit code dele (0 = limpo, 1 = issues encontradas).
//
// Sem dependência nova: continua usando o mesmo pin `markdownlint-cli2@0.24.2` via
// `npx` (decisão de pin — DT-001 / achados S1 S4 do mesmo parecer).
//
// Uso: `npm run lint:md:file -- <arquivo.md> [<arquivo.md> ...]`

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Pin do CLI (paridade com `estudemarxismo/cms`; sem devDependency — DT-001/S4). */
export const CLI_PKG = 'markdownlint-cli2@0.24.2';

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
 * Valida os alvos de forma FAIL-CLOSED.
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
  return { ok: true, files };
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
        'sairia com 0 lintando 0 arquivos (verde falso) — achado S10 do parecer markdownlint-site.',
    );
    process.exit(2);
  }

  const npx = resolveNpx();
  if (!npx) {
    console.error(
      '[lint-md-file] ERRO: não foi possível localizar o `npx` para executar o ' +
        `${CLI_PKG}. Instale o Node/npm com "npx" no PATH.`,
    );
    process.exit(2);
  }

  const run = spawnSync(npx.cmd, [...npx.prefixArgs, ...cliArgv(files, flags)], {
    stdio: 'inherit',
  });
  if (run.error) {
    console.error(`[lint-md-file] ERRO ao executar o markdownlint-cli2: ${run.error.message}`);
    process.exit(2);
  }
  process.exit(typeof run.status === 'number' ? run.status : 2);
}

const invokedDirectly =
  Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  main();
}
