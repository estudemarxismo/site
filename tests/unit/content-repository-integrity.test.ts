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

    expect(textos.length).toBeGreaterThanOrEqual(10);
    expect(analises.length).toBeGreaterThanOrEqual(13);
    expect(glossario.length).toBeGreaterThanOrEqual(25);
    expect(trilhas.length).toBeGreaterThanOrEqual(4);
    expect(timeline.length).toBeGreaterThanOrEqual(12);

    // Todas as 6 categorias cobertas pelos textos piloto
    expect(new Set(textos.map((t) => t.data.categoria_principal)).size).toBe(6);

    // Todos os 4 perfis de trilha cobertos, com reflexão e quiz por etapa
    expect(new Set(trilhas.map((t) => t.data.perfil)).size).toBe(4);
    for (const trilha of trilhas) {
      for (const etapa of trilha.data.etapas) {
        expect(etapa.pergunta_reflexao).toBeTruthy();
        expect(etapa.quiz).toBeDefined();
      }
    }

    // Perfis biográficos obrigatórios (incluindo marxismo brasileiro)
    const analiseIds = new Set(analises.map((a) => a.id));
    for (const requiredBio of [
      'biografia-karl-marx',
      'biografia-friedrich-engels',
      'biografia-vladimir-lenin',
      'biografia-rosa-luxemburgo',
      'biografia-antonio-gramsci',
      'biografia-clovis-moura',
      'biografia-caio-prado-jr',
    ]) {
      expect(analiseIds.has(requiredBio)).toBe(true);
    }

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

  it('consolida o glossário na collection: os 7 verbetes antes em src/data/glossary.ts resolvem como entrada da collection (fonte única, sem fallback)', () => {
    const glossario = loadMarkdownCollection<GlossarioData>('glossario', glossarioSchema);
    const ids = new Set(glossario.map((g) => g.id));
    for (const migrado of [
      'mercadoria',
      'valor-de-uso',
      'valor-de-troca',
      'trabalho-abstrato',
      'mais-valia',
      'fetichismo',
      'tempo-de-trabalho-socialmente-necessario',
    ]) {
      expect(ids.has(migrado)).toBe(true);
    }
  });

  it('removeu o data file duplicado src/data/glossary.ts (nenhuma collection paralela de glossário)', () => {
    expect(fs.existsSync(path.join(process.cwd(), 'src/data/glossary.ts'))).toBe(false);
  });
});
