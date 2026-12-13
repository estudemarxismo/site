import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FocusModeController } from '../../src/components/islands/FocusModeController';
import { READING_PREFS_STORAGE_KEY } from '../../src/lib/reading-prefs';

describe('FocusModeController', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = '';
    document.documentElement.style.removeProperty('--reading-font-size');
    document.documentElement.style.removeProperty('--reading-line-height');
  });

  it('alterna Modo Foco por clique, tecla F e Escape (ignorando inputs)', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <input aria-label="Campo teste" />
        <FocusModeController />
      </div>,
    );

    const input = screen.getByLabelText('Campo teste');
    await user.click(input);
    await user.keyboard('f');
    expect(document.documentElement.classList.contains('focus-mode')).toBe(false);

    input.blur();
    await user.keyboard('f');
    expect(document.documentElement.classList.contains('focus-mode')).toBe(true);

    await user.keyboard('{Escape}');
    expect(document.documentElement.classList.contains('focus-mode')).toBe(false);
  });

  it('controla tamanho da fonte (A-/A+), espaçamento e persiste em localStorage', async () => {
    const user = userEvent.setup();
    render(<FocusModeController />);

    const plus = screen.getByRole('button', { name: /Aumentar tamanho da fonte/ });
    const minus = screen.getByRole('button', { name: /Diminuir tamanho da fonte/ });
    const spacing = screen.getByRole('button', { name: 'Alternar espaçamento entre linhas' });

    await user.click(plus);
    expect(document.documentElement.style.getPropertyValue('--reading-font-size')).toBe('23px');
    expect(plus).toBeDisabled();

    await user.click(minus);
    await user.click(minus);
    expect(document.documentElement.style.getPropertyValue('--reading-font-size')).toBe('19px');
    expect(minus).toBeDisabled();

    await user.click(spacing);
    expect(document.documentElement.style.getPropertyValue('--reading-line-height')).toBe('1.85');
    expect(JSON.parse(window.localStorage.getItem(READING_PREFS_STORAGE_KEY) ?? '{}')).toEqual({
      fontSize: 19,
      lineHeight: 'relaxed',
      toolbarMode: 'visible',
    });
  });

  it('ativa Lanterna de Leitura por clique ou tecla L e marca o parágrafo em foco', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <article id="texto-estudo">
          <div className="reading-prose">
            <p data-testid="p1">Primeiro parágrafo</p>
            <p data-testid="p2">Segundo parágrafo</p>
          </div>
        </article>
        <FocusModeController />
      </div>,
    );

    await user.keyboard('l');
    expect(document.documentElement.classList.contains('focus-lantern-active')).toBe(true);

    await user.click(screen.getByTestId('p2'));
    expect(screen.getByTestId('p2')).toHaveClass('is-focused-block');
    expect(screen.getByTestId('p1')).not.toHaveClass('is-focused-block');

    await user.keyboard('l');
    expect(document.documentElement.classList.contains('focus-lantern-active')).toBe(false);
  });

  it('permite ocultar a barra ao rolar ou ocultar sempre e reabrir pelo botão discreto', async () => {
    const user = userEvent.setup();
    render(<FocusModeController />);

    await user.click(screen.getByRole('button', { name: 'Ocultar barra durante a rolagem' }));
    expect(screen.getByTestId('focus-toolbar')).toHaveAttribute('data-toolbar-mode', 'auto-hide');

    await user.click(screen.getByRole('button', { name: 'Ocultar barra sempre' }));
    expect(screen.getByTestId('focus-toolbar')).toHaveAttribute('data-hidden', 'true');
    const restore = screen.getByTestId('restore-focus-toolbar');
    expect(restore).toBeInTheDocument();

    await user.click(restore);
    expect(screen.getByTestId('focus-toolbar')).toHaveAttribute('data-hidden', 'false');
  });

  it('troca tema na barra flutuante e persiste em localStorage', async () => {
    const user = userEvent.setup();
    render(<FocusModeController />);

    await user.click(screen.getByRole('radio', { name: 'Tema Sépia' }));
    expect(document.documentElement.classList.contains('sepia')).toBe(true);
    expect(window.localStorage.getItem('estudemarxismo:theme')).toBe('sepia');
  });
});
