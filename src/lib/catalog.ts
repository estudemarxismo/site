/**
 * Catálogo de apresentação do site — **100% livre de zod**.
 *
 * Este módulo existe para que as ilhas React (`client:*`) e os módulos de runtime
 * do cliente possam consumir rótulos e metadados de apresentação **sem** arrastar
 * o `@estudemarxismo/shared/content` (que reexporta os schemas Zod) para o bundle
 * do navegador. A política de versões (§4) proíbe uma segunda instância de zod:
 * por isso a única instância continua sendo a do Astro, usada apenas no build.
 *
 * Os mapas aqui duplicam constantes pequenas do pacote compartilhado
 * (`CATEGORIAS_PRINCIPAIS`, `LEVEL_LABELS`, `PROFILE_LABELS`). Essa duplicação é
 * intencional e fica travada por um teste de paridade
 * (`tests/unit/catalog-parity.test.ts`) que compara cada cópia com a exportação
 * de `@estudemarxismo/shared/content` — qualquer divergência quebra a suíte.
 */
import type {
  CategoriaPrincipal,
  NivelLeitura,
  PerfilTrilha,
} from '@estudemarxismo/shared/content';

export type { CategoriaPrincipal, NivelLeitura, PerfilTrilha };

/** Espelho local (client-safe) de `CATEGORIAS_PRINCIPAIS`. */
export const CATEGORIAS_PRINCIPAIS = [
  'materialismo-historico',
  'economia-politica',
  'filosofia-dialetica',
  'historia-movimentos',
  'teoria-critica',
  'questao-nacional-colonial',
] as const;

/** Espelho local (client-safe) de `LEVEL_LABELS`. */
export const LEVEL_LABELS: Record<NivelLeitura, 'Iniciante' | 'Intermediário' | 'Avançado'> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

/** Espelho local (client-safe) de `PROFILE_LABELS`. */
export const PROFILE_LABELS: Record<PerfilTrilha, string> = {
  'total-iniciante': 'Total iniciante',
  'pouco-tempo': 'Pouco tempo (15 min/dia)',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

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
    description:
      'Imperialismo, colonialismo, dependência e o marxismo no Brasil e no Sul Global.',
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
