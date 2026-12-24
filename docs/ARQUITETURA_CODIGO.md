# Arquitetura do Código — Site (`estudemarxismo.com.br`)

> **Escopo:** mapa arquitetural do repositório `estudemarxismo/site` (portal público): estrutura de pastas, fluxo de dados ponta a ponta, módulos de `src/lib/`, ilhas React, pipeline de estilos, fluxo editorial, testes/CI e deploy.
>
> **Issue:** [`estudemarxismo/site#29`](https://github.com/estudemarxismo/site/issues/29) — card 1/5 (mapa arquitetural).
> **Base de evidência:** `origin/main` em `12264c0` (pós-TSDoc da #29 em `src/lib/`, 24/12/2026; `package.json` `0.6.0`). Toda afirmação cita `caminho:linha`; se o código mudar, o número da linha muda com ele.
>
> **Documentos irmãos (não duplicados aqui):** [`DESIGN_DIRECTION.md`](./DESIGN_DIRECTION.md) e [`design-tokens.json`](./design-tokens.json) (identidade visual), [`ARQUITETURA_IMAGENS.md`](./ARQUITETURA_IMAGENS.md) (variantes `avif`/`webp` e `<picture>`), [`GUIA_ESCRITORES_E_EDITORES.md`](./GUIA_ESCRITORES_E_EDITORES.md) (passo a passo editorial), [`GUIA_WEBMASTER.md`](./GUIA_WEBMASTER.md) (operação do CMS), [`DEPLOY.md`](./DEPLOY.md) (deploy, previews, rollback, manutenção), [`POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md) (versões, privacidade, direitos autorais), [`PRD_PRODUTO.md`](./PRD_PRODUTO.md), [`RECONSTRUCAO.md`](./RECONSTRUCAO.md) e [`../CONTRIBUTING.md`](../CONTRIBUTING.md).

---

## 1. Visão geral e estrutura de pastas

### 1.1 Stack e pontos de entrada

| Item | Valor | Evidência |
| :--- | :--- | :--- |
| Framework | Astro `7.4.14` (SSG; `site: 'https://estudemarxismo.com.br'`; i18n `pt-br`/`es`/`en` com default sem prefixo) | `package.json:30`, `astro.config.mjs:8-15` |
| Integrações | `@astrojs/mdx`, `@astrojs/react`, `@astrojs/sitemap` (filtra `/manutencao` e `/offline`) | `astro.config.mjs:19-33` |
| Estilos | Tailwind CSS `4.3.5` via `@tailwindcss/vite` + `@tailwindcss/typography` | `package.json:35`, `astro.config.mjs:34-36`, `src/styles/global.css:1-4` |
| UI | React `19.3.1` (islands), `motion`, `@floating-ui/react`, `lucide-react` | `package.json:33`, `src/components/islands/*.tsx` |
| Conteúdo | Content Layer do Astro (`glob`) + Zod `4.6.7` (schemas no pacote `@estudemarxismo/shared` `1.5.0`) | `src/content.config.ts:13-64`, `package.json:26,36` |
| Busca | Pagefind `1.6.0` (indexado no `build`) + fallback JSON | `package.json:13,58`, `src/lib/search.ts:600-629` |
| Testes | Vitest `5.1.2`, Playwright `1.65.2` + `@axe-core/playwright`, Lighthouse CI | `package.json:17-19,44,46,61` |
| Hospedagem | Cloudflare Workers (Static Assets) a partir de `./dist` | `wrangler.jsonc:1-10` |
| Node | `26` (`.node-version`), `engines` `^24.11.0 \|\| ^26.0.0` | `.node-version:1`, `package.json:7-9` |

Scripts canônicos (`package.json:11-21`): `dev`, `build` (`astro build && pagefind --site dist && node scripts/prune-pagefind-ui.mjs`), `preview`, `check` (`astro check`), `lint` (`eslint .`), `test` (`vitest run`), `test:e2e` (`playwright test`), `prepare` (`husky`).

### 1.2 Estrutura de pastas

| Pasta | Papel | Evidência |
| :--- | :--- | :--- |
| `src/content/` | Acervo editorial em 5 coleções tipadas: `textos/` (11 MDX), `analises/` (13 MDX), `glossario/` (30 `.md`/`.mdx`), `trilhas/` (4 JSON), `timeline/` (12 JSON), todas sob `pt-br/` e com `status: publicado` na base `12264c0`. | `src/content.config.ts:13-64` |
| `src/lib/` | 23 módulos TypeScript: schemas (adaptador), grafo, agregação (`content-store`), layout do grafo, busca, armazenamento local, tema, leitura, linha do tempo, rotas, SEO, RSS, imagens responsivas. | §3 deste documento |
| `src/components/` | 9 componentes `.astro` de página (header, footer, breadcrumbs, backlinks, etc.), `islands/` (32 arquivos React) e `mdx/` (6 componentes usados dentro de `.mdx`). | `src/components/SiteHeader.astro`, `src/components/islands/`, `src/components/mdx/` |
| `src/pages/` | 26 páginas `.astro` e 3 endpoints de build (`api/search-fallback.json.ts`, `rss.xml.ts`, `robots.txt.ts`). | `src/pages/` |
| `src/layouts/` | `BaseLayout.astro` (casca HTML, SEO, anti-FOUC, registro do Service Worker, `SearchModal` persistente) e `ReadingLayout.astro` (folha de leitura: cabeçalho de estudo, ferramentas, ilhas de leitura). | `src/layouts/BaseLayout.astro:46-250`, `src/layouts/ReadingLayout.astro:37-71` |
| `src/styles/` | `global.css` (tokens, temas, camadas Tailwind, impressão, View Transitions), `fonts.css` (`@font-face` self-hosted), `prose.css` (tipografia de `.reading-prose`). | `src/styles/global.css:1-844` |
| `src/data/` | Estrutura administrativa e editorial: `navigation.ts` (cabeçalho), `footer.ts`, `faq.ts`, `category-meta.ts` (gerados pelo CMS), `sections.ts` (seções/conceitos da Home), `tracks.ts` (resumo das trilhas). | `src/data/navigation.ts:1-8`, `src/data/footer.ts:1-9`, `src/data/faq.ts:1-10`, `src/data/category-meta.ts:1-11`, `src/data/sections.ts:1-14`, `src/data/tracks.ts:1-8` |
| `src/i18n/` | `locales.ts` (locales suportados, metadados, canonical/alternates) e `ui.ts` (traduções de UI). | `src/i18n/locales.ts:1-14`, `src/i18n/ui.ts:1-14` |
| `scripts/` | `prune-pagefind-ui.mjs` (poda a UI embutida do Pagefind), `check-shared-pin.mjs` (guard de pin do `shared`), `serve-dist.mjs` (servidor de `dist/` com `_headers`), `gen-release-notes.sh` (notas de release), `generate-guides-pdf.mjs`, `generate-og.mjs`, `backfill-fonte-origem.mjs`. | §8 e §7 |
| `tests/` | `unit/` (44 arquivos Vitest + helpers/fixtures), `e2e/` (21 specs Playwright + axe), `setup.ts`, `fixtures/` (áudio de teste). | `vitest.config.ts:9-16`, `playwright.config.ts:5-30` |
| `public/` | Estáticos servidos na raiz: `_headers` (CSP e cache), `sw.js` (PWA), `manifest.webmanifest`, `fonts/`, `icons/`, `brand/`, `og/`, `favicon.svg`. | `public/_headers:1-7`, `public/sw.js:1-27` |
| `docs/` | Documentação viva (este arquivo, guias, specs, reviews, deploy, mockups). | `docs/README.md:5-24` |
| `.github/workflows/` | `ci.yml`, `security.yml`, `deploy.yml`, `preview.yml`, `cut-release.yml`. | §7.4 |

### 1.3 Rotas (páginas e endpoints)

| Rota | Arquivo | Função |
| :--- | :--- | :--- |
| `/` | `src/pages/index.astro` | Home: hero, `ContinueStudyingBanner`, acordeão `AtlasAccordionHome` com o grafo. |
| `/estudo/<slug>/` | `src/pages/estudo/[...slug].astro` | Leitura de texto clássico via `ReadingLayout` (`getStaticPaths` em `:18-24`). |
| `/estudo/` | `src/pages/estudo/index.astro` | Redirecionamento para o acervo. |
| `/analises/<slug>/` | `src/pages/analises/[...slug].astro` | Leitura de análise/guia/dossiê/perfil via `ReadingLayout`. |
| `/analises/` | `src/pages/analises/index.astro` | Catálogo de análises. |
| `/glossario/` | `src/pages/glossario/index.astro` | Glossário crítico + `RandomConceptButton`. |
| `/linha-do-tempo/` | `src/pages/linha-do-tempo/index.astro` | Linha do Tempo: `buildTimelineMilestones` + `DialecticalTimeline` + índice `<noscript>`. |
| `/mapa-do-conhecimento/` | `src/pages/mapa-do-conhecimento/index.astro` | Grafo global (`GlobalKnowledgeGraph`) com os nós/arestas de `getContentBundle()`. |
| `/trilhas/` | `src/pages/trilhas/index.astro` | Catálogo de trilhas, diagnóstico `OnboardingQuiz`, filtro por perfil. |
| `/trilhas/<slug>/` | `src/pages/trilhas/[slug]/index.astro` | Trilha individual com etapas, quiz e progresso. |
| `/textos/`, `/textos/autores/`, `/textos/periodos/`, `/textos/temas/` | `src/pages/textos/**` | Índices do acervo por autor, período e tema. |
| `/classicos/`, `/cursos/`, `/faq/` | `src/pages/{classicos,cursos,faq}/index.astro` | Vitrine de clássicos e redirecionamentos. |
| `/estudantes/`, `/estudantes/faq/` | `src/pages/estudantes/**` | Guia do estudante e FAQ (a partir de `src/data/faq.ts`). |
| `/sobre/`, `/apoie/`, `/acessibilidade/`, `/privacidade/` | `src/pages/**` | Páginas institucionais; `/privacidade/` monta `LocalDataPanel`. |
| `/offline/` | `src/pages/offline.astro` | Fallback do Service Worker. |
| `/manutencao/` | `src/pages/manutencao.astro` | Página estática de manutenção com gate de saída (`src/lib/maintenance-gate.ts`). |
| `404` | `src/pages/404.astro` | Página de erro. |
| `/rss.xml` | `src/pages/rss.xml.ts` | Feed RSS 2.0 (`prerender = true`, `src/lib/rss.ts`). |
| `/robots.txt` | `src/pages/robots.txt.ts` | `Disallow: /manutencao/` e `/offline/`; aponta o sitemap. |
| `/api/search-fallback.json` | `src/pages/api/search-fallback.json.ts` | Índice JSON leve para `astro dev`/sem Pagefind (`src/lib/search.ts:600-629`). |

A lista canônica de rotas internas para validação de links vive em `src/lib/site-routes.ts:35-67` (`STATIC_ROUTES`) e `:68` (`DYNAMIC_ROUTE_PREFIXES`).

---

## 2. Fluxo de dados ponta a ponta

```mermaid
flowchart TD
  A["src/content/**<br/>(textos, analises, glossario, trilhas, timeline)"] --> B["src/content.config.ts<br/>glob + schema Zod (shared)"]
  B --> C["src/lib/content-store.ts<br/>getContentBundle()"]
  C --> D["src/lib/content-graph.ts<br/>assertValidKnowledgeGraph()"]
  D --> E["graph: nodes / edges / backlinksBySlug"]
  C --> F["rotas estáticas src/pages/**"]
  E --> F
  C --> T["src/lib/timeline-milestones.ts<br/>explícitos + derivados (#28)"]
  T --> TL["/linha-do-tempo/"]
  E --> MG["/mapa-do-conhecimento/"]
  F --> I["ilhas React (src/components/islands/)"]
  TL --> I
  MG --> I
  I --> S["armazenamento local<br/>study-storage.ts / theme.ts / reading-prefs.ts / ..."]
  I --> P["Pagefind (/pagefind/pagefind.js)"]
  P -. falha .-> FB["/api/search-fallback.json"]
  F --> PF["pagefind --site dist<br/>(índice estático)"]
```

### 2.1 Entrada: Content Collections

`src/content.config.ts` define as 5 coleções com loader `glob` e `generateId: normalizeContentSlug` (remove o prefixo de idioma):

| Coleção | Fonte | Pattern | Schema | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| `textos` | `src/content/textos` | `**/*.mdx` | `textoSchema` | `src/content.config.ts:13-20` |
| `trilhas` | `src/content/trilhas` | `**/*.json` | `trilhaSchema` | `src/content.config.ts:22-29` |
| `glossario` | `src/content/glossario` | `**/*.{md,mdx}` | `glossarioSchema` | `src/content.config.ts:31-38` |
| `analises` | `src/content/analises` | `**/*.mdx` | `analiseSchema` | `src/content.config.ts:40-47` |
| `timeline` | `src/content/timeline` | `**/*.json` | `timelineSchema` | `src/content.config.ts:49-56` |

`src/lib/content-schemas.ts` é só um adaptador: reexporta `@estudemarxismo/shared/content` (`:34`) e a camada de apresentação client-safe de `./catalog` (`:44-53`). Os schemas Zod não são copiados para o repositório; a fonte única é o pacote `@estudemarxismo/shared` pinado em `1.5.0` (`package.json:26`).

### 2.2 Agregação e validação: `content-store` → `content-graph`

1. `getContentBundle()` (`src/lib/content-store.ts:103-109`) chama `loadAndValidateContent()` (`:54-92`), que lê as 5 coleções com `getCollection` (`:55-61`), filtra `status === 'publicado'` e ordena cada uma (`:63-81`), monta o grafo com `assertValidKnowledgeGraph(...)` (`:83-89`) e devolve `{ textos, trilhas, glossario, analises, timeline, graph }` (`:91`). Em produção o resultado é memoizado em um `Promise` de módulo (`:52`, `:107`); em `DEV` recarrega a cada chamada (`:104-106`).
2. `assertValidKnowledgeGraph()` (`src/lib/content-graph.ts:678-696`) roda `validateGraphIntegrity()` (`:589-601`) e lança `Error` listando slugs duplicados, referências quebradas (`pre_requisitos`, `proximo_topico`, `conceitos_chave`, `relacionados`, `etapas`) e ciclos de pré-requisito (`detectPrerequisiteCycles`, DFS de três cores, `:529-576`). Em seguida, `buildKnowledgeGraph()` (`:616-652`) devolve `{ nodes, edges, backlinksBySlug }` (`:166-173`).
3. Tipos do grafo: `GraphNode` (`:52-81`), `GraphEdge` (`:89-96`, 5 tipos em `:40-45`), `BacklinkItem` (`:105-122`), `resolveNodeHref` por tipo (`:248-261`), rótulos `NODE_TYPE_LABELS` (`:218-224`).
4. Consultas derivadas: `getBacklinks` (`src/lib/content-store.ts:120-123`), `getCatalogWorks` (`:178-224`), `getWorksByAuthor` (`:248-271`), `getWorksByTheme` (`:295-303`), `getWorksByPeriod` (`:325-337`).

### 2.3 Integridade no repositório real (testes)

`tests/unit/content-repository-integrity.test.ts` lê os arquivos de `src/content/` do disco, valida cada frontmatter/JSON com o schema Zod da coleção e roda `validateGraphIntegrity`/`assertValidKnowledgeGraph` sobre o acervo real (`:58-70` e seguintes). Ele também exercita `buildTimelineMilestones` (`:10`). Outros testes que travam contratos de dados: `tests/unit/content-graph.test.ts`, `tests/unit/timeline-milestones.test.ts`, `tests/unit/copyright-frontmatter.test.ts`, `tests/unit/catalog-parity.test.ts`, `tests/unit/category-meta-data.test.ts`, `tests/unit/author-ref-parity.test.ts`.

### 2.4 Rotas estáticas e layouts

- Todas as rotas são geradas no build (`output` padrão do Astro, SSG). Páginas dinâmicas usam `getStaticPaths`: `src/pages/estudo/[...slug].astro:18-24`, `src/pages/analises/[...slug].astro:15`, `src/pages/trilhas/[slug]/index.astro:13`.
- `src/pages/estudo/[...slug].astro` chama `render(entry)` (`:52`), extrai `headings` h2/h3 para o sumário (`:59-86`), calcula `backlinks` (`:89`), `prerequisites` (`:91-94`), `keyConcepts` (`:96-99`), subgrafo local com `extractLocalSubgraph` (`:33`) e monta `<ReadingLayout ...>` com `IsotypeDiagram` (`client:visible`) e `VideoCard` (`client:visible`) no slot `study-media` (`:194-215`).
- `src/layouts/ReadingLayout.astro` é a folha de leitura compartilhada por textos e análises: props em `:37-71`; `ChronoRuler` (`client:load`, `:124-131`), `SectionMinimap` (`client:load`, `:133`), `data-pagefind-body`/metadados do índice (`:138-172`), `AnnotationLayer` (`:216-221`), `ParallelTextToggle` (`:252`), `ReadingActions` (`:254`), `AudioReaderPlayer` (`:264-269`), `ReadingContextBridge` (`:303`), `StudyProgressTracker` (`:321`), `LocalKnowledgeGraph` (`:379`), `FocusModeController` e `ReadingPopovers` (`:517-518`).
- `src/layouts/BaseLayout.astro` é a casca de todas as páginas: SEO/OG/JSON-LD (`:48-70`), beacon opcional do Cloudflare Web Analytics (`:71-78`, só com `PUBLIC_CF_WEB_ANALYTICS_TOKEN`), script inline anti-FOUC (`:115-224`), `ClientRouter` (`:226`), `SearchModal` persistente (`:230`), `BackToTop` (`:231`) e registro do Service Worker (`:233-249`).

### 2.5 Ilhas React

As 32 ilhas em `src/components/islands/` são hidratadas pelas diretivas `client:load` (home, linha do tempo, grafo, leitura, busca, tema), `client:idle` (anotações, progresso, PWA, filtros) e `client:visible` (diagramas e vídeo). O inventário completo (props, eventos, atalhos, chaves) está na §4.

### 2.6 Armazenamento local (zero cookies, zero backend)

`src/lib/study-storage.ts` concentra progresso e anotações em um adaptador com 3 backends, resolvidos em cascata: `indexeddb` → `localstorage` → `memory` (`StudyStorageBackend`, `:126`; fábrica `createStudyStorage`, `:575-1238`; instância única `studyStorage`, `:1247`). O banco é `estudemarxismo-db` v1 com as stores `progress` e `annotations` (`:59-82`).

- Interface `StudyStorage` (`:269-401`): `getBackend`, `getAllProgress`, `getProgress`, `upsertProgress`, `setCompleted`, `getLastReadSummary`, `getAllAnnotations`, `getAnnotationsForSlug`, `addAnnotation`, `updateAnnotation`, `deleteAnnotation`, `getSnapshot`, `exportBackupJson`, `exportNotesMarkdown`, `importBackupJson`, `clearAllLocalData`, `getStorageInventory`.
- Evento global `estude:study-data-changed` (`:118`, emitido por `notifyStudyDataChanged`, `:410-414`) é o que sincroniza as ilhas que exibem progresso (`AtlasAccordionHome`, `ContinueStudyingBanner`, `StudyStatusBadge`, `StudyProgressTracker`, `LocalKnowledgeGraph`, `TrackProgressBar`, `ParallelTextToggle`).
- Chaves de `localStorage` e o papel de cada uma: `KNOWN_STORAGE_KEYS` em `:171-199`; inventário completo na §4.4.
- Módulos de estado irmãos: tema (`src/lib/theme.ts:28-38`), preferências de leitura (`src/lib/reading-prefs.ts:55`), última seção da Home (`src/lib/last-section.ts:18`), quiz/trilha ativa (`src/lib/study-tracks.ts:31-48`), áudio (`src/lib/audio-reader.ts:35-43`), modo paralelo (`src/lib/study-storage.ts:107`).
- Dados exportáveis: backup JSON e caderno Markdown (`exportBackupJson`/`exportNotesMarkdown`, `src/lib/study-storage.ts:362-364`; formatação em `formatStudyNotebookMarkdown`, `:501-559`; validação do backup em `parseStudyBackup`, `src/lib/study-guards.ts:478`).

### 2.7 Busca (Pagefind + fallback)

1. `npm run build` roda `astro build && pagefind --site dist && node scripts/prune-pagefind-ui.mjs` (`package.json:13`). O `prune-pagefind-ui.mjs` remove os bundles de UI que o site não usa, preservando `pagefind.js`/worker/highlight/índice (`scripts/prune-pagefind-ui.mjs:1-25`).
2. O índice é alimentado pelos atributos `data-pagefind-body`, `data-pagefind-filter` e `data-pagefind-meta` espalhados nas páginas: folha de leitura (`src/layouts/ReadingLayout.astro:138-172`: `tipo`, `categoria`, `nivel`, `autor`, `year`, `reading-time`), glossário (`src/pages/glossario/index.astro:95-134`), trilhas (`src/pages/trilhas/index.astro:155-183`), linha do tempo (`src/pages/linha-do-tempo/index.astro:30-41`), institucionais e afins.
3. `src/lib/search.ts` define `SearchFilters` (`:23-51`), `buildPagefindFilters` (`:303-312`), `createPagefindAdapter` (`:522-580`) e `loadSearchEngine` (`:600-629`): importa dinamicamente `/pagefind/pagefind.js`; se falhar (ex.: `astro dev`), carrega `/api/search-fallback.json` e usa `searchFallbackRecords` (`:409`). O `reading-time` é derivado de minutos por `readingTimeBucket` (`src/lib/reading.ts:95-99`).
4. A UI é a ilha `SearchModal` (`src/components/islands/SearchModal.tsx:38`), montada em `BaseLayout` (`:230`) e aberta pelo evento `estude:open-search` (`SearchTrigger`, `src/components/islands/SearchTrigger.tsx:3-21`, atalho `⌘K`/`Ctrl+K` em `:5-7`).

### 2.8 Linha do Tempo (explícitos + derivados do #28)

- `src/lib/timeline.ts` (puro, sem `astro:content`): tipos `TimelineMilestoneItem` (`:53-97`) e `TimelineYearColumn` (`:104-113`), filtros por categoria (`TIMELINE_CATEGORY_FILTERS`, `:129-144`), `sortMilestonesChronologically` (`:154`), `filterMilestonesByCategory` (`:173`), `groupMilestonesByYear` (`:193`), `resolveInitialMilestoneSlug` (`:232`), `findAdjacentMilestoneSlug` (`:265`), `findSynchronizedMilestoneSlugs` (`:288`), `formatYearSpan` (`:323`), `buildFallbackIsotype` (`:342`), marco padrão `1867-o-capital-livro-1` (`:121`).
- `src/lib/timeline-milestones.ts` (puro, build-only) mescla marcos explícitos (`src/content/timeline/*.json`) com marcos derivados de textos com `destacar_na_timeline: true` (`:1-11`, `:258-277`). Regra do derivado: `destacar_na_timeline === true` ∧ `status === 'publicado'` ∧ `idioma === 'pt-br'` ∧ `id` fora de `collectExplicitLinkedTextSlugs(timeline)` (`:90-100`, `:266-274`) — o marco explícito sempre vence (dedupe). `buildMilestoneFromExplicit` (`:118-176`) e `buildMilestoneFromTexto` (`:196-241`) mapeiam os campos; no derivado, `timeline_meta` tem precedência sobre campos do texto e defaults (`:201`, `:212`, `:228-239`), e `primaryCta` é sempre `Ler obra completa` → `/estudo/<slug>/` (`:236`). O derivado **não** entra no grafo (é projeção de build, `:4-8`).
- `src/pages/linha-do-tempo/index.astro` lê `getContentBundle()` (`:11`), chama `buildTimelineMilestones({ timeline, textos, nodes: graph.nodes })` (`:12-16`), passa o array para `DialecticalTimeline` (`client:load`, `:67`) e renderiza o índice `<noscript>` (`:69-90`).
- Piloto do #28 no acervo: `src/content/textos/pt-br/a-guerra-civil-na-franca.mdx` e `src/content/textos/pt-br/manifesto-do-partido-comunista.mdx` têm `destacar_na_timeline: true`; o segundo é deduplicado porque já é citado em `relacionados` de `src/content/timeline/pt-br/1848-manifesto-comunista.json` (regra de `:90-100`/`:272`). Contrato e regras completos: [`docs/specs/destacar-na-timeline.md`](./specs/destacar-na-timeline.md) (§2.1, `:41-77`); cobertura: `tests/unit/timeline-milestones.test.ts` e `tests/e2e/timeline.spec.ts:186-260`.

### 2.9 Grafo (Mapa do Conhecimento e grafo local)

- `src/lib/graph-layout.ts` é a camada pura de geometria/animação consumida pelas ilhas: quaternions e trackball (`:248-446`), projeção do globo (`projectGlobePoint`, `:464`), resolução de slug/alias (`resolveGraphSlug`, `:502`, `CONCEPT_SLUG_ALIASES`, `:24-30`), filtros (`filterKnowledgeGraph`, `:541`), conexões (`getNodeConnections`, `:588`), subgrafo local (`extractLocalSubgraph`, `:655`), raio por grau (`computeReferenceNodeRadius`, `:710`), layouts (`computeGlobeGraphLayout`, `:748`; `computeGlobalGraphLayout`, `:1075`; `computeLocalGraphLayout`, `:1110`), subgrafo/layout por categoria (`extractCategorySubgraph`, `:1258`; `computeCategoryGraphLayout`, `:1310`).
- `/mapa-do-conhecimento/` monta `GlobalKnowledgeGraph` (`client:load`) com `graph.nodes`/`graph.edges` (`src/pages/mapa-do-conhecimento/index.astro:9,41`).
- A folha de leitura monta `LocalKnowledgeGraph` com o subgrafo do texto (`src/layouts/ReadingLayout.astro:379`; subgrafo extraído em `src/pages/estudo/[...slug].astro:33`).
- A Home monta `ConceptGraph` por seção dentro de `AtlasAccordionHome` (`src/components/islands/AtlasAccordionHome.tsx:13-15`, `src/components/islands/ConceptGraph.tsx:12-29`).

---

## 3. Módulos de `src/lib/`

| Módulo | Responsabilidade | API pública (linhas) | Dependências |
| :--- | :--- | :--- | :--- |
| `app-version.ts` | Versão em produção no rodapé, resolvida em build-time (`PUBLIC_APP_VERSION`, `PUBLIC_COMMIT_SHA`, `PUBLIC_BUILT_AT`) com fallbacks `dev`/`local`. | `AppVersionEnv` `:26-30`, `AppVersionInfo` `:38-51`, `getAppVersion` `:106` | nenhuma (lê `import.meta.env` via chamador) |
| `audio-reader.ts` | Player de narração (Web Speech API) e áudio gravado: velocidades, vozes, extração de parágrafos, divisão de chunks. | `AUDIO_SPEEDS` `:19`, chaves `:35-43`, `TOGGLE_AUDIO_PLAYER_EVENT` `:52`, `readSavedAudioRate`/`saveAudioRate` `:94,117`, `readSavedAudioVoice`/`saveAudioVoice` `:140,163`, `isSpeechSynthesisSupported` `:191`, `pickPortugueseVoice` `:214`, `listSelectableVoices` `:247`, `resolveSpeechVoice` `:276`, `cleanElementSpeechText` `:303`, `extractReadableParagraphs` `:331`, `splitSpeechChunks` `:373` | nenhuma |
| `back-to-top.ts` | Regra do botão "voltar ao topo". | `BACK_TO_TOP_THRESHOLD_PX` `:19`, `shouldShowBackToTop` `:34`, `resolveScrollTopBehavior` `:54` | nenhuma |
| `catalog.ts` | Catálogo de apresentação **livre de zod** (client-safe): espelha constantes do `shared` (paridade travada por teste) e remonta `CATEGORY_META`. | `CATEGORIAS_PRINCIPAIS` `:51`, `LEVEL_LABELS` `:69`, `PROFILE_LABELS` `:84`, `formatAuthorsList` `:104`, `CATEGORY_META` `:123`, `classifyHistoricalPeriod` `:163` | tipos de `@estudemarxismo/shared/content` (`:18-22`), `../data/category-meta` (`:23`) |
| `content-graph.ts` | Monta e valida o Grafo de Conhecimento (nós, arestas, backlinks) a partir das coleções. | tipos `:30-208`, `NODE_TYPE_LABELS` `:218`, `resolveNodeHref` `:248`, `detectPrerequisiteCycles` `:529`, `validateGraphIntegrity` `:589`, `buildKnowledgeGraph` `:616`, `getBacklinksForSlug` `:662`, `assertValidKnowledgeGraph` `:678` | `./catalog` (`:14`), tipos de `./content-schemas` (`:15-23`) |
| `content-schemas.ts` | Adaptador fino: reexporta os schemas do `@estudemarxismo/shared/content` e a camada de apresentação de `./catalog`. Build-only. | `export * from '@estudemarxismo/shared/content'` `:34`, reexports `:44-53` | `@estudemarxismo/shared/content`, `./catalog` |
| `content-store.ts` | Acesso único às coleções no build: filtra publicados, ordena, valida o grafo, memoiza e expõe agregações de catálogo. | `ContentBundle` `:37-50`, `getContentBundle` `:103`, `getBacklinks` `:120`, `getCatalogWorks` `:178`, `getWorksByAuthor` `:248`, `getWorksByTheme` `:295`, `getWorksByPeriod` `:325` | `astro:content` (`:13`), `./content-graph` (`:14-19`), `./content-schemas` (`:20-29`) |
| `graph-layout.ts` | Geometria e filtros puros do grafo (globo 3D, layouts por categoria/local, quaternions, trackball). | funções listadas em §2.9; rótulos `EDGE_RELATION_LABELS` `:39-63`; tipos `:70-237` | tipos de `./content-graph` (`:14`) e `./content-schemas` (`:15`) |
| `last-section.ts` | Última seção aberta no acordeão da Home. | `LAST_SECTION_STORAGE_KEY` `:18`, `readLastSection` `:31`, `saveLastSection` `:55` | nenhuma |
| `maintenance-gate.ts` | Decide o redirecionamento de `/manutencao` para `/` consultando o estado público no CMS (fail-open: só redireciona com `enabled === false`). | `MAINTENANCE_STATE_ENDPOINT` `:33-34`, `MAINTENANCE_STATE_TIMEOUT_MS` `:43`, `decideRedirect` `:83`, `fetchMaintenanceDecision` `:104` | `fetch`/`AbortController` (globais do browser) |
| `reading.ts` | Cálculos da folha de leitura: progresso, marcação cronológica, citação ABNT, âncoras, faixas de tempo de leitura. | `CHRONO_*` `:53-67`, `READING_TIME_BUCKETS` `:76`, `readingTimeBucket` `:95`, `calculateReadingProgress` `:140`, `formatAbntAuthor` `:170`, `formatAbntDate` `:203`, `formatAbntCitation` `:227`, `buildSectionAnchorUrl` `:245`, `computeChronoPosition` `:259` | nenhuma |
| `reading-prefs.ts` | Preferências tipográficas da leitura (fonte 19/21/23, entrelinha, barra) e aplicação no `<html>`. | `READING_PREFS_STORAGE_KEY` `:55`, `DEFAULT_READING_PREFS` `:81`, `parseReadingPrefs` `:164`, `readReadingPrefs` `:192`, `saveReadingPrefs` `:210`, `applyReadingPrefsToDocument` `:235`, `stepFontSize` `:132`, `toggleLineHeight` `:148` | nenhuma |
| `responsive-image.ts` | Decide variantes `avif`/`webp` e monta as fontes do `<picture>` (sem `node:*`). | `variantSrc` `:70`, `resolveResponsiveSources` `:104`, `hasResponsiveVariants` `:126`, `isRemoteOrInlineUrl` `:40` | nenhuma |
| `rss.ts` | Gera RSS 2.0 sem dependências. | `escapeXml` `:67`, `resolveAbsoluteUrl` `:89`, `buildRssFeedXml` `:109` | nenhuma |
| `search.ts` | Contrato de busca, filtros Pagefind, adaptador Pagefind e fallback JSON, normalização de texto português. | `SearchFilters` `:23-51`, `buildPagefindFilters` `:303`, `extractFilterOptionsFromRecords` `:367`, `searchFallbackRecords` `:409`, `createPagefindAdapter` `:522`, `loadSearchEngine` `:600`, `parseHighlightedExcerpt` `:230`, `normalizePortugueseText` `:196` | `./reading` (`:14`) |
| `seo.ts` | Construtores de JSON-LD (Organization, WebSite, Breadcrumb, Book, ScholarlyArticle, Course, FAQ). | `SITE_ORIGIN` `:18`, `buildOrganizationReference` `:57`, `buildWebSiteJsonLd` `:76`, `buildBreadcrumbJsonLd` `:102`, `buildBookJsonLd` `:166`, `buildScholarlyArticleJsonLd` `:201`, `buildCourseJsonLd` `:257`, `buildFaqPageJsonLd` `:306` | nenhuma |
| `site-routes.ts` | Registro canônico das rotas internas + allowlist de esquema de hrefs. | `STATIC_ROUTES` `:35-67`, `DYNAMIC_ROUTE_PREFIXES` `:68`, `HREF_POLICY_MESSAGE` `:88-89`, `classifyHref` `:141`, `isAllowedHref` `:167`, `externalLinkRel` `:189`, `normalizeInternalPath` `:235`, `isInternalRoute` `:257`, `isValidInternalRoute` `:292` | nenhuma |
| `study-guards.ts` | Guards de runtime **sem zod** para os dados locais (substituem schemas que iam ao bundle do cliente). | `isHighlightColor` `:43`, `isParallelMode` `:58`, `normalizeReadingProgress` `:128`, `normalizeStudyAnnotation` `:206`, `normalizeLastReadSummary` `:278`, `normalizeQuizAnswersMap` `:343`, `parseStudyBackup` `:478` | nenhuma |
| `study-storage.ts` | Adaptador local-first (IndexedDB → localStorage → memória) para progresso, anotações, último lido, backup, exportação e inventário. | constantes `:59-118`, `KNOWN_STORAGE_KEYS` `:171-199`, `StudyStorage` `:269-401`, `readParallelMode`/`saveParallelMode` `:424,444`, `parseStudyBackupJson` `:470`, `formatStudyNotebookMarkdown` `:501`, `createStudyStorage` `:575`, `studyStorage` `:1247` | `./last-section`, `./reading-prefs`, `./study-tracks`, `./study-guards`, `./theme` (`:15-52`) |
| `study-tracks.ts` | Quiz das trilhas, trilha ativa, diagnóstico "Por onde começar?" e sorteio de conceito. | `QUIZ_ANSWERS_STORAGE_KEY` `:31`, `ACTIVE_TRACK_STORAGE_KEY` `:38`, `TRACK_STATE_CHANGED_EVENT` `:48`, `readQuizAnswers` `:78`, `saveQuizAnswer` `:107`, `clearQuizAnswer` `:143`, `clearAllQuizAnswers` `:173`, `readActiveTrack` `:193`, `saveActiveTrack` `:216`, `clearActiveTrack` `:238`, `DIAGNOSTIC_STEPS` `:327`, `recommendStudyTrack` `:422`, `pickRandomConcept` `:534` | tipo de `./content-schemas` (`:13`), `./study-guards` (`:14`) |
| `theme.ts` | Tokens de tema (`papel`/`dark`/`sepia`), aplicação no `<html>`, persistência e migração de aliases legados. | `THEME_STORAGE_KEY` `:28`, `THEME_CHANGED_EVENT` `:38`, `VALID_THEMES` `:46`, `LEGACY_THEME_ALIASES` `:55-58`, `normalizeThemeToken` `:86`, `resolveInitialTheme` `:113`, `resolveSystemDefaultTheme` `:129`, `resolveEffectiveTheme` `:141`, `applyThemeToDocument` `:158`, `saveThemePreference` `:180`, `readThemePreference` `:201` | nenhuma |
| `timeline.ts` | Helpers puros da Linha do Tempo (filtro, agrupamento, navegação, isotype de fallback). | ver §2.8 | `./catalog` (`:12`), tipos de `./content-schemas` (`:13-17`) |
| `timeline-milestones.ts` | Construtor puro dos marcos: explícitos + derivados do #28, dedupe e ordenação. | ver §2.8 | `./catalog` (`:12`), `./content-graph` (`:13`), tipos de `./content-schemas` (`:14`), `./timeline` (`:15-20`) |

Notas de implementação que valem conferir antes de mexer:

- **Por que existe `catalog.ts`:** as ilhas `client:*` não podem importar `content-schemas.ts` (que reexporta os schemas Zod); `catalog.ts` é a cópia client-safe e a paridade com o `shared` é travada por `tests/unit/catalog-parity.test.ts` (`src/lib/catalog.ts:1-17`).
- **Tema padrão = `papel`, sempre:** `resolveInitialTheme(null)` devolve `papel` sem consultar `prefers-color-scheme` (`src/lib/theme.ts:93-119`), e o script anti-FOUC de `BaseLayout.astro:155-161` duplica a regra; o contrato é coberto por `tests/unit/theme-default-papel.test.ts`.
- **Fronteira de módulos:** `content-graph.ts`, `content-store.ts`, `timeline-milestones.ts` e `timeline.ts` são build-only (dependem de Collections/tipos de conteúdo); `graph-layout.ts`, `search.ts`, `study-*.ts`, `theme.ts`, `reading*.ts`, `audio-reader.ts`, `site-routes.ts`, `catalog.ts` são client-safe (sem `astro:content` e sem zod).

---

## 4. Ilhas React (`src/components/islands/`)

32 arquivos `.tsx`. React 19 via `@astrojs/react` (`astro.config.mjs:21`). Não há estado global compartilhado: a comunicação entre ilhas é por **eventos de `window`** (§4.2), por **atributos `data-*`/DOM** e pelo **armazenamento local** (§4.4).

### 4.1 Inventário

| Ilha | Montada em | Responsabilidade | Props | Eventos / armazenamento |
| :--- | :--- | :--- | :--- | :--- |
| `AnnotationLayer.tsx` | `ReadingLayout.astro:216` (`client:idle`) | Grifos (4 cores) e anotações no corpo do artigo, em `dialog` lateral; botão próprio "Anotações" no cabeçalho (`:468-476`). | `slug`, `title`, `href`, `articleId?` (`:27-32`) | ouve `estude:toggle-notes` (`:263`); tecla `n`/`N` alterna o drawer (`:235-261`); grava em IndexedDB (`annotations`) |
| `AtlasAccordionHome.tsx` | `index.astro:46` (`client:load`) | Acordeão das 6 seções da Home com `ConceptGraph` por seção e marcação de concluídos. | `sections?`, `defaultId?`, `graphNodes?`, `graphEdges?` (`:18-25`) | teclado `ArrowDown/Right/Up/Left/Home/End` (`:95-98`); ouve `estude:study-data-changed` (`:54`); lê `estudemarxismo:last-section` (`:73`) e grava ao trocar de seção (`:139`) |
| `AudioReaderPlayer.tsx` | `ReadingLayout.astro:264` (`client:load`) | Player de narração (Web Speech, pt-BR, 0.8x–2x) e de áudio gravado (`audio_url`), com destaque do parágrafo ativo. | `title`, `articleId?`, `audioUrl?`, `audioNarrator?`, `audioDuration?`, `defaultOpen?` (`:36-45`) | delega cliques em `button[data-action="toggle-audio-player"]` (`:166-197`); ouve `estude:toggle-audio-player` (`:198`); chaves `estudemarxismo:audio-rate`/`audio-voice` |
| `ChronoRuler.tsx` | `ReadingLayout.astro:124` (`client:load`) | Régua cronológica da leitura (1848–2026) com progresso calculado em scroll. | `sectionNumber`, `sectionTitle`, `shortTitle`, `year`, `token`, `articleId?` (`:8-15`) | calcula o progresso lendo o scroll e `calculateReadingProgress` (`src/lib/reading.ts:140`) |
| `ConceptGraph.tsx` | dentro de `AtlasAccordionHome` | Mini-grafo SVG da categoria (nós reais do grafo, raio por grau, modo lista acessível). | `categoryId`, `categoryTitle`, `concepts`, `nodes?`, `edges?`, `allEdges?`, `completedSlugs?`, `accentVar`, `token` (`:12-29`) | sem eventos globais |
| `ContinueStudyingBanner.tsx` | `index.astro:42` (`client:load`) | Faixa "Continuar de onde parou" a partir de `studyStorage.getSnapshot()`. | nenhuma (`:9`) | ouve `estude:study-data-changed` (`:26`) |
| `DialecticalTimeline.tsx` | `linha-do-tempo/index.astro:67` (`client:load`) | Trilhos teórico/histórico sincronizados, filtros por categoria, deep-link `#slug`, painel "Explorador" com `TimelineIsotypeExplorer`. | `milestones` (`:25-27`) | teclado `ArrowRight/Down`, `ArrowLeft/Up`, `Home`, `End` (`:349-372`) |
| `FocusModeController.tsx` | `ReadingLayout.astro:517` (`client:load`) | Barra de ferramentas de leitura: tema, fonte, entrelinha, Modo Foco, Lanterna, sumário e glossário. | `articleId?` (`:39-41`) | teclado `f` (Modo Foco), `l` (Lanterna), `Escape` (sai do foco) (`:174-195`); ouve `estude:theme-changed` (`:74`); emite `estude:toggle-toc` (`:235`) e `estude:open-glossary-sheet` (`:244`); grava tema/prefs |
| `GlobalKnowledgeGraph.tsx` | `mapa-do-conhecimento/index.astro:41` (`client:load`) | Globo 3D do grafo (Canvas 2D): filtros por categoria/tipo, busca, modo lista acessível, zoom/rotação. | `nodes`, `edges` (`:55-58`) | teclado `Escape` fecha (`:305-311`) |
| `InstallPwaButton.tsx` | `SiteFooter.astro:52` (`client:idle`) | Botão de instalação do PWA via `beforeinstallprompt`. | nenhuma (`:13`) | ouve `beforeinstallprompt`/`appinstalled` (`:28-29`) |
| `IsotypeDiagram.tsx` | `estudo/[...slug].astro:195` (`client:visible`) | Diagrama ISOTYPE passo a passo (`dmd` ou `jornada`) com tela cheia. | `diagram`, `id?` (`:53-56`) | teclado `Escape` sai da tela cheia (`:445-447`) |
| `LocalDataPanel.tsx` | `privacidade/index.astro:75` (`client:load`) | Painel de dados locais: inventário, exportar backup JSON/Markdown, importar, apagar tudo. | nenhuma (`:48`) | ouve `estude:study-data-changed`; usa `studyStorage`, `reading-prefs` e `theme` |
| `LocalKnowledgeGraph.tsx` | `ReadingLayout.astro:379` (`client:idle`) | Grafo local do texto (subgrafo) com modo lista e marcação de concluídos. | `centerSlug`, `nodes`, `edges` (`:11-15`) | teclado `Enter`/`Espaço` (`:81-90`); ouve `estude:study-data-changed` (`:40`) |
| `MediaLightbox.tsx` | dentro de `VideoCard` | Modal do vídeo (`youtube-nocookie.com` só após abrir); valida id de 11 caracteres. | `open`, `onClose`, `youtubeId`, `title`, `sourceLabel?` (`:8-14`) | teclado `Escape` fecha (`:20`); `isValidYoutubeId` (`:4-6`) |
| `OnboardingQuiz.tsx` | `trilhas/index.astro:143` (`client:load`) | Diagnóstico "Por onde começar?" em 3 perguntas; recomenda trilha e grava a trilha ativa. | `tracks: DiagnosticTrackSummary[]` (`:28-30`) | usa `recommendStudyTrack` e `saveActiveTrack` (`src/lib/study-tracks.ts:422,216`) |
| `ParallelTextToggle.tsx` | `ReadingLayout.astro:252` (`client:idle`) | Alterna a exibição de passagens em texto paralelo (PT / lado a lado). | `articleId?` (`:10-12`) | lê/grava `estudemarxismo:parallel-mode` (`:26`, `:5-6`); ouve `estude:study-data-changed` (`:37`) |
| `RandomConceptButton.tsx` | `glossario/index.astro:70`, `trilhas/index.astro:117` (`client:idle`) | Sorteia um conceito/verbete diferente do último exibido. | `items`, `excludeSlug?`, `label?`, `variant?`, `onPick?` (`:5-11`) | `sessionStorage` `estudemarxismo:last-random-slug` (`:13`, `:28`, `:39`) |
| `ReadingActions.tsx` | `ReadingLayout.astro:254` (`client:load`) | Copiar citação ABNT, imprimir, alternar sumário; agrupa título+1º parágrafo antes de imprimir (Firefox). | `author`, `title`, `year`, `translator?`, `articleId?`, `showToc?` (`:7-14`) | emite `estude:toggle-toc` (`:5`, `:55`, `:136`); delega cliques em `a.heading-anchor` para copiar link da seção (`:46-70`); `beforeprint`/`afterprint` (`:73-110`) |
| `ReadingContextBridge.tsx` | `ReadingLayout.astro:303` (`client:idle`) | Marca pré-requisitos/conceitos concluídos no HTML do artigo e mostra o contexto da trilha ativa. | `studySlug`, `trackContexts` (`:14-17`) | ouve `estude:study-data-changed`; usa `readActiveTrack`/`saveActiveTrack` (`:4`) |
| `ReadingPopovers.tsx` | `ReadingLayout.astro:518` (`client:load`) | Popovers de glossário (`?`) e notas de rodapé (`[1]`) sobre o HTML estático; folha de glossário no mobile. | `articleId?` (`:49-51`) | ouve `estude:open-glossary-sheet` (`:203`); teclado `Escape` fecha a folha (`:198`) |
| `SearchModal.tsx` | `BaseLayout.astro:230` (`client:load`, `transition:persist`) | Modal de busca com filtros (`tipo`, `categoria`, `nivel`, `autor`, `year`, `reading-time`) e realce; usa `loadSearchEngine`. | `engineLoader?` (`:28-30`) | ouve `estude:open-search` (`:105`); teclado `ArrowDown`, `ArrowUp`, `Enter` (`:240-248`) |
| `SearchTrigger.tsx` | `SiteHeader.astro:95` (`client:load`) | Botão de busca do cabeçalho e atalho global `⌘K`/`Ctrl+K`. | nenhuma (`:9`) | emite `estude:open-search` (`:3`, `:10`); `isSearchShortcut` (`:5-7`) |
| `SectionMinimap.tsx` | `ReadingLayout.astro:133` (`client:load`) | Sumário lateral com seção ativa via `IntersectionObserver` e cópia de âncora. | `headings`, `token` (`:6-9`) | teclado `t` e `Escape` (`:48-62`); ouve `estude:toggle-toc` (`:68`) |
| `StudyProgressTracker.tsx` | `ReadingLayout.astro:321` (`client:idle`) | Salva progresso/scroll e marca conclusão; atualiza selos de pré-requisito. | `slug`, `title`, `href`, `kind?`, `categoryTitle`, `articleId?` (`:10-17`) | grava em `studyStorage`; emite `estude:study-data-changed` (via storage) |
| `StudyQuizCheck.tsx` | (alias) | Reexporta `StudyQuizCheck` = `TrackStepQuiz` para compatibilidade. | — | `StudyQuizCheck.tsx:1` |
| `StudyStatusBadge.tsx` | `ReadingLayout.astro:175` (`client:idle`) | Selo de status (não lido/lendo/concluído) e retomada de scroll. | `slug` (`:9-11`) | ouve `estude:study-data-changed` (`:26-40`) |
| `ThemeToggle.tsx` | `SiteHeader.astro:97` (`client:load`) | Seletor de tema Papel/Arquivo/Sépia. | nenhuma (`:25`) | aplica e grava o tema (`theme.ts:158,180`); ouve `estude:theme-changed` (`:39`) |
| `TimelineIsotypeExplorer.tsx` | dentro de `DialecticalTimeline` | "Síntese Visual" ISOTYPE de um marco (clicável e navegável por teclado). | `config`, `token`, `milestoneSlug` (`:16-20`) | teclado `Enter`/`Espaço` nos elementos clicáveis (`:9-14`) |
| `TrackProgressBar.tsx` | `trilhas/index.astro:248`, `trilhas/[slug]/index.astro:157` | Barra de progresso da trilha (etapas concluídas) e marcação da trilha ativa. | `trackId`, `stepRefs`, `token` (`:6-10`) | ouve `estude:study-data-changed` (`:3`); `saveActiveTrack` (`:4`) |
| `TracksCatalogFilter.tsx` | `trilhas/index.astro:147` (`client:load`) | Filtro por perfil no catálogo de trilhas, sincronizado com `?perfil=`. | `options`, `totalCount` (`:11-14`) | `history.replaceState` com `?perfil=` (`:40-48`) |
| `TrackStepQuiz.tsx` | `trilhas/index.astro:316`, `trilhas/[slug]/index.astro:235` (`client:visible`) | Quiz/reflexão de uma etapa; persiste resposta e acerto. | `stepKey`, `reflection?`, `quiz?` (`:11-15`) | ouve `estude:study-data-changed` (`:31`); chaves `estudemarxismo:quiz-answers` (`study-tracks.ts:31`) |
| `VideoCard.tsx` | `estudo/[...slug].astro:199` (`client:visible`) | Cartão de videoaula com thumbnail local; abre `MediaLightbox` só no clique (zero requisição a terceiros antes). | `id?`, `youtubeId`, `title`, `speaker`, `duration`, `summary`, `category?` (`:5-13`) | estado local `open` (`:29`) |

### 4.2 Eventos globais (`estude:*`)

| Evento | Constante (definição) | Emitido por | Consumido por |
| :--- | :--- | :--- | :--- |
| `estude:open-search` | `OPEN_SEARCH_EVENT` (`SearchTrigger.tsx:3`) | `SearchTrigger` (`:10`) | `SearchModal` (`:105`) |
| `estude:toggle-toc` | `TOGGLE_TOC_EVENT` (`ReadingActions.tsx:5`) | `ReadingActions` (`:55`, `:136`), `FocusModeController` (`:235`) | `SectionMinimap` (`:68`) |
| `estude:toggle-notes` | `TOGGLE_NOTES_EVENT` (`AnnotationLayer.tsx:25`) | `AnnotationLayer` abre o drawer pelo próprio botão (`:468-472`) e expõe o evento para toggle externo | `AnnotationLayer` (`:263`) |
| `estude:toggle-audio-player` | `TOGGLE_AUDIO_PLAYER_EVENT` (`src/lib/audio-reader.ts:52`) | evento público (também há clique direto em `button[data-action="toggle-audio-player"]`) | `AudioReaderPlayer` (`:198`) |
| `estude:open-glossary-sheet` | `OPEN_GLOSSARY_SHEET_EVENT` (`ReadingPopovers.tsx:15`) | `FocusModeController` (`:244`) | `ReadingPopovers` (`:203`) |
| `estude:theme-changed` | `THEME_CHANGED_EVENT` (`src/lib/theme.ts:38`) | `applyThemeToDocument` (`src/lib/theme.ts:167`) e o script inline de `BaseLayout.astro:167` | `ThemeToggle` (`:39`), `FocusModeController` (`:74`) |
| `estude:study-data-changed` | `STUDY_DATA_CHANGED_EVENT` (`src/lib/study-storage.ts:118`) | `notifyStudyDataChanged` (`src/lib/study-storage.ts:410-414`), `dispatchTrackStateChanged` (`src/lib/study-tracks.ts:63-67`, mesmo literal em `:48`) | `AtlasAccordionHome`, `ContinueStudyingBanner`, `LocalKnowledgeGraph`, `ParallelTextToggle`, `StudyStatusBadge`, `StudyProgressTracker`, `TrackProgressBar`, `TrackStepQuiz` |

### 4.3 Atalhos de teclado

| Tecla | Onde | Ação | Evidência |
| :--- | :--- | :--- | :--- |
| `⌘K` / `Ctrl+K` | `SearchTrigger` (global) | abre o `SearchModal` | `SearchTrigger.tsx:5-21` |
| `f` | `FocusModeController` | alterna o Modo Foco (ignora quando o alvo é editável ou há modificador) | `FocusModeController.tsx:181-187` |
| `l` | `FocusModeController` | alterna a Lanterna de Leitura | `FocusModeController.tsx:188-191` |
| `Escape` | `FocusModeController` | sai do Modo Foco | `FocusModeController.tsx:177-180` |
| `t` | `SectionMinimap` | abre/fecha o sumário | `SectionMinimap.tsx:53-62` |
| `Escape` | `SectionMinimap`, `MediaLightbox`, `GlobalKnowledgeGraph`, `IsotypeDiagram`, `ReadingPopovers` | fecha o overlay/diálogo aberto | ver §4.1 |
| `n` / `N` | `AnnotationLayer` | abre/fecha o drawer de notas (ignora campos editáveis e outros diálogos abertos) | `AnnotationLayer.tsx:235-261` |
| Setas / `Home` / `End` | `AtlasAccordionHome` | navegação entre as seções do acordeão | `AtlasAccordionHome.tsx:95-98` |
| Setas / `Home` / `End` | `DialecticalTimeline` | navega entre os marcos | `DialecticalTimeline.tsx:349-372` |
| `ArrowDown` / `ArrowUp` / `Enter` | `SearchModal` | navega e abre o resultado ativo | `SearchModal.tsx:240-248` |
| `Enter` / `Espaço` | `LocalKnowledgeGraph`, `TimelineIsotypeExplorer` | ativa o nó/elemento focado | `LocalKnowledgeGraph.tsx:81-90`, `TimelineIsotypeExplorer.tsx:9-14` |

### 4.4 Chaves de armazenamento local

| Chave / store | Armazenamento | Módulo (definição) | Conteúdo |
| :--- | :--- | :--- | :--- |
| `estudemarxismo:theme` | `localStorage` | `src/lib/theme.ts:28` | `papel` \| `dark` \| `sepia` (aceita aliases legados `claro`/`escuro` na leitura, `:55-58`) |
| `estudemarxismo:reading-prefs` | `localStorage` | `src/lib/reading-prefs.ts:55` | JSON `{ fontSize, lineHeight, toolbarMode }` (`:41-48`, defaults `:81-85`) |
| `estudemarxismo:last-section` | `localStorage` | `src/lib/last-section.ts:18` | id da seção aberta no acordeão da Home |
| `estudemarxismo:last-read` | `localStorage` | `src/lib/study-storage.ts:90` | resumo leve da última leitura (`LastReadSummary`, `src/lib/study-guards.ts:248`) |
| `estudemarxismo:study-fallback` | `localStorage` | `src/lib/study-storage.ts:99` | cópia de progresso/anotações usada só quando o IndexedDB não existe (`:196-198`) |
| `estudemarxismo:parallel-mode` | `localStorage` | `src/lib/study-storage.ts:107` | `pt` \| `side-by-side` \| `stacked` (`:424-456`) |
| `estudemarxismo:quiz-answers` | `localStorage` | `src/lib/study-tracks.ts:31` | mapa `stepKey → { selectedIndex, correct }` (`:78-173`) |
| `estudemarxismo:active-track` | `localStorage` | `src/lib/study-tracks.ts:38` | slug da trilha ativa (`:193-238`) |
| `estudemarxismo:audio-rate` | `localStorage` | `src/lib/audio-reader.ts:35` | velocidade de narração (`AUDIO_SPEEDS`, `:19`) |
| `estudemarxismo:audio-voice` | `localStorage` | `src/lib/audio-reader.ts:43` | voz escolhida (string) |
| `estudemarxismo:last-random-slug` | `sessionStorage` | `src/components/islands/RandomConceptButton.tsx:13` | último slug sorteado (evita repetição) |
| `estudemarxismo-db` (v1: stores `progress`, `annotations`) | IndexedDB | `src/lib/study-storage.ts:59-82` | progresso de leitura e anotações/grifos |

---

## 5. Pipeline de estilos

### 5.1 Arquivos e cascata

Não existe `tokens.css`: os **tokens** vivem em `src/styles/global.css`. Ordem de carregamento (`src/styles/global.css:1-8`):

1. `@import "tailwindcss"` (`:1`) — Tailwind v4 (sem `tailwind.config`; configuração por CSS).
2. `@import "./fonts.css"` (`:2`) — `@font-face` self-hosted (Archivo, Source Serif 4, IBM Plex Sans, IBM Plex Mono; `src/styles/fonts.css:1-14`).
3. `@import "./prose.css"` (`:3`) — tipografia de `.reading-prose` (`src/styles/prose.css:9`).
4. `@plugin "@tailwindcss/typography"` (`:4`).
5. `@custom-variant dark (&:where(.dark, .dark *))` e `@custom-variant sepia (&:where(.sepia, .sepia *))` (`:7-8`) — variantes por classe, sem `prefers-color-scheme`.

Todo o CSS é importado por `src/layouts/BaseLayout.astro:12` (`import '../styles/global.css'`). O `global.css` se organiza em: `:root` + temas (`:16-185`), `@theme inline` (`:187-209`), base (`:211-225`, `@layer base` `:628`), tipografia (`:227-291`), `forced-colors` (`:293`), `@layer components` (`:328`), `prefers-reduced-motion` (`:703-718`), View Transitions (`:720-774`), impressão (`:696-700`, `:777-844`).

### 5.2 Tokens e temas (Papel / Arquivo / Sépia)

- Fonte única dos valores: `docs/design-tokens.json` (`"version": "2.3.0"`, `docs/design-tokens.json:3`). A sincronia com o CSS é travada por `tests/unit/design-tokens.test.ts` (`:5-30`: variantes `dark`/`sepia`, ausência de branco puro `#ffffff`, `prefers-reduced-motion`, fontes locais) e `tests/unit/design-tokens-contrast.test.ts`.
- **Tema 1 — Papel (padrão):** `:root` com `--color-bg: #f2f2f0`, `--color-ink`, `--color-accent: #9e1526` e as 6 famílias `--cat-<categoria>-bg/ink/text` (`src/styles/global.css:16-101`).
- **Tema 2 — Arquivo (`.dark`):** bloco `.dark { … }` a partir de `:103` (sobrescreve superfícies, tinta, acento, cores de categoria e as variáveis `--hl-*-bg/swatch` dos grifos, `:130-138`).
- **Tema 3 — Sépia (`.sepia`):** bloco `.sepia { … }` em `:149-185`; `html.sepia { filter: none !important }` em `:145-147` neutraliza o utilitário nativo `.sepia` do Tailwind 4.
- `@theme inline` (`:187-209`) expõe famílias (`--font-display`, `--font-serif`, `--font-sans`, `--font-mono`, `:192-195`) e aliases de superfície/tinta/acento para as classes utilitárias.
- Aplicação do tema no documento: `applyThemeToDocument` alterna as classes `dark`/`sepia` no `<html>`, grava `data-theme` e emite `estude:theme-changed` (`src/lib/theme.ts:158-169`). A hidratação inicial (sem flash) é feita pelo script inline de `BaseLayout.astro:115-224`, que também migra aliases legados (`:124-136`), aplica as preferências de leitura (`:137-151`) e reaplica tudo em `astro:before-swap`/`astro:after-swap` (`:213-222`).

### 5.3 Prosa e tipografia de leitura

`src/styles/prose.css` estiliza o corpo do artigo (`.reading-prose h2/h3`, `strong`, `blockquote`, links, `glossary-trigger`, `footnotes`, `sup[id]`) a partir de `:9`, incluindo o realce do parágrafo narrado (`[data-audio-active="true"]`, `:81`) e os estados do Modo Foco/Lanterna (`:201-238`).

### 5.4 Regras de impressão

| Regra | Evidência |
| :--- | :--- |
| `@page { margin: 2cm }`; corpo em `#f2f2f0`/`#191918` | `src/styles/global.css:777-785` |
| Esconde `header[data-site-header]`, `footer`, `nav`, `aside`, `.no-print`, `.heading-anchor` | `src/styles/global.css:787-794` |
| `main`, `article`, `.reading-prose` ocupam 100% sem margem/padding; prosa em `12pt`/`1.6` | `src/styles/global.css:796-807` |
| `orphans`/`widows: 4` em `p`/`li` | `src/styles/global.css:809-813` |
| `break-inside: avoid` em título+1º parágrafo (`.print-heading-group`), títulos, `blockquote`, `.provenance-block`, `figure` | `src/styles/global.css:815-838` |
| URL visível após links externos: `a[href^="http"]::after { content: " (" attr(href) ")" }` | `src/styles/global.css:840-843` |
| `glossary-trigger` oculto e `glossary-term` sem borda na impressão | `src/styles/prose.css:155-163` |
| `[data-tooltip]::after` oculto | `src/styles/global.css:696-700` |
| Agrupamento dinâmico `h2/h3 + 1º parágrafo` em `.print-heading-group` no `beforeprint` e desfeito no `afterprint` (Firefox) | `src/components/islands/ReadingActions.tsx:73-110` |
| Utilitários `print:` / `no-print` no markup (ex.: página de estudo) | `src/pages/estudo/[...slug].astro:175-180` |

---

## 6. Fluxo editorial

### 6.1 Tipos de conteúdo e onde vivem

| Tipo | Pasta | Formato | Loader | Schema | Evidência |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Texto clássico | `src/content/textos/pt-br/<slug>.mdx` | MDX | `**/*.mdx` | `textoSchema` | `src/content.config.ts:13-20` |
| Análise / guia / dossiê / biografia / ensaio | `src/content/analises/pt-br/<slug>.mdx` | MDX | `**/*.mdx` | `analiseSchema` | `src/content.config.ts:40-47`; rótulos por `tipo` em `src/lib/content-store.ts:162-167` |
| Verbete do glossário | `src/content/glossario/pt-br/<slug>.md` ou `.mdx` | MD/MDX | `**/*.{md,mdx}` | `glossarioSchema` | `src/content.config.ts:31-38` |
| Trilha de estudo | `src/content/trilhas/pt-br/<slug>.json` | JSON | `**/*.json` | `trilhaSchema` | `src/content.config.ts:22-29` |
| Marco da Linha do Tempo | `src/content/timeline/pt-br/<slug>.json` | JSON | `**/*.json` | `timelineSchema` | `src/content.config.ts:49-56` |

O `id` de cada entry é o caminho relativo sem idioma (`normalizeContentSlug`, usado em `src/content.config.ts:17,26,35,44,53`). O passo a passo de campos, exemplos e regras de slug está em [`GUIA_ESCRITORES_E_EDITORES.md`](./GUIA_ESCRITORES_E_EDITORES.md) §3 (`:55-219`) — aqui fica só o que o código faz.

### 6.2 Criar um texto clássico (MDX)

1. Crie `src/content/textos/pt-br/<slug>.mdx`. O frontmatter é validado por `textoSchema` no build (`src/content.config.ts:13-20`; falha de Zod derruba `astro check`, `build` e `npm test`).
2. Campos consumidos diretamente pelo código: `status` (só `publicado` entra no bundle, `src/lib/content-store.ts:63-65`), `titulo`/`titulo_curto`, `resumo`, `autor`/`autor_slug`/`autores`, `ano`, `tempo_leitura_min`, `nivel_leitura`, `categoria_principal`, `idioma`, `licenca`, `fonte_nome`/`fonte_url`, `tradutores`, `transcritores_mia`, `revisao_direitos_autorais`; vínculos `pre_requisitos`, `proximo_topico`, `conceitos_chave`, `relacionados`, `etapas` (via trilhas); opcionais `audio_url`/`audio_narrador`/`audio_duracao`, `diagramas`, `video`, `recursos_externos` — ver uso em `src/pages/estudo/[...slug].astro:54-57,151-167`, `src/lib/content-graph.ts:136`, `src/lib/timeline-milestones.ts:201-239`.
3. Recursos dentro do MDX: `<TextoParalelo>` (`src/components/mdx/TextoParalelo.astro:1-12`), `<NotaRef n>`/`<NotaItem n>` (`src/components/mdx/NotaRef.astro:9-11`, `src/components/mdx/NotaItem.astro:9-12`), imagens via `<ContentImage>` (`src/components/mdx/ContentImage.astro:1-12`, contrato em [`ARQUITETURA_IMAGENS.md`](./ARQUITETURA_IMAGENS.md)). Os `h2`/`h3` são renderizados por `HeadingH2`/`HeadingH3` (passados em `src/pages/estudo/[...slug].astro:171`).

### 6.3 Verbete, análise e trilha

- **Verbete:** arquivo `.md`/`.mdx` em `src/content/glossario/pt-br/` (`src/content.config.ts:31-38`). Entra no grafo como nó `glossario` com href `/glossario/#<slug>` (`src/lib/content-graph.ts:254-255`).
- **Análise:** arquivo `.mdx` em `src/content/analises/pt-br/` (`src/content.config.ts:40-47`); tipos `guia`/`dossie`/`biografia`/`ensaio` (`src/lib/content-store.ts:162-167`); rota `/analises/<slug>/` (`src/lib/content-graph.ts:252-253`).
- **Trilha:** JSON em `src/content/trilhas/pt-br/` com `etapas` (`ordem`, `ref`, `titulo` etc.), `perfil`, `tempo_total_min` (`src/content.config.ts:22-29`; uso em `src/pages/estudo/[...slug].astro:35-50`). As etapas viram arestas `etapa_trilha` no grafo (`src/lib/content-graph.ts:40-45`) e alimentam `TrackProgressBar`/`TrackStepQuiz` (`src/pages/trilhas/[slug]/index.astro:157,235`).

### 6.4 Marco da Linha do Tempo e `destacar_na_timeline` / `timeline_meta`

- **Marco explícito:** JSON em `src/content/timeline/pt-br/<slug>.json` (`trilha_temporal`: `teorico` | `historico`; `explorador_isotype?`; ver [`GUIA_ESCRITORES_E_EDITORES.md`](./GUIA_ESCRITORES_E_EDITORES.md):216-219 e `src/lib/timeline-milestones.ts:118-176`). Ele também é nó do grafo (`timeline`), com href `/linha-do-tempo/#<slug>` (`src/lib/content-graph.ts:258-259`).
- **Marco derivado (feature #28):** em um texto (`textos/**/*.mdx`), declare `destacar_na_timeline: true`; opcionalmente `timeline_meta` com `titulo_curto`, `local_publicacao`, `conceito_destaque`, `impacto`, `explorador_isotype` — objeto **estrito**; `timeline_meta` sem a flag é erro de build (`docs/specs/destacar-na-timeline.md:50-76`, schema do `shared` 1.5.0). O site o projeta em `buildTimelineMilestones` com precedência `timeline_meta` → campo do texto → default (`src/lib/timeline-milestones.ts:181-183,201-239`) e deduplica contra `relacionados` dos marcos explícitos (`:90-100,266-274`). `slug`, ano, categoria e CTA do derivado **não** vêm de `timeline_meta` (`:182-183,203,236`).
- **Ordem e filtros:** `sortMilestonesChronologically` (ano ↑ → teórico antes de histórico → título pt-BR, `src/lib/timeline.ts:154`) e `filterMilestonesByCategory` (`:173`).

### 6.5 Publicação pelo CMS

O CMS (`central.estudemarxismo.com.br`) serializa o rascunho e abre/atualiza um Pull Request via GitHub App no repositório `site` (`../AGENTS.md:23`; detalhes operacionais em [`GUIA_ESCRITORES_E_EDITORES.md`](./GUIA_ESCRITORES_E_EDITORES.md):257-293 e [`GUIA_WEBMASTER.md`](./GUIA_WEBMASTER.md):64-78):

1. O painel força `status: "publicado"` no frontmatter ao publicar (`GUIA_ESCRITORES_E_EDITORES.md:264`).
2. Roda o gate de integridade do grafo + `astro check` antes de enviar; cria a branch `editorial/<tipo>-<slug>` e o PR (`:285-288`).
3. O merge é manual; PR só de conteúdo cai no fast-path do CI (validação de schema + build, `ci.yml:36-45,86,171-203`), PR com código roda a suíte completa (`ci.yml:209-373`).
4. Após o merge: CI na `main` → `deploy.yml` (`workflow_run`) → Cloudflare Workers.

---

## 7. Testes e CI

### 7.1 Vitest (unitários e componentes)

- Configuração: `getViteConfig` + `jsdom`, `globals: true`, `setupFiles: ['./tests/setup.ts']`, include `tests/unit/**/*.test.{ts,tsx}` (`vitest.config.ts:9-16`); setup importa `@testing-library/jest-dom/vitest` (`tests/setup.ts:1`).
- 44 arquivos `tests/unit/*.test.{ts,tsx}`. Grupos principais: conteúdo/grafo (`content-graph`, `content-repository-integrity`, `content-schemas`, `timeline-milestones`, `copyright-frontmatter`, `author-ref-parity`, `catalog-parity`, `category-meta-data`), dados locais (`study-storage`, `study-guards`, `study-tracks-and-graph`, `reading`, `reading-prefs`, `last-section`, `theme`, `theme-default-papel`), busca (`search`, `pagefind-filters`), rotas/links (`href-allowlist`, `navigation-links`, `structure-link-rel`), infra (`infra-config`, `csp-pagefind-contract`, `service-worker-audio`, `service-worker-maintenance`, `maintenance-gate`, `app-version`), design (`design-tokens`, `design-tokens-contrast`, `footer-spacing`), componentes (`atlas-accordion`, `focus-mode`, `popovers`, `header`, `reading-components`, `isotype-and-media`, `audio-pwa-rss`, `search`, `timeline`, `study-storage`, `study-tracks-and-graph`).

### 7.2 Playwright + axe (E2E e acessibilidade)

- `testDir: './tests/e2e'`, `fullyParallel`, 1 projeto (`chromium`/Desktop Chrome), `retries: 2` em CI, `reporter: 'list'`; baseURL `http://127.0.0.1:4322` servida por `node scripts/serve-dist.mjs` (ou `PLAYWRIGHT_BASE_URL` externo) (`playwright.config.ts:5-30`).
- `scripts/serve-dist.mjs` serve `dist/` reproduzindo o `_headers` do Cloudflare (CSP inclusa) e sobrepõe `tests/fixtures/public/` (`scripts/serve-dist.mjs:7-25`).
- 21 specs em `tests/e2e/`. Acessibilidade: `@axe-core/playwright` com `new AxeBuilder({ page }).analyze()` (ex.: `tests/e2e/home.spec.ts:2-6`, `tests/e2e/content-collections.spec.ts:2-6`), com asserção de 0 violações nos 3 temas (`tests/e2e/privacy-and-wcag-audit.spec.ts`, `tests/e2e/theme-tokens.spec.ts`).
- Cobertura de UI/fluxo: `home`, `reading`, `focus-mode`, `popovers`, `search-pagefind`, `search-csp`, `study-local-first`, `tracks-and-graph`, `timeline` (inclui o marco derivado do #28, `:186-260`), `content-collections`, `pilot-content-and-institutional`, `audio-pwa-rss`, `pwa-audio-offline`, `back-to-top`, `media-and-isotype`, `transitions-and-responsive`, `seo-and-i18n`, `manutencao-redirect`, `privacy-and-wcag-audit`, `theme-tokens`, `smoke`.

### 7.3 Lighthouse CI

`lighthouserc.json` (`:1-68`): sobe `node scripts/serve-dist.mjs` (`:4-5`), testa 4 URLs (`/`, `/estudo/o-capital-a-mercadoria/`, `/analises/`, `/glossario/`, `:6-11`), `numberOfRuns: 3` (mediana, `:12`), `formFactor: mobile`, throttling simulado (`:13-17`).

| URL | Performance | Acessibilidade | LCP (ms) | CLS | TBT (ms) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/` | ≥ 0.75 | ≥ 0.98 | ≤ 5500 | ≤ 0.2 | ≤ 200 |
| `/estudo/o-capital-a-mercadoria/` | ≥ 0.65 | ≥ 0.98 | ≤ 7000 | ≤ 0.2 | ≤ 200 |
| `/analises/` | ≥ 0.75 | ≥ 0.98 | ≤ 5000 | ≤ 0.2 | ≤ 200 |
| `/glossario/` | ≥ 0.75 | ≥ 0.98 | ≤ 5500 | ≤ 0.2 | ≤ 200 |

Evidência dos limites: `lighthouserc.json:19-62`.

### 7.4 Workflows

| Workflow | Gatilho | Jobs / etapas | Evidência |
| :--- | :--- | :--- | :--- |
| `ci.yml` — CI Qualidade, Segurança e Testes | `push` e `pull_request` em `main` | `scope` (decide suíte integral, fast-path content-only ou dedup squash) → `content`, `quality`, `e2e` (2 shards), `lighthouse`, `smoke` | `.github/workflows/ci.yml:3-7,54-412` |
| `security.yml` — Gitleaks · Semgrep · Trivy | `push` e `pull_request` em `main` | `gitleaks` (diff no PR, histórico na main), `semgrep` (`p/default`, `p/secrets`, `p/owasp-top-ten`, `p/javascript`; falha em ERROR), `trivy-fs` (`vuln,secret,misconfig`, falha CRITICAL/HIGH + SBOM + guard fail-closed) | `.github/workflows/security.yml:35-231` |
| `deploy.yml` — Deploy Cloudflare Workers | `workflow_run` do CI (branch `main`, `conclusion == 'success'`) ou `workflow_dispatch`; guard `vars.ENABLE_CLOUDFLARE_DEPLOY == 'true'` | `buildmeta` → `npm run build` com `PUBLIC_*` → `wrangler@4.174.0 deploy` | `.github/workflows/deploy.yml:3-8,21,44-67` |
| `preview.yml` — Preview por PR | `pull_request` (`opened`, `synchronize`, `reopened`) em `main`; só PRs do próprio repo (anti-fork) | build → `wrangler versions upload` → extrai URL → comenta no PR | `.github/workflows/preview.yml:3-6,22,44-95` |
| `cut-release.yml` — Tag anotada + Release | apenas `workflow_dispatch` (`bump` minor/patch ou `version` exata) | calcula versão → guard de tag existente → `scripts/gen-release-notes.sh` → `git tag -a` → `gh release create` | `.github/workflows/cut-release.yml:25-40,71-116,129-178` |

Detalhes do `ci.yml`:

- **`scope`** (`:54-160`): no PR, classifica os arquivos; se todos estiverem em `src/content/**` ou `public/media/**`, ativa `content_only` (`:86-112`). Na `main`, tenta dedup por igualdade de árvore com o head do PR e CI verde no SHA (`:113-155`). Fail-safe: qualquer erro ⇒ `full=true` (`:79-82`).
- **`content`** (`:171-203`): `astro check` (só no PR) + `npm run build` — o schema Zod é o gate.
- **`quality`** (`:209-290`): guard `check-shared-pin.mjs` (`:236`), guard de instância única de zod (`:238-275`), `npm audit --audit-level=high` (`:278`), `npm audit signatures` (`:281`), `npm run lint` (`:284`), `npx astro check` (`:287`), `npm test` (`:290`).
- **`e2e`** (`:297-333`): matriz `shard: [1, 2]` (`:303-306`), build próprio, `npm run test:e2e -- --shard=N/2` (`:333`).
- **`lighthouse`** (`:345-373`): `npx --yes @lhci/cli@0.15.x autorun` (`:373`). O comentário `:336-343` registra por que `numberOfRuns` ficou em 3.
- **`smoke`** (`:380-412`): `npx playwright test tests/e2e/smoke.spec.ts` no dedup squash sem conteúdo.

### 7.5 Gates e verificações locais

| Gate | Comando | Evidência |
| :--- | :--- | :--- |
| Lint (ESLint 10 + Astro + jsx-a11y) | `npm run lint` (`eslint .`; `docs/**` está em `ignores`) | `package.json:16`, `eslint.config.mjs:8-19` |
| Type-check | `npm run check` (`astro check`) | `package.json:15`, `.github/workflows/ci.yml:287` |
| Unitários | `npm test` (`vitest run`) | `package.json:17`, `.github/workflows/ci.yml:290` |
| Build + índice | `npm run build` | `package.json:13`, `.github/workflows/ci.yml:203` |
| E2E + axe | `npm run test:e2e` | `package.json:19`, `.github/workflows/ci.yml:333` |
| Pré-commit (Husky) | `gitleaks protect --staged` (se instalado) + `npm run lint && npx astro check && npm test` | `.husky/pre-commit:1-24`, `package.json:20` |
| Pin do `shared` | `node scripts/check-shared-pin.mjs` | `scripts/check-shared-pin.mjs:1-23`, `.github/workflows/ci.yml:236` |

Observação: um PR que toca `README.md`/`docs/**` (fora de `src/content/**` e `public/media/**`) **não** é content-only para o `scope`; logo o CI roda a suíte completa (`quality`, `e2e` em 2 shards, `lighthouse`) + `security.yml`.

---

## 8. Deploy e operação

O runbook completo (pipeline, kill-switch, secrets, rollback, previews, PWA, troubleshooting) é [`docs/DEPLOY.md`](./DEPLOY.md). Aqui ficam os pontos que o código fixa.

- **Alvo:** Cloudflare Workers com Static Assets a partir de `./dist` (`wrangler.jsonc:1-10`; `not_found_handling: "404-page"`, `html_handling: "auto-trailing-slash"`).
- **Deploy de produção:** `deploy.yml` roda após o CI verde na `main` (`:5-8`), exige `vars.ENABLE_CLOUDFLARE_DEPLOY == 'true'` (`:21`), calcula `sha`/`built_at`/`version` (`:44-53`) e faz `npm run build` com `PUBLIC_CF_WEB_ANALYTICS_TOKEN`, `PUBLIC_APP_VERSION`, `PUBLIC_COMMIT_SHA`, `PUBLIC_BUILT_AT` (`:55-61`), depois `npx --yes wrangler@4.174.0 deploy` (`:63-67`). Esses três `PUBLIC_*` são lidos por `src/lib/app-version.ts:1-51` e exibidos no rodapé (`src/components/SiteFooter.astro:4`).
- **Preview por PR:** `preview.yml` publica uma *version* (`wrangler versions upload`, `:49-56`) e comenta a URL no PR (`:58-95`); só roda em PR de branch do próprio repositório (`:22`). Classificação de segurança e regras editoriais: [`docs/DEPLOY.md`](./DEPLOY.md):142-258.
- **Kill-switch e deploy manual:** `workflow_dispatch` + `vars.ENABLE_CLOUDFLARE_DEPLOY` (`deploy.yml:4,21`); procedimento em [`DEPLOY.md`](./DEPLOY.md):46-71.
- **Rollback:** `wrangler rollback` (pin `4.174.0`) ou dashboard Cloudflare — [`DEPLOY.md`](./DEPLOY.md):117-138.
- **Variáveis e segredos:** `.env.example:1-32` (só `PUBLIC_CF_WEB_ANALYTICS_TOKEN` é configurável; `PUBLIC_APP_VERSION`/`PUBLIC_COMMIT_SHA`/`PUBLIC_BUILT_AT` são derivados no workflow, `:16-21`; `NODE_AUTH_TOKEN` só para `npm ci`, `:23-28`; `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` são secrets dos workflows, `:30-32`). Secrets/variables do repositório: [`DEPLOY.md`](./DEPLOY.md):73-116.
- **Modo manutenção:** `/manutencao/` é página estática que consulta `GET https://central.estudemarxismo.com.br/api/maintenance/state` e só redireciona para `/` com `enabled === false` (fail-open) — `src/lib/maintenance-gate.ts:33-135`, `src/pages/manutencao.astro:61-70`. A rota é `no-store` em `public/_headers:27-31` e nunca é cacheada pelo Service Worker (`public/sw.js:6-7`); está fora do sitemap (`astro.config.mjs:31`) e do `robots.txt` (`src/pages/robots.txt.ts:8-9`). Regra permanente para rotas sensíveis a estado: [`DEPLOY.md`](./DEPLOY.md):390-450.
- **PWA/offline:** `public/sw.js` (cache-first para assets imutáveis, stale-while-revalidate para HTML, fallback `/offline/`, cache de áudio com orçamento de 10 arquivos/50 MB — `:10-27`), registrado por `BaseLayout.astro:233-249`; manifesto em `public/manifest.webmanifest` (atalhos `/trilhas/`, `/mapa-do-conhecimento/`, `/glossario/`).
- **Headers de segurança:** `public/_headers:1-7` (CSP com `'wasm-unsafe-eval'` para o Pagefind, HSTS, `X-Frame-Options: DENY`, `Permissions-Policy`, `Referrer-Policy`) e regras de cache por prefixo (`:9-40`). O harness de testes reproduz esses headers (`scripts/serve-dist.mjs:20-25`).
- **Release:** `cut-release.yml` (`workflow_dispatch`) cria a tag anotada `vX.Y.Z` e a Release com notas geradas por `scripts/gen-release-notes.sh` a partir dos commits reais (`cut-release.yml:129-178`). A versão do produto vive em `package.json:3` (hoje `0.6.0`) e é bumpada por release, não por commit (`../AGENTS.md:109`).

---

## 9. Índice remissivo — "onde está X"

| Pergunta | Onde | Evidência |
| :--- | :--- | :--- |
| Como as coleções de conteúdo são declaradas | `src/content.config.ts` | `:13-64` |
| Onde ficam os schemas Zod (fonte única) | `@estudemarxismo/shared/content`, reexportado em `src/lib/content-schemas.ts` | `src/lib/content-schemas.ts:34`, `package.json:26` |
| Como o grafo é montado | `buildKnowledgeGraph` | `src/lib/content-graph.ts:616-652` |
| Quem valida a integridade do grafo (e derruba o build) | `validateGraphIntegrity` / `assertValidKnowledgeGraph` | `src/lib/content-graph.ts:589-601,678-696` |
| Como um nó vira link (`href`) | `resolveNodeHref` | `src/lib/content-graph.ts:248-261` |
| Como os backlinks são calculados | `buildKnowledgeGraph` + `getBacklinksForSlug` | `src/lib/content-graph.ts:619-664` |
| Onde os públicos "publicado" são filtrados | `loadAndValidateContent` | `src/lib/content-store.ts:63-81` |
| Como o bundle de conteúdo é memoizado | `getContentBundle` | `src/lib/content-store.ts:103-109` |
| Como um tema é aplicado | `applyThemeToDocument` + script anti-FOUC | `src/lib/theme.ts:158-169`, `src/layouts/BaseLayout.astro:115-224` |
| Qual é o tema padrão | `resolveInitialTheme` (sempre `papel`) | `src/lib/theme.ts:93-119` |
| Onde estão os tokens de cor/tema | `:root`, `.dark`, `.sepia`, `@theme inline` em `global.css` | `src/styles/global.css:16-209` |
| Onde está o valor canônico dos tokens | `docs/design-tokens.json` v2.3.0 | `docs/design-tokens.json:3` |
| Como o CSS do Tailwind v4 é ligado | `@import "tailwindcss"` + `@tailwindcss/vite` | `src/styles/global.css:1-8`, `astro.config.mjs:34-36` |
| Regras de impressão | `@media print` em `global.css`/`prose.css` + `beforeprint` em `ReadingActions` | `src/styles/global.css:696-700,777-844`, `src/styles/prose.css:155-163`, `src/components/islands/ReadingActions.tsx:73-110` |
| Onde vive o estado de leitura (progresso, anotações) | `createStudyStorage`/`studyStorage` (IndexedDB → localStorage → memória) | `src/lib/study-storage.ts:575-1247` |
| Quais chaves o site grava no navegador | `KNOWN_STORAGE_KEYS` + chaves de tema/leitura/quiz/áudio | `src/lib/study-storage.ts:171-199`, §4.4 |
| Quem avisa as ilhas que os dados locais mudaram | evento `estude:study-data-changed` | `src/lib/study-storage.ts:118,410-414` |
| Como o backup JSON é validado | `parseStudyBackup` | `src/lib/study-guards.ts:478` |
| Como a narração por voz funciona | `audio-reader.ts` + `AudioReaderPlayer` | `src/lib/audio-reader.ts:19-396`, `src/components/islands/AudioReaderPlayer.tsx:36-72` |
| Como a busca é carregada sob demanda | `loadSearchEngine` | `src/lib/search.ts:600-629` |
| Como os filtros da busca viram filtros Pagefind | `buildPagefindFilters` | `src/lib/search.ts:303-312` |
| De onde vem o índice quando não há Pagefind | `/api/search-fallback.json` | `src/pages/api/search-fallback.json.ts:23`, `src/lib/search.ts:609-625` |
| Como o índice Pagefind é gerado e podado | `package.json` script `build` + `scripts/prune-pagefind-ui.mjs` | `package.json:13`, `scripts/prune-pagefind-ui.mjs:1-25` |
| Como a Linha do Tempo é montada (explícitos + derivados) | `buildTimelineMilestones` | `src/lib/timeline-milestones.ts:258-277`, `src/pages/linha-do-tempo/index.astro:11-16` |
| Onde está a regra de dedupe do marco derivado | `collectExplicitLinkedTextSlugs` + filtro | `src/lib/timeline-milestones.ts:90-100,266-274` |
| Onde estão `destacar_na_timeline` e `timeline_meta` documentados | spec do #28 | `docs/specs/destacar-na-timeline.md:22-77` |
| Como o globo/grafo é desenhado | `graph-layout.ts` + `GlobalKnowledgeGraph` | `src/lib/graph-layout.ts:464-1463`, `src/components/islands/GlobalKnowledgeGraph.tsx:55-168` |
| Como o grafo local do artigo é extraído | `extractLocalSubgraph` | `src/lib/graph-layout.ts:655`, `src/pages/estudo/[...slug].astro:33` |
| Quais são as rotas internas válidas | `STATIC_ROUTES`/`DYNAMIC_ROUTE_PREFIXES` | `src/lib/site-routes.ts:35-68` |
| Quais hrefs são permitidos | `classifyHref`/`isAllowedHref` | `src/lib/site-routes.ts:141-192` |
| Como o cabeçalho/rodapé/FAQ são definidos | `src/data/navigation.ts`, `footer.ts`, `faq.ts` (gerados pelo CMS) | `src/data/navigation.ts:1-8`, `src/data/footer.ts:1-9`, `src/data/faq.ts:1-10` |
| Como as 6 seções e categorias são definidas | `src/data/sections.ts` + `src/data/category-meta.ts` → `CATEGORY_META` | `src/data/category-meta.ts:1-11`, `src/lib/catalog.ts:23,123` |
| Onde ficam os JSON-LD/SEO | `src/lib/seo.ts` + `BaseLayout.astro` | `src/lib/seo.ts:18-325`, `src/layouts/BaseLayout.astro:68-70` |
| Como o RSS é gerado | `src/pages/rss.xml.ts` + `src/lib/rss.ts` | `src/pages/rss.xml.ts:25-40` (`GET` em `:25`, chamada de `buildRssFeedXml` em `:77`), `src/lib/rss.ts:109` |
| Como a versão aparece no rodapé | `getAppVersion` (build-time) | `src/lib/app-version.ts:106`, `src/components/SiteFooter.astro:4` |
| Como o modo manutenção decide redirecionar | `decideRedirect` / `fetchMaintenanceDecision` | `src/lib/maintenance-gate.ts:83-135` |
| Quais headers HTTP o site envia | `public/_headers` | `public/_headers:1-40` |
| O que o Service Worker cacheia | `public/sw.js` | `public/sw.js:1-27` |
| Como rodar cada suíte | `package.json` scripts + configs | `package.json:11-21`, `vitest.config.ts:9-16`, `playwright.config.ts:5-30`, `lighthouserc.json:1-68` |
| Quais jobs o CI roda e quando | `.github/workflows/ci.yml` | `.github/workflows/ci.yml:54-412` |
| Como o deploy é disparado | `.github/workflows/deploy.yml` | `.github/workflows/deploy.yml:3-8,21,55-67` |
| Como pedir rollback | `docs/DEPLOY.md` §4 | `docs/DEPLOY.md:117-138` |
| Como o release é cortado | `.github/workflows/cut-release.yml` | `.github/workflows/cut-release.yml:25-40,71-178` |
| Como o CMS publica | `GUIA_ESCRITORES_E_EDITORES.md` §5 + `AGENTS.md` | `docs/GUIA_ESCRITORES_E_EDITORES.md:257-293`, `AGENTS.md:23` |

---

## 10. Manutenção deste documento

- Alterou `src/lib/`, `src/components/islands/`, `src/content.config.ts`, `src/styles/global.css` ou um workflow? Atualize a seção correspondente **no mesmo PR** e revise os `path:line` citados (números de linha envelhecem rápido).
- Contratos travados por teste que este documento referencia: `tests/unit/catalog-parity.test.ts`, `tests/unit/design-tokens.test.ts`, `tests/unit/theme-default-papel.test.ts`, `tests/unit/content-repository-integrity.test.ts`, `tests/unit/timeline-milestones.test.ts`.
- Este documento é **documentação técnica do código**; política de versões, direitos autorais, deploy detalhado e guias editoriais continuam nos documentos irmãos listados no topo.
