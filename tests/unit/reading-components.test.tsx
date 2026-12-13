import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChronoRuler } from '../../src/components/islands/ChronoRuler';
import { ReadingActions, TOGGLE_TOC_EVENT } from '../../src/components/islands/ReadingActions';
import { SectionMinimap } from '../../src/components/islands/SectionMinimap';
import type { ReadingHeading } from '../../src/lib/reading';

const HEADINGS: readonly ReadingHeading[] = [
  { id: 'sec-1', text: 'Os dois fatores da mercadoria', depth: 2 },
  { id: 'sec-1-1', text: 'Valor de uso', depth: 3 },
  { id: 'sec-2', text: 'O duplo caráter do trabalho', depth: 2 },
];

describe('ChronoRuler', () => {
  it('renderiza barra de progresso acessível e destaca o ano da obra', () => {
    render(
      <ChronoRuler
        sectionNumber="02"
        sectionTitle="Economia Política"
        shortTitle="O Capital · Cap. I"
        year={1867}
        token="economia"
      />,
    );
    const bar = screen.getByRole('progressbar', { name: 'Progresso de leitura' });
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(screen.getByText('1867')).toHaveAttribute('aria-current', 'date');
  });
});

describe('ReadingActions', () => {
  const writeText = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    writeText.mockClear();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  });

  it('copia citação ABNT e anuncia confirmação acessível', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    render(<ReadingActions author="Karl Marx" title="O Capital" year={1867} />);
    await user.click(screen.getByRole('button', { name: /Copiar citação \(ABNT\)/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('MARX, Karl. O Capital. 1867.');
    expect(screen.getByRole('status')).toHaveTextContent(/ABNT/i);
  });

  it('dispara impressão e alternância do Sumário', async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    const tocSpy = vi.fn();
    window.addEventListener(TOGGLE_TOC_EVENT, tocSpy);

    render(<ReadingActions author="Karl Marx" title="O Capital" year={1867} />);
    await user.click(screen.getByRole('button', { name: /Imprimir apostila/i }));
    await user.click(screen.getByRole('button', { name: /Sumário/i }));

    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(tocSpy).toHaveBeenCalledTimes(1);

    window.removeEventListener(TOGGLE_TOC_EVENT, tocSpy);
    printSpy.mockRestore();
  });

  it('agrupa h2/h3 + 1º parágrafo no beforeprint e restaura o DOM no afterprint (proteção contra títulos órfãos)', () => {
    render(
      <article id="texto-estudo">
        <ReadingActions author="Karl Marx" title="O Capital" year={1867} />
        <div className="reading-prose">
          <h2>Seção A</h2>
          <p>Primeiro parágrafo da seção A.</p>
          <p>Segundo parágrafo.</p>
        </div>
      </article>,
    );

    window.dispatchEvent(new Event('beforeprint'));
    const groups = document.querySelectorAll('.print-heading-group');
    expect(groups).toHaveLength(1);
    expect(groups[0].querySelector('h2')).not.toBeNull();
    expect(groups[0].querySelector('p')?.textContent).toBe('Primeiro parágrafo da seção A.');

    window.dispatchEvent(new Event('afterprint'));
    expect(document.querySelectorAll('.print-heading-group')).toHaveLength(0);
    expect(document.querySelector('.reading-prose > h2')).not.toBeNull();
  });
});

describe('SectionMinimap', () => {
  const writeText = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    writeText.mockClear();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  });

  it('renderiza traços geométricos e abre/fecha o Sumário por clique, tecla T e Escape', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    const { container } = render(<SectionMinimap headings={HEADINGS} token="economia" />);

    expect(container.querySelectorAll('[data-minimap-tick]')).toHaveLength(3);
    expect(screen.queryByRole('navigation', { name: 'Sumário do texto' })).not.toBeInTheDocument();

    // Abre pela tecla T
    await user.keyboard('t');
    expect(screen.getByRole('navigation', { name: 'Sumário do texto' })).toBeInTheDocument();

    // Copia link direto de uma seção
    await user.click(screen.getByRole('button', { name: /Copiar link da seção Valor de uso/i }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('#sec-1-1'));

    // Fecha por Escape
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('navigation', { name: 'Sumário do texto' })).not.toBeInTheDocument();
  });
});
