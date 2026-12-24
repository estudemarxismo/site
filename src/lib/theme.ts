/**
 * Tema visual do site: tokens `papel` (padrão), `dark` (Arquivo Escuro) e `sepia`
 * (Sépia), normalização de aliases legados, aplicação no `<html>` e persistência
 * em `localStorage`.
 *
 * Módulo client-safe (sem zod e sem `astro:content`), consumido pelo script
 * inline anti-FOUC de `src/layouts/BaseLayout.astro`, pelo `ThemeToggle` e pelo
 * `FocusModeController`. O tema padrão é sempre `papel` — `prefers-color-scheme`
 * não é consultado.
 *
 * @see docs/ARQUITETURA_CODIGO.md §5.2 — Tokens e temas (Papel / Arquivo / Sépia)
 */

/**
 * Token canônico de tema visual: `papel` (claro, padrão), `dark` (Arquivo Escuro)
 * ou `sepia` (Sépia). Vira classe no `<html>` (`dark`/`sepia`; `papel` não adiciona
 * classe) e o atributo `data-theme`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §5.2 — Tokens e temas (Papel / Arquivo / Sépia)
 */
export type ThemeMode = 'papel' | 'dark' | 'sepia';

/**
 * Chave de `localStorage` da preferência de tema (`'estudemarxismo:theme'`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
export const THEME_STORAGE_KEY = 'estudemarxismo:theme';

/**
 * Evento global de `window` disparado quando o tema é aplicado
 * (`'estude:theme-changed'`, `detail` = `ThemeMode`): emitido por
 * `applyThemeToDocument` e pelo script inline de `BaseLayout.astro`. Consumido
 * por `ThemeToggle` e `FocusModeController`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.2 — Eventos globais (`estude:*`)
 */
export const THEME_CHANGED_EVENT = 'estude:theme-changed';

/**
 * Lista canônica dos tokens de tema aceitos, na ordem exibida na interface
 * (`papel`, `dark`, `sepia`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §5.2 — Tokens e temas (Papel / Arquivo / Sépia)
 */
export const VALID_THEMES: readonly ThemeMode[] = ['papel', 'dark', 'sepia'] as const;

/**
 * Aliases legados (PT-BR) de tokens de tema, aceitos apenas na **leitura** de
 * preferências salvas para migrar valores antigos ao token canônico (`dark`,
 * `papel`). Nunca são gravados nem expostos na interface. Ver Issue #36.
 *
 * @see docs/ARQUITETURA_CODIGO.md §5.2 — Tokens e temas (Papel / Arquivo / Sépia)
 */
export const LEGACY_THEME_ALIASES: Readonly<Record<string, ThemeMode>> = {
  escuro: 'dark',
  claro: 'papel',
};

/**
 * Guard de tipo: `true` apenas para os tokens canônicos de `VALID_THEMES`. Aliases
 * legados (`escuro`/`claro`) retornam `false` — a conversão é de
 * `normalizeThemeToken`.
 *
 * @param value Valor desconhecido (ex.: conteúdo bruto do armazenamento ou de um backup).
 * @returns `true` quando `value` é `'papel'`, `'dark'` ou `'sepia'`.
 * @see docs/ARQUITETURA_CODIGO.md §5.2 — Tokens e temas (Papel / Arquivo / Sépia)
 */
export function isValidTheme(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (VALID_THEMES as readonly string[]).includes(value);
}

/**
 * Normaliza um token de tema vindo do armazenamento: devolve o token canônico
 * quando válido (ou quando é um alias legado) e `null` caso contrário. O alias
 * legado (`escuro` → `dark`) garante migração silenciosa, sem flash de tema.
 *
 * @param value Valor bruto do armazenamento; espaços nas pontas e caixa são ignorados.
 * @returns Token canônico (`'papel' | 'dark' | 'sepia'`) ou `null` quando não reconhecido.
 * @example
 * normalizeThemeToken(' ESCURO '); // 'dark'
 * normalizeThemeToken('claro'); // 'papel'
 * normalizeThemeToken('light'); // null
 * @see docs/ARQUITETURA_CODIGO.md §5.2 — Tokens e temas (Papel / Arquivo / Sépia)
 */
export function normalizeThemeToken(value: unknown): ThemeMode | null {
  if (typeof value !== 'string') return null;
  const token = value.trim().toLowerCase();
  if (isValidTheme(token)) return token;
  return LEGACY_THEME_ALIASES[token] ?? null;
}

