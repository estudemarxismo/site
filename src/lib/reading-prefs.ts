/**
 * Preferências tipográficas da folha de leitura: tamanho de fonte (19/21/23 px),
 * entrelinha (`normal`/`relaxed`), modo da barra de ferramentas, persistência em
 * `localStorage` e aplicação das variáveis CSS no `<html>`.
 *
 * Módulo client-safe (sem zod e sem `astro:content`), consumido pelo
 * `FocusModeController`, pelo `LocalDataPanel` e pelo script anti-FOUC de
 * `BaseLayout.astro`. Todo parse é defensivo: valor inválido cai no default do
 * campo e nada lança.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */

/**
 * Tamanho da fonte de leitura em pixels: `19`, `21` (padrão) ou `23`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type ReadingFontSize = 19 | 21 | 23;

/**
 * Entrelinha do corpo de leitura: `'normal'` (CSS `1.65`) ou `'relaxed'` (`1.85`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type ReadingLineHeight = 'normal' | 'relaxed';

/**
 * Comportamento da barra de ferramentas de leitura: `'visible'` (sempre visível),
 * `'auto-hide'` (recolhe ao rolar) ou `'hidden'` (oculta).
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type ReadingToolbarMode = 'visible' | 'auto-hide' | 'hidden';

/**
 * Preferências tipográficas persistidas da folha de leitura.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface ReadingPrefs {
  /** Tamanho da fonte em pixels (`19`, `21` ou `23`). */
  fontSize: ReadingFontSize;
  /** Entrelinha: `'normal'` (`1.65`) ou `'relaxed'` (`1.85`). */
  lineHeight: ReadingLineHeight;
  /** Comportamento da barra de ferramentas de leitura. */
  toolbarMode: ReadingToolbarMode;
}

