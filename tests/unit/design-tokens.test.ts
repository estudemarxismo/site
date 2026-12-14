import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Design System CSS & self-hosted fonts integrity', () => {
  const globalCss = fs.readFileSync(path.resolve('src/styles/global.css'), 'utf-8');
  const fontsCss = fs.readFileSync(path.resolve('src/styles/fonts.css'), 'utf-8');

  it('defines Tailwind 4 class-based dark and sepia variants', () => {
    expect(globalCss).toContain('@custom-variant dark (&:where(.dark, .dark *));');
    expect(globalCss).toContain('@custom-variant sepia (&:where(.sepia, .sepia *));');
  });

  it('enforces zero pure white (#ffffff) in global CSS color tokens', () => {
    // Remove comments before checking color values
    const noComments = globalCss.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(noComments.toLowerCase()).not.toContain('#ffffff');
    expect(noComments.toLowerCase()).not.toContain('#fff;');
  });

  it('includes prefers-reduced-motion global rule', () => {
    expect(globalCss).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('styles native text selection with editorial crimson accent tokens', () => {
    expect(globalCss).toMatch(/::selection\s*\{[\s\S]*background-color:\s*var\(--color-accent\);[\s\S]*color:\s*var\(--color-accent-ink\);/);
  });

  it('references only existing local woff2 files in public/fonts/ (zero external URLs)', () => {
    expect(fontsCss).not.toMatch(/https?:\/\//i);
    const matches = [...fontsCss.matchAll(/url\(\/fonts\/([^)]+\.woff2)\)/g)];
    expect(matches.length).toBeGreaterThanOrEqual(16);
    for (const m of matches) {
      const filePath = path.resolve('public/fonts', m[1]);
      expect(fs.existsSync(filePath), `Missing font file: ${filePath}`).toBe(true);
    }
  });

  it('provides an SVG favicon without pure white (#ffffff) linked in BaseLayout', () => {
    const faviconPath = path.resolve('public/favicon.svg');
    expect(fs.existsSync(faviconPath)).toBe(true);
    const svg = fs.readFileSync(faviconPath, 'utf-8');
    expect(svg).toContain('<svg');
    expect(svg.toLowerCase()).not.toContain('#ffffff');

    const layout = fs.readFileSync(path.resolve('src/layouts/BaseLayout.astro'), 'utf-8');
    expect(layout).toContain('href="/favicon.svg"');
  });

  it('includes all 5 official brand SVGs (symbol, 2B horizontal, 3A stacked) without pure white', () => {
    const expected = [
      'logo-simbolo.svg',
      'logo-horizontal-negativa.svg',
      'logo-horizontal-positiva.svg',
      'logo-empilhada-negativa.svg',
      'logo-empilhada-positiva.svg',
    ];
    for (const file of expected) {
      const fullPath = path.resolve('public/brand', file);
      expect(fs.existsSync(fullPath), `Missing brand asset: ${file}`).toBe(true);
      const svg = fs.readFileSync(fullPath, 'utf-8');
      expect(svg).toContain('<svg');
      expect(svg.toLowerCase()).not.toContain('#ffffff');
    }
  });
});
