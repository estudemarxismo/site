import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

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
