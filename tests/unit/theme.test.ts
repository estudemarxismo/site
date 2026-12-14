import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  isValidTheme,
  readThemePreference,
  resolveEffectiveTheme,
  resolveInitialTheme,
  resolveSystemDefaultTheme,
  saveThemePreference,
} from '../../src/lib/theme';

describe('theme utilities', () => {
  beforeEach(() => {
    document.documentElement.className = '';
    delete document.documentElement.dataset.theme;
    window.localStorage.clear();
  });

  it('validates allowed theme modes', () => {
    expect(isValidTheme('papel')).toBe(true);
    expect(isValidTheme('dark')).toBe(true);
    expect(isValidTheme('sepia')).toBe(true);
    expect(isValidTheme('light')).toBe(false);
    expect(isValidTheme(null)).toBe(false);
  });

  it('prefers stored theme over OS preference', () => {
    expect(resolveInitialTheme('sepia', true)).toBe('sepia');
    expect(resolveInitialTheme('papel', true)).toBe('papel');
    expect(resolveInitialTheme('dark', false)).toBe('dark');
  });

  it('falls back to OS preference when storage is empty or invalid', () => {
    expect(resolveInitialTheme(null, true)).toBe('dark');
    expect(resolveInitialTheme(null, false)).toBe('papel');
    expect(resolveInitialTheme('invalid', false)).toBe('papel');
  });

  it('applies mutually exclusive theme classes to documentElement', () => {
    applyThemeToDocument('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('sepia')).toBe(false);
    expect(document.documentElement.dataset.theme).toBe('dark');

    applyThemeToDocument('sepia');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.classList.contains('sepia')).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('sepia');

    applyThemeToDocument('papel');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.classList.contains('sepia')).toBe(false);
    expect(document.documentElement.dataset.theme).toBe('papel');
  });

  it('persists and reads theme preference safely in localStorage', () => {
    expect(saveThemePreference('sepia')).toBe(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('sepia');
    expect(readThemePreference()).toBe('sepia');
  });

  it('fails gracefully when storage throws', () => {
    const brokenStorage = {
      setItem: vi.fn(() => {
        throw new Error('QuotaExceeded');
      }),
      getItem: vi.fn(() => {
        throw new Error('SecurityError');
      }),
    };
    expect(saveThemePreference('dark', brokenStorage)).toBe(false);
    expect(readThemePreference(brokenStorage)).toBeNull();
  });

  it('resolves system default and effective theme consistently when storage is cleared', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn(() => ({ matches: true })),
    });
    expect(resolveSystemDefaultTheme()).toBe('dark');
    expect(resolveEffectiveTheme()).toBe('dark');
    saveThemePreference('sepia');
    expect(resolveEffectiveTheme()).toBe('sepia');
    window.localStorage.removeItem(THEME_STORAGE_KEY);
    expect(resolveEffectiveTheme()).toBe('dark');
  });
});
