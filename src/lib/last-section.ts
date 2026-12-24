/**
 * Persistência da última seção aberta no acordeão da Home
 * (`AtlasAccordionHome`), para o visitante retomar do mesmo ponto.
 *
 * Chave isolada de `localStorage`: `estudemarxismo:last-section`. Leitura e
 * escrita degradam em silêncio quando o storage está indisponível ou lança
 * (modo privado, cota cheia) — a Home apenas abre a primeira seção.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local
 */

/**
 * Chave de `localStorage` que guarda o id da última seção aberta no acordeão
 * da Home (`estudemarxismo:last-section`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
export const LAST_SECTION_STORAGE_KEY = 'estudemarxismo:last-section';

/**
 * Lê o id da última seção aberta no acordeão da Home e só o devolve se ainda
 * constar em `validIds` — id órfão (seção removida) é ignorado.
 *
 * @param validIds ids de seção aceitos pela página atual.
 * @param storage storage alternativo (`window.localStorage` quando omitido).
 * @returns o id salvo quando válido; `null` se ausente, inválido ou se o storage lançar.
 * @example
 * readLastSection(['a', 'b', 'c']); // 'b' (após saveLastSection('b'))
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local
 */
export function readLastSection(
  validIds: readonly string[],
  storage?: Pick<Storage, 'getItem'>,
): string | null {
  try {
    const target = storage ?? window.localStorage;
    const raw = target.getItem(LAST_SECTION_STORAGE_KEY);
    return raw !== null && validIds.includes(raw) ? raw : null;
  } catch {
    return null;
  }
}

/**
 * Grava o id da seção aberta em `estudemarxismo:last-section`. Não valida o id:
 * a validação acontece na leitura, contra os ids da página.
 *
 * @param id id da seção a persistir.
 * @param storage storage alternativo (`window.localStorage` quando omitido).
 * @returns `true` se gravou; `false` sem storage ou se a escrita lançar.
 * @example
 * saveLastSection('b'); // true
 * @see docs/ARQUITETURA_CODIGO.md §2.6 — Armazenamento local
 */
export function saveLastSection(id: string, storage?: Pick<Storage, 'setItem'>): boolean {
  try {
    const target = storage ?? window.localStorage;
    target.setItem(LAST_SECTION_STORAGE_KEY, id);
    return true;
  } catch {
    return false;
  }
}
