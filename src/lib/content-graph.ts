import {
  CATEGORY_META,
  LEVEL_LABELS,
  type AnaliseData,
  type CategoriaPrincipal,
  type CategoryToken,
  type GlossarioData,
  type TextoData,
  type TimelineData,
  type TrilhaData,
} from './content-schemas';

export type GraphNodeType = 'texto' | 'glossario' | 'trilha' | 'analise' | 'timeline';

export type GraphEdgeType =
  | 'pre_requisito'
  | 'proximo_topico'
  | 'conceito_chave'
  | 'relacionado'
  | 'etapa_trilha';

export interface GraphNode {
  id: string;
  slug: string;
  type: GraphNodeType;
  title: string;
  shortTitle?: string;
  summary: string;
  href: string;
  category: CategoriaPrincipal;
  categoryTitle: string;
  token: CategoryToken;
  level?: 'Iniciante' | 'Intermediário' | 'Avançado';
  readingTimeMin?: number;
  year?: number;
  author?: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  type: GraphEdgeType;
}

export interface BacklinkItem {
  sourceSlug: string;
  sourceType: GraphNodeType;
  sourceTitle: string;
  sourceHref: string;
  sourceCategoryTitle: string;
  sourceToken: CategoryToken;
  relationType: GraphEdgeType;
  relationLabel: string;
}

export interface BrokenReference {
  sourceSlug: string;
  sourceType: GraphNodeType;
  field: 'pre_requisitos' | 'proximo_topico' | 'conceitos_chave' | 'relacionados' | 'etapas';
  targetSlug: string;
  reason: string;
}

export interface IntegrityReport {
  valid: boolean;
  duplicateSlugs: string[];
  brokenReferences: BrokenReference[];
  prerequisiteCycles: string[][];
}

export interface KnowledgeGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  backlinksBySlug: Record<string, BacklinkItem[]>;
}

export interface CollectionEntry<T> {
  id: string;
  data: T;
}

export interface GraphBuildInput {
  textos: readonly CollectionEntry<TextoData>[];
  trilhas: readonly CollectionEntry<TrilhaData>[];
  glossario: readonly CollectionEntry<GlossarioData>[];
  analises: readonly CollectionEntry<AnaliseData>[];
  timeline: readonly CollectionEntry<TimelineData>[];
}

export const NODE_TYPE_LABELS: Record<GraphNodeType, string> = {
  texto: 'Texto',
  glossario: 'Verbete',
  trilha: 'Trilha',
  analise: 'Guia / Análise',
  timeline: 'Marco histórico',
};

const BACKLINK_RELATION_LABELS: Record<GraphEdgeType, string> = {
  pre_requisito: 'Pré-requisito para',
  proximo_topico: 'Leitura anterior',
  conceito_chave: 'Conceito-chave em',
  relacionado: 'Relacionado em',
  etapa_trilha: 'Parte da trilha',
};

export function resolveNodeHref(type: GraphNodeType, slug: string): string {
  switch (type) {
    case 'texto':
      return `/estudo/${slug}/`;
    case 'analise':
      return `/analises/${slug}/`;
    case 'glossario':
      return `/glossario/#${slug}`;
    case 'trilha':
      return `/trilhas/#${slug}`;
    case 'timeline':
      return `/linha-do-tempo/#${slug}`;
  }
}

