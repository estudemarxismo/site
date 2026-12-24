/**
 * Regra pura do botão "Voltar ao topo": a partir de qual rolagem ele aparece e
 * como a página rola de volta ao clicar (respeita `prefers-reduced-motion`).
 *
 * O componente `BackToTop.astro` (montado no `BaseLayout`) usa o limiar como
 * altura do sentinela `[data-back-to-top-sentinel]` e observa a rolagem; este
 * módulo não toca no DOM nem em eventos.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */

/**
 * Limiar de rolagem vertical, em pixels, a partir do qual o botão "Voltar ao
 * topo" passa a ser exibido (`320` px). Também é a altura do sentinela
 * `[data-back-to-top-sentinel]` em `BackToTop.astro`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const BACK_TO_TOP_THRESHOLD_PX = 320;

/**
 * `true` quando o botão "Voltar ao topo" deve aparecer na posição de rolagem
 * informada. O limiar é inclusivo (`scrollY >= thresholdPx`); valores não
 * finitos (`NaN`) ou negativos contam como "não exibir".
 *
 * @param scrollY posição vertical atual da rolagem, em pixels (`window.scrollY`).
 * @param thresholdPx limiar em pixels; padrão `BACK_TO_TOP_THRESHOLD_PX` (320).
 * @returns `true` a partir do limiar.
 * @example
 * shouldShowBackToTop(120); // false
 * shouldShowBackToTop(320); // true
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function shouldShowBackToTop(
  scrollY: number,
  thresholdPx: number = BACK_TO_TOP_THRESHOLD_PX,
): boolean {
  if (!Number.isFinite(scrollY) || scrollY < 0) return false;
  return scrollY >= thresholdPx;
}

/**
 * Escolhe o comportamento de `scrollTo` do retorno ao topo: rolagem animada ou
 * salto imediato quando o leitor pede movimento reduzido
 * (`prefers-reduced-motion`).
 *
 * @param prefersReducedMotion resultado de `matchMedia('(prefers-reduced-motion: reduce)').matches`.
 * @returns `'auto'` com movimento reduzido; `'smooth'` nos demais casos.
 * @example
 * resolveScrollTopBehavior(true);  // 'auto'
 * resolveScrollTopBehavior(false); // 'smooth'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function resolveScrollTopBehavior(prefersReducedMotion: boolean): ScrollBehavior {
  return prefersReducedMotion ? 'auto' : 'smooth';
}
