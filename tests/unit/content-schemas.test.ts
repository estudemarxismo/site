import { describe, it, expect } from 'vitest';
import {
  analiseSchema,
  classifyHistoricalPeriod,
  glossarioSchema,
  isMiaSource,
  normalizeContentSlug,
  textoSchema,
  timelineSchema,
  trilhaSchema,
} from '../../src/lib/content-schemas';

const validBaseTexto = {
  titulo: 'O Capital, Livro I — Capítulo I',
  resumo: 'Estudo orientado sobre mercadoria, valor de uso, valor de troca e fetichismo.',
  autor: 'Karl Marx',
  autor_slug: 'karl-marx',
  ano: 1867,
  categoria_principal: 'economia-politica' as const,
  nivel_leitura: 'intermediario' as const,
  tempo_leitura_min: 18,
  pre_requisitos: ['salario-preco-e-lucro'],
  conceitos_chave: ['mercadoria'],
  relacionados: ['manifesto-do-partido-comunista'],
  status: 'publicado' as const,
  licenca: 'CC BY-SA 4.0' as const,
  fonte_nome: 'Marxists Internet Archive — O Capital',
  fonte_url: 'https://www.marxists.org/portugues/marx/1867/ocapital-v1/index.htm',
  revisao_direitos_autorais: true,
};

