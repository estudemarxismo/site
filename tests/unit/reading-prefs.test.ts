import { describe, it, expect, beforeEach } from 'vitest';
import {
  DEFAULT_READING_PREFS,
  READING_PREFS_STORAGE_KEY,
  applyReadingPrefsToDocument,
  parseReadingPrefs,
  readReadingPrefs,
  saveReadingPrefs,
  stepFontSize,
  toggleLineHeight,
} from '../../src/lib/reading-prefs';

describe('reading-prefs', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.style.removeProperty('--reading-font-size');
    document.documentElement.style.removeProperty('--reading-line-height');
  });

  it('ajusta o tamanho da fonte entre 19, 21 e 23px com limites seguros', () => {
    expect(stepFontSize(21, -1)).toBe(19);
    expect(stepFontSize(19, -1)).toBe(19);
    expect(stepFontSize(19, 1)).toBe(21);
    expect(stepFontSize(21, 1)).toBe(23);
    expect(stepFontSize(23, 1)).toBe(23);
  });

  it('alterna espaçamento entre normal e relaxed', () => {
    expect(toggleLineHeight('normal')).toBe('relaxed');
    expect(toggleLineHeight('relaxed')).toBe('normal');
  });

  it('faz parse defensivo de valores corrompidos ou inválidos', () => {
    expect(parseReadingPrefs(null)).toEqual(DEFAULT_READING_PREFS);
    expect(parseReadingPrefs('nao-eh-json')).toEqual(DEFAULT_READING_PREFS);
    expect(parseReadingPrefs(JSON.stringify({ fontSize: 99, lineHeight: 'huge' }))).toEqual(
      DEFAULT_READING_PREFS,
    );
    expect(parseReadingPrefs(JSON.stringify({ fontSize: 23, lineHeight: 'relaxed' }))).toEqual({
      fontSize: 23,
      lineHeight: 'relaxed',
      toolbarMode: 'visible',
    });
    expect(
      parseReadingPrefs(JSON.stringify({ fontSize: 19, lineHeight: 'normal', toolbarMode: 'hidden' })),
    ).toEqual({
      fontSize: 19,
      lineHeight: 'normal',
      toolbarMode: 'hidden',
    });
  });

  it('salva, lê e aplica preferências como variáveis CSS no documento', () => {
    const prefs = {
      fontSize: 23 as const,
      lineHeight: 'relaxed' as const,
      toolbarMode: 'auto-hide' as const,
    };
    expect(saveReadingPrefs(prefs)).toBe(true);
    expect(window.localStorage.getItem(READING_PREFS_STORAGE_KEY)).toBe(JSON.stringify(prefs));
    expect(readReadingPrefs()).toEqual(prefs);

    applyReadingPrefsToDocument(prefs);
    expect(document.documentElement.style.getPropertyValue('--reading-font-size')).toBe('23px');
    expect(document.documentElement.style.getPropertyValue('--reading-line-height')).toBe('1.85');
  });
});
