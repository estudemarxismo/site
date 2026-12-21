/**
 * Acesso único às coleções de conteúdo no build: lê as cinco coleções, filtra
 * `status === 'publicado'`, ordena, valida o grafo (`assertValidKnowledgeGraph`)
 * e expõe as agregações das páginas de catálogo.
 *
 * Módulo **build-only** (`astro:content`). Em produção o bundle é memoizado em um
 * `Promise` de módulo; em `DEV` é recarregado a cada chamada para refletir edições
 * de conteúdo. Toda função assíncrona que devolve dados do bundle propaga o erro
 * de validação do grafo.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import {
  assertValidKnowledgeGraph,
  getBacklinksForSlug,
  type BacklinkItem,
  type KnowledgeGraph,
} from './content-graph';
import {
  CATEGORY_META,
  CATEGORIAS_PRINCIPAIS,
  LEVEL_LABELS,
  classifyHistoricalPeriod,
  type AuthorRef,
  type CategoriaPrincipal,
  type CategoryMeta,
  type HistoricalPeriod,
} from './content-schemas';

/**
 * Bundle de conteúdo publicado: as cinco coleções filtradas e ordenadas, mais o
 * grafo de conhecimento validado correspondente.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export interface ContentBundle {
  /** Textos publicados, por `ano` crescente e depois `titulo` (pt-BR). */
  textos: CollectionEntry<'textos'>[];
  /** Trilhas publicadas, por `tempo_total_min` crescente. */
  trilhas: CollectionEntry<'trilhas'>[];
  /** Verbetes publicados, por `termo` (pt-BR). */
  glossario: CollectionEntry<'glossario'>[];
  /** Análises publicadas, por `ano` decrescente e depois `titulo` (pt-BR). */
  analises: CollectionEntry<'analises'>[];
  /** Marcos explícitos publicados, por `ano` crescente e depois `titulo` (pt-BR). */
  timeline: CollectionEntry<'timeline'>[];
  /** Grafo de Conhecimento montado e validado sobre as coleções acima. */
  graph: KnowledgeGraph;
}

let cachedBundlePromise: Promise<ContentBundle> | undefined;

async function loadAndValidateContent(): Promise<ContentBundle> {
  const [allTextos, allTrilhas, allGlossario, allAnalises, allTimeline] = await Promise.all([
    getCollection('textos'),
    getCollection('trilhas'),
    getCollection('glossario'),
    getCollection('analises'),
    getCollection('timeline'),
  ]);

  const textos = allTextos
    .filter((entry) => entry.data.status === 'publicado')
    .sort((a, b) => a.data.ano - b.data.ano || a.data.titulo.localeCompare(b.data.titulo, 'pt-BR'));

  const trilhas = allTrilhas
    .filter((entry) => entry.data.status === 'publicado')
    .sort((a, b) => a.data.tempo_total_min - b.data.tempo_total_min);

  const glossario = allGlossario
    .filter((entry) => entry.data.status === 'publicado')
    .sort((a, b) => a.data.termo.localeCompare(b.data.termo, 'pt-BR'));

  const analises = allAnalises
    .filter((entry) => entry.data.status === 'publicado')
    .sort((a, b) => b.data.ano - a.data.ano || a.data.titulo.localeCompare(b.data.titulo, 'pt-BR'));

  const timeline = allTimeline
    .filter((entry) => entry.data.status === 'publicado')
    .sort((a, b) => a.data.ano - b.data.ano || a.data.titulo.localeCompare(b.data.titulo, 'pt-BR'));

  const graph = assertValidKnowledgeGraph({
    textos,
    trilhas,
    glossario,
    analises,
    timeline,
  });

  return { textos, trilhas, glossario, analises, timeline, graph };
}

