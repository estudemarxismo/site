export interface RssFeedItem {
  title: string;
  link: string;
  guid: string;
  description: string;
  categories: readonly string[];
  author?: string;
  pubDate: Date;
}

export interface RssChannelConfig {
  title: string;
  description: string;
  siteUrl: string;
  feedPath?: string;
  language?: string;
  copyright?: string;
  lastBuildDate?: Date;
}

/**
 * Escapa caracteres especiais XML conforme especificação RSS 2.0 / XML 1.0.
 */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function resolveAbsoluteUrl(siteUrl: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const base = siteUrl.replace(/\/+$/, '');
  const cleanPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${cleanPath}`;
}

/**
 * Gera um Feed RSS 2.0 válido com declaração `atom:link rel="self"` (compatível com
 * Feedly, Thunderbird, NetNewsWire, Miniflux e agregadores Atom/RSS modernos),
 * sem dependências externas e sem rastreamento.
 */
export function buildRssFeedXml(
  items: readonly RssFeedItem[],
  channel: RssChannelConfig,
): string {
  const siteBase = channel.siteUrl.replace(/\/+$/, '');
  const feedUrl = resolveAbsoluteUrl(siteBase, channel.feedPath ?? '/rss.xml');
  const language = channel.language ?? 'pt-BR';
  const copyright =
    channel.copyright ?? 'CC BY-SA 4.0 / Domínio Público — Estude Marxismo';
  const lastBuildDate = (channel.lastBuildDate ?? new Date()).toUTCString();

  const sortedItems = [...items].sort(
    (a, b) =>
      b.pubDate.getTime() - a.pubDate.getTime() || a.title.localeCompare(b.title, 'pt-BR'),
  );

  const itemsXml = sortedItems
    .map((item) => {
      const absLink = resolveAbsoluteUrl(siteBase, item.link);
      const absGuid = resolveAbsoluteUrl(siteBase, item.guid);
      const catsXml = item.categories
        .filter(Boolean)
        .map((cat) => `      <category>${escapeXml(cat)}</category>`)
        .join('\n');
      const descText = item.author
        ? `${item.description} (${item.author})`
        : item.description;

      return [
        '    <item>',
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(absLink)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(absGuid)}</guid>`,
        `      <description>${escapeXml(descText)}</description>`,
        `      <pubDate>${item.pubDate.toUTCString()}</pubDate>`,
        catsXml,
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(channel.title)}</title>`,
    `    <link>${escapeXml(`${siteBase}/`)}</link>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    `    <description>${escapeXml(channel.description)}</description>`,
    `    <language>${escapeXml(language)}</language>`,
    `    <copyright>${escapeXml(copyright)}</copyright>`,
    `    <lastBuildDate>${lastBuildDate}</lastBuildDate>`,
    itemsXml,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}