function collectNodesAndRawEdges(input: GraphBuildInput): {
  nodes: GraphNode[];
  edges: GraphEdge[];
  duplicateSlugs: string[];
  brokenReferences: BrokenReference[];
} {
  const nodes: GraphNode[] = [];
  const nodeBySlug = new Map<string, GraphNode>();
  const glossarySlugs = new Set<string>();
  const duplicateSlugs: string[] = [];

  const registerNode = (node: GraphNode) => {
    if (nodeBySlug.has(node.slug)) {
      duplicateSlugs.push(node.slug);
      return;
    }
    nodeBySlug.set(node.slug, node);
    nodes.push(node);
    if (node.type === 'glossario') {
      glossarySlugs.add(node.slug);
    }
  };

  for (const entry of input.textos) {
    const cat = CATEGORY_META[entry.data.categoria_principal];
    registerNode({
      id: `texto:${entry.id}`,
      slug: entry.id,
      type: 'texto',
      title: entry.data.titulo,
      shortTitle: entry.data.titulo_curto,
      summary: entry.data.resumo,
      href: resolveNodeHref('texto', entry.id),
      category: entry.data.categoria_principal,
      categoryTitle: cat.title,
      token: cat.token,
      level: LEVEL_LABELS[entry.data.nivel_leitura],
      readingTimeMin: entry.data.tempo_leitura_min,
      year: entry.data.ano,
      author: entry.data.autor,
    });
  }

  for (const entry of input.glossario) {
    const cat = CATEGORY_META[entry.data.categoria_principal];
    registerNode({
      id: `glossario:${entry.id}`,
      slug: entry.id,
      type: 'glossario',
      title: entry.data.termo,
      summary: entry.data.definicao_curta,
      href: resolveNodeHref('glossario', entry.id),
      category: entry.data.categoria_principal,
      categoryTitle: cat.title,
      token: cat.token,
      level: LEVEL_LABELS[entry.data.nivel_leitura],
      readingTimeMin: entry.data.tempo_leitura_min,
    });
  }

  for (const entry of input.trilhas) {
    const cat = CATEGORY_META[entry.data.categoria_principal];
    registerNode({
      id: `trilha:${entry.id}`,
      slug: entry.id,
      type: 'trilha',
      title: entry.data.titulo,
      summary: entry.data.resumo,
      href: resolveNodeHref('trilha', entry.id),
      category: entry.data.categoria_principal,
      categoryTitle: cat.title,
      token: cat.token,
      readingTimeMin: entry.data.tempo_total_min,
    });
  }

  for (const entry of input.analises) {
    const cat = CATEGORY_META[entry.data.categoria_principal];
    registerNode({
      id: `analise:${entry.id}`,
      slug: entry.id,
      type: 'analise',
      title: entry.data.titulo,
      shortTitle: entry.data.titulo_curto,
      summary: entry.data.resumo,
      href: resolveNodeHref('analise', entry.id),
      category: entry.data.categoria_principal,
      categoryTitle: cat.title,
      token: cat.token,
      level: LEVEL_LABELS[entry.data.nivel_leitura],
      readingTimeMin: entry.data.tempo_leitura_min,
      year: entry.data.ano,
      author: entry.data.autor,
    });
  }

  for (const entry of input.timeline) {
    const cat = CATEGORY_META[entry.data.categoria_principal];
    registerNode({
      id: `timeline:${entry.id}`,
      slug: entry.id,
      type: 'timeline',
      title: entry.data.titulo,
      shortTitle: entry.data.titulo_curto,
      summary: entry.data.resumo,
      href: resolveNodeHref('timeline', entry.id),
      category: entry.data.categoria_principal,
      categoryTitle: cat.title,
      token: cat.token,
      year: entry.data.ano,
    });
  }

  const edges: GraphEdge[] = [];
  const brokenReferences: BrokenReference[] = [];
  const seenEdgeKeys = new Set<string>();

  const addReference = (
    sourceSlug: string,
    sourceType: GraphNodeType,
    field: BrokenReference['field'],
    edgeType: GraphEdgeType,
    targetSlug: string,
    requireGlossary = false,
  ) => {
    const targetNode = nodeBySlug.get(targetSlug);
    if (!targetNode) {
      brokenReferences.push({
        sourceSlug,
        sourceType,
        field,
        targetSlug,
        reason: `Slug "${targetSlug}" não encontrado em nenhuma collection.`,
      });
      return;
    }

    if (requireGlossary && !glossarySlugs.has(targetSlug)) {
      brokenReferences.push({
        sourceSlug,
        sourceType,
        field,
        targetSlug,
        reason: `Conceito "${targetSlug}" existe como "${targetNode.type}", mas deveria estar na collection "glossario".`,
      });
      return;
    }

    const edgeKey = `${sourceSlug}::${edgeType}::${targetSlug}`;
    if (!seenEdgeKeys.has(edgeKey)) {
      seenEdgeKeys.add(edgeKey);
      edges.push({ source: sourceSlug, target: targetSlug, type: edgeType });
    }
  };

  for (const entry of input.textos) {
    for (const req of entry.data.pre_requisitos) {
      addReference(entry.id, 'texto', 'pre_requisitos', 'pre_requisito', req);
    }
    if (entry.data.proximo_topico) {
      addReference(
        entry.id,
        'texto',
        'proximo_topico',
        'proximo_topico',
        entry.data.proximo_topico,
      );
    }
    for (const concept of entry.data.conceitos_chave) {
      addReference(entry.id, 'texto', 'conceitos_chave', 'conceito_chave', concept, true);
    }
    for (const rel of entry.data.relacionados) {
      addReference(entry.id, 'texto', 'relacionados', 'relacionado', rel);
    }
  }

  for (const entry of input.glossario) {
    for (const req of entry.data.pre_requisitos) {
      addReference(entry.id, 'glossario', 'pre_requisitos', 'pre_requisito', req);
    }
    if (entry.data.proximo_topico) {
      addReference(
        entry.id,
        'glossario',
        'proximo_topico',
        'proximo_topico',
        entry.data.proximo_topico,
      );
    }
    for (const concept of entry.data.conceitos_chave) {
      addReference(entry.id, 'glossario', 'conceitos_chave', 'conceito_chave', concept, true);
    }
    for (const rel of entry.data.relacionados) {
      addReference(entry.id, 'glossario', 'relacionados', 'relacionado', rel);
    }
  }

  for (const entry of input.analises) {
    for (const req of entry.data.pre_requisitos) {
      addReference(entry.id, 'analise', 'pre_requisitos', 'pre_requisito', req);
    }
    if (entry.data.proximo_topico) {
      addReference(
        entry.id,
        'analise',
        'proximo_topico',
        'proximo_topico',
        entry.data.proximo_topico,
      );
    }
    for (const concept of entry.data.conceitos_chave) {
      addReference(entry.id, 'analise', 'conceitos_chave', 'conceito_chave', concept, true);
    }
    for (const rel of entry.data.relacionados) {
      addReference(entry.id, 'analise', 'relacionados', 'relacionado', rel);
    }
  }

  for (const entry of input.trilhas) {
    for (const req of entry.data.pre_requisitos) {
      addReference(entry.id, 'trilha', 'pre_requisitos', 'pre_requisito', req);
    }
    for (const etapa of entry.data.etapas) {
      addReference(entry.id, 'trilha', 'etapas', 'etapa_trilha', etapa.ref);
    }
  }

  for (const entry of input.timeline) {
    for (const concept of entry.data.conceitos_chave) {
      addReference(entry.id, 'timeline', 'conceitos_chave', 'conceito_chave', concept, true);
    }
    for (const rel of entry.data.relacionados) {
      addReference(entry.id, 'timeline', 'relacionados', 'relacionado', rel);
    }
  }

  nodes.sort((a, b) => a.slug.localeCompare(b.slug, 'pt-BR'));
  edges.sort(
    (a, b) =>
      a.source.localeCompare(b.source, 'pt-BR') ||
      a.type.localeCompare(b.type, 'pt-BR') ||
      a.target.localeCompare(b.target, 'pt-BR'),
  );
  duplicateSlugs.sort((a, b) => a.localeCompare(b, 'pt-BR'));

  return { nodes, edges, duplicateSlugs, brokenReferences };
}

