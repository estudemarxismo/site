/**
 * Camada pura de geometria e filtros do Grafo de Conhecimento: quaternions,
 * trackball 360°, projeção do globo 3D, resolução de slug/alias, filtros,
 * conexões, subgrafo local e os três layouts (globo, local e por categoria).
 *
 * Client-safe (sem `astro:content` e sem zod): consome só os tipos de
 * `content-graph`/`content-schemas`. As coordenadas são determinísticas — todo
 * "aleatório" vem de `seededUnit(slug, salt)`, então o mesmo acervo produz
 * sempre o mesmo desenho, sem `Math.random()`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */

import type { GraphEdge, GraphEdgeType, GraphNode, GraphNodeType } from './content-graph';
import type { CategoriaPrincipal } from './content-schemas';

/**
 * Aliases de slug aceitos por `resolveGraphSlug`: nome antigo ou popular de um
 * conceito → slug real do verbete no grafo (ex.: `imperialismo-moderno` →
 * `imperialismo`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export const CONCEPT_SLUG_ALIASES: Record<string, string> = {
  'imperialismo-moderno': 'imperialismo',
  'fetichismo-da-mercadoria': 'fetichismo',
  internacionais: 'comuna-de-paris',
  'industria-cultural': 'ideologia',
  autodeterminacao: 'colonialismo',
};

/**
 * Rótulos pt-BR das arestas por tipo e sentido: `outgoing` é o texto visto no
 * nó que declara o vínculo, `incoming` no nó referenciado. Usados por
 * `getNodeConnections` ("Pré-requisito recomendado" vs. "Pré-requisito para").
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export const EDGE_RELATION_LABELS: Record<
  GraphEdgeType,
  { outgoing: string; incoming: string }
> = {
  pre_requisito: {
    outgoing: 'Pré-requisito recomendado',
    incoming: 'Pré-requisito para',
  },
  proximo_topico: {
    outgoing: 'Próximo passo natural',
    incoming: 'Leitura anterior',
  },
  conceito_chave: {
    outgoing: 'Conceito-chave',
    incoming: 'Conceito-chave em',
  },
  relacionado: {
    outgoing: 'Relacionado a',
    incoming: 'Relacionado em',
  },
  etapa_trilha: {
    outgoing: 'Etapa da trilha',
    incoming: 'Parte da trilha',
  },
};

/**
 * Vetor 3D em coordenadas de mundo do globo (origem no centro da esfera).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export interface Vec3 {
  /** Eixo X: direita positivo. */
  x: number;
  /** Eixo Y: baixo positivo (coordenadas de tela). */
  y: number;
  /** Eixo Z: saindo da tela em direção ao leitor. */
  z: number;
}

/**
 * Quaternion unitário usado em toda a rotação do globo — evita o gimbal lock
 * dos ângulos de Euler na rotação 360° livre.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export interface Quaternion {
  /** Componente escalar. */
  w: number;
  /** Componente vetorial X. */
  x: number;
  /** Componente vetorial Y. */
  y: number;
  /** Componente vetorial Z. */
  z: number;
}

/**
 * Quaternion identidade `{ w: 1, x: 0, y: 0, z: 0 }` — rotação nula; valor de
 * partida do globo e retorno de fallback da matemática de quaternions.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export const IDENTITY_QUATERNION: Quaternion = { w: 1, x: 0, y: 0, z: 0 };

/**
 * Nó do grafo já posicionado pelo layout, com as métricas de exibição: raio por
 * grau, contagem de conexões e parâmetros do "drift" (oscilação suave do nó).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export interface PositionedGraphNode extends GraphNode {
  /** Coordenada X, em pixels do palco (no globo, antes da projeção). */
  x: number;
  /** Coordenada Y, em pixels do palco. */
  y: number;
  /** Coordenada Z: 0 nos layouts 2D; profundidade no globo. */
  z: number;
  /** Raio do nó em pixels (`computeReferenceNodeRadius`). */
  radius: number;
  /** Grau total no grafo (`inDegree + outDegree`). */
  degree: number;
  /** Arestas que apontam para o nó (quantas vezes ele é referenciado). */
  inDegree: number;
  /** Arestas que saem do nó. */
  outDegree: number;
  /** Slug do hub do mini-globo a que o nó pertence (nele mesmo, se for hub). */
  clusterHubSlug: string;
  /** `true` quando o nó é o centro de um mini-globo. */
  isHub: boolean;
  /** Fase inicial do drift, em radianos (determinística por slug). */
  driftPhase: number;
  /** Amplitude do drift no eixo X, em pixels. */
  driftAmpX: number;
  /** Amplitude do drift no eixo Y, em pixels. */
  driftAmpY: number;
  /** Amplitude do drift no eixo Z, em pixels. */
  driftAmpZ: number;
  /** Velocidade do drift (rad/s). */
  driftSpeed: number;
}

/**
 * Nó projetado do espaço 3D do globo para o palco 2D: posição de tela (`sx`,
 * `sy`), coordenadas rotacionadas (`rx`, `ry`, `rz`), escala de perspectiva e
 * opacidade por profundidade.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export interface ProjectedNode {
  /** Nó posicionado que originou a projeção. */
  node: PositionedGraphNode;
  /** Posição X na tela, em pixels. */
  sx: number;
  /** Posição Y na tela, em pixels. */
  sy: number;
  /** X após a rotação (espaço do globo). */
  rx: number;
  /** Y após a rotação (espaço do globo). */
  ry: number;
  /** Z após a rotação (profundidade; positivo = mais perto do leitor). */
  rz: number;
  /** Fator de perspectiva × zoom aplicado à posição. */
  scale: number;
  /** Opacidade por profundidade (0.34 no fundo → 1.0 na frente). */
  depthOpacity: number;
}

/**
 * Vizinhança de um nó: o outro extremo da aresta, o tipo/sentido do vínculo e o
 * rótulo pt-BR já resolvido para exibição.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export interface NodeConnection {
  /** Nó do outro lado da aresta. */
  node: GraphNode;
  /** Tipo da aresta que liga os dois nós. */
  edgeType: GraphEdgeType;
  /** `outgoing` quando a aresta sai do nó consultado; `incoming` quando chega nele. */
  direction: 'outgoing' | 'incoming';
  /** Rótulo pt-BR do sentido da relação (`EDGE_RELATION_LABELS[edgeType][direction]`). */
  relationLabel: string;
}

/**
 * Critérios de `filterKnowledgeGraph`: todos opcionais e combinados com AND;
 * lista vazia ou ausente não filtra.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export interface GraphFilterOptions {
  /** Categorias principais aceitas (ausente ou vazio = todas). */
  categories?: readonly CategoriaPrincipal[];
  /** Tipos de nó aceitos (ausente ou vazio = todos). */
  types?: readonly GraphNodeType[];
  /** Texto livre, comparado sem acentos e em minúsculas contra título, resumo, categoria, autor e slug. */
  query?: string;
  /** `true` para exibir apenas nós concluídos pelo leitor. */
  onlyCompleted?: boolean;
  /** Slugs concluídos pelo leitor, usados junto com `onlyCompleted`. */
  completedSlugs?: ReadonlySet<string>;
}

