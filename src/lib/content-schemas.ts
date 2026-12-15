import { z } from 'astro/zod';

export const CATEGORIAS_PRINCIPAIS = [
  'materialismo-historico',
  'economia-politica',
  'filosofia-dialetica',
  'historia-movimentos',
  'teoria-critica',
  'questao-nacional-colonial',
] as const;

export type CategoriaPrincipal = (typeof CATEGORIAS_PRINCIPAIS)[number];

export const NIVEIS_LEITURA = ['iniciante', 'intermediario', 'avancado'] as const;
export type NivelLeitura = (typeof NIVEIS_LEITURA)[number];

export const PERFIS_TRILHA = [
  'total-iniciante',
  'pouco-tempo',
  'intermediario',
  'avancado',
] as const;
export type PerfilTrilha = (typeof PERFIS_TRILHA)[number];

export const LICENCAS = ['Dominio Publico', 'CC BY-SA 4.0'] as const;
export type LicencaConteudo = (typeof LICENCAS)[number];

export const STATUS_CONTEUDO = ['rascunho', 'publicado', 'arquivado', 'excluido'] as const;
export type StatusConteudo = (typeof STATUS_CONTEUDO)[number];

export const IDIOMAS = ['pt-br', 'es', 'en'] as const;
export type IdiomaConteudo = (typeof IDIOMAS)[number];

export type CategoryToken =
  | 'materialismo'
  | 'economia'
  | 'filosofia'
  | 'historia'
  | 'teoria'
  | 'nacional';

export interface CategoryMeta {
  slug: CategoriaPrincipal;
  number: string;
  title: string;
  shortTitle: string;
  token: CategoryToken;
  description: string;
}

export const CATEGORY_META: Record<CategoriaPrincipal, CategoryMeta> = {
  'materialismo-historico': {
    slug: 'materialismo-historico',
    number: '01',
    title: 'Materialismo Histórico',
    shortTitle: 'Materialismo',
    token: 'materialismo',
    description: 'Como as condições materiais de vida moldam a sociedade, a política e as ideias.',
  },
  'economia-politica': {
    slug: 'economia-politica',
    number: '02',
    title: 'Economia Política',
    shortTitle: 'Economia',
    token: 'economia',
    description: 'A crítica da economia política: mercadoria, valor, capital e crise.',
  },
  'filosofia-dialetica': {
    slug: 'filosofia-dialetica',
    number: '03',
    title: 'Filosofia & Dialética',
    shortTitle: 'Dialética',
    token: 'filosofia',
    description: 'Da dialética hegeliana ao materialismo dialético: método e visão de mundo.',
  },
  'historia-movimentos': {
    slug: 'historia-movimentos',
    number: '04',
    title: 'História & Movimentos',
    shortTitle: 'História',
    token: 'historia',
    description: 'Comuna, Internacionais, revoluções e experiências do movimento operário.',
  },
  'teoria-critica': {
    slug: 'teoria-critica',
    number: '05',
    title: 'Teoria Crítica',
    shortTitle: 'Crítica',
    token: 'teoria',
    description: 'Ideologia, cultura, hegemonia e as releituras do marxismo no século XX.',
  },
  'questao-nacional-colonial': {
    slug: 'questao-nacional-colonial',
    number: '06',
    title: 'Questão Nacional & Colonial',
    shortTitle: 'Colonial',
    token: 'nacional',
    description: 'Imperialismo, colonialismo, dependência e o marxismo no Brasil e no Sul Global.',
  },
};

export const LEVEL_LABELS: Record<NivelLeitura, 'Iniciante' | 'Intermediário' | 'Avançado'> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

