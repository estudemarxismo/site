// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { timelineSchema } from '../../src/lib/content-schemas';
import {
  filterMilestonesByCategory,
  findAdjacentMilestoneSlug,
  findSynchronizedMilestoneSlugs,
  formatYearSpan,
  groupMilestonesByYear,
  resolveInitialMilestoneSlug,
  type TimelineMilestoneItem,
} from '../../src/lib/timeline';
import { DialecticalTimeline } from '../../src/components/islands/DialecticalTimeline';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

const SAMPLE_MILESTONES: TimelineMilestoneItem[] = [
  {
    slug: '1848-manifesto-comunista',
    year: 1848,
    title: 'Publicação do Manifesto do Partido Comunista',
    shortTitle: 'Manifesto Comunista',
    subtitle: 'Marx & Engels',
    summary: 'Síntese programática do materialismo histórico publicada às vésperas de 1848.',
    track: 'teorico',
    category: 'materialismo-historico',
    categoryTitle: 'Materialismo Histórico',
    categoryShortTitle: 'Materialismo',
    token: 'materialismo',
    publicationPlace: 'Londres, fev. 1848',
    highlightConcept: 'Luta de Classes',
    impact: 'Síntese programática',
    concepts: [
      {
        slug: 'luta-de-classes',
        title: 'Luta de classes',
        href: '/glossario/#luta-de-classes',
        type: 'glossario',
        typeLabel: 'Verbete',
      },
    ],
    relatedWorks: [
      {
        slug: 'manifesto-do-partido-comunista',
        title: 'Manifesto do Partido Comunista',
        href: '/estudo/manifesto-do-partido-comunista/',
        type: 'texto',
        typeLabel: 'Texto',
      },
    ],
    relatedTimelineSlugs: ['1848-revolucoes-europeias'],
    primaryCta: { label: 'Ler obra completa', href: '/estudo/manifesto-do-partido-comunista/' },
    isotype: {
      variant: 'polarity',
      titulo_explorador: '1848 · Manifesto Comunista — Polarização de Classes',
      relacao: 'Contradição estrutural',
      polo_a: {
        rotulo: 'Burguesia',
        subrotulo: 'Meios de produção',
        quantidade: 2,
        icone: 'factory',
        nota: 'Controla o capital produtivo.',
      },
      polo_b: {
        rotulo: 'Proletariado',
        subrotulo: 'Força de trabalho',
        quantidade: 6,
        icone: 'worker',
        nota: 'Vende sua força de trabalho.',
      },
      sintese: 'A história de toda sociedade até hoje é a história das lutas de classes.',
    },
  },
  {
    slug: '1848-revolucoes-europeias',
    year: 1848,
    title: 'Revoluções Europeias (Primavera dos Povos)',
    shortTitle: 'Revoluções Europeias',
    subtitle: 'Primavera dos Povos',
    summary: 'Onda revolucionária continental que revelou o antagonismo entre classes.',
    track: 'historico',
    category: 'historia-movimentos',
    categoryTitle: 'História & Movimentos',
    categoryShortTitle: 'História',
    token: 'historia',
    publicationPlace: 'Europa, 1848',
    highlightConcept: 'Insurreição Operária',
    impact: 'Entrada autônoma da classe operária',
    concepts: [],
    relatedWorks: [],
    relatedTimelineSlugs: ['1848-manifesto-comunista'],
    primaryCta: { label: 'Ler obra completa', href: '/estudo/manifesto-do-partido-comunista/' },
    isotype: {
      variant: 'sequence',
      titulo_explorador: '1848 · Revoluções Europeias — Da Crise às Barricadas',
      etapas: [
        {
          rotulo: 'Crise Material',
          subrotulo: '1846–1847',
          icone: 'scale',
          nota: 'Crise agrária e industrial combinadas.',
        },
        {
          rotulo: 'Barricadas',
          subrotulo: 'Fev.–Mar. 1848',
          icone: 'barricade',
          nota: 'Levantes populares derrubam monarquias.',
        },
        {
          rotulo: 'Divisor de Classes',
          subrotulo: 'Junho de 1848',
          icone: 'assembly',
          nota: 'A classe operária afirma autonomia política.',
        },
      ],
    },
  },
  {
    slug: '1867-o-capital-livro-1',
    year: 1867,
    title: 'Publicação de O Capital, Livro I',
    shortTitle: 'O Capital Vol. I',
    subtitle: 'Karl Marx',
    summary: 'Análise científica da mercadoria, da jornada de trabalho e da mais-valia.',
    track: 'teorico',
    category: 'economia-politica',
    categoryTitle: 'Economia Política',
    categoryShortTitle: 'Economia',
    token: 'economia',
    publicationPlace: 'Hamburgo, 1867',
    highlightConcept: 'Mais-Valia Absoluta & Relativa',
    impact: 'Crítica da Economia Política',
    concepts: [],
    relatedWorks: [
      {
        slug: 'o-capital-a-mercadoria',
        title: 'O Capital, Livro I — Capítulo I',
        href: '/estudo/o-capital-a-mercadoria/',
        type: 'texto',
        typeLabel: 'Texto',
      },
    ],
    relatedTimelineSlugs: [],
    primaryCta: { label: 'Ler obra completa', href: '/estudo/o-capital-a-mercadoria/' },
    isotype: {
      variant: 'workday',
      titulo_explorador: '1867 · O Capital — Jornada de Trabalho e Mais-Valia',
      total_horas: 12,
      horas_necessarias: 6,
      rotulo_necessario: 'Trabalho Necessário',
      subrotulo_necessario: '6h · Reprodução da força de trabalho',
      rotulo_excedente: 'Trabalho Excedente / Mais-Valia',
      subrotulo_excedente: '6h · Valor apropriado',
      legenda_pago: '6h · Trabalho Pago',
      legenda_nao_pago: '6h · Trabalho Não-Pago (Total: 12h)',
    },
  },
];

