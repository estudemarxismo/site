export interface TrackSummary {
  slug: string;
  title: string;
  audience: string;
  duration: string;
}

export const TRACKS: readonly TrackSummary[] = [
  {
    slug: 'primeiros-passos',
    title: 'Primeiros Passos',
    audience: 'Total iniciante',
    duration: '≈ 6 h no total',
  },
  {
    slug: 'estudo-em-pilulas',
    title: 'Estudo em Pílulas',
    audience: 'Pouco tempo',
    duration: '15 min por dia',
  },
  {
    slug: 'guia-o-capital',
    title: 'Guia para O Capital',
    audience: 'Intermediário',
    duration: '≈ 40 h no total',
  },
  {
    slug: 'marxismo-no-seculo-xx',
    title: 'Marxismo no Século XX',
    audience: 'Avançado',
    duration: '≈ 60 h no total',
  },
] as const;