/**
 * Chave de `localStorage` das preferências de leitura (`'estudemarxismo:reading-prefs'`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
export const READING_PREFS_STORAGE_KEY = 'estudemarxismo:reading-prefs';

/**
 * Lista ordenada e canônica dos tamanhos permitidos (`[19, 21, 23]`); a navegação
 * de `stepFontSize` usa este índice.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const READING_FONT_SIZES: readonly ReadingFontSize[] = [19, 21, 23] as const;

/**
 * Valor CSS de `line-height` para cada token de entrelinha (`normal` → `1.65`,
 * `relaxed` → `1.85`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const READING_LINE_HEIGHT_VALUES: Record<ReadingLineHeight, string> = {
  normal: '1.65',
  relaxed: '1.85',
};

/**
 * Preferências padrão: fonte de 21 px, entrelinha `normal` e barra `visible`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const DEFAULT_READING_PREFS: ReadingPrefs = {
  fontSize: 21,
  lineHeight: 'normal',
  toolbarMode: 'visible',
};

/**
 * Guard de tipo para o tamanho de fonte: `true` apenas para `19`, `21` ou `23`.
 *
 * @param value Valor desconhecido (ex.: campo bruto do JSON salvo).
 * @returns `true` quando `value` é um de `READING_FONT_SIZES`.
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function isValidFontSize(value: unknown): value is ReadingFontSize {
  return typeof value === 'number' && (READING_FONT_SIZES as readonly number[]).includes(value);
}

/**
 * Guard de tipo para a entrelinha: aceita só `'normal'` ou `'relaxed'`.
 *
 * @param value Valor desconhecido.
 * @returns `true` quando `value` é `'normal'` ou `'relaxed'`.
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function isValidLineHeight(value: unknown): value is ReadingLineHeight {
  return value === 'normal' || value === 'relaxed';
}

/**
 * Guard de tipo para o modo da barra: aceita só `'visible'`, `'auto-hide'` ou `'hidden'`.
 *
 * @param value Valor desconhecido.
 * @returns `true` quando `value` é um dos três modos válidos.
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function isValidToolbarMode(value: unknown): value is ReadingToolbarMode {
  return value === 'visible' || value === 'auto-hide' || value === 'hidden';
}

/**
 * Avança ou recua o tamanho da fonte na lista canônica, com limite nas pontas
 * (`19` e `23`). Valor fora da lista é tratado como o do meio (`21`).
 *
 * @param current Tamanho atual em pixels.
 * @param delta `-1` reduz, `1` aumenta.
 * @returns Próximo tamanho; nas pontas devolve o próprio valor.
 * @example
 * stepFontSize(21, -1); // 19
 * stepFontSize(23, 1); // 23
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function stepFontSize(current: ReadingFontSize, delta: -1 | 1): ReadingFontSize {
  const idx = READING_FONT_SIZES.indexOf(current);
  const safeIdx = idx === -1 ? 1 : idx;
  const nextIdx = Math.min(READING_FONT_SIZES.length - 1, Math.max(0, safeIdx + delta));
  return READING_FONT_SIZES[nextIdx];
}

/**
 * Alterna a entrelinha entre `'normal'` e `'relaxed'`.
 *
 * @param current Entrelinha atual.
 * @returns O outro token de `ReadingLineHeight`.
 * @example
 * toggleLineHeight('normal'); // 'relaxed'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function toggleLineHeight(current: ReadingLineHeight): ReadingLineHeight {
  return current === 'normal' ? 'relaxed' : 'normal';
}

/**
 * Faz o parse defensivo do JSON salvo: cada campo inválido cai no default do
 * campo, e JSON malformado ou não-objeto devolve `DEFAULT_READING_PREFS` inteiro.
 * Nunca lança.
 *
 * @param raw Conteúdo bruto de `localStorage` (ou `null`/`undefined`).
 * @returns `ReadingPrefs` sempre completo e válido.
 * @example
 * parseReadingPrefs('nao-eh-json'); // { fontSize: 21, lineHeight: 'normal', toolbarMode: 'visible' }
 * parseReadingPrefs('{"fontSize":23,"lineHeight":"relaxed"}'); // toolbarMode cai em 'visible'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function parseReadingPrefs(raw: string | null | undefined): ReadingPrefs {
  if (!raw) return { ...DEFAULT_READING_PREFS };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_READING_PREFS };
    const record = parsed as Record<string, unknown>;
    return {
      fontSize: isValidFontSize(record.fontSize) ? record.fontSize : DEFAULT_READING_PREFS.fontSize,
      lineHeight: isValidLineHeight(record.lineHeight)
        ? record.lineHeight
        : DEFAULT_READING_PREFS.lineHeight,
      toolbarMode: isValidToolbarMode(record.toolbarMode)
        ? record.toolbarMode
        : DEFAULT_READING_PREFS.toolbarMode,
    };
  } catch {
    return { ...DEFAULT_READING_PREFS };
  }
}

/**
 * Lê as preferências de leitura do `localStorage` e aplica o parse defensivo.
 * Armazenamento indisponível ou bloqueado devolve `DEFAULT_READING_PREFS`; nunca lança.
 *
 * @param storage Armazenamento alternativo (testes); default é `window.localStorage`.
 * @returns `ReadingPrefs` sempre completo e válido.
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function readReadingPrefs(storage?: Pick<Storage, 'getItem'>): ReadingPrefs {
  try {
    const target = storage ?? window.localStorage;
    return parseReadingPrefs(target.getItem(READING_PREFS_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_READING_PREFS };
  }
}

/**
 * Persiste as preferências de leitura como JSON em `estudemarxismo:reading-prefs`.
 * Não propaga exceção: devolve `false` quando o armazenamento está bloqueado.
 *
 * @param prefs Preferências completas a gravar.
 * @param storage Armazenamento alternativo (testes); default é `window.localStorage`.
 * @returns `true` quando a escrita concluiu; `false` em erro de armazenamento.
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function saveReadingPrefs(
  prefs: ReadingPrefs,
  storage?: Pick<Storage, 'setItem'>,
): boolean {
  try {
    const target = storage ?? window.localStorage;
    target.setItem(READING_PREFS_STORAGE_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

/**
 * Aplica as preferências ao elemento raiz: variáveis CSS `--reading-font-size`
 * (em px) e `--reading-line-height` (de `READING_LINE_HEIGHT_VALUES`), mais os
 * atributos `data-font-size` e `data-line-height`.
 *
 * @param prefs Preferências a aplicar.
 * @param root Elemento alvo; default é `document.documentElement`.
 * @example
 * applyReadingPrefsToDocument({ fontSize: 23, lineHeight: 'relaxed', toolbarMode: 'visible' });
 * // --reading-font-size: 23px; --reading-line-height: 1.85
 * @see docs/ARQUITETURA_CODIGO.md §5.3 — Prosa e tipografia de leitura
 */
export function applyReadingPrefsToDocument(
  prefs: ReadingPrefs,
  root: HTMLElement = document.documentElement,
): void {
  root.style.setProperty('--reading-font-size', `${prefs.fontSize}px`);
  root.style.setProperty('--reading-line-height', READING_LINE_HEIGHT_VALUES[prefs.lineHeight]);
  root.dataset.fontSize = String(prefs.fontSize);
  root.dataset.lineHeight = prefs.lineHeight;
}
