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

export interface ContentBundle {
  textos: CollectionEntry<'textos'>[];
  trilhas: CollectionEntry<'trilhas'>[];
  glossario: CollectionEntry<'glossario'>[];
  analises: CollectionEntry<'analises'>[];
  timeline: CollectionEntry<'timeline'>[];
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

export async function getContentBundle(): Promise<ContentBundle> {
  if (import.meta.env.DEV) {
    return loadAndValidateContent();
  }
  cachedBundlePromise ??= loadAndValidateContent();
  return cachedBundlePromise;
}

export async function getBacklinks(slug: string): Promise<BacklinkItem[]> {
  const { graph } = await getContentBundle();
  return getBacklinksForSlug(graph, slug);
}

export interface CatalogWorkItem {
  slug: string;
  kind: 'texto' | 'analise';
  kindLabel: string;
  title: string;
  summary: string;
  author: string;
  authorSlug: string;
  authors: AuthorRef[];
  year: number;
  readingTimeMin: number;
  levelLabel: 'Iniciante' | 'Intermediário' | 'Avançado';
  category: CategoriaPrincipal;
  categoryMeta: CategoryMeta;
  href: string;
}

const ANALISE_KIND_LABELS: Record<CollectionEntry<'analises'>['data']['tipo'], string> = {
  guia: 'Guia de leitura',
  dossie: 'Dossiê',
  biografia: 'Perfil biográfico',
  ensaio: 'Ensaio',
};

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

export interface AuthorGroup {
  author: string;
  authorSlug: string;
  works: CatalogWorkItem[];
}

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

export interface ThemeGroup {
  meta: CategoryMeta;
  works: CatalogWorkItem[];
  glossaryCount: number;
}

export async function getWorksByTheme(): Promise<ThemeGroup[]> {
  const [{ glossario }, works] = await Promise.all([getContentBundle(), getCatalogWorks()]);

  return CATEGORIAS_PRINCIPAIS.map((slug) => ({
    meta: CATEGORY_META[slug],
    works: works.filter((w) => w.category === slug),
    glossaryCount: glossario.filter((g) => g.data.categoria_principal === slug).length,
  }));
}

export interface PeriodGroup {
  period: HistoricalPeriod;
  works: CatalogWorkItem[];
}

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
