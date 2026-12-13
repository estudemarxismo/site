export interface GlossaryEntry {
  id: string;
  term: string;
  category: string;
  summary: string;
  href?: string;
}

export const GLOSSARY: Record<string, GlossaryEntry> = {
  mercadoria: {
    id: 'mercadoria',
    term: 'Mercadoria',
    category: 'Economia Política',
    summary:
      'Objeto ou serviço produzido não para consumo direto do produtor, mas para ser trocado no mercado; reúne valor de uso e valor.',
    href: '/mapa-do-conhecimento/?conceito=mercadoria',
  },
  'valor-de-uso': {
    id: 'valor-de-uso',
    term: 'Valor de uso',
    category: 'Economia Política',
    summary:
      'A utilidade concreta de um bem para satisfazer uma necessidade humana, determinada por suas propriedades físicas e históricas.',
    href: '/mapa-do-conhecimento/?conceito=mercadoria',
  },
  'valor-de-troca': {
    id: 'valor-de-troca',
    term: 'Valor de troca',
    category: 'Economia Política',
    summary:
      'Proporção quantitativa na qual valores de uso de espécies diferentes se trocam entre si no mercado, expressando o valor.',
    href: '/mapa-do-conhecimento/?conceito=mercadoria',
  },
  'trabalho-abstrato': {
    id: 'trabalho-abstrato',
    term: 'Trabalho abstrato',
    category: 'Economia Política',
    summary:
      'Dispêndio de força humana de trabalho considerado em geral, abstraído de sua forma útil específica; é a substância social do valor.',
    href: '/mapa-do-conhecimento/?conceito=trabalho-abstrato',
  },
  'mais-valia': {
    id: 'mais-valia',
    term: 'Mais-valia',
    category: 'Economia Política',
    summary:
      'Valor excedente criado pelo trabalho assalariado além do valor necessário para reproduzir a própria força de trabalho, apropriado pelo capital.',
    href: '/mapa-do-conhecimento/?conceito=mais-valia',
  },
  fetichismo: {
    id: 'fetichismo',
    term: 'Fetichismo da mercadoria',
    category: 'Teoria Crítica',
    summary:
      'Fenômeno pelo qual relações sociais entre produtores humanos aparecem invertidas como propriedades naturais das coisas trocadas.',
    href: '/mapa-do-conhecimento/?conceito=fetichismo',
  },
  'tempo-de-trabalho-socialmente-necessario': {
    id: 'tempo-de-trabalho-socialmente-necessario',
    term: 'Tempo de trabalho socialmente necessário',
    category: 'Economia Política',
    summary:
      'Tempo médio exigido para produzir um valor de uso sob as condições normais de produção e o grau médio de destreza e intensidade da sociedade.',
    href: '/mapa-do-conhecimento/?conceito=trabalho-abstrato',
  },
};

export function lookupGlossaryEntry(id: string): GlossaryEntry | undefined {
  return GLOSSARY[id];
}
