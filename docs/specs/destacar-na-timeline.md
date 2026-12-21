---
feature: destacar-na-timeline
status: implementado
area: frontend
risco_provisorio: alto
risco_efetivo: alto
triagem:
  auth: false
  pii_menor: false
  contrato_cross_repo: true
  dinheiro: false
  migracao_destrutiva: false
contrato: 1.5.0
adr: []
issue: "#28"
branch: feat/issue-28-destacar-na-timeline
data: 20/12/2026
---

# Spec — destacar-na-timeline (Linha do Tempo alimentada pelo frontmatter dos textos)

## 1. Objetivo e escopo

- **Problema / motivação:** a trilha **Marcos Teóricos** da Linha do Tempo só é alimentada por arquivos explícitos `src/content/timeline/pt-br/*.json` (12 hoje; `src/content.config.ts:49-56`), mantidos em paralelo ao texto MDX que os originou. Um texto publicado em `src/content/textos/pt-br/*.mdx` não vira marco automático: é preciso duplicar ano, título, resumo, categoria, conceitos e relacionados num `.json` à parte (`src/content/timeline/pt-br/1867-o-capital-livro-1.json:1-40`, que referencia o texto `o-capital-a-mercadoria` em `relacionados`). O `textoSchema` consumido pelo site (`src/lib/content-schemas.ts:17` → `estudemarxismo/schemas: src/content-schemas.ts:248-273`) não tem nenhum campo de destaque na timeline.
- **Objetivo:** permitir que um texto publicado se torne marco automático da trilha `teorico` com `destacar_na_timeline: true` no frontmatter, com metadados opcionais de curadoria (`timeline_meta`) e **o marco explícito sempre vence** quando já existir um `.json` ligado ao mesmo texto — sem `.json` duplicado, sem colisão de slugs e sem alterar a integridade do Grafo de Conhecimento.
- **Dentro do escopo:**
  - `estudemarxismo/schemas`: campos **opcionais retrocompatíveis** em `textoSchema` — `destacar_na_timeline: z.boolean().default(false)` e `timeline_meta` (objeto estrito com `titulo_curto`, `local_publicacao`, `conceito_destaque`, `impacto`, `explorador_isotype`), exportados como `timelineMetaSchema`/`TimelineMeta`; bump **minor 1.4.0 → 1.5.0**, `CHANGELOG.md`, `RELEASES.md`, tag anotada `v1.5.0` no SHA aprovado da `main` (ADR-0018).
  - `estudemarxismo/site`: pin exato `1.5.0` no `package.json`; módulo puro de agregação `src/lib/timeline-milestones.ts` (mesclagem explícitos + derivados, dedupe, mapeamento de campos); uso em `src/pages/linha-do-tempo/index.astro`; testes unitários (Vitest) e E2E (Playwright); 2 textos-MDX de piloto com a flag aprovados pelo PO (§9 D1).
  - `estudemarxismo/cms`: **somente** o bump do pin `1.4.0 → 1.5.0` em `apps/api/package.json` e `apps/web/package.json` (paridade exigida pelo `scripts/check-shared-pin.mjs`); nenhuma mudança de código ou de UI.
- **Fora de escopo:**
  - `analises`, `glossario` e `trilhas` como fonte de marcos (a Issue fala em "opcionalmente análises/guias" — fica para spec futura, §9 D4).
  - Formulário no CMS para editar `destacar_na_timeline`/`timeline_meta` (o CMS continua publicando o payload que recebe; texto com a flag é autorado via PR de conteúdo/MDX até um card de CMS, §9 D3).
  - Novos campos de vínculo em `timeline_meta` (ex.: `href`, `slug`, `ano`, `categoria`, `relacionados`, `trilha_temporal`) — proibidos por desenho (§5, T/E).
  - Mudar o comportamento dos marcos explícitos, a ordenação, os filtros, a sincronia dialética, o deep-link ou o componente `DialecticalTimeline`.
  - Transformar marcos derivados em **nós/arestas** do Grafo de Conhecimento (o texto já é nó; §3.1 R8).
  - Novas envs, segredos, rotas, chamadas de rede ou dados do leitor.
- **Usuários / papéis afetados:** leitor do portal (`/linha-do-tempo/`); quem edita conteúdo (`escritor`/`revisor` no CMS e/ou PR no `site`); `webmaster` (pub)+ PO do ecossistema (release do `shared`). Nenhuma área autenticada é exposta.

## 2. Contratos (entrada, saída, erros)

### 2.1 Entrada

| Origem | Contrato (tipo/schema) | Validação na fronteira | Autorização |
| :--- | :--- | :--- | :--- |
| Frontmatter MDX `src/content/textos/**/*.mdx` — campos novos `destacar_na_timeline?, timeline_meta?` | `textoSchema` (`@estudemarxismo/shared/content` 1.5.0, definido em `estudemarxismo/schemas: src/content-schemas.ts:248-273`); `timeline_meta` = `timelineMetaSchema` | Collection `textos` com schema Zod (`src/content.config.ts:13-20`); falha de Zod derruba `astro check`/`build`/`npm test` | Conteúdo público do portal; escrita só por PR revisado ou publish do CMS |
| Frontmatter MDX — demais campos | `textoSchema` (inalterado) | idem | idem |
| JSON explícitos `src/content/timeline/**/*.json` | `timelineSchema` (inalterado) | Collection `timeline` (`src/content.config.ts:49-56`) | idem |
| `#<slug>` na URL de `/linha-do-tempo/` (deep-link) | string de hash confrontada com `milestones[].slug` (`src/lib/timeline.ts:113-130`) | match exato; sem match ⇒ cai no marco padrão `1867-o-capital-livro-1` (`src/lib/timeline.ts:51`) | pública |

