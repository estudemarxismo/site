/**
 * Gate da página estática `/manutencao` (pedido do dono, 18/12/2026).
 *
 * Por que existe: `/manutencao` é uma página estática de build (Cloudflare Workers
 * Static Assets, ver `docs/DEPLOY_CLOUDFLARE.md`). Quando o modo manutenção é
 * desligado no CMS (`central.estudemarxismo.com.br`), quem tiver o link salvo ficaria
 * preso na tela de manutenção. Este módulo consulta o estado público do flag e decide
 * se o visitante pode voltar para a raiz.
 *
 * Contrato consumido (card @be, `GET /api/maintenance/state`, `Cache-Control: 15s`):
 *   200 `{ enabled: boolean | null, configured: boolean, error?: string }`
 *
 * Regra de decisão — **fail-open** (nunca prender o visitante, nunca entrar em loop):
 *   - resposta `ok` e `enabled === false` → `'redirect'` (site no ar → raiz)
 *   - `enabled === true`                  → `'stay'` (manutenção ativa → permanece)
 *   - `enabled === null` (não configurado)→ `'stay'` (conservador: estado desconhecido)
 *   - erro / timeout / resposta não-ok / payload inválido → `'stay'`
 *
 * A lógica pura fica aqui (testável em `tests/unit/maintenance-gate.test.ts`); a página
 * só executa a decisão e chama `location.replace('/')` (substitui a entrada do
 * histórico, então o botão "voltar" não recoloca o visitante em `/manutencao`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §8 — Deploy e operação
 */

/**
 * URL pública do estado de manutenção no CMS (`GET /api/maintenance/state`,
 * `Cache-Control: 15s`). Fixa no código porque o gate roda no navegador do
 * visitante e precisa de um destino conhecido em build-time.
 *
 * @see docs/ARQUITETURA_CODIGO.md §8 — Deploy e operação
 */
export const MAINTENANCE_STATE_ENDPOINT =
  'https://central.estudemarxismo.com.br/api/maintenance/state';

/**
 * Teto de espera do `fetch`, em milissegundos (`1500`). Acima disso a consulta
 * é abortada e o estado vira desconhecido (`'stay'`): a página nunca fica presa
 * a uma resposta que não chega.
 *
 * @see docs/ARQUITETURA_CODIGO.md §8 — Deploy e operação
 */
export const MAINTENANCE_STATE_TIMEOUT_MS = 1500;

/**
 * Payload de `GET /api/maintenance/state` consumido pelo gate. `enabled` é o
 * flag do modo manutenção; `null` = não configurado (fail-open, permanece).
 *
 * @see docs/ARQUITETURA_CODIGO.md §8 — Deploy e operação
 */
export type MaintenancePayload = {
  /** Flag do modo manutenção: `true` ativo, `false` desligado, `null` não configurado. */
  enabled: boolean | null;
  /** Se o flag está configurado no CMS; informativo — a decisão usa só `enabled`. */
  configured: boolean;
  /** Código de erro do CMS quando a consulta não concluiu (ex.: `cf_unreachable`). */
  error?: string;
};

/**
 * Decisão do gate: permanecer em `/manutencao` (`'stay'`) ou voltar para a raiz
 * (`'redirect'`, executado pela página com `location.replace('/')`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §8 — Deploy e operação
 */
export type MaintenanceDecision = 'stay' | 'redirect';

/**
 * Decide o destino a partir do JSON já parseado e do `Response.ok`. Regra
 * fail-open: só redireciona com certeza positiva de que a manutenção está
 * desligada (`enabled` estritamente `false`); todo o resto — resposta não-ok,
 * payload inválido, `enabled` `true` ou `null` — devolve `'stay'`.
 *
 * @param payload JSON da resposta (ou `null` quando não foi possível parsear).
 * @param ok valor de `Response.ok` da chamada.
 * @returns `'redirect'` só com `ok === true` e `enabled === false`; `'stay'` nos demais casos.
 * @example
 * decideRedirect({ enabled: false, configured: true }, true);  // 'redirect'
 * decideRedirect({ enabled: null, configured: false }, true);  // 'stay'
 * decideRedirect({ enabled: false, configured: true }, false); // 'stay'
 * @see docs/ARQUITETURA_CODIGO.md §8 — Deploy e operação
 */
export function decideRedirect(payload: unknown, ok: boolean): MaintenanceDecision {
  if (!ok) return 'stay';
  if (payload === null || typeof payload !== 'object') return 'stay';

  const { enabled } = payload as { enabled?: unknown };
  return enabled === false ? 'redirect' : 'stay';
}

/**
 * Consulta o endpoint de estado e devolve a decisão do gate. Nunca lança: erro
 * de rede, timeout, resposta não-ok ou JSON inválido viram `'stay'`. A
 * requisição usa `cache: 'no-store'` e `AbortController` com
 * `MAINTENANCE_STATE_TIMEOUT_MS`.
 *
 * @param fetchImpl implementação de `fetch` (no browser, `fetch`; injetada nos testes para rodar sem rede).
 * @param options sobrescritas de `endpoint` e `timeoutMs` (padrão: as constantes do módulo).
 * @returns a decisão do gate (`'stay'` em qualquer falha).
 * @example
 * const decision = await fetchMaintenanceDecision(fetch); // 'redirect' só se o CMS responder enabled: false
 * @see docs/ARQUITETURA_CODIGO.md §8 — Deploy e operação
 */
export async function fetchMaintenanceDecision(
  fetchImpl: typeof fetch,
  options: { endpoint?: string; timeoutMs?: number } = {},
): Promise<MaintenanceDecision> {
  const endpoint = options.endpoint ?? MAINTENANCE_STATE_ENDPOINT;
  const timeoutMs = options.timeoutMs ?? MAINTENANCE_STATE_TIMEOUT_MS;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(endpoint, {
      cache: 'no-store',
      signal: controller.signal,
      headers: { accept: 'application/json' },
    });

    if (!response.ok) return 'stay';

    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      return 'stay';
    }

    return decideRedirect(payload, true);
  } catch {
    return 'stay';
  } finally {
    clearTimeout(timer);
  }
}