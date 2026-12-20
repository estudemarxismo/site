import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  analiseSchema,
  glossarioSchema,
  textoSchema,
  timelineSchema,
  trilhaSchema,
} from '../../src/lib/content-schemas';
import { listFilesRecursive, parseYamlFrontmatter } from './helpers/load-content';

/**
 * Achado C2 do review `docs/reviews/copyright-mia-review.md` (`t_eec2c625`).
 *
 * O CMS guarda quem revisou os direitos autorais e quando (`copyrightReviewedBy`,
 * `copyrightReviewedByName`, `copyrightReviewedAt`), mas esse trio é dado interno:
 * não é frontmatter, não é contrato do site e não pode ser renderizado no portal.
 * O lado do CMS é travado por `cms/apps/api/tests/serializer.test.ts`; aqui fica a
 * regressão do **acervo publicado** e do **contrato** consumido pelo build.
 */
const CONTENT_ROOT = path.resolve(process.cwd(), 'src/content');

/** Grafia de qualquer variação (presente ou futura) do trio de auditoria. */
const COPYRIGHT_KEY = /copyrightReviewed/i;

/** Arquivos publicados (frontmatter YAML + JSON puro). */
const CONTENT_FILES = listFilesRecursive(CONTENT_ROOT, ['.mdx', '.md', '.json']);

/** Caminho relativo em barras normais — estável no relatório do teste. */
function relPath(file: string): string {
  return path.relative(CONTENT_ROOT, file).split(path.sep).join('/');
}

/** Frontmatter do arquivo (JSON nas coleções só-dados). */
function frontmatterOf(file: string): Record<string, unknown> {
  const raw = fs.readFileSync(file, 'utf-8');
  return file.endsWith('.json')
    ? (JSON.parse(raw) as Record<string, unknown>)
    : parseYamlFrontmatter(raw);
}

/** Schemas de conteúdo que o build do Astro aplica ao acervo. */
const SITE_SCHEMAS = {
  textos: textoSchema,
  analises: analiseSchema,
  glossario: glossarioSchema,
  trilhas: trilhaSchema,
  timeline: timelineSchema,
} as const;

/** Chaves declaradas por um schema Zod de objeto (o allowlist do frontmatter). */
function declaredKeys(schema: unknown): string[] {
  return Object.keys((schema as { shape: Record<string, unknown> }).shape);
}

describe('frontmatter publicado nunca inclui copyrightReviewed*', () => {
  it('o acervo publicado não contém os campos de auditoria de direitos', () => {
    expect(CONTENT_FILES.length).toBeGreaterThan(0);

    const vazados = CONTENT_FILES.filter((file) => {
      const bruto = fs.readFileSync(file, 'utf-8');
      const chaves = Object.keys(frontmatterOf(file));
      return COPYRIGHT_KEY.test(bruto) || chaves.some((key) => COPYRIGHT_KEY.test(key));
    });
    expect(vazados.map(relPath)).toEqual([]);
  });

  it('nenhum schema de conteúdo do site declara campo copyrightReviewed*', () => {
    const declaradas = Object.entries(SITE_SCHEMAS).flatMap(([type, schema]) =>
      declaredKeys(schema).map((key) => `${type}.${key}`),
    );

    expect(declaradas.filter((key) => COPYRIGHT_KEY.test(key))).toEqual([]);
  });

  it('o parse do schema descarta o campo mesmo quando ele aparece no frontmatter', () => {
    const casos = [
      ['analises', analiseSchema],
      ['textos', textoSchema],
    ] as const;

    for (const [dir, schema] of casos) {
      const file = CONTENT_FILES.find((candidate) => relPath(candidate).startsWith(`${dir}/`));
      expect(file, `acervo de ${dir} sem arquivo publicável`).toBeDefined();

      const parsed = schema.parse({
        ...parseYamlFrontmatter(fs.readFileSync(file as string, 'utf-8')),
        copyrightReviewed: true,
        copyrightReviewedBy: '0193a5f0-0000-7000-8000-000000000052',
        copyrightReviewedByName: 'Revisora de Direitos Autorais',
        copyrightReviewedAt: '2026-12-20T03:00:00.000Z',
      }) as Record<string, unknown>;

      expect(Object.keys(parsed).filter((key) => COPYRIGHT_KEY.test(key))).toEqual([]);
    }
  });
});
