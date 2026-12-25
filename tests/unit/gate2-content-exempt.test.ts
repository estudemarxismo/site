import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

// Isenção content-only do GATE 2 (spec §3.3, casos C1–C12). Cada caso monta um
// repositório git temporário, cria commits reais e roda o check em `--mode
// enforce` — a isenção é decidida por caminho (classificador único), nunca por autor.
//
// Anti-forja (A1 do parecer `pipeline-conteudo`): o check lê o classificador de
// `origin/main` (ref alvo), não da árvore do PR. Nos fixtures o ref
// `origin/main` é apontado para o commit-BASE de cada cenário, de modo que o
// PR não consegue influenciar o classificador que o julga.

const SCRIPT = path.resolve('scripts/check-gate2-review.mjs');
const CLASSIFIER_REL = 'scripts/ci/classify-scope.mjs';
const CLASSIFIER_FORGED = [
  '// classificador adulterado pelo PR: tudo é conteúdo',
  'export function isContentPath() { return true; }',
  'export function classifyFiles() { return "content"; }',
  '',
].join('\n');

const repos: string[] = [];

// O hook `pre-commit` (`npm test`) roda com `GIT_DIR`/`GIT_INDEX_FILE`
// exportados pelo git; sem sanitizar, os comandos `git` dos fixtures operariam
// no repositório REAL (já corrompeu index/branch de um worktree). Todo comando
// git daqui usa este env limpo.
const CLEAN_GIT_ENV: NodeJS.ProcessEnv = { ...process.env };
for (const key of [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_COMMON_DIR',
  'GIT_PREFIX',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
]) {
  delete CLEAN_GIT_ENV[key];
}

function newRepo(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'gate2-content-'));
  repos.push(dir);
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: dir, env: CLEAN_GIT_ENV });
  // A base do repo espelha a origem: `scripts/` (classificador + check) já vive
  // na `main`. É por isso que o PR não pode decidir o classificador que o julga.
  cpSync(path.resolve('scripts'), path.join(dir, 'scripts'), { recursive: true });
  commit(dir, 'chore: scripts da origem (classificador + GATE 2)');
  return dir;
}

function git(repo: string, args: string[]): string {
  return execFileSync('git', args, { cwd: repo, encoding: 'utf8', env: CLEAN_GIT_ENV }).trim();
}

function write(repo: string, rel: string, content = 'x\n'): void {
  const abs = path.join(repo, rel);
  mkdirSync(path.dirname(abs), { recursive: true });
  writeFileSync(abs, content);
}

function commit(repo: string, message: string, { empty = false } = {}): string {
  git(repo, ['add', '-A']);
  const args = ['-c', 'user.email=t@t.test', '-c', 'user.name=test', '-c', 'commit.gpgsign=false', 'commit', '-m', message];
  if (empty) args.push('--allow-empty');
  execFileSync('git', args, { cwd: repo, encoding: 'utf8', env: CLEAN_GIT_ENV });
  return git(repo, ['rev-parse', 'HEAD']);
}

/** Aponta o ref alvo (`origin/main`, default do check) para o commit-base. */
function setTarget(repo: string, sha: string): void {
  git(repo, ['update-ref', 'refs/remotes/origin/main', sha]);
}

interface RunResult {
  code: number;
  out: string;
}

function runCheck(
  repo: string,
  opts: { base: string; head: string; pr?: string; draft?: boolean; script?: string },
): RunResult {
  const args = [
    opts.script ?? SCRIPT,
    '--repo', 'estudemarxismo/site',
    '--pr', opts.pr ?? '107',
    '--base', opts.base,
    '--head', opts.head,
    '--author', 'estudemarxismo-cms[bot]',
    '--mode', 'enforce',
  ];
  if (opts.draft) args.push('--draft', 'true');
  try {
    const out = execFileSync(process.execPath, args, { cwd: repo, encoding: 'utf8', env: CLEAN_GIT_ENV });
    return { code: 0, out };
  } catch (err) {
    const e = err as { status?: number; stdout?: string; stderr?: string };
    return { code: e.status ?? 1, out: `${e.stdout ?? ''}${e.stderr ?? ''}` };
  }
}

/** Cria repo com um commit-base vazio + um commit com os caminhos dados. */
function repoWithDiff(files: string[]): { repo: string; base: string; head: string } {
  const repo = newRepo();
  const base = commit(repo, 'chore: base', { empty: true });
  setTarget(repo, base);
  for (const f of files) write(repo, f);
  const head = commit(repo, 'feat: conteúdo (#107)');
  return { repo, base, head };
}

afterAll(() => {
  for (const r of repos) rmSync(r, { recursive: true, force: true });
});

