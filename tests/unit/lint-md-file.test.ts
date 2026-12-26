import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Fail-closed do `npm run lint:md:file` (achado S10 do parecer
// `docs/reviews/markdownlint-site-review.md`, rodada 3).
//
// O markdownlint-cli2 0.24.2 com `--no-globs` sai com 0 lintando 0 arquivos
// (`Linting: 0 files` · `0 issues in 0 files`) quando não recebe alvo algum —
// verde falso. O wrapper `scripts/lint-md-file.mjs` fecha isso antes de chamar o
// CLI. Estes casos rodam o wrapper com `process.execPath`; todos os cenários
// fail-closed retornam ANTES de invocar o `npx`, então o teste é hermético (sem
// rede). O código de guarda é 2 (distinto de 0 = limpo e 1 = issues do CLI).

const SCRIPT = path.resolve('scripts/lint-md-file.mjs');
const GUARD_EXIT = 2;

function run(args: string[]): { code: number; out: string } {
  try {
    const out = execFileSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
    return { code: 0, out };
  } catch (err) {
    const e = err as { status?: number; stdout?: string; stderr?: string };
    return { code: e.status ?? -1, out: `${e.stdout ?? ''}${e.stderr ?? ''}` };
  }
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
