import type { APIRoute } from 'astro';
import { CATEGORY_META, LEVEL_LABELS, type PerfilTrilha } from '../../lib/content-schemas';
import { getContentBundle } from '../../lib/content-store';
import type { FallbackSearchRecord } from '../../lib/search';

const PROFILE_TO_LEVEL: Record<PerfilTrilha, 'Iniciante' | 'Intermediário' | 'Avançado'> = {
  'total-iniciante': 'Iniciante',
  'pouco-tempo': 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

function stripMdxMarkup(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/^import\s.+$/gm, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const GET: APIRoute = async () => {
  const { textos, analises, glossario, trilhas } = await getContentBundle();
  const records: FallbackSearchRecord[] = [];

  for (const entry of textos) {
    records.push({
      id: `texto:${entry.id}`,
      url: `/estudo/${entry.id}/`,
      title: entry.data.titulo,
      summary: entry.data.resumo,
      body: stripMdxMarkup(entry.body),
      tipo: 'Texto',
      categoria: CATEGORY_META[entry.data.categoria_principal].title,
      nivel: LEVEL_LABELS[entry.data.nivel_leitura],
      autor: entry.data.autor,
      ano: String(entry.data.ano),
      tempo: `${entry.data.tempo_leitura_min} min de leitura`,
      tempoMin: entry.data.tempo_leitura_min,
    });
  }

  for (const entry of analises) {
    records.push({
      id: `analise:${entry.id}`,
      url: `/analises/${entry.id}/`,
      title: entry.data.titulo,
      summary: entry.data.resumo,
      body: stripMdxMarkup(entry.body),
      tipo: 'Análise',
      categoria: CATEGORY_META[entry.data.categoria_principal].title,
      nivel: LEVEL_LABELS[entry.data.nivel_leitura],
      autor: entry.data.autor,
      ano: String(entry.data.ano),
      tempo: `${entry.data.tempo_leitura_min} min de leitura`,
      tempoMin: entry.data.tempo_leitura_min,
    });
  }

  for (const entry of glossario) {
    records.push({
      id: `glossario:${entry.id}`,
      url: `/glossario/#${entry.id}`,
      title: entry.data.termo,
      summary: entry.data.definicao_curta,
      body: `${entry.data.definicao_curta} ${stripMdxMarkup(entry.body)}`.trim(),
      tipo: 'Glossário',
      categoria: CATEGORY_META[entry.data.categoria_principal].title,
      nivel: LEVEL_LABELS[entry.data.nivel_leitura],
      autor: 'Equipe Estude Marxismo',
    });
  }

  for (const entry of trilhas) {
    const stepsText = entry.data.etapas.map((e) => `${e.titulo} ${e.objetivo}`).join(' ');
    records.push({
      id: `trilha:${entry.id}`,
      url: `/trilhas/#${entry.id}`,
      title: entry.data.titulo,
      summary: entry.data.resumo,
      body: `${entry.data.resumo} ${stepsText}`.trim(),
      tipo: 'Trilha',
      categoria: CATEGORY_META[entry.data.categoria_principal].title,
      nivel: PROFILE_TO_LEVEL[entry.data.perfil],
      autor: 'Equipe Estude Marxismo',
      tempo: entry.data.ritmo_sugerido,
    });
  }

  return new Response(JSON.stringify(records), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