/**
 * Devolve o bundle de conteúdo publicado (coleções filtradas, ordenadas e grafo
 * validado). Em produção o `Promise` é memoizado no módulo (uma leitura por build);
 * em `DEV` o conteúdo é relido a cada chamada.
 *
 * @returns `ContentBundle` com as cinco coleções publicadas e o `graph` validado.
 * @throws {Error} Quando o conteúdo publicado tem slug duplicado, referência quebrada ou ciclo de pré-requisito (`assertValidKnowledgeGraph`).
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export async function getContentBundle(): Promise<ContentBundle> {
  if (import.meta.env.DEV) {
    return loadAndValidateContent();
  }
  cachedBundlePromise ??= loadAndValidateContent();
  return cachedBundlePromise;
}

/**
 * Backlinks de um slug no grafo do bundle publicado (quem aponta para ele, com o
 * rótulo da relação já resolvido).
 *
 * @param slug Slug do nó de destino (id normalizado da entry).
 * @returns Itens que apontam para o slug; array vazio quando não há backlinks.
 * @throws {Error} Quando o bundle publicado falha na validação do grafo (`getContentBundle`).
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export async function getBacklinks(slug: string): Promise<BacklinkItem[]> {
  const { graph } = await getContentBundle();
  return getBacklinksForSlug(graph, slug);
}

/**
 * Item normalizado das páginas de catálogo: um texto clássico ou uma análise, com
 * os rótulos de apresentação já resolvidos (tipo, nível, categoria, href).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export interface CatalogWorkItem {
  /** Slug da entry (id normalizado). */
  slug: string;
  /** Coleção de origem: `texto` ou `analise`. */
  kind: 'texto' | 'analise';
  /** Rótulo exibido do tipo (`Texto clássico`, `Guia de leitura`, `Dossiê`, `Perfil biográfico` ou `Ensaio`). */
  kindLabel: string;
  /** Título completo da obra. */
  title: string;
  /** Resumo editorial. */
  summary: string;
  /** Nome do autor principal (`autor`). */
  author: string;
  /** Slug do autor principal (`autor_slug`). */
  authorSlug: string;
  /** Autores da obra: `autores` quando preenchido; senão `[{ nome: autor, slug: authorSlug }]`. */
  authors: AuthorRef[];
  /** Ano de publicação. */
  year: number;
  /** Tempo de leitura em minutos. */
  readingTimeMin: number;
  /** Rótulo do nível de leitura (`LEVEL_LABELS[nivel_leitura]`). */
  levelLabel: 'Iniciante' | 'Intermediário' | 'Avançado';
  /** Slug da categoria principal. */
  category: CategoriaPrincipal;
  /** Metadados completos da categoria (`CATEGORY_META[categoria]`). */
  categoryMeta: CategoryMeta;
  /** Rota interna do conteúdo: `/estudo/<slug>/` ou `/analises/<slug>/`. */
  href: string;
}

const ANALISE_KIND_LABELS: Record<CollectionEntry<'analises'>['data']['tipo'], string> = {
  guia: 'Guia de leitura',
  dossie: 'Dossiê',
  biografia: 'Perfil biográfico',
  ensaio: 'Ensaio',
};

/**
 * Lista unificada de textos clássicos e análises publicados: alimenta o catálogo
 * `/textos/` e, via `getWorksByAuthor`, `getWorksByTheme` e `getWorksByPeriod`, as
 * rotas `/textos/autores/`, `/textos/temas/` e `/textos/periodos/`.
 *
 * @returns Itens das duas coleções, ordenados por `year` crescente e depois por `title` (pt-BR).
 * @throws {Error} Quando o bundle publicado falha na validação do grafo (`getContentBundle`).
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export async function getCatalogWorks(): Promise<CatalogWorkItem[]> {
  const { textos, analises } = await getContentBundle();

  const textItems: CatalogWorkItem[] = textos.map((entry) => ({
    slug: entry.id,
    kind: 'texto',
    kindLabel: 'Texto clássico',
    title: entry.data.titulo,
    summary: entry.data.resumo,
    author: entry.data.autor,
    authorSlug: entry.data.autor_slug,
    authors:
      entry.data.autores && entry.data.autores.length > 0
        ? entry.data.autores
        : [{ nome: entry.data.autor, slug: entry.data.autor_slug }],
    year: entry.data.ano,
    readingTimeMin: entry.data.tempo_leitura_min,
    levelLabel: LEVEL_LABELS[entry.data.nivel_leitura],
    category: entry.data.categoria_principal,
    categoryMeta: CATEGORY_META[entry.data.categoria_principal],
    href: `/estudo/${entry.id}/`,
  }));

  const analiseItems: CatalogWorkItem[] = analises.map((entry) => ({
    slug: entry.id,
    kind: 'analise',
    kindLabel: ANALISE_KIND_LABELS[entry.data.tipo],
    title: entry.data.titulo,
    summary: entry.data.resumo,
    author: entry.data.autor,
    authorSlug: entry.data.autor_slug,
    authors:
      entry.data.autores && entry.data.autores.length > 0
        ? entry.data.autores
        : [{ nome: entry.data.autor, slug: entry.data.autor_slug }],
    year: entry.data.ano,
    readingTimeMin: entry.data.tempo_leitura_min,
    levelLabel: LEVEL_LABELS[entry.data.nivel_leitura],
    category: entry.data.categoria_principal,
    categoryMeta: CATEGORY_META[entry.data.categoria_principal],
    href: `/analises/${entry.id}/`,
  }));

  return [...textItems, ...analiseItems].sort(
    (a, b) => a.year - b.year || a.title.localeCompare(b.title, 'pt-BR'),
  );
}

/**
 * Grupo de obras de um autor na rota `/textos/autores/` (um grupo por slug de autor).
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export interface AuthorGroup {
  /** Nome de exibição do autor (o primeiro encontrado para o slug). */
  author: string;
  /** Slug do autor (`autor_slug` ou `autores[].slug`). */
  authorSlug: string;
  /** Obras do autor, sem repetir o mesmo par `slug` + `kind`. */
  works: CatalogWorkItem[];
}

