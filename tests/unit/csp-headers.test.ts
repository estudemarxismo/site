// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  cspCoverageProblems,
  cspHashSource,
  cspInlineScriptHashes,
  parseCspDirectives,
  readCspFromHeaders,
  withInlineScriptHashes,
} from '../../scripts/lib/csp-headers.mjs';

/**
 * CSP endurecida (achado **S3** do review `site-publico`, card `t_e557fb7e`).
 *
 * A CSP de `public/_headers` deixa de aceitar `script-src 'unsafe-inline'`: os
 * scripts inline que o próprio Astro emite (anti-FOUC de tema/leitura, registro do
 * Service Worker e loaders de hidratação) são liberados por **hash sha256**, e
 * qualquer script inline novo/desconhecido passa a ser bloqueado pelo navegador.
 *
 * A lista de hashes é derivada do `dist` (`scripts/allowed-inline-scripts.json`,
 * regenerável com `node scripts/check-published-html.mjs --update`) e verificada
 * pelo gate de build — este teste trava o contrato estático dos dois arquivos.
 */

const ROOT = process.cwd();
const HEADERS_PATH = path.resolve(ROOT, 'public/_headers');
const ALLOWLIST_PATH = path.resolve(ROOT, 'scripts/allowed-inline-scripts.json');

/** Token como aparece na diretiva (aspas simples obrigatórias para hash source). */
const hash = (hexDigest: string): string => `'${cspHashSource(hexDigest)}'`;

const headersText = (): string => fs.readFileSync(HEADERS_PATH, 'utf-8');
const allowlistHashes = (): string[] =>
  (JSON.parse(fs.readFileSync(ALLOWLIST_PATH, 'utf-8')) as { hashes?: string[] }).hashes ?? [];

/** Tokens de uma diretiva da CSP real do repositório. */
const directive = (name: string): string[] => {
  const csp = readCspFromHeaders(headersText());
  expect(csp, 'CSP ausente em public/_headers').toBeTruthy();
  const tokens = parseCspDirectives(csp as string).get(name);
  expect(tokens, `diretiva ${name} ausente na CSP`).toBeDefined();
  return tokens as string[];
};

/** Bloco `/*` do `_headers` (headers globais do site). */
const globalHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {};
  let inGlobalBlock = false;
  for (const rawLine of headersText().split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/, '');
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      inGlobalBlock = line.trim() === '/*';
      continue;
    }
    if (!inGlobalBlock) continue;
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    headers[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return headers;
};

describe('public/_headers — script-src por hash (sem unsafe-inline)', () => {
  it("não aceita 'unsafe-inline' nem 'unsafe-eval' em script-src", () => {
    const scriptSrc = directive('script-src');
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(scriptSrc).not.toContain("'unsafe-eval'");
    // `default-src` não pode reintroduzir o furo (diretivas ausentes caem nele).
    expect(directive('default-src')).not.toContain("'unsafe-inline'");
  });

  it('libera os scripts inline por sha256 e mantém o WASM do Pagefind', () => {
    const scriptSrc = directive('script-src');
    expect(scriptSrc).toContain("'self'");
    expect(scriptSrc).toContain("'wasm-unsafe-eval'");
    const hashes = cspInlineScriptHashes(readCspFromHeaders(headersText()) as string);
    expect(hashes.length, 'nenhum hash sha256 na CSP').toBeGreaterThan(0);
    for (const hash of hashes) {
      // `sha256-` + base64 de 32 bytes (44 caracteres, com padding).
      expect(hash, `token malformado: ${hash}`).toMatch(/^sha256-[A-Za-z0-9+/]{43}=$/);
    }
  });

  it('a lista de hashes da CSP é exatamente a allowlist de scripts inline do dist', () => {
    const cspHashes = cspInlineScriptHashes(readCspFromHeaders(headersText()) as string).sort();
    const expected = [...new Set(allowlistHashes().map((hex) => cspHashSource(hex)))].sort();
    expect(expected.length, 'allowlist de scripts inline vazia').toBeGreaterThan(0);
    // Mensagem de regeneração: os dois arquivos são gerados pelo mesmo comando.
    expect(cspHashes, 'rode `node scripts/check-published-html.mjs --update`').toEqual(expected);
  });
});

