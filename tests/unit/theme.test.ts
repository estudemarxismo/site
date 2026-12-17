import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  isValidTheme,
  normalizeThemeToken,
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

  it('prefers stored theme over any OS preference', () => {
    expect(resolveInitialTheme('sepia')).toBe('sepia');
    expect(resolveInitialTheme('papel')).toBe('papel');
    expect(resolveInitialTheme('dark')).toBe('dark');
  });

  it("defaults to 'papel' when storage is empty or invalid (owner decision 17/12/2026)", () => {
    expect(resolveInitialTheme(null)).toBe('papel');
    expect(resolveInitialTheme(undefined)).toBe('papel');
    expect(resolveInitialTheme('')).toBe('papel');
    expect(resolveInitialTheme('invalid')).toBe('papel');
  });

  it('never consults prefers-color-scheme to resolve the initial theme', () => {
    const matchMedia = vi.fn(() => ({ matches: true }));
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: matchMedia,
    });

    expect(resolveInitialTheme(null)).toBe('papel');
    expect(resolveSystemDefaultTheme()).toBe('papel');
    expect(resolveEffectiveTheme()).toBe('papel');
    expect(matchMedia).not.toHaveBeenCalled();

    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    expect(resolveEffectiveTheme()).toBe('dark');
  });

  it('normalizes legacy PT-BR tokens to canonical values (escuro → dark, claro → papel)', () => {
    expect(isValidTheme('escuro')).toBe(false);
    expect(normalizeThemeToken('escuro')).toBe('dark');
    expect(normalizeThemeToken('claro')).toBe('papel');
    expect(normalizeThemeToken('dark')).toBe('dark');
    expect(normalizeThemeToken(' ESCURO ')).toBe('dark');
    expect(normalizeThemeToken('light')).toBeNull();
    expect(normalizeThemeToken('invalid')).toBeNull();
    expect(normalizeThemeToken(null)).toBeNull();
  });

  it('resolves legacy stored preference to canonical token instead of the default', () => {
    expect(resolveInitialTheme('escuro')).toBe('dark');
    expect(resolveInitialTheme('claro')).toBe('papel');
  });

  it('reads legacy stored value as canonical and persists the migrated token', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'escuro');
    expect(readThemePreference()).toBe('dark');
    expect(resolveEffectiveTheme()).toBe('dark');

    saveThemePreference('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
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

  it("resolves system default and effective theme as Papel when storage is cleared, even on a dark OS", () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn(() => ({ matches: true })),
    });
    expect(resolveSystemDefaultTheme()).toBe('papel');
    expect(resolveEffectiveTheme()).toBe('papel');
    saveThemePreference('sepia');
    expect(resolveEffectiveTheme()).toBe('sepia');
    window.localStorage.removeItem(THEME_STORAGE_KEY);
    expect(resolveEffectiveTheme()).toBe('papel');
  });
});
