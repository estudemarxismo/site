import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Cloudflare Workers Static Assets & CI/CD security config', () => {
  it('configures wrangler.jsonc for pure static assets without Worker script', () => {
    const raw = fs.readFileSync(path.resolve('wrangler.jsonc'), 'utf-8');
    const cfg = JSON.parse(raw) as {
      name: string;
      main?: string;
      assets?: { directory: string; not_found_handling?: string };
    };
    expect(cfg.name).toBe('estudemarxismo');
    expect(cfg.main).toBeUndefined();
    expect(cfg.assets?.directory).toBe('./dist');
    expect(cfg.assets?.not_found_handling).toBe('404-page');
  });

  it('defines required security and immutable cache headers in public/_headers', () => {
    const headers = fs.readFileSync(path.resolve('public/_headers'), 'utf-8');
    expect(headers).toContain('X-Frame-Options: DENY');
    expect(headers).toContain('X-Content-Type-Options: nosniff');
    expect(headers).toContain('Referrer-Policy: strict-origin-when-cross-origin');
    expect(headers).toContain('Content-Security-Policy:');
    expect(headers).toContain('/_astro/*');
    expect(headers).toContain('/fonts/*');
    expect(headers).toContain('Cache-Control: public, max-age=31536000, immutable');
  });

  it('nunca permite cache de rotas sensíveis a estado em runtime (/manutencao)', () => {
    const headers = fs.readFileSync(path.resolve('public/_headers'), 'utf-8');
    const rules = headers
      .split(/\r?\n/)
      .reduce<Array<{ pattern: string; headers: Record<string, string> }>>((acc, rawLine) => {
        const line = rawLine.replace(/\s+$/, '');
        if (!line.trim() || line.trimStart().startsWith('#')) return acc;
        if (/^\s/.test(line)) {
          const idx = line.indexOf(':');
          if (idx > -1 && acc.length) {
            acc[acc.length - 1].headers[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
          }
          return acc;
        }
        acc.push({ pattern: line.trim(), headers: {} });
        return acc;
      }, []);

    // `_headers` casa por caminho exato; cobrimos a rota com e sem barra final.
    for (const pattern of ['/manutencao', '/manutencao/*']) {
      const rule = rules.find((r) => r.pattern === pattern);
      expect(rule, `regra ${pattern} ausente em public/_headers`).toBeDefined();
      expect(rule!.headers['Cache-Control']).toBe('no-store');
    }

    // As rotas estáticas imutáveis continuam com cache longo (sem regressão).
    const astro = rules.find((r) => r.pattern === '/_astro/*');
    expect(astro!.headers['Cache-Control']).toBe('public, max-age=31536000, immutable');
  });

  it('libera WASM do Pagefind na CSP sem afrouxar o script-src (P0 busca)', () => {
    const headers = fs.readFileSync(path.resolve('public/_headers'), 'utf-8');
    const cspLine = headers
      .split('\n')
      .find((line) => line.trimStart().startsWith('Content-Security-Policy:'));
    expect(cspLine, 'CSP ausente em public/_headers').toBeDefined();
    const csp = cspLine as string;

    const scriptSrc = csp
      .split(';')
      .map((d) => d.trim())
      .find((d) => d.startsWith('script-src '));
    expect(scriptSrc, 'diretiva script-src ausente').toBeDefined();

    // Pagefind 1.6 compila WASM → exige 'wasm-unsafe-eval' (não 'unsafe-eval').
    expect(scriptSrc).toContain("'wasm-unsafe-eval'");
    // Nunca afrouxar para 'unsafe-eval' — é o vetor de XSS que a CSP existe para barrar.
    expect(scriptSrc).not.toContain("'unsafe-eval'");
    // Fontes legítimas preservadas.
    expect(scriptSrc).toContain("'self'");
    expect(scriptSrc).toContain("'unsafe-inline'");
    expect(scriptSrc).toContain('https://static.cloudflareinsights.com');

    // Demais diretivas de endurecimento intactas.
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it('pins all GitHub Actions by full 40-char commit SHA with minimal permissions', () => {
    const ci = fs.readFileSync(path.resolve('.github/workflows/ci.yml'), 'utf-8');
    expect(ci).toContain('contents: read');
    expect(ci).toContain('npm ci');
    expect(ci).toContain('npm audit --audit-level=high');
    expect(ci).toContain('npm audit signatures');
    expect(ci).toContain('npm run lint');
    expect(ci).toContain('npx astro check');
    expect(ci).toContain('npm test');
    expect(ci).toContain('npm run build');
    expect(ci).toContain('npm run test:e2e');

    const usesMatches = [...ci.matchAll(/uses:\s*([^\s#]+)/g)];
    expect(usesMatches.length).toBeGreaterThanOrEqual(2);
    for (const m of usesMatches) {
      expect(m[1]).toMatch(/^[^@]+@[0-9a-f]{40}$/);
    }
  });

  it('configures Dependabot with 7-day minor/patch and 90-day major cooldown', () => {
    const dep = fs.readFileSync(path.resolve('.github/dependabot.yml'), 'utf-8');
    expect(dep).toContain('default-days: 7');
    expect(dep).toContain('semver-major-days: 90');
    expect(dep).toContain('version-update:semver-major');
  });

  it('poda os bundles de UI do Pagefind não usados no fim do build (#42)', () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf-8')) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts.build).toContain('prune-pagefind-ui.mjs');
    expect(fs.existsSync(path.resolve('scripts/prune-pagefind-ui.mjs'))).toBe(true);
  });

  it('GATE 2 executa o check do ref base, nunca da árvore do PR (anti-forja)', () => {
    const wf = fs.readFileSync(path.resolve('.github/workflows/gate2-review.yml'), 'utf-8');
    const lines = wf.split(/\r?\n/).map((l) => l.trim());
    // O gate NÃO pode rodar o script direto da árvore do PR: um PR que adultere
    // scripts/check-gate2-review.mjs (ou o classificador importado) forjaria o
    // próprio veredito e passaria verde sem parecer @sec.
    expect(lines).not.toContain('run: node scripts/check-gate2-review.mjs');
    // O código do gate vem do ref base confiável (GATE2_TARGET_REF = origin/main),
    // extraído para um diretório temporário preservando o layout dos imports.
    expect(wf).toContain('GATE2_TARGET_REF');
    expect(wf).toContain('git archive');
    expect(lines).toContain('node "$gate_tmp/scripts/check-gate2-review.mjs"');
    // Histórico completo continua necessário (merge-base/diff por SHA do PR).
    expect(wf).toContain('fetch-depth: 0');
  });

  it('GATE 2 usa pull_request_target — a definição do workflow vem do branch padrão, não do PR', () => {
    const wf = fs.readFileSync(path.resolve('.github/workflows/gate2-review.yml'), 'utf-8');
    const lines = wf.split(/\r?\n/).map((l) => l.trim());
    // Em `pull_request` o GitHub executa o workflow TRAZIDO PELO PR: editar este
    // arquivo (ex.: trocar o `run:` do gate por `echo ok`) neutralizaria o passo e
    // deixaria o check obrigatório verde sem parecer. `pull_request_target` executa
    // sempre a definição do branch padrão (a main).
    expect(wf).toContain('pull_request_target:');
    expect(lines).not.toContain('pull_request:');
    // Checkout EXPLÍCITO do branch padrão (nunca do head/merge ref) e sem
    // persistir credenciais na árvore do workspace. O `ref:` NÃO pode conter
    // `github.event.pull_request.*`/`github.head_ref` — é o que a regra Semgrep
    // `pull-request-target-code-checkout` (gate obrigatório) procura, e o gate
    // nunca faz checkout de código do PR.
    expect(lines).toContain('ref: ${{ github.event.repository.default_branch }}');
    expect(lines.some((l) => /^ref:\s*\$\{\{\s*github\.(event\.pull_request\.|head_ref)/.test(l))).toBe(false);
    expect(lines).toContain('persist-credentials: false');
    // O head do PR entra apenas como OBJETO git (`refs/pull/<N>/head`, existe
    // inclusive para PRs de fork) e é validado contra o head do evento.
    expect(wf).toContain('+refs/pull/${PR_NUMBER}/head:refs/gate2/prhead');
    expect(wf).toContain('!= "$HEAD_SHA"');
    // Nada do head é checado/executado; token de leitura.
    expect(wf).not.toContain('github.event.pull_request.head.ref');
    expect(wf).toContain('pull-requests: read');
  });
});