const CATEGORY_ORDER: readonly CategoriaPrincipal[] = [
  'materialismo-historico',
  'economia-politica',
  'filosofia-dialetica',
  'historia-movimentos',
  'teoria-critica',
  'questao-nacional-colonial',
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededUnit(seed: string, salt: number): number {
  const h = hashString(`${seed}#${salt}`);
  return (h % 10000) / 10000;
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/* -------------------------------------------------------------------------- */
/*  Matemática 3D de Globo (Quaternions — rotação 360° livre sem gimbal lock) */
/* -------------------------------------------------------------------------- */

/**
 * Normaliza o quaternion para comprimento 1. Vetor degenerado (norma < 1e-8)
 * devolve `IDENTITY_QUATERNION`, evitando `NaN` na rotação.
 *
 * @param q quaternion a normalizar.
 * @returns quaternion unitário equivalente.
 * @example
 * normalizeQuaternion({ w: 2, x: 0, y: 0, z: 0 }); // { w: 1, x: 0, y: 0, z: 0 }
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function normalizeQuaternion(q: Quaternion): Quaternion {
  const len = Math.hypot(q.w, q.x, q.y, q.z);
  if (len < 1e-8) return IDENTITY_QUATERNION;
  return { w: q.w / len, x: q.x / len, y: q.y / len, z: q.z / len };
}

/**
 * Monta o quaternion de uma rotação de `angleRad` em torno do eixo
 * `(ax, ay, az)`. Eixo nulo ou ângulo ~0 devolvem `IDENTITY_QUATERNION`.
 *
 * @param ax componente X do eixo (não precisa ser unitário).
 * @param ay componente Y do eixo.
 * @param az componente Z do eixo.
 * @param angleRad ângulo de rotação em radianos.
 * @returns quaternion unitário da rotação.
 * @example
 * quaternionFromAxisAngle(0, 1, 0, Math.PI / 2); // giro de 90° em torno de Y
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function quaternionFromAxisAngle(
  ax: number,
  ay: number,
  az: number,
  angleRad: number,
): Quaternion {
  const len = Math.hypot(ax, ay, az);
  if (len < 1e-8 || Math.abs(angleRad) < 1e-8) return IDENTITY_QUATERNION;
  const half = angleRad * 0.5;
  const s = Math.sin(half) / len;
  return normalizeQuaternion({
    w: Math.cos(half),
    x: ax * s,
    y: ay * s,
    z: az * s,
  });
}

/**
 * Compõe duas rotações na convenção de Hamilton (`a` aplicado depois de `b`) e
 * normaliza o resultado — encadear centenas de passos não acumula erro.
 *
 * @param a rotação aplicada por último.
 * @param b rotação aplicada primeiro.
 * @returns quaternion unitário da composição.
 * @example
 * multiplyQuaternions(delta, current); // gira `current` por `delta`
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function multiplyQuaternions(a: Quaternion, b: Quaternion): Quaternion {
  return normalizeQuaternion({
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
  });
}

/**
 * Rotaciona um vetor 3D pelo quaternion (`v' = q·v·q⁻¹`) — base da projeção do
 * globo, que gira cada nó pelo quaternion de rotação corrente.
 *
 * @param v vetor a rotacionar (espaço do globo).
 * @param q quaternion unitário da rotação.
 * @returns o vetor rotacionado.
 * @example
 * rotateVectorByQuaternion({ x: 1, y: 0, z: 0 }, quaternionFromAxisAngle(0, 0, 1, Math.PI / 2)).y; // ≈ 1
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function rotateVectorByQuaternion(v: Vec3, q: Quaternion): Vec3 {
  const tx = 2 * (q.y * v.z - q.z * v.y);
  const ty = 2 * (q.z * v.x - q.x * v.z);
  const tz = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

/**
 * Aplica arraste 2D da tela (dx, dy) como rotação esférica 360° de globo.
 * Coordenadas de tela: +X direita, +Y baixo, +Z saindo da tela para o leitor.
 * Arrastar para baixo gira a face frontal do globo para baixo; para direita gira para direita;
 * diagonais giram no eixo perpendicular exato, sem travamento nos polos.
 *
 * Movimento abaixo de 1e-4 px é ignorado (devolve o quaternion atual), o que
 * torna o arraste insensível a micro-jitter do ponteiro.
 *
 * @param current quaternion de rotação corrente do globo.
 * @param dx deslocamento horizontal do ponteiro desde o último evento, em pixels.
 * @param dy deslocamento vertical do ponteiro, em pixels.
 * @param sensitivity radianos por pixel de arraste; padrão `0.0068`.
 * @returns novo quaternion de rotação do globo.
 * @example
 * applyTrackballDrag(IDENTITY_QUATERNION, 0, 50);  // arrasta para baixo
 * applyTrackballDrag(IDENTITY_QUATERNION, 50, 0);  // arrasta para a direita
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function applyTrackballDrag(
  current: Quaternion,
  dx: number,
  dy: number,
  sensitivity = 0.0068,
): Quaternion {
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-4) return current;
  const delta = quaternionFromAxisAngle(-dy, dx, 0, dist * sensitivity);
  return multiplyQuaternions(delta, current);
}

/**
 * Calcula o quaternion que gira o globo para trazer o ponto 3D especificado
 * diretamente para o centro frontal (+Z) da visualização.
 *
 * É o alvo da animação de "focar nó" (a ilha interpola até ele com
 * `slerpQuaternion`). Ponto degenerado devolve `IDENTITY_QUATERNION`; ponto
 * exatamente oposto à frente gira 180° em torno de Y.
 *
 * @param point posição do nó no espaço do globo.
 * @returns quaternion que coloca `point` na frente do leitor.
 * @example
 * slerpQuaternion(current, quaternionToFacePoint(node), t); // anima o foco no nó
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function quaternionToFacePoint(point: Vec3): Quaternion {
  const len = Math.hypot(point.x, point.y, point.z);
  if (len < 1e-6) return IDENTITY_QUATERNION;
  const vx = point.x / len;
  const vy = point.y / len;
  const vz = point.z / len;

  // Vetor alvo: frente do globo (0, 0, 1)
  const dot = vz;
  if (dot > 0.9999) return IDENTITY_QUATERNION;
  if (dot < -0.9999) {
    // 180 graus ao redor do eixo Y
    return { w: 0, x: 0, y: 1, z: 0 };
  }

  // Produto vetorial v x (0, 0, 1) = (vy, -vx, 0)
  const cx = vy;
  const cy = -vx;
  const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
  return quaternionFromAxisAngle(cx, cy, 0, angle);
}

/**
 * Interpola esfericamente entre duas rotações (`t` de 0 = `a` a 1 = `b`),
 * tomando o caminho curto (inverte `b` quando o produto escalar é negativo) e
 * caindo em interpolação linear normalizada quando os quaternions estão quase
 * coincidentes (`dot > 0.9995`).
 *
 * @param a quaternion inicial.
 * @param b quaternion final.
 * @param t progresso da animação (0–1; valores fora da faixa são limitados).
 * @returns quaternion interpolado e normalizado.
 * @example
 * slerpQuaternion(current, target, 0.5); // metade do caminho até a rotação alvo
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function slerpQuaternion(a: Quaternion, b: Quaternion, t: number): Quaternion {
  const clamped = Math.max(0, Math.min(1, t));
  let dot = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z;
  let bx = b.x;
  let by = b.y;
  let bz = b.z;
  let bw = b.w;

  if (dot < 0) {
    dot = -dot;
    bw = -bw;
    bx = -bx;
    by = -by;
    bz = -bz;
  }

  if (dot > 0.9995) {
    return normalizeQuaternion({
      w: a.w + clamped * (bw - a.w),
      x: a.x + clamped * (bx - a.x),
      y: a.y + clamped * (by - a.y),
      z: a.z + clamped * (bz - a.z),
    });
  }

  const theta0 = Math.acos(dot);
  const sinTheta0 = Math.sin(theta0);
  const theta = theta0 * clamped;
  const s0 = Math.cos(theta) - (dot * Math.sin(theta)) / sinTheta0;
  const s1 = Math.sin(theta) / sinTheta0;

  return normalizeQuaternion({
    w: s0 * a.w + s1 * bw,
    x: s0 * a.x + s1 * bx,
    y: s0 * a.y + s1 * by,
    z: s0 * a.z + s1 * bz,
  });
}

/**
 * Projeta um ponto do globo 3D no palco 2D: rotaciona pelo quaternion, aplica
 * perspectiva (`fov / (fov − z)`), escala pelo zoom e calcula a opacidade por
 * profundidade (0.34 no fundo → 1.0 na frente).
 *
 * @param point posição no espaço do globo.
 * @param rotation quaternion de rotação corrente.
 * @param centerX centro do globo na tela, em pixels.
 * @param centerY centro do globo na tela, em pixels.
 * @param zoom fator de zoom (1 = escala nominal).
 * @param globeRadius raio do globo em unidades de mundo; padrão `250`.
 * @param fov distância focal da perspectiva; padrão `920`.
 * @returns posição de tela (`sx`, `sy`), coordenadas rotacionadas (`rx`, `ry`, `rz`), `scale` e `depthOpacity`.
 * @example
 * const p = projectGlobePoint(node, IDENTITY_QUATERNION, cx, cy, 1, radius); // p.sx, p.sy, p.depthOpacity
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function projectGlobePoint(
  point: Vec3,
  rotation: Quaternion,
  centerX: number,
  centerY: number,
  zoom: number,
  globeRadius = 250,
  fov = 920,
): { sx: number; sy: number; rx: number; ry: number; rz: number; scale: number; depthOpacity: number } {
  const r = rotateVectorByQuaternion(point, rotation);
  const clampedZ = Math.min(fov - 140, r.z);
  const perspective = fov / (fov - clampedZ);
  const scale = perspective * zoom;
  const sx = centerX + r.x * scale;
  const sy = centerY + r.y * scale;
  const depthNorm = Math.max(-1, Math.min(1, r.z / Math.max(1, globeRadius)));
  const depthOpacity = 0.34 + ((depthNorm + 1) / 2) * 0.66;

  return { sx, sy, rx: r.x, ry: r.y, rz: r.z, scale, depthOpacity };
}

/* -------------------------------------------------------------------------- */
/*  Resolução de slugs, filtros e extração de vizinhança                      */
/* -------------------------------------------------------------------------- */

/**
 * Resolve uma referência crua (âncora, link ou campo do frontmatter) para o
 * slug real de um nó do grafo, em três degraus: slug exato → alias de
 * `CONCEPT_SLUG_ALIASES` → busca difusa por slug/título sem acentos.
 *
 * @param nodes nós do grafo (fonte dos slugs canônicos).
 * @param rawSlug slug ou texto cru (pode vir com maiúsculas ou espaços nas bordas).
 * @returns o slug do nó encontrado; `null` se nada corresponder.
 * @example
 * resolveGraphSlug(nodes, 'imperialismo-moderno'); // 'imperialismo'
 * resolveGraphSlug(nodes, 'mercadoria');           // 'mercadoria'
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function resolveGraphSlug(
  nodes: readonly GraphNode[],
  rawSlug: string | null | undefined,
): string | null {
  if (!rawSlug) return null;
  const cleaned = rawSlug.trim().toLowerCase();
  if (!cleaned) return null;

  const exact = nodes.find((n) => n.slug === cleaned);
  if (exact) return exact.slug;

  const aliased = CONCEPT_SLUG_ALIASES[cleaned];
  if (aliased && nodes.some((n) => n.slug === aliased)) {
    return aliased;
  }

  const normalizedTarget = normalizeSearch(cleaned.replace(/-/g, ' '));
  const fuzzy = nodes.find(
    (n) =>
      normalizeSearch(n.slug.replace(/-/g, ' ')).includes(normalizedTarget) ||
      normalizeSearch(n.title).includes(normalizedTarget),
  );
  return fuzzy?.slug ?? null;
}

/**
 * Filtra nós e arestas do grafo pelos critérios informados (AND entre eles).
 * Uma aresta só é preservada quando os dois extremos continuam visíveis — o
 * resultado é consistente para redesenhar sem pontas soltas.
 *
 * @param nodes nós de entrada.
 * @param edges arestas de entrada.
 * @param options critérios de filtro (vazio = grafo inteiro).
 * @returns `{ nodes, edges }` filtrados.
 * @example
 * filterKnowledgeGraph(nodes, edges, { query: 'salario' }).nodes.length;
 * filterKnowledgeGraph(nodes, edges, { categories: ['economia-politica'], onlyCompleted: true, completedSlugs }).nodes;
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function filterKnowledgeGraph(
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  options: GraphFilterOptions,
): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const categorySet =
    options.categories && options.categories.length > 0 ? new Set(options.categories) : null;
  const typeSet = options.types && options.types.length > 0 ? new Set(options.types) : null;
  const normalizedQuery = options.query ? normalizeSearch(options.query) : '';
  const completedSet = options.completedSlugs ?? new Set<string>();

  const filteredNodes = nodes.filter((node) => {
    if (categorySet && !categorySet.has(node.category)) return false;
    if (typeSet && !typeSet.has(node.type)) return false;
    if (options.onlyCompleted && !completedSet.has(node.slug)) return false;
    if (normalizedQuery) {
      const hay = normalizeSearch(
        `${node.title} ${node.summary} ${node.categoryTitle} ${node.author ?? ''} ${node.slug.replace(/-/g, ' ')}`,
      );
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  });

  const visibleSlugs = new Set(filteredNodes.map((n) => n.slug));
  const filteredEdges = edges.filter(
    (edge) => visibleSlugs.has(edge.source) && visibleSlugs.has(edge.target),
  );

  return { nodes: filteredNodes, edges: filteredEdges };
}

/**
 * Lista as conexões diretas de um nó (arestas de saída e de entrada), já com o
 * rótulo pt-BR do sentido e ordenadas por prioridade do tipo de relação
 * (pré-requisito → próximo tópico → etapa de trilha → conceito-chave →
 * relacionado) e depois por título pt-BR. Laços (`source === target`) e
 * duplicatas do mesmo tipo/extremo são descartados.
 *
 * @param nodes nós do grafo.
 * @param edges arestas do grafo.
 * @param slug slug do nó consultado.
 * @returns conexões ordenadas; `[]` quando o nó não tem arestas.
 * @example
 * getNodeConnections(nodes, edges, 'o-capital-a-mercadoria')[0]?.relationLabel; // 'Pré-requisito recomendado'
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function getNodeConnections(
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  slug: string,
): NodeConnection[] {
  const nodeBySlug = new Map(nodes.map((n) => [n.slug, n]));
  const result: NodeConnection[] = [];
  const seen = new Set<string>();

  for (const edge of edges) {
    if (edge.source === slug && edge.target !== slug) {
      const other = nodeBySlug.get(edge.target);
      const key = `out:${edge.type}:${edge.target}`;
      if (other && !seen.has(key)) {
        seen.add(key);
        result.push({
          node: other,
          edgeType: edge.type,
          direction: 'outgoing',
          relationLabel: EDGE_RELATION_LABELS[edge.type].outgoing,
        });
      }
    } else if (edge.target === slug && edge.source !== slug) {
      const other = nodeBySlug.get(edge.source);
      const key = `in:${edge.type}:${edge.source}`;
      if (other && !seen.has(key)) {
        seen.add(key);
        result.push({
          node: other,
          edgeType: edge.type,
          direction: 'incoming',
          relationLabel: EDGE_RELATION_LABELS[edge.type].incoming,
        });
      }
    }
  }

  const priority: Record<GraphEdgeType, number> = {
    pre_requisito: 1,
    proximo_topico: 2,
    etapa_trilha: 3,
    conceito_chave: 4,
    relacionado: 5,
  };

  result.sort(
    (a, b) =>
      priority[a.edgeType] - priority[b.edgeType] ||
      a.node.title.localeCompare(b.node.title, 'pt-BR'),
  );

  return result;
}

/**
 * Extrai o subgrafo local de um nó — o centro, seus vizinhos diretos e apenas
 * as arestas que tocam o centro. É o recorte desenhado pelo `LocalKnowledgeGraph`
 * na folha de leitura.
 *
 * @param nodes nós do grafo completo.
 * @param edges arestas do grafo completo.
 * @param centerSlug slug do nó central.
 * @returns centro, nós, arestas e conexões; todos vazios quando o slug não existe.
 * @example
 * const { center, nodes, edges } = extractLocalSubgraph(allNodes, allEdges, 'o-capital-a-mercadoria');
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function extractLocalSubgraph(
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  centerSlug: string,
): {
  center: GraphNode | null;
  nodes: GraphNode[];
  edges: GraphEdge[];
  connections: NodeConnection[];
} {
  const center = nodes.find((n) => n.slug === centerSlug) ?? null;
  if (!center) {
    return { center: null, nodes: [], edges: [], connections: [] };
  }

  const connections = getNodeConnections(nodes, edges, centerSlug);
  const subNodesMap = new Map<string, GraphNode>([[center.slug, center]]);
  for (const conn of connections) {
    subNodesMap.set(conn.node.slug, conn.node);
  }

  const subSlugs = new Set(subNodesMap.keys());
  const subEdges = edges.filter(
    (e) =>
      subSlugs.has(e.source) &&
      subSlugs.has(e.target) &&
      (e.source === centerSlug || e.target === centerSlug),
  );

  return {
    center,
    nodes: [...subNodesMap.values()],
    edges: subEdges,
    connections,
  };
}

/* -------------------------------------------------------------------------- */
/*  Dimensionamento por referências & Layout 3D em Globo com Mini-Globos      */
/* -------------------------------------------------------------------------- */

/**
 * Calcula o raio do nó proporcionalmente ao quanto ele é referenciado no acervo
 * (dando maior peso às referências recebidas / backlinks e somando conexões totais).
 *
 * Fórmula: `4.6 + (1.45·in + 0.42·out)^0.64 · 2.45`, limitada à faixa
 * [4.6, 22] px e arredondada a 1 casa decimal.
 *
 * @param inDegree quantidade de referências recebidas (arestas de entrada).
 * @param outDegree quantidade de referências feitas (arestas de saída).
 * @returns raio em pixels, entre 4.6 e 22.
 * @example
 * computeReferenceNodeRadius(10, 2); // maior que computeReferenceNodeRadius(2, 2)
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function computeReferenceNodeRadius(inDegree: number, outDegree: number): number {
  const weighted = inDegree * 1.45 + outDegree * 0.42;
  const radius = 4.6 + Math.pow(Math.max(0, weighted), 0.64) * 2.45;
  return Math.round(Math.min(22, Math.max(4.6, radius)) * 10) / 10;
}

function fibonacciSpherePoint(index: number, total: number, radius: number, phaseOffset = 0): Vec3 {
  if (total <= 1) return { x: 0, y: 0, z: radius };
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const yNorm = 1 - ((index + 0.5) / total) * 2;
  const ringR = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
  const theta = goldenAngle * index + phaseOffset;
  return {
    x: Math.cos(theta) * ringR * radius,
    y: yNorm * radius,
    z: Math.sin(theta) * ringR * radius,
  };
}

/**
 * Gera layout esférico 3D (Globo com "mini-globos" internos ao redor dos hubs mais referenciados).
 * Coordenadas (x, y, z) centradas na origem (0, 0, 0) dentro de uma esfera de raio `globeRadius`.
 *
 * Pipeline determinístico: escolhe até 2 hubs por categoria (os mais
 * referenciados; 1 quando a categoria tem menos de 8 nós), distribui os
 * satélites em mini-globos ao redor do hub conectado de maior peso, relaxa o
 * sistema com repulsão/gravidade por 92 iterações e normaliza a nuvem para
 * `0.94 × globeRadius`. O mesmo acervo devolve sempre as mesmas posições.
 *
 * @param nodes nós do grafo.
 * @param edges arestas do grafo (laços e pontas fora de `nodes` são ignorados).
 * @param globeRadius raio da esfera em unidades de mundo; padrão `252`.
 * @returns nós posicionados com grau, hub do cluster e parâmetros de drift; `[]` sem nós.
 * @example
 * const globe = computeGlobeGraphLayout(nodes, edges, 250);
 * const again  = computeGlobeGraphLayout(nodes, edges, 250); // mesmas posições
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function computeGlobeGraphLayout(
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  globeRadius = 252,
): PositionedGraphNode[] {
  if (nodes.length === 0) return [];

  const inDegreeMap = new Map<string, number>();
  const outDegreeMap = new Map<string, number>();
  const adjacency = new Map<string, Set<string>>();

  for (const n of nodes) {
    inDegreeMap.set(n.slug, 0);
    outDegreeMap.set(n.slug, 0);
    adjacency.set(n.slug, new Set());
  }

  for (const e of edges) {
    if (e.source === e.target) continue;
    if (!inDegreeMap.has(e.source) || !inDegreeMap.has(e.target)) continue;
    outDegreeMap.set(e.source, (outDegreeMap.get(e.source) ?? 0) + 1);
    inDegreeMap.set(e.target, (inDegreeMap.get(e.target) ?? 0) + 1);
    adjacency.get(e.source)?.add(e.target);
    adjacency.get(e.target)?.add(e.source);
  }

  const scoreOf = (slug: string) =>
    (inDegreeMap.get(slug) ?? 0) * 1.5 + (outDegreeMap.get(slug) ?? 0) * 0.5;

  // 1. Seleciona os centros dos "mini-globos" (até 2 hubs mais referenciados por categoria)
  const hubSlugs: string[] = [];
  const hubSet = new Set<string>();

  for (const cat of CATEGORY_ORDER) {
    const inCat = nodes
      .filter((n) => n.category === cat)
      .sort((a, b) => scoreOf(b.slug) - scoreOf(a.slug) || a.slug.localeCompare(b.slug, 'pt-BR'));
    const pickCount = inCat.length >= 8 ? 2 : inCat.length > 0 ? 1 : 0;
    for (let i = 0; i < pickCount; i += 1) {
      const candidate = inCat[i];
      if (candidate && !hubSet.has(candidate.slug)) {
        hubSet.add(candidate.slug);
        hubSlugs.push(candidate.slug);
      }
    }
  }

  // Fallback se algum nó pertence a uma categoria fora da lista padrão
  if (hubSlugs.length === 0 && nodes[0]) {
    hubSlugs.push(nodes[0].slug);
    hubSet.add(nodes[0].slug);
  }

  // 2. Associa cada nó satélite ao hub conectado de maior peso (ou ao hub da própria categoria)
  const categoryFallbackHub = new Map<CategoriaPrincipal, string>();
  for (const hubSlug of hubSlugs) {
    const node = nodes.find((n) => n.slug === hubSlug);
    if (node && !categoryFallbackHub.has(node.category)) {
      categoryFallbackHub.set(node.category, hubSlug);
    }
  }

  const nodeToHub = new Map<string, string>();
  const satellitesByHub = new Map<string, GraphNode[]>();
  for (const h of hubSlugs) satellitesByHub.set(h, []);

  for (const node of nodes) {
    if (hubSet.has(node.slug)) {
      nodeToHub.set(node.slug, node.slug);
      continue;
    }

    const neighbors = [...(adjacency.get(node.slug) ?? [])];
    const connectedHubs = neighbors
      .filter((slug) => hubSet.has(slug))
      .sort((a, b) => scoreOf(b) - scoreOf(a) || a.localeCompare(b, 'pt-BR'));

    const chosenHub =
      connectedHubs[0] ?? categoryFallbackHub.get(node.category) ?? hubSlugs[0];

    nodeToHub.set(node.slug, chosenHub);
    satellitesByHub.get(chosenHub)?.push(node);
  }

  // 3. Posiciona os hubs em uma esfera Fibonacci 3D (formando o macro-globo)
  const hubPosition = new Map<string, Vec3>();
  const hubShellRadius = globeRadius * 0.56;
  hubSlugs.forEach((slug, idx) => {
    const radialJitter = 0.84 + seededUnit(slug, 11) * 0.3;
    const pt = fibonacciSpherePoint(idx, hubSlugs.length, hubShellRadius * radialJitter, 0.4);
    hubPosition.set(slug, pt);
  });

  // 4. Posiciona os satélites em "mini-globos" 3D ao redor de cada hub (efeito dente-de-leão)
  interface SimBody {
    node: GraphNode;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    anchor: Vec3;
    radius: number;
    inDegree: number;
    outDegree: number;
    degree: number;
    clusterHubSlug: string;
    isHub: boolean;
  }

  const bodies: SimBody[] = [];

  for (const node of nodes) {
    const inDeg = inDegreeMap.get(node.slug) ?? 0;
    const outDeg = outDegreeMap.get(node.slug) ?? 0;
    const deg = inDeg + outDeg;
    const radius = computeReferenceNodeRadius(inDeg, outDeg);
    const hubSlug = nodeToHub.get(node.slug) ?? hubSlugs[0];
    const isHub = hubSet.has(node.slug);
    const hubCenter = hubPosition.get(hubSlug) ?? { x: 0, y: 0, z: 0 };

    let initial: Vec3;
    if (isHub) {
      initial = { ...hubCenter };
    } else {
      const siblings = satellitesByHub.get(hubSlug) ?? [];
      const siblingIdx = Math.max(
        0,
        siblings.findIndex((s) => s.slug === node.slug),
      );
      const miniRadius = 46 + Math.min(36, Math.sqrt(siblings.length) * 11) + seededUnit(node.slug, 21) * 14;
      const offset = fibonacciSpherePoint(
        siblingIdx,
        Math.max(1, siblings.length),
        miniRadius,
        seededUnit(hubSlug, 31) * Math.PI * 2,
      );
      initial = {
        x: hubCenter.x + offset.x,
        y: hubCenter.y + offset.y,
        z: hubCenter.z + offset.z,
      };
    }

    bodies.push({
      node,
      x: initial.x,
      y: initial.y,
      z: initial.z,
      vx: 0,
      vy: 0,
      vz: 0,
      anchor: initial,
      radius,
      inDegree: inDeg,
      outDegree: outDeg,
      degree: deg,
      clusterHubSlug: hubSlug,
      isHub,
    });
  }

  const indexBySlug = new Map(bodies.map((b, idx) => [b.node.slug, idx]));
  const edgeLinks: Array<{ a: number; b: number; sameCluster: boolean }> = [];
  for (const edge of edges) {
    const a = indexBySlug.get(edge.source);
    const b = indexBySlug.get(edge.target);
    if (a !== undefined && b !== undefined && a !== b) {
      edgeLinks.push({
        a,
        b,
        sameCluster: bodies[a].clusterHubSlug === bodies[b].clusterHubSlug,
      });
    }
  }

  // 5. Relaxação force-directed 3D preservando os mini-globos internos e a silhueta esférica
  const iterations = 92;
  const repulsionK = 2600;

  for (let iter = 0; iter < iterations; iter += 1) {
    const cooling = 1 - iter / (iterations * 1.15);

    // Repulsão 3D entre todos os pares
    for (let i = 0; i < bodies.length; i += 1) {
      for (let j = i + 1; j < bodies.length; j += 1) {
        const a = bodies[i];
        const b = bodies[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dz = b.z - a.z;
        let distSq = dx * dx + dy * dy + dz * dz;
        if (distSq < 1) {
          dx = (seededUnit(a.node.slug, iter + 3) - 0.5) * 3;
          dy = (seededUnit(b.node.slug, iter + 5) - 0.5) * 3;
          dz = (seededUnit(a.node.slug, iter + 9) - 0.5) * 3;
          distSq = dx * dx + dy * dy + dz * dz + 1;
        }
        const dist = Math.sqrt(distSq);
        const minDist = a.radius + b.radius + (a.clusterHubSlug === b.clusterHubSlug ? 16 : 28);
        let force = repulsionK / distSq;
        if (dist < minDist) {
          force += (minDist - dist) * 0.34;
        }
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        const fz = (dz / dist) * force;
        a.vx -= fx;
        a.vy -= fy;
        a.vz -= fz;
        b.vx += fx;
        b.vy += fy;
        b.vz += fz;
      }
    }

    // Molas 3D nas arestas (curtas dentro do mini-globo, longas entre mini-globos)
    for (const link of edgeLinks) {
      const a = bodies[link.a];
      const b = bodies[link.b];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy + dz * dz));
      const ideal = link.sameCluster ? 64 : 152;
      const stiffness = link.sameCluster ? 0.022 : 0.007;
      const spring = (dist - ideal) * stiffness;
      const fx = (dx / dist) * spring;
      const fy = (dy / dist) * spring;
      const fz = (dz / dist) * spring;
      a.vx += fx;
      a.vy += fy;
      a.vz += fz;
      b.vx -= fx;
      b.vy -= fy;
      b.vz -= fz;
    }

    // Atração suave à âncora do mini-globo + contenção esférica do macro-globo
    for (const b of bodies) {
      const anchorPull = b.isHub ? 0.032 : 0.018;
      b.vx += (b.anchor.x - b.x) * anchorPull;
      b.vy += (b.anchor.y - b.y) * anchorPull;
      b.vz += (b.anchor.z - b.z) * anchorPull;

      const distFromOrigin = Math.hypot(b.x, b.y, b.z);
      const maxR = globeRadius * 0.96;
      if (distFromOrigin > maxR) {
        const pull = (distFromOrigin - maxR) * 0.12;
        b.vx -= (b.x / distFromOrigin) * pull;
        b.vy -= (b.y / distFromOrigin) * pull;
        b.vz -= (b.z / distFromOrigin) * pull;
      }

      const maxStep = 12 * cooling;
      const speed = Math.hypot(b.vx, b.vy, b.vz);
      if (speed > maxStep && speed > 0) {
        b.vx = (b.vx / speed) * maxStep;
        b.vy = (b.vy / speed) * maxStep;
        b.vz = (b.vz / speed) * maxStep;
      }

      b.x += b.vx;
      b.y += b.vy;
      b.z += b.vz;
      b.vx *= 0.6;
      b.vy *= 0.6;
      b.vz *= 0.6;
    }
  }

  // Normaliza suavemente para ocupar exatamente o raio desejado do globo centrado em (0, 0, 0)
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const b of bodies) {
    cx += b.x;
    cy += b.y;
    cz += b.z;
  }
  cx /= bodies.length;
  cy /= bodies.length;
  cz /= bodies.length;

  let maxDist = 1;
  for (const b of bodies) {
    const d = Math.hypot(b.x - cx, b.y - cy, b.z - cz);
    if (d > maxDist) maxDist = d;
  }

  const normScale = (globeRadius * 0.94) / maxDist;

  return bodies.map((b) => ({
    ...b.node,
    x: Math.round((b.x - cx) * normScale * 10) / 10,
    y: Math.round((b.y - cy) * normScale * 10) / 10,
    z: Math.round((b.z - cz) * normScale * 10) / 10,
    radius: b.radius,
    degree: b.degree,
    inDegree: b.inDegree,
    outDegree: b.outDegree,
    clusterHubSlug: b.clusterHubSlug,
    isHub: b.isHub,
    driftPhase: seededUnit(b.node.slug, 101) * Math.PI * 2,
    driftAmpX: 5.5 + seededUnit(b.node.slug, 102) * 5.2,
    driftAmpY: 5.5 + seededUnit(b.node.slug, 103) * 5.2,
    driftAmpZ: 5.0 + seededUnit(b.node.slug, 104) * 5.0,
    driftSpeed: 0.72 + seededUnit(b.node.slug, 105) * 0.55,
  }));
}

/**
 * Helper 2D compatível (projeta o globo 3D no canvas especificado em orientação frontal).
 *
 * Calcula o globo com raio `0,39 × min(width, height)` e devolve `x`/`y` já
 * projetados no centro do palco, sem rotação aplicada.
 *
 * @param nodes nós do grafo.
 * @param edges arestas do grafo.
 * @param width largura do palco, em pixels; padrão `1120`.
 * @param height altura do palco, em pixels; padrão `660`.
 * @returns nós com `x`/`y` em pixels do palco.
 * @example
 * computeGlobalGraphLayout(nodes, edges, 1120, 660);
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function computeGlobalGraphLayout(
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  width = 1120,
  height = 660,
): PositionedGraphNode[] {
  const radius = Math.min(width, height) * 0.39;
  const globe = computeGlobeGraphLayout(nodes, edges, radius);
  const cx = width / 2;
  const cy = height / 2;
  return globe.map((node) => {
    const p = projectGlobePoint(node, IDENTITY_QUATERNION, cx, cy, 1, radius);
    return {
      ...node,
      x: Math.round(p.sx * 10) / 10,
      y: Math.round(p.sy * 10) / 10,
    };
  });
}

/**
 * Layout radial 2D do grafo local: o nó central no meio e os vizinhos em dois
 * anéis (até 9 no anel interno, o restante no externo), ordenados por categoria
 * e título. O raio dos vizinhos vem de `computeReferenceNodeRadius` (teto 14,5).
 *
 * @param center nó central (o conteúdo aberto).
 * @param neighbors vizinhos diretos (`extractLocalSubgraph(...).connections`).
 * @param width largura do palco, em pixels; padrão `680`.
 * @param height altura do palco, em pixels; padrão `340`.
 * @param allEdges arestas do grafo completo, usadas para derivar in/out degree; padrão `[]`.
 * @returns o centro + os vizinhos posicionados (`z` = 0).
 * @example
 * computeLocalGraphLayout(center, neighbors, 680, 340, allEdges);
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function computeLocalGraphLayout(
  center: GraphNode,
  neighbors: readonly GraphNode[],
  width = 680,
  height = 340,
  allEdges: readonly GraphEdge[] = [],
): PositionedGraphNode[] {
  const cx = width / 2;
  const cy = height / 2;

  const inCount = new Map<string, number>();
  const outCount = new Map<string, number>();
  for (const e of allEdges) {
    outCount.set(e.source, (outCount.get(e.source) ?? 0) + 1);
    inCount.set(e.target, (inCount.get(e.target) ?? 0) + 1);
  }

  const centerIn = inCount.get(center.slug) ?? neighbors.length;
  const centerOut = outCount.get(center.slug) ?? 0;

  const positioned: PositionedGraphNode[] = [
    {
      ...center,
      x: cx,
      y: cy,
      z: 0,
      radius: Math.max(15, computeReferenceNodeRadius(centerIn, centerOut)),
      degree: neighbors.length,
      inDegree: centerIn,
      outDegree: centerOut,
      clusterHubSlug: center.slug,
      isHub: true,
      driftPhase: 0,
      driftAmpX: 0,
      driftAmpY: 0,
      driftAmpZ: 0,
      driftSpeed: 0,
    },
  ];

  const sortedNeighbors = [...neighbors].sort(
    (a, b) =>
      a.category.localeCompare(b.category, 'pt-BR') || a.title.localeCompare(b.title, 'pt-BR'),
  );

  const innerCount = Math.min(sortedNeighbors.length, 9);
  const outerCount = Math.max(0, sortedNeighbors.length - innerCount);

  sortedNeighbors.forEach((neighbor, idx) => {
    const isInner = idx < innerCount;
    const ringIndex = isInner ? idx : idx - innerCount;
    const ringTotal = isInner ? innerCount : outerCount;
    const angleOffset = isInner ? -Math.PI / 2 : -Math.PI / 2 + Math.PI / Math.max(ringTotal, 1);
    const angle = angleOffset + (ringIndex / Math.max(ringTotal, 1)) * Math.PI * 2;
    const rx = isInner ? width * 0.31 : width * 0.42;
    const ry = isInner ? height * 0.33 : height * 0.41;
    const nIn = inCount.get(neighbor.slug) ?? 1;
    const nOut = outCount.get(neighbor.slug) ?? 1;

    positioned.push({
      ...neighbor,
      x: Math.round((cx + Math.cos(angle) * rx) * 10) / 10,
      y: Math.round((cy + Math.sin(angle) * ry) * 10) / 10,
      z: 0,
      radius: Math.min(14.5, computeReferenceNodeRadius(nIn, nOut)),
      degree: nIn + nOut,
      inDegree: nIn,
      outDegree: nOut,
      clusterHubSlug: center.slug,
      isHub: false,
      driftPhase: seededUnit(neighbor.slug, 201) * Math.PI * 2,
      driftAmpX: 3.5,
      driftAmpY: 3.5,
      driftAmpZ: 0,
      driftSpeed: 0.85,
    });
  });

  return positioned;
}

/**
 * Nó do diagrama por categoria (Home): o nó posicionado mais o rótulo curto e a
 * decisão de visibilidade do rótulo em repouso.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export interface CategoryGraphNode extends PositionedGraphNode {
  /** Rótulo curto editorial exibido diretamente sobre o diagrama. */
  displayLabel: string;
  /** Número de conexões distintas dentro da categoria. */
  localDegree: number;
  /** Se o rótulo deve ser exibido em repouso sem colidir com rótulos vizinhos. */
  showLabelByDefault: boolean;
}

/**
 * Aresta do subgrafo de categoria, já sem duplicatas: um par não-direcionado
 * preserva a primeira relação encontrada.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export interface CategoryGraphEdge {
  /** Identificador do par (`slugA::slugB`, slugs em ordem alfabética). */
  id: string;
  /** Slug do nó de origem (a entry que declara o vínculo). */
  source: string;
  /** Slug do nó de destino referenciado. */
  target: string;
  /** Tipo da relação preservada do par. */
  type: GraphEdgeType;
}