export const PROFILE_LABELS: Record<PerfilTrilha, string> = {
  'total-iniciante': 'Total iniciante',
  'pouco-tempo': 'Pouco tempo (15 min/dia)',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

export interface HistoricalPeriod {
  id: string;
  label: string;
  range: string;
  order: number;
}

export function classifyHistoricalPeriod(year: number): HistoricalPeriod {
  if (year <= 1869) {
    return {
      id: '1840-1869',
      label: 'Fundação da Crítica da Economia Política',
      range: '1840–1869',
      order: 1,
    };
  }
  if (year <= 1916) {
    return {
      id: '1870-1916',
      label: 'Comuna de Paris, Internacionais e Imperialismo',
      range: '1870–1916',
      order: 2,
    };
  }
  if (year <= 1945) {
    return {
      id: '1917-1945',
      label: 'Revoluções, Hegemonia e Teoria Crítica',
      range: '1917–1945',
      order: 3,
    };
  }
  return {
    id: '1946-2026',
    label: 'Descolonização, Dependência e Debates Contemporâneos',
    range: '1946–2026',
    order: 4,
  };
}

export function isMiaSource(sourceName: string): boolean {
  return /marxists|\bmia\b/i.test(sourceName);
}

/**
 * Converte caminhos relativos de `src/content/<collection>/` em slugs estáveis.
 * Para o idioma padrão (`pt-br`), remove o prefixo `pt-br/` e a extensão;
 * futuros idiomas (`es/`, `en/`) preservam o prefixo de idioma.
 */
export function normalizeContentSlug(entryPath: string): string {
  const normalized = entryPath.replace(/\\/g, '/').replace(/\.(mdx|md|json|yaml|yml)$/i, '');
  return normalized.replace(/^pt-br\//i, '');
}

const slugString = z
  .string()
  .min(1)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use apenas slug em minúsculas com hífens (ex.: o-capital).');

export const authorRefSchema = z.object({
  nome: z.string().min(2),
  slug: slugString,
});
export type AuthorRef = z.infer<typeof authorRefSchema>;

const provenanceFields = {
  status: z.enum(STATUS_CONTEUDO).default('publicado'),
  deleted_at: z.iso.datetime().optional(),
  licenca: z.enum(LICENCAS),
  fonte_nome: z.string().min(2),
  fonte_url: z.url().optional(),
  tradutores: z.array(z.string().min(1)).default([]),
  transcritores_mia: z.array(z.string().min(1)).default([]),
  revisao_direitos_autorais: z.boolean(),
};

function refineProvenance(
  data: {
    status: StatusConteudo;
    fonte_nome: string;
    fonte_url?: string;
    revisao_direitos_autorais: boolean;
  },
  ctx: z.RefinementCtx,
) {
  if (data.status === 'publicado' && data.revisao_direitos_autorais !== true) {
    ctx.addIssue({
      code: 'custom',
      path: ['revisao_direitos_autorais'],
      message:
        'Conteúdo com status "publicado" exige revisao_direitos_autorais: true (POLITICA_VERSOES_SEGURANCA.md, Seção 9).',
    });
  }

  if (isMiaSource(data.fonte_nome) && !data.fonte_url) {
    ctx.addIssue({
      code: 'custom',
      path: ['fonte_url'],
      message:
        'fonte_url é obrigatória quando a fonte for o Marxists Internet Archive (MIA).',
    });
  }
}

const studyDiagramSchema = z.object({
  id: slugString,
  titulo: z.string().min(3),
  tipo: z.enum(['dmd', 'jornada']),
});

const studyVideoSchema = z.object({
  id: slugString,
  youtubeId: z.string().min(6),
  titulo: z.string().min(3),
  palestrante: z.string().min(2),
  duracao: z.string().min(2),
  resumo: z.string().min(10),
});

const externalResourceSchema = z.object({
  kind: z.enum(['Podcast', 'Aula', 'Acervo']),
  title: z.string().min(3),
  source: z.string().min(2),
  description: z.string().min(10),
  href: z.url(),
  duration: z.string().min(2).optional(),
});

const audioUrlSchema = z
  .string()
  .min(2)
  .refine(
    (value) => value.startsWith('/') || /^https?:\/\//i.test(value),
    'audio_url deve ser um caminho local (/audio/...) ou uma URL http(s).',
  );

export const textoSchema = z
  .object({
    titulo: z.string().min(3),
    titulo_curto: z.string().min(2).optional(),
    resumo: z.string().min(10),
    autor: z.string().min(2),
    autor_slug: slugString,
    autores: z.array(authorRefSchema).min(1).optional(),
    ano: z.number().int().min(1700).max(2100),
    idioma: z.enum(IDIOMAS).default('pt-br'),
    categoria_principal: z.enum(CATEGORIAS_PRINCIPAIS),
    nivel_leitura: z.enum(NIVEIS_LEITURA),
    tempo_leitura_min: z.number().int().positive(),
    audio_url: audioUrlSchema.optional(),
    audio_narrador: z.string().min(2).optional(),
    audio_duracao: z.string().min(2).optional(),
    pre_requisitos: z.array(slugString).default([]),
    proximo_topico: slugString.optional(),
    conceitos_chave: z.array(slugString).default([]),
    relacionados: z.array(slugString).default([]),
    diagramas: z.array(studyDiagramSchema).default([]),
    video: studyVideoSchema.optional(),
    recursos_externos: z.array(externalResourceSchema).default([]),
    ...provenanceFields,
  })
  .superRefine(refineProvenance);

export type TextoData = z.infer<typeof textoSchema>;

const trilhaQuizSchema = z
  .object({
    pergunta: z.string().min(8),
    opcoes: z.array(z.string().min(2)).min(2).max(4),
    resposta_correta: z.number().int().nonnegative(),
    explicacao: z.string().min(10),
  })
  .superRefine((quiz, ctx) => {
    if (quiz.resposta_correta >= quiz.opcoes.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['resposta_correta'],
        message: 'resposta_correta deve apontar para um índice válido em opcoes.',
      });
    }
  });