describe('public/_headers — higiene de allowlist e isolamento entre origens', () => {
  it('não libera o Cloudflare Insights enquanto o beacon não é emitido no build', () => {
    // O beacon só existe se `PUBLIC_CF_WEB_ANALYTICS_TOKEN` estiver setado no build
    // (não está: `gh variable list` só tem `ENABLE_CLOUDFLARE_DEPLOY` e o HTML ao vivo
    // não carrega `beacon.min.js`). Ativar é decisão explícita e o gate de build exige
    // CSP + `/privacidade/` junto (ver docs/SEGURANCA-CONTEUDO.md).
    expect(directive('script-src').some((token) => token.includes('cloudflareinsights.com'))).toBe(
      false,
    );
    expect(directive('connect-src').some((token) => token.includes('cloudflareinsights.com'))).toBe(
      false,
    );
    // O que o site realmente usa em runtime continua liberado.
    expect(directive('connect-src')).toContain("'self'");
    expect(directive('connect-src')).toContain('https://central.estudemarxismo.com.br');
  });

  it('declara COOP e CORP coerentes com frame-ancestors none / X-Frame-Options DENY', () => {
    const headers = globalHeaders();
    expect(headers['Cross-Origin-Opener-Policy']).toBe('same-origin');
    expect(headers['Cross-Origin-Resource-Policy']).toBe('same-origin');
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(directive('frame-ancestors')).toEqual(["'none'"]);
  });
});

describe('cspHashSource / parseCspDirectives', () => {
  it('converte o sha256 hexadecimal da allowlist no source CSP em base64', () => {
    // Vetor fixo (sha256 de "abc" = ba7816bf…0015ad) — independe da implementação.
    expect(cspHashSource('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')).toBe(
      'sha256-ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=',
    );
    expect(() => cspHashSource('abc')).toThrow(TypeError);
  });

  it('parseia diretivas e tokens sem confundir comentário nem atributo de outro header', () => {
    const parsed = parseCspDirectives(
      "default-src 'self'; script-src 'self' 'sha256-ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0='; frame-src https://www.youtube-nocookie.com",
    );
    expect(parsed.get('script-src')).toEqual([
      "'self'",
      "'sha256-ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0='",
    ]);
    expect(parsed.get('frame-src')).toEqual(['https://www.youtube-nocookie.com']);
  });
});

describe('withInlineScriptHashes — regeneração da CSP no _headers', () => {
  const HEX_A = '0df9a681956d3517ba546fb467fb16450db50fbe22a87f318e12789161f3b78f';
  const HEX_B = 'cac8b3c3c99d8fd799c0058e04eeac1bd87b989f799327386894fec7739df5b1';

  const sample = [
    '/*',
    '  X-Frame-Options: DENY',
    "  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://static.cloudflareinsights.com; connect-src 'self'",
    '',
    '/sw.js',
    '  Cache-Control: no-cache, must-revalidate',
    '',
  ].join('\r\n');

  it('remove unsafe-inline, aplica os hashes ordenados e preserva o resto do arquivo', () => {
    const updated = withInlineScriptHashes(sample, [HEX_B, HEX_A]);
    const csp = readCspFromHeaders(updated) as string;
    const scriptSrc = parseCspDirectives(csp).get('script-src') as string[];

    expect(scriptSrc).toEqual([
      "'self'",
      "'wasm-unsafe-eval'",
      'https://static.cloudflareinsights.com',
      hash(HEX_A),
      hash(HEX_B),
    ]);
    expect(csp).toContain("connect-src 'self'");
    expect(updated).toContain('X-Frame-Options: DENY');
    expect(updated).toContain('/sw.js\r\n  Cache-Control: no-cache, must-revalidate');
    // Preserva o CRLF do repositório (nada de reescrever o arquivo inteiro em LF).
    expect(updated.includes('\r\n')).toBe(true);
    expect(/[^\r]\n/.test(updated)).toBe(false);
  });

  it('é idempotente e descarta hashes que não estão mais no dist', () => {
    const once = withInlineScriptHashes(sample, [HEX_A, HEX_B]);
    const twice = withInlineScriptHashes(once, [HEX_A, HEX_B]);
    expect(twice).toBe(once);

    const stale = withInlineScriptHashes(once, [HEX_B]);
    const hashes = cspInlineScriptHashes(readCspFromHeaders(stale) as string);
    expect(hashes).toEqual([cspHashSource(HEX_B)]);
  });
});