/**
 * Recorte de uma categoria principal: os nós da categoria e as arestas internas
 * deduplicadas por par, prontos para `computeCategoryGraphLayout`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export interface CategorySubgraph {
  /** Nós pertencentes à categoria. */
  nodes: GraphNode[];
  /** Arestas com os dois extremos dentro da categoria, sem pares repetidos. */
  edges: CategoryGraphEdge[];
}

const NODE_TYPE_PRIORITY: Record<GraphNodeType, number> = {
  glossario: 3,
  texto: 3,
  analise: 2,
  trilha: 1,
  timeline: 1,
};

/**
 * Extrai os nós reais pertencentes a uma categoria e deduplica as arestas internas
 * (pares não-direcionados) preservando o tipo de relação principal.
 *
 * Laços e arestas que saem da categoria são descartados.
 *
 * @param allNodes nós do grafo completo.
 * @param allEdges arestas do grafo completo.
 * @param category categoria principal a recortar.
 * @returns `{ nodes, edges }` da categoria.
 * @example
 * const sub = extractCategorySubgraph(allNodes, allEdges, 'economia-politica');
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function extractCategorySubgraph(
  allNodes: readonly GraphNode[],
  allEdges: readonly GraphEdge[],
  category: CategoriaPrincipal,
): CategorySubgraph {
  const nodes = allNodes.filter((n) => n.category === category);
  const slugSet = new Set(nodes.map((n) => n.slug));
  const seenPairs = new Set<string>();
  const edges: CategoryGraphEdge[] = [];

  for (const edge of allEdges) {
    if (edge.source === edge.target) continue;
    if (!slugSet.has(edge.source) || !slugSet.has(edge.target)) continue;
    const pairKey =
      edge.source < edge.target
        ? `${edge.source}::${edge.target}`
        : `${edge.target}::${edge.source}`;
    if (seenPairs.has(pairKey)) continue;
    seenPairs.add(pairKey);
    edges.push({
      id: pairKey,
      source: edge.source,
      target: edge.target,
      type: edge.type,
    });
  }

  return { nodes, edges };
}

/**
 * Layout 2D determinístico force-directed anisotrópico pensado para o painel amplo
 * da página inicial (~3:1): posiciona hubs mais referenciados na faixa central,
 * espalha vizinhos sem sobreposição de caixas de texto e calcula visibilidade
 * padrão de rótulos sem colisões.
 *
 * São 130 iterações de relaxação (repulsão anisotrópica, molas nas arestas e
 * gravidade para o centro), seguidas de normalização da nuvem, 24 passadas de
 * descolisão e uma seleção gulosa de rótulos: quem tem mais conexões e tipo de
 * maior prioridade escolhe primeiro, e quem colide fica com
 * `showLabelByDefault: false`.
 *
 * @param categoryNodes nós da categoria (ver `extractCategorySubgraph`).
 * @param categoryEdges arestas internas da categoria (idem).
 * @param allEdges arestas do grafo completo, usadas para o grau global; padrão `[]`.
 * @param width largura do palco, em pixels; padrão `760`.
 * @param height altura do palco, em pixels; padrão `250`.
 * @returns nós posicionados com `displayLabel`, `localDegree` e `showLabelByDefault`; `[]` sem nós.
 * @example
 * const layout = computeCategoryGraphLayout(sub.nodes, sub.edges, allEdges, 760, 250);
 * @see docs/ARQUITETURA_CODIGO.md §2.9 — Grafo
 */
