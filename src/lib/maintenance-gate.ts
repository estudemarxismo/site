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
 */

export const MAINTENANCE_STATE_ENDPOINT =
  'https://central.estudemarxismo.com.br/api/maintenance/state';

/** Teto de espera do fetch; acima disso tratamos como estado desconhecido (`'stay'`). */
export const MAINTENANCE_STATE_TIMEOUT_MS = 1500;

export type MaintenancePayload = {
  enabled: boolean | null;
  configured: boolean;
  error?: string;
};

export type MaintenanceDecision = 'stay' | 'redirect';

/**
 * Decide o que fazer com a resposta do endpoint.
 *
 * `ok` é o `Response.ok` da chamada; `payload` é o JSON já parseado (ou `null`).
 * Só redireciona com certeza positiva de que a manutenção está desligada:
 * `enabled` estritamente `false`.
 */
export function decideRedirect(payload: unknown, ok: boolean): MaintenanceDecision {
  if (!ok) return 'stay';
  if (payload === null || typeof payload !== 'object') return 'stay';

  const { enabled } = payload as { enabled?: unknown };
  return enabled === false ? 'redirect' : 'stay';
}

/**
 * Consulta o endpoint e devolve a decisão. Nunca lança: qualquer falha vira `'stay'`.
 * `fetchImpl` é injetado para permitir teste sem rede.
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