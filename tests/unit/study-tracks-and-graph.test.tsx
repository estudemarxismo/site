import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import {
  clearActiveTrack,
  clearAllQuizAnswers,
  clearQuizAnswer,
  pickRandomConcept,
  readActiveTrack,
  readQuizAnswers,
  recommendStudyTrack,
  saveActiveTrack,
  saveQuizAnswer,
} from '../../src/lib/study-tracks';
import {
  IDENTITY_QUATERNION,
  applyTrackballDrag,
  computeCategoryGraphLayout,
  computeGlobalGraphLayout,
  computeGlobeGraphLayout,
  computeLocalGraphLayout,
  computeReferenceNodeRadius,
  extractCategorySubgraph,
  extractLocalSubgraph,
  filterKnowledgeGraph,
  quaternionToFacePoint,
  resolveGraphSlug,
  rotateVectorByQuaternion,
} from '../../src/lib/graph-layout';
import type { GraphEdge, GraphNode } from '../../src/lib/content-graph';
import { createStudyStorage } from '../../src/lib/study-storage';
import { OnboardingQuiz, type DiagnosticTrackSummary } from '../../src/components/islands/OnboardingQuiz';
import { StudyQuizCheck } from '../../src/components/islands/StudyQuizCheck';
import { GlobalKnowledgeGraph } from '../../src/components/islands/GlobalKnowledgeGraph';
import { LocalKnowledgeGraph } from '../../src/components/islands/LocalKnowledgeGraph';

const SAMPLE_NODES: GraphNode[] = [
  {
    id: 'texto:o-capital-a-mercadoria',
    slug: 'o-capital-a-mercadoria',
    type: 'texto',
    title: 'O Capital — A Mercadoria',
    summary: 'Análise da forma elementar da riqueza capitalista.',
    href: '/estudo/o-capital-a-mercadoria/',
    category: 'economia-politica',
    categoryTitle: 'Economia Política',
    token: 'economia',
    level: 'Intermediário',
    readingTimeMin: 18,
    year: 1867,
    author: 'Karl Marx',
  },
  {
    id: 'texto:salario-preco-e-lucro',
    slug: 'salario-preco-e-lucro',
    type: 'texto',
    title: 'Salário, Preço e Lucro',
    summary: 'Introdução direta à teoria do valor-trabalho e mais-valia.',
    href: '/estudo/salario-preco-e-lucro/',
    category: 'economia-politica',
    categoryTitle: 'Economia Política',
    token: 'economia',
    level: 'Iniciante',
    readingTimeMin: 15,
    year: 1865,
    author: 'Karl Marx',
  },
  {
    id: 'glossario:mercadoria',
    slug: 'mercadoria',
    type: 'glossario',
    title: 'Mercadoria',
    summary: 'Bem produzido para troca no mercado.',
    href: '/glossario/#mercadoria',
    category: 'economia-politica',
    categoryTitle: 'Economia Política',
    token: 'economia',
    level: 'Iniciante',
    readingTimeMin: 3,
  },
  {
    id: 'glossario:imperialismo',
    slug: 'imperialismo',
    type: 'glossario',
    title: 'Imperialismo',
    summary: 'Fase monopolista e financeira do capitalismo.',
    href: '/glossario/#imperialismo',
    category: 'questao-nacional-colonial',
    categoryTitle: 'Questão Nacional & Colonial',
    token: 'nacional',
    level: 'Intermediário',
    readingTimeMin: 4,
  },
  {
    id: 'trilha:guia-o-capital',
    slug: 'guia-o-capital',
    type: 'trilha',
    title: 'Guia para O Capital',
    summary: 'Percurso estruturado para estudar o Livro I.',
    href: '/trilhas/#guia-o-capital',
    category: 'economia-politica',
    categoryTitle: 'Economia Política',
    token: 'economia',
    readingTimeMin: 300,
  },
];

const SAMPLE_EDGES: GraphEdge[] = [
  { source: 'o-capital-a-mercadoria', target: 'salario-preco-e-lucro', type: 'pre_requisito' },
  { source: 'o-capital-a-mercadoria', target: 'mercadoria', type: 'conceito_chave' },
  { source: 'guia-o-capital', target: 'o-capital-a-mercadoria', type: 'etapa_trilha' },
  { source: 'salario-preco-e-lucro', target: 'o-capital-a-mercadoria', type: 'proximo_topico' },
];

