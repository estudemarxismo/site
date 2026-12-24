/**
 * Adaptador fino dos schemas de conteúdo do site.
 *
 * Os contratos Zod (textos, análises, glossário, trilhas e timeline) foram
 * extraídos para o pacote compartilhado `@estudemarxismo/shared` (pin exato em
 * `package.json`) e são reexportados integralmente aqui — o site deixa de manter
 * uma cópia local.
 *
 * Este módulo é **apenas de build** (frontmatter Astro, `content.config.ts`,
 * endpoints e testes). A camada de apresentação consumida pelo **cliente**
 * (ilhas `client:*`) foi movida para `./catalog`, que NÃO reexporta o pacote
 * compartilhado e portanto não arrasta o zod para o bundle do navegador.
 *
 * IMPORTANTE (POLITICA_VERSOES_SEGURANCA.md, §4): o `zod` dos schemas
 * compartilhados deve ser a MESMA instância bundlada pelo Astro (pin exato
 * `4.6.7` + `overrides`), garantida pelo guard de CI de instância única.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.1 — Entrada: Content Collections
 */

/**
 * Reexporta integralmente `@estudemarxismo/shared/content`: os schemas Zod das cinco
 * coleções (`textoSchema`, `analiseSchema`, `glossarioSchema`, `trilhaSchema`,
 * `timelineSchema`, `timelineMetaSchema`), os tipos inferidos (`TextoData`,
 * `AnaliseData`, `GlossarioData`, `TrilhaData`, `TimelineData`, `TimelineMeta`,
 * `AuthorRef` etc.), as constantes de domínio (`CATEGORIAS_PRINCIPAIS`,
 * `NIVEIS_LEITURA`, `PERFIS_TRILHA`, `LICENCAS`, `FONTES_ORIGEM`, `STATUS_CONTEUDO`,
 * `IDIOMAS`, `LEVEL_LABELS`, `PROFILE_LABELS`) e os helpers (`normalizeContentSlug`,
 * `isMiaSource`, `formatAuthorsList`, `slugifyAuthorName`, `parseAuthorsFromPayload`).
 * O pacote é a fonte única; o site não mantém cópia local de schema.
 *
 * @see docs/ARQUITETURA_CODIGO.md §2.1 — Entrada: Content Collections
 */
export * from '@estudemarxismo/shared/content';

/**
 * Reexporta a camada de apresentação client-safe de `./catalog` (`CATEGORY_META`,
 * `classifyHistoricalPeriod`) para conveniência dos consumidores de build que já
 * importavam tudo daqui. `./catalog` não importa `@estudemarxismo/shared/content`,
 * então este reexport não arrasta zod para o bundle do cliente.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export { CATEGORY_META, classifyHistoricalPeriod } from './catalog';

/**
 * Reexporta os tipos da camada de apresentação de `./catalog` para os consumidores
 * de build: token de cor da categoria (`CategoryToken`), metadados da categoria
 * (`CategoryMeta`) e período histórico (`HistoricalPeriod`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type { CategoryToken, CategoryMeta, HistoricalPeriod } from './catalog';
