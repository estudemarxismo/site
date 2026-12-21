import { describe, it, expect } from 'vitest';
import {
  textoSchema,
  timelineSchema,
  type TextoData,
  type TimelineData,
} from '../../src/lib/content-schemas';
import {
  buildMilestoneFromExplicit,
  buildMilestoneFromTexto,
  buildTimelineMilestones,
  collectExplicitLinkedTextSlugs,
  type TimelineSourceEntry,
} from '../../src/lib/timeline-milestones';
import {
  buildFallbackIsotype,
  findSynchronizedMilestoneSlugs,
  sortMilestonesChronologically,
} from '../../src/lib/timeline';
import {
  resolveNodeHref,
  type GraphNode,
  type GraphNodeType,
} from '../../src/lib/content-graph';
import { CATEGORY_META } from '../../src/lib/catalog';

const HISTORIA = CATEGORY_META['historia-movimentos'];
const MATERIALISMO = CATEGORY_META['materialismo-historico'];
const ECONOMIA = CATEGORY_META['economia-politica'];

const BASE_TEXTO = {
  titulo: 'A Guerra Civil na França — Lições da Comuna de Paris (1871)',
  titulo_curto: 'A Guerra Civil na França',
  resumo:
    'Análise histórica de Karl Marx sobre a Comuna de Paris de 1871 e a refundação do Estado.',
  autor: 'Karl Marx',
  autor_slug: 'karl-marx',
  ano: 1871,
  idioma: 'pt-br',
  categoria_principal: 'historia-movimentos',
  nivel_leitura: 'intermediario',
  tempo_leitura_min: 15,
  pre_requisitos: [],
  conceitos_chave: ['comuna-de-paris', 'estado-operario'],
  relacionados: ['o-estado-e-a-revolucao', '1871-comuna-de-paris'],
  status: 'publicado',
  licenca: 'CC BY-SA 4.0',
  fonte_nome: 'Marxists Internet Archive — A Guerra Civil na França (1871)',
  fonte_origem: 'mia',
  fonte_url: 'https://www.marxists.org/portugues/marx/1871/guerra_civil/index.htm',
  tradutores: ['Síntese didática baseada no MIA'],
  transcritores_mia: [],
  revisao_direitos_autorais: true,
  destacar_na_timeline: true,
  timeline_meta: {
    titulo_curto: 'A Guerra Civil na França',
    local_publicacao: 'Londres, jun. 1871',
    conceito_destaque: 'Estado Operário & Democracia Direta',
  },
};

const BASE_TIMELINE = {
  ano: 1848,
  titulo: 'Publicação do Manifesto do Partido Comunista',
  titulo_curto: 'Manifesto Comunista',
  subtitulo: 'Marx & Engels',
  local_publicacao: 'Londres, fev. 1848',
  conceito_destaque: 'Luta de Classes & Modo de Produção',
  impacto: 'Síntese programática do materialismo histórico',
  trilha_temporal: 'teorico',
  resumo:
    'Marx e Engels publicam em Londres a síntese programática do materialismo histórico em 1848.',
  idioma: 'pt-br',
  categoria_principal: 'materialismo-historico',
  conceitos_chave: ['luta-de-classes'],
  relacionados: ['manifesto-do-partido-comunista', '1848-revolucoes-europeias'],
  status: 'publicado',
  licenca: 'CC BY-SA 4.0',
  fonte_nome: 'Autoral — Estude Marxismo',
  fonte_origem: 'autoral',
  revisao_direitos_autorais: true,
};

function textoEntry(
  id: string,
  overrides: Record<string, unknown> = {},
): TimelineSourceEntry<TextoData> {
  return { id, data: textoSchema.parse({ ...BASE_TEXTO, ...overrides }) };
}

function timelineEntry(
  id: string,
  overrides: Record<string, unknown> = {},
): TimelineSourceEntry<TimelineData> {
  return { id, data: timelineSchema.parse({ ...BASE_TIMELINE, ...overrides }) };
}

function makeNode(slug: string, type: GraphNodeType, title: string): GraphNode {
  const cat = CATEGORY_META['historia-movimentos'];
  return {
    id: `${type}:${slug}`,
    slug,
    type,
    title,
    summary: `Resumo de ${title}`,
    href: resolveNodeHref(type, slug),
    category: cat.slug as GraphNode['category'],
    categoryTitle: cat.title,
    token: cat.token,
  };
}