**Contrato proposto no `@estudemarxismo/shared` (aditivo, minor 1.5.0):**

```ts
// estudemarxismo/schemas: src/content-schemas.ts — export novo `timelineMetaSchema` (+ `TimelineMeta`)
const timelineMetaSchema = z
  .object({
    titulo_curto: z.string().min(2).optional(),
    local_publicacao: z.string().min(2).optional(),
    conceito_destaque: z.string().min(2).optional(),
    impacto: z.string().min(2).optional(),
    explorador_isotype: timelineIsotypeSchema.optional(),
  })
  .strict();

// em textoSchema (após `recursos_externos`, antes de `...provenanceFields`):
destacar_na_timeline: z.boolean().default(false),
timeline_meta: timelineMetaSchema.optional(),
```

Regras do schema (todas testáveis no repo `schemas`):

- **Aditivo puro:** nenhum campo existente muda de tipo, obrigatoriedade ou default; `SITE_CONTENT_SCHEMAS` e `SITE_CONTENT_FORMAT` mantêm as mesmas 5 chaves (`estudemarxismo/schemas: src/content-schemas.ts:492-508`; trava em `estudemarxismo/schemas: tests/content-schemas.test.ts:32`).
- **`timeline_meta` é estrito (`.strict()`)** — chave desconhecida (inclusive `href`, `slug`, `ano`, `categoria`, `relacionados`, `trilha_temporal` ou erro de digitação como `titulo_corto`) é **erro de build**, não é descartada em silêncio.
- **`timeline_meta` exige a flag:** `timeline_meta` preenchido com `destacar_na_timeline !== true` ⇒ issue de refinamento em `path: ['timeline_meta']` ("timeline_meta exige destacar_na_timeline: true"). Implementar em refinamento próprio do `textoSchema` (encadeado ao `refineProvenance` existente, que é compartilhado por `trilhaSchema`/`glossarioSchema`/`analiseSchema` — `estudemarxismo/schemas: src/content-schemas.ts:165-214, 319-332, 349-350, 377-389`).
- **`textoSchema` raiz continua NÃO-estrito** (Zod *strip*): o publish do CMS depende de o Zod **descartar** campos não declarados (ex.: `copyrightReviewed*`, `estudemarxismo/cms: apps/api/tests/serializer.test.ts:1-15, 57-69`). Endurecer a raiz quebraria o publish — proibido nesta feature.
- **Ordem de declaração:** `timelineIsotypeSchema` hoje está **depois** de `textoSchema` (`estudemarxismo/schemas: src/content-schemas.ts:449-453` vs `:248`); mover o bloco ISOTYPE (ou o `textoSchema`) para que `timelineMetaSchema` seja declarado antes de `textoSchema`. Movimentação pura, sem mudar export/assinatura.
- **`explorador_isotype`** reusa `timelineIsotypeSchema` sem alteração (união discriminada `workday`/`polarity`/`sequence`, `estudemarxismo/schemas: src/content-schemas.ts:393-455`), incluindo o refinamento `horas_necessarias < total_horas` (`:476-488`); validar o objeto aninhado também com o refinamento do `timelineSchema` quando aplicável (o `workday` precisa da checagem de horas).

### 2.2 Saída

| Saída | Contrato | Campos-chave | Observações |
| :--- | :--- | :--- | :--- |
| `/linha-do-tempo/` (HTML estático) | `TimelineMilestoneItem[]` (`src/lib/timeline.ts:18-42`) passado como prop à ilha `DialecticalTimeline` (`src/pages/linha-do-tempo/index.astro:149`) | marcos explícitos + marcos derivados (mapa §3.1 R5) | Ordenação por `sortMilestonesChronologically` (`src/lib/timeline.ts:69-77`); `<noscript>` lista todos os marcos (`index.astro:151-172`) |
| Marco derivado | `TimelineMilestoneItem` com `track: 'teorico'`, `slug` = `id` do texto, `primaryCta` = `/estudo/<slug>/` | `title`, `shortTitle`, `subtitle`, `summary`, `publicationPlace`, `highlightConcept`, `impact`, `concepts`, `relatedWorks`, `isotype` | Nunca vem de `timeline_meta` para `slug`/`href`/`categoria` — só de campos tipados (`resolveNodeHref` em `src/lib/content-graph.ts:105-118`) |
| `ContentBundle` / Grafo | **inalterados** (`src/lib/content-store.ts:19-26, 59-67`) | `timeline` segue só os JSON explícitos; `graph` igual | Nenhum nó/aresta novo; nenhum `duplicateSlugs` (§3.1 R8) |
| `@estudemarxismo/shared` | `textoSchema` + `timelineMetaSchema`/`TimelineMeta` (1.5.0) | 2 campos novos + 1 schema + 1 tipo | Publicado no GitHub Packages pela tag `v1.5.0` |

Não há saída nova de API, rota, arquivo gerado, cookie, `localStorage` ou requisição de rede.

### 2.3 Erros padronizados

Feature de build estático, sem `fetch`: não há erro HTTP novo. Todos os erros são **de validação em build/teste** (o `astro check`, `npm run build` e `npm test` falham e o CI segura o merge).

| HTTP / caso | `error` | Quando ocorre | Comportamento visível |
| :--- | :--- | :--- | :--- |
| build | `BUILD_ERROR` (`VALIDATION_ERROR` do Zod) | `timeline_meta` presente com `destacar_na_timeline: false`/ausente | `path: ['timeline_meta']`, mensagem "timeline_meta exige destacar_na_timeline: true"; build/`astro check`/`npm test` vermelhos |
| build | `BUILD_ERROR` | chave desconhecida dentro de `timeline_meta` (`.strict()`) | erro `unrecognized_keys` apontando a chave; build vermelho |
| build | `BUILD_ERROR` | `timeline_meta.explorador_isotype` inválido (ex.: `workday` com `horas_necessarias >= total_horas`) | `path: ['timeline_meta','explorador_isotype','horas_necessarias']`; build vermelho |
| build | `BUILD_ERROR` | `destacar_na_timeline` não booleano (ex.: `'sim'`, `1`) ou `timeline_meta` não objeto | erro de tipo do Zod no campo; build vermelho |
| 404 | `NOT_FOUND` | `#<slug>` inexistente em `/linha-do-tempo/` | já existente: cai no marco padrão (`src/lib/timeline.ts:120-129`); N/A para a feature |
| 400/500 de API | — | N/A — página estática sem `fetch` a `/api/*` | — |

