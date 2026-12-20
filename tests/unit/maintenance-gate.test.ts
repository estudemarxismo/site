import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  MAINTENANCE_STATE_ENDPOINT,
  MAINTENANCE_STATE_TIMEOUT_MS,
  decideRedirect,
  fetchMaintenanceDecision,
} from '../../src/lib/maintenance-gate';

/**
 * Cobre a regra do gate de `/manutencao` (pedido do dono 18/12: "quando o site não
 * estiver em manutenção a rota /manutencao precisa redirecionar para a raiz /").
 *
 * Invariantes travadas aqui:
 *  1. Só redireciona com certeza positiva de manutenção desligada (`enabled === false`).
 *  2. Todo o resto (null, erro, timeout, HTTP != 2xx, payload estranho) ⇒ permanece.
 *  3. A CSP de `public/_headers` libera exatamente o host do CMS, sem ampliar nada.
 */

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => body,
  } as unknown as Response;
}

describe('maintenance-gate / decideRedirect', () => {
  it('redireciona quando o site está fora de manutenção', () => {
    expect(decideRedirect({ enabled: false, configured: true }, true)).toBe('redirect');
    // `configured` é irrelevante para a decisão: o flag `enabled` manda.
    expect(decideRedirect({ enabled: false, configured: false }, true)).toBe('redirect');
  });

  it('permanece quando a manutenção está ativa', () => {
    expect(decideRedirect({ enabled: true, configured: true }, true)).toBe('stay');
  });

  it('permanece quando o estado é desconhecido (enabled null) — fail-open', () => {
    expect(decideRedirect({ enabled: null, configured: false }, true)).toBe('stay');
  });

  it('permanece quando o CMS responde enabled null com erro (cf_unreachable) — fail-open', () => {
    // Contrato confirmado pelo @be: CF fora do ar ⇒ 200 { enabled: null, configured: true, error }
    expect(
      decideRedirect({ enabled: null, configured: true, error: 'cf_unreachable' }, true),
    ).toBe('stay');
  });

  it('permanece em respostas inválidas, ausentes ou não-ok', () => {
    expect(decideRedirect(null, true)).toBe('stay');
    expect(decideRedirect(undefined, true)).toBe('stay');
    expect(decideRedirect('false', true)).toBe('stay');
    expect(decideRedirect({}, true)).toBe('stay');
    expect(decideRedirect({ enabled: 'false' }, true)).toBe('stay');
    expect(decideRedirect({ enabled: 0 }, true)).toBe('stay');
    // Resposta com status de erro nunca redireciona, mesmo com o flag "certo".
    expect(decideRedirect({ enabled: false }, false)).toBe('stay');
  });
});

describe('maintenance-gate / fetchMaintenanceDecision', () => {
  it('usa o endpoint do CMS com cache desligado e timeout de 1,5s', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ enabled: true, configured: true }));

    await fetchMaintenanceDecision(fetchImpl as unknown as typeof fetch);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(MAINTENANCE_STATE_ENDPOINT);
    expect(url).toBe('https://central.estudemarxismo.com.br/api/maintenance/state');
    expect(init.cache).toBe('no-store');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(MAINTENANCE_STATE_TIMEOUT_MS).toBe(1500);
  });

  it('devolve redirect com 200 { enabled: false }', async () => {
    const fetchImpl = async () => jsonResponse({ enabled: false, configured: true });
    await expect(fetchMaintenanceDecision(fetchImpl as unknown as typeof fetch)).resolves.toBe(
      'redirect',
    );
  });

  it('devolve stay com 200 { enabled: true } e com { enabled: null }', async () => {
    const on = async () => jsonResponse({ enabled: true, configured: true });
    const unknown = async () => jsonResponse({ enabled: null, configured: false });
    await expect(fetchMaintenanceDecision(on as unknown as typeof fetch)).resolves.toBe('stay');
    await expect(fetchMaintenanceDecision(unknown as unknown as typeof fetch)).resolves.toBe(
      'stay',
    );
  });

  it('fail-open em HTTP de erro, JSON inválido e rejeição de rede', async () => {
    const httpError = async () => jsonResponse({ enabled: false }, false, 502);
    const badJson = async () =>
      ({ ok: true, status: 200, json: async () => Promise.reject(new Error('bad json')) }) as unknown as Response;
    const networkError = async () => Promise.reject(new TypeError('Failed to fetch'));

    await expect(
      fetchMaintenanceDecision(httpError as unknown as typeof fetch),
    ).resolves.toBe('stay');
    await expect(fetchMaintenanceDecision(badJson as unknown as typeof fetch)).resolves.toBe('stay');
    await expect(
      fetchMaintenanceDecision(networkError as unknown as typeof fetch),
    ).resolves.toBe('stay');
  });

  it('fail-open (sem loop) quando o fetch estoura o timeout', async () => {
    const hang = (_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'));
        });
      });

    await expect(
      fetchMaintenanceDecision(hang as unknown as typeof fetch, { timeoutMs: 20 }),
    ).resolves.toBe('stay');
  });
});

describe('maintenance-gate / contratos de repositório', () => {
  it('libera exatamente central.estudemarxismo.com.br no connect-src da CSP', () => {
    const headers = fs.readFileSync(path.resolve('public/_headers'), 'utf-8');
    const cspLine = headers
      .split('\n')
      .map((line) => line.trim())
      .find((line) => line.startsWith('Content-Security-Policy:'));
    expect(cspLine, 'CSP ausente em public/_headers').toBeDefined();

    const connectSrc = (cspLine as string)
      .replace(/^Content-Security-Policy:\s*/, '')
      .split(';')
      .map((directive) => directive.trim())
      .find((directive) => directive.startsWith('connect-src '));
    expect(connectSrc, 'diretiva connect-src ausente').toBeDefined();

    const sources = (connectSrc as string).replace('connect-src ', '').split(/\s+/).filter(Boolean);
    // Host do CMS presente (o gate precisa dele)…
    expect(sources).toContain('https://central.estudemarxismo.com.br');
    // …e nada além do já autorizado (não ampliamos a superfície da CSP). O host de
    // coleta do Cloudflare Insights saiu no achado S3 (`t_e557fb7e`): o beacon só
    // existe com `PUBLIC_CF_WEB_ANALYTICS_TOKEN` no build e hoje não é emitido.
    expect(new Set(sources)).toEqual(new Set(["'self'", 'https://central.estudemarxismo.com.br']));
    expect(sources.some((source) => source.includes('cloudflareinsights.com'))).toBe(false);
  });

  it('a página /manutencao executa o gate e usa location.replace (sem poluir histórico)', () => {
    const page = fs.readFileSync(path.resolve('src/pages/manutencao.astro'), 'utf-8');
    expect(page).toContain("from '../lib/maintenance-gate'");
    expect(page).toContain('fetchMaintenanceDecision(');
    expect(page).toContain("window.location.replace('/')");
    // Mantém noindex (SEO) nesta página utilitária.
    expect(page).toContain('noindex, nofollow');
  });
});