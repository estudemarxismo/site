export const LAST_SECTION_STORAGE_KEY = 'estudemarxismo:last-section';

/** Lê a última seção aberta; retorna null se ausente, inválida ou storage indisponível. */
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

export function saveLastSection(id: string, storage?: Pick<Storage, 'setItem'>): boolean {
  try {
    const target = storage ?? window.localStorage;
    target.setItem(LAST_SECTION_STORAGE_KEY, id);
    return true;
  } catch {
    return false;
  }
}
