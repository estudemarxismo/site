/**
 * Metadados de apresentação das **categorias do Atlas Dialético**.
 *
 * ARQUIVO GERADO PELO CMS (issue #14 — editor de Categorias). Edite título,
 * subtítulo, número, token e descrição na Área do Webmaster do CMS; alterações
 * manuais aqui serão sobrepostas na próxima publicação estrutural.
 *
 * Consumido por `src/lib/catalog.ts`, que remonta o mapa `CATEGORY_META`
 * indexado pelo slug. A lista precisa cobrir exatamente `CATEGORIAS_PRINCIPAIS`
 * (trava em `tests/unit/category-meta-data.test.ts`).
 */

export type CategoryToken =
  | 'materialismo'
  | 'economia'
  | 'filosofia'
  | 'historia'
  | 'teoria'
  | 'nacional';

export interface CategoryMeta {
  slug: string;
  number: string;
  title: string;
  shortTitle: string;
  token: CategoryToken;
  description: string;
}

export const CATEGORY_META_DATA: readonly CategoryMeta[] = [
  {
    slug: 'materialismo-historico',
    number: '01',
    title: 'Materialismo Histórico',
    shortTitle: 'Materialismo',
    token: 'materialismo',
    description: 'Como as condições materiais de vida moldam a sociedade, a política e as ideias.',
  },
  {
    slug: 'economia-politica',
    number: '02',
    title: 'Economia Política',
    shortTitle: 'Economia',
    token: 'economia',
    description: 'A crítica da economia política: mercadoria, valor, capital e crise.',
  },
  {
    slug: 'filosofia-dialetica',
    number: '03',
    title: 'Filosofia & Dialética',
    shortTitle: 'Dialética',
    token: 'filosofia',
    description: 'Da dialética hegeliana ao materialismo dialético: método e visão de mundo.',
  },
  {
    slug: 'historia-movimentos',
    number: '04',
    title: 'História & Movimentos',
    shortTitle: 'História',
    token: 'historia',
    description: 'Comuna, Internacionais, revoluções e experiências do movimento operário.',
  },
  {
    slug: 'teoria-critica',
    number: '05',
    title: 'Teoria Crítica',
    shortTitle: 'Crítica',
    token: 'teoria',
    description: 'Ideologia, cultura, hegemonia e as releituras do marxismo no século XX.',
  },
  {
    slug: 'questao-nacional-colonial',
    number: '06',
    title: 'Questão Nacional & Colonial',
    shortTitle: 'Colonial',
    token: 'nacional',
    description: 'Imperialismo, colonialismo, dependência e o marxismo no Brasil e no Sul Global.',
  },
];
