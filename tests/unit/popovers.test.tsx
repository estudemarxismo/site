import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReadingPopovers } from '../../src/components/islands/ReadingPopovers';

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