describe('GATE 2 — isenção content-only (C1–C12)', () => {
  it('C1 · diff só em src/content/** ⇒ isento (exit 0)', () => {
    const { repo, base, head } = repoWithDiff(['src/content/textos/pt-br/x.mdx']);
    const r = runCheck(repo, { base, head });
    expect(r.code).toBe(0);
    expect(r.out).toContain('Isento — content-only');
  });

  it('C2 · src/content/** + public/media/<sha>.avif ⇒ isento', () => {
    const { repo, base, head } = repoWithDiff([
      'src/content/textos/pt-br/x.mdx',
      'public/media/0123456789ab.avif',
    ]);
    const r = runCheck(repo, { base, head });
    expect(r.code).toBe(0);
    expect(r.out).toContain('Isento — content-only');
  });

  it('C3 · src/content/** + scripts/x.mjs ⇒ não isento (exit 1, sem parecer)', () => {
    const { repo, base, head } = repoWithDiff(['src/content/textos/pt-br/x.mdx', 'scripts/x.mjs']);
    const r = runCheck(repo, { base, head });
    expect(r.code).toBe(1);
    expect(r.out).toContain('Sem parecer');
  });

  it('C4 · docs/x.md + src/content/** (misto) ⇒ não isento (exit 1)', () => {
    const { repo, base, head } = repoWithDiff(['docs/x.md', 'src/content/textos/pt-br/x.mdx']);
    const r = runCheck(repo, { base, head });
    expect(r.code).toBe(1);
    expect(r.out).toContain('Sem parecer');
  });

  it('C5 · diff só docs/** / CHANGELOG.md ⇒ docs-only (inalterado, exit 0)', () => {
    const { repo, base, head } = repoWithDiff(['docs/x.md', 'CHANGELOG.md']);
    const r = runCheck(repo, { base, head });
    expect(r.code).toBe(0);
    expect(r.out).toContain('docs-only');
  });

  it('C6 · content.config.ts (arquivo, não diretório) ⇒ não isento (exit 1)', () => {
    const { repo, base, head } = repoWithDiff(['src/content.config.ts']);
    const r = runCheck(repo, { base, head });
    expect(r.code).toBe(1);
    expect(r.out).toContain('Sem parecer');
  });

  it('C7 · rename scripts/x.mjs → src/content/** ⇒ não isento (--no-renames, exit 1)', () => {
    const repo = newRepo();
    write(repo, 'scripts/x.mjs');
    const base = commit(repo, 'chore: adiciona scripts/x.mjs');
    setTarget(repo, base);
    mkdirSync(path.join(repo, 'src/content/textos/pt-br'), { recursive: true });
    git(repo, ['mv', 'scripts/x.mjs', 'src/content/textos/pt-br/x.mdx']);
    const head = commit(repo, 'refactor: move para conteúdo');
    const r = runCheck(repo, { base, head });
    expect(r.code).toBe(1);
    expect(r.out).toContain('Sem parecer');
  });

  it('C8 · PR content-only com draft:true ⇒ isento por draft (ordem das isenções)', () => {
    const { repo, base, head } = repoWithDiff(['src/content/textos/pt-br/x.mdx']);
    const r = runCheck(repo, { base, head, draft: true });
    expect(r.code).toBe(0);
    expect(r.out).toContain('draft');
  });

  it('C9 · public/media/x.svg e public/media/x.html ⇒ não isento (exit 1)', () => {
    for (const f of ['public/media/x.svg', 'public/media/x.html']) {
      const { repo, base, head } = repoWithDiff([f]);
      const r = runCheck(repo, { base, head });
      expect(r.code, `${f} deveria reprovar`).toBe(1);
      expect(r.out).toContain('Sem parecer');
    }
  });

  it('C10 · content-only que também carrega parecer antigo de outro PR ⇒ isento', () => {
    const repo = newRepo();
    // parecer APROVADO de outro PR vive na BASE (não entra no diff).
    write(
      repo,
      'docs/reviews/outra-feature-review.md',
      '---\nfeature: outra-feature\nverdict: APROVADO\npr: "#999"\nhead: 0000000000000000000000000000000000000000\n---\n',
    );
    const base = commit(repo, 'docs: parecer antigo');
    setTarget(repo, base);
    write(repo, 'src/content/textos/pt-br/x.mdx');
    const head = commit(repo, 'feat: conteúdo (#107)');
    const r = runCheck(repo, { base, head });
    expect(r.code).toBe(0);
    expect(r.out).toContain('Isento — content-only');
  });

  // C11 — regressão do A1 do parecer `pipeline-conteudo`: o PR adultera o próprio
  // classificador (`isContentPath` → true) e mistura conteúdo com código. Roda o
  // check COPIADO DENTRO do repo do PR (é o que o CI faz: script do merge ref),
  // então o "atual" (que importa o classificador irmão) fica vermelho; o fix lê o
  // classificador do ref alvo e reprova.
  it('C11 · PR adultera scripts/ci/classify-scope.mjs + código ⇒ não isento (exit 1)', () => {
    const repo = newRepo();
    const base = commit(repo, 'chore: base', { empty: true });
    setTarget(repo, base);
    write(repo, 'src/content/textos/pt-br/x.mdx');
    write(repo, 'src/data/evil.ts');
    write(repo, CLASSIFIER_REL, CLASSIFIER_FORGED);
    const head = commit(repo, 'feat: conteúdo (#107)');
    const r = runCheck(repo, { base, head, script: path.join(repo, 'scripts/check-gate2-review.mjs') });
    expect(r.code).toBe(1);
    expect(r.out).toContain('Sem parecer');
    expect(r.out).not.toContain('Isento — content-only');
  });

  // C12 — fail-safe: sem classificador no ref alvo (ex.: arquivo ainda não existe
  // na `main`) a isenção content-only NÃO é concedida — nunca decide pela árvore
  // do PR.
  it('C12 · ref alvo sem classificador ⇒ não isenta content-only (fail-safe, exit 1)', () => {
    const repo = newRepo();
    const base = commit(repo, 'chore: base', { empty: true });
    setTarget(repo, base);
    git(repo, ['update-ref', '-d', 'refs/remotes/origin/main']);
    write(repo, 'src/content/textos/pt-br/x.mdx');
    const head = commit(repo, 'feat: conteúdo (#107)');
    const r = runCheck(repo, { base, head });
    expect(r.code).toBe(1);
    expect(r.out).toContain('Sem parecer');
    expect(r.out).toContain('fail-safe');
  });
});
