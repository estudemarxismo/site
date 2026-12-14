export type ThemeMode = 'papel' | 'dark' | 'sepia';

export const THEME_STORAGE_KEY = 'estudemarxismo:theme';
export const THEME_CHANGED_EVENT = 'estude:theme-changed';
export const VALID_THEMES: readonly ThemeMode[] = ['papel', 'dark', 'sepia'] as const;

export function isValidTheme(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (VALID_THEMES as readonly string[]).includes(value);
}

export function resolveInitialTheme(
  storedValue: string | null | undefined,
  prefersDark: boolean,
): ThemeMode {
  if (isValidTheme(storedValue)) {
    return storedValue;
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
    return isValidTheme(raw) ? raw : null;
  } catch {
    return null;
  }
}
