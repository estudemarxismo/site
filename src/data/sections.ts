export type Level = 'Iniciante' | 'Intermediário' | 'Avançado';

export interface SectionConcept {
  slug: string;
  label: string;
}

export interface SectionEntry {
  title: string;
  meta: string;
  level: Level;
  href: string;
}

export interface Section {
  id: string;
  number: string;
  title: string;
  /** Rótulo vertical curto exibido na barra recolhida (desktop). */
  shortTitle: string;
  /** Nome do token CSS da categoria (--cat-<token>-bg/ink/text). */
  token: 'materialismo' | 'economia' | 'filosofia' | 'historia' | 'teoria' | 'nacional';
  summary: string;
  /** Cadeia conceitual exibida no mini-grafo da seção expandida. */
  concepts: SectionConcept[];
  entries: SectionEntry[];
}

export const SECTIONS: readonly Section[] = [
  {
    id: 'materialismo-historico',
    number: '01',
    title: 'Materialismo Histórico',
    shortTitle: 'Materialismo',
    token: 'materialismo',
    summary: 'Como as condições materiais de vida moldam a sociedade, a política e as ideias.',
    concepts: [
      { slug: 'modo-de-producao', label: 'Modo de Produção' },
      { slug: 'forcas-produtivas', label: 'Forças Produtivas' },
      { slug: 'relacoes-de-producao', label: 'Relações de Produção' },
      { slug: 'luta-de-classes', label: 'Luta de Classes' },
      { slug: 'revolucao', label: 'Revolução' },
    ],
    entries: [
      {
        title: 'Manifesto do Partido Comunista',
        meta: '1848 · Iniciante',
        level: 'Iniciante',
        href: '/mapa-do-conhecimento/?conceito=luta-de-classes',
      },
      {
        title: 'A Ideologia Alemã',
        meta: '1846 · Intermediário',
        level: 'Intermediário',
        href: '/mapa-do-conhecimento/?conceito=modo-de-producao',
      },
    ],
  },
  {
    id: 'economia-politica',
    number: '02',
    title: 'Economia Política',
    shortTitle: 'Economia',
    token: 'economia',
    summary: 'A crítica da economia política: mercadoria, valor, capital e crise.',
    concepts: [
      { slug: 'mercadoria', label: 'Mercadoria' },
      { slug: 'trabalho-abstrato', label: 'Trabalho Abstrato' },
      { slug: 'mais-valia', label: 'Mais-Valia' },
      { slug: 'acumulacao', label: 'Acumulação' },
      { slug: 'crise', label: 'Crise' },
    ],
    entries: [
      {
        title: 'O Capital, Livro I',
        meta: '1867 · Intermediário',
        level: 'Intermediário',
        href: '/mapa-do-conhecimento/?conceito=mercadoria',
      },
      {
        title: 'Salário, Preço e Lucro',
        meta: '1865 · Iniciante',
        level: 'Iniciante',
        href: '/mapa-do-conhecimento/?conceito=mais-valia',
      },
    ],
  },
  {
    id: 'filosofia-dialetica',
    number: '03',
    title: 'Filosofia & Dialética',
    shortTitle: 'Dialética',
    token: 'filosofia',
    summary: 'Da dialética hegeliana ao materialismo dialético: método e visão de mundo.',
    concepts: [
      { slug: 'alienacao', label: 'Alienação' },
      { slug: 'dialetica', label: 'Dialética' },
      { slug: 'contradicao', label: 'Contradição' },
      { slug: 'praxis', label: 'Práxis' },
      { slug: 'totalidade', label: 'Totalidade' },
    ],
    entries: [
      {
        title: 'Teses sobre Feuerbach',
        meta: '1845 · Iniciante',
        level: 'Iniciante',
        href: '/mapa-do-conhecimento/?conceito=praxis',
      },
      {
        title: 'Manuscritos Econômico-Filosóficos',
        meta: '1844 · Avançado',
        level: 'Avançado',
        href: '/mapa-do-conhecimento/?conceito=alienacao',
      },
    ],
  },
  {
    id: 'historia-movimentos',
    number: '04',
    title: 'História & Movimentos',
    shortTitle: 'História',
    token: 'historia',
    summary: 'Comuna, Internacionais, revoluções e experiências do movimento operário.',
    concepts: [
      { slug: 'comuna-de-paris', label: 'Comuna de Paris' },
      { slug: 'internacionais', label: 'Internacionais' },
      { slug: 'revolucao-russa', label: 'Revolução Russa' },
      { slug: 'estado-operario', label: 'Estado Operário' },
      { slug: 'imperialismo', label: 'Imperialismo' },
    ],
    entries: [
      {
        title: 'A Guerra Civil na França',
        meta: '1871 · Intermediário',
        level: 'Intermediário',
        href: '/mapa-do-conhecimento/?conceito=comuna-de-paris',
      },
      {
        title: 'Estado e Revolução',
        meta: '1917 · Intermediário',
        level: 'Intermediário',
        href: '/mapa-do-conhecimento/?conceito=estado-operario',
      },
    ],
  },
  {
    id: 'teoria-critica',
    number: '05',
    title: 'Teoria Crítica',
    shortTitle: 'Crítica',
    token: 'teoria',
    summary: 'Ideologia, cultura, hegemonia e as releituras do marxismo no século XX.',
    concepts: [
      { slug: 'ideologia', label: 'Ideologia' },
      { slug: 'fetichismo', label: 'Fetichismo' },
      { slug: 'reificacao', label: 'Reificação' },
      { slug: 'hegemonia', label: 'Hegemonia' },
      { slug: 'industria-cultural', label: 'Indústria Cultural' },
    ],
    entries: [
      {
        title: 'História e Consciência de Classe',
        meta: '1923 · Avançado',
        level: 'Avançado',
        href: '/mapa-do-conhecimento/?conceito=reificacao',
      },
      {
        title: 'Cadernos do Cárcere (seleção)',
        meta: '1929–35 · Avançado',
        level: 'Avançado',
        href: '/mapa-do-conhecimento/?conceito=hegemonia',
      },
    ],
  },
  {
    id: 'questao-nacional-colonial',
    number: '06',
    title: 'Questão Nacional & Colonial',
    shortTitle: 'Colonial',
    token: 'nacional',
    summary: 'Imperialismo, colonialismo, dependência e o marxismo no Brasil e no Sul Global.',
    concepts: [
      { slug: 'colonialismo', label: 'Colonialismo' },
      { slug: 'imperialismo-moderno', label: 'Imperialismo' },
      { slug: 'dependencia', label: 'Dependência' },
      { slug: 'autodeterminacao', label: 'Autodeterminação' },
      { slug: 'marxismo-brasileiro', label: 'Marxismo no Brasil' },
    ],
    entries: [
      {
        title: 'Imperialismo, Fase Superior do Capitalismo',
        meta: '1916 · Intermediário',
        level: 'Intermediário',
        href: '/mapa-do-conhecimento/?conceito=imperialismo-moderno',
      },
      {
        title: 'Os Condenados da Terra (seleção)',
        meta: '1961 · Avançado',
        level: 'Avançado',
        href: '/mapa-do-conhecimento/?conceito=colonialismo',
      },
    ],
  },
] as const;

export const DEFAULT_SECTION_ID = 'materialismo-historico';
