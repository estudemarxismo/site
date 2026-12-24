/**
 * Utilitários puros (client-safe, **sem** `node:*`) para imagens responsivas.
 *
 * O site é 100% estático: as variantes `avif`/`webp` são geradas no **publish do
 * CMS** (sharp → `avif`/`webp` + `width`/`height`, ver ADR-0005 e issue `#44`) e
 * chegam ao repositório do site como arquivos ao lado do original (mesmo basename,
 * extensão trocada). Este módulo apenas **decide** quais fontes existem e como
 * montar o `<picture>`; a checagem de existência em disco é injetada pelo
 * componente de build (`ContentImage.astro`), o que mantém este arquivo sem
 * dependência de Node e 100% testável no jsdom.
 *
 * Contrato de nomes (pipeline CMS → site, issue `#47`):
 *   `/media/foo.jpg` → variantes `/media/foo.avif` e `/media/foo.webp`
 *
 * @see docs/ARQUITETURA_IMAGENS.md
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */

/** Extensões raster que ganham variantes `avif`/`webp` (não SVG/GIF animado). */
const RASTER_EXTENSIONS = new Set(['jpg', 'jpeg', 'png']);

/**
 * Formatos de variante gerados no publish do CMS ao lado da imagem original.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type RasterVariantFormat = 'avif' | 'webp';

/**
 * `true` para URLs absolutas (`http(s)://`), protocol-relative (`//`) ou inline
 * (`data:`/`blob:`) — casos em que **não** há variantes locais a resolver.
 *
 * @param src caminho ou URL da imagem (espaços nas bordas são ignorados).
 * @returns `true` quando a fonte não tem variantes locais.
 * @example
 * isRemoteOrInlineUrl('https://x.com/a.png'); // true
 * isRemoteOrInlineUrl('/media/a.png');         // false
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function isRemoteOrInlineUrl(src: string): boolean {
  const trimmed = src.trim();
  return (
    /^https?:\/\//i.test(trimmed) || trimmed.startsWith('//') || /^(data|blob):/i.test(trimmed)
  );
}

/** Separa `base` (sem extensão) de `ext` (minúscula). `null` se não houver extensão. */
function splitExtension(src: string): { base: string; ext: string } | null {
  const trimmed = src.trim();
  const lastSlash = trimmed.lastIndexOf('/');
  const dot = trimmed.lastIndexOf('.');
  // Extensão válida: existe um ponto após a última barra e não é o último caractere.
  if (dot <= lastSlash || dot === trimmed.length - 1) return null;
  return { base: trimmed.slice(0, dot), ext: trimmed.slice(dot + 1).toLowerCase() };
}

/**
 * Troca a extensão raster (`jpg`/`jpeg`/`png`) por `.avif`/`.webp` mantendo o
 * basename e o diretório. Retorna `null` quando a fonte é remota/inline ou não é
 * um raster elegível (ex.: `.svg`, `.gif`, sem extensão).
 *
 * @param src caminho ou URL da imagem original.
 * @param format formato de destino (`'avif'` ou `'webp'`).
 * @returns o caminho da variante, ou `null` quando não há variante possível.
 * @example
 * variantSrc('/media/foo.jpg', 'avif');  // '/media/foo.avif'
 * variantSrc('/brand/logo.svg', 'avif'); // null
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function variantSrc(src: string, format: RasterVariantFormat): string | null {
  if (isRemoteOrInlineUrl(src)) return null;
  const parts = splitExtension(src);
  if (!parts || !RASTER_EXTENSIONS.has(parts.ext)) return null;
  return `${parts.base}.${format}`;
}

/**
 * Fontes resolvidas de uma imagem para montar o `<picture>`: o original como
 * fallback obrigatório e as variantes que existem em disco.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface ResponsiveImageSources {
  /** Fonte original (fallback obrigatório). */
  fallback: string;
  /** Variante AVIF, quando o arquivo existir. */
  avif?: string;
  /** Variante WebP, quando o arquivo existir. */
  webp?: string;
}

/**
 * Resolve as fontes disponíveis para uma imagem.
 *
 * @param src    caminho/URL da imagem original.
 * @param exists predicado de existência (build-time = `fs` em `public/`;
 *               testes = predicado determinístico). Recebe a URL-candidata da
 *               variante (ex.: `/media/foo.avif`).
 * @returns o fallback e as variantes cujo arquivo existe; imagem remota/inline nunca consulta o predicado.
 * @example
 * resolveResponsiveSources('/media/foo.jpg', (p) => p === '/media/foo.webp'); // { fallback: '/media/foo.jpg', webp: '/media/foo.webp' }
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function resolveResponsiveSources(
  src: string,
  exists: (candidate: string) => boolean,
): ResponsiveImageSources {
  const avif = variantSrc(src, 'avif');
  const webp = variantSrc(src, 'webp');
  const sources: ResponsiveImageSources = { fallback: src };
  if (avif && exists(avif)) sources.avif = avif;
  if (webp && exists(webp)) sources.webp = webp;
  return sources;
}

/**
 * `true` quando há ao menos uma variante a emitir dentro de um `<picture>`.
 *
 * @param sources saída de `resolveResponsiveSources`.
 * @returns `true` se houver `avif` ou `webp`; `false` quando só há o fallback.
 * @example
 * hasResponsiveVariants({ fallback: '/media/foo.jpg', webp: '/media/foo.webp' }); // true
 * hasResponsiveVariants({ fallback: '/media/foo.jpg' });                          // false
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function hasResponsiveVariants(sources: ResponsiveImageSources): boolean {
  return Boolean(sources.avif || sources.webp);
}
