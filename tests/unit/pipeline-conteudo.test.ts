import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Invariantes da faixa de conteúdo no pipeline (spec §8 / R1–R20). Leem os
// workflows e o classificador como texto e travam o contrato estrutural — a
// prova comportamental fica nos testes do classificador e do GATE 2.

const norm = (s: string): string => s.replace(/\r\n/g, '\n');

function readWorkflow(name: string): string {
  return norm(readFileSync(path.resolve('.github/workflows', name), 'utf-8'));
}

const WORKFLOWS = readdirSync('.github/workflows')
  .filter((f) => f.endsWith('.yml'))
  .map((f) => [f, readWorkflow(f)] as const);

/** Recorta o bloco de um job (a partir de `  <job>:` até o próximo job). */
function jobBlock(yaml: string, job: string): string {
  const m = new RegExp(`^  ${job}:\\n`, 'm').exec(yaml);
  if (!m) throw new Error(`job ${job} não encontrado`);
  const rest = yaml.slice(m.index + m[0].length);
  const next = /\n {2}[a-zA-Z0-9_-]+:\n/.exec(rest);
  return yaml.slice(m.index, m.index + m[0].length + (next ? next.index : rest.length));
}

/** Cabeçalho do job (antes de `steps:`), onde vivem `if:`/`needs:`/`permissions:`. */
const jobHeader = (block: string): string => block.split('\n    steps:')[0];

const CONTENT_ONLY_IF = "if: ${{ !cancelled() && needs.scope.outputs.content_only != 'true' }}";

