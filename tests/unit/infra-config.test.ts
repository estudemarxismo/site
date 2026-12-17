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
});