## 3. Regras de negócio e requisitos de performance

### 3.1 Regras de negócio

| # | Regra (testável) | Justificativa | Evidência / teste |
| :--- | :--- | :--- | :--- |
| R1 | Textos sem os campos novos continuam válidos: o parse produz `destacar_na_timeline: false` e `timeline_meta: undefined`; nenhum MDX existente precisa mudar | Retrocompatibilidade total (Issue, Critério de Aceite) | `estudemarxismo/schemas: tests/golden-payloads.test.ts` (payloads congelados) + `site: tests/unit/content-schemas.test.ts` |
| R2 | Um marco derivado é gerado **se e somente se** `texto.data.destacar_na_timeline === true` ∧ `texto.data.status === 'publicado'` ∧ `texto.data.idioma === 'pt-br'` ∧ `texto.id` não estiver em `explicitLinkedTextSlugs` | Só conteúdo publicado e PT-BR; a flag não pode "vazar" de rascunho | `src/lib/content-store.ts:39-41` (filtro de publicado) + teste unitário do construtor (`tests/unit/timeline-milestones.test.ts`) |
| R3 | **Dedupe — o explícito vence:** `explicitLinkedTextSlugs` = união de `relacionados` de todos os marcos explícitos publicados (`entry.data.relacionados`); se `texto.id` ∈ esse conjunto, o marco derivado **não** é emitido e o `.json` explícito permanece o único marco | "Mantém prioridade quando já existir um marco explícito ligado ao mesmo texto, evitando duplicatas" (Issue) | Ex.: `manifesto-do-partido-comunista` ∈ `relacionados` de `1848-manifesto-comunista.json:14` ⇒ flag nele não cria marco; teste unitário de dedupe |
| R4 | O `slug` do marco derivado é o **`id` do texto** (ex.: `a-guerra-civil-na-franca`); `year` = `texto.ano`; `endYear` = `undefined`; `track` fixo `'teorico'` | Estável, legível no hash `#<slug>`; texto só tem `ano`, não `ano_fim` (`estudemarxismo/schemas: src/content-schemas.ts:256`) | O grafo global já proíbe `slug` repetido entre collections (`src/lib/content-graph.ts:131-141`), então `texto.id` nunca colide com `id` de marco explícito em repo válido — teste de integridade |
| R5 | **Mapeamento de campos** (tabela abaixo) com precedência `timeline_meta` → campo do texto → default | Sem `timeline_meta`, o marco nasce pronto do próprio texto | Testes unitários de cada elo de fallback |
| R6 | `primaryCta` do derivado é sempre `{ label: 'Ler obra completa', href: `/estudo/<slug>/` }`, calculado por `resolveNodeHref('texto', slug)` — **nunca** lido do frontmatter | Link direto "Ler obra completa" (Issue); `href` não é um campo aceito em `timeline_meta` | `src/lib/content-graph.ts:105-118`; `src/pages/linha-do-tempo/index.astro:56-58` (label atual); teste unitário |
| R7 | `isotype` do derivado = `timeline_meta.explorador_isotype ?? buildFallbackIsotype(`${ano} · ${shortTitle}`, 'teorico', cat.title)` | Diagrama padrão ou customizado (Issue) | `src/lib/timeline.ts:180-209`; teste unitário |
| R8 | Marcos derivados **não** viram nós/arestas do Grafo: `assertValidKnowledgeGraph` segue recebendo exatamente `{ textos, trilhas, glossario, analises, timeline }` e `graph.nodes.length` continua igual à soma das 5 collections; o texto já é nó (`texto:<slug>`) | "Integridade no Grafo sem colisão de slugs nem duplicação de nós/backlinks" (Issue) | `src/lib/content-store.ts:59-67`; `src/lib/content-graph.ts:143-161, 216-231`; `tests/unit/content-repository-integrity.test.ts:104-105` (assert existente) |
| R9 | `timeline_meta` só é aceito com a flag `true`; é `.strict()`; não declara `href`, `slug`, `ano`, `categoria`, `relacionados`, `trilha_temporal` | Impede override de identidade/link/categoria via frontmatter (§5) | `estudemarxismo/schemas: tests/content-schemas.test.ts` (casos negativos) |
| R10 | A lista final é `sortMilestonesChronologically([...explícitos, ...derivados])` (ano ↑ → `teorico` antes de `historico` → título pt-BR); o marco derivado participa da sincronia dialética por ano/trilha (`findSynchronizedMilestoneSlugs`) | Ordenação e "pares dialéticos" já existentes, sem regra nova | `src/lib/timeline.ts:69-77, 150-171`; E2E: derivado 1871 (`teorico`) sincroniza com `1871-comuna-de-paris` (`historico`) |
| R11 | `textoSchema` raiz permanece *strip* (não-estrito) | Preserva o descarte de campos de auditoria no publish do CMS | `estudemarxismo/cms: apps/api/tests/serializer.test.ts:15-30, 57-69` |
| R12 | O total de marcos = nº de explícitos publicados + nº de derivados elegíveis; `resolveInitialMilestoneSlug` continua preferindo `1867-o-capital-livro-1` | Sem regressão do estado inicial e do contador | `src/lib/timeline.ts:51, 113-130`; E2E `tests/e2e/timeline.spec.ts:24-27, 121-123` (atualizar contagem) |
| R13 | `content-store.ts` não muda: continua filtrando `status === 'publicado'`; o construtor puro revalida `status`/`idioma`/flag defensivamente | Um lugar só de filtro de ciclo de vida; construtor testável sem `astro:content` | `src/lib/content-store.ts:39-41` + testes unitários do construtor |

