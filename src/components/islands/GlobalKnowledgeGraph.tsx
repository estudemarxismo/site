import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  List,
  LocateFixed,
  Maximize2,
  Minimize2,
  Network,
  Pause,
  Play,
  Search,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  NODE_TYPE_LABELS,
  type GraphEdge,
  type GraphNode,
  type GraphNodeType,
} from '../../lib/content-graph';
import { CATEGORY_META } from '../../lib/catalog';
import type { CategoriaPrincipal, CategoryToken } from '../../lib/content-schemas';
import {
  applyTrackballDrag,
  computeGlobeGraphLayout,
  filterKnowledgeGraph,
  getNodeConnections,
  multiplyQuaternions,
  projectGlobePoint,
  quaternionFromAxisAngle,
  quaternionToFacePoint,
  resolveGraphSlug,
  slerpQuaternion,
  type PositionedGraphNode,
  type ProjectedNode,
  type Quaternion,
  type Vec3,
} from '../../lib/graph-layout';
import { STUDY_DATA_CHANGED_EVENT, studyStorage } from '../../lib/study-storage';
import { RandomConceptButton } from './RandomConceptButton';

interface Props {
  nodes: readonly GraphNode[];
  edges: readonly GraphEdge[];
}

const GLOBE_RADIUS = 248;
const INITIAL_ROTATION: Quaternion = quaternionFromAxisAngle(0.32, -0.48, 0.08, 0.42);
const ALL_CATEGORIES = Object.keys(CATEGORY_META) as CategoriaPrincipal[];
const ALL_TYPES: readonly GraphNodeType[] = [
  'texto',
  'glossario',
  'analise',
  'trilha',
  'timeline',
];

function truncateLabel(text: string, max = 22): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function buildMeridianRing(axis: 'equator' | 'meridianA' | 'meridianB', segments = 48): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = (i / segments) * Math.PI * 2;
    const c = Math.cos(t) * GLOBE_RADIUS;
    const s = Math.sin(t) * GLOBE_RADIUS;
    if (axis === 'equator') {
      pts.push({ x: c, y: 0, z: s });
    } else if (axis === 'meridianA') {
      pts.push({ x: c, y: s, z: 0 });
    } else {
      pts.push({ x: 0, y: s, z: c });
    }
  }
  return pts;
}

const GLOBE_RINGS: readonly Vec3[][] = [
  buildMeridianRing('equator'),
  buildMeridianRing('meridianA'),
  buildMeridianRing('meridianB'),
];

interface ResolvedThemePalette {
  bgElevated: string;
  ink: string;
  border: string;
  borderStrong: string;
  accent: string;
  success: string;
  catBg: Record<CategoryToken, string>;
  catInk: Record<CategoryToken, string>;
}

const DEFAULT_PALETTE: ResolvedThemePalette = {
  bgElevated: '#fdfbf7',
  ink: '#1a1918',
  border: '#e6dfd5',
  borderStrong: '#cfc6b8',
  accent: '#c41e3a',
  success: '#15803d',
  catBg: {
    materialismo: '#b91c2e',
    economia: '#1e40af',
    filosofia: '#eab308',
    historia: '#0c6b58',
    teoria: '#581e70',
    nacional: '#b53a14',
  },
  catInk: {
    materialismo: '#faf6ef',
    economia: '#faf6ef',
    filosofia: '#100f0a',
    historia: '#faf6ef',
    teoria: '#faf6ef',
    nacional: '#faf6ef',
  },
};

function readThemePaletteFromDom(): ResolvedThemePalette {
  if (typeof window === 'undefined' || typeof getComputedStyle !== 'function') {
    return DEFAULT_PALETTE;
  }
  const style = getComputedStyle(document.documentElement);
  const pick = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  const tokens: readonly CategoryToken[] = [
    'materialismo',
    'economia',
    'filosofia',
    'historia',
    'teoria',
    'nacional',
  ];

  const catBg = { ...DEFAULT_PALETTE.catBg };
  const catInk = { ...DEFAULT_PALETTE.catInk };
  for (const token of tokens) {
    catBg[token] = pick(`--cat-${token}-bg`, DEFAULT_PALETTE.catBg[token]);
    catInk[token] = pick(`--cat-${token}-ink`, DEFAULT_PALETTE.catInk[token]);
  }

  return {
    bgElevated: pick('--color-bg-elevated', DEFAULT_PALETTE.bgElevated),
    ink: pick('--color-ink', DEFAULT_PALETTE.ink),
    border: pick('--color-border', DEFAULT_PALETTE.border),
    borderStrong: pick('--color-border-strong', DEFAULT_PALETTE.borderStrong),
    accent: pick('--color-accent', DEFAULT_PALETTE.accent),
    success: pick('--color-success', DEFAULT_PALETTE.success),
    catBg,
    catInk,
  };
}

