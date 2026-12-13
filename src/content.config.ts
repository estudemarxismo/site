// Collections tipadas da Content Layer (Zod em src/lib/content-schemas.ts — inclui quiz/reflexão nas trilhas)
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import {
  analiseSchema,
  glossarioSchema,
  normalizeContentSlug,
  textoSchema,
  timelineSchema,
  trilhaSchema,
} from './lib/content-schemas';

const textos = defineCollection({
  loader: glob({
    pattern: '**/*.mdx',
    base: './src/content/textos',
    generateId: ({ entry }) => normalizeContentSlug(entry),
  }),
  schema: textoSchema,
});

const trilhas = defineCollection({
  loader: glob({
    pattern: '**/*.json',
    base: './src/content/trilhas',
    generateId: ({ entry }) => normalizeContentSlug(entry),
  }),
  schema: trilhaSchema,
});

const glossario = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/glossario',
    generateId: ({ entry }) => normalizeContentSlug(entry),
  }),
  schema: glossarioSchema,
});

const analises = defineCollection({
  loader: glob({
    pattern: '**/*.mdx',
    base: './src/content/analises',
    generateId: ({ entry }) => normalizeContentSlug(entry),
  }),
  schema: analiseSchema,
});

const timeline = defineCollection({
  loader: glob({
    pattern: '**/*.json',
    base: './src/content/timeline',
    generateId: ({ entry }) => normalizeContentSlug(entry),
  }),
  schema: timelineSchema,
});

export const collections = {
  textos,
  trilhas,
  glossario,
  analises,
  timeline,
};
