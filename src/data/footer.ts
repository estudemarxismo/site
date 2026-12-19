/**
 * Estrutura do rodapé do portal (`SiteFooter`).
 *
 * ARQUIVO GERADO PELO CMS (issue #13 — editor de Rodapé). Edite as colunas,
 * links e textos na Área do Webmaster do CMS; alterações manuais aqui serão
 * sobrepostas na próxima publicação estrutural.
 *
 * O botão de instalação do PWA é exibido sob o **último** grupo de links.
 */

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterGroup {
  title: string;
  links: readonly FooterLink[];
}

export const FOOTER_GROUPS: readonly FooterGroup[] = [
  {
    title: 'Estudar',
    links: [
      { label: 'Início', href: '/' },
      { label: 'Acervo de textos', href: '/textos/' },
      { label: 'Guias, dossiês e perfis', href: '/analises/' },
      { label: 'Trilhas de estudo', href: '/trilhas/' },
      { label: 'Glossário crítico', href: '/glossario/' },
      { label: 'Linha do Tempo', href: '/linha-do-tempo/' },
      { label: 'Mapa do Conhecimento', href: '/mapa-do-conhecimento/' },
    ],
  },
  {
    title: 'Projeto',
    links: [
      { label: 'Sobre', href: '/sobre/' },
      { label: 'Apoie', href: '/apoie/' },
      { label: 'Guia do estudante', href: '/estudantes/' },
      { label: 'Perguntas frequentes (FAQ)', href: '/estudantes/faq/' },
      { label: 'Acessibilidade', href: '/acessibilidade/' },
      { label: 'Privacidade', href: '/privacidade/' },
      { label: 'Feed RSS', href: '/rss.xml' },
    ],
  },
];

/** Textos institucionais, licença e avisos do rodapé (editáveis no CMS). */
export interface FooterTexts {
  /** Texto institucional exibido sob o logo (chave `brand.tagline`). */
  institutional: string;
  /** Texto antes do link do arquivo (`footer.copyright_lead`). */
  copyrightLead: string;
  /** Texto entre os dois links de licença (`footer.copyright_middle`). */
  copyrightMiddle: string;
  /** Rótulo do link do Marxists Internet Archive (`footer.archive_label`). */
  archiveLabel: string;
  /** Rótulo do link da licença (`footer.license_label`). */
  licenseLabel: string;
  /** Aviso de privacidade da barra inferior (`footer.privacy_notice`). */
  privacyNotice: string;
  /** Rótulo do link de contribuição (`footer.contribute_label`). */
  contributeLabel: string;
}

export const FOOTER_TEXTS: FooterTexts = {
  institutional: 'Plataforma livre, gratuita e sem fins lucrativos para o estudo do Marxismo em língua portuguesa.',
  copyrightLead: 'Estude Marxismo. Textos curados a partir do',
  copyrightMiddle: 'sob licença',
  archiveLabel: 'Marxists Internet Archive',
  licenseLabel: 'CC BY-SA 4.0',
  privacyNotice: 'Sem cookies de rastreamento · Seu progresso fica apenas no seu navegador.',
  contributeLabel: 'Sugerir melhoria / contribuir (GitHub)',
};

/** Destinos fixos dos links de licença do rodapé (não editáveis no CMS). */
export const FOOTER_LICENSE_LINKS = {
  archive: 'https://www.marxists.org/',
  license: 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br',
} as const;
