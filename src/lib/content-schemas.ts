/**
 * Adaptador fino dos schemas de conteúdo do site.
 *
 * Os contratos Zod (textos, análises, glossário, trilhas e timeline) foram
 * extraídos para o pacote compartilhado `@estudemarxismo/shared` (v1.0.1) e são
 * reexportados integralmente aqui — o site deixa de manter uma cópia local.
 *
 * Permanece **local** apenas a camada de apresentação/UI que não faz parte do
 * contrato de dados: `CATEGORY_META`, `classifyHistoricalPeriod` e os tipos
 * associados (`CategoryToken`, `CategoryMeta`, `HistoricalPeriod`).
 *
 * IMPORTANTE (POLITICA_VERSOES_SEGURANCA.md, §4): o `zod` dos schemas
 * compartilhados deve ser a MESMA instância bundlada pelo Astro (pin exato
 * `4.6.7` + `overrides`), garantida pelo guard de CI de instância única.
 */
export * from '@estudemarxismo/shared/content';

import type { CategoriaPrincipal } from '@estudemarxismo/shared/content';

export type CategoryToken =
  | 'materialismo'
  | 'economia'
  | 'filosofia'
  | 'historia'
  | 'teoria'
  | 'nacional';

export interface CategoryMeta {
  slug: CategoriaPrincipal;
  number: string;
  title: string;
  shortTitle: string;
  token: CategoryToken;
  description: string;
}

export const CATEGORY_META: Record<CategoriaPrincipal, CategoryMeta> = {
  'materialismo-historico': {
    slug: 'materialismo-historico',
    number: '01',
    title: 'Materialismo Histórico',
    shortTitle: 'Materialismo',
    token: 'materialismo',
    description: 'Como as condições materiais de vida moldam a sociedade, a política e as ideias.',
  },
  'economia-politica': {
    slug: 'economia-politica',
    number: '02',
    title: 'Economia Política',
    shortTitle: 'Economia',
    token: 'economia',
    description: 'A crítica da economia política: mercadoria, valor, capital e crise.',
  },
  'filosofia-dialetica': {
    slug: 'filosofia-dialetica',
    number: '03',
    title: 'Filosofia & Dialética',
    shortTitle: 'Dialética',
    token: 'filosofia',
    description: 'Da dialética hegeliana ao materialismo dialético: método e visão de mundo.',
  },
  'historia-movimentos': {
    slug: 'historia-movimentos',
    number: '04',
    title: 'História & Movimentos',
    shortTitle: 'História',
    token: 'historia',
    description: 'Comuna, Internacionais, revoluções e experiências do movimento operário.',
  },
  'teoria-critica': {
    slug: 'teoria-critica',
    number: '05',
    title: 'Teoria Crítica',
    shortTitle: 'Crítica',
    token: 'teoria',
    description: 'Ideologia, cultura, hegemonia e as releituras do marxismo no século XX.',
  },
  'questao-nacional-colonial': {
    slug: 'questao-nacional-colonial',
    number: '06',
    title: 'Questão Nacional & Colonial',
    shortTitle: 'Colonial',
    token: 'nacional',
    description: 'Imperialismo, colonialismo, dependência e o marxismo no Brasil e no Sul Global.',
  },
};

export interface HistoricalPeriod {
  id: string;
  label: string;
  range: string;
  order: number;
}

export function classifyHistoricalPeriod(year: number): HistoricalPeriod {
  if (year <= 1869) {
    return {
      id: '1840-1869',
      label: 'Fundação da Crítica da Economia Política',
      range: '1840–1869',
      order: 1,
    };
  }
  if (year <= 1916) {
    return {
      id: '1870-1916',
      label: 'Comuna de Paris, Internacionais e Imperialismo',
      range: '1870–1916',
      order: 2,
    };
  }
  if (year <= 1945) {
    return {
      id: '1917-1945',
      label: 'Revoluções, Hegemonia e Teoria Crítica',
      range: '1917–1945',
      order: 3,
    };
  }
  return {
    id: '1946-2026',
    label: 'Descolonização, Dependência e Debates Contemporâneos',
    range: '1946–2026',
    order: 4,
  };
}
