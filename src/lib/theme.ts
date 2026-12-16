export type ThemeMode = 'papel' | 'dark' | 'sepia';

export const THEME_STORAGE_KEY = 'estudemarxismo:theme';
export const THEME_CHANGED_EVENT = 'estude:theme-changed';
export const VALID_THEMES: readonly ThemeMode[] = ['papel', 'dark', 'sepia'] as const;

/**
 * Aliases legados (PT-BR) de tokens de tema, aceitos apenas na **leitura** de
 * preferências salvas para migrar valores antigos ao token canônico (`dark`,
 * `papel`). Nunca são gravados nem expostos na interface. Ver Issue #36.
 */
export const LEGACY_THEME_ALIASES: Readonly<Record<string, ThemeMode>> = {
  escuro: 'dark',
  claro: 'papel',
};

export function isValidTheme(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (VALID_THEMES as readonly string[]).includes(value);
}

/**
 * Normaliza um token de tema vindo do armazenamento: devolve o token canônico
 * quando válido (ou quando é um alias legado) e `null` caso contrário. O alias
 * legado (`escuro` → `dark`) garante migração silenciosa, sem flash de tema.
 */
export function normalizeThemeToken(value: unknown): ThemeMode | null {
  if (typeof value !== 'string') return null;
  const token = value.trim().toLowerCase();
  if (isValidTheme(token)) return token;
  return LEGACY_THEME_ALIASES[token] ?? null;
}

export function resolveInitialTheme(
  storedValue: string | null | undefined,
  prefersDark: boolean,
): ThemeMode {
  const stored = normalizeThemeToken(storedValue);
  if (stored) {
    return stored;
  }
  return prefersDark ? 'dark' : 'papel';
}

export function resolveSystemDefaultTheme(): ThemeMode {
  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return resolveInitialTheme(null, prefersDark);
}

export function resolveEffectiveTheme(storage?: Pick<Storage, 'getItem'>): ThemeMode {
  const stored = readThemePreference(storage);
  if (stored) return stored;
  return resolveSystemDefaultTheme();
}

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

export function saveThemePreference(theme: ThemeMode, storage?: Pick<Storage, 'setItem'>): boolean {
  try {
    const target = storage ?? window.localStorage;
    target.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

export function readThemePreference(storage?: Pick<Storage, 'getItem'>): ThemeMode | null {
  try {
    const target = storage ?? window.localStorage;
    const raw = target.getItem(THEME_STORAGE_KEY);
    return normalizeThemeToken(raw);
  } catch {
    return null;
  }
}