/**
 * Resolve o tema inicial a partir da preferência salva.
 *
 * Sem preferência salva o padrão é **sempre `papel`** — o esquema de cores do
 * sistema operacional (`prefers-color-scheme`) **não** influencia mais esta
 * resolução. Decisão do dono (17/12/2026, verbatim): "o tema visual padrão deve
 * ser o Papel e não o Arquivo". `dark`/`sepia` só por escolha explícita do
 * leitor (persistida em localStorage).
 *
 * ATENÇÃO: o script inline anti-FOUC de `src/layouts/BaseLayout.astro` duplica
 * esta regra (não pode importar TS). Ao mudar aqui, mude lá — o contrato é
 * coberto por `tests/unit/theme-default-papel.test.ts`.
 *
 * @param storedValue Valor bruto de `localStorage` (`null`/`undefined` quando ausente).
 * @returns `papel` quando não há preferência válida; senão o token salvo (alias legado incluso).
 * @example
 * resolveInitialTheme(null); // 'papel'
 * resolveInitialTheme('escuro'); // 'dark'
 * @see docs/ARQUITETURA_CODIGO.md §5.2 — Tokens e temas (Papel / Arquivo / Sépia)
 */
export function resolveInitialTheme(storedValue: string | null | undefined): ThemeMode {
  const stored = normalizeThemeToken(storedValue);
  if (stored) {
    return stored;
  }
  return 'papel';
}

/**
 * Padrão do produto para quem nunca escolheu tema: **`papel`**, independente do
 * SO (decisão do dono, 17/12/2026). Função mantida como ponto único de leitura
 * para os call sites existentes (ex.: limpar dados locais no `LocalDataPanel`).
 *
 * @returns Sempre `'papel'` (nunca consulta `prefers-color-scheme`).
 * @see docs/ARQUITETURA_CODIGO.md §5.2 — Tokens e temas (Papel / Arquivo / Sépia)
 */
export function resolveSystemDefaultTheme(): ThemeMode {
  return resolveInitialTheme(null);
}

/**
 * Tema efetivo a aplicar na página: a preferência salva (quando válida) ou o
 * padrão do produto (`resolveSystemDefaultTheme`, sempre `papel`).
 *
 * @param storage Armazenamento alternativo (testes ou fallback); default é `window.localStorage`.
 * @returns `ThemeMode` salvo ou `'papel'` quando não há preferência válida.
 * @see docs/ARQUITETURA_CODIGO.md §5.2 — Tokens e temas (Papel / Arquivo / Sépia)
 */
export function resolveEffectiveTheme(storage?: Pick<Storage, 'getItem'>): ThemeMode {
  const stored = readThemePreference(storage);
  if (stored) return stored;
  return resolveSystemDefaultTheme();
}

/**
 * Aplica o tema ao elemento raiz: troca as classes `dark`/`sepia` (mutuamente
 * exclusivas; `papel` remove as duas), grava `data-theme` e dispara
 * `estude:theme-changed` com `detail` = tema (quando há `window`).
 *
 * @param theme Token canônico a aplicar.
 * @param root Elemento alvo; default é `document.documentElement`.
 * @example
 * applyThemeToDocument('dark'); // <html class="dark" data-theme="dark">
 * @see docs/ARQUITETURA_CODIGO.md §5.2 — Tokens e temas (Papel / Arquivo / Sépia)
 */
export function applyThemeToDocument(theme: ThemeMode, root: HTMLElement = document.documentElement): void {
  root.classList.remove('dark', 'sepia');
  if (theme === 'dark') {
    root.classList.add('dark');
  } else if (theme === 'sepia') {
    root.classList.add('sepia');
  }
  root.dataset.theme = theme;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_CHANGED_EVENT, { detail: theme }));
  }
}

/**
 * Persiste o tema em `localStorage`. Não propaga exceção: devolve `false` quando o
 * armazenamento está bloqueado (modo privado restrito, cota excedida).
 *
 * @param theme Token canônico a gravar em `estudemarxismo:theme`.
 * @param storage Armazenamento alternativo (testes); default é `window.localStorage`.
 * @returns `true` quando a escrita concluiu; `false` em erro de armazenamento.
 * @see docs/ARQUITETURA_CODIGO.md §5.2 — Tokens e temas (Papel / Arquivo / Sépia)
 */
export function saveThemePreference(theme: ThemeMode, storage?: Pick<Storage, 'setItem'>): boolean {
  try {
    const target = storage ?? window.localStorage;
    target.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

/**
 * Lê e normaliza o tema salvo (`estudemarxismo:theme`), migrando aliases legados
 * para o token canônico. Não propaga exceção: devolve `null` quando o
 * armazenamento está bloqueado ou o valor não é reconhecido.
 *
 * @param storage Armazenamento alternativo (testes); default é `window.localStorage`.
 * @returns Token canônico ou `null` quando não há preferência válida.
 * @example
 * readThemePreference(); // 'dark' quando localStorage guarda 'escuro'
 * @see docs/ARQUITETURA_CODIGO.md §5.2 — Tokens e temas (Papel / Arquivo / Sépia)
 */
export function readThemePreference(storage?: Pick<Storage, 'getItem'>): ThemeMode | null {
  try {
    const target = storage ?? window.localStorage;
    const raw = target.getItem(THEME_STORAGE_KEY);
    return normalizeThemeToken(raw);
  } catch {
    return null;
  }
}
