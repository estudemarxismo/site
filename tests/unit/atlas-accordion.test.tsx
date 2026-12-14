import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AtlasAccordionHome } from '../../src/components/islands/AtlasAccordionHome';
import { SECTIONS } from '../../src/data/sections';

describe('AtlasAccordionHome', () => {
  beforeEach(() => window.localStorage.clear());

  it('renderiza 6 seções como botões com aria-expanded e apenas uma aberta', () => {
    render(<AtlasAccordionHome />);
    const buttons = screen.getAllByRole('button', { expanded: undefined });
    expect(buttons).toHaveLength(6);
    const expanded = buttons.filter((b) => b.getAttribute('aria-expanded') === 'true');
    expect(expanded).toHaveLength(1);
    expect(expanded[0]).toHaveAccessibleName(/Materialismo Histórico/);
  });

  it('abre outra seção ao clicar e fecha a anterior', async () => {
    const user = userEvent.setup();
    render(<AtlasAccordionHome />);
    await user.click(screen.getByRole('button', { name: /Economia Política/ }));
    expect(screen.getByRole('button', { name: /Economia Política/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('button', { name: /Materialismo Histórico/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(window.localStorage.getItem('estudemarxismo:last-section')).toBe('economia-politica');
  });

  it('restaura a última seção visitada ao carregar', async () => {
    window.localStorage.setItem('estudemarxismo:last-section', 'teoria-critica');
    render(<AtlasAccordionHome />);
    expect(await screen.findByRole('button', { name: /Teoria Crítica/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('abre a primeira seção quando não há visita anterior ou o valor é inválido', () => {
    window.localStorage.setItem('estudemarxismo:last-section', 'inexistente');
    render(<AtlasAccordionHome />);
    expect(screen.getByRole('button', { name: /Materialismo Histórico/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('permite fechar a seção aberta sem abrir outra e reabri-la', async () => {
    const user = userEvent.setup();
    render(<AtlasAccordionHome />);
    const eco = screen.getByRole('button', { name: /Materialismo Histórico/ });
    await user.click(eco);
    expect(screen.queryAllByRole('button', { expanded: true })).toHaveLength(0);
    await user.click(eco);
    expect(eco).toHaveAttribute('aria-expanded', 'true');
  });

  it('exibe mini-grafo SVG por seção com nós clicáveis, arestas decorativas e link para o Mapa', () => {
    const { container } = render(<AtlasAccordionHome />);
    const graphs = container.querySelectorAll('[data-testid="category-mini-graph"]');
    expect(graphs).toHaveLength(6);
    const nodes = container.querySelectorAll('a[data-graph-node]');
    expect(nodes.length).toBeGreaterThanOrEqual(30);
    // Camadas de arestas e rótulos ficam ocultas da árvore de acessibilidade para evitar ruído e WCAG 2.5.3
    const hiddenLayers = container.querySelectorAll('svg g[aria-hidden="true"]');
    expect(hiddenLayers.length).toBeGreaterThanOrEqual(12);
    expect(
      screen.getByTestId('open-map-category-materialismo-historico'),
    ).toHaveAttribute('href', '/mapa-do-conhecimento/?categoria=materialismo-historico');
  });

  it('consome nós reais da categoria e atualiza o inspetor ao focar um nó do grafo', async () => {
    const sampleNodes = [
      {
        id: 'texto:manifesto-do-partido-comunista',
        slug: 'manifesto-do-partido-comunista',
        type: 'texto' as const,
        title: 'Manifesto do Partido Comunista — Estudo Introdutório',
        shortTitle: 'Manifesto Comunista',
        summary: 'Síntese fundacional da concepção materialista da história.',
        href: '/estudo/manifesto-do-partido-comunista/',
        category: 'materialismo-historico' as const,
        categoryTitle: 'Materialismo Histórico',
        token: 'materialismo' as const,
      },
      {
        id: 'glossario:luta-de-classes',
        slug: 'luta-de-classes',
        type: 'glossario' as const,
        title: 'Luta de classes',
        summary: 'Motor das transformações históricas nas sociedades de classe.',
        href: '/glossario/#luta-de-classes',
        category: 'materialismo-historico' as const,
        categoryTitle: 'Materialismo Histórico',
        token: 'materialismo' as const,
      },
    ];
    const sampleEdges = [
      {
        source: 'manifesto-do-partido-comunista',
        target: 'luta-de-classes',
        type: 'conceito_chave' as const,
      },
    ];

    render(<AtlasAccordionHome graphNodes={sampleNodes} graphEdges={sampleEdges} />);
    const workLink = screen.getByRole('link', { name: 'Manifesto Comunista' });
    expect(workLink).toHaveAttribute('href', '/estudo/manifesto-do-partido-comunista/');
    fireEvent.focus(workLink);
    expect(screen.getByTestId('category-graph-inspector-materialismo-historico')).toHaveTextContent(
      'Manifesto do Partido Comunista — Estudo Introdutório',
    );
  });

  it('navega entre seções com setas, Home e End', async () => {
    const user = userEvent.setup();
    render(<AtlasAccordionHome />);
    const first = screen.getByRole('button', { name: /Materialismo Histórico/ });
    first.focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: /Economia Política/ })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('button', { name: /Questão Nacional/ })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(first).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('button', { name: /Questão Nacional/ })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(first).toHaveFocus();
  });

  it('painéis fechados ficam inertes e o aberto expõe a cadeia de conceitos', () => {
    const { container } = render(<AtlasAccordionHome />);
    const panels = container.querySelectorAll('[role="region"]');
    expect(panels).toHaveLength(6);
    const inert = Array.from(panels).filter((p) => p.hasAttribute('inert'));
    expect(inert).toHaveLength(5);
    expect(screen.getByRole('link', { name: 'Modo de Produção' })).toBeInTheDocument();
  });
});

describe('dados das seções', () => {
  it('possui 6 seções numeradas, com tokens únicos e sem "prancha"', () => {
    expect(SECTIONS.map((s) => s.number)).toEqual(['01', '02', '03', '04', '05', '06']);
    expect(new Set(SECTIONS.map((s) => s.token)).size).toBe(6);
    expect(JSON.stringify(SECTIONS).toLowerCase()).not.toContain('prancha');
  });
});