describe('content-schemas (astro/zod)', () => {
  it('aceita texto publicado com atribuição MIA completa e revisao_direitos_autorais true', () => {
    const parsed = textoSchema.safeParse(validBaseTexto);
    expect(parsed.success).toBe(true);
  });

  it('rejeita texto publicado com revisao_direitos_autorais false', () => {
    const parsed = textoSchema.safeParse({
      ...validBaseTexto,
      revisao_direitos_autorais: false,
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues.some((i) => i.path.includes('revisao_direitos_autorais'))).toBe(
        true,
      );
    }
  });

  it('permite rascunho ainda sem revisao_direitos_autorais concluída', () => {
    const parsed = textoSchema.safeParse({
      ...validBaseTexto,
      status: 'rascunho',
      revisao_direitos_autorais: false,
    });
    expect(parsed.success).toBe(true);
  });

  it('rejeita conteúdo do MIA sem fonte_url obrigatória', () => {
    const parsed = textoSchema.safeParse({
      ...validBaseTexto,
      fonte_url: undefined,
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues.some((i) => i.path.includes('fonte_url'))).toBe(true);
    }
  });

  it('permite texto/análise autoral sem fonte_url externa', () => {
    const parsed = analiseSchema.safeParse({
      titulo: 'Como ler O Capital',
      tipo: 'guia',
      resumo: 'Guia metodológico prático para a primeira leitura do Livro I.',
      autor: 'Equipe Estude Marxismo',
      autor_slug: 'equipe-estude-marxismo',
      ano: 2026,
      categoria_principal: 'economia-politica',
      nivel_leitura: 'iniciante',
      tempo_leitura_min: 8,
      status: 'publicado',
      licenca: 'CC BY-SA 4.0',
      fonte_nome: 'Autoral — Estude Marxismo',
      revisao_direitos_autorais: true,
    });
    expect(parsed.success).toBe(true);
  });

  it('valida trilha com etapas ordenadas e rejeita ordem duplicada', () => {
    const ok = trilhaSchema.safeParse({
      titulo: 'Primeiros Passos',
      resumo: 'Roteiro inicial para quem nunca leu Marx e Engels.',
      perfil: 'total-iniciante',
      ritmo_sugerido: '15 min/dia',
      tempo_total_min: 180,
      categoria_principal: 'materialismo-historico',
      etapas: [
        {
          ordem: 1,
          titulo: 'Etapa 1',
          ref: 'manifesto-do-partido-comunista',
          tempo_min: 14,
          objetivo: 'Entender a formação histórica das classes sociais.',
        },
        {
          ordem: 2,
          titulo: 'Etapa 2',
          ref: 'salario-preco-e-lucro',
          tempo_min: 15,
          objetivo: 'Compreender força de trabalho e mais-valia.',
        },
      ],
      status: 'publicado',
      licenca: 'CC BY-SA 4.0',
      fonte_nome: 'Autoral — Estude Marxismo',
      revisao_direitos_autorais: true,
    });
    expect(ok.success).toBe(true);

    const dup = trilhaSchema.safeParse({
      ...(ok.success ? ok.data : {}),
      etapas: [
        {
          ordem: 1,
          titulo: 'A',
          ref: 'manifesto-do-partido-comunista',
          tempo_min: 10,
          objetivo: 'Objetivo de teste da primeira etapa.',
        },
        {
          ordem: 1,
          titulo: 'B',
          ref: 'salario-preco-e-lucro',
          tempo_min: 10,
          objetivo: 'Objetivo duplicado na ordem.',
        },
      ],
    });
    expect(dup.success).toBe(false);
  });

  it('valida glossario e timeline com campos obrigatórios', () => {
    expect(
      glossarioSchema.safeParse({
        termo: 'Mercadoria',
        definicao_curta: 'Objeto produzido para a troca no mercado; une valor de uso e valor.',
        categoria_principal: 'economia-politica',
        status: 'publicado',
        licenca: 'CC BY-SA 4.0',
        fonte_nome: 'Autoral — Estude Marxismo',
        revisao_direitos_autorais: true,
      }).success,
    ).toBe(true);

    expect(
      timelineSchema.safeParse({
        ano: 1871,
        titulo: 'Comuna de Paris',
        trilha_temporal: 'historico',
        resumo: 'Primeira experiência histórica de autogoverno da classe trabalhadora.',
        categoria_principal: 'historia-movimentos',
        status: 'publicado',
        licenca: 'CC BY-SA 4.0',
        fonte_nome: 'Autoral — Estude Marxismo',
        revisao_direitos_autorais: true,
      }).success,
    ).toBe(true);
  });

  it('normaliza slugs, classifica períodos históricos e identifica fontes MIA', () => {
    expect(normalizeContentSlug('pt-br/o-capital-a-mercadoria.mdx')).toBe(
      'o-capital-a-mercadoria',
    );
    expect(normalizeContentSlug('pt-br\\primeiros-passos.json')).toBe('primeiros-passos');
    // Multi-locale (refs #58): qualquer prefixo de locale BCP-47 é removido — não só pt-br/.
    expect(normalizeContentSlug('es/o-capital.mdx')).toBe('o-capital');
    expect(normalizeContentSlug('en-us/state-and-revolution.mdx')).toBe('state-and-revolution');

    expect(classifyHistoricalPeriod(1848).id).toBe('1840-1869');
    expect(classifyHistoricalPeriod(1871).id).toBe('1870-1916');
    expect(classifyHistoricalPeriod(1917).id).toBe('1917-1945');
    expect(classifyHistoricalPeriod(2026).id).toBe('1946-2026');

    expect(isMiaSource('Marxists Internet Archive — O Capital')).toBe(true);
    expect(isMiaSource('Tradução de voluntários do MIA')).toBe(true);
    expect(isMiaSource('Autoral — Estude Marxismo')).toBe(false);
  });

  it('aceita status de Soft Delete (arquivado e excluido com deleted_at) sem remoção física', () => {
    const archived = textoSchema.safeParse({
      ...validBaseTexto,
      status: 'arquivado',
    });
    expect(archived.success).toBe(true);

    const softDeleted = textoSchema.safeParse({
      ...validBaseTexto,
      status: 'excluido',
      deleted_at: '2026-12-15T14:00:00.000Z',
    });
    expect(softDeleted.success).toBe(true);
  });

  it('aceita lista de múltiplos autores (autores[]) em textos e análises (#33)', () => {
    const multiAuthor = textoSchema.safeParse({
      ...validBaseTexto,
      autor: 'Karl Marx e Friedrich Engels',
      autor_slug: 'karl-marx-friedrich-engels',
      autores: [
        { nome: 'Karl Marx', slug: 'karl-marx' },
        { nome: 'Friedrich Engels', slug: 'friedrich-engels' },
      ],
    });
    expect(multiAuthor.success).toBe(true);
  });
});