export function GlobalKnowledgeGraph({ nodes, edges }: Props) {
  const searchInputId = useId();
  const filtersPanelId = useId();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const fullscreenBtnRef = useRef<HTMLButtonElement | null>(null);

  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<CategoriaPrincipal[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<GraphNodeType[]>([]);
  const [onlyCompleted, setOnlyCompleted] = useState(false);
  const [completedSlugs, setCompletedSlugs] = useState<Set<string>>(() => new Set());

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isHoveringNode, setIsHoveringNode] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Refs mutáveis para renderização 60fps no <canvas> com ZERO re-renders React por frame
  const paletteRef = useRef<ResolvedThemePalette>(DEFAULT_PALETTE);
  const gridPatternRef = useRef<CanvasPattern | null>(null);
  const canvasSizeRef = useRef<{ width: number; height: number }>({ width: 960, height: 640 });
  const rotationRef = useRef<Quaternion>(INITIAL_ROTATION);
  const breathTimeRef = useRef(0);
  const velocityRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const targetRotationRef = useRef<Quaternion | null>(null);
  const hoveredSlugRef = useRef<string | null>(null);
  const focusedSlugRef = useRef<string | null>(null);
  const selectedSlugRef = useRef<string | null>(null);
  const zoomRef = useRef(1);
  const motionPausedRef = useRef(false);
  const prefersReducedMotionRef = useRef(false);
  const completedSlugsRef = useRef<Set<string>>(new Set());
  const projectedRef = useRef<ProjectedNode[]>([]);
  const needsDrawRef = useRef(true);
  const wakeLoopRef = useRef<() => void>(() => undefined);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  } | null>(null);

  // Sincroniza refs leves com estados React de baixa frequência
  useEffect(() => {
    selectedSlugRef.current = selectedSlug;
    needsDrawRef.current = true;
    wakeLoopRef.current();
  }, [selectedSlug]);

  useEffect(() => {
    zoomRef.current = zoom;
    needsDrawRef.current = true;
    wakeLoopRef.current();
  }, [zoom]);

  useEffect(() => {
    motionPausedRef.current = motionPaused;
    needsDrawRef.current = true;
    wakeLoopRef.current();
  }, [motionPaused]);

  useEffect(() => {
    prefersReducedMotionRef.current = prefersReducedMotion;
    needsDrawRef.current = true;
    wakeLoopRef.current();
  }, [prefersReducedMotion]);

  useEffect(() => {
    completedSlugsRef.current = completedSlugs;
    needsDrawRef.current = true;
    wakeLoopRef.current();
  }, [completedSlugs]);

  // Carrega leituras concluídas localmente
  const syncProgress = useCallback(async () => {
    const progress = await studyStorage.getAllProgress();
    setCompletedSlugs(new Set(progress.filter((p) => p.completed).map((p) => p.slug)));
  }, []);

  useEffect(() => {
    void syncProgress();
    const onChanged = () => {
      void syncProgress();
    };
    window.addEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(STUDY_DATA_CHANGED_EVENT, onChanged);
  }, [syncProgress]);

  // Observa mudanças de tema (Papel / Arquivo / Sépia) para atualizar paleta do canvas sem custo por frame
  useEffect(() => {
    const refreshPalette = () => {
      paletteRef.current = readThemePaletteFromDom();
      gridPatternRef.current = null;
      needsDrawRef.current = true;
      wakeLoopRef.current();
    };
    refreshPalette();

    if (typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(refreshPalette);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  // Respeita prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => {
      setPrefersReducedMotion(mq.matches);
      if (mq.matches) setMotionPaused(true);
    };
    syncPreference();
    mq.addEventListener('change', syncPreference);
    return () => mq.removeEventListener('change', syncPreference);
  }, []);

  // Escape sai da tela cheia com retorno de foco limpo
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsFullscreen(false);
        requestAnimationFrame(() => fullscreenBtnRef.current?.focus());
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  // Layout 3D esférico determinístico (macro-globo + mini-globos internos + raio proporcional às referências)
  const positionedAll = useMemo(
    () => computeGlobeGraphLayout(nodes, edges, GLOBE_RADIUS),
    [nodes, edges],
  );
  const positionedBySlug = useMemo(
    () => new Map(positionedAll.map((n) => [n.slug, n])),
    [positionedAll],
  );

  // Seleciona nó ou categoria inicial via ?conceito=<slug> / ?categoria=<slug> ou maior hub referenciado
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramCategory = params.get('categoria');
    if (paramCategory && ALL_CATEGORIES.includes(paramCategory as CategoriaPrincipal)) {
      const validCat = paramCategory as CategoriaPrincipal;
      setSelectedCategories([validCat]);
      const catTopHub = positionedAll
        .filter((n) => n.category === validCat)
        .sort((a, b) => b.inDegree - a.inDegree || b.degree - a.degree)[0];
      if (catTopHub) {
        setSelectedSlug(catTopHub.slug);
        rotationRef.current = quaternionToFacePoint(catTopHub);
        needsDrawRef.current = true;
        wakeLoopRef.current();
        setStatusMessage(
          `Categoria filtrada: ${CATEGORY_META[validCat].title}. Destaque em ${catTopHub.title}.`,
        );
      }
      return;
    }

    const paramSlug = params.get('conceito');
    const resolved = resolveGraphSlug(nodes, paramSlug);
    if (resolved) {
      setSelectedSlug(resolved);
      const target = positionedBySlug.get(resolved);
      if (target) {
        rotationRef.current = quaternionToFacePoint(target);
        needsDrawRef.current = true;
        wakeLoopRef.current();
        setStatusMessage(`Conceito selecionado a partir do link: ${target.title}.`);
      }
      return;
    }

    const fallback =
      positionedAll.find((n) => n.slug === 'mercadoria') ??
      [...positionedAll].sort((a, b) => b.inDegree - a.inDegree || b.degree - a.degree)[0];
    if (fallback) {
      setSelectedSlug(fallback.slug);
    }
  }, [nodes, positionedAll, positionedBySlug]);

  // Aplica filtros ativos (com suporte a múltipla seleção de categorias e tipos)
  const filtered = useMemo(
    () =>
      filterKnowledgeGraph(nodes, edges, {
        categories: selectedCategories.length > 0 ? selectedCategories : undefined,
        types: selectedTypes.length > 0 ? selectedTypes : undefined,
        query,
        onlyCompleted,
        completedSlugs,
      }),
    [nodes, edges, selectedCategories, selectedTypes, query, onlyCompleted, completedSlugs],
  );

  const visibleSlugSet = useMemo(
    () => new Set(filtered.nodes.map((n) => n.slug)),
    [filtered.nodes],
  );

  const visiblePositioned = useMemo(
    () => positionedAll.filter((n) => visibleSlugSet.has(n.slug)),
    [positionedAll, visibleSlugSet],
  );

  const visiblePositionedRef = useRef<PositionedGraphNode[]>(visiblePositioned);
  const visibleEdgesRef = useRef<GraphEdge[]>(filtered.edges);

  useEffect(() => {
    visiblePositionedRef.current = visiblePositioned;
    visibleEdgesRef.current = filtered.edges;
    needsDrawRef.current = true;
    wakeLoopRef.current();
  }, [visiblePositioned, filtered.edges]);

  const selectedNode = useMemo(
    () => (selectedSlug ? (positionedBySlug.get(selectedSlug) ?? null) : null),
    [selectedSlug, positionedBySlug],
  );

  const selectedConnections = useMemo(
    () => (selectedNode ? getNodeConnections(nodes, edges, selectedNode.slug) : []),
    [nodes, edges, selectedNode],
  );

  const randomizablePool = useMemo(() => {
    const source = filtered.nodes.length > 0 ? filtered.nodes : nodes;
    const preferred = source.filter(
      (n) => n.type === 'glossario' || n.type === 'texto' || n.type === 'analise',
    );
    const pool = preferred.length > 0 ? preferred : source;
    return pool.map((n) => ({
      slug: n.slug,
      title: n.title,
      href: n.href,
      type: n.type,
    }));
  }, [filtered.nodes, nodes]);

  const rotateToNode = useCallback(
    (slug: string, boostZoom = false) => {
      const target = positionedBySlug.get(slug);
      if (!target) return;
      velocityRef.current = { dx: 0, dy: 0 };
      const faceQ = quaternionToFacePoint(target);
      if (prefersReducedMotionRef.current) {
        rotationRef.current = faceQ;
        targetRotationRef.current = null;
      } else {
        targetRotationRef.current = faceQ;
      }
      if (boostZoom) {
        setZoom((prev) => Math.max(prev, 1.15));
      }
      needsDrawRef.current = true;
      wakeLoopRef.current();
    },
    [positionedBySlug],
  );

  const handleSelectNode = useCallback(
    (node: GraphNode, shouldRotate = false) => {
      setSelectedSlug(node.slug);
      setStatusMessage(
        `${node.title} (${NODE_TYPE_LABELS[node.type]}, ${node.categoryTitle}) selecionado.`,
      );
      if (shouldRotate) {
        rotateToNode(node.slug, false);
      }
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('conceito', node.slug);
        window.history.replaceState({}, '', url.toString());
      }
    },
    [rotateToNode],
  );

  const toggleCategory = (cat: CategoriaPrincipal) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    );
  };

  const toggleType = (type: GraphNodeType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type],
    );
  };

  const handleResetFilters = () => {
    setQuery('');
    setSelectedCategories([]);
    setSelectedTypes([]);
    setOnlyCompleted(false);
    setStatusMessage('Filtros limpos. Exibindo todo o acervo.');
  };

  /** Encaixa o globo inteiro na área visível (zoom 1x + orientação panorâmica limpa). */
  const handleFitToView = () => {
    setZoom(1);
    velocityRef.current = { dx: 0, dy: 0 };
    if (prefersReducedMotionRef.current) {
      rotationRef.current = INITIAL_ROTATION;
      targetRotationRef.current = null;
    } else {
      targetRotationRef.current = INITIAL_ROTATION;
    }
    needsDrawRef.current = true;
    wakeLoopRef.current();
    setStatusMessage('Grafo encaixado por inteiro na visualização.');
  };

  /** Alterna tela cheia expandida (segura em Firefox, Chrome, Safari e mobile). */
  const handleToggleFullscreen = () => {
    setIsFullscreen((prev) => {
      const next = !prev;
      setStatusMessage(
        next
          ? 'Mapa do Conhecimento expandido para tela cheia.'
          : 'Saiu da tela cheia do Mapa do Conhecimento.',
      );
      return next;
    });
  };

  // Hit-test em coordenadas CSS do canvas (verifica da frente para trás)
  const hitTestNode = useCallback((clientX: number, clientY: number): PositionedGraphNode | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const list = projectedRef.current;

    for (let i = list.length - 1; i >= 0; i -= 1) {
      const item = list[i];
      const hitR = Math.max(12, item.node.radius * item.scale + 5);
      const dx = mx - item.sx;
      const dy = my - item.sy;
      if (dx * dx + dy * dy <= hitR * hitR) {
        return item.node;
      }
    }
    return null;
  }, []);

  // Motor imperativo de renderização 2D no <canvas> + física 3D 60fps (ZERO React re-render por frame)
  useEffect(() => {
    if (viewMode !== 'graph') return;
    const canvas = canvasRef.current;
    const wrapper = canvasWrapRef.current;
    if (!canvas || !wrapper) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    gridPatternRef.current = null;

    let frameId = 0;
    let running = false;
    let disposed = false;
    let lastNow = performance.now();

    const resizeCanvas = () => {
      const rect = wrapper.getBoundingClientRect();
      const width = Math.max(300, Math.round(rect.width));
      const height = Math.max(320, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasSizeRef.current = { width, height };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      needsDrawRef.current = true;
      startLoop();
    };

    const ensureGridPattern = (pal: ResolvedThemePalette): CanvasPattern | null => {
      if (gridPatternRef.current) return gridPatternRef.current;
      const tile = document.createElement('canvas');
      const spacing = 24;
      const mid = spacing / 2 + 0.5;
      tile.width = spacing;
      tile.height = spacing;
      const tctx = tile.getContext('2d');
      if (!tctx) return null;

      // Grade técnica suíça sutil (mesmo padrão dos mini-grafos das seções e da régua de leitura)
      tctx.strokeStyle = pal.border;
      tctx.globalAlpha = 0.28;
      tctx.lineWidth = 1;
      tctx.beginPath();
      tctx.moveTo(mid, 0);
      tctx.lineTo(mid, spacing);
      tctx.moveTo(0, mid);
      tctx.lineTo(spacing, mid);
      tctx.stroke();

      // Ponto discreto centralizado na interseção (sem corte nas bordas do tile)
      tctx.fillStyle = pal.borderStrong;
      tctx.globalAlpha = 0.34;
      tctx.beginPath();
      tctx.arc(mid, mid, 1, 0, Math.PI * 2);
      tctx.fill();

      const pattern = ctx.createPattern(tile, 'repeat');
      gridPatternRef.current = pattern;
      return pattern;
    };

    const drawFrame = () => {
      const { width, height } = canvasSizeRef.current;
      const pal = paletteRef.current;
      const visNodes = visiblePositionedRef.current;
      const visEdges = visibleEdgesRef.current;
      const rot = rotationRef.current;
      const curZoom = zoomRef.current;
      const fitScale = Math.min(width, height) / (GLOBE_RADIUS * 2.38);
      const effectiveZoom = curZoom * fitScale;
      const cx = width / 2;
      const cy = height / 2;
      const breathT = breathTimeRef.current;
      const animateBreath = !motionPausedRef.current && !prefersReducedMotionRef.current;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = pal.bgElevated;
      ctx.fillRect(0, 0, width, height);

      // Fundo editorial com grade técnica (1 único draw call via CanvasPattern em cache)
      const gridPattern = ensureGridPattern(pal);
      if (gridPattern) {
        ctx.save();
        ctx.fillStyle = gridPattern;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      // Atualiza atributos leves de orientação e zoom no DOM do canvas (zero re-render React)
      canvas.dataset.globeQx = rot.x.toFixed(4);
      canvas.dataset.globeQy = rot.y.toFixed(4);
      canvas.dataset.globeZoom = curZoom.toFixed(2);

      if (visNodes.length === 0) {
        projectedRef.current = [];
        return;
      }

      // 1. Contorno sutil do globo e meridianos 3D girando junto
      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(cx, cy, GLOBE_RADIUS * effectiveZoom * 1.03, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 0.85;
      ctx.globalAlpha = 0.4;
      for (const ring of GLOBE_RINGS) {
        ctx.beginPath();
        for (let i = 0; i < ring.length; i += 1) {
          const p = projectGlobePoint(ring[i], rot, cx, cy, effectiveZoom, GLOBE_RADIUS);
          if (i === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
      }
      ctx.restore();

      // 2. Projeta nós 3D com respiração orgânica perceptível e ordena de trás para frente
      const projected: ProjectedNode[] = new Array(visNodes.length);
      const projectedBySlug = new Map<string, ProjectedNode>();

      for (let i = 0; i < visNodes.length; i += 1) {
        const node = visNodes[i];
        const pt: Vec3 = animateBreath
          ? {
              x: node.x + Math.sin(breathT * node.driftSpeed + node.driftPhase) * node.driftAmpX,
              y:
                node.y +
                Math.cos(breathT * node.driftSpeed * 0.88 + node.driftPhase * 1.15) *
                  node.driftAmpY,
              z:
                node.z +
                Math.sin(breathT * node.driftSpeed * 0.72 + node.driftPhase * 0.7) *
                  node.driftAmpZ,
            }
          : { x: node.x, y: node.y, z: node.z };

        const proj = projectGlobePoint(pt, rot, cx, cy, effectiveZoom, GLOBE_RADIUS);
        const entry: ProjectedNode = { node, ...proj };
        projected[i] = entry;
        projectedBySlug.set(node.slug, entry);
      }

      projected.sort((a, b) => a.rz - b.rz);
      projectedRef.current = projected;

      const activeHighlight =
        hoveredSlugRef.current ?? focusedSlugRef.current ?? selectedSlugRef.current;
      const neighborSet = new Set<string>();
      if (activeHighlight) {
        neighborSet.add(activeHighlight);
        for (const edge of visEdges) {
          if (edge.source === activeHighlight) neighborSet.add(edge.target);
          else if (edge.target === activeHighlight) neighborSet.add(edge.source);
        }
      }

      // 3. Desenha arestas com profundidade 3D
      ctx.save();
      for (const edge of visEdges) {
        const src = projectedBySlug.get(edge.source);
        const dst = projectedBySlug.get(edge.target);
        if (!src || !dst) continue;

        const isLinked =
          activeHighlight !== null &&
          (edge.source === activeHighlight || edge.target === activeHighlight);
        const isDimmed = activeHighlight !== null && !isLinked;
        const avgDepth = (src.depthOpacity + dst.depthOpacity) * 0.5;
        const sameCluster = src.node.clusterHubSlug === dst.node.clusterHubSlug;

        ctx.beginPath();
        ctx.moveTo(src.sx, src.sy);
        ctx.lineTo(dst.sx, dst.sy);
        ctx.strokeStyle = isLinked ? pal.accent : pal.borderStrong;
        ctx.lineWidth = isLinked ? 1.8 : sameCluster ? 1.0 : 0.72;
        ctx.setLineDash(edge.type === 'pre_requisito' ? [4, 3] : []);
        ctx.globalAlpha = isDimmed
          ? avgDepth * 0.14
          : isLinked
            ? Math.max(0.76, avgDepth)
            : avgDepth * (sameCluster ? 0.64 : 0.38);
        ctx.stroke();
      }
      ctx.restore();

      // 4. Desenha nós 3D (escala proporcional às referências + halo nos hubs dos mini-globos)
      const completed = completedSlugsRef.current;
      const selected = selectedSlugRef.current;
      const hovered = hoveredSlugRef.current;
      const focused = focusedSlugRef.current;

      for (let i = 0; i < projected.length; i += 1) {
        const { node, sx, sy, scale, depthOpacity } = projected[i];
        const isSelected = node.slug === selected;
        const isDirect = node.slug === hovered || node.slug === focused;
        const isHighlighted = activeHighlight === null || neighborSet.has(node.slug);
        const isDone = completed.has(node.slug);
        const r = Math.max(3.6, node.radius * scale);
        const fill = pal.catBg[node.token];
        const ink = pal.catInk[node.token];
        const alpha = isHighlighted
          ? Math.min(1, isSelected || isDirect ? 1 : depthOpacity)
          : depthOpacity * 0.2;

        ctx.save();
        ctx.globalAlpha = alpha;

        // Halo suave nos centros dos mini-globos
        if (node.isHub || node.inDegree >= 5) {
          ctx.beginPath();
          ctx.arc(sx, sy, r + 5.5, 0, Math.PI * 2);
          ctx.fillStyle = fill;
          ctx.globalAlpha = alpha * 0.17;
          ctx.fill();
          ctx.globalAlpha = alpha;
        }

        // Anel verde para leituras concluídas localmente
        if (isDone) {
          ctx.beginPath();
          ctx.arc(sx, sy, r + 4.2, 0, Math.PI * 2);
          ctx.strokeStyle = pal.success;
          ctx.lineWidth = 2.1;
          ctx.stroke();
        }

        // Anel de destaque no nó selecionado ou focado
        if (isSelected || isDirect) {
          ctx.beginPath();
          ctx.arc(sx, sy, r + (isDone ? 7.8 : 4.8), 0, Math.PI * 2);
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Forma geométrica por tipo
        ctx.fillStyle = fill;
        ctx.strokeStyle = pal.bgElevated;
        ctx.lineWidth = node.type === 'trilha' ? 2.4 : 1.35;

        if (node.type === 'analise') {
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(Math.PI / 4);
          const side = r * 1.56;
          ctx.beginPath();
          ctx.rect(-side / 2, -side / 2, side, side);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (node.type === 'timeline') {
          const side = r * 1.56;
          ctx.beginPath();
          ctx.rect(sx - side / 2, sy - side / 2, side, side);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Checkmark vetorial ✓ sobre nós concluídos
        if (isDone && r >= 5.5) {
          ctx.beginPath();
          ctx.moveTo(sx - 3.3, sy + 0.2);
          ctx.lineTo(sx - 0.9, sy + 2.6);
          ctx.lineTo(sx + 3.5, sy - 2.3);
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.75;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
        }

        ctx.restore();
      }

      // 5. Rótulos nítidos acima das esferas (sempre alto contraste, sem poluir a face traseira)
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = pal.bgElevated;
      ctx.fillStyle = pal.ink;

      for (let i = 0; i < projected.length; i += 1) {
        const { node, sx, sy, rz, scale } = projected[i];
        const isSelected = node.slug === selected;
        const isDirect = node.slug === hovered || node.slug === focused;
        const isNeighbor = activeHighlight !== null && neighborSet.has(node.slug);
        const isFront = rz > -35;
        const showLabel =
          isSelected ||
          isDirect ||
          (isNeighbor && rz > -105) ||
          (isFront && (node.isHub || node.inDegree >= 4)) ||
          (isFront && curZoom >= 1.35) ||
          visNodes.length <= 18;

        if (!showLabel) continue;

        const r = Math.max(4, node.radius * scale);
        const fontSize = isSelected || isDirect ? 12.5 : node.isHub ? 11 : 10;
        const weight = isSelected || isDirect || node.isHub ? 600 : 500;
        ctx.font = `${weight} ${fontSize}px "IBM Plex Sans", system-ui, sans-serif`;
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = isSelected || isDirect || isNeighbor ? 1 : 0.9;
        const text = truncateLabel(node.title, isSelected || isDirect ? 32 : 21);
        ctx.strokeText(text, sx, sy + r + 5);
        ctx.fillText(text, sx, sy + r + 5);
      }
      ctx.restore();
    };

    const step = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      let keepGoing = false;

      const dragging = Boolean(dragRef.current?.moved);
      const reduced = prefersReducedMotionRef.current;

      // Slerp suave para nó selecionado / Encaixar na visualização
      if (targetRotationRef.current && !dragging) {
        const target = targetRotationRef.current;
        const nextQ = slerpQuaternion(
          rotationRef.current,
          target,
          reduced ? 1 : Math.min(1, dt * 6.8),
        );
        rotationRef.current = nextQ;
        const dot = Math.abs(
          nextQ.w * target.w + nextQ.x * target.x + nextQ.y * target.y + nextQ.z * target.z,
        );
        if (dot > 0.9994 || reduced) {
          rotationRef.current = target;
          targetRotationRef.current = null;
        } else {
          keepGoing = true;
        }
        needsDrawRef.current = true;
      }

      // Inércia rotacional 360° após soltar o arraste
      const vel = velocityRef.current;
      const velMag = Math.hypot(vel.dx, vel.dy);
      if (!dragging && !reduced && velMag > 0.06) {
        rotationRef.current = applyTrackballDrag(rotationRef.current, vel.dx, vel.dy, 0.0072);
        const decay = Math.pow(0.925, dt * 60);
        vel.dx *= decay;
        vel.dy *= decay;
        needsDrawRef.current = true;
        if (Math.hypot(vel.dx, vel.dy) > 0.06) {
          keepGoing = true;
        } else {
          vel.dx = 0;
          vel.dy = 0;
        }
      } else if (!dragging && velMag > 0) {
        vel.dx = 0;
        vel.dy = 0;
      }

      // Auto-rotação planetária serena + respiração orgânica 3D perceptível
      const autoSpin =
        !motionPausedRef.current &&
        !reduced &&
        !dragging &&
        !hoveredSlugRef.current &&
        !focusedSlugRef.current &&
        !targetRotationRef.current &&
        Math.hypot(vel.dx, vel.dy) <= 0.06 &&
        visiblePositionedRef.current.length > 0;

      if (autoSpin) {
        const spinDelta = quaternionFromAxisAngle(-0.18, 1, 0.09, dt * 0.26);
        rotationRef.current = multiplyQuaternions(spinDelta, rotationRef.current);
        breathTimeRef.current += dt;
        needsDrawRef.current = true;
        keepGoing = true;
      }

      if (needsDrawRef.current) {
        needsDrawRef.current = false;
        drawFrame();
      }

      if (keepGoing) {
        frameId = requestAnimationFrame(step);
      } else {
        running = false;
      }
    };

    const startLoop = () => {
      if (disposed || running) return;
      running = true;
      lastNow = performance.now();
      frameId = requestAnimationFrame(step);
    };

    wakeLoopRef.current = startLoop;
    resizeCanvas();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resizeCanvas);
      resizeObserver.observe(wrapper);
    }

    return () => {
      disposed = true;
      running = false;
      cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
    };
  }, [viewMode, isFullscreen]);

  // Listeners globais de arraste 360° (trackball) + clique / duplo-clique em nós do canvas
  useEffect(() => {
    const handleWindowPointerMove = (e: globalThis.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      const totalMove = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (!drag.moved && totalMove >= 5) {
        drag.moved = true;
        setIsDragging(true);
      }
      if (!drag.moved) return;

      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;

      rotationRef.current = applyTrackballDrag(rotationRef.current, dx, dy, 0.0072);
      velocityRef.current = {
        dx: velocityRef.current.dx * 0.45 + dx * 0.55,
        dy: velocityRef.current.dy * 0.45 + dy * 0.55,
      };
      needsDrawRef.current = true;
      wakeLoopRef.current();
    };

    const handleWindowPointerUp = (e: globalThis.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      const wasDragged = drag.moved;
      dragRef.current = null;
      setIsDragging(false);

      if (wasDragged) {
        needsDrawRef.current = true;
        wakeLoopRef.current();
      } else {
        const hit = hitTestNode(e.clientX, e.clientY);
        if (hit) {
          handleSelectNode(hit, true);
        }
      }
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerUp);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerUp);
    };
  }, [hitTestNode, handleSelectNode]);

  const onCanvasPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    targetRotationRef.current = null;
    velocityRef.current = { dx: 0, dy: 0 };
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
  };

  const onCanvasPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current) return;
    const hit = hitTestNode(e.clientX, e.clientY);
    const nextHover = hit?.slug ?? null;
    if (hoveredSlugRef.current !== nextHover) {
      hoveredSlugRef.current = nextHover;
      setIsHoveringNode(Boolean(nextHover));
      needsDrawRef.current = true;
      wakeLoopRef.current();
    }
  };

  const onCanvasPointerLeave = () => {
    if (hoveredSlugRef.current !== null) {
      hoveredSlugRef.current = null;
      setIsHoveringNode(false);
      needsDrawRef.current = true;
      wakeLoopRef.current();
    }
  };

  const onCanvasDoubleClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const hit = hitTestNode(e.clientX, e.clientY);
    if (hit) {
      window.location.assign(hit.href);
    }
  };

  // Listener nativo non-passive para zoom pelo scroll do mouse diretamente sobre o grafo
  useEffect(() => {
    if (viewMode !== 'graph') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleNativeWheel = (e: globalThis.WheelEvent) => {
      e.preventDefault();
      // Normaliza deltaMode (Firefox usa linhas = 1; Chrome usa pixels = 0)
      const pixelDelta =
        e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * 120 : e.deltaY;
      const clampedDelta = Math.max(-120, Math.min(120, pixelDelta));
      const step = (-clampedDelta / 120) * 0.16;
      const nextZoom = Math.max(
        0.55,
        Math.min(2.8, Math.round((zoomRef.current + step) * 100) / 100),
      );
      if (nextZoom !== zoomRef.current) {
        zoomRef.current = nextZoom;
        setZoom(nextZoom);
        needsDrawRef.current = true;
        wakeLoopRef.current();
      }
    };

    canvas.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleNativeWheel);
  }, [viewMode, visiblePositioned.length]);

  const activePanelFiltersCount =
    selectedCategories.length + selectedTypes.length + (onlyCompleted ? 1 : 0);
  const hasActiveFilters = activePanelFiltersCount > 0 || query.trim() !== '';

  return (
    <div
      data-testid="global-knowledge-graph"
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      className="mt-6 space-y-3"
    >
      {/* Barra enxuta de 1 linha (estilo editorial): Busca + Filtros recolhíveis + Aleatório + Grafo/Lista */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Busca ocupando toda a área horizontal disponível */}
        <div role="search" className="relative min-w-[14rem] flex-1">
          <label htmlFor={searchInputId} className="sr-only">
            Buscar conceito, texto, autor ou trilha no mapa
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
            aria-hidden="true"
          />
          <input
            id={searchInputId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar por conceito, obra ou autor..."
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            data-testid="graph-search-input"
            className="min-h-10 w-full rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] py-1.5 pr-8 pl-9 font-sans text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpar busca do mapa"
              className="absolute top-1/2 right-2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Botão recolhível de Filtros (com contador discreto apenas quando ativo) */}
        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls={filtersPanelId}
          data-testid="graph-filters-toggle"
          onClick={() => setFiltersOpen((prev) => !prev)}
          className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-sm border px-3 font-mono text-xs font-medium transition-colors duration-[var(--duration-micro)] ${
            filtersOpen || activePanelFiltersCount > 0
              ? 'border-[color:var(--color-accent)] bg-[color:var(--color-bg-subtle)] text-[var(--color-ink)]'
              : 'border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] text-[var(--color-ink-secondary)] hover:border-[color:var(--color-accent)] hover:text-[var(--color-ink)]'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Filtros</span>
          {activePanelFiltersCount > 0 && (
            <span
              data-testid="graph-filters-count"
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[color:var(--color-accent)] px-1 font-mono text-[10px] font-semibold text-[var(--color-accent-ink)]"
            >
              {activePanelFiltersCount}
            </span>
          )}
        </button>

        {/* Conceito aleatório */}
        <RandomConceptButton
          items={randomizablePool}
          excludeSlug={selectedSlug ?? undefined}
          variant="compact"
          label="Aleatório"
          onPick={(picked) => {
            const node = nodes.find((n) => n.slug === picked.slug);
            if (node) {
              handleSelectNode(node, viewMode === 'graph');
            }
          }}
        />

        {/* Alternador compacto Grafo | Lista acessível (tom neutro editorial) */}
        <div
          role="group"
          aria-label="Modo de visualização do Mapa do Conhecimento"
          className="inline-flex rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] p-0.5"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'graph'}
            data-testid="graph-mode-visual"
            onClick={() => setViewMode('graph')}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm px-2.5 font-mono text-xs font-medium transition-colors ${
              viewMode === 'graph'
                ? 'bg-[color:var(--color-ink)] font-semibold text-[var(--color-bg)]'
                : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
            }`}
          >
            <Network className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Grafo</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'list'}
            data-testid="graph-mode-list"
            onClick={() => setViewMode('list')}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm px-2.5 font-mono text-xs font-medium transition-colors ${
              viewMode === 'list'
                ? 'bg-[color:var(--color-ink)] font-semibold text-[var(--color-bg)]'
                : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lista acessível</span>
          </button>
        </div>
      </div>

      {/* Painel recolhível de filtros (aberto sob demanda — grade alinhada à esquerda) */}
      {filtersOpen && (
        <div
          id={filtersPanelId}
          data-testid="graph-filters-panel"
          className="divide-y divide-[color:var(--color-border)] rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-4 py-1"
        >
          {/* Categorias (multi-seleção) */}
          <div className="grid gap-y-2 py-3 sm:grid-cols-[6.25rem_1fr] sm:items-center sm:gap-x-3">
            <span className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--color-ink-muted)]">
              Categorias
            </span>
            <div
              role="group"
              aria-label="Filtrar por categoria temática"
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                aria-pressed={selectedCategories.length === 0}
                data-testid="graph-cat-all"
                onClick={() => setSelectedCategories([])}
                className={`min-h-8 cursor-pointer rounded-sm border px-2.5 font-mono text-[11px] transition-colors ${
                  selectedCategories.length === 0
                    ? 'border-[color:var(--color-ink)] bg-[color:var(--color-bg-subtle)] font-semibold text-[var(--color-ink)]'
                    : 'border-[color:var(--color-border)] bg-[color:var(--color-bg)] text-[var(--color-ink-secondary)] hover:border-[color:var(--color-border-strong)]'
                }`}
              >
                Todas
              </button>
              {ALL_CATEGORIES.map((catSlug) => {
                const meta = CATEGORY_META[catSlug];
                const isActive = selectedCategories.includes(catSlug);
                return (
                  <button
                    key={catSlug}
                    type="button"
                    aria-pressed={isActive}
                    data-testid={`graph-cat-${catSlug}`}
                    onClick={() => toggleCategory(catSlug)}
                    className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-sm border px-2.5 font-mono text-[11px] transition-colors ${
                      isActive
                        ? 'border-[color:var(--color-ink)] bg-[color:var(--color-bg-subtle)] font-semibold text-[var(--color-ink)]'
                        : 'border-[color:var(--color-border)] bg-[color:var(--color-bg)] text-[var(--color-ink-secondary)] hover:border-[color:var(--color-border-strong)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: `var(--cat-${meta.token}-bg)` }}
                    />
                    <span>{meta.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tipos + Progresso na mesma linha, alinhados ao eixo esquerdo */}
          <div className="grid gap-y-2 py-3 sm:grid-cols-[6.25rem_1fr] sm:items-center sm:gap-x-3">
            <span className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--color-ink-muted)]">
              Tipo
            </span>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <div
                role="group"
                aria-label="Filtrar por tipo de conteúdo"
                className="flex flex-wrap items-center gap-1.5"
              >
                <button
                  type="button"
                  aria-pressed={selectedTypes.length === 0}
                  onClick={() => setSelectedTypes([])}
                  className={`min-h-8 cursor-pointer rounded-sm border px-2.5 font-mono text-[11px] transition-colors ${
                    selectedTypes.length === 0
                      ? 'border-[color:var(--color-ink)] bg-[color:var(--color-bg-subtle)] font-semibold text-[var(--color-ink)]'
                      : 'border-[color:var(--color-border)] bg-[color:var(--color-bg)] text-[var(--color-ink-secondary)] hover:border-[color:var(--color-border-strong)]'
                  }`}
                >
                  Todos
                </button>
                {ALL_TYPES.map((type) => {
                  const isActive = selectedTypes.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      aria-pressed={isActive}
                      data-testid={`graph-type-${type}`}
                      onClick={() => toggleType(type)}
                      className={`min-h-8 cursor-pointer rounded-sm border px-2.5 font-mono text-[11px] transition-colors ${
                        isActive
                          ? 'border-[color:var(--color-ink)] bg-[color:var(--color-bg-subtle)] font-semibold text-[var(--color-ink)]'
                          : 'border-[color:var(--color-border)] bg-[color:var(--color-bg)] text-[var(--color-ink-secondary)] hover:border-[color:var(--color-border-strong)]'
                      }`}
                    >
                      {NODE_TYPE_LABELS[type]}
                    </button>
                  );
                })}
              </div>

              <span
                aria-hidden="true"
                className="hidden h-5 w-px bg-[color:var(--color-border-strong)] lg:inline-block"
              />

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--color-ink-muted)]">
                  Progresso
                </span>
                <div
                  role="group"
                  aria-label="Filtrar por progresso de leitura"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <button
                    type="button"
                    aria-pressed={!onlyCompleted}
                    onClick={() => setOnlyCompleted(false)}
                    className={`min-h-8 cursor-pointer rounded-sm border px-2.5 font-mono text-[11px] transition-colors ${
                      !onlyCompleted
                        ? 'border-[color:var(--color-ink)] bg-[color:var(--color-bg-subtle)] font-semibold text-[var(--color-ink)]'
                        : 'border-[color:var(--color-border)] bg-[color:var(--color-bg)] text-[var(--color-ink-secondary)] hover:border-[color:var(--color-border-strong)]'
                    }`}
                  >
                    Todos
                  </button>
                  <button
                    type="button"
                    aria-pressed={onlyCompleted}
                    data-testid="graph-only-completed"
                    onClick={() => setOnlyCompleted((prev) => !prev)}
                    className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-sm border px-2.5 font-mono text-[11px] transition-colors ${
                      onlyCompleted
                        ? 'border-[color:var(--color-success)] bg-[color:var(--color-bg-subtle)] font-semibold text-[var(--color-ink)]'
                        : 'border-[color:var(--color-border)] bg-[color:var(--color-bg)] text-[var(--color-ink-secondary)] hover:border-[color:var(--color-success)]'
                    }`}
                  >
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-[var(--color-success)]"
                      aria-hidden="true"
                    />
                    <span>Apenas concluídos ({completedSlugs.size})</span>
                  </button>
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-8 cursor-pointer rounded-sm px-2 font-mono text-[11px] text-[var(--color-accent)] underline underline-offset-4 hover:text-[var(--color-accent-hover)]"
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Faixa de chips removíveis (aparece somente quando há filtros ativos) + resumo compacto */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" aria-live="polite" className="font-mono text-xs text-[var(--color-ink-muted)]">
          Exibindo <strong className="text-[var(--color-ink)]">{filtered.nodes.length}</strong> nós e{' '}
          <strong className="text-[var(--color-ink)]">{filtered.edges.length}</strong> conexões
          {completedSlugs.size > 0 && (
            <>
              {' '}
              ·{' '}
              <span className="font-medium text-[var(--color-ink)]">
                {completedSlugs.size}{' '}
                {completedSlugs.size === 1 ? 'leitura concluída' : 'leituras concluídas'} em destaque
              </span>
            </>
          )}
          {statusMessage && <span className="sr-only"> {statusMessage}</span>}
        </p>

        {activePanelFiltersCount > 0 && (
          <div
            data-testid="graph-active-filter-chips"
            className="flex flex-wrap items-center gap-1.5"
          >
            {selectedCategories.map((catSlug) => {
              const meta = CATEGORY_META[catSlug];
              return (
                <button
                  key={catSlug}
                  type="button"
                  onClick={() => toggleCategory(catSlug)}
                  aria-label={`Remover filtro ${meta.title}`}
                  className="inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-2 font-mono text-[11px] text-[var(--color-ink)] hover:border-[color:var(--color-accent)]"
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: `var(--cat-${meta.token}-bg)` }}
                  />
                  <span>{meta.title}</span>
                  <X className="h-3 w-3 text-[var(--color-ink-muted)]" aria-hidden="true" />
                </button>
              );
            })}
            {selectedTypes.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => toggleType(type)}
                aria-label={`Remover filtro ${NODE_TYPE_LABELS[type]}`}
                className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] px-2 font-mono text-[11px] text-[var(--color-ink)] hover:border-[color:var(--color-accent)]"
              >
                <span>{NODE_TYPE_LABELS[type]}</span>
                <X className="h-3 w-3 text-[var(--color-ink-muted)]" aria-hidden="true" />
              </button>
            ))}
            {onlyCompleted && (
              <button
                type="button"
                onClick={() => setOnlyCompleted(false)}
                aria-label="Remover filtro Apenas concluídos"
                className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-sm border border-[color:var(--color-success)] bg-[color:var(--color-bg-elevated)] px-2 font-mono text-[11px] text-[var(--color-ink)] hover:border-[color:var(--color-accent)]"
              >
                <span>Concluídos</span>
                <X className="h-3 w-3 text-[var(--color-ink-muted)]" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={handleResetFilters}
              className="min-h-7 cursor-pointer px-1.5 font-mono text-[11px] text-[var(--color-accent)] underline underline-offset-4 hover:text-[var(--color-accent-hover)]"
            >
              Limpar
            </button>
          </div>
        )}
      </div>

      {/* Conteúdo principal: Globo 3D em Canvas 2D + Painel Inspetor OU Modo Lista Acessível */}
      {viewMode === 'graph' ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
          {/* Palco Canvas 2D do Globo 3D — ao expandir, apenas o grafo ocupa 100% da viewport */}
          <figure
            data-testid="graph-stage-figure"
            className={
              isFullscreen
                ? 'fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden bg-[color:var(--color-bg-elevated)]'
                : 'relative flex flex-col overflow-hidden rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)]'
            }
          >
            {/* Barra de controles: Zoom +, Zoom -, Encaixar na visualização, Pausa (em tela cheia) e Expandir */}
            <div className="absolute top-3 right-3 z-10 flex items-center gap-1 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)]/95 p-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.8, Math.round((z + 0.2) * 10) / 10))}
                aria-label="Aumentar zoom do grafo"
                data-tooltip="Aumentar zoom"
                data-tooltip-pos="bottom"
                data-testid="graph-zoom-in-btn"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-secondary)] hover:bg-[color:var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.55, Math.round((z - 0.2) * 10) / 10))}
                aria-label="Diminuir zoom do grafo"
                data-tooltip="Diminuir zoom"
                data-tooltip-pos="bottom"
                data-testid="graph-zoom-out-btn"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-secondary)] hover:bg-[color:var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <span
                aria-hidden="true"
                className="mx-0.5 h-4 w-px bg-[color:var(--color-border-strong)]"
              />
              <button
                type="button"
                onClick={() => setMotionPaused((prev) => !prev)}
                aria-label={motionPaused ? 'Retomar movimento' : 'Pausar movimento'}
                data-tooltip={motionPaused ? 'Retomar movimento' : 'Pausar movimento'}
                data-tooltip-pos="bottom-end"
                data-testid="graph-motion-toggle"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-secondary)] hover:bg-[color:var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
              >
                {motionPaused ? (
                  <Play className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={handleFitToView}
                aria-label="Encaixar grafo inteiro na visualização"
                data-tooltip="Encaixar grafo inteiro na visualização"
                data-tooltip-pos="bottom-end"
                data-testid="graph-fit-view-btn"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-secondary)] hover:bg-[color:var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
              >
                <LocateFixed className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                ref={fullscreenBtnRef}
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={
                  isFullscreen ? 'Fechar visualização expandida' : 'Expandir grafo na tela'
                }
                data-tooltip={
                  isFullscreen ? 'Reduzir visualização (Esc)' : 'Expandir grafo na tela'
                }
                data-tooltip-pos="bottom-end"
                data-testid="graph-fullscreen-btn"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-secondary)] hover:bg-[color:var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Cartão discreto do nó selecionado quando o grafo ocupa a viewport inteira */}
            {isFullscreen && selectedNode && (
              <div
                data-testid="fullscreen-node-card"
                className="absolute bottom-14 left-4 z-10 max-w-xs rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)]/95 p-3 shadow-[var(--shadow-card)]"
              >
                <p
                  className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase"
                  style={{ color: `var(--cat-${selectedNode.token}-text)` }}
                >
                  {NODE_TYPE_LABELS[selectedNode.type]} · {selectedNode.inDegree}{' '}
                  {selectedNode.inDegree === 1 ? 'referência' : 'referências'}
                </p>
                <p className="mt-0.5 font-display text-base leading-snug font-semibold text-[var(--color-ink)]">
                  {selectedNode.title}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <a
                    href={selectedNode.href}
                    className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[var(--color-accent)] underline-offset-4 hover:underline"
                  >
                    <span>Abrir página</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}

            {visiblePositioned.length === 0 ? (
              <div className="flex min-h-[26rem] flex-col items-center justify-center gap-3 p-8 text-center">
                <Compass className="h-8 w-8 text-[var(--color-ink-muted)]" aria-hidden="true" />
                <p className="font-display text-xl font-semibold text-[var(--color-ink)]">
                  Nenhum item corresponde aos filtros atuais
                </p>
                <p className="max-w-md font-serif text-sm text-[var(--color-ink-secondary)]">
                  Limpe a busca ou ajuste categoria e tipo para voltar a explorar toda a rede
                  conceitual.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-1 min-h-10 cursor-pointer rounded-sm bg-[color:var(--color-accent)] px-4 font-mono text-xs font-semibold text-[var(--color-accent-ink)]"
                >
                  Restaurar todos os nós
                </button>
              </div>
            ) : (
              <div
                ref={canvasWrapRef}
                className={
                  isFullscreen
                    ? 'relative min-h-0 w-full flex-1'
                    : 'relative h-[26rem] w-full sm:h-[35rem] lg:h-[42rem]'
                }
              >
                <canvas
                  ref={canvasRef}
                  aria-label="Mapa interativo em globo 3D de conexões do acervo"
                  data-testid="global-graph-canvas"
                  onPointerDown={onCanvasPointerDown}
                  onPointerMove={onCanvasPointerMove}
                  onPointerLeave={onCanvasPointerLeave}
                  onDoubleClick={onCanvasDoubleClick}
                  className={`block h-full w-full touch-none select-none ${
                    isDragging
                      ? 'cursor-grabbing'
                      : isHoveringNode
                        ? 'cursor-pointer'
                        : 'cursor-grab'
                  }`}
                />

                {/* Espelho semântico estático para navegação por teclado/leitor de tela (zero mutação por frame) */}
                <ul
                  aria-label="Nós visíveis no Mapa do Conhecimento"
                  className="sr-only"
                >
                  {visiblePositioned.map((node) => {
                    const done = completedSlugs.has(node.slug);
                    return (
                      <li key={node.slug}>
                        <button
                          type="button"
                          data-graph-node={node.slug}
                          data-node-radius={node.radius}
                          data-node-refs={node.inDegree}
                          data-node-completed={done ? 'true' : 'false'}
                          onFocus={() => {
                            focusedSlugRef.current = node.slug;
                            needsDrawRef.current = true;
                            wakeLoopRef.current();
                          }}
                          onBlur={() => {
                            if (focusedSlugRef.current === node.slug) {
                              focusedSlugRef.current = null;
                              needsDrawRef.current = true;
                              wakeLoopRef.current();
                            }
                          }}
                          onClick={() => handleSelectNode(node, true)}
                        >
                          {node.title} ({NODE_TYPE_LABELS[node.type]}, {node.categoryTitle}
                          {done ? ', concluído' : ''})
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--color-border)] bg-[color:var(--color-bg-subtle)] px-4 py-2.5 font-mono text-[11px] text-[var(--color-ink-muted)]">
              <span>
                Arraste em qualquer direção para girar 360° · Use o scroll do mouse para dar zoom ·
                Clique em um nó para focar
              </span>
              <span className="flex flex-wrap items-center gap-3">
                <span>● Texto / Verbete</span>
                <span>◆ Guia / Análise</span>
                <span>■ Marco histórico</span>
                <span className="inline-flex items-center gap-1 font-medium text-[var(--color-ink)]">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[var(--color-success)]"
                  />
                  <span>Concluído</span>
                </span>
              </span>
            </figcaption>
          </figure>

          {/* Painel Inspetor lateral */}
          <aside
            aria-label="Detalhes do item selecionado no mapa"
            data-testid="graph-inspector"
            className="rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] p-5"
          >
            {selectedNode ? (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: `var(--cat-${selectedNode.token}-text)` }}
                  >
                    {NODE_TYPE_LABELS[selectedNode.type]} · {selectedNode.categoryTitle}
                  </p>
                  {completedSlugs.has(selectedNode.slug) && (
                    <span
                      data-testid="inspector-completed-badge"
                      className="inline-flex items-center gap-1 rounded-sm border border-[color:var(--color-success)] bg-[color:var(--color-bg)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-ink)]"
                    >
                      <CheckCircle2
                        className="h-3 w-3 text-[var(--color-success)]"
                        aria-hidden="true"
                      />
                      <span>Concluído</span>
                    </span>
                  )}
                </div>

                <h2 className="mt-2 font-display text-2xl leading-tight font-semibold text-[var(--color-ink)]">
                  {selectedNode.title}
                </h2>

                <p className="mt-1.5 font-mono text-xs text-[var(--color-ink-muted)]">
                  {[
                    selectedNode.author,
                    selectedNode.year ? String(selectedNode.year) : null,
                    selectedNode.level,
                    selectedNode.readingTimeMin ? `${selectedNode.readingTimeMin} min` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>

                <p className="mt-1 font-mono text-[11px] text-[var(--color-ink-muted)]">
                  {selectedNode.inDegree}{' '}
                  {selectedNode.inDegree === 1 ? 'referência recebida' : 'referências recebidas'} ·{' '}
                  {selectedConnections.length}{' '}
                  {selectedConnections.length === 1 ? 'conexão total' : 'conexões totais'}
                </p>

                <p className="mt-3 font-serif text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                  {selectedNode.summary}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <a
                    href={selectedNode.href}
                    data-testid="inspector-open-link"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-sm bg-[color:var(--color-accent)] px-4 font-mono text-xs font-semibold text-[var(--color-accent-ink)] transition-colors hover:bg-[color:var(--color-accent-hover)]"
                  >
                    <span>Abrir página</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => rotateToNode(selectedNode.slug, true)}
                    className="inline-flex min-h-10 cursor-pointer items-center rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] px-3 font-mono text-xs text-[var(--color-ink-secondary)] hover:border-[color:var(--color-accent)] hover:text-[var(--color-ink)]"
                  >
                    Trazer à frente
                  </button>
                </div>

                {/* Conexões diretas clicáveis */}
                <div className="mt-5 border-t border-[color:var(--color-border)] pt-4">
                  <h3 className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase text-[var(--color-ink-muted)]">
                    Conexões diretas ({selectedConnections.length})
                  </h3>

                  {selectedConnections.length === 0 ? (
                    <p className="mt-2 font-serif text-xs text-[var(--color-ink-muted)]">
                      Este item ainda não possui conexões diretas registradas.
                    </p>
                  ) : (
                    <ul className="mt-2.5 max-h-72 space-y-1.5 overflow-y-auto pr-1">
                      {selectedConnections.map((conn) => {
                        const connDone = completedSlugs.has(conn.node.slug);
                        return (
                          <li
                            key={`${conn.direction}-${conn.edgeType}-${conn.node.slug}`}
                            className="flex items-center justify-between gap-2 rounded-sm border border-[color:var(--color-border)] bg-[color:var(--color-bg)] px-2.5 py-2"
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectNode(conn.node, true)}
                              className="min-w-0 flex-1 cursor-pointer text-left"
                            >
                              <span className="block font-mono text-[10px] uppercase text-[var(--color-ink-muted)]">
                                {conn.relationLabel}
                              </span>
                              <span className="block truncate font-sans text-xs font-medium text-[var(--color-ink)] hover:text-[var(--color-accent)]">
                                {conn.node.title}
                                {connDone && ' ✓'}
                              </span>
                            </button>
                            <a
                              href={conn.node.href}
                              aria-label={`Abrir ${conn.node.title}`}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-[var(--color-ink-muted)] hover:bg-[color:var(--color-bg-subtle)] hover:text-[var(--color-accent)]"
                            >
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            ) : (
              <p className="font-serif text-sm text-[var(--color-ink-secondary)]">
                Selecione qualquer nó no globo para ver seu resumo, referências e conexões.
              </p>
            )}
          </aside>
        </div>
      ) : (
        /* Modo Lista 100% Acessível por Teclado e Leitor de Tela */
        <section
          aria-labelledby="titulo-lista-acessivel"
          data-testid="graph-accessible-list"
          className="rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] p-4 sm:p-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="titulo-lista-acessivel"
              className="font-display text-2xl font-semibold text-[var(--color-ink)]"
            >
              Índice Acessível de Conexões
            </h2>
            <span className="font-mono text-xs text-[var(--color-ink-muted)]">
              Navegável integralmente por teclado (Tab / Enter)
            </span>
          </div>

          {filtered.nodes.length === 0 ? (
            <p className="mt-4 font-serif text-sm text-[var(--color-ink-secondary)]">
              Nenhum item encontrado com os filtros aplicados.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
                <caption className="sr-only">
                  Lista completa dos itens do Mapa do Conhecimento e suas conexões conceituais
                </caption>
                <thead>
                  <tr className="border-b border-[color:var(--color-border-strong)] font-mono text-[11px] uppercase text-[var(--color-ink-muted)]">
                    <th scope="col" className="py-2.5 pr-4">
                      Item
                    </th>
                    <th scope="col" className="py-2.5 pr-4">
                      Tipo
                    </th>
                    <th scope="col" className="py-2.5 pr-4">
                      Categoria
                    </th>
                    <th scope="col" className="py-2.5 pr-4">
                      Conexões
                    </th>
                    <th scope="col" className="py-2.5">
                      Progresso
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[color:var(--color-border)]">
                  {filtered.nodes.map((node) => {
                    const conns = getNodeConnections(nodes, edges, node.slug);
                    const done = completedSlugs.has(node.slug);
                    return (
                      <tr key={node.slug} className="align-top">
                        <th scope="row" className="py-3 pr-4 font-normal">
                          <a
                            href={node.href}
                            className="font-display text-base font-semibold text-[var(--color-ink)] underline-offset-4 hover:text-[var(--color-accent)] hover:underline"
                          >
                            {node.title}
                          </a>
                          <p className="mt-0.5 max-w-md font-serif text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                            {node.summary}
                          </p>
                        </th>
                        <td className="py-3 pr-4 font-mono text-xs whitespace-nowrap text-[var(--color-ink-muted)]">
                          {NODE_TYPE_LABELS[node.type]}
                        </td>
                        <td
                          className="py-3 pr-4 font-mono text-xs whitespace-nowrap"
                          style={{ color: `var(--cat-${node.token}-text)` }}
                        >
                          {node.categoryTitle}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-[var(--color-ink-secondary)]">
                          {conns.length === 0 ? (
                            <span className="text-[var(--color-ink-muted)]">0</span>
                          ) : (
                            <details className="editorial-disclosure">
                              <summary className="cursor-pointer list-none font-mono text-xs text-[var(--color-accent)] underline-offset-2 hover:underline">
                                {conns.length} {conns.length === 1 ? 'conexão' : 'conexões'}
                              </summary>
                              <ul className="mt-2 space-y-1">
                                {conns.map((c) => (
                                  <li key={`${c.direction}-${c.edgeType}-${c.node.slug}`}>
                                    <span className="text-[10px] uppercase text-[var(--color-ink-muted)]">
                                      {c.relationLabel}:
                                    </span>{' '}
                                    <a
                                      href={c.node.href}
                                      className="text-[var(--color-ink)] underline underline-offset-2 hover:text-[var(--color-accent)]"
                                    >
                                      {c.node.title}
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            </details>
                          )}
                        </td>
                        <td className="py-3 font-mono text-xs whitespace-nowrap">
                          {done ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-success)]">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Concluído</span>
                            </span>
                          ) : (
                            <span className="text-[var(--color-ink-muted)]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