describe('cspCoverageProblems — gate build ↔ CSP', () => {
  const cspWith = (tokens: string[]) =>
    `default-src 'self'; script-src 'self' ${tokens.join(' ')}; connect-src 'self' https://cloudflareinsights.com`;
  const HEX_A = '0df9a681956d3517ba546fb467fb16450db50fbe22a87f318e12789161f3b78f';

  it('aprova o estado atual do repositório (hashes iguais, sem beacon, sem Insights)', () => {
    const csp = `default-src 'self'; script-src 'self' ${hash(HEX_A)}; connect-src 'self'`;
    expect(cspCoverageProblems({ csp, inlineHashes: [HEX_A], beaconPresent: false })).toEqual([]);
  });

  it('reprova script inline do dist sem hash na CSP (seria bloqueado no navegador)', () => {
    const csp = cspWith([hash(HEX_A)]).replace(' https://cloudflareinsights.com', '');
    const problems = cspCoverageProblems({
      csp,
      inlineHashes: [HEX_A, 'aa'.repeat(32)],
      beaconPresent: false,
    });
    expect(problems.join('\n')).toMatch(/sem hash na CSP/i);
  });

  it('reprova hash órfão na CSP (allowlist precisa de --update)', () => {
    const csp = cspWith([hash(HEX_A), hash('bb'.repeat(32))]).replace(
      ' https://cloudflareinsights.com',
      '',
    );
    const problems = cspCoverageProblems({ csp, inlineHashes: [HEX_A], beaconPresent: false });
    expect(problems.join('\n')).toMatch(/hash .*não existe no dist|órfão/i);
  });

  it('exige os hosts do Insights quando o beacon está no build e reprova quando não está', () => {
    const withoutHosts = `default-src 'self'; script-src 'self' ${hash(HEX_A)}; connect-src 'self'`;
    expect(
      cspCoverageProblems({ csp: withoutHosts, inlineHashes: [HEX_A], beaconPresent: true }).join(
        '\n',
      ),
    ).toMatch(/beacon.*não está liberado/i);

    const withHosts =
      `default-src 'self'; script-src 'self' ${hash(HEX_A)} https://static.cloudflareinsights.com; ` +
      "connect-src 'self' https://cloudflareinsights.com";
    expect(
      cspCoverageProblems({ csp: withHosts, inlineHashes: [HEX_A], beaconPresent: true }),
    ).toEqual([]);
    expect(
      cspCoverageProblems({ csp: withHosts, inlineHashes: [HEX_A], beaconPresent: false }).join(
        '\n',
      ),
    ).toMatch(/cloudflareinsights/i);
  });

  it("reprova 'unsafe-inline' convivendo com hashes (diretiva ambígua)", () => {
    const csp = `default-src 'self'; script-src 'self' 'unsafe-inline' ${hash(HEX_A)}; connect-src 'self'`;
    expect(
      cspCoverageProblems({ csp, inlineHashes: [HEX_A], beaconPresent: false }).join('\n'),
    ).toMatch(/unsafe-inline/i);
  });
});
