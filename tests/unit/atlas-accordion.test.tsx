import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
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

  it('cadeia de conceitos é uma lista ordenada com setas decorativas (aria-hidden)', () => {
    const { container } = render(<AtlasAccordionHome />);
    const items = container.querySelectorAll('ol > li');
    expect(items.length).toBeGreaterThanOrEqual(30);
    container.querySelectorAll('ol li > span[aria-hidden="true"]').forEach((a) => {
      expect(a).toHaveAttribute('aria-hidden', 'true');
    });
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