export type TrilhaQuiz = z.infer<typeof trilhaQuizSchema>;

export const trilhaEtapaSchema = z.object({
  ordem: z.number().int().positive(),
  titulo: z.string().min(2),
  ref: slugString,
  tempo_min: z.number().int().positive(),
  objetivo: z.string().min(5),
  pergunta_reflexao: z.string().min(8).optional(),
  quiz: trilhaQuizSchema.optional(),
});

export const trilhaSchema = z
  .object({
    titulo: z.string().min(3),
    resumo: z.string().min(10),
    perfil: z.enum(PERFIS_TRILHA),
    ritmo_sugerido: z.string().min(3),
    tempo_total_min: z.number().int().positive(),
    idioma: z.enum(IDIOMAS).default('pt-br'),
    categoria_principal: z.enum(CATEGORIAS_PRINCIPAIS),
    pre_requisitos: z.array(slugString).default([]),
    etapas: z.array(trilhaEtapaSchema).min(1),
    ...provenanceFields,
  })
  .superRefine((data, ctx) => {
    refineProvenance(data, ctx);
    const seenOrders = new Set<number>();
    for (const etapa of data.etapas) {
      if (seenOrders.has(etapa.ordem)) {
        ctx.addIssue({
          code: 'custom',
          path: ['etapas'],
          message: `Ordem duplicada (${etapa.ordem}) em etapas da trilha.`,
        });
      }
      seenOrders.add(etapa.ordem);
    }
  });

export type TrilhaData = z.infer<typeof trilhaSchema>;

export const glossarioSchema = z
  .object({
    termo: z.string().min(2),
    definicao_curta: z.string().min(10),
    idioma: z.enum(IDIOMAS).default('pt-br'),
    categoria_principal: z.enum(CATEGORIAS_PRINCIPAIS),
    nivel_leitura: z.enum(NIVEIS_LEITURA).default('iniciante'),
    tempo_leitura_min: z.number().int().positive().default(3),
    pre_requisitos: z.array(slugString).default([]),
    proximo_topico: slugString.optional(),
    conceitos_chave: z.array(slugString).default([]),
    relacionados: z.array(slugString).default([]),
    ...provenanceFields,
  })
  .superRefine(refineProvenance);

export type GlossarioData = z.infer<typeof glossarioSchema>;