describe('timeline logic & schema (Issue #12)', () => {
  it('agrupa marcos do mesmo ano em colunas sincronizadas e prioriza teórico antes de histórico', () => {
    const cols = groupMilestonesByYear(SAMPLE_MILESTONES);
    expect(cols).toHaveLength(2);
    expect(cols[0].year).toBe(1848);
    expect(cols[0].hasBothTracks).toBe(true);
    expect(cols[0].theoretical).toHaveLength(1);
    expect(cols[0].historical).toHaveLength(1);
    expect(cols[1].year).toBe(1867);
    expect(cols[1].hasBothTracks).toBe(false);
  });

  it('filtra por categoria, navega cronologicamente e identifica pares dialéticos', () => {
    const econ = filterMilestonesByCategory(SAMPLE_MILESTONES, 'economia-politica');
    expect(econ.map((m) => m.slug)).toEqual(['1867-o-capital-livro-1']);

    expect(resolveInitialMilestoneSlug(SAMPLE_MILESTONES)).toBe('1867-o-capital-livro-1');
    expect(resolveInitialMilestoneSlug(SAMPLE_MILESTONES, '#1848-revolucoes-europeias')).toBe(
      '1848-revolucoes-europeias',
    );

    expect(
      findAdjacentMilestoneSlug(SAMPLE_MILESTONES, '1848-manifesto-comunista', 1),
    ).toBe('1848-revolucoes-europeias');
    expect(
      findAdjacentMilestoneSlug(SAMPLE_MILESTONES, '1867-o-capital-livro-1', -1),
    ).toBe('1848-revolucoes-europeias');

    const synced = findSynchronizedMilestoneSlugs(SAMPLE_MILESTONES, '1848-manifesto-comunista');
    expect(synced.has('1848-revolucoes-europeias')).toBe(true);
    expect(formatYearSpan(1929, 1935)).toBe('1929–1935');
    expect(formatYearSpan(1867)).toBe('1867');
  });

  it('rejeita diagrama ISOTYPE workday com horas_necessarias >= total_horas', () => {
    const bad = timelineSchema.safeParse({
      ano: 1867,
      titulo: 'O Capital',
      trilha_temporal: 'teorico',
      resumo: 'Análise crítica da produção capitalista e da mais-valia.',
      categoria_principal: 'economia-politica',
      explorador_isotype: {
        variant: 'workday',
        titulo_explorador: 'Jornada inválida',
        total_horas: 8,
        horas_necessarias: 8,
        rotulo_necessario: 'Necessário',
        subrotulo_necessario: '8h',
        rotulo_excedente: 'Excedente',
        subrotulo_excedente: '0h',
        legenda_pago: '8h',
        legenda_nao_pago: '0h',
      },
      status: 'publicado',
      licenca: 'CC BY-SA 4.0',
      fonte_nome: 'Autoral — Estude Marxismo',
      revisao_direitos_autorais: true,
    });
    expect(bad.success).toBe(false);
  });
});

