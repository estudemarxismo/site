import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GlossaryPopover } from '../../src/components/islands/GlossaryPopover';
import { FootnotePopover } from '../../src/components/islands/FootnotePopover';
import { ReadingPopovers } from '../../src/components/islands/ReadingPopovers';

describe('GlossaryPopover', () => {
  it('abre definição do glossário ao clicar no ?, fecha com Escape e gera IDs únicos para termos repetidos', async () => {
    const user = userEvent.setup();
    render(
      <p>
        Primeiro <GlossaryPopover termId="mais-valia">mais-valia</GlossaryPopover> e segundo{' '}
        <GlossaryPopover termId="mais-valia">mais-valia</GlossaryPopover>.
      </p>,
    );

    const buttons = screen.getAllByRole('button', { name: /Ver significado de Mais-valia/i });
    expect(buttons).toHaveLength(2);

    await user.click(buttons[0]);
    const dialog1Id = buttons[0].getAttribute('aria-controls');
    expect(dialog1Id).toBeTruthy();
    expect(screen.getByRole('dialog')).toHaveTextContent(/Valor excedente criado/i);
    expect(screen.getByRole('link', { name: /Ver verbete/i })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.click(buttons[1]);
    const dialog2Id = buttons[1].getAttribute('aria-controls');
    expect(dialog2Id).toBeTruthy();
    expect(dialog2Id).not.toBe(dialog1Id);
  });

  it('aceita definição pontual inline para palavras incomuns sem verbete no glossário', async () => {
    const user = userEvent.setup();
    render(
      <GlossaryPopover definition="Relativo a algo ilusório ou espectral.">
        fantasmagórica
      </GlossaryPopover>,
    );

    await user.click(screen.getByRole('button', { name: /Ver significado de fantasmagórica/i }));
    expect(screen.getByRole('dialog')).toHaveTextContent(/ilusório ou espectral/i);
    expect(screen.queryByRole('link', { name: /Ver verbete/i })).not.toBeInTheDocument();
  });
});

describe('FootnotePopover', () => {
  it('abre nota de rodapé em popup e oferece link para o rodapé', async () => {
    const user = userEvent.setup();
    render(
      <FootnotePopover number={1} footnoteId="nota-1">
        Texto explicativo da nota 1.
      </FootnotePopover>,
    );

    await user.click(screen.getByRole('button', { name: /\[1\]/ }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Texto explicativo da nota 1.');
    expect(screen.getByRole('link', { name: /Ir para a nota no rodapé/i })).toHaveAttribute(
      'href',
      '#nota-1',
    );
  });
});

describe('ReadingPopovers (delegação sobre HTML estático)', () => {
  it('abre balão para gatilhos [data-glossary-trigger] e notas a[role="doc-noteref"]', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <article id="texto-estudo">
          <p>
            <span className="glossary-term">fetichismo</span>
            <button
              type="button"
              data-glossary-trigger=""
              data-glossary-title="Fetichismo"
              data-glossary-category="Teoria Crítica"
              data-glossary-def="Relações sociais aparecem como coisas."
              aria-expanded="false"
            >
              ?
            </button>
            <a href="#nota-1" role="doc-noteref">
              [1]
            </a>
          </p>
          <ol>
            <li id="nota-1" role="doc-footnote">
              Referência bibliográfica completa. <a href="#ref-1">↩</a>
            </li>
          </ol>
        </article>
        <ReadingPopovers />
      </div>,
    );

    await user.click(screen.getByRole('button', { name: '?' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Relações sociais aparecem como coisas.');

    await user.click(screen.getByText('[1]'));
    expect(screen.getByRole('dialog')).toHaveTextContent('Referência bibliográfica completa.');
    expect(screen.getByRole('dialog')).not.toHaveTextContent('↩');
  });
});
