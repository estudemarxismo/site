/**
 * Grafo de Conhecimento: converte as cinco coleções editoriais (textos, glossário,
 * trilhas, análises e timeline) em nós, arestas e backlinks, e valida a integridade
 * referencial no build.
 *
 * Módulo **build-only** (depende dos tipos de `content-schemas`, que reexportam zod).
 * A saída é determinística: a ordem das entries de entrada não muda `nodes`, `edges`
 * nem `backlinksBySlug` (ordenação final com `localeCompare('pt-BR')`). O grafo
 * validado é consumido por `content-store.getContentBundle`, pela página
 * `/mapa-do-conhecimento/` e pela folha de leitura.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
import { CATEGORY_META, LEVEL_LABELS } from './catalog';
import type {
  AnaliseData,
  CategoriaPrincipal,
  CategoryToken,
  GlossarioData,
  TextoData,
  TimelineData,
  TrilhaData,
} from './content-schemas';

/**
 * Tipo de nó do Grafo de Conhecimento — um por coleção editorial.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export type GraphNodeType = 'texto' | 'glossario' | 'trilha' | 'analise' | 'timeline';

/**
 * Tipo de aresta do grafo, derivado dos campos de vínculo do frontmatter/JSON:
 * `pre_requisitos` → `pre_requisito`; `proximo_topico` → `proximo_topico`;
 * `conceitos_chave` → `conceito_chave` (alvo obrigatoriamente na coleção `glossario`);
 * `relacionados` → `relacionado`; `etapas[].ref` de trilhas → `etapa_trilha`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export type GraphEdgeType =
  | 'pre_requisito'
  | 'proximo_topico'
  | 'conceito_chave'
  | 'relacionado'
  | 'etapa_trilha';

/**
 * Nó do Grafo de Conhecimento, projetado de uma entry publicada de qualquer coleção.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export interface GraphNode {
  /** Identificador global do nó no formato `<tipo>:<slug>` (ex.: `texto:o-capital`). */
  id: string;
  /** Slug da entry (id normalizado, sem prefixo de idioma); é a chave usada em arestas e backlinks. */
  slug: string;
  /** Coleção de origem do nó. */
  type: GraphNodeType;
  /** Título exibido: `titulo` (texto, trilha, análise, timeline) ou `termo` (verbete). */
  title: string;
  /** Título curto opcional (`titulo_curto` do frontmatter), usado em rótulos compactos. */
  shortTitle?: string;
  /** Resumo editorial: `resumo` ou, no verbete, `definicao_curta`. */
  summary: string;
  /** Rota interna do conteúdo, calculada por `resolveNodeHref`. */
  href: string;
  /** Slug da categoria principal da entry. */
  category: CategoriaPrincipal;
  /** Título de exibição da categoria (`CATEGORY_META[categoria].title`). */
  categoryTitle: string;
  /** Token de cor da categoria (`CATEGORY_META[categoria].token`). */
  token: CategoryToken;
  /** Rótulo de nível de leitura (`LEVEL_LABELS[nivel_leitura]`); ausente em trilhas e timeline. */
  level?: 'Iniciante' | 'Intermediário' | 'Avançado';
  /** Tempo de leitura em minutos (`tempo_leitura_min`); em trilhas, `tempo_total_min`. */
  readingTimeMin?: number;
  /** Ano da obra/marco (`ano`); ausente em verbetes e trilhas. */
  year?: number;
  /** Autor principal (`autor`); ausente em verbetes, trilhas e timeline. */
  author?: string;
}

/**
 * Aresta direcionada do grafo (`source` → `target`), deduplicada por
 * `source::type::target`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export interface GraphEdge {
  /** Slug do nó de origem (a entry que declara o vínculo). */
  source: string;
  /** Slug do nó de destino referenciado. */
  target: string;
  /** Campo de vínculo que originou a aresta. */
  type: GraphEdgeType;
}

