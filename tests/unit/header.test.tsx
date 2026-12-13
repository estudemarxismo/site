import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeToggle } from '../../src/components/islands/ThemeToggle';
import { SearchTrigger, isSearchShortcut, OPEN_SEARCH_EVENT } from '../../src/components/islands/SearchTrigger';
import { NAV_ITEMS, isCurrent } from '../../src/data/navigation';

describe('ThemeToggle', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = '';
  });

  it('aplica e persiste o tema escolhido', async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    await user.click(screen.getByRole('radio', { name: 'Sépia' }));
    expect(document.documentElement.classList.contains('sepia')).toBe(true);
    expect(window.localStorage.getItem('estudemarxismo:theme')).toBe('sepia');
    expect(screen.getByRole('radio', { name: 'Sépia' })).toHaveAttribute('aria-checked', 'true');

    await user.click(screen.getByRole('radio', { name: 'Arquivo' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('sepia')).toBe(false);
  });

  it('restaura o tema salvo ao montar', () => {
    window.localStorage.setItem('estudemarxismo:theme', 'dark');
    render(<ThemeToggle />);
    expect(screen.getByRole('radio', { name: 'Arquivo' })).toHaveAttribute('aria-checked', 'true');
  });
});

describe('SearchTrigger', () => {
  it('reconhece Ctrl/⌘+K', () => {
    expect(isSearchShortcut({ key: 'k', metaKey: true, ctrlKey: false })).toBe(true);
    expect(isSearchShortcut({ key: 'K', metaKey: false, ctrlKey: true })).toBe(true);
    expect(isSearchShortcut({ key: 'k', metaKey: false, ctrlKey: false })).toBe(false);
  });

  it('dispara o evento de abertura por clique e por atalho', async () => {
    const user = userEvent.setup();
    let count = 0;
    const handler = () => {
      count += 1;
    };
    window.addEventListener(OPEN_SEARCH_EVENT, handler);
    render(<SearchTrigger />);
    await user.click(screen.getByRole('button', { name: /Buscar/ }));
    await user.keyboard('{Control>}k{/Control}');
    window.removeEventListener(OPEN_SEARCH_EVENT, handler);
    expect(count).toBe(2);
  });
});

describe('navegação', () => {
  it('usa o rótulo "Início", agrupa acervos em "Conteúdos" e marca a rota atual', () => {
    expect(NAV_ITEMS).toHaveLength(5);
    expect(NAV_ITEMS[0].label).toBe('Início');
    expect(NAV_ITEMS[1]).toEqual({ label: 'Conteúdos', href: '/textos/' });
    expect(NAV_ITEMS.map((n) => n.label)).not.toContain('Atlas');
    expect(isCurrent('/', '/')).toBe(true);
    expect(isCurrent('/', '/trilhas/')).toBe(false);
    expect(isCurrent('/textos/', '/textos/')).toBe(true);
    expect(isCurrent('/textos/', '/classicos/')).toBe(true);
    expect(isCurrent('/textos/', '/estudo/o-capital-a-mercadoria/')).toBe(true);
    expect(isCurrent('/textos/', '/analises/como-ler-o-capital/')).toBe(true);
    expect(isCurrent('/textos/', '/trilhas/')).toBe(true);
    expect(isCurrent('/textos/', '/glossario/')).toBe(true);
    expect(isCurrent('/sobre/', '/sobre/')).toBe(true);
  });
});
