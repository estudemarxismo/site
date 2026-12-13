export type ReadingFontSize = 19 | 21 | 23;
export type ReadingLineHeight = 'normal' | 'relaxed';
export type ReadingToolbarMode = 'visible' | 'auto-hide' | 'hidden';

export interface ReadingPrefs {
  fontSize: ReadingFontSize;
  lineHeight: ReadingLineHeight;
  toolbarMode: ReadingToolbarMode;
}

export const READING_PREFS_STORAGE_KEY = 'estudemarxismo:reading-prefs';
export const READING_FONT_SIZES: readonly ReadingFontSize[] = [19, 21, 23] as const;
export const READING_LINE_HEIGHT_VALUES: Record<ReadingLineHeight, string> = {
  normal: '1.65',
  relaxed: '1.85',
};

export const DEFAULT_READING_PREFS: ReadingPrefs = {
  fontSize: 21,
  lineHeight: 'normal',
  toolbarMode: 'visible',
};

export function isValidFontSize(value: unknown): value is ReadingFontSize {
  return typeof value === 'number' && (READING_FONT_SIZES as readonly number[]).includes(value);
}

export function isValidLineHeight(value: unknown): value is ReadingLineHeight {
  return value === 'normal' || value === 'relaxed';
}

export function isValidToolbarMode(value: unknown): value is ReadingToolbarMode {
  return value === 'visible' || value === 'auto-hide' || value === 'hidden';
}

export function stepFontSize(current: ReadingFontSize, delta: -1 | 1): ReadingFontSize {
  const idx = READING_FONT_SIZES.indexOf(current);
  const safeIdx = idx === -1 ? 1 : idx;
  const nextIdx = Math.min(READING_FONT_SIZES.length - 1, Math.max(0, safeIdx + delta));
  return READING_FONT_SIZES[nextIdx];
}

export function toggleLineHeight(current: ReadingLineHeight): ReadingLineHeight {
  return current === 'normal' ? 'relaxed' : 'normal';
}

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

export function readReadingPrefs(storage?: Pick<Storage, 'getItem'>): ReadingPrefs {
  try {
    const target = storage ?? window.localStorage;
    return parseReadingPrefs(target.getItem(READING_PREFS_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_READING_PREFS };
  }
}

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

export function applyReadingPrefsToDocument(
  prefs: ReadingPrefs,
  root: HTMLElement = document.documentElement,
): void {
  root.style.setProperty('--reading-font-size', `${prefs.fontSize}px`);
  root.style.setProperty('--reading-line-height', READING_LINE_HEIGHT_VALUES[prefs.lineHeight]);
  root.dataset.fontSize = String(prefs.fontSize);
  root.dataset.lineHeight = prefs.lineHeight;
}
