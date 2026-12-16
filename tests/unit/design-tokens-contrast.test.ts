import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Fase 5.7 (issue #41) — trava de contraste dos design tokens.
 *
 * `docs/design-tokens.json` declara as razões de contraste (ex.: "16.30:1 (AAA)")
 * como strings MANUAIS — podem mentir silenciosamente. Este teste RECOMPUTA o
 * contraste WCAG 2.2 real a partir dos valores de cor do `src/styles/global.css`
 * (variáveis CSS por tema) e exige que cada razão documentada coincida com a
 * razão recomputada (±0.1). Também garante os pisos AA (>=4.5 texto normal,
 * >=3.0 texto grande / UI).
 *
 * Sem dependência nova: conversão hex/rgb/hsl/oklch→sRGB e luminância relativa
 * (fórmula oficial WCAG 2.x) são implementadas aqui. Determinístico, sem browser.
 */

const tokens = JSON.parse(fs.readFileSync(path.resolve('docs/design-tokens.json'), 'utf-8'));
const cssText = fs.readFileSync(path.resolve('src/styles/global.css'), 'utf-8');

// ---------------------------------------------------------------------------
// Parsing de CSS: blocos de seletor e suas declarações `--var: value`
// ---------------------------------------------------------------------------

type VarMap = Record<string, string>;

function parseBlocks(css: string): Map<string, string> {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const map = new Map<string, string>();
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean))) {
    // O capture antes de `{` pode arrastar preâmbulo (imports/comentários);
    // o seletor real é a última linha não vazia.
    const selector = m[1]
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .pop();
    if (selector) map.set(selector, m[2]);
  }
  return map;
}

function parseVars(body: string): VarMap {
  const out: VarMap = {};
  for (const decl of body.split(';')) {
    const i = decl.indexOf(':');
    if (i === -1) continue;
    const name = decl.slice(0, i).trim();
    if (!name.startsWith('--')) continue;
    out[name] = decl.slice(i + 1).trim();
  }
  return out;
}

const blocks = parseBlocks(cssText);
const rootVars = parseVars(blocks.get(':root') ?? '');
const darkVars = parseVars(blocks.get('.dark') ?? '');
const sepiaVars = parseVars(blocks.get('.sepia') ?? '');

// Cascata real: tokens do tema partem de :root e são sobrescritos pelo bloco temático.
const themeVars: Record<string, VarMap> = {
  light: { ...rootVars },
  dark: { ...rootVars, ...darkVars },
  sepia: { ...rootVars, ...sepiaVars },
};

// ---------------------------------------------------------------------------
// Conversões de cor → sRGB (0..255) e contraste WCAG 2.x
// ---------------------------------------------------------------------------

type RGB = [number, number, number];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