/**
 * Agrupa as obras de catálogo por autor. Obra com vários autores entra no grupo de
 * cada um deles (deduplicada por `slug` + `kind` dentro do grupo).
 *
 * @returns Grupos de autor ordenados por `author` (pt-BR).
 * @throws {Error} Quando o bundle publicado falha na validação do grafo (`getCatalogWorks`).
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export async function getWorksByAuthor(): Promise<AuthorGroup[]> {
  const works = await getCatalogWorks();
  const map = new Map<string, AuthorGroup>();

  for (const work of works) {
    const workAuthors =
      work.authors.length > 0
        ? work.authors
        : [{ nome: work.author, slug: work.authorSlug }];
    for (const authorRef of workAuthors) {
      const group = map.get(authorRef.slug) ?? {
        author: authorRef.nome,
        authorSlug: authorRef.slug,
        works: [],
      };
      if (!group.works.some((w) => w.slug === work.slug && w.kind === work.kind)) {
        group.works.push(work);
      }
      map.set(authorRef.slug, group);
    }
  }

  return [...map.values()].sort((a, b) => a.author.localeCompare(b.author, 'pt-BR'));
}

/**
 * Grupo de obras de uma categoria principal na rota `/textos/temas/`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export interface ThemeGroup {
  /** Metadados da categoria (`CATEGORY_META[slug]`). */
  meta: CategoryMeta;
  /** Obras de catálogo cuja `categoria_principal` é a do grupo. */
  works: CatalogWorkItem[];
  /** Quantidade de verbetes publicados na categoria. */
  glossaryCount: number;
}

/**
 * Agrupa as obras de catálogo por categoria principal e conta os verbetes
 * publicados de cada categoria.
 *
 * @returns Um grupo por slug de `CATEGORIAS_PRINCIPAIS`, na ordem de exibição do site (não alfabética).
 * @throws {Error} Quando o bundle publicado falha na validação do grafo (`getContentBundle`).
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export async function getWorksByTheme(): Promise<ThemeGroup[]> {
  const [{ glossario }, works] = await Promise.all([getContentBundle(), getCatalogWorks()]);

  return CATEGORIAS_PRINCIPAIS.map((slug) => ({
    meta: CATEGORY_META[slug],
    works: works.filter((w) => w.category === slug),
    glossaryCount: glossario.filter((g) => g.data.categoria_principal === slug).length,
  }));
}

/**
 * Grupo de obras de um período histórico na rota `/textos/periodos/`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export interface PeriodGroup {
  /** Período calculado por `classifyHistoricalPeriod(work.year)`. */
  period: HistoricalPeriod;
  /** Obras do período, na ordem herdada de `getCatalogWorks`. */
  works: CatalogWorkItem[];
}

/**
 * Agrupa as obras de catálogo nos quatro períodos históricos definidos por
 * `classifyHistoricalPeriod`.
 *
 * @returns Grupos ordenados por `period.order` (1 a 4); períodos sem obras não aparecem.
 * @throws {Error} Quando o bundle publicado falha na validação do grafo (`getCatalogWorks`).
 * @see docs/ARQUITETURA_CODIGO.md §2.2 — Agregação e validação
 */
export async function getWorksByPeriod(): Promise<PeriodGroup[]> {
  const works = await getCatalogWorks();
  const map = new Map<string, PeriodGroup>();

  for (const work of works) {
    const period = classifyHistoricalPeriod(work.year);
    const group = map.get(period.id) ?? { period, works: [] };
    group.works.push(work);
    map.set(period.id, group);
  }

  return [...map.values()].sort((a, b) => a.period.order - b.period.order);
}
