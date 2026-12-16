import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchModal } from '../../src/components/islands/SearchModal';
import { OPEN_SEARCH_EVENT } from '../../src/components/islands/SearchTrigger';
import { readingTimeBucket, READING_TIME_BUCKETS } from '../../src/lib/reading';
import {
  EMPTY_SEARCH_FILTERS,
  buildPagefindFilters,
  countActiveFilters,
  extractFilterOptionsFromRecords,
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
    tempoMin: 45,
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
    tempoMin: 8,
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
    tempoMin: 4,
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
      year: '',
      readingTime: '',
    };
    expect(countActiveFilters(active)).toBe(3);
    expect(buildPagefindFilters(active)).toEqual({
      tipo: ['Texto'],
      categoria: ['Economia Política'],
      nivel: ['Iniciante'],
    });
  });

  it('mapeia ano e tempo de leitura para as chaves estáveis do índice (year / reading-time)', () => {
    const active = {
      ...EMPTY_SEARCH_FILTERS,
      year: '1867',
      readingTime: '≤5',
    };
    expect(countActiveFilters(active)).toBe(2);
    expect(buildPagefindFilters(active)).toEqual({
      year: ['1867'],
      'reading-time': ['≤5'],
    });
  });

  it('deriva a faixa de tempo de leitura com limites inclusivos', () => {
    expect(READING_TIME_BUCKETS).toEqual(['≤5', '5-10', '>10']);
    expect(readingTimeBucket(1)).toBe('≤5');
    expect(readingTimeBucket(5)).toBe('≤5');
    expect(readingTimeBucket(6)).toBe('5-10');
    expect(readingTimeBucket(10)).toBe('5-10');
    expect(readingTimeBucket(11)).toBe('>10');
    expect(readingTimeBucket(45)).toBe('>10');
    expect(readingTimeBucket(Number.NaN)).toBe('≤5');
  });

  it('extrai opções de ano e tempo de leitura do índice de fallback', () => {
    const options = extractFilterOptionsFromRecords(SAMPLE_RECORDS);
    expect(options.year).toEqual(['2026', '1867', '1865']);
    expect(options.readingTime).toEqual(['≤5', '5-10', '>10']);
  });

  it('executa busca PT-BR sem sensibilidade a acentos e aplica filtros multi-eixo', () => {
    const byAccentless = searchFallbackRecords(SAMPLE_RECORDS, 'salario', EMPTY_SEARCH_FILTERS);
    expect(byAccentless).toHaveLength(1);
    expect(byAccentless[0].title).toContain('Salário');
    expect(byAccentless[0].excerpt).toContain('<mark>');

    const filtered = searchFallbackRecords(SAMPLE_RECORDS, 'mais-valia', {
      ...EMPTY_SEARCH_FILTERS,
      tipo: 'Texto',
      categoria: 'Economia Política',
      nivel: 'Intermediário',
      autor: 'Karl Marx',
    });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].url).toBe('/estudo/o-capital-a-mercadoria/');

    // Filtro por ano
    const byYear = searchFallbackRecords(SAMPLE_RECORDS, 'mais-valia', {
      ...EMPTY_SEARCH_FILTERS,
      year: '1865',
    });
    expect(byYear.map((r) => r.url)).toEqual(['/estudo/salario-preco-e-lucro/']);

    // Filtro por faixa de tempo de leitura
    const byReadingTime = searchFallbackRecords(SAMPLE_RECORDS, 'mais-valia', {
      ...EMPTY_SEARCH_FILTERS,
      readingTime: '>10',
    });
    expect(byReadingTime.map((r) => r.url)).toEqual(['/estudo/o-capital-a-mercadoria/']);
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
        year: ['2026', '1867', '1865'],
        readingTime: ['≤5', '5-10', '>10'],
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

  it('combina filtros de período (ano) e tempo de leitura e trata o estado vazio', async () => {
    const user = userEvent.setup();
    const mockEngine: SearchEngine = {
      kind: 'pagefind',
      getFilterOptions: vi.fn().mockResolvedValue({
        tipo: ['Análise', 'Texto'],
        categoria: ['Economia Política'],
        nivel: ['Iniciante', 'Intermediário'],
        autor: ['Equipe Estude Marxismo', 'Karl Marx'],
        year: ['2026', '1867', '1865'],
        readingTime: ['≤5', '5-10', '>10'],
      }),
      search: vi.fn((q, filters) => Promise.resolve(searchFallbackRecords(SAMPLE_RECORDS, q, filters))),
    };
    const loader = vi.fn().mockResolvedValue(mockEngine);

    render(<SearchModal engineLoader={loader} />);
    act(() => {
      window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT));
    });
    await waitFor(() => expect(loader).toHaveBeenCalledTimes(1));

    // Rótulos PT-BR das faixas de tempo de leitura
    const readingTimeSelect = await screen.findByLabelText('Tempo de leitura');
    expect(screen.getByLabelText('Período')).toBeTruthy();
    expect(readingTimeSelect).toHaveTextContent('Até 5 min');
    expect(readingTimeSelect).toHaveTextContent('Mais de 10 min');

    // Combina ano + tempo de leitura (sem termo de busca) → 1 resultado de O Capital
    await user.selectOptions(screen.getByLabelText('Período'), '1867');
    await user.selectOptions(readingTimeSelect, '>10');
    await waitFor(() => {
      const links = screen.getByTestId('search-results').querySelectorAll('a');
      expect(links).toHaveLength(1);
      expect(links[0]).toHaveAttribute('href', '/estudo/o-capital-a-mercadoria/');
    });

    // Combinação sem correspondência → estado vazio acessível
    await user.selectOptions(screen.getByLabelText('Período'), '2026');
    await waitFor(() => {
      expect(screen.queryByTestId('search-results')).toBeNull();
      expect(screen.getByText(/Nenhum trecho correspondeu/i)).toBeInTheDocument();
    });

    // Limpar filtros zera os novos eixos
    await user.click(screen.getByRole('button', { name: /Limpar filtros/i }));
    await waitFor(() => {
      expect(screen.getByLabelText('Período')).toHaveValue('');
      expect(screen.getByLabelText('Tempo de leitura')).toHaveValue('');
    });
  });
});
