import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { satteri } from '@astrojs/markdown-satteri';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { createContentSanitizePlugin } from './src/lib/content-sanitize.ts';

export default defineConfig({
  site: 'https://estudemarxismo.com.br',
  i18n: {
    defaultLocale: 'pt-br',
    locales: ['pt-br', 'es', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  devToolbar: {
    enabled: false,
  },
  markdown: {
    // Sanitização do HTML editorial (achado S2 do review `site-publico`):
    // satteri é o processor padrão do Astro 7 e cobre `.md` e `.mdx`. A política
    // (allowlist de componentes/tags, remoção de script/on*/javascript:) vive em
    // src/lib/content-sanitize.ts e vale para o acervo e para o CMS.
    processor: satteri({ hastPlugins: [createContentSanitizePlugin()] }),
  },
  integrations: [
    mdx(),
    react(),
    sitemap({
      i18n: {
        defaultLocale: 'pt-br',
        locales: {
          'pt-br': 'pt-BR',
          es: 'es',
          en: 'en',
        },
      },
      filter: (page) => !page.includes('/manutencao') && !page.includes('/offline'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