function indexNodes(...nodes: GraphNode[]): ReadonlyMap<string, GraphNode> {
  return new Map(nodes.map((node) => [node.slug, node]));
}

const PILOTO_NODES: GraphNode[] = [
  makeNode('comuna-de-paris', 'glossario', 'Comuna de Paris'),
  makeNode('estado-operario', 'glossario', 'Estado Operário'),
  makeNode('o-estado-e-a-revolucao', 'texto', 'O Estado e a Revolução'),
  makeNode('1871-comuna-de-paris', 'timeline', 'Comuna de Paris (marco)'),
];

const CUSTOM_ISOTYPE = buildFallbackIsotype(
  '1871 · Diagrama próprio da Guerra Civil',
  'teorico',
  HISTORIA.title,
);

describe('timeline-milestones — construtor puro (spec destacar-na-timeline)', () => {
  describe('(a) texto elegível gera 1 marco derivado teorico', () => {
    it('gera slug = id do texto, ano do texto, endYear undefined, track teorico, CTA e isotype fallback', () => {
      const entry = textoEntry('a-guerra-civil-na-franca');
      const milestones = buildTimelineMilestones({
        timeline: [],
        textos: [entry],
        nodes: PILOTO_NODES,
      });

      expect(milestones).toHaveLength(1);
      const [milestone] = milestones;

      expect(milestone.slug).toBe('a-guerra-civil-na-franca');
      expect(milestone.year).toBe(1871);
      expect(milestone.endYear).toBeUndefined();
      expect(milestone.track).toBe('teorico');
      expect(milestone.primaryCta).toEqual({
        label: 'Ler obra completa',
        href: '/estudo/a-guerra-civil-na-franca/',
      });
      expect(milestone.isotype).toEqual(
        buildFallbackIsotype('1871 · A Guerra Civil na França', 'teorico', HISTORIA.title),
      );
      expect(milestone.isotype.variant).toBe('sequence');
      expect(milestone.category).toBe('historia-movimentos');
      expect(milestone.categoryTitle).toBe(HISTORIA.title);
      expect(milestone.categoryShortTitle).toBe(HISTORIA.shortTitle);
      expect(milestone.token).toBe(HISTORIA.token);
      expect(milestone.title).toBe(BASE_TEXTO.titulo);
      expect(milestone.shortTitle).toBe('A Guerra Civil na França');
      expect(milestone.subtitle).toBe('Karl Marx');
      expect(milestone.summary).toBe(BASE_TEXTO.resumo);
    });

    it('devolve lista vazia quando não há marcos explícitos nem textos elegíveis', () => {
      expect(buildTimelineMilestones({ timeline: [], textos: [], nodes: [] })).toEqual([]);
    });
  });

  describe('R5 — mapeamento de campos (timeline_meta → texto → default)', () => {
    it('timeline_meta vence os campos de curadoria, mas nunca o título completo, o slug ou o ano', () => {
      const entry = textoEntry('a-guerra-civil-na-franca', {
        timeline_meta: {
          titulo_curto: 'Guerra Civil na França',
          local_publicacao: 'Londres, jun. 1871',
          conceito_destaque: 'Estado Operário & Democracia Direta',
          impacto: 'Refundação do Estado pela Comuna',
          explorador_isotype: CUSTOM_ISOTYPE,
        },
      });

      const milestone = buildMilestoneFromTexto(entry, indexNodes(...PILOTO_NODES));

      expect(milestone.title).toBe(BASE_TEXTO.titulo);
      expect(milestone.shortTitle).toBe('Guerra Civil na França');
      expect(milestone.publicationPlace).toBe('Londres, jun. 1871');
      expect(milestone.highlightConcept).toBe('Estado Operário & Democracia Direta');
      expect(milestone.impact).toBe('Refundação do Estado pela Comuna');
      expect(milestone.isotype).toEqual(CUSTOM_ISOTYPE);
      expect(milestone.slug).toBe('a-guerra-civil-na-franca');
      expect(milestone.year).toBe(1871);
      expect(milestone.endYear).toBeUndefined();
    });

    it('sem timeline_meta, usa titulo_curto do texto, concatena conceitos, local = ano, impacto = descrição da categoria e isotype fallback', () => {
      const entry = textoEntry('a-guerra-civil-na-franca', {
        timeline_meta: undefined,
        titulo_curto: 'Guerra Civil (texto)',
        conceitos_chave: ['comuna-de-paris', 'estado-operario'],
        relacionados: ['o-estado-e-a-revolucao', '1871-comuna-de-paris'],
      });

      const milestone = buildMilestoneFromTexto(entry, indexNodes(...PILOTO_NODES));

      expect(milestone.shortTitle).toBe('Guerra Civil (texto)');
      expect(milestone.publicationPlace).toBe('1871');
      expect(milestone.highlightConcept).toBe('Comuna de Paris · Estado Operário');
      expect(milestone.impact).toBe(HISTORIA.description);
      expect(milestone.isotype).toEqual(
        buildFallbackIsotype('1871 · Guerra Civil (texto)', 'teorico', HISTORIA.title),
      );
    });

    it('sem timeline_meta nem titulo_curto, shortTitle cai para o título completo', () => {
      const entry = textoEntry('a-guerra-civil-na-franca', {
        timeline_meta: undefined,
        titulo_curto: undefined,
      });

      const milestone = buildMilestoneFromTexto(entry, indexNodes(...PILOTO_NODES));

      expect(milestone.shortTitle).toBe(BASE_TEXTO.titulo);
      expect(milestone.isotype).toEqual(
        buildFallbackIsotype(`1871 · ${BASE_TEXTO.titulo}`, 'teorico', HISTORIA.title),
      );
    });

    it('R7 — com timeline_meta.titulo_curto e sem explorador_isotype, o fallback usa o shortTitle curado', () => {
      const entry = textoEntry('a-guerra-civil-na-franca', {
        timeline_meta: { titulo_curto: 'Guerra Civil na França' },
      });

      const milestone = buildMilestoneFromTexto(entry, indexNodes(...PILOTO_NODES));

      expect(milestone.isotype).toEqual(
        buildFallbackIsotype('1871 · Guerra Civil na França', 'teorico', HISTORIA.title),
      );
    });

    it('B10 — subtitle usa formatAuthorsList(autores) quando autores[] está preenchido', () => {
      const dois = textoEntry('a-guerra-civil-na-franca', {
        autores: [
          { nome: 'Karl Marx', slug: 'karl-marx' },
          { nome: 'Friedrich Engels', slug: 'friedrich-engels' },
        ],
      });
      const tres = textoEntry('a-guerra-civil-na-franca', {
        autores: [
          { nome: 'Ana', slug: 'ana' },
          { nome: 'Bruno', slug: 'bruno' },
          { nome: 'Carla', slug: 'carla' },
        ],
      });

      expect(buildMilestoneFromTexto(dois, new Map()).subtitle).toBe('Karl Marx e Friedrich Engels');
      expect(buildMilestoneFromTexto(tres, new Map()).subtitle).toBe('Ana, Bruno e Carla');
    });

    it('conceitos e relacionados usam os nós do grafo (títulos, href, typeLabel)', () => {
      const entry = textoEntry('a-guerra-civil-na-franca', { timeline_meta: undefined });
      const milestone = buildMilestoneFromTexto(entry, indexNodes(...PILOTO_NODES));

      expect(milestone.concepts).toEqual([
        {
          slug: 'comuna-de-paris',
          title: 'Comuna de Paris',
          href: '/glossario/#comuna-de-paris',
          type: 'glossario',
          typeLabel: 'Verbete',
        },
        {
          slug: 'estado-operario',
          title: 'Estado Operário',
          href: '/glossario/#estado-operario',
          type: 'glossario',
          typeLabel: 'Verbete',
        },
      ]);
      expect(milestone.relatedWorks).toEqual([
        {
          slug: 'o-estado-e-a-revolucao',
          title: 'O Estado e a Revolução',
          href: '/estudo/o-estado-e-a-revolucao/',
          type: 'texto',
          typeLabel: 'Texto',
        },
      ]);
      expect(milestone.relatedTimelineSlugs).toEqual(['1871-comuna-de-paris']);
    });
  });

  describe('R6 — primaryCta do derivado é sempre a obra completa', () => {
    it('sem nenhum relacionado, mantém label "Ler obra completa" e href calculado por resolveNodeHref', () => {
      const entry = textoEntry('a-guerra-civil-na-franca', {
        timeline_meta: undefined,
        conceitos_chave: [],
        relacionados: [],
      });

      const milestone = buildMilestoneFromTexto(entry, new Map());

      expect(milestone.primaryCta).toEqual({
        label: 'Ler obra completa',
        href: '/estudo/a-guerra-civil-na-franca/',
      });
      expect(milestone.primaryCta?.href).toBe(resolveNodeHref('texto', 'a-guerra-civil-na-franca'));
    });

    it('não troca o CTA por "Ler guia relacionado" mesmo quando há uma análise relacionada', () => {
      const entry = textoEntry('a-guerra-civil-na-franca', {
        timeline_meta: undefined,
        conceitos_chave: [],
        relacionados: ['guia-o-capital'],
      });
      const nodes = [makeNode('guia-o-capital', 'analise', 'Guia de leitura de O Capital')];

      const milestone = buildMilestoneFromTexto(entry, indexNodes(...nodes));

      expect(milestone.relatedWorks.map((work) => work.type)).toEqual(['analise']);
      expect(milestone.primaryCta).toEqual({
        label: 'Ler obra completa',
        href: '/estudo/a-guerra-civil-na-franca/',
      });
    });
  });

  describe('R2 — filtros de elegibilidade', () => {
    it.each([
      ['status rascunho', { status: 'rascunho' }],
      ['status arquivado', { status: 'arquivado' }],
      ['status excluido (soft delete)', { status: 'excluido', deleted_at: '2026-12-20T00:00:00.000Z' }],
      ['idioma es', { idioma: 'es' }],
      ['idioma en', { idioma: 'en' }],
      ['flag false', { destacar_na_timeline: false, timeline_meta: undefined }],
      ['flag ausente (default false)', { destacar_na_timeline: undefined, timeline_meta: undefined }],
    ])('não gera marco derivado para %s', (_label, overrides) => {
      const entry = textoEntry('a-guerra-civil-na-franca', overrides);
      const milestones = buildTimelineMilestones({
        timeline: [],
        textos: [entry],
        nodes: PILOTO_NODES,
      });

      expect(milestones).toEqual([]);
    });

    it('gera o marco no caso-controle (publicado ∧ pt-br ∧ flag true)', () => {
      const entry = textoEntry('a-guerra-civil-na-franca');
      const milestones = buildTimelineMilestones({
        timeline: [],
        textos: [entry],
        nodes: PILOTO_NODES,
      });

      expect(milestones.map((m) => m.slug)).toEqual(['a-guerra-civil-na-franca']);
    });
  });

  describe('R3 — dedupe: o marco explícito vence (B3)', () => {
    const flaggedManifesto = (): TimelineSourceEntry<TextoData> =>
      textoEntry('manifesto-do-partido-comunista', {
        titulo: 'Manifesto do Partido Comunista — Estudo Introdutório',
        titulo_curto: 'Manifesto Comunista',
        ano: 1848,
        categoria_principal: 'materialismo-historico',
        conceitos_chave: [],
        relacionados: [],
        timeline_meta: undefined,
      });

    it('collectExplicitLinkedTextSlugs une os relacionados de todos os marcos explícitos, sem duplicatas', () => {
      const primeiro = timelineEntry('1848-manifesto-comunista');
      const segundo = timelineEntry('1871-comuna-de-paris', {
        ano: 1871,
        titulo: 'Comuna de Paris',
        trilha_temporal: 'historico',
        categoria_principal: 'historia-movimentos',
        relacionados: ['manifesto-do-partido-comunista', 'o-estado-e-a-revolucao'],
      });

      const linked = collectExplicitLinkedTextSlugs([primeiro, segundo]);

      expect(linked).toBeInstanceOf(Set);
      expect([...linked].sort()).toEqual([
        '1848-revolucoes-europeias',
        'manifesto-do-partido-comunista',
        'o-estado-e-a-revolucao',
      ]);
      expect(collectExplicitLinkedTextSlugs([]).size).toBe(0);
    });

    it('texto com flag true citado em relacionados de um explícito NÃO gera card derivado', () => {
      const explicit = timelineEntry('1848-manifesto-comunista');
      const milestones = buildTimelineMilestones({
        timeline: [explicit],
        textos: [flaggedManifesto()],
        nodes: [makeNode('manifesto-do-partido-comunista', 'texto', 'Manifesto do Partido Comunista')],
      });

      expect(milestones.map((m) => m.slug)).toEqual(['1848-manifesto-comunista']);
      expect(milestones.some((m) => m.slug === 'manifesto-do-partido-comunista')).toBe(false);
    });

    it('flag do deduplicado não suprime um derivado de OUTRO texto elegível', () => {
      const explicit = timelineEntry('1848-manifesto-comunista');
      const milestones = buildTimelineMilestones({
        timeline: [explicit],
        textos: [flaggedManifesto(), textoEntry('a-guerra-civil-na-franca')],
        nodes: PILOTO_NODES,
      });

      expect(milestones.map((m) => m.slug)).toEqual([
        '1848-manifesto-comunista',
        'a-guerra-civil-na-franca',
      ]);
    });
  });

  describe('B4/R10 — não há dedupe por ano; par dialético sincroniza', () => {
    const explicitComuna = (): TimelineSourceEntry<TimelineData> =>
      timelineEntry('1871-comuna-de-paris', {
        ano: 1871,
        titulo: 'Comuna de Paris',
        titulo_curto: 'Comuna de Paris',
        trilha_temporal: 'historico',
        categoria_principal: 'historia-movimentos',
        resumo: 'Primeira experiência histórica de autogoverno da classe trabalhadora.',
        conceitos_chave: ['comuna-de-paris'],
        relacionados: ['o-estado-e-a-revolucao'],
      });

    it('explícito de 1871 que não cita o texto + derivado de 1871 geram dois marcos distintos', () => {
      const milestones = buildTimelineMilestones({
        timeline: [explicitComuna()],
        textos: [textoEntry('a-guerra-civil-na-franca', { timeline_meta: undefined })],
        nodes: PILOTO_NODES,
      });

      expect(milestones.map((m) => m.slug)).toEqual([
        'a-guerra-civil-na-franca',
        '1871-comuna-de-paris',
      ]);
      expect(milestones[0].track).toBe('teorico');
      expect(milestones[1].track).toBe('historico');
    });

    it('o derivado de 1871 (teorico) sincroniza com 1871-comuna-de-paris (historico)', () => {
      const milestones = buildTimelineMilestones({
        timeline: [explicitComuna()],
        textos: [textoEntry('a-guerra-civil-na-franca')],
        nodes: PILOTO_NODES,
      });

      expect([...findSynchronizedMilestoneSlugs(milestones, 'a-guerra-civil-na-franca')]).toEqual([
        '1871-comuna-de-paris',
      ]);
      expect([...findSynchronizedMilestoneSlugs(milestones, '1871-comuna-de-paris')]).toEqual([
        'a-guerra-civil-na-franca',
      ]);
    });
  });

  describe('B9/B16 — conceitos e relacionados vazios', () => {
    it('B9 — conceitos_chave vazio sem conceito_destaque cai para o título da categoria e concepts = []', () => {
      const entry = textoEntry('a-guerra-civil-na-franca', {
        timeline_meta: undefined,
        conceitos_chave: [],
      });

      const milestone = buildMilestoneFromTexto(entry, indexNodes(...PILOTO_NODES));

      expect(milestone.concepts).toEqual([]);
      expect(milestone.highlightConcept).toBe(HISTORIA.title);
    });

    it('relacionados vazio zera relatedWorks/relatedTimelineSlugs e filtra slugs sem nó no grafo', () => {
      const vazio = textoEntry('a-guerra-civil-na-franca', {
        timeline_meta: undefined,
        relacionados: [],
      });
      const inexistente = textoEntry('a-guerra-civil-na-franca', {
        timeline_meta: undefined,
        conceitos_chave: ['nao-existe'],
        relacionados: ['nao-existe', '1871-comuna-de-paris', 'o-estado-e-a-revolucao'],
      });

      const semRelacionados = buildMilestoneFromTexto(vazio, indexNodes(...PILOTO_NODES));
      expect(semRelacionados.relatedWorks).toEqual([]);
      expect(semRelacionados.relatedTimelineSlugs).toEqual([]);

      const filtrado = buildMilestoneFromTexto(inexistente, indexNodes(...PILOTO_NODES));
      expect(filtrado.concepts).toEqual([]);
      expect(filtrado.relatedWorks.map((w) => w.slug)).toEqual(['o-estado-e-a-revolucao']);
      expect(filtrado.relatedTimelineSlugs).toEqual(['1871-comuna-de-paris']);
    });

    it('B16 — relacionados com slug de timeline entra em relatedTimelineSlugs e sai de relatedWorks', () => {
      const entry = textoEntry('a-guerra-civil-na-franca', { timeline_meta: undefined });

      const milestone = buildMilestoneFromTexto(entry, indexNodes(...PILOTO_NODES));

      expect(milestone.relatedTimelineSlugs).toEqual(['1871-comuna-de-paris']);
      expect(milestone.relatedWorks.map((w) => w.slug)).toEqual(['o-estado-e-a-revolucao']);
      expect(milestone.relatedWorks.every((w) => w.type !== 'timeline')).toBe(true);
    });
  });

  describe('(f) R10 — ordenação por sortMilestonesChronologically sobre a lista fundida', () => {
    it('ordena ano ↑ → teorico antes de historico → título pt-BR, misturando explícitos e derivados', () => {
      const explicit1917 = timelineEntry('1917-revolucao-russa', {
        ano: 1917,
        titulo: 'Revolução Russa',
        trilha_temporal: 'historico',
        categoria_principal: 'historia-movimentos',
        relacionados: [],
      });
      const explicit1848Historico = timelineEntry('1848-revolucoes-europeias', {
        ano: 1848,
        titulo: 'Revoluções Europeias',
        trilha_temporal: 'historico',
        categoria_principal: 'historia-movimentos',
        relacionados: [],
      });
      const explicit1848Zeta = timelineEntry('1848-zeta', {
        ano: 1848,
        titulo: 'Zeta',
        trilha_temporal: 'teorico',
        categoria_principal: 'materialismo-historico',
        relacionados: [],
      });
      const explicit1848Alfa = timelineEntry('1848-alfa', {
        ano: 1848,
        titulo: 'Alfa',
        trilha_temporal: 'teorico',
        categoria_principal: 'materialismo-historico',
        relacionados: [],
      });
      const explicit1871Historico = timelineEntry('1871-comuna-de-paris', {
        ano: 1871,
        titulo: 'Comuna de Paris',
        trilha_temporal: 'historico',
        categoria_principal: 'historia-movimentos',
        relacionados: [],
      });

      const milestones = buildTimelineMilestones({
        timeline: [
          explicit1917,
          explicit1848Historico,
          explicit1848Zeta,
          explicit1848Alfa,
          explicit1871Historico,
        ],
        textos: [textoEntry('a-guerra-civil-na-franca', { timeline_meta: undefined })],
        nodes: [],
      });

      expect(milestones.map((m) => m.slug)).toEqual([
        '1848-alfa',
        '1848-zeta',
        '1848-revolucoes-europeias',
        'a-guerra-civil-na-franca',
        '1871-comuna-de-paris',
        '1917-revolucao-russa',
      ]);
      expect(milestones).toEqual(sortMilestonesChronologically(milestones));
    });

    it('a ordem de entrada não influencia a saída', () => {
      const a = timelineEntry('1848-alfa', { ano: 1848, titulo: 'Alfa', relacionados: [] });
      const b = timelineEntry('1871-comuna-de-paris', {
        ano: 1871,
        titulo: 'Comuna de Paris',
        trilha_temporal: 'historico',
        categoria_principal: 'historia-movimentos',
        relacionados: [],
      });
      const texto = textoEntry('a-guerra-civil-na-franca', { timeline_meta: undefined });

      const direto = buildTimelineMilestones({ timeline: [a, b], textos: [texto], nodes: [] });
      const invertido = buildTimelineMilestones({ timeline: [b, a], textos: [texto], nodes: [] });

      expect(direto.map((m) => m.slug)).toEqual(invertido.map((m) => m.slug));
    });
  });

  describe('buildMilestoneFromExplicit — extração sem mudança de saída', () => {
    it('reproduz o mapeamento inline legado do marco explícito', () => {
      const explicit = timelineEntry('1848-manifesto-comunista');
      const nodes = [
        makeNode('luta-de-classes', 'glossario', 'Luta de classes'),
        makeNode('manifesto-do-partido-comunista', 'texto', 'Manifesto do Partido Comunista'),
        makeNode('1848-revolucoes-europeias', 'timeline', 'Revoluções Europeias'),
      ];

      const milestone = buildMilestoneFromExplicit(explicit, indexNodes(...nodes));

      expect(milestone).toEqual({
        slug: '1848-manifesto-comunista',
        year: 1848,
        endYear: undefined,
        title: BASE_TIMELINE.titulo,
        shortTitle: 'Manifesto Comunista',
        subtitle: 'Marx & Engels',
        summary: BASE_TIMELINE.resumo,
        track: 'teorico',
        category: 'materialismo-historico',
        categoryTitle: MATERIALISMO.title,
        categoryShortTitle: MATERIALISMO.shortTitle,
        token: MATERIALISMO.token,
        publicationPlace: 'Londres, fev. 1848',
        highlightConcept: 'Luta de Classes & Modo de Produção',
        impact: 'Síntese programática do materialismo histórico',
        concepts: [
          {
            slug: 'luta-de-classes',
            title: 'Luta de classes',
            href: '/glossario/#luta-de-classes',
            type: 'glossario',
            typeLabel: 'Verbete',
          },
        ],
        relatedWorks: [
          {
            slug: 'manifesto-do-partido-comunista',
            title: 'Manifesto do Partido Comunista',
            href: '/estudo/manifesto-do-partido-comunista/',
            type: 'texto',
            typeLabel: 'Texto',
          },
        ],
        relatedTimelineSlugs: ['1848-revolucoes-europeias'],
        primaryCta: {
          label: 'Ler obra completa',
          href: '/estudo/manifesto-do-partido-comunista/',
        },
        isotype: buildFallbackIsotype(
          '1848 · Manifesto Comunista',
          'teorico',
          MATERIALISMO.title,
        ),
      });
    });

    it('mantém a cadeia de fallback do CTA do explícito (texto → análise → trilha → conceito → null)', () => {
      const analise = timelineEntry('1848-analise', { relacionados: ['guia-o-capital'] });
      const trilha = timelineEntry('1848-trilha', { relacionados: ['primeiros-passos'] });
      const conceito = timelineEntry('1848-conceito', { relacionados: [] });
      const nada = timelineEntry('1848-nada', { relacionados: [], conceitos_chave: [] });

      const analiseMap = indexNodes(makeNode('guia-o-capital', 'analise', 'Guia de O Capital'));
      const trilhaMap = indexNodes(makeNode('primeiros-passos', 'trilha', 'Primeiros Passos'));
      const conceitoMap = indexNodes(makeNode('luta-de-classes', 'glossario', 'Luta de classes'));

      expect(buildMilestoneFromExplicit(analise, analiseMap).primaryCta).toEqual({
        label: 'Ler guia relacionado',
        href: '/analises/guia-o-capital/',
      });
      expect(buildMilestoneFromExplicit(trilha, trilhaMap).primaryCta).toEqual({
        label: 'Explorar trilha relacionada',
        href: '/trilhas/#primeiros-passos',
      });
      expect(buildMilestoneFromExplicit(conceito, conceitoMap).primaryCta).toEqual({
        label: 'Ver conceito: Luta de classes',
        href: '/glossario/#luta-de-classes',
      });
      expect(buildMilestoneFromExplicit(nada, new Map()).primaryCta).toBeNull();
    });

    it('mantém os fallbacks legados de shortTitle, subtitle e highlightConcept no explícito', () => {
      const semTituloCurto = timelineEntry('1848-sem-curto', {
        titulo_curto: undefined,
        subtitulo: undefined,
        trilha_temporal: 'historico',
        conceito_destaque: undefined,
        conceitos_chave: [],
        relacionados: [],
      });

      const milestone = buildMilestoneFromExplicit(semTituloCurto, new Map());

      expect(milestone.shortTitle).toBe(BASE_TIMELINE.titulo);
      expect(milestone.subtitle).toBe('Marco histórico');
      // P5 (spec §9): o fallback `cat.title` do explícito é inalcançável hoje por causa do
      // `??` sobre `.join(' · ')` — a feature preserva o comportamento legado do explícito.
      expect(milestone.highlightConcept).toBe('');
    });
  });

  it('aplica os metadados da categoria correta em cada derivado', () => {
    const economia = textoEntry('salario-preco-e-lucro', {
      titulo: 'Salário, Preço e Lucro',
      titulo_curto: undefined,
      ano: 1865,
      categoria_principal: 'economia-politica',
      conceitos_chave: [],
      relacionados: [],
      timeline_meta: undefined,
    });

    const milestone = buildMilestoneFromTexto(economia, new Map());

    expect(milestone.category).toBe('economia-politica');
    expect(milestone.categoryTitle).toBe(ECONOMIA.title);
    expect(milestone.categoryShortTitle).toBe(ECONOMIA.shortTitle);
    expect(milestone.token).toBe(ECONOMIA.token);
    expect(milestone.impact).toBe(ECONOMIA.description);
    expect(milestone.highlightConcept).toBe(ECONOMIA.title);
  });
});