describe('pipeline-conteudo — invariantes estruturais', () => {
  const ci = readWorkflow('ci.yml');
  const security = readWorkflow('security.yml');
  const preview = readWorkflow('preview.yml');
  const deploy = readWorkflow('deploy.yml');

  it('security.yml: job scope com checkout do ref base + saída content_only', () => {
    const scope = jobBlock(security, 'scope');
    expect(scope).toContain('name: Escopo (content-only?)');
    expect(scope).toContain('ref: ${{ github.event.pull_request.base.sha || github.sha }}');
    expect(scope).toContain('persist-credentials: false');
    expect(scope).toContain('content_only: ${{ steps.classify.outputs.content_only }}');
    expect(scope).toContain('scripts/ci/classify-scope.mjs');
  });

  it('security.yml: semgrep/trivy-fs com needs:scope + !cancelled(); gitleaks sempre roda', () => {
    for (const job of ['semgrep', 'trivy-fs']) {
      const header = jobHeader(jobBlock(security, job));
      expect(header, `${job} needs`).toContain('needs: scope');
      expect(header, `${job} if`).toContain(CONTENT_ONLY_IF);
    }
    const gitleaksHeader = jobHeader(jobBlock(security, 'gitleaks'));
    expect(gitleaksHeader).not.toContain('needs:');
    expect(gitleaksHeader).not.toContain('if:');
  });

  it('preview.yml: job scope + guard do preview (fork + content-only + !cancelled())', () => {
    const scope = jobBlock(preview, 'scope');
    expect(scope).toContain('ref: ${{ github.event.pull_request.base.sha || github.sha }}');
    expect(scope).toContain('scripts/ci/classify-scope.mjs');
    const previewHeader = jobHeader(jobBlock(preview, 'preview'));
    expect(previewHeader).toContain('needs: scope');
    expect(previewHeader).toContain('!cancelled()');
    expect(previewHeader).toContain("needs.scope.outputs.content_only != 'true'");
    expect(previewHeader).toContain('github.event.pull_request.head.repo.full_name == github.repository');
  });

  it('ci.yml: job content com preview (wrangler, comentário) e permissões', () => {
    const content = jobBlock(ci, 'content');
    expect(content).toContain('Content-only (Astro check + build + preview)');
    expect(content).toContain('pull-requests: write');
    expect(content).toContain('wrangler@4.174.0 versions upload');
    expect(content).toContain('<!-- preview-url -->');
    expect(content).toContain('timeout-minutes: 15');
    expect(content).toContain('PUBLIC_CF_WEB_ANALYTICS_TOKEN');
  });

  it('preview comment lookup: sem `| head -n1` a jusante de gh (SIGPIPE/141 sob pipefail) — S1', () => {
    const pairs = [
      ['ci.yml content', jobBlock(ci, 'content')],
      ['preview.yml preview', jobBlock(preview, 'preview')],
    ] as const;
    for (const [name, block] of pairs) {
      // pega o 1º id em bash puro (sem pipe para `head`, que sob `set -euo pipefail`
      // derruba o step com exit 141 quando há >1 comentário e o gh escreve outra página)
      expect(block, name).toContain('comment_ids="$(gh api --paginate');
      expect(block, name).toContain('comment_id="${comment_ids%%');
      expect(block, name).not.toContain('| head -n1)"');
    }
  });

  it('ci.yml: artefato dist-<sha> publicado na main (content e smoke) com envs de build', () => {
    for (const job of ['content', 'smoke']) {
      const block = jobBlock(ci, job);
      expect(block, `${job} artifact`).toContain('name: dist-${{ github.sha }}');
      expect(block).toContain('path: dist');
      expect(block).toContain('retention-days: 7');
      expect(block).toContain('if-no-files-found: error');
      expect(block).toContain('PUBLIC_APP_VERSION');
      expect(block).toContain('PUBLIC_COMMIT_SHA');
      expect(block).toContain('PUBLIC_BUILT_AT');
    }
  });

  it('deploy.yml: download do artefato por run-id/name + guarda + fallback', () => {
    const deployJob = jobBlock(deploy, 'deploy');
    expect(jobHeader(deployJob)).toContain('actions: read');
    expect(deployJob).toContain('uses: actions/download-artifact@d3f86a106a0bac45b974a628896c90dbdf5c8093');
    expect(deployJob).toContain('name: dist-${{ github.event.workflow_run.head_sha }}');
    expect(deployJob).toContain('run-id: ${{ github.event.workflow_run.id }}');
    expect(deployJob).toContain('github-token: ${{ secrets.GITHUB_TOKEN }}');
    expect(deployJob).toContain('continue-on-error: true');
    expect(deployJob).toContain('test -s dist/index.html');
    expect(deployJob).toContain('test -d dist/pagefind');
    expect(deployJob).toContain("if: steps.artifact.outcome != 'success'");
    // kill-switch e deploy inalterados
    expect(deployJob).toContain("vars.ENABLE_CLOUDFLARE_DEPLOY == 'true'");
    expect(deployJob).toContain('npx --yes wrangler@4.174.0 deploy');
  });

  it('wrangler@4.174.0 pinado nos três pontos (ci content · preview · deploy)', () => {
    expect(jobBlock(ci, 'content')).toContain('wrangler@4.174.0');
    expect(preview).toContain('wrangler@4.174.0');
    expect(deploy).toContain('wrangler@4.174.0');
  });

  it('nenhum workflow usa filtro de caminho no evento (paths:) — R6', () => {
    for (const [name, yaml] of WORKFLOWS) {
      expect(/^\s*paths(-ignore)?:/m.test(yaml), `${name} não pode filtrar paths`).toBe(false);
    }
  });

  it('definição de conteúdo não é duplicada (R1): só o classificador tem a regex', () => {
    const scriptFiles = [
      ...readdirSync('scripts').filter((f) => f.endsWith('.mjs')).map((f) => path.join('scripts', f)),
      ...readdirSync('scripts/ci').filter((f) => f.endsWith('.mjs')).map((f) => path.join('scripts/ci', f)),
    ];
    for (const file of scriptFiles) {
      if (file.endsWith(path.join('ci', 'classify-scope.mjs'))) continue;
      const text = readFileSync(file, 'utf-8');
      expect(text, `${file} não pode repetir a regex de conteúdo`).not.toMatch(/CONTENT_RE|\^\(src\/content\//);
    }
    for (const [name, yaml] of WORKFLOWS) {
      expect(yaml, `${name} não pode repetir a regex de conteúdo`).not.toMatch(/CONTENT_RE|\^\(src\/content\//);
    }
  });
});
