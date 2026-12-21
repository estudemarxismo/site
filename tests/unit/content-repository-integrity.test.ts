import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  assertValidKnowledgeGraph,
  getBacklinksForSlug,
  validateGraphIntegrity,
  type CollectionEntry,
} from '../../src/lib/content-graph';
import { buildTimelineMilestones } from '../../src/lib/timeline-milestones';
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

describe('R8 — destacar-na-timeline: derivado é projeção, não nó/aresta do Grafo (piloto #28)', () => {
  function loadPilotoContent() {
    const textos = loadMarkdownCollection<TextoData>('textos', textoSchema);
    const analises = loadMarkdownCollection<AnaliseData>('analises', analiseSchema);
    const glossario = loadMarkdownCollection<GlossarioData>('glossario', glossarioSchema);
    const trilhas = loadJsonCollection<TrilhaData>('trilhas', trilhaSchema);
    const timeline = loadJsonCollection<TimelineData>('timeline', timelineSchema);
    return { textos, analises, glossario, trilhas, timeline };
  }

  it('o piloto D1 está gravado no acervo: a-guerra-civil-na-franca com flag + timeline_meta; manifesto só com a flag', () => {
    const { textos } = loadPilotoContent();
    const guerra = textos.find((t) => t.id === 'a-guerra-civil-na-franca');
    const manifesto = textos.find((t) => t.id === 'manifesto-do-partido-comunista');

    expect(guerra?.data.destacar_na_timeline).toBe(true);
    expect(guerra?.data.timeline_meta).toBeDefined();
    expect(guerra?.data.ano).toBe(1871);
    expect(guerra?.data.categoria_principal).toBe('historia-movimentos');
    expect((guerra?.data.timeline_meta?.titulo_curto ?? '').length).toBeLessThanOrEqual(28);
    expect((guerra?.data.timeline_meta?.conceito_destaque ?? '').length).toBeLessThanOrEqual(40);
    expect(guerra?.data.timeline_meta?.local_publicacao).toBeTruthy();

    expect(manifesto?.data.destacar_na_timeline).toBe(true);
    expect(manifesto?.data.timeline_meta).toBeUndefined();
  });

  it('o Grafo segue sendo a soma das 5 collections: derivado não cria nó timeline nem duplicata (R8/B15)', () => {
    const { textos, analises, glossario, trilhas, timeline } = loadPilotoContent();
    const input = { textos, trilhas, glossario, analises, timeline };
    const report = validateGraphIntegrity(input);
    expect(report.duplicateSlugs).toEqual([]);
    expect(report.brokenReferences).toEqual([]);

    const graph = assertValidKnowledgeGraph(input);
    expect(graph.nodes.length).toBe(
      textos.length + analises.length + glossario.length + trilhas.length + timeline.length,
    );

    // O slug do derivado existe no grafo SÓ como o nó do próprio texto (texto:<slug>).
    const nodesDoSlug = graph.nodes.filter((node) => node.slug === 'a-guerra-civil-na-franca');
    expect(nodesDoSlug).toHaveLength(1);
    expect(nodesDoSlug[0].type).toBe('texto');
    expect(graph.nodes.some((node) => node.id === 'timeline:a-guerra-civil-na-franca')).toBe(false);
    expect(graph.nodes.filter((node) => node.type === 'timeline')).toHaveLength(timeline.length);
  });

  it('buildTimelineMilestones sobre o acervo real gera 12 explícitos + 1 derivado e deduplica o Manifesto (R3/R12)', () => {
    const { textos, analises, glossario, trilhas, timeline } = loadPilotoContent();
    const graph = assertValidKnowledgeGraph({ textos, trilhas, glossario, analises, timeline });
    const milestones = buildTimelineMilestones({ timeline, textos, nodes: graph.nodes });

    expect(milestones).toHaveLength(timeline.length + 1);
    expect(milestones.filter((m) => m.track === 'teorico')).toHaveLength(
      timeline.filter((entry) => entry.data.trilha_temporal === 'teorico').length + 1,
    );
    expect(milestones.filter((m) => m.track === 'historico')).toHaveLength(
      timeline.filter((entry) => entry.data.trilha_temporal === 'historico').length,
    );

    const derivado = milestones.find((m) => m.slug === 'a-guerra-civil-na-franca');
    expect(derivado?.year).toBe(1871);
    expect(derivado?.track).toBe('teorico');
    expect(derivado?.primaryCta).toEqual({
      label: 'Ler obra completa',
      href: '/estudo/a-guerra-civil-na-franca/',
    });
    expect(derivado?.publicationPlace).toBe('Londres, jun. 1871');
    expect(derivado?.highlightConcept).toBe('Estado Operário & Democracia Direta');

    // Dedupe B3: o texto citado em 1848-manifesto-comunista.json não vira card próprio.
    expect(milestones.some((m) => m.slug === 'manifesto-do-partido-comunista')).toBe(false);
    expect(milestones.filter((m) => m.slug === 'a-guerra-civil-na-franca')).toHaveLength(1);
  });
});
