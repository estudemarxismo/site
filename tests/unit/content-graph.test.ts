import { describe, it, expect } from 'vitest';
import {
  assertValidKnowledgeGraph,
  buildKnowledgeGraph,
  detectPrerequisiteCycles,
  getBacklinksForSlug,
  validateGraphIntegrity,
  type GraphBuildInput,
} from '../../src/lib/content-graph';
import {
  glossarioSchema,
  textoSchema,
  trilhaSchema,
  type GlossarioData,
  type TextoData,
  type TrilhaData,
} from '../../src/lib/content-schemas';

function makeTexto(overrides: Partial<TextoData> = {}): TextoData {
  return textoSchema.parse({
    titulo: 'Texto Exemplo',
    resumo: 'Resumo editorial suficiente para validação do schema.',
    autor: 'Karl Marx',
    autor_slug: 'karl-marx',
    ano: 1867,
    categoria_principal: 'economia-politica',
    nivel_leitura: 'intermediario',
    tempo_leitura_min: 15,
    status: 'publicado',
    licenca: 'CC BY-SA 4.0',
    fonte_nome: 'Autoral — Estude Marxismo',
    revisao_direitos_autorais: true,
    ...overrides,
  });
}

function makeGlossario(overrides: Partial<GlossarioData> = {}): GlossarioData {
  return glossarioSchema.parse({
    termo: 'Mercadoria',
    definicao_curta: 'Definição resumida do conceito para teste de grafo.',
    categoria_principal: 'economia-politica',
    status: 'publicado',
    licenca: 'CC BY-SA 4.0',
    fonte_nome: 'Autoral — Estude Marxismo',
    revisao_direitos_autorais: true,
    ...overrides,
  });
}

function makeTrilha(overrides: Partial<TrilhaData> = {}): TrilhaData {
  return trilhaSchema.parse({
    titulo: 'Trilha Teste',
    resumo: 'Descrição resumida da trilha para testes de integridade.',
    perfil: 'total-iniciante',
    ritmo_sugerido: '15 min/dia',
    tempo_total_min: 120,
    categoria_principal: 'economia-politica',
    etapas: [
      {
        ordem: 1,
        titulo: 'Passo 1',
        ref: 'texto-a',
        tempo_min: 15,
        objetivo: 'Compreender os conceitos iniciais do texto A.',
      },
    ],
    status: 'publicado',
    licenca: 'CC BY-SA 4.0',
    fonte_nome: 'Autoral — Estude Marxismo',
    revisao_direitos_autorais: true,
    ...overrides,
  });
}

describe('content-graph (grafo determinístico, backlinks e integridade)', () => {
  it('gera grafo determinístico e backlinks automáticos independentemente da ordem de entrada', () => {
    const inputA: GraphBuildInput = {
      textos: [
        {
          id: 'texto-a',
          data: makeTexto({
            titulo: 'Texto A',
            proximo_topico: 'texto-b',
            conceitos_chave: ['mercadoria'],
          }),
        },
        {
          id: 'texto-b',
          data: makeTexto({
            titulo: 'Texto B',
            pre_requisitos: ['texto-a'],
            relacionados: ['texto-a'],
            conceitos_chave: ['mercadoria'],
          }),
        },
      ],
      glossario: [{ id: 'mercadoria', data: makeGlossario({ termo: 'Mercadoria' }) }],
      trilhas: [{ id: 'trilha-1', data: makeTrilha() }],
      analises: [],
      timeline: [],
    };

    const inputB: GraphBuildInput = {
      textos: [...inputA.textos].reverse(),
      glossario: [...inputA.glossario],
      trilhas: [...inputA.trilhas],
      analises: [],
      timeline: [],
    };

    const graphA = assertValidKnowledgeGraph(inputA);
    const graphB = assertValidKnowledgeGraph(inputB);

    expect(graphA).toEqual(graphB);

    const mercadoriaBacklinks = getBacklinksForSlug(graphA, 'mercadoria');
    expect(mercadoriaBacklinks.map((b) => b.sourceSlug)).toEqual(['texto-a', 'texto-b']);

    const textoABacklinks = getBacklinksForSlug(graphA, 'texto-a');
    expect(textoABacklinks.some((b) => b.relationType === 'etapa_trilha')).toBe(true);
    expect(textoABacklinks.some((b) => b.relationType === 'pre_requisito')).toBe(true);
  });

  it('detecta referências quebradas e conceito_chave que não pertence ao glossario', () => {
    const brokenInput: GraphBuildInput = {
      textos: [
        {
          id: 'texto-a',
          data: makeTexto({
            pre_requisitos: ['slug-inexistente'],
            conceitos_chave: ['texto-b'],
          }),
        },
        { id: 'texto-b', data: makeTexto() },
      ],
      glossario: [],
      trilhas: [],
      analises: [],
      timeline: [],
    };

    const report = validateGraphIntegrity(brokenInput);
    expect(report.valid).toBe(false);
    expect(report.brokenReferences).toHaveLength(2);
    expect(report.brokenReferences[0].targetSlug).toBe('slug-inexistente');
    expect(report.brokenReferences[1].field).toBe('conceitos_chave');
    expect(() => assertValidKnowledgeGraph(brokenInput)).toThrow(/Referência quebrada/);
  });

  it('detecta ciclos diretos e indiretos em pre_requisitos, mas permite relacionados recíprocos', () => {
    const cycles = detectPrerequisiteCycles([
      { source: 'a', target: 'b', type: 'pre_requisito' },
      { source: 'b', target: 'c', type: 'pre_requisito' },
      { source: 'c', target: 'a', type: 'pre_requisito' },
    ]);
    expect(cycles).toHaveLength(1);
    expect(cycles[0]).toEqual(['a', 'b', 'c', 'a']);

    const selfLoop = detectPrerequisiteCycles([
      { source: 'x', target: 'x', type: 'pre_requisito' },
    ]);
    expect(selfLoop).toEqual([['x', 'x']]);

    // relacionados recíprocos (A <-> B) NÃO são ciclo de pré-requisitos
    const validReciprocal: GraphBuildInput = {
      textos: [
        { id: 'a', data: makeTexto({ relacionados: ['b'] }) },
        { id: 'b', data: makeTexto({ relacionados: ['a'] }) },
      ],
      glossario: [],
      trilhas: [],
      analises: [],
      timeline: [],
    };
    expect(validateGraphIntegrity(validReciprocal).valid).toBe(true);
    expect(buildKnowledgeGraph(validReciprocal).edges).toHaveLength(2);
  });
});