function hexToRgb(h: string): RGB {
  let s = h.replace('#', '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  if (s.length === 8) s = s.slice(0, 6);
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}

function num(token: string, scale: number): number {
  return token.endsWith('%') ? (parseFloat(token) * scale) / 100 : parseFloat(token);
}

function hslToRgb(h: number, s: number, l: number): RGB {
  if (s === 0) {
    const v = l * 255;
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const chan = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [chan(h + 1 / 3) * 255, chan(h) * 255, chan(h - 1 / 3) * 255];
}

const linToSrgb255 = (c: number) => {
  const x = clamp01(c);
  return (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055) * 255;
};

function oklchToRgb(L: number, C: number, Hdeg: number): RGB {
  const H = (Hdeg * Math.PI) / 180;
  const a = C * Math.cos(H);
  const b = C * Math.sin(H);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return [linToSrgb255(r), linToSrgb255(g), linToSrgb255(bl)];
}

function toRgb(value: string): RGB {
  const v = value.trim().toLowerCase();
  if (v.startsWith('#')) return hexToRgb(v);
  const m = v.match(/^([a-z]+)\((.+)\)$/);
  if (!m) throw new Error(`Cor não suportada: "${value}"`);
  const [fn, body] = [m[1], m[2]];
  const parts = body.split(/[\s,/]+/).filter(Boolean);
  if (fn === 'rgb' || fn === 'rgba') {
    return [num(parts[0], 255), num(parts[1], 255), num(parts[2], 255)];
  }
  if (fn === 'hsl' || fn === 'hsla') {
    return hslToRgb(parseFloat(parts[0]) / 360, num(parts[1], 1) / 100, num(parts[2], 1) / 100);
  }
  if (fn === 'oklch') {
    let L = parseFloat(parts[0]);
    if (parts[0].endsWith('%')) L /= 100;
    return oklchToRgb(L, parseFloat(parts[1]), parseFloat(parts[2]));
  }
  throw new Error(`Função de cor não suportada: "${fn}" em "${value}"`);
}

const srgbToLinear = (c: number) => {
  const x = c / 255;
  return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
};

const luminance = ([r, g, b]: RGB) =>
  0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);

function contrast(a: RGB, b: RGB): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

// ---------------------------------------------------------------------------
// Resolução token (design-tokens.json) → variável CSS (global.css)
// ---------------------------------------------------------------------------

const THEME_TOKEN_VAR: Record<string, string> = {
  bg: '--color-bg',
  bgElevated: '--color-bg-elevated',
  bgSubtle: '--color-bg-subtle',
  ink: '--color-ink',
  inkSecondary: '--color-ink-secondary',
  inkMuted: '--color-ink-muted',
  accent: '--color-accent',
  accentHover: '--color-accent-hover',
  accentTextOnFill: '--color-accent-ink',
  success: '--color-success',
  warning: '--color-warning',
  error: '--color-error',
  info: '--color-info',
};

// Sufixo da razão documentada → chave do token de fundo que ela mede.
const SUFFIX_BG: Record<string, string> = {
  contrastVsBg: 'bg',
  contrastVsElevated: 'bgElevated',
  contrastVsAccent: 'accent',
  contrastWithOnFill: 'accentTextOnFill',
};

const CAT_SLUG: Record<string, string> = {
  'materialismo-historico': 'materialismo',
  'economia-politica': 'economia',
  'filosofia-dialetica': 'filosofia',
  'historia-movimentos': 'historia',
  'teoria-critica': 'teoria',
  'questao-nacional-colonial': 'nacional',
};

function color(theme: string, cssVar: string): RGB {
  const raw = themeVars[theme]?.[cssVar];
  if (!raw) throw new Error(`Variável CSS ausente: ${cssVar} (tema ${theme})`);
  return toRgb(raw);
}

const parseRatio = (s: string) => parseFloat(s);

interface Check {
  id: string;
  fg: RGB;
  bg: RGB;
  doc: number;
}

// ---- Pares de tema (themes + semantic) ----
const documented: Check[] = [];
for (const theme of ['light', 'dark', 'sepia'] as const) {
  const groups = [tokens.color.themes[theme], tokens.color.semantic[theme]];
  for (const group of groups) {
    if (!group) continue;
    for (const [key, token] of Object.entries<Record<string, unknown>>(group)) {
      if (!THEME_TOKEN_VAR[key]) continue;
      for (const [suffix, bgKey] of Object.entries(SUFFIX_BG)) {
        const raw = token[suffix];
        if (typeof raw !== 'string') continue;
        documented.push({
          id: `${theme}.${key}.${suffix}`,
          fg: color(theme, THEME_TOKEN_VAR[key]),
          bg: color(theme, THEME_TOKEN_VAR[bgKey]),
          doc: parseRatio(raw),
        });
      }
    }
  }
}

// ---- Pares das 6 categorias editoriais ----
const CAT_BG_THEME: Array<{ suffix: string; theme: 'light' | 'dark' | 'sepia' }> = [
  { suffix: 'contrastVsLightBg', theme: 'light' },
  { suffix: 'contrastVsDarkBg', theme: 'dark' },
  { suffix: 'contrastVsSepiaBg', theme: 'sepia' },
];
for (const [slug, cat] of Object.entries<Record<string, Record<string, unknown>>>(
  tokens.color.categories,
)) {
  const s = CAT_SLUG[slug];
  if (!s) throw new Error(`Categoria sem mapeamento de slug: ${slug}`);
  if (typeof cat.folderInk?.contrast === 'string') {
    documented.push({
      id: `category.${slug}.folderInk`,
      fg: color('light', `--cat-${s}-ink`),
      bg: color('light', `--cat-${s}-bg`),
      doc: parseRatio(cat.folderInk.contrast as string),
    });
  }
  const textKey = { light: 'lightText', dark: 'darkText', sepia: 'sepiaText' } as const;
  for (const { suffix, theme } of CAT_BG_THEME) {
    const tok = cat[textKey[theme]];
    if (tok && typeof (tok as Record<string, unknown>)[suffix] === 'string') {
      documented.push({
        id: `category.${slug}.${textKey[theme]}`,
        fg: color(theme, `--cat-${s}-text`),
        bg: color(theme, '--color-bg'),
        doc: parseRatio((tok as Record<string, unknown>)[suffix] as string),
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Pares que a UI realmente usa — pisos WCAG AA
// ---------------------------------------------------------------------------

const NORMAL_TEXT: Array<[string, string]> = [
  ['ink', '--color-ink'],
  ['inkSecondary', '--color-ink-secondary'],
  ['inkMuted', '--color-ink-muted'],
  ['accent', '--color-accent'],
];

const LARGE_TEXT: Array<[string, string]> = [
  ['accentHover', '--color-accent-hover'],
  ['success', '--color-success'],
  ['warning', '--color-warning'],
  ['error', '--color-error'],
  ['info', '--color-info'],
];

describe('WCAG contrast recomputed from global.css vs design-tokens.json (#41)', () => {
  it('parses the three theme blocks (:root/.dark/.sepia) from global.css', () => {
    expect(blocks.has(':root'), 'bloco :root ausente').toBe(true);
    expect(blocks.has('.dark'), 'bloco .dark ausente').toBe(true);
    expect(blocks.has('.sepia'), 'bloco .sepia ausente').toBe(true);
    for (const theme of ['light', 'dark', 'sepia'] as const) {
      expect(Object.keys(themeVars[theme]).length, `tema ${theme} com poucas variáveis`).toBeGreaterThan(10);
    }
  });

  it('recomputes every documented contrast ratio and matches within ±0.1', () => {
    expect(documented.length, 'nenhum par documentado encontrado').toBeGreaterThan(45);
    const failures = documented
      .map((c) => ({ ...c, real: contrast(c.fg, c.bg) }))
      .filter((c) => Math.abs(c.real - c.doc) > 0.1)
      .map((c) => `${c.id}: documentado ${c.doc.toFixed(2)}:1 × recomputado ${c.real.toFixed(2)}:1`);
    expect(failures, `Divergência tokens×CSS:\n${failures.join('\n')}`).toEqual([]);
  });

  it('main text/background pairs meet WCAG AA for normal text (>=4.5)', () => {
    const failures: string[] = [];
    for (const theme of ['light', 'dark', 'sepia'] as const) {
      for (const [label, cssVar] of NORMAL_TEXT) {
        const ratio = contrast(color(theme, cssVar), color(theme, '--color-bg'));
        if (ratio < 4.5) failures.push(`${theme}.${label} vs bg = ${ratio.toFixed(2)}:1 (<4.5)`);
      }
    }
    expect(failures, failures.join('\n')).toEqual([]);
  });

  it('large text / UI pairs meet WCAG AA for large text (>=3.0)', () => {
    const failures: string[] = [];
    for (const theme of ['light', 'dark', 'sepia'] as const) {
      for (const [label, cssVar] of LARGE_TEXT) {
        const ratio = contrast(color(theme, cssVar), color(theme, '--color-bg'));
        if (ratio < 3.0) failures.push(`${theme}.${label} vs bg = ${ratio.toFixed(2)}:1 (<3.0)`);
      }
    }
    // Texto sobre o preenchimento accent (botões) — AA para texto normal.
    for (const theme of ['light', 'dark', 'sepia'] as const) {
      const onFill = contrast(color(theme, '--color-accent-ink'), color(theme, '--color-accent'));
      if (onFill < 4.5) failures.push(`${theme}.accentTextOnFill vs accent = ${onFill.toFixed(2)}:1 (<4.5)`);
    }
    // Tinta dos rótulos de pasta (UI) sobre o fundo da pasta.
    for (const s of Object.values(CAT_SLUG)) {
      const ratio = contrast(color('light', `--cat-${s}-ink`), color('light', `--cat-${s}-bg`));
      if (ratio < 3.0) failures.push(`category.${s}.folderInk = ${ratio.toFixed(2)}:1 (<3.0)`);
    }
    expect(failures, failures.join('\n')).toEqual([]);
  });
});