**Mapeamento do marco derivado (`TimelineMilestoneItem`, `src/lib/timeline.ts:18-42`):**

| Campo | Origem (com fallback) |
| :--- | :--- |
| `slug` | `texto.id` |
| `year` | `texto.data.ano` |
| `endYear` | `undefined` |
| `title` | `texto.data.titulo` |
| `shortTitle` | `timeline_meta.titulo_curto ?? texto.data.titulo_curto ?? texto.data.titulo` |
| `subtitle` | `texto.data.autores?.length ? formatAuthorsList(texto.data.autores) : texto.data.autor` |
| `summary` | `texto.data.resumo` |
| `track` | `'teorico'` (fixo) |
| `category` / `categoryTitle` / `categoryShortTitle` / `token` | `texto.data.categoria_principal` + `CATEGORY_META` (`src/lib/catalog.ts:60`) |
| `publicationPlace` | `timeline_meta.local_publicacao ?? String(texto.data.ano)` |
| `highlightConcept` | `timeline_meta.conceito_destaque ?? (concepts.length > 0 ? concepts.map((c) => c.title).join(' · ') : cat.title)` |
| `impact` | `timeline_meta.impacto ?? cat.description` |
| `concepts` | `texto.data.conceitos_chave` resolvidos em nós do grafo (todos de `glossario`, garantido por `src/lib/content-graph.ts:288-290`) |
| `relatedWorks` | `texto.data.relacionados` resolvidos em nós do grafo, excluindo `type === 'timeline'` |
| `relatedTimelineSlugs` | `texto.data.relacionados` resolvidos, só `type === 'timeline'` |
| `primaryCta` | `{ label: 'Ler obra completa', href: resolveNodeHref('texto', slug) }` |
| `isotype` | `timeline_meta.explorador_isotype ?? buildFallbackIsotype(`${ano} · ${shortTitle}`, 'teorico', cat.title)` |

**Módulo de agregação (decisão de arquitetura):** novo `src/lib/timeline-milestones.ts`, **puro e build-only** (sem `astro:content`, sem `zod` em runtime; só `import type` de `TextoData`/`TimelineData`/`GraphNode`), consumido apenas por `src/pages/linha-do-tempo/index.astro`. O mapeamento dos explícitos hoje inline (`index.astro:20-98`) migra para o mesmo módulo (extração sem mudança de saída), de modo que explícitos e derivados passam pelo mesmo construtor e pela mesma ordenação. API mínima:

```ts
export interface TimelineSourceEntry<T> { id: string; data: T }
export interface BuildTimelineMilestonesInput {
  timeline: readonly TimelineSourceEntry<TimelineData>[];
  textos: readonly TimelineSourceEntry<TextoData>[];
  nodes: readonly GraphNode[];
}
export function collectExplicitLinkedTextSlugs(
  timeline: readonly TimelineSourceEntry<TimelineData>[],
): ReadonlySet<string>;
export function buildMilestoneFromExplicit(
  entry: TimelineSourceEntry<TimelineData>,
  nodeBySlug: ReadonlyMap<string, GraphNode>,
): TimelineMilestoneItem;
export function buildMilestoneFromTexto(
  entry: TimelineSourceEntry<TextoData>,
  nodeBySlug: ReadonlyMap<string, GraphNode>,
): TimelineMilestoneItem;
export function buildTimelineMilestones(
  input: BuildTimelineMilestonesInput,
): TimelineMilestoneItem[];
```

`src/lib/timeline.ts` permanece o módulo de tipos/lógica de apresentação compartilhado com a ilha `DialecticalTimeline` (client-safe, sem `zod` — `src/lib/catalog.ts:1-13`).

### 3.2 Performance

| Métrica | Alvo | Como medir |
| :--- | :--- | :--- |
| Custo de build | `O(n)` de uma passada no construtor puro (`n` = textos publicados + marcos explícitos); sem I/O, sem secundário recursivo | `tests/unit/timeline-milestones.test.ts` funcional + tempo de `npm run build` comparável ao baseline (11 textos, 12 marcos) |
| JS enviado ao cliente | **zero** byte novo de lógica: a ilha `DialecticalTimeline` continua recebendo `milestones` como props (`index.astro:149`); o construtor é build-only e não entra no bundle | inspeção do bundle do build (`dist/_astro/*`) / `npm run build` |
| Tamanho do HTML/payload | +1 objeto `TimelineMilestoneItem` por texto destacado (≈ 1–2 KB antes do gzip); teto natural = total de textos publicados (11 hoje) | tamanho de `dist/linha-do-tempo/index.html` antes/depois no PR |
| Lighthouse CI | Sem regressão nas 4 URLs medidas (`/`, `/estudo/o-capital-a-mercadoria/`, `/analises/`, `/glossario/` — `lighthouserc.json:6-11`; `/linha-do-tempo/` **não** é medida hoje) | Lighthouse CI do PR |

> Sem requisito numérico novo do PO; a feature não adiciona runtime no cliente. Baseline observado: 12 marcos, 11 textos publicados `pt-br`.

## 4. Casos de borda

