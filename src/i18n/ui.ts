import { DEFAULT_LOCALE, type SupportedLocale } from './locales';

export const UI_TRANSLATIONS = {
  'pt-br': {
    'nav.home': 'Início',
    'nav.content': 'Conteúdos',
    'nav.timeline': 'Linha do Tempo',
    'nav.graph': 'Mapa do Conhecimento',
    'nav.about': 'Sobre',
    'nav.skipToContent': 'Pular para o conteúdo',
    'search.placeholder': 'Buscar no acervo...',
    'theme.papel': 'Papel',
    'theme.dark': 'Arquivo',
    'theme.sepia': 'Sépia',
    'cta.start': 'Por onde começar?',
    'seo.siteName': 'Estude Marxismo',
    'seo.defaultDescription':
      'Plataforma livre, gratuita e sem rastreamento para estudar marxismo com rigor em língua portuguesa.',
  },
  es: {
    'nav.home': 'Inicio',
    'nav.content': 'Contenidos',
    'nav.timeline': 'Línea de Tiempo',
    'nav.graph': 'Mapa del Conocimiento',
    'nav.about': 'Acerca de',
    'nav.skipToContent': 'Ir al contenido principal',
    'search.placeholder': 'Buscar en el acervo...',
    'theme.papel': 'Papel',
    'theme.dark': 'Archivo',
    'theme.sepia': 'Sepia',
    'cta.start': '¿Por dónde empezar?',
    'seo.siteName': 'Estude Marxismo',
    'seo.defaultDescription':
      'Plataforma libre, gratuita y sin rastreo para estudiar marxismo con rigor en lengua portuguesa y española.',
  },
  en: {
    'nav.home': 'Home',
    'nav.content': 'Contents',
    'nav.timeline': 'Timeline',
    'nav.graph': 'Knowledge Graph',
    'nav.about': 'About',
    'nav.skipToContent': 'Skip to content',
    'search.placeholder': 'Search archive...',
    'theme.papel': 'Paper',
    'theme.dark': 'Archive',
    'theme.sepia': 'Sepia',
    'cta.start': 'Where to start?',
    'seo.siteName': 'Estude Marxismo',
    'seo.defaultDescription':
      'Free, open-access, zero-tracking educational platform for studying Marxism in Portuguese.',
  },
} as const;

export type UiTranslationKey = keyof (typeof UI_TRANSLATIONS)['pt-br'];

export function useTranslations(locale: SupportedLocale = DEFAULT_LOCALE) {
  const dict = UI_TRANSLATIONS[locale] ?? UI_TRANSLATIONS[DEFAULT_LOCALE];
  const fallback = UI_TRANSLATIONS[DEFAULT_LOCALE];

  return function t(key: UiTranslationKey): string {
    return dict[key] ?? fallback[key];
  };
}
