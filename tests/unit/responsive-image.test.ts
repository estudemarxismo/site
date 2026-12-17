import { describe, it, expect } from 'vitest';
import {
  hasResponsiveVariants,
  isRemoteOrInlineUrl,
  resolveResponsiveSources,
  variantSrc,
} from '../../src/lib/responsive-image';

describe('responsive-image · variantSrc', () => {
  it('troca a extensão raster por .avif/.webp mantendo o diretório e o basename', () => {
    expect(variantSrc('/media/foo.jpg', 'avif')).toBe('/media/foo.avif');
    expect(variantSrc('/media/foo.jpeg', 'webp')).toBe('/media/foo.webp');
    expect(variantSrc('/media/sub/bar.png', 'avif')).toBe('/media/sub/bar.avif');
  });

  it('aceita caminho relativo sem barra inicial', () => {
    expect(variantSrc('media/foo.jpg', 'webp')).toBe('media/foo.webp');
  });

  it('retorna null para formatos não raster (svg, gif) e sem extensão', () => {
    expect(variantSrc('/brand/logo.svg', 'avif')).toBeNull();
    expect(variantSrc('/media/anim.gif', 'webp')).toBeNull();
    expect(variantSrc('/media/README', 'avif')).toBeNull();
    expect(variantSrc('/media/trailing.', 'avif')).toBeNull();
  });

  it('retorna null para URLs remotas ou inline (sem variantes locais)', () => {
    expect(variantSrc('https://cdn.example.com/foo.jpg', 'avif')).toBeNull();
    expect(variantSrc('//cdn.example.com/foo.jpg', 'webp')).toBeNull();
    expect(variantSrc('data:image/png;base64,AAAA', 'avif')).toBeNull();
  });
});

describe('responsive-image · isRemoteOrInlineUrl', () => {
  it('detecta remoto, protocol-relative e inline', () => {
    expect(isRemoteOrInlineUrl('https://x.com/a.png')).toBe(true);
    expect(isRemoteOrInlineUrl('http://x.com/a.png')).toBe(true);
    expect(isRemoteOrInlineUrl('//x.com/a.png')).toBe(true);
    expect(isRemoteOrInlineUrl('data:image/png;base64,AAAA')).toBe(true);
    expect(isRemoteOrInlineUrl('blob:https://x/y')).toBe(true);
    expect(isRemoteOrInlineUrl('/media/a.png')).toBe(false);
    expect(isRemoteOrInlineUrl('media/a.png')).toBe(false);
  });
});

describe('responsive-image · resolveResponsiveSources', () => {
  it('sem variantes em disco → só o fallback (degradação para <img>)', () => {
    const sources = resolveResponsiveSources('/media/foo.jpg', () => false);
    expect(sources).toEqual({ fallback: '/media/foo.jpg' });
    expect(hasResponsiveVariants(sources)).toBe(false);
  });

  it('só a variante webp existir → avif ausente, webp presente', () => {
    const exists = (candidate: string) => candidate === '/media/foo.webp';
    const sources = resolveResponsiveSources('/media/foo.jpg', exists);
    expect(sources).toEqual({ fallback: '/media/foo.jpg', webp: '/media/foo.webp' });
    expect(hasResponsiveVariants(sources)).toBe(true);
  });

  it('avif + webp existirem → ambas as fontes na ordem avif → webp', () => {
    const sources = resolveResponsiveSources('/media/foo.png', () => true);
    expect(sources).toEqual({
      fallback: '/media/foo.png',
      avif: '/media/foo.avif',
      webp: '/media/foo.webp',
    });
    expect(hasResponsiveVariants(sources)).toBe(true);
  });

  it('imagem remota nunca consulta o predicado nem gera variantes', () => {
    let calls = 0;
    const sources = resolveResponsiveSources('https://cdn.example.com/foo.jpg', () => {
      calls += 1;
      return true;
    });
    expect(calls).toBe(0);
    expect(sources).toEqual({ fallback: 'https://cdn.example.com/foo.jpg' });
  });
});
