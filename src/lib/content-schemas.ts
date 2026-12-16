/**
 * Adaptador fino dos schemas de conteúdo do site.
 *
 * Os contratos Zod (textos, análises, glossário, trilhas e timeline) foram
 * extraídos para o pacote compartilhado `@estudemarxismo/shared` (v1.0.1) e são
 * reexportados integralmente aqui — o site deixa de manter uma cópia local.
 *
 * Este módulo é **apenas de build** (frontmatter Astro, `content.config.ts`,
 * endpoints e testes). A camada de apresentação consumida pelo **cliente**
 * (ilhas `client:*`) foi movida para `./catalog`, que NÃO reexporta o pacote
 * compartilhado e portanto não arrasta o zod para o bundle do navegador.
 *
 * IMPORTANTE (POLITICA_VERSOES_SEGURANCA.md, §4): o `zod` dos schemas
 * compartilhados deve ser a MESMA instância bundlada pelo Astro (pin exato
 * `4.6.7` + `overrides`), garantida pelo guard de CI de instância única.
 */
export * from '@estudemarxismo/shared/content';

// Camada de apresentação (client-safe, sem zod) reexportada para conveniência
// dos consumidores de build que já importavam tudo daqui.
export { CATEGORY_META, classifyHistoricalPeriod } from './catalog';
export type { CategoryToken, CategoryMeta, HistoricalPeriod } from './catalog';
