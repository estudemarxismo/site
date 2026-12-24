/**
 * Geração do feed RSS 2.0 do portal (`/rss.xml`) sem dependências externas:
 * escape XML, resolução de URLs absolutas e montagem do documento com
 * `atom:link rel="self"` para agregadores modernos.
 *
 * Build-only: chamado por `src/pages/rss.xml.ts` com os textos e análises
 * publicados, sem rastreamento.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */

/**
 * Item do feed (`<item>`): a entrada editorial já resolvida para o leitor de RSS.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface RssFeedItem {
  /** Título do conteúdo. */
  title: string;
  /** Rota interna (`/estudo/…/`) ou URL absoluta; absolutizada no XML. */
  link: string;
  /** GUID do item (`isPermaLink="true"`); normalmente a mesma rota do `link`. */
  guid: string;
  /** Resumo em texto puro; o autor, quando presente, é anexado entre parênteses. */
  description: string;
  /** Categorias do item; strings vazias são descartadas. */
  categories: readonly string[];
  /** Autor opcional, concatenado à descrição. */
  author?: string;
  /** Data de publicação do item (emitida em UTC, RFC 822). */
  pubDate: Date;
}

/**
 * Configuração do `<channel>`: identidade do feed e defaults de idioma,
 * licença e data de build.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface RssChannelConfig {
  /** Nome do feed. */
  title: string;
  /** Descrição exibida em leitores de RSS. */
  description: string;
  /** Origem do site (`https://estudemarxismo.com.br`), com ou sem barra final. */
  siteUrl: string;
  /** Caminho do próprio feed para o `atom:link rel="self"`; padrão `/rss.xml`. */
  feedPath?: string;
  /** Código de idioma do feed; padrão `pt-BR`. */
  language?: string;
  /** Aviso de licença/direitos; padrão `CC BY-SA 4.0 / Domínio Público — Estude Marxismo`. */
  copyright?: string;
  /** Data de build do feed; padrão `new Date()` no momento da chamada. */
  lastBuildDate?: Date;
}

/**
 * Escapa `&`, `<`, `>`, `"` e `'` nas cinco entidades de XML 1.0. Todo valor
 * dinâmico do feed passa por aqui antes de virar texto de elemento.
 *
 * @param value texto cru.
 * @returns o texto com as entidades escapadas.
 * @example
 * escapeXml("Marx & Engels <1848>"); // 'Marx &amp; Engels &lt;1848&gt;'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Converte um caminho interno em URL absoluta sobre a origem do site; URLs já
 * absolutas (`http(s)://`) voltam inalteradas. Remove a barra final da origem e
 * garante uma barra inicial no caminho.
 *
 * @param siteUrl origem do site (ex.: `https://estudemarxismo.com.br`).
 * @param pathOrUrl rota interna ou URL absoluta.
 * @returns URL absoluta.
 * @example
 * resolveAbsoluteUrl('https://estudemarxismo.com.br', '/estudo/o-capital-a-mercadoria/');
 * // 'https://estudemarxismo.com.br/estudo/o-capital-a-mercadoria/'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function resolveAbsoluteUrl(siteUrl: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const base = siteUrl.replace(/\/+$/, '');
  const cleanPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${cleanPath}`;
}

/**
 * Monta o documento RSS 2.0 completo: ordena os itens por `pubDate` (mais
 * recente primeiro, título pt-BR como desempate), absolutiza `link`/`guid`,
 * aplica os defaults do canal (`language`, `copyright`, `lastBuildDate`,
 * `feedPath`) e emite o `atom:link rel="self"`.
 *
 * @param items itens do feed, em qualquer ordem (a função ordena uma cópia).
 * @param channel identidade e defaults do canal.
 * @returns o XML completo, com declaração `<?xml version="1.0" encoding="UTF-8"?>`.
 * @example
 * buildRssFeedXml([item], { title: 'Estude Marxismo', description: 'Acervo aberto.', siteUrl: 'https://estudemarxismo.com.br' });
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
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
