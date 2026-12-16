import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const LAYOUT_PATH = path.resolve('src/layouts/ReadingLayout.astro');
const layoutSrc = fs.readFileSync(LAYOUT_PATH, 'utf-8');

const DIST_DIR = path.resolve('dist');
const hasBuild = fs.existsSync(path.join(DIST_DIR, 'pagefind', 'pagefind.js'));

describe('Pagefind — filtros de ano e tempo de leitura no markup de artigo', () => {
  it('emite `year` e `reading-time` como filtros inline em elementos próprios', () => {
    expect(layoutSrc).toContain('data-pagefind-filter={`year:${year}`}');
    expect(layoutSrc).toContain('data-pagefind-filter={`reading-time:${readingBucket}`}');
  });

  it('deriva o bucket de tempo de leitura a partir de readingMinutes (lib/reading)', () => {
    expect(layoutSrc).toContain("import { readingTimeBucket } from '../lib/reading'");
    expect(layoutSrc).toContain('const readingBucket = readingTimeBucket(readingMinutes ?? 0)');
    expect(layoutSrc).toContain('readingMinutes?: number');
  });

  it('nunca combina múltiplos filtros inline `chave:valor` num único atributo', () => {
    // Contrato do Pagefind: um atributo `data-pagefind-filter` pode conter apenas UM
    // par inline `chave:valor` (tudo após o primeiro `:` vira o valor). Cada filtro
    // adicional precisa de um elemento próprio.
    const inlineFilters = [...layoutSrc.matchAll(/data-pagefind-filter=\{`([^`]*)`\}/g)].map(
      (m) => m[1],
    );
    expect(inlineFilters.length).toBeGreaterThanOrEqual(5); // tipo, categoria, autor, nivel, year, reading-time
    for (const raw of inlineFilters) {
      const inlineSegments = raw.split(',').filter((segment) => segment.includes(':'));
      expect(inlineSegments.length).toBeLessThanOrEqual(1);
    }
  });
});

describe.skipIf(!hasBuild)('Pagefind — índice de build contém os filtros emitidos', () => {
  const distHtmlFiles = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return distHtmlFiles(full);
      return entry.isFile() && entry.name === 'index.html' ? [full] : [];
    });

  it('o HTML de build inclui `year` e `reading-time` em páginas de estudo/análise', () => {
    // Apenas páginas de artigo (`/estudo/<slug>/index.html`), não as listagens de seção.
    const collect = (sub: string) => {
      const dir = path.join(DIST_DIR, sub);
      return fs.existsSync(dir)
        ? distHtmlFiles(dir).filter((f) => path.relative(DIST_DIR, f).split(path.sep).length >= 3)
        : [];
    };
    const htmlFiles = collect('estudo').concat(collect('analises'));
    expect(htmlFiles.length).toBeGreaterThan(0);

    const withYear = htmlFiles.filter((f) => fs.readFileSync(f, 'utf-8').includes('data-pagefind-filter="year:'));
    const withReading = htmlFiles.filter((f) =>
      fs.readFileSync(f, 'utf-8').includes('data-pagefind-filter="reading-time:'),
    );
    expect(withYear.length).toBe(htmlFiles.length);
    expect(withReading.length).toBe(htmlFiles.length);
  });

  it('o bundle Pagefind é gerado no diretório dist/pagefind', () => {
    expect(fs.existsSync(path.join(DIST_DIR, 'pagefind', 'pagefind.js'))).toBe(true);
  });
});