/**
 * Detecta ciclos direcionados exclusivamente nas arestas `pre_requisito`
 * usando DFS de três cores (0 = não visitado, 1 = na pilha, 2 = concluído).
 */
export function detectPrerequisiteCycles(edges: readonly GraphEdge[]): string[][] {
  const adjacency = new Map<string, string[]>();
  for (const edge of edges) {
    if (edge.type !== 'pre_requisito') continue;
    const list = adjacency.get(edge.source) ?? [];
    list.push(edge.target);
    adjacency.set(edge.source, list);
  }

  const state = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];
  const cycles: string[][] = [];
  const seenSignatures = new Set<string>();

  const sortedSources = [...adjacency.keys()].sort((a, b) => a.localeCompare(b, 'pt-BR'));

  const dfs = (node: string) => {
    state.set(node, 1);
    stack.push(node);

    const neighbors = [...(adjacency.get(node) ?? [])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    for (const next of neighbors) {
      const nextState = state.get(next) ?? 0;
      if (nextState === 1) {
        const cycleStart = stack.indexOf(next);
        const cyclePath = [...stack.slice(cycleStart), next];
        const sig = cyclePath.join(' -> ');
        if (!seenSignatures.has(sig)) {
          seenSignatures.add(sig);
          cycles.push(cyclePath);
        }
      } else if (nextState === 0) {
        dfs(next);
      }
    }

    stack.pop();
    state.set(node, 2);
  };

  for (const node of sortedSources) {
    if ((state.get(node) ?? 0) === 0) {
      dfs(node);
    }
  }

  return cycles;
}