| # | Cenário | Comportamento esperado | Coberto por |
| :--- | :--- | :--- | :--- |
| B1 | `destacar_na_timeline: true` num frontmatter com o pin **antigo** `1.4.0` (campo desconhecido para o schema) | Zod *strip*: o campo é descartado **em silêncio** e o marco não aparece — só funciona após o bump para `1.5.0`. Registrado para o `@dev` não depurar em cima do pin antigo | teste de schema no `site` após bump (`tests/unit/content-schemas.test.ts`) |
| B2 | Flag `true` em texto com `status: rascunho`, `arquivado` ou `excluido` | Nunca vira marco: `content-store` filtra `status === 'publicado'` (`src/lib/content-store.ts:39-41`) e o construtor revalida (R2/R13) | teste unitário do construtor |
| B3 | Texto com flag `true` que já é citado em `relacionados` de um marco explícito (ex.: `manifesto-do-partido-comunista` em `1848-manifesto-comunista.json:14`) | Dedupe: só o marco explícito aparece; nenhum marco com `slug === 'manifesto-do-partido-comunista'` | teste unitário de dedupe + E2E |
| B4 | Marco explícito do mesmo ano/categoria **sem** citar o texto em `relacionados`, e texto com flag `true` | Ambos aparecem (sem dedupe por ano/título); os slugs são distintos (`1871-comuna-de-paris` × `a-guerra-civil-na-franca`) e o par sincroniza por ano/trilha | teste unitário + E2E (1871) |
| B5 | `timeline_meta` preenchido com `destacar_na_timeline: false` (ou flag ausente) | **Build falha** (`path: ['timeline_meta']`): configuração morta não passa | teste de schema negativo (`schemas` e `site`) |
| B6 | Chave desconhecida em `timeline_meta` (`titulo_corto`, `href`, `slug`, `categoria_principal`, `relacionados`) | **Build falha** por `.strict()` — não pode contrabandear link/identidade | teste de schema negativo |
| B7 | `timeline_meta.explorador_isotype` inválido (`workday` com `horas_necessarias >= total_horas`; variant desconhecida; `etapas` fora de 3–4) | **Build falha** com o path do issue do `timelineIsotypeSchema` | teste de schema negativo (reusa caso de `tests/unit/timeline.test.tsx:198-223`) |
| B8 | Texto `idioma: 'es'` ou `'en'` com a flag | Ignorado na Linha do Tempo PT-BR (R2); sem erro | teste unitário do construtor |
| B9 | Texto com `conceitos_chave: []` e sem `conceito_destaque` | `highlightConcept` = `CATEGORY_META[categoria].title`; `concepts = []` (no caminho explícito o fallback equivalente é inalcançável hoje por causa de `??` sobre `.join(' · ')` em `index.astro:82-83`; a feature **não** altera o explícito, §9 P5) | teste unitário |
| B10 | Texto com `autores[]` preenchido × só `autor` | `subtitle` usa `formatAuthorsList(autores)` ou `autor` (`estudemarxismo/schemas: src/content-schemas.ts:97-103`) | teste unitário |
| B11 | `#a-guerra-civil-na-franca` na URL | Deep-link seleciona o marco derivado (`slug` = id do texto) | E2E (ou unitário de `resolveInitialMilestoneSlug`) |
| B12 | Flag num texto placeholder (`texto-classsico-1`, ano 2026) | Tecnicamente vira marco; regra editorial: só marcar após revisão. Sem trava de código | nota editorial (§9) |
| B13 | JS desligado | Índice `<noscript>` inclui o derivado porque usa `milestones` (`index.astro:151-172`) | regressão visual/E2E não depende de JS para o índice |
| B14 | Tema escuro/sépia/papel, 320px, reflow 200% | Reusa o card existente sem novo componente; axe 0 violações críticas/sérias nos 3 temas | `tests/e2e/timeline.spec.ts` (loop de temas existente) |
| B15 | Tentar fazer `slug` do derivado coincidir com um marco explícito | Impossível em repo válido: `registerNode` marca `duplicateSlugs` e `assertValidKnowledgeGraph` derruba a build (`src/lib/content-graph.ts:131-141, 477-493`) | `tests/unit/content-repository-integrity.test.ts` |
| B16 | `texto.relacionados` contém slug de timeline (par dialético explícito) | Entra em `relatedTimelineSlugs` do derivado (mesma semântica do explícito, `index.astro:48-50`) | teste unitário |

## 5. Modelagem de ameaças (STRIDE)

> **Triagem:** `contrato_cross_repo: true` ⇒ `risco_provisorio: alto` ⇒ STRIDE completo. Superfície: (a) novo contrato Zod em `@estudemarxismo/shared` consumido pelo `site` e, indiretamente, pelo `cms`; (b) frontmatter MDX de texto vira entrada de renderização na Linha do Tempo (ilha React). Nada aqui é autenticado, financeiro ou persistente do leitor.

