import { useEffect, useState } from 'react';
import {
  THEME_CHANGED_EVENT,
  applyThemeToDocument,
  isValidTheme,
  readThemePreference,
  resolveEffectiveTheme,
  saveThemePreference,
  type ThemeMode,
} from '../../lib/theme';

const OPTIONS: ReadonlyArray<{ value: ThemeMode; label: string; swatch: string }> = [
  { value: 'papel', label: 'Papel', swatch: '#faf6ef' },
  { value: 'dark', label: 'Arquivo', swatch: '#100f0a' },
  { value: 'sepia', label: 'Sépia', swatch: '#f4ebd6' },
];

function currentTheme(): ThemeMode {
  if (typeof document !== 'undefined') {
    const applied = document.documentElement.dataset.theme;
    if (isValidTheme(applied)) return applied;
  }
  return resolveEffectiveTheme();
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeMode>('papel');

  useEffect(() => {
    const syncFromDocument = () => {
      setTheme(currentTheme());
    };
    syncFromDocument();

    const onThemeChanged = (e: Event) => {
      const next = (e as CustomEvent<ThemeMode>).detail;
      if (isValidTheme(next)) setTheme(next);
    };

    const mediaQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    const onSystemThemeChange = () => {
      if (!readThemePreference()) {
        const next = resolveEffectiveTheme();
        applyThemeToDocument(next);
        setTheme(next);
      }
    };

    window.addEventListener(THEME_CHANGED_EVENT, onThemeChanged);
    document.addEventListener('astro:after-swap', syncFromDocument);
    document.addEventListener('astro:page-load', syncFromDocument);
    mediaQuery?.addEventListener('change', onSystemThemeChange);
    return () => {
      window.removeEventListener(THEME_CHANGED_EVENT, onThemeChanged);
      document.removeEventListener('astro:after-swap', syncFromDocument);
      document.removeEventListener('astro:page-load', syncFromDocument);
      mediaQuery?.removeEventListener('change', onSystemThemeChange);
    };
  }, []);

  const choose = (value: ThemeMode) => {
    setTheme(value);
    applyThemeToDocument(value);
    saveThemePreference(value);
  };

  return (
    <div
      role="radiogroup"
      aria-label="Tema de leitura"
      className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border-strong)] p-1"
    >
      {OPTIONS.map((opt) => {
        const checked = theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={opt.label}
            title={opt.label}
            onClick={() => choose(opt.value)}
            className={`flex h-7 min-w-7 items-center justify-center gap-1.5 rounded-full px-1.5 text-xs font-medium ${
              checked
                ? 'bg-[var(--color-ink)] text-[var(--color-bg)]'
                : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)]'
            }`}
          >
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 rounded-full border border-[var(--color-border-strong)]"
              style={{ backgroundColor: opt.swatch }}
            />
            <span className={checked ? 'inline' : 'sr-only'}>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
