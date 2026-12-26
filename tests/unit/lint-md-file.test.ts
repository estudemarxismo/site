import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

// Fail-closed do `npm run lint:md:file` (achados S10 e S14 do parecer
// `docs/reviews/markdownlint-site-review.md`).
//
// O markdownlint-cli2 0.24.2 com `--no-globs` sai com 0 E imprime
// `Linting: 0 files` · `0 issues in 0 files` quando NÃO recebe alvo algum — verde
// falso. O wrapper `scripts/lint-md-file.mjs` fecha a classe antes (sem args,
// caminho inexistente, alvo não-`.md`, diretório) e depois (CLI reportou
// `Linting: 0 files`) de chamar o CLI. Os cenários de pré-validação retornam
// ANTES de invocar o `npx` (herméticos); os de delegação exercitam o caminho real
// do CLI. Código de guarda = 2 (distinto de 0 = limpo e 1 = issues do CLI).

const SCRIPT = path.resolve('scripts/lint-md-file.mjs');
const GUARD_EXIT = 2;
const CLI_TIMEOUT_MS = 120_000;

function run(args: string[], timeout = 10_000): { code: number; out: string } {
  try {
    const out = execFileSync(process.execPath, [SCRIPT, ...args], {
      encoding: 'utf8',
      timeout,
    });
    return { code: 0, out };
  } catch (err) {
    const e = err as { status?: number; stdout?: string; stderr?: string };
    return { code: e.status ?? -1, out: `${e.stdout ?? ''}${e.stderr ?? ''}` };
  }
}

// Diretório temporário (dentro do cwd, para o `.markdownlint-cli2.jsonc` ser
// resolvido) com arquivos .md descartáveis para o caminho de delegação.
const tmpDir = fs.mkdtempSync(path.join(process.cwd(), '.tmp-lint-md-'));
afterAll(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

function writeMd(name: string, content: string): string {
  const p = path.join(tmpDir, name);
  fs.writeFileSync(p, content, 'utf8');
  return p;
}

describe('lint-md:file — guard fail-closed (S10)', () => {
  it('sem nenhum argumento ⇒ falha (exit 2) em vez de "Linting: 0 files · exit 0"', () => {
    const r = run([]);
    expect(r.code).toBe(GUARD_EXIT);
    expect(r.out).toContain('nenhum arquivo informado');
  });

  it('caminho inexistente ⇒ falha (exit 2) em vez de lintar 0 arquivos', () => {
    const r = run(['nao-existe.md']);
    expect(r.code).toBe(GUARD_EXIT);
    expect(r.out).toContain('inexistente');
    expect(r.out).toContain('nao-existe.md');
  });

  it('mistura de caminho válido + inexistente ⇒ falha (exit 2), não lintar só o válido', () => {
    const r = run(['package.json', 'nao-existe.md']);
    expect(r.code).toBe(GUARD_EXIT);
    expect(r.out).toContain('nao-existe.md');
  });

  it('só flags (nenhum arquivo posicional) ⇒ falha (exit 2)', () => {
    const r = run(['--fix']);
    expect(r.code).toBe(GUARD_EXIT);
    expect(r.out).toContain('nenhum arquivo informado');
  });
});

describe('lint-md:file — alvo não-Markdown e diretório (S14)', () => {
  it('alvo existente não-`.md` ⇒ falha (exit 2) em vez de "Linting: 1 file · exit 0"', () => {
    const r = run(['package.json']);
    expect(r.code).toBe(GUARD_EXIT);
    expect(r.out).toContain('não é(são) Markdown');
    expect(r.out).toContain('package.json');
  });

  it('alvo diretório ⇒ falha (exit 2) em vez de lintar .mjs/.sh como Markdown', () => {
    const r = run(['scripts']);
    expect(r.code).toBe(GUARD_EXIT);
    expect(r.out).toContain('diretório');
    expect(r.out).toContain('scripts');
  });
});

describe('lint-md:file — delegação ao CLI (S14)', () => {
  it(
    'alvo .md existente mas IGNORADO ⇒ falha (exit 2) em vez de "Linting: 0 files · exit 0"',
    () => {
      // `AGENTS.md` existe na raiz e está em `ignores` do `.markdownlint-cli2.jsonc`.
      const r = run(['AGENTS.md'], CLI_TIMEOUT_MS);
      expect(r.code).toBe(GUARD_EXIT);
      expect(r.out).toContain('Linting: 0 files');
      expect(r.out).toContain('ignores');
    },
    CLI_TIMEOUT_MS,
  );

  it(
    'arquivo .md limpo ⇒ delega ao CLI e sai 0 ("Linting: 1 file")',
    () => {
      const p = writeMd('limpo.md', '# Título\n\nParágrafo de teste.\n');
      const r = run([p], CLI_TIMEOUT_MS);
      expect(r.code).toBe(0);
      expect(r.out).toContain('Linting: 1 file');
      expect(r.out).toContain('0 issues');
    },
    CLI_TIMEOUT_MS,
  );

  it(
    'arquivo .md com defeito (MD022) ⇒ propaga exit 1 do CLI',
    () => {
      const p = writeMd('defeito.md', '# Título\nParágrafo sem linha em branco após o heading.\n');
      const r = run([p], CLI_TIMEOUT_MS);
      expect(r.code).toBe(1);
      expect(r.out).toContain('MD022');
    },
    CLI_TIMEOUT_MS,
  );
});