describe('DialecticalTimeline component (Issue #12)', () => {
  it('inicia com 1867 · O Capital selecionado, renderiza Explorador ISOTYPE workday e alterna por clique, filtro e teclado', () => {
    render(<DialecticalTimeline milestones={SAMPLE_MILESTONES} />);

    const explorer = screen.getByTestId('isotype-explorer-panel');
    expect(explorer).toHaveAttribute('data-active-milestone', '1867-o-capital-livro-1');
    expect(explorer.textContent).toContain('Síntese Visual');
    expect(within(explorer).getByTestId('isotype-explorer-workday')).toBeTruthy();
    expect(within(explorer).getByTestId('explorer-primary-cta').getAttribute('href')).toBe(
      '/estudo/o-capital-a-mercadoria/',
    );

    // Clicar diretamente na zona direita (Mais-Valia) do esquema SVG atualiza o destaque e o card explicativo
    const surplusZone = within(explorer).getByTestId('workday-zone-surplus');
    fireEvent.click(surplusZone);
    expect(surplusZone.getAttribute('aria-pressed')).toBe('true');
    expect(within(explorer).getByTestId('visual-synthesis-callout').textContent).toContain(
      'apropriado pelo capital como mais-valia',
    );
    // Pressionar Enter novamente no elemento SVG restaura a visão completa
    fireEvent.keyDown(surplusZone, { key: 'Enter' });
    expect(surplusZone.getAttribute('aria-pressed')).toBe('false');

    // Seleciona marco 1848 (Manifesto) na trilha desktop e confirma par dialético + clique direto no polo SVG
    const desktopRail = screen.getByTestId('timeline-desktop-rail');
    const manifestoBtn = desktopRail.querySelector<HTMLButtonElement>(
      '[data-milestone-slug="1848-manifesto-comunista"]',
    );
    expect(manifestoBtn).not.toBeNull();
    fireEvent.click(manifestoBtn!);

    const updatedExplorer = screen.getByTestId('isotype-explorer-panel');
    expect(updatedExplorer).toHaveAttribute('data-active-milestone', '1848-manifesto-comunista');
    expect(within(updatedExplorer).getByTestId('isotype-explorer-polarity')).toBeTruthy();
    fireEvent.click(within(updatedExplorer).getByTestId('polarity-pole-a'));
    expect(within(updatedExplorer).getByTestId('visual-synthesis-callout').textContent).toContain(
      'Controla o capital produtivo',
    );

    // Navegação por teclado (ArrowRight) vai para 1848 Revoluções Europeias (diagrama sequence) e clica na etapa 02
    fireEvent.keyDown(manifestoBtn!, { key: 'ArrowRight' });
    const seqExplorer = screen.getByTestId('isotype-explorer-panel');
    expect(seqExplorer).toHaveAttribute('data-active-milestone', '1848-revolucoes-europeias');
    expect(within(seqExplorer).getByTestId('isotype-explorer-sequence')).toBeTruthy();
    fireEvent.click(within(seqExplorer).getByTestId('sequence-step-1'));
    expect(within(seqExplorer).getByTestId('visual-synthesis-callout').textContent).toContain(
      'Levantes populares derrubam monarquias',
    );

    // Filtro por categoria Economia mostra apenas 1 marco e atualiza o contador
    fireEvent.click(screen.getByRole('button', { name: /^Economia$/i }));
    expect(screen.getByTestId('timeline-count').textContent).toContain('1 marco');
    expect(screen.getByTestId('isotype-explorer-panel')).toHaveAttribute(
      'data-active-milestone',
      '1867-o-capital-livro-1',
    );
  });

  it('mobile: permite fechar o marco aberto sem precisar abrir outro e reabrir ao tocar novamente', () => {
    render(<DialecticalTimeline milestones={SAMPLE_MILESTONES} />);

    const mobileList = screen.getByTestId('timeline-mobile-list');
    const capitalBtn = mobileList.querySelector<HTMLButtonElement>(
      '[data-mobile-milestone="1867-o-capital-livro-1"]',
    );
    expect(capitalBtn).not.toBeNull();
    expect(capitalBtn?.getAttribute('aria-expanded')).toBe('true');
    expect(within(mobileList).getByTestId('mobile-isotype-explorer')).toBeTruthy();

    // Tocar no marco já aberto fecha-o sem abrir nenhum outro
    fireEvent.click(capitalBtn!);
    expect(capitalBtn?.getAttribute('aria-expanded')).toBe('false');
    expect(within(mobileList).queryByTestId('mobile-isotype-explorer')).toBeNull();
    expect(mobileList.querySelectorAll('[aria-expanded="true"]')).toHaveLength(0);

    // Tocar novamente reabre o marco
    fireEvent.click(capitalBtn!);
    expect(capitalBtn?.getAttribute('aria-expanded')).toBe('true');
    expect(within(mobileList).getByTestId('mobile-isotype-explorer')).toBeTruthy();
  });
});