export const analiseSchema = z
  .object({
    titulo: z.string().min(3),
    titulo_curto: z.string().min(2).optional(),
    tipo: z.enum(['guia', 'dossie', 'biografia', 'ensaio']),
    resumo: z.string().min(10),
    autor: z.string().min(2),
    autor_slug: slugString,
    autores: z.array(authorRefSchema).min(1).optional(),
    ano: z.number().int().min(1700).max(2100),
    idioma: z.enum(IDIOMAS).default('pt-br'),
    categoria_principal: z.enum(CATEGORIAS_PRINCIPAIS),
    nivel_leitura: z.enum(NIVEIS_LEITURA),
    tempo_leitura_min: z.number().int().positive(),
    audio_url: audioUrlSchema.optional(),
    audio_narrador: z.string().min(2).optional(),
    audio_duracao: z.string().min(2).optional(),
    pre_requisitos: z.array(slugString).default([]),
    proximo_topico: slugString.optional(),
    conceitos_chave: z.array(slugString).default([]),
    relacionados: z.array(slugString).default([]),
    ...provenanceFields,
  })
  .superRefine(refineProvenance);

export type AnaliseData = z.infer<typeof analiseSchema>;

const isotypeIconSchema = z.enum([
  'worker',
  'factory',
  'book',
  'assembly',
  'scale',
  'globe',
  'barricade',
  'gear',
]);

export type IsotypeIconKind = z.infer<typeof isotypeIconSchema>;

const isotypeWorkdaySchema = z.object({
  variant: z.literal('workday'),
  titulo_explorador: z.string().min(3),
  total_horas: z.number().int().min(4).max(16).default(12),
  horas_necessarias: z.number().int().min(1).max(15).default(6),
  rotulo_necessario: z.string().min(2),
  subrotulo_necessario: z.string().min(2),
  rotulo_excedente: z.string().min(2),
  subrotulo_excedente: z.string().min(2),
  legenda_pago: z.string().min(2),
  legenda_nao_pago: z.string().min(2),
});

const isotypePolarityPoleSchema = z.object({
  rotulo: z.string().min(2),
  subrotulo: z.string().min(2),
  quantidade: z.number().int().min(1).max(8),
  icone: isotypeIconSchema,
  nota: z.string().min(5),
});

const isotypePolaritySchema = z.object({
  variant: z.literal('polarity'),
  titulo_explorador: z.string().min(3),
  relacao: z.string().min(2),
  polo_a: isotypePolarityPoleSchema,
  polo_b: isotypePolarityPoleSchema,
  sintese: z.string().min(10),
});

const isotypeSequenceStepSchema = z.object({
  rotulo: z.string().min(2),
  subrotulo: z.string().min(2),
  icone: isotypeIconSchema,
  nota: z.string().min(5),
});

const isotypeSequenceSchema = z.object({
  variant: z.literal('sequence'),
  titulo_explorador: z.string().min(3),
  etapas: z.array(isotypeSequenceStepSchema).min(3).max(4),
});

export const timelineIsotypeSchema = z.discriminatedUnion('variant', [
  isotypeWorkdaySchema,
  isotypePolaritySchema,
  isotypeSequenceSchema,
]);

export type TimelineIsotypeConfig = z.infer<typeof timelineIsotypeSchema>;

export const timelineSchema = z
  .object({
    ano: z.number().int().min(1700).max(2100),
    ano_fim: z.number().int().min(1700).max(2100).optional(),
    titulo: z.string().min(3),
    titulo_curto: z.string().min(2).optional(),
    subtitulo: z.string().min(2).optional(),
    local_publicacao: z.string().min(2).optional(),
    conceito_destaque: z.string().min(2).optional(),
    impacto: z.string().min(2).optional(),
    trilha_temporal: z.enum(['teorico', 'historico']),
    resumo: z.string().min(10),
    idioma: z.enum(IDIOMAS).default('pt-br'),
    categoria_principal: z.enum(CATEGORIAS_PRINCIPAIS),
    conceitos_chave: z.array(slugString).default([]),
    relacionados: z.array(slugString).default([]),
    explorador_isotype: timelineIsotypeSchema.optional(),
    ...provenanceFields,
  })
  .superRefine((data, ctx) => {
    refineProvenance(data, ctx);
    if (
      data.explorador_isotype?.variant === 'workday' &&
      data.explorador_isotype.horas_necessarias >= data.explorador_isotype.total_horas
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['explorador_isotype', 'horas_necessarias'],
        message: 'horas_necessarias deve ser menor que total_horas no diagrama ISOTYPE de jornada.',
      });
    }
  });

export type TimelineData = z.infer<typeof timelineSchema>;
