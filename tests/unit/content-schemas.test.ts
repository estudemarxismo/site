import { describe, it, expect } from 'vitest';
import {
  analiseSchema,
  classifyHistoricalPeriod,
  glossarioSchema,
  isMiaSource,
  normalizeContentSlug,
  textoSchema,
  timelineMetaSchema,
  timelineSchema,
  trilhaSchema,
  type TimelineMeta,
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

const validTimelineMeta = {
  titulo_curto: 'A Guerra Civil na França',
  local_publicacao: 'Londres, jun. 1871',
  conceito_destaque: 'Estado Operário & Democracia Direta',
  impacto: 'Refundação do Estado pela Comuna',
};

const validWorkdayIsotype = {
  variant: 'workday' as const,
  titulo_explorador: '1871 · Jornada de Trabalho e Mais-Valia',
  total_horas: 12,
  horas_necessarias: 6,
  rotulo_necessario: 'Trabalho Necessário',
  subrotulo_necessario: '6h · Reprodução da força de trabalho',
  rotulo_excedente: 'Trabalho Excedente / Mais-Valia',
  subrotulo_excedente: '6h · Valor apropriado',
  legenda_pago: '6h · Trabalho Pago',
  legenda_nao_pago: '6h · Trabalho Não-Pago (Total: 12h)',
};

describe('destacar_na_timeline e timeline_meta — contrato @estudemarxismo/shared 1.5.0 (#28)', () => {
  it('R1 — texto sem os campos novos continua válido: flag false por default e timeline_meta undefined', () => {
    const parsed = textoSchema.parse(validBaseTexto);
    expect(parsed.destacar_na_timeline).toBe(false);
    expect(parsed.timeline_meta).toBeUndefined();
  });

  it('B1 — regressão do pin: destacar_na_timeline é reconhecido e preservado (1.4.0 descartava em silêncio)', () => {
    const parsed = textoSchema.parse({ ...validBaseTexto, destacar_na_timeline: true });
    expect(parsed.destacar_na_timeline).toBe(true);
    expect(parsed.timeline_meta).toBeUndefined();
  });

  it('aceita destacar_na_timeline: true com timeline_meta válido (todos os 5 campos, isotype workday)', () => {
    const parsed = textoSchema.safeParse({
      ...validBaseTexto,
      destacar_na_timeline: true,
      timeline_meta: { ...validTimelineMeta, explorador_isotype: validWorkdayIsotype },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.destacar_na_timeline).toBe(true);
      expect(parsed.data.timeline_meta).toEqual({
        ...validTimelineMeta,
        explorador_isotype: validWorkdayIsotype,
      });
    }
  });

  it('timelineMetaSchema reexportado é estrito e aceita só a allowlist de 5 campos', () => {
    const meta: TimelineMeta = timelineMetaSchema.parse(validTimelineMeta);
    expect(meta.titulo_curto).toBe('A Guerra Civil na França');
    expect(timelineMetaSchema.safeParse({ ...validTimelineMeta, extra: 'x' }).success).toBe(false);
  });

  it('B5 — timeline_meta com flag false falha com issue no path timeline_meta', () => {
    const parsed = textoSchema.safeParse({
      ...validBaseTexto,
      destacar_na_timeline: false,
      timeline_meta: validTimelineMeta,
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path.join('.') === 'timeline_meta');
      expect(issue?.message).toBe('timeline_meta exige destacar_na_timeline: true');
    }
  });

  it('B5 — timeline_meta com flag ausente falha com issue no path timeline_meta', () => {
    const parsed = textoSchema.safeParse({ ...validBaseTexto, timeline_meta: validTimelineMeta });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path.join('.') === 'timeline_meta');
      expect(issue?.message).toBe('timeline_meta exige destacar_na_timeline: true');
    }
  });

  it.each([
    'titulo_corto',
    'href',
    'slug',
    'ano',
    'categoria_principal',
    'relacionados',
    'trilha_temporal',
  ])('B6 — chave desconhecida %s em timeline_meta falha por .strict() (unrecognized_keys)', (chave) => {
    const parsed = textoSchema.safeParse({
      ...validBaseTexto,
      destacar_na_timeline: true,
      timeline_meta: { ...validTimelineMeta, [chave]: 'valor-proibido' },
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.code === 'unrecognized_keys');
      expect(issue).toBeDefined();
      const keys = (issue as { keys?: string[] } | undefined)?.keys ?? [];
      expect(keys).toContain(chave);
    }
  });

  it.each([
    ['string', 'sim'],
    ['número', 1],
    ['null', null],
  ])('rejeita destacar_na_timeline não booleano (%s)', (_label, valor) => {
    const parsed = textoSchema.safeParse({ ...validBaseTexto, destacar_na_timeline: valor });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues.some((i) => i.path.includes('destacar_na_timeline'))).toBe(true);
    }
  });

  it.each([
    ['string', 'não é objeto'],
    ['array', ['titulo_curto']],
  ])('rejeita timeline_meta não objeto (%s)', (_label, valor) => {
    const parsed = textoSchema.safeParse({
      ...validBaseTexto,
      destacar_na_timeline: true,
      timeline_meta: valor,
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues.some((i) => i.path.includes('timeline_meta'))).toBe(true);
    }
  });

  it('B7 — timeline_meta.explorador_isotype workday com horas_necessarias >= total_horas falha no path do issue', () => {
    const parsed = textoSchema.safeParse({
      ...validBaseTexto,
      destacar_na_timeline: true,
      timeline_meta: {
        ...validTimelineMeta,
        explorador_isotype: { ...validWorkdayIsotype, total_horas: 8, horas_necessarias: 8 },
      },
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const issue = parsed.error.issues.find(
        (i) => i.path.join('.') === 'timeline_meta.explorador_isotype.horas_necessarias',
      );
      expect(issue).toBeDefined();
      expect(issue?.message).toContain('horas_necessarias');
    }
  });

  it('B7 — timeline_meta.explorador_isotype com variante desconhecida falha em timeline_meta.explorador_isotype', () => {
    const parsed = textoSchema.safeParse({
      ...validBaseTexto,
      destacar_na_timeline: true,
      timeline_meta: {
        ...validTimelineMeta,
        explorador_isotype: { variant: 'pie', titulo_explorador: 'Diagrama inválido' },
      },
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(
        parsed.error.issues.some((i) =>
          i.path.join('.').startsWith('timeline_meta.explorador_isotype'),
        ),
      ).toBe(true);
    }
  });

  it.each([2, 5])(
    'B7 — timeline_meta.explorador_isotype sequence com %i etapas falha (esperado 3–4)',
    (totalEtapas) => {
      const etapa = {
        rotulo: 'Etapa',
        subrotulo: 'Fase',
        icone: 'book' as const,
        nota: 'Nota descritiva da etapa do diagrama.',
      };
      const parsed = textoSchema.safeParse({
        ...validBaseTexto,
        destacar_na_timeline: true,
        timeline_meta: {
          ...validTimelineMeta,
          explorador_isotype: {
            variant: 'sequence',
            titulo_explorador: 'Diagrama com etapas inválidas',
            etapas: Array.from({ length: totalEtapas }, () => ({ ...etapa })),
          },
        },
      });
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        expect(
          parsed.error.issues.some((i) =>
            i.path.join('.').startsWith('timeline_meta.explorador_isotype'),
          ),
        ).toBe(true);
      }
    },
  );

  it('B7 — timeline_meta.explorador_isotype polarity válido é aceito', () => {
    const parsed = textoSchema.safeParse({
      ...validBaseTexto,
      destacar_na_timeline: true,
      timeline_meta: {
        ...validTimelineMeta,
        explorador_isotype: {
          variant: 'polarity',
          titulo_explorador: '1871 · Polarização',
          relacao: 'Contradição estrutural',
          polo_a: {
            rotulo: 'Burguesia',
            subrotulo: 'Meios de produção',
            quantidade: 2,
            icone: 'factory',
            nota: 'Controla o capital produtivo.',
          },
          polo_b: {
            rotulo: 'Proletariado',
            subrotulo: 'Força de trabalho',
            quantidade: 6,
            icone: 'worker',
            nota: 'Vende sua força de trabalho.',
          },
          sintese: 'A história de toda sociedade até hoje é a história das lutas de classes.',
        },
      },
    });
    expect(parsed.success).toBe(true);
  });

  it('R11 — textoSchema raiz continua strip: copyrightReviewed* e chaves desconhecidas não sobrevivem ao parse', () => {
    const parsed = textoSchema.parse({
      ...validBaseTexto,
      destacar_na_timeline: true,
      timeline_meta: validTimelineMeta,
      copyrightReviewed: true,
      copyrightReviewedBy: '0193a5f0-0000-7000-8000-000000000052',
      copyrightReviewedByName: 'Revisora de Direitos Autorais',
      copyrightReviewedAt: '2026-12-20T03:00:00.000Z',
      campo_desconhecido: 'x',
    });
    expect(Object.keys(parsed).filter((key) => /copyrightReviewed/i.test(key))).toEqual([]);
    expect(Object.keys(parsed)).not.toContain('campo_desconhecido');
    expect(parsed.destacar_na_timeline).toBe(true);
    expect(parsed.timeline_meta).toEqual(validTimelineMeta);
  });
});