const DIAGNOSTIC_TRACKS: DiagnosticTrackSummary[] = [
  {
    id: 'primeiros-passos',
    titulo: 'Primeiros Passos',
    resumo: 'Roteiro introdutório.',
    perfil: 'total-iniciante',
    perfilLabel: 'Total Iniciante',
    ritmoSugerido: '20 min/dia · conclua em 14 dias',
    duracaoFormatada: '≈ 4 h no total',
    etapasCount: 5,
    token: 'materialismo',
    firstStepHref: '/analises/biografia-karl-marx/',
    firstStepTitle: 'Quem foi Karl Marx',
  },
  {
    id: 'estudo-em-pilulas',
    titulo: 'Estudo em Pílulas',
    resumo: 'Blocos de 15 min/dia.',
    perfil: 'pouco-tempo',
    perfilLabel: 'Pouco Tempo (15 min/dia)',
    ritmoSugerido: '15 min/dia',
    duracaoFormatada: '≈ 3 h no total',
    etapasCount: 5,
    token: 'economia',
    firstStepHref: '/glossario/#mercadoria',
    firstStepTitle: 'O que é uma mercadoria?',
  },
  {
    id: 'guia-o-capital',
    titulo: 'Guia para O Capital',
    resumo: 'Roteiro para o Livro I.',
    perfil: 'intermediario',
    perfilLabel: 'Intermediário',
    ritmoSugerido: '30 min/dia · conclua em 4 semanas',
    duracaoFormatada: '≈ 5 h no total',
    etapasCount: 3,
    token: 'economia',
    firstStepHref: '/analises/como-ler-o-capital/',
    firstStepTitle: 'Como ler O Capital',
  },
  {
    id: 'marxismo-no-seculo-xx',
    titulo: 'Marxismo no Século XX e Sul Global',
    resumo: 'Debates do século XX e Brasil.',
    perfil: 'avancado',
    perfilLabel: 'Avançado',
    ritmoSugerido: '45 min/dia',
    duracaoFormatada: '≈ 6 h no total',
    etapasCount: 5,
    token: 'nacional',
    firstStepHref: '/estudo/o-estado-e-a-revolucao/',
    firstStepTitle: 'Estado e Revolução',
  },
];