export function computeCategoryGraphLayout(
  categoryNodes: readonly GraphNode[],
  categoryEdges: readonly CategoryGraphEdge[],
  allEdges: readonly GraphEdge[] = [],
  width = 760,
  height = 250,
): CategoryGraphNode[] {
  if (categoryNodes.length === 0) return [];

  const inCount = new Map<string, number>();
  const outCount = new Map<string, number>();
  const degreeSource = allEdges.length > 0 ? allEdges : categoryEdges;
  for (const e of degreeSource) {
    if (e.source === e.target) continue;
    outCount.set(e.source, (outCount.get(e.source) ?? 0) + 1);
    inCount.set(e.target, (inCount.get(e.target) ?? 0) + 1);
  }

  const localDeg = new Map<string, number>();
  for (const n of categoryNodes) localDeg.set(n.slug, 0);
  for (const e of categoryEdges) {
    localDeg.set(e.source, (localDeg.get(e.source) ?? 0) + 1);
    localDeg.set(e.target, (localDeg.get(e.target) ?? 0) + 1);
  }

  const sorted = [...categoryNodes].sort((a, b) => {
    const scoreA =
      (inCount.get(a.slug) ?? 0) * 2 +
      (outCount.get(a.slug) ?? 0) +
      (localDeg.get(a.slug) ?? 0) * 1.5;
    const scoreB =
      (inCount.get(b.slug) ?? 0) * 2 +
      (outCount.get(b.slug) ?? 0) +
      (localDeg.get(b.slug) ?? 0) * 1.5;
    return scoreB - scoreA || a.slug.localeCompare(b.slug, 'pt-BR');
  });

  const padX = 72;
  const padTop = 26;
  const padBottom = 36;
  const cx = width / 2;
  const cy = (padTop + (height - padBottom)) / 2;
  const usableW = Math.max(120, width - padX * 2);
  const usableH = Math.max(90, height - padTop - padBottom);
  const denseScale = sorted.length > 14 ? 0.88 : 1;

  interface Body2D {
    node: GraphNode;
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    inDegree: number;
    outDegree: number;
    localDegree: number;
    isHub: boolean;
  }

  const bodies: Body2D[] = sorted.map((node, index) => {
    const nIn = inCount.get(node.slug) ?? 0;
    const nOut = outCount.get(node.slug) ?? 0;
    const nLocal = localDeg.get(node.slug) ?? 0;
    const baseR = computeReferenceNodeRadius(nIn, nOut) * denseScale;
    const radius = Math.round(Math.max(6.2, Math.min(13.5, baseR)) * 10) / 10;

    let x: number;
    let y: number;
    if (sorted.length <= 5) {
      // Cadeia orgânica escalonada para subgrafos pequenos (ex.: fallback)
      const frac = sorted.length === 1 ? 0.5 : index / (sorted.length - 1);
      x = padX + frac * usableW;
      y = cy + (index % 2 === 0 ? -1 : 1) * (usableH * 0.22);
    } else if (index === 0) {
      x = cx + (seededUnit(node.slug, 1) - 0.5) * 36;
      y = cy + (seededUnit(node.slug, 2) - 0.5) * 22;
    } else {
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      const angle = index * goldenAngle + seededUnit(node.slug, 3) * 0.45;
      const ring = Math.sqrt(index / sorted.length);
      x = cx + Math.cos(angle) * (usableW * 0.46) * (0.36 + 0.64 * ring);
      y = cy + Math.sin(angle) * (usableH * 0.46) * (0.36 + 0.64 * ring);
    }

    return {
      node,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      inDegree: nIn,
      outDegree: nOut,
      localDegree: nLocal,
      isHub: index < Math.min(3, sorted.length),
    };
  });

  const indexBySlug = new Map(bodies.map((b, i) => [b.node.slug, i]));
  const links: Array<{ a: number; b: number }> = [];
  for (const edge of categoryEdges) {
    const a = indexBySlug.get(edge.source);
    const b = indexBySlug.get(edge.target);
    if (a !== undefined && b !== undefined && a !== b) {
      links.push({ a, b });
    }
  }

  // Relaxamento force-directed 2D anisotrópico (preserva espaçamento horizontal para rótulos)
  const iterations = 130;
  const idealSpacingX = sorted.length > 14 ? 98 : 118;
  const idealSpacingY = sorted.length > 14 ? 46 : 54;

  for (let iter = 0; iter < iterations; iter += 1) {
    const cooling = 1 - iter / (iterations * 1.15);

    for (let i = 0; i < bodies.length; i += 1) {
      for (let j = i + 1; j < bodies.length; j += 1) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        // Normaliza pela proporção horizontal/vertical desejada para evitar colisões de texto
        let nx = dx / idealSpacingX;
        let ny = dy / idealSpacingY;
        let nDistSq = nx * nx + ny * ny;
        if (nDistSq < 0.01) {
          nx = (seededUnit(a.node.slug, iter + 11) - 0.5) * 0.2;
          ny = (seededUnit(b.node.slug, iter + 17) - 0.5) * 0.2;
          nDistSq = nx * nx + ny * ny + 0.01;
        }
        const nDist = Math.sqrt(nDistSq);
        const rep = 0.55 / nDistSq + (nDist < 1 ? (1 - nDist) * 1.45 : 0);
        const fx = (nx / nDist) * rep * (idealSpacingX * 0.12);
        const fy = (ny / nDist) * rep * (idealSpacingY * 0.14);
        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;
      }
    }

    // Molas suaves nas arestas reais
    for (const link of links) {
      const a = bodies[link.a];
      const b = bodies[link.b];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const ideal = sorted.length > 14 ? 128 : 148;
      const spring = (dist - ideal) * 0.014;
      const fx = (dx / dist) * spring;
      const fy = (dy / dist) * spring;
      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    }

    // Gravidade elíptica suave mantendo o grafo centrado e bem distribuído na caixa
    for (const b of bodies) {
      const pullX = b.isHub ? 0.018 : 0.008;
      const pullY = b.isHub ? 0.022 : 0.012;
      b.vx += (cx - b.x) * pullX;
      b.vy += (cy - b.y) * pullY;

      const maxStep = 10 * cooling;
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > maxStep && speed > 0) {
        b.vx = (b.vx / speed) * maxStep;
        b.vy = (b.vy / speed) * maxStep;
      }

      b.x = Math.max(padX, Math.min(width - padX, b.x + b.vx));
      b.y = Math.max(padTop, Math.min(height - padBottom, b.y + b.vy));
      b.vx *= 0.55;
      b.vy *= 0.55;
    }
  }

  // Normaliza suavemente a nuvem resultante para aproveitar bem o palco retangular
  if (bodies.length >= 3) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const b of bodies) {
      if (b.x < minX) minX = b.x;
      if (b.x > maxX) maxX = b.x;
      if (b.y < minY) minY = b.y;
      if (b.y > maxY) maxY = b.y;
    }
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    const targetSpanX = usableW * 0.94;
    const targetSpanY = usableH * 0.92;
    const curCx = (minX + maxX) / 2;
    const curCy = (minY + maxY) / 2;
    const scaleX = Math.min(1.45, targetSpanX / spanX);
    const scaleY = Math.min(1.35, targetSpanY / spanY);

    for (const b of bodies) {
      b.x = Math.max(padX, Math.min(width - padX, cx + (b.x - curCx) * scaleX));
      b.y = Math.max(padTop, Math.min(height - padBottom, cy + (b.y - curCy) * scaleY));
    }
  }

  // Passada final de descolisão de caixas de rótulos (mantém distância limpa)
  for (let pass = 0; pass < 24; pass += 1) {
    for (let i = 0; i < bodies.length; i += 1) {
      for (let j = i + 1; j < bodies.length; j += 1) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minW = 86;
        const minH = 30;
        if (Math.abs(dx) < minW && Math.abs(dy) < minH) {
          const pushX = dx === 0 ? (i % 2 === 0 ? -4 : 4) : Math.sign(dx) * ((minW - Math.abs(dx)) * 0.16);
          const pushY = dy === 0 ? (i % 2 === 0 ? -3 : 3) : Math.sign(dy) * ((minH - Math.abs(dy)) * 0.24);
          a.x = Math.max(padX, Math.min(width - padX, a.x - pushX));
          b.x = Math.max(padX, Math.min(width - padX, b.x + pushX));
          a.y = Math.max(padTop, Math.min(height - padBottom, a.y - pushY));
          b.y = Math.max(padTop, Math.min(height - padBottom, b.y + pushY));
        }
      }
    }
  }

  // Seleção gulosa de rótulos visíveis em repouso (zero sobreposição de texto)
  const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const labelVisible = new Set<string>();
  const labelPriority = [...bodies].sort((a, b) => {
    const pA =
      a.inDegree * 2 +
      a.outDegree +
      a.localDegree * 1.5 +
      NODE_TYPE_PRIORITY[a.node.type] * 2;
    const pB =
      b.inDegree * 2 +
      b.outDegree +
      b.localDegree * 1.5 +
      NODE_TYPE_PRIORITY[b.node.type] * 2;
    return pB - pA || a.node.slug.localeCompare(b.node.slug, 'pt-BR');
  });

  for (const b of labelPriority) {
    const baseLabel = b.node.shortTitle ?? b.node.title;
    const rawLabel =
      b.node.type === 'timeline' && b.node.year ? `${b.node.year} · ${baseLabel}` : baseLabel;
    const estChars = Math.min(24, rawLabel.length);
    const halfW = Math.max(40, estChars * 3.15 + 6);
    const labelY = b.y + b.radius + 12;
    const box = {
      x1: b.x - halfW,
      x2: b.x + halfW,
      y1: labelY - 9,
      y2: labelY + 5,
    };
    const collides = placedBoxes.some(
      (o) => !(box.x2 < o.x1 || box.x1 > o.x2 || box.y2 < o.y1 || box.y1 > o.y2),
    );
    if (!collides) {
      placedBoxes.push(box);
      labelVisible.add(b.node.slug);
    }
  }

  const hubSlug = bodies[0]?.node.slug ?? '';

  return bodies.map((b) => {
    const baseLabel = b.node.shortTitle ?? b.node.title;
    const displayLabel =
      b.node.type === 'timeline' && b.node.year ? `${b.node.year} · ${baseLabel}` : baseLabel;
    return {
      ...b.node,
      x: Math.round(b.x * 10) / 10,
      y: Math.round(b.y * 10) / 10,
      z: 0,
      radius: b.radius,
      degree: b.inDegree + b.outDegree,
      inDegree: b.inDegree,
      outDegree: b.outDegree,
      localDegree: b.localDegree,
      clusterHubSlug: hubSlug,
      isHub: b.isHub,
      displayLabel,
      showLabelByDefault: labelVisible.has(b.node.slug),
      driftPhase: 0,
      driftAmpX: 0,
      driftAmpY: 0,
      driftAmpZ: 0,
      driftSpeed: 0,
    };
  });
}
