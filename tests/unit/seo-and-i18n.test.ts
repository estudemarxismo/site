import { describe, expect, it } from 'vitest';
import {
  buildCanonicalAndAlternates,
  getLocaleFromPath,
  getLocalizedPath,
  stripLocalePrefix,
} from '../../src/i18n/locales';
import { useTranslations } from '../../src/i18n/ui';
import {
  buildBookJsonLd,
  buildBreadcrumbJsonLd,
  buildCourseJsonLd,
  buildFaqPageJsonLd,
  buildScholarlyArticleJsonLd,
  buildWebSiteJsonLd,
} from '../../src/lib/seo';

describe('Estrutura i18n (PT-BR padrão + fallback ES/EN)', () => {
  it('detecta locale por caminho e resolve rotas localizadas com fallback seguro', () => {
    expect(getLocaleFromPath('/')).toBe('pt-br');
    expect(getLocaleFromPath('/estudo/o-capital-a-mercadoria/')).toBe('pt-br');
    expect(getLocaleFromPath('/es/estudo/o-capital/')).toBe('es');
    expect(getLocaleFromPath('/en/glossario/')).toBe('en');

    expect(stripLocalePrefix('/es/glossario/')).toBe('/glossario/');
    expect(getLocalizedPath('/glossario/', 'pt-br')).toBe('/glossario/');
    expect(getLocalizedPath('/glossario/', 'es')).toBe('/es/glossario/');
    expect(getLocalizedPath('/glossario/', 'en')).toBe('/en/glossario/');
  });

  it('gera canonical e alternates com hreflang x-default', () => {
    const res = buildCanonicalAndAlternates(
      'https://estudemarxismo.com.br',
      '/trilhas/primeiros-passos/',
      ['pt-br', 'es'],
    );
    expect(res.locale).toBe('pt-br');
    expect(res.canonicalUrl).toBe('https://estudemarxismo.com.br/trilhas/primeiros-passos/');
    expect(res.alternates).toEqual([
      { hreflang: 'pt-BR', href: 'https://estudemarxismo.com.br/trilhas/primeiros-passos/' },
      { hreflang: 'es', href: 'https://estudemarxismo.com.br/es/trilhas/primeiros-passos/' },
      { hreflang: 'x-default', href: 'https://estudemarxismo.com.br/trilhas/primeiros-passos/' },
    ]);
  });

  it('fornece traduções para pt-br, es e en', () => {
    expect(useTranslations('pt-br')('nav.home')).toBe('Início');
    expect(useTranslations('es')('nav.home')).toBe('Inicio');
    expect(useTranslations('en')('nav.home')).toBe('Home');
  });
});

describe('Dados Estruturados JSON-LD (Schema.org)', () => {
  it('gera WebSite, Book, ScholarlyArticle, Course, FAQPage e BreadcrumbList válidos', () => {
    const web = buildWebSiteJsonLd();
    expect(web['@type']).toBe('WebSite');
    expect(web.isAccessibleForFree).toBe(true);

    const book = buildBookJsonLd({
      title: 'O Capital — Cap. I',
      description: 'A mercadoria',
      url: '/estudo/o-capital-a-mercadoria/',
      authorName: 'Karl Marx',
      year: 1867,
      license: 'Dominio Publico',
    });
    expect(book['@type']).toBe('Book');
    expect(book.url).toBe('https://estudemarxismo.com.br/estudo/o-capital-a-mercadoria/');
    expect(book.license).toContain('publicdomain');

    const article = buildScholarlyArticleJsonLd({
      title: 'Como ler O Capital',
      description: 'Guia de estudo',
      url: '/analises/como-ler-o-capital/',
      authorName: 'Estude Marxismo',
      year: 2026,
    });
    expect(article['@type']).toBe('ScholarlyArticle');
    expect(article.isAccessibleForFree).toBe(true);

    const course = buildCourseJsonLd({
      title: 'Primeiros Passos',
      description: 'Introdução ao marxismo',
      url: '/trilhas/primeiros-passos/',
      steps: [{ name: 'Etapa 1', url: '/estudo/teses-sobre-feuerbach/' }],
    });
    expect(course['@type']).toBe('Course');
    expect(course.syllabusSections).toHaveLength(1);

    const faq = buildFaqPageJsonLd(
      [{ question: 'Por onde começar?', answer: 'Pela trilha Primeiros Passos.' }],
      '/estudantes/faq/',
    );
    expect(faq['@type']).toBe('FAQPage');
    expect(faq.mainEntity).toHaveLength(1);

    const crumbs = buildBreadcrumbJsonLd([
      { name: 'Início', url: '/' },
      { name: 'Glossário', url: '/glossario/' },
    ]);
    expect(crumbs['@type']).toBe('BreadcrumbList');
    expect(crumbs.itemListElement[1].position).toBe(2);
  });
});