describe('Study Tracks logic, persistence & onboarding diagnostic', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.clear();
    clearAllQuizAnswers();
    clearActiveTrack();
  });

  it('recomenda a trilha correta para cada perfil nas 3 perguntas', () => {
    expect(
      recommendStudyTrack({
        familiarity: 'nenhuma',
        timeBudget: '15-min',
        goal: 'fundamentos',
      }).primarySlug,
    ).toBe('estudo-em-pilulas');

    expect(
      recommendStudyTrack({
        familiarity: 'nenhuma',
        timeBudget: '20-30-min',
        goal: 'fundamentos',
      }).primarySlug,
    ).toBe('primeiros-passos');

    expect(
      recommendStudyTrack({
        familiarity: 'alguma',
        timeBudget: '20-30-min',
        goal: 'o-capital',
      }).primarySlug,
    ).toBe('guia-o-capital');

    expect(
      recommendStudyTrack({
        familiarity: 'regular',
        timeBudget: '45-min-mais',
        goal: 'seculo-xx-brasil',
      }).primarySlug,
    ).toBe('marxismo-no-seculo-xx');
  });

  it('persiste, lê, limpa respostas de mini-quiz e integra com backup/limpeza do studyStorage', async () => {
    saveQuizAnswer('primeiros-passos-1', 0, true);
    saveActiveTrack('primeiros-passos');

    expect(readQuizAnswers()['primeiros-passos-1']?.correct).toBe(true);
    expect(readActiveTrack()).toBe('primeiros-passos');

    const storage = createStudyStorage({ indexedDB: null, localStorage: window.localStorage });
    const backup = await storage.exportBackupJson();
    expect(backup).toContain('"activeTrack": "primeiros-passos"');
    expect(backup).toContain('"primeiros-passos-1"');

    await storage.clearAllLocalData();
    expect(readQuizAnswers()).toEqual({});
    expect(readActiveTrack()).toBeNull();

    const imported = await storage.importBackupJson(backup, 'replace');
    expect(imported.ok).toBe(true);
    expect(readActiveTrack()).toBe('primeiros-passos');
    expect(readQuizAnswers()['primeiros-passos-1']?.selectedIndex).toBe(0);

    clearQuizAnswer('primeiros-passos-1');
    expect(readQuizAnswers()['primeiros-passos-1']).toBeUndefined();
  });

  it('pickRandomConcept evita repetir o slug atual quando há alternativas', () => {
    const items = [
      { slug: 'a', title: 'A', href: '/glossario/#a' },
      { slug: 'b', title: 'B', href: '/glossario/#b' },
    ];
    expect(pickRandomConcept(items, 'a', () => 0)?.slug).toBe('b');
    expect(pickRandomConcept(items, 'b', () => 0.99)?.slug).toBe('a');
    expect(pickRandomConcept([], null)).toBeNull();
  });

  it('OnboardingQuiz entrega recomendação em 3 cliques e permite voltar e refazer', () => {
    render(<OnboardingQuiz tracks={DIAGNOSTIC_TRACKS} />);

    expect(screen.getByTestId('diagnostic-step-1')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('diag-q1-alguma'));

    expect(screen.getByTestId('diagnostic-step-2')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('diag-q2-20-30-min'));

    expect(screen.getByTestId('diagnostic-step-3')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('diag-q3-o-capital'));

    const result = screen.getByTestId('diagnostic-result');
    expect(result).toHaveAttribute('data-recommended-slug', 'guia-o-capital');
    expect(screen.getByTestId('diagnostic-open-track')).toHaveAttribute(
      'href',
      '/trilhas/guia-o-capital/',
    );

    fireEvent.click(screen.getByTestId('diagnostic-reset-btn'));
    expect(screen.getByTestId('diagnostic-step-1')).toBeInTheDocument();
  });

  it('StudyQuizCheck salva resposta localmente e restaura após remontagem', () => {
    const quiz = {
      pergunta: 'O que define uma mercadoria?',
      opcoes: ['Produção para troca', 'Consumo próprio'],
      resposta_correta: 0,
      explicacao: 'É produzida para a troca.',
    };

    const { unmount } = render(
      <StudyQuizCheck stepKey="teste-1" reflection="Reflita." quiz={quiz} />,
    );
    fireEvent.click(screen.getByTestId('quiz-option-teste-1-0'));
    expect(screen.getByTestId('track-step-quiz-teste-1')).toHaveAttribute(
      'data-quiz-answered',
      'true',
    );
    expect(screen.getByText(/Correto\./)).toBeInTheDocument();

    unmount();

    render(<StudyQuizCheck stepKey="teste-1" reflection="Reflita." quiz={quiz} />);
    expect(screen.getByTestId('track-step-quiz-teste-1')).toHaveAttribute(
      'data-quiz-answered',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: /Refazer/i }));
    expect(screen.getByTestId('track-step-quiz-teste-1')).toHaveAttribute(
      'data-quiz-answered',
      'false',
    );
  });
});