export function validateGraphIntegrity(input: GraphBuildInput): IntegrityReport {
  const { edges, duplicateSlugs, brokenReferences } = collectNodesAndRawEdges(input);
  const prerequisiteCycles = detectPrerequisiteCycles(edges);
  return {
    valid:
      duplicateSlugs.length === 0 &&
      brokenReferences.length === 0 &&
      prerequisiteCycles.length === 0,
    duplicateSlugs,
    brokenReferences,
    prerequisiteCycles,
  };
}

export function buildKnowledgeGraph(input: GraphBuildInput): KnowledgeGraph {
  const { nodes, edges } = collectNodesAndRawEdges(input);
  const nodeBySlug = new Map(nodes.map((n) => [n.slug, n]));
  const backlinksBySlug: Record<string, BacklinkItem[]> = {};

  for (const node of nodes) {
    backlinksBySlug[node.slug] = [];
  }

  for (const edge of edges) {
    const sourceNode = nodeBySlug.get(edge.source);
    if (!sourceNode || edge.source === edge.target) continue;

    const bucket = backlinksBySlug[edge.target] ?? [];
    bucket.push({
      sourceSlug: sourceNode.slug,
      sourceType: sourceNode.type,
      sourceTitle: sourceNode.title,
      sourceHref: sourceNode.href,
      sourceCategoryTitle: sourceNode.categoryTitle,
      sourceToken: sourceNode.token,
      relationType: edge.type,
      relationLabel: BACKLINK_RELATION_LABELS[edge.type],
    });
    backlinksBySlug[edge.target] = bucket;
  }

  for (const slug of Object.keys(backlinksBySlug)) {
    backlinksBySlug[slug].sort(
      (a, b) =>
        a.relationType.localeCompare(b.relationType, 'pt-BR') ||
        a.sourceTitle.localeCompare(b.sourceTitle, 'pt-BR'),
    );
  }

  return { nodes, edges, backlinksBySlug };
}

export function getBacklinksForSlug(graph: KnowledgeGraph, slug: string): BacklinkItem[] {
  return graph.backlinksBySlug[slug] ?? [];
}

export function assertValidKnowledgeGraph(input: GraphBuildInput): KnowledgeGraph {
  const report = validateGraphIntegrity(input);
  if (!report.valid) {
    const lines: string[] = ['Falha na integridade referencial do Grafo de Conhecimento:'];
    if (report.duplicateSlugs.length > 0) {
      lines.push(`- Slugs duplicados: ${report.duplicateSlugs.join(', ')}`);
    }
    for (const broken of report.brokenReferences) {
      lines.push(
        `- Referência quebrada em ${broken.sourceType}:${broken.sourceSlug} (${broken.field} -> ${broken.targetSlug}): ${broken.reason}`,
      );
    }
    for (const cycle of report.prerequisiteCycles) {
      lines.push(`- Ciclo em pre_requisitos: ${cycle.join(' -> ')}`);
    }
    throw new Error(lines.join('\n'));
  }
  return buildKnowledgeGraph(input);
}
