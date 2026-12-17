import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Contrato "capacidade ↔ CSP" (issue P0 da busca).
 *
 * Regra: enquanto o projeto depender da busca Pagefind 1.6 — que **compila o índice
 * como WebAssembly** — a CSP de `public/_headers` PRECISA liberar `'wasm-unsafe-eval'`
 * no `script-src` (e nunca afrouxar para `'unsafe-eval'`). Este teste deriva a
 * capacidade do próprio repositório (dependência/build/source), então remover o
 * Pagefind desativa o assert de WASM automaticamente — mas reintroduzi-lo sem a
 * diretiva de CSP quebra o gate. Simples e à prova de recaída.
 */

const ROOT = process.cwd();
const CODE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.astro']);
const PAGEFIND_REFERENCE = /(?:\/pagefind\/pagefind\.js|from\s+['"]pagefind['"]|require\(['"]pagefind['"]\)|@pagefind\/|['"]pagefind['"])/;

function readJson(relativePath: string): Record<string, unknown> | null {
  try {
    return JSON.parse(fs.readFileSync(path.resolve(ROOT, relativePath), 'utf-8')) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

function sourceReferencesPagefind(dir: string): boolean {
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop() as string;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
        stack.push(full);
        continue;
      }
      if (!CODE_EXTENSIONS.has(path.extname(entry.name))) continue;
      let content: string;
      try {
        content = fs.readFileSync(full, 'utf-8');
      } catch {
        continue;
      }
      if (PAGEFIND_REFERENCE.test(content)) return true;
    }
  }
  return false;
}

/** Detecta a capacidade Pagefind (WASM) a partir de dependências, build, lock e source. */
function detectPagefindCapability(): { present: boolean; evidence: string[] } {
  const evidence: string[] = [];

  const pkg = readJson('package.json');
  const deps = { ...(pkg?.dependencies as object), ...(pkg?.devDependencies as object) } as Record<
    string,
    string
  >;
  if (deps.pagefind) evidence.push(`package.json: pagefind@${deps.pagefind}`);

  const build = (pkg?.scripts as Record<string, string> | undefined)?.build ?? '';
  if (build.includes('pagefind')) evidence.push('package.json scripts.build invoca pagefind');

  const lock = path.resolve(ROOT, 'package-lock.json');
  if (fs.existsSync(lock) && fs.readFileSync(lock, 'utf-8').includes('"node_modules/pagefind"')) {
    evidence.push('package-lock.json contém node_modules/pagefind');
  }

  if (
    fs.existsSync(path.resolve(ROOT, 'dist/pagefind')) ||
    fs.existsSync(path.resolve(ROOT, 'public/pagefind'))
  ) {
    evidence.push('diretório de índice pagefind presente');
  }

  if (sourceReferencesPagefind(path.resolve(ROOT, 'src'))) {
    evidence.push('src/ importa /pagefind/pagefind.js');
  }

  return { present: evidence.length > 0, evidence };
}

function scriptSrcDirective(): string {
  const headers = fs.readFileSync(path.resolve(ROOT, 'public/_headers'), 'utf-8');
  const cspLine = headers
    .split('\n')
    .find((line) => line.trimStart().startsWith('Content-Security-Policy:'));
  expect(cspLine, 'CSP ausente em public/_headers').toBeDefined();
  const directive = (cspLine as string)
    .split(';')
    .map((d) => d.trim())
    .find((d) => d.startsWith('script-src '));
  expect(directive, 'diretiva script-src ausente').toBeDefined();
  return directive as string;
}

describe('Contrato capacidades ↔ CSP (Pagefind/WASM)', () => {
  it('detecta a capacidade Pagefind (WASM) no repositório', () => {
    const { present, evidence } = detectPagefindCapability();
    expect(
      present,
      `Esperava detectar a capacidade Pagefind pelo menos no package.json/lock/source. ${evidence.join(' | ')}`,
    ).toBe(true);
  });

  it("exige 'wasm-unsafe-eval' no script-src enquanto o Pagefind (WASM) existir", () => {
    const { present, evidence } = detectPagefindCapability();
    if (!present) {
      // Sem capacidade WASM: nada a exigir (a CSP pode ficar sem o token).
      return;
    }
    const scriptSrc = scriptSrcDirective();
    expect(
      scriptSrc,
      `Pagefind presente (${evidence.join(' | ')}) mas a CSP não libera WASM`,
    ).toContain("'wasm-unsafe-eval'");
  });

  it("nunca afrouxa o script-src com 'unsafe-eval' (vetor de XSS)", () => {
    // Independe da capacidade: a CSP nunca deve conter 'unsafe-eval'.
    expect(scriptSrcDirective()).not.toContain("'unsafe-eval'");
  });
});
