import type { APIRoute } from 'astro';
import { CATEGORY_META, LEVEL_LABELS } from '../lib/content-schemas';
import { getContentBundle } from '../lib/content-store';
import { buildRssFeedXml, type RssFeedItem } from '../lib/rss';

export const prerender = true;

const DEFAULT_SITE = 'https://estudemarxismo.com.br';
const ANALISE_LABELS = {
  guia: 'Guia de leitura',
  dossie: 'Dossiê',
  biografia: 'Perfil biográfico',
  ensaio: 'Ensaio',
} as const;

/**
 * Gera uma data RFC-822 determinística de publicação no acervo editorial (sem depender de
 * relógio variável por item, preservando ordenação estável em feeds RSS).
 */
function deterministicCatalogDate(indexOffsetDays: number): Date {
  const baseMs = Date.UTC(2026, 2, 1, 12, 0, 0);
  return new Date(baseMs + indexOffsetDays * 86_400_000);
}

export const GET: APIRoute = async ({ site }) => {
  const siteUrl = site?.toString() ?? DEFAULT_SITE;
  const { textos, analises, trilhas } = await getContentBundle();

  const items: RssFeedItem[] = [];
  let order = 0;

  for (const entry of textos) {
    order += 1;
    const cat = CATEGORY_META[entry.data.categoria_principal];
    const href = `/estudo/${entry.id}/`;
    items.push({
      title: entry.data.titulo,
      link: href,
      guid: href,
      description: `${entry.data.resumo} — ${entry.data.ano} · ${LEVEL_LABELS[entry.data.nivel_leitura]} · ${entry.data.tempo_leitura_min} min de leitura.`,
      categories: ['Texto clássico', cat.title, LEVEL_LABELS[entry.data.nivel_leitura]],
      author: entry.data.autor,
      pubDate: deterministicCatalogDate(order),
    });
  }

  for (const entry of analises) {
    order += 1;
    const cat = CATEGORY_META[entry.data.categoria_principal];
    const kindLabel = ANALISE_LABELS[entry.data.tipo];
    const href = `/analises/${entry.id}/`;
    items.push({
      title: entry.data.titulo,
      link: href,
      guid: href,
      description: `${entry.data.resumo} — ${kindLabel} · ${LEVEL_LABELS[entry.data.nivel_leitura]} · ${entry.data.tempo_leitura_min} min de leitura.`,
      categories: [kindLabel, cat.title, LEVEL_LABELS[entry.data.nivel_leitura]],
      author: entry.data.autor,
      pubDate: deterministicCatalogDate(100 + order),
    });
  }

  for (const entry of trilhas) {
    order += 1;
    const cat = CATEGORY_META[entry.data.categoria_principal];
    const href = `/trilhas/${entry.id}/`;
    items.push({
      title: `Trilha de estudo: ${entry.data.titulo}`,
      link: href,
      guid: href,
      description: `${entry.data.resumo} — ${entry.data.ritmo_sugerido} · ${entry.data.etapas.length} etapas.`,
      categories: ['Trilha de estudo', cat.title],
      pubDate: deterministicCatalogDate(200 + order),
    });
  }

  const xml = buildRssFeedXml(items, {
    title: 'Estude Marxismo',
    description:
      'Plataforma livre, gratuita e sem fins lucrativos para estudar textos clássicos, guias, dossiês e trilhas do Marxismo em língua portuguesa — sem cadastro e sem coleta de e-mail.',
    siteUrl,
    feedPath: '/rss.xml',
    language: 'pt-BR',
    lastBuildDate: deterministicCatalogDate(200 + order),
  });

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  });
};