/**
 * Backlink exibido nas páginas de leitura (texto e análise, via `BacklinksSection`)
 * e nos verbetes do glossário ("Mencionado em"): quem aponta para o nó, com o rótulo
 * da relação já resolvido.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export interface BacklinkItem {
  /** Slug do nó de origem. */
  sourceSlug: string;
  /** Tipo do nó de origem. */
  sourceType: GraphNodeType;
  /** Título do nó de origem. */
  sourceTitle: string;
  /** Href do nó de origem. */
  sourceHref: string;
  /** Título da categoria do nó de origem. */
  sourceCategoryTitle: string;
  /** Token de cor da categoria do nó de origem. */
  sourceToken: CategoryToken;
  /** Tipo da aresta que gera o backlink. */
  relationType: GraphEdgeType;
  /** Rótulo pt-BR da relação (ex.: `Pré-requisito para`, `Conceito-chave em`). */
  relationLabel: string;
}

/**
 * Referência quebrada encontrada na validação: o alvo não existe em nenhuma coleção,
 * ou `conceitos_chave` aponta para um nó que existe fora da coleção `glossario`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export interface BrokenReference {
  /** Slug da entry que declarou o vínculo. */
  sourceSlug: string;
  /** Coleção da entry de origem. */
  sourceType: GraphNodeType;
  /** Campo de vínculo que contém o slug inválido. */
  field: 'pre_requisitos' | 'proximo_topico' | 'conceitos_chave' | 'relacionados' | 'etapas';
  /** Slug referenciado que não resolveu. */
  targetSlug: string;
  /** Motivo legível da falha (slug inexistente ou tipo incompatível). */
  reason: string;
}

/**
 * Resultado de `validateGraphIntegrity`: relatório completo dos problemas, sem
 * lançar exceção.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export interface IntegrityReport {
  /** `true` somente quando não há slug duplicado, referência quebrada nem ciclo de pré-requisito. */
  valid: boolean;
  /** Slugs que aparecem em mais de uma entry (a primeira registrada vence); ordenados em pt-BR. */
  duplicateSlugs: string[];
  /** Referências que não resolvem para um nó válido. */
  brokenReferences: BrokenReference[];
  /** Ciclos em `pre_requisito`, cada um como caminho fechado (`['a', 'b', 'c', 'a']`). */
  prerequisiteCycles: string[][];
}

/**
 * Grafo de Conhecimento pronto para consumo: nós, arestas e backlinks indexados
 * por slug de destino.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export interface KnowledgeGraph {
  /** Nós de todas as coleções, ordenados por `slug` (pt-BR). */
  nodes: GraphNode[];
  /** Arestas deduplicadas, ordenadas por `source`, `type` e `target` (pt-BR). */
  edges: GraphEdge[];
  /** Backlinks por slug de destino; todo nó tem uma chave (possivelmente com lista vazia). */
  backlinksBySlug: Record<string, BacklinkItem[]>;
}

/**
 * Forma mínima de entry de collection aceita pelo grafo (`id` + `data` validada).
 * Estruturalmente compatível com `CollectionEntry` do `astro:content`, o que permite
 * exercitar o módulo sem carregar as collections.
 *
 * @template T Tipo dos dados da collection (`TextoData`, `GlossarioData` etc.).
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface CollectionEntry<T> {
  /** Identificador normalizado da entry (slug sem prefixo de idioma). */
  id: string;
  /** Dados da entry já validados pelo schema da collection. */
  data: T;
}

/**
 * Entrada de `validateGraphIntegrity`, `buildKnowledgeGraph` e
 * `assertValidKnowledgeGraph`: as cinco coleções (em geral já filtradas para
 * `status === 'publicado'`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export interface GraphBuildInput {
  /** Entries de `textos`. */
  textos: readonly CollectionEntry<TextoData>[];
  /** Entries de `trilhas`. */
  trilhas: readonly CollectionEntry<TrilhaData>[];
  /** Entries de `glossario`; alvo obrigatório de `conceitos_chave`. */
  glossario: readonly CollectionEntry<GlossarioData>[];
  /** Entries de `analises`. */
  analises: readonly CollectionEntry<AnaliseData>[];
  /** Entries de `timeline`. */
  timeline: readonly CollectionEntry<TimelineData>[];
}

