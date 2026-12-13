import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  assertValidKnowledgeGraph,
  getBacklinksForSlug,
  type CollectionEntry,
} from '../../src/lib/content-graph';
import {
  analiseSchema,
  glossarioSchema,
  normalizeContentSlug,
  textoSchema,
  timelineSchema,
  trilhaSchema,
  type AnaliseData,
  type GlossarioData,
  type TextoData,
  type TimelineData,
  type TrilhaData,
} from '../../src/lib/content-schemas';
import { listFilesRecursive, parseYamlFrontmatter } from './helpers/load-content';

const CONTENT_ROOT = path.resolve(process.cwd(), 'src/content');

function loadMarkdownCollection<T>(
  dirName: string,
  schema: { parse: (input: unknown) => T },
): CollectionEntry<T>[] {
  const baseDir = path.join(CONTENT_ROOT, dirName);
  const files = listFilesRecursive(baseDir, ['.mdx', '.md']);
  return files.map((filePath) => {
    const relPath = path.relative(baseDir, filePath);
    const id = normalizeContentSlug(relPath);
    const raw = fs.readFileSync(filePath, 'utf-8');
    const frontmatter = parseYamlFrontmatter(raw);
    return { id, data: schema.parse(frontmatter) };
  });
}

function loadJsonCollection<T>(
  dirName: string,
  schema: { parse: (input: unknown) => T },
): CollectionEntry<T>[] {
  const baseDir = path.join(CONTENT_ROOT, dirName);
  const files = listFilesRecursive(baseDir, ['.json']);
  return files.map((filePath) => {
    const relPath = path.relative(baseDir, filePath);
    const id = normalizeContentSlug(relPath);
    const raw = fs.readFileSync(filePath, 'utf-8');
    const json = JSON.parse(raw) as unknown;
    return { id, data: schema.parse(json) };
  });
}

describe('integridade real do repositório src/content/', () => {
  it('valida schemas Zod, direitos autorais/MIA, zero slugs quebrados e zero ciclos de pré-requisitos', () => {
    const textos = loadMarkdownCollection<TextoData>('textos', textoSchema);
    const analises = loadMarkdownCollection<AnaliseData>('analises', analiseSchema);
    const glossario = loadMarkdownCollection<GlossarioData>('glossario', glossarioSchema);
    const trilhas = loadJsonCollection<TrilhaData>('trilhas', trilhaSchema);
    const timeline = loadJsonCollection<TimelineData>('timeline', timelineSchema);

    expect(textos.length).toBeGreaterThanOrEqual(3);
    expect(analises.length).toBeGreaterThanOrEqual(1);
    expect(glossario.length).toBeGreaterThanOrEqual(9);
    expect(trilhas.length).toBeGreaterThanOrEqual(4);
    expect(timeline.length).toBeGreaterThanOrEqual(4);

    const graph = assertValidKnowledgeGraph({
      textos,
      trilhas,
      glossario,
      analises,
      timeline,
    });

    expect(graph.nodes.length).toBe(
      textos.length + analises.length + glossario.length + trilhas.length + timeline.length,
    );
    expect(graph.edges.length).toBeGreaterThan(20);

    // Backlinks reais gerados para o texto piloto e verbetes centrais
    const capitalBacklinks = getBacklinksForSlug(graph, 'o-capital-a-mercadoria');
    expect(capitalBacklinks.length).toBeGreaterThanOrEqual(3);
    expect(capitalBacklinks.some((b) => b.sourceSlug === 'guia-o-capital')).toBe(true);

    const mercadoriaBacklinks = getBacklinksForSlug(graph, 'mercadoria');
    expect(mercadoriaBacklinks.some((b) => b.sourceSlug === 'o-capital-a-mercadoria')).toBe(true);
  });
});
