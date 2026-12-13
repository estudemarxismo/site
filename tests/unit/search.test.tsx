import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchModal } from '../../src/components/islands/SearchModal';
import { OPEN_SEARCH_EVENT } from '../../src/components/islands/SearchTrigger';
import {
  EMPTY_SEARCH_FILTERS,
  buildPagefindFilters,
  countActiveFilters,
  normalizePortugueseText,
  parseHighlightedExcerpt,
  searchFallbackRecords,
  type FallbackSearchRecord,
  type SearchEngine,
} from '../../src/lib/search';

const SAMPLE_RECORDS: FallbackSearchRecord[] = [
  {
    id: 'texto:o-capital-a-mercadoria',
    url: '/estudo/o-capital-a-mercadoria/',
    title: 'O Capital, Livro I — Capítulo I: A Mercadoria',
    summary: 'Estudo orientado sobre valor de uso, valor de troca e fetichismo da mercadoria.',
    body: 'O fetichismo da mercadoria oculta relações sociais históricas e introduz a mais-valia.',
    tipo: 'Texto',
    categoria: 'Economia Política',
    nivel: 'Intermediário',
    autor: 'Karl Marx',
    ano: '1867',
  },
  {
    id: 'texto:salario-preco-e-lucro',
    url: '/estudo/salario-preco-e-lucro/',
    title: 'Salário, Preço e Lucro — Ponte para O Capital',
    summary: 'Conferência de 1865 explicando salários, força de trabalho e mais-valia.',
    body: 'A diferença entre valor novo e salário forma a mais-valia.',
    tipo: 'Texto',
    categoria: 'Economia Política',
    nivel: 'Iniciante',
    autor: 'Karl Marx',
    ano: '1865',
  },
  {
    id: 'analise:como-ler-o-capital',
    url: '/analises/como-ler-o-capital/',
    title: 'Como ler O Capital sem se perder na Seção I',
    summary: 'Guia metodológico prático para a primeira leitura do Livro I.',
    body: 'Roteiro inicial conectando mercadoria, fetichismo e mais-valia.',
    tipo: 'Análise',
    categoria: 'Economia Política',
    nivel: 'Iniciante',
    autor: 'Equipe Estude Marxismo',
    ano: '2026',
  },
];

describe('search utilities (PT-BR, filtros e highlight seguro)', () => {
  it('normaliza acentuação e pontuação em PT-BR', () => {
    expect(normalizePortugueseText('Salário, Preço & História!')).toBe('salario preco historia');
    expect(normalizePortugueseText('Mais-valia')).toBe('mais valia');
  });

  it('converte excerpts com <mark> em segmentos seguros removendo tags perigosas', () => {
    const segments = parseHighlightedExcerpt(
      'Análise do <mark>fetichismo</mark> &amp; <script>alert(1)</script>da <mark>mercadoria</mark>.',
    );
    expect(segments).toEqual([
      { text: 'Análise do ', highlighted: false },
      { text: 'fetichismo', highlighted: true },
      { text: ' & alert(1)da ', highlighted: false },
      { text: 'mercadoria', highlighted: true },
      { text: '.', highlighted: false },
    ]);
  });

  it('monta filtros Pagefind apenas para eixos preenchidos', () => {
    expect(countActiveFilters(EMPTY_SEARCH_FILTERS)).toBe(0);
    expect(buildPagefindFilters(EMPTY_SEARCH_FILTERS)).toEqual({});

    const active = {
      tipo: 'Texto',
      categoria: 'Economia Política',
      nivel: 'Iniciante',
      autor: '',
    };
    expect(countActiveFilters(active)).toBe(3);
    expect(buildPagefindFilters(active)).toEqual({
      tipo: ['Texto'],
      categoria: ['Economia Política'],
      nivel: ['Iniciante'],
    });
  });

  it('executa busca PT-BR sem sensibilidade a acentos e aplica filtros multi-eixo', () => {
    const byAccentless = searchFallbackRecords(SAMPLE_RECORDS, 'salario', EMPTY_SEARCH_FILTERS);
    expect(byAccentless).toHaveLength(1);
    expect(byAccentless[0].title).toContain('Salário');
    expect(byAccentless[0].excerpt).toContain('<mark>');

    const filtered = searchFallbackRecords(SAMPLE_RECORDS, 'mais-valia', {
      tipo: 'Texto',
      categoria: 'Economia Política',
      nivel: 'Intermediário',
      autor: 'Karl Marx',
    });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].url).toBe('/estudo/o-capital-a-mercadoria/');
  });
});

describe('SearchModal (carregamento sob demanda, busca e filtros)', () => {
  it('não carrega o índice na montagem inicial; carrega ao abrir, busca com highlight e filtra', async () => {
    const user = userEvent.setup();
    const mockEngine: SearchEngine = {
      kind: 'pagefind',
      getFilterOptions: vi.fn().mockResolvedValue({
        tipo: ['Análise', 'Texto'],
        categoria: ['Economia Política'],
        nivel: ['Iniciante', 'Intermediário'],
        autor: ['Equipe Estude Marxismo', 'Karl Marx'],
      }),
      search: vi.fn((q, filters) => Promise.resolve(searchFallbackRecords(SAMPLE_RECORDS, q, filters))),
    };
    const loader = vi.fn().mockResolvedValue(mockEngine);

    render(<SearchModal engineLoader={loader} />);
    expect(loader).not.toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT));
    });

    await waitFor(() => expect(loader).toHaveBeenCalledTimes(1));

    const input = screen.getByRole('searchbox', {
      name: /Pesquisar textos, conceitos, trilhas e análises/i,
    });
    await user.type(input, 'fetichismo');

    const resultsList = await screen.findByTestId('search-results');
    expect(resultsList).toHaveTextContent('O Capital, Livro I');
    expect(resultsList.querySelector('mark')).toBeTruthy();

    // Filtra apenas por Análise
    await user.selectOptions(screen.getByLabelText('Tipo'), 'Análise');
    await waitFor(() => {
      const links = screen.getByTestId('search-results').querySelectorAll('a');
      expect(links).toHaveLength(1);
      expect(links[0]).toHaveAttribute('href', '/analises/como-ler-o-capital/');
    });

    // Limpa filtros
    await user.click(screen.getByRole('button', { name: /Limpar filtros/i }));
    await waitFor(() => {
      expect(screen.getByTestId('search-results').querySelectorAll('a').length).toBeGreaterThanOrEqual(
        2,
      );
    });

    // Navegar com setas faz o item ativo acompanhar a rolagem via scrollIntoView
    const scrollIntoViewMock = vi.fn();
    const listItems = screen.getByTestId('search-results').querySelectorAll('li');
    listItems.forEach((li) => {
      li.scrollIntoView = scrollIntoViewMock;
    });

    input.focus();
    await user.keyboard('{ArrowDown}');
    expect(listItems[1]).toHaveAttribute('data-active', 'true');
    expect(scrollIntoViewMock).toHaveBeenCalledWith(
      expect.objectContaining({ block: 'nearest' }),
    );
  });
});