/**
 * Rótulo pt-BR de exibição de cada tipo de nó, usado nos backlinks
 * (`BacklinksSection` e glossário), nas ilhas do grafo (`ConceptGraph`,
 * `GlobalKnowledgeGraph`, `LocalKnowledgeGraph`) e no `typeLabel` dos recursos
 * vinculados da linha do tempo.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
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

/**
 * Resolve a rota interna pública de um nó a partir do tipo e do slug:
 * `texto` → `/estudo/<slug>/`; `analise` → `/analises/<slug>/`;
 * `glossario` → `/glossario/#<slug>`; `trilha` → `/trilhas/#<slug>`;
 * `timeline` → `/linha-do-tempo/#<slug>`.
 *
 * @param type Tipo do nó; define o prefixo da rota.
 * @param slug Slug da entry (id normalizado, sem prefixo de idioma).
 * @returns Caminho interno a partir da raiz do site, com barra final ou âncora.
 * @example
 * resolveNodeHref('texto', 'o-capital'); // '/estudo/o-capital/'
 * resolveNodeHref('glossario', 'mercadoria'); // '/glossario/#mercadoria'
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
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
 *
 * A travessia é determinística (fontes e vizinhos ordenados em pt-BR) e cada ciclo
 * é devolvido como caminho fechado, com o nó de entrada repetido no fim. Arestas
 * `relacionado` recíprocas não são consideradas ciclo.
 *
 * @param edges Arestas do grafo; apenas `type === 'pre_requisito'` é considerada.
 * @returns Ciclos encontrados (vazio quando não há ciclo); cada ciclo é a lista de slugs do caminho.
 * @example
 * detectPrerequisiteCycles([
 *   { source: 'a', target: 'b', type: 'pre_requisito' },
 *   { source: 'b', target: 'c', type: 'pre_requisito' },
 *   { source: 'c', target: 'a', type: 'pre_requisito' },
 * ]); // [['a', 'b', 'c', 'a']]
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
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

/**
 * Valida a integridade referencial do grafo sem lançar exceção: coleta nós e
 * arestas e reporta slugs duplicados, referências quebradas e ciclos de pré-requisito.
 *
 * @param input As cinco coleções a validar.
 * @returns `IntegrityReport` com `valid` e as três listas de problemas.
 * @example
 * const report = validateGraphIntegrity({ textos, trilhas, glossario, analises, timeline });
 * report.valid; // true quando não há duplicata, referência quebrada nem ciclo
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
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

/**
 * Monta o grafo: nós de todas as coleções, arestas deduplicadas e backlinks por
 * slug de destino (auto-arestas `source === target` permanecem em `edges`, mas não
 * geram backlink).
 *
 * Não valida: entradas com referências quebradas ou slugs duplicados são toleradas
 * (na duplicata, a primeira entry registrada vence). Para exigir integridade, use
 * `assertValidKnowledgeGraph`.
 *
 * @param input As cinco coleções já publicadas.
 * @returns `KnowledgeGraph` determinístico (`nodes`, `edges`, `backlinksBySlug`).
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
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

/**
 * Devolve os backlinks de um slug no grafo informado.
 *
 * @param graph Grafo já montado (`buildKnowledgeGraph` ou `assertValidKnowledgeGraph`).
 * @param slug Slug do nó de destino.
 * @returns Itens que apontam para o slug; array vazio quando não há backlinks ou o slug não existe no grafo.
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export function getBacklinksForSlug(graph: KnowledgeGraph, slug: string): BacklinkItem[] {
  return graph.backlinksBySlug[slug] ?? [];
}

/**
 * Valida a integridade e devolve o grafo, ou lança `Error` com o relatório completo
 * (slugs duplicados, referências quebradas e ciclos em `pre_requisitos`): é o gate
 * que derruba o build quando o conteúdo do repositório tem vínculo inválido.
 *
 * @param input As cinco coleções publicadas.
 * @returns `KnowledgeGraph` montado por `buildKnowledgeGraph`.
 * @throws {Error} Quando `validateGraphIntegrity(input).valid` é `false`; a mensagem começa com `Falha na integridade referencial do Grafo de Conhecimento:` e lista cada problema em uma linha.
 * @example
 * const graph = assertValidKnowledgeGraph({ textos, trilhas, glossario, analises, timeline });
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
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