| Categoria | Ameaça (como o ataque ou erro explora) | Mitigação obrigatória | Evidência (`path:line`) ou teste |
| :--- | :--- | :--- | :--- |
| **S** — Falsificação | Um contribuidor/PR de conteúdo marca `destacar_na_timeline: true` em texto indevido para promovê-lo à trilha "Marcos Teóricos" sem curadoria, ou forja um payload de publish | Só conteúdo `status: 'publicado'` e `idioma: 'pt-br'` vira marco; o texto e a flag entram por PR revisado do repo (ou publish do CMS autenticado, validado pelo mesmo Zod). O marco derivado não cria identidade própria nem rota: aponta para `/estudo/<slug>/` existente | `src/lib/content-store.ts:39-41`; `src/content.config.ts:13-20`; `estudemarxismo/cms: apps/api/src/git/serializer.ts:129-135`; teste R2/R3 |
| **T** — Adulteração | Frontmatter adulterado tenta injetar HTML/URL/slug/categoria arbitrários no marco (ex.: `timeline_meta.href`, `slug`, `relacionados`, `categoria_principal`, título com markup) | `timeline_meta` é allowlist **estrita** (5 campos, `.strict()`); não declara `href`/`slug`/`ano`/`categoria`/`relacionados`. `slug`, `href` e `category` são **derivados** de `entry.id`/`categoria_principal` do texto via `resolveNodeHref`, nunca de `timeline_meta`; strings são renderizadas como texto pelo React/Astro (sem `dangerouslySetInnerHTML` — `src/components/islands/DialecticalTimeline.tsx` não usa) | `estudemarxismo/schemas: src/content-schemas.ts:248-273` (novo `timelineMetaSchema` strict); `src/lib/content-graph.ts:105-118`; `src/lib/timeline-milestones.ts` (construtor puro); testes negativos B5–B7 |
| **R** — Repúdio | Não se sabe quem tornou um texto marco (ou se foi automático) | O marco derivado é **função determinística** do frontmatter do texto + build: a autoria fica no histórico git do `.mdx` (PR/commit) — não existe `.json` paralelo para divergir. O explícito, quando existe, prevalece e é o arquivo auditável (`src/content/timeline/`) | `src/lib/timeline-milestones.ts` (puro, sem estado); `src/lib/content-store.ts:59-67`; `scripts/check-shared-pin.mjs:1-25` (paridade de pin auditável) |
| **I** — Vazamento de dados | Campos de `timeline_meta` ou campos não declarados (ex.: `copyrightReviewedByName`) acabarem publicados no HTML da timeline | `timeline_meta` é allowlist de 5 campos **públicos por desenho** (título curto, local, conceito, impacto, ISOTYPE); `textoSchema` raiz segue *strip* — campos desconhecidos (auditoria/PII) são descartados na validação, como já ocorre no publish do CMS; rascunhos nunca renderizam; nenhum dado de leitor (cookie/localStorage) é lido ou gravado | `estudemarxismo/cms: apps/api/tests/serializer.test.ts:1-15, 57-69`; `src/lib/content-store.ts:39-41`; `src/lib/content-schemas.ts:17` |
| **D** — Negação de serviço | Marcar muitos textos (ou um `timeline_meta` gigante) infla o payload da página e o tempo de build; ou um ciclo/recursão no agregador | Construtor **linear de uma passada**, sem recursão nem I/O; nº de derivados ≤ nº de textos publicados (teto natural da collection: 11 hoje); `timeline_meta` tem 5 campos com `min` — o teto de tamanho é o do próprio conteúdo revisado; nenhum JS novo no cliente; build atual continua com `astro check` + `build` no CI | `src/lib/timeline-milestones.ts`; `src/lib/timeline.ts:180-209`; `lighthouserc.json:6-39`; teste de performance estrutural §3.2 |
| **E** — Elevação de privilégio | Frontmatter tentar passar por cima da identidade do grafo/rota (ex.: forjar `slug` igual a marco explícito, criar nó novo, apontar `href` para rota privilegiada) ou um schema estrito demais quebrar o publish do CMS | Nenhuma rota/segredo novo; derivados **não** entram no Grafo (R8) e `slug`/`href` são calculados (`resolveNodeHref`); colisão de slug é barrada pelo grafo (`duplicateSlugs` → build falha); raiz `textoSchema` **não** vira strict (preserva o descarte de campos de auditoria no publish) | `src/lib/content-graph.ts:131-141, 477-493`; `estudemarxismo/cms: apps/api/tests/serializer.test.ts:57-69`; testes B15/R11 |

**Riscos residuais:** (1) o par `destacar_na_timeline: true` + `timeline_meta` só passa a valer com o pin `1.5.0` — antes disso é descartado em silêncio (B1), então a ordem de merge no ecossistema é obrigatória (§7); (2) dedupe é por `relacionados`, não por ano/título — um marco explícito do mesmo ano que **não** cite o texto gera dois marcos (B4), mitigado por revisão editorial; (3) o CMS não tem formulário para os campos novos até um card futuro (D3) — quem publica pelo painel não consegue marcar a flag.

## 6. Fluxos e máquina de estados

N/A — não há máquina de estados nem autenticação: o marco derivado é calculado **uma vez no build**, sem estado. O único encadeamento crítico é **cross-repo e ordenado** (release do contrato → bump de pins → feature), representado abaixo porque uma inversão de ordem faz o CI falhar ou a flag virar no-op (B1):

```mermaid
sequenceDiagram
    participant S as estudemarxismo/schemas
    participant P as GitHub Packages
    participant C as estudemarxismo/cms
    participant W as estudemarxismo/site
    S->>S: PR contrato (textoSchema + timelineMetaSchema) + review @sec
    S->>P: GATE 2 (squash) → tag anotada v1.5.0 no SHA aprovado → release.yml
    P-->>C: @estudemarxismo/shared 1.5.0
    P-->>W: @estudemarxismo/shared 1.5.0
    C->>C: PR chore(deps): pin 1.5.0 em apps/api + apps/web (sem código)
    W->>W: PR feat/issue-28: pin 1.5.0 + agregador + dedupe + testes + 2 MDX de piloto
    Note over C,W: scripts/check-shared-pin.mjs compara os pins das duas main — cms primeiro, site depois
    W->>W: build valida frontmatter (Zod) e gera /linha-do-tempo/
```

## 7. Especificação de integração