describe('Knowledge Graph layout engine & interactive views', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState({}, '', '/mapa-do-conhecimento/');
  });

  it('resolve aliases de conceitos da Home e filtra grafo por categoria, tipo e busca', () => {
    expect(resolveGraphSlug(SAMPLE_NODES, 'mercadoria')).toBe('mercadoria');
    expect(resolveGraphSlug(SAMPLE_NODES, 'imperialismo-moderno')).toBe('imperialismo');

    const byCat = filterKnowledgeGraph(SAMPLE_NODES, SAMPLE_EDGES, {
      categories: ['questao-nacional-colonial'],
    });
    expect(byCat.nodes.map((n) => n.slug)).toEqual(['imperialismo']);
    expect(byCat.edges).toHaveLength(0);

    const byQuery = filterKnowledgeGraph(SAMPLE_NODES, SAMPLE_EDGES, { query: 'salario' });
    expect(byQuery.nodes.map((n) => n.slug)).toEqual(['salario-preco-e-lucro']);

    const byCompleted = filterKnowledgeGraph(SAMPLE_NODES, SAMPLE_EDGES, {
      onlyCompleted: true,
      completedSlugs: new Set(['mercadoria']),
    });
    expect(byCompleted.nodes.map((n) => n.slug)).toEqual(['mercadoria']);
  });

  it('gera globo 3D com mini-globos, tamanho proporcional a referências e rotação trackball 360°', () => {
    const globe = computeGlobeGraphLayout(SAMPLE_NODES, SAMPLE_EDGES, 250);
    const globeSecond = computeGlobeGraphLayout(SAMPLE_NODES, SAMPLE_EDGES, 250);
    expect(globe).toEqual(globeSecond);

    // Quanto mais referenciado, maior o raio
    expect(computeReferenceNodeRadius(10, 2)).toBeGreaterThan(computeReferenceNodeRadius(2, 2));
    expect(computeReferenceNodeRadius(4, 1)).toBeGreaterThan(computeReferenceNodeRadius(0, 1));

    const capital = globe.find((n) => n.slug === 'o-capital-a-mercadoria')!;
    const imperialismo = globe.find((n) => n.slug === 'imperialismo')!;
    expect(capital.inDegree).toBeGreaterThan(imperialismo.inDegree);
    expect(capital.radius).toBeGreaterThan(imperialismo.radius);

    // Todos os nós contidos na esfera 3D e associados a hubs de mini-globos
    for (const node of globe) {
      expect(Math.hypot(node.x, node.y, node.z)).toBeLessThanOrEqual(255);
      expect(node.clusterHubSlug).toBeTruthy();
    }

    // Trackball 360°: arrastar para baixo gira a face frontal para baixo; direita gira para direita; diagonal idem
    const front = { x: 0, y: 0, z: 250 };
    const back = { x: 0, y: 0, z: -250 };

    const qDown = applyTrackballDrag(IDENTITY_QUATERNION, 0, 50);
    expect(rotateVectorByQuaternion(front, qDown).y).toBeGreaterThan(20);
    expect(rotateVectorByQuaternion(back, qDown).y).toBeLessThan(-20);

    const qRight = applyTrackballDrag(IDENTITY_QUATERNION, 50, 0);
    expect(rotateVectorByQuaternion(front, qRight).x).toBeGreaterThan(20);

    const qDiag = applyTrackballDrag(IDENTITY_QUATERNION, 40, 40);
    const diagFront = rotateVectorByQuaternion(front, qDiag);
    expect(diagFront.x).toBeGreaterThan(15);
    expect(diagFront.y).toBeGreaterThan(15);

    // quaternionToFacePoint traz qualquer nó 3D diretamente para a frente (+Z)
    const samplePt = { x: 120, y: -90, z: -140 };
    const faceQ = quaternionToFacePoint(samplePt);
    const faced = rotateVectorByQuaternion(samplePt, faceQ);
    expect(Math.abs(faced.x)).toBeLessThan(0.5);
    expect(Math.abs(faced.y)).toBeLessThan(0.5);
    expect(faced.z).toBeGreaterThan(180);

    // Layout 2D projetado e subgrafo local permanecem íntegros
    const projected = computeGlobalGraphLayout(SAMPLE_NODES, SAMPLE_EDGES, 1120, 660);
    for (const node of projected) {
      expect(Number.isFinite(node.x)).toBe(true);
      expect(Number.isFinite(node.y)).toBe(true);
    }

    const sub = extractLocalSubgraph(SAMPLE_NODES, SAMPLE_EDGES, 'o-capital-a-mercadoria');
    expect(sub.center?.slug).toBe('o-capital-a-mercadoria');
    expect(sub.nodes.map((n) => n.slug).sort()).toEqual([
      'guia-o-capital',
      'mercadoria',
      'o-capital-a-mercadoria',
      'salario-preco-e-lucro',
    ]);

    const localPos = computeLocalGraphLayout(
      sub.center!,
      sub.nodes.filter((n) => n.slug !== 'o-capital-a-mercadoria'),
    );
    expect(localPos[0].x).toBe(340);
    expect(localPos[0].y).toBe(170);
  });

  it('GlobalKnowledgeGraph alterna para Modo Lista Acessível, oferece Encaixar vs Tela Cheia e pausa movimento', async () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    render(<GlobalKnowledgeGraph nodes={SAMPLE_NODES} edges={SAMPLE_EDGES} />);
    await waitFor(() => {
      expect(screen.getByTestId('global-graph-canvas')).toBeInTheDocument();
    });

    // Separação explícita entre Encaixar na visualização e Expandir para tela cheia
    expect(screen.getByTestId('graph-fit-view-btn')).toBeInTheDocument();
    const fullscreenBtn = screen.getByTestId('graph-fullscreen-btn');
    expect(screen.getByTestId('global-knowledge-graph')).toHaveAttribute(
      'data-fullscreen',
      'false',
    );
    fireEvent.click(fullscreenBtn);
    expect(screen.getByTestId('global-knowledge-graph')).toHaveAttribute('data-fullscreen', 'true');
    fireEvent.click(fullscreenBtn);
    expect(screen.getByTestId('global-knowledge-graph')).toHaveAttribute(
      'data-fullscreen',
      'false',
    );

    const motionBtn = screen.getByTestId('graph-motion-toggle');
    expect(motionBtn).toHaveAccessibleName(/Pausar movimento/i);
    fireEvent.click(motionBtn);
    expect(motionBtn).toHaveAccessibleName(/Retomar movimento/i);

    // Painel de filtros inicia recolhido e abre sob demanda com chips removíveis
    expect(screen.queryByTestId('graph-filters-panel')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('graph-filters-toggle'));
    expect(screen.getByTestId('graph-filters-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('graph-cat-economia-politica'));
    expect(screen.getByTestId('graph-filters-count')).toHaveTextContent('1');
    expect(screen.getByTestId('graph-active-filter-chips')).toHaveTextContent('Economia Política');
    fireEvent.click(screen.getByTestId('graph-cat-all'));
    fireEvent.click(screen.getByTestId('graph-filters-toggle'));
    expect(screen.queryByTestId('graph-filters-panel')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('graph-mode-list'));
    expect(screen.getByTestId('graph-accessible-list')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('graph-search-input'), { target: { value: 'Imperialismo' } });
    expect(screen.getByText('Imperialismo')).toBeInTheDocument();
  });

  it('LocalKnowledgeGraph renderiza conexões e alterna entre grafo e lista acessível', async () => {
    const sub = extractLocalSubgraph(SAMPLE_NODES, SAMPLE_EDGES, 'o-capital-a-mercadoria');
    render(
      <LocalKnowledgeGraph
        centerSlug="o-capital-a-mercadoria"
        nodes={sub.nodes}
        edges={sub.edges}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('local-knowledge-graph')).toBeInTheDocument();
    });
    expect(screen.getByTestId('local-graph-open-global')).toHaveAttribute(
      'href',
      '/mapa-do-conhecimento/?conceito=o-capital-a-mercadoria',
    );

    fireEvent.click(screen.getByTestId('local-graph-mode-list'));
    expect(screen.getByTestId('local-graph-list')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mercadoria' })).toHaveAttribute(
      'href',
      '/glossario/#mercadoria',
    );
  });

  it('extractCategorySubgraph e computeCategoryGraphLayout posicionam nós reais sem sair dos limites', () => {
    const sub = extractCategorySubgraph(SAMPLE_NODES, SAMPLE_EDGES, 'economia-politica');
    expect(sub.nodes.map((n) => n.slug)).toEqual([
      'o-capital-a-mercadoria',
      'salario-preco-e-lucro',
      'mercadoria',
      'guia-o-capital',
    ]);
    // Aresta duplicada (o-capital <-> salario-preco-e-lucro em duas direções) é deduplicada visualmente
    expect(sub.edges).toHaveLength(3);

    const layout = computeCategoryGraphLayout(sub.nodes, sub.edges, SAMPLE_EDGES, 760, 250);
    expect(layout).toHaveLength(4);
    for (const node of layout) {
      expect(node.x).toBeGreaterThanOrEqual(60);
      expect(node.x).toBeLessThanOrEqual(700);
      expect(node.y).toBeGreaterThanOrEqual(20);
      expect(node.y).toBeLessThanOrEqual(220);
      expect(node.displayLabel.length).toBeGreaterThan(0);
    }
    expect(layout.some((n) => n.showLabelByDefault)).toBe(true);
  });
});