| Integração | Direção | Contrato / protocolo | Versão / pin | Permissões / segredo | Tratamento de falha |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `@estudemarxismo/shared` (`./content`) | consumidor (`site`) | `textoSchema` (+ `destacar_na_timeline`, `timeline_meta`), `timelineMetaSchema`, `TimelineMeta`, `timelineIsotypeSchema`, `TimelineData` | `package.json:26` **`1.5.0`** exato (pin vigente desde o #87; o draft partia de `1.4.0` e exigia o `1.5.0`, minor aditivo publicado no `schemas`) | nenhum | guard `scripts/check-shared-pin.mjs:1-25` + `npm ci` exato; Zod derruba build se o contrato divergir |
| `estudemarxismo/cms` (consumidor indireto via `SITE_CONTENT_SCHEMAS` / `validateSiteContentPayload`) | consumidor | `apps/api`: `git/serializer.ts:84-88, 129-135`, `routes/site-content.ts:68`, `routes/publish.ts:970`; `apps/web`: `src/App.tsx:593`, `components/review/ReviewWorkspace.tsx:3` | pin **`1.5.0`** em `apps/api/package.json:12` e `apps/web/package.json:12` (o draft partia de `1.4.0`; só bump, sem código) | nenhum | mesma guarda de pin; campos novos são opcionais ⇒ nenhum payload atual quebra |
| Conteúdo MDX publicado (`src/content/textos/**/*.mdx`) | consumidor | `textoSchema` na collection `textos` (`src/content.config.ts:13-20`) | `—` | `—` | `astro check`/`build`/`npm test` vermelhos em Zod inválido |
| Cloudflare Workers (Static Assets) | deploy | inalterado (build estático) | `—` | `CLOUDFLARE_API_TOKEN` no CI (existente) | rollback de versão / revert (existente) |

- **Envs novas:** `nenhuma`.
- **Migrações:** aditiva e reversível, sem backfill em massa — **2 arquivos** MDX de piloto (§9 D1) recebem `destacar_na_timeline: true` (um deles com `timeline_meta`); remover a linha volta ao estado anterior. Nenhum `.json` novo em `src/content/timeline/`; nenhum arquivo removido. `publish` do CMS passa a emitir `destacar_na_timeline: false` nos textos publicados após o bump (default do schema, igual ao padrão de `obra_terceiros`/`pre_requisitos` — `estudemarxismo/schemas: src/content-schemas.ts:161, 264, 268`).
- **Contrato cross-repo:** o `site` consome **`1.5.0`** exato desde o #87 (o draft partia de `1.4.0`; este frontmatter registra `contrato: 1.5.0`) — bump **minor** pela regra D5 (`feat` → minor, `AGENTS.md` §5.3), publicação pelo `schemas` em tag anotada `v1.5.0` no SHA aprovado da `main` (ADR-0018), com **2 reviews** (produtor `schemas` + consumidor `site`) e o pin `1.5.0` nos **3** consumidores (`site/package.json`, `cms/apps/api/package.json`, `cms/apps/web/package.json`) dentro do range revisado. **Ordem obrigatória (cumprida na entrega):** (1) merge do contrato no `schemas` → (2) tag `v1.5.0` + `release.yml` (aprovação própria do PO) → (3) PR de bump no `cms` mergeado → (4) PR `feat/issue-28` no `site` (que inclui o bump de pin e a feature). O `check-shared-pin` compara os pins das duas `main`: site antes de cms = CI vermelho.
- **Sem ADR novo (§9 P6):** a evolução do contrato segue `adr-0001` (shared como fonte única) e `adr-0018` (release por tag anotada no SHA aprovado); a decisão "derivado é projeção, não nó do grafo" é local do `site` e fica congelada aqui.

## 8. Critérios de aceite (testes obrigatórios)

- [ ] **`schemas` — schema:** `textoSchema` aceita payload sem os campos novos (default `false` / `timeline_meta` ausente); aceita `destacar_na_timeline: true` + `timeline_meta` válido; **rejeita** `timeline_meta` sem a flag, chave desconhecida em `timeline_meta` (`.strict()`), `destacar_na_timeline` não booleano e `explorador_isotype` `workday` inválido; `SITE_CONTENT_SCHEMAS` mantém as 5 chaves e os payloads congelados de `tests/golden-payloads.test.ts` seguem verdes (`estudemarxismo/schemas: tests/content-schemas.test.ts`).
- [ ] **`site` — schema:** após o pin `1.5.0`, `tests/unit/content-schemas.test.ts` cobre os mesmos casos positivos/negativos com o `textoSchema` reexportado (`src/lib/content-schemas.ts:17`) — incluindo a regressão do caso B1 e `copyrightReviewed*` continuando descartado.
- [ ] **`site` — construtor puro (`tests/unit/timeline-milestones.test.ts`, novo):** (a) texto elegível gera 1 marco `teorico` com `slug` = id, `primaryCta` = `{ label: 'Ler obra completa', href: '/estudo/<slug>/' }` e `isotype` fallback; (b) todos os elos do mapeamento §3.1 R5 (overrides de `timeline_meta` × fallbacks do texto × defaults); (c) dedupe por `relacionados` (R3, caso B3) e ausência de dedupe por ano (B4); (d) filtros R2 (`rascunho`/`arquivado`/`idioma` ≠ `pt-br`/flag `false` não geram marco); (e) `conceitos_chave`/`relacionados` vazios (B9/B16); (f) `sortMilestonesChronologically` sobre o resultado fundido (R10).
- [ ] **`site` — integridade do Grafo (`tests/unit/content-repository-integrity.test.ts`):** com o conteúdo real (incluindo o texto de piloto com a flag), `assertValidKnowledgeGraph` continua válido, `graph.nodes.length` continua igual à soma das 5 collections (R8) e nenhum nó/aresta tem `slug` do derivado.
- [ ] **`site` — E2E (`tests/e2e/timeline.spec.ts`, atualizado):** com o piloto (§9 D1) o contador passa a **13 marcos** (`:121-123`); o marco derivado `a-guerra-civil-na-franca` aparece em "Marcos Teóricos" no ano 1871, é selecionável (clique e hash `#a-guerra-civil-na-franca`), mostra o CTA "Ler obra completa" com `href="/estudo/a-guerra-civil-na-franca/"` e o override de `timeline_meta` aprovado; **dedupe:** não existe `[data-milestone-slug="manifesto-do-partido-comunista"]` nem card duplicado (`data-mobile-milestone` idem); o par dialético 1871 (derivado `teorico` × `1871-comuna-de-paris` `historico`) sincroniza; filtros por categoria seguem verdes.
- [ ] **A11y:** `/linha-do-tempo/` com 0 violações axe críticas/sérias nos 3 temas (`tests/e2e/timeline.spec.ts`, loop existente) e sem overflow em 375px; nenhum componente novo.
- [ ] **Performance:** nenhum JS novo no bundle da ilha; Lighthouse CI sem regressão nas 4 URLs de `lighthouserc.json`; `npm run build` sem warning novo.
- [ ] **Gate de qualidade:** `npm run lint`, `npm run check`, `npm test`, `npm run build` e `npm run test:e2e` verdes; `node scripts/check-shared-pin.mjs` verde após os bumps coordenados; nos repos `schemas`/`cms`, `test`/`lint` verdes (bump sem código).

## 9. Premissas, ambiguidades e decisões abertas

| # | Tipo | Descrição | Decisão adotada / quem decide |
| :--- | :--- | :--- | :--- |
| P1 | Premissa | `contrato: 1.4.0` era o pin **vigente** no `site` (`package.json:26`) no draft; a feature exigia `1.5.0` (minor aditivo), então ainda a publicar no `schemas`. A spec descreve o contrato que estava pinado e o delta necessário — **o pin vigente desde o #87 é `1.5.0`** (§7, `contrato` deste frontmatter) | `@arq` (fato do repo) |
| P2 | Premissa | O marco derivado é **projeção de build** e não vira nó/aresta do Grafo — o texto já é nó (`src/lib/content-graph.ts:143-161`); isso dispensa prefixo de slug e elimina colisão/duplicação por construção | `@arq` |
| P3 | Premissa | Só a collection `textos` alimenta marcos automáticos nesta feature; "analises/guias" fica fora de escopo | `@arq` — ver D4 |
| P4 | Premissa | `timeline_meta.titulo_curto` sobrescreve `texto.titulo_curto` (que já existe em `textoSchema` — `estudemarxismo/schemas: src/content-schemas.ts:251`); o título completo permanece `texto.titulo` | `@arq` |
| P5 | Premissa | O caminho explícito hoje tem `??` sobre `.join(' · ')` (`src/pages/linha-do-tempo/index.astro:82-83`), tornando o fallback `cat.title` inalcançável com `conceitos_chave: []`; como todos os 12 JSON têm `conceitos_chave` não vazio, ninguém é afetado e a feature **não** altera o explícito. O derivado usa o fallback correto (R5) | `@arq` |
| P6 | Premissa | **Nenhum ADR novo**: evolução de contrato coberta por `adr-0001` (shared fonte única) e `adr-0018` (release por tag no SHA aprovado); `adr: []` | `@arq` |
| D1 | Decidida (GATE 1) | Quais textos-MDX de piloto levam a flag no PR (dados do E2E). **Recomendação:** `a-guerra-civil-na-franca` (1871, não citado por nenhum marco explícito; com `timeline_meta`: `titulo_curto`, `local_publicacao`, `conceito_destaque` para exercitar overrides e a sincronia com `1871-comuna-de-paris`) **e** `manifesto-do-partido-comunista` (já citado em `1848-manifesto-comunista.json:14` — prova o dedupe) | **PO no GATE 1 (20/12/2026):** piloto = `a-guerra-civil-na-franca` (com `timeline_meta`) + `manifesto-do-partido-comunista` (dedupe) |
| D2 | Decidida (GATE 1) | Selo/tratamento visual do marco derivado (ex.: rótulo "Obra" ou nenhum) e confirmação do label do CTA reusado ("Ler obra completa"); a Issue cita "Ler obra completa →" mas o componente atual renderiza "Ler obra completa" (`src/pages/linha-do-tempo/index.astro:57`) | **PO no GATE 1 (20/12/2026): ratificada a decisão do `@ui-ux`** — sem selo visual; CTA `Ler obra completa` + `ArrowRight` decorativa (`docs/ux/destacar-na-timeline.md` §2) |
| D3 | Follow-up | Formulário no CMS para editar `destacar_na_timeline`/`timeline_meta` (autoria via painel) — fora deste escopo; abrir card no `cms` após o `shared 1.5.0` | PO / `@maestro` — follow-up (fora desta entrega) |
| D4 | Follow-up | Estender o atalho a `analises`/guias (`analiseSchema`) no futuro | PO — follow-up (fora desta entrega) |

**Decisões do PO no GATE 1 (20/12/2026) sobre os pontos abertos do `@ui-ux` (`docs/ux/destacar-na-timeline.md` §7):** **U1** = aceitar (hash de texto deduplicado cai no padrão `1867-o-capital-livro-1`); **U3** = aceitar (fallback `String(ano)` em `Publicação:`); **U4** = aceitar (guia editorial de tamanho, sem `max()` novo no schema).

## 10. Histórico

| Data | Status | Evento | Ref |
| :--- | :--- | :--- | :--- |
| 20/12/2026 | draft | Spec criada pelo `@arq` | `t_81c60f3c` |
| 20/12/2026 | aprovado | GATE 1 — PO aprovou spec + UX (D1/D2/U1/U3/U4); triagem risco_provisorio alto (contrato cross-repo) | — |
| 21/12/2026 | implementado | GATE 2 — merge squash do PR #87 (`1a0e692`, `Closes #28`); review `@sec` rodada 2 `APROVADO` (`risco_efetivo: alto`); `contrato` do frontmatter → `1.5.0` (pin consumido) | `t_6d938e06` |
