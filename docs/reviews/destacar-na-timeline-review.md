---
feature: destacar-na-timeline
issue: "#28"
pr: "#87"
range: 5d095f8881552ade74438e503594b6c6f2713c1b9f12ec75c8e1dd61935ffd34..ca00b22626cbb9bbf28a2c82c83a017c1c053e1757e1dc8de6285da138adc92e
reviewed_at: 2026-12-21T03:36:00-03:00
verdict: APROVADO
rounds: 2
findings:
  bloqueante: 0
  alto: 0
  medio: 1
  sugestao: 1
checks:
  tests: PASS
  lint: PASS
  semgrep: PASS
  trivy: PASS
  gitleaks: PASS
fechados: []
---

# Review @sec — `destacar-na-timeline` (produtor `shared` 1.5.0 · consumidor `site`)

> **Histórico de rodadas**
>
> | Rodada | Repo · PR | Range congelado | Veredito | Achados (bloq./alto/médio/sugestão) |
> | :--- | :--- | :--- | :--- | :--- |
> | **1 — produtor** | `estudemarxismo/schemas` PR #10 | `3c477c6183c20d64f87c0ca8a5c7b404aadc98aa..e80cc13bb2f710f5080b03f007f30e1cfa282a81` | `APROVADO` | 0 / 0 / 1 / 2 |
> | **2 — consumidor** | `estudemarxismo/site` PR #87 | `5d095f8881552ade74438e503594b6c6f2713c1b9f12ec75c8e1dd61935ffd34..ca00b22626cbb9bbf28a2c82c83a017c1c053e1757e1dc8de6285da138adc92e` | `APROVADO` (escopo de código) | 0 / 0 / 1 / 1 |
>
> O **frontmatter** deste arquivo refere-se à **rodada 2** (consumidor `site`). A **rodada 1** (produtor `schemas`) está mantida integralmente na §"Rodada 1 — produtor" (no fim do arquivo), com o próprio range, veredito e checks. A rodada 2 não invalida a rodada 1; o contrato publicado `1.5.0` foi reconferido contra o head aprovado (§"O que a rodada 2 reconferiu do produtor").

## Rodada 2 — consumidor `site` (`estudemarxismo/site` PR #87) — `APROVADO`

- **Card:** `t_0fbde6be` — `[sec][site] Review do consumidor site — destacar-na-timeline (PR Closes #28, rodada 1)`
- **Repositório · PR:** `estudemarxismo/site#87` (`main` ← `feat/issue-28-destacar-na-timeline`) — `state: OPEN`, `mergeable: MERGEABLE`, `mergeStateStatus: BLOCKED`, `Closes #28`, **não mergeado**
- **Head:** `ca00b22626cbb9bbf28a2c82c83a017c1c053e1757e1dc8de6285da138adc92e`
- **Base (merge-base com `origin/main`):** `5d095f8881552ade74438e503594b6c6f2713c1b9f12ec75c8e1dd61935ffd34` (`origin/main` = merge-base)
- **Range congelado:** `5d095f8881552ade74438e503594b6c6f2713c1b9f12ec75c8e1dd61935ffd34..ca00b22626cbb9bbf28a2c82c83a017c1c053e1757e1dc8de6285da138adc92e` — **2 commits** (`67c0f90` feat + `ca00b22` chore(release)), **13 arquivos**, +1473/−101
- **Spec:** `docs/specs/destacar-na-timeline.md` (`status: aprovado`; `risco_efetivo: alto` fixado no frontmatter da spec por esta rodada) · **UX:** `docs/ux/destacar-na-timeline.md` (`status: aprovado`)
- **Revisor:** @sec · **Rodada:** 2 (consumidor `site`) · **Data:** 21/12/2026
- **Veredito:** **`APROVADO` no escopo de código** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 1 `[MÉDIO]` (M1, infra, card `t_cbc0162c`), 1 `[SUGESTÃO]` (S1, dev, card `t_9d67eabc`); `fechados: []`.

> **GATE 2 (merge) NÃO está desbloqueado neste head.** Dois checks obrigatórios estão vermelhos no SHA revisado, ambos **externos ao diff** (nenhum achado de código):
>
> 1. **`Qualidade & Segurança` — FAILURE** no passo `node scripts/check-shared-pin.mjs` (`.github/workflows/ci.yml:233-236`): `site: 1.5.0` × `cms: 1.4.0`. É a **ordem obrigatória da spec §7** ("PR de bump no `cms` mergeado → PR `feat/issue-28` no `site`"; "`site` antes de `cms` = CI vermelho"). O PR de bump do `cms` está aberto (`estudemarxismo/cms#175`, `apps/api` e `apps/web` em `1.4.0` na `main`). O job falha rápido, então os passos seguintes (guard zod único, `npm audit`, `npm audit signatures`, `lint`, `astro check`, unit) **não executaram no CI** — todos foram executados e passaram no ambiente do revisor (tabela abaixo).
> 2. **`Lighthouse CI (mobile)` — FAILURE** em `http://127.0.0.1:4322/analises/`: `largest-contentful-paint` = `4505.303` ms (mediana de 3; amostras `4505.3875, 4505.303, 4506.5651`) contra `<= 4500` ms (`lighthouserc.json:42-51`); no attempt 1, `4505.503` ms. A página e todos os assets são **idênticos aos da base** (§"Regressão zero"), logo **não é regressão do PR** — é o baseline da página ~0,1–0,2 % acima do limite no runner. Registrado como M1 (`t_cbc0162c`, @infra).
>
> **Condições para o GATE 2 (PO):** (a) merge de `estudemarxismo/cms#175` e **re-run** do CI neste mesmo SHA com `Qualidade & Segurança` verde; (b) `Lighthouse CI (mobile)` verde no re-run (se permanecer vermelho, tratar via `t_cbc0162c` antes do merge — o ruleset exige o check); (c) nenhum commit novo de código — head novo invalida este range e pede nova rodada.

### Escopo do diff (2 commits, 13 arquivos)

| Arquivo | Δ | O que muda |
| :--- | :--- | :--- |
| `package.json` | +2/−2 | `version` `0.5.1` → `0.6.0`; pin `@estudemarxismo/shared` `1.4.0` → **`1.5.0`** (exato) |
| `package-lock.json` | +6/−6 | lock do pin `1.5.0` (`resolved` + `integrity`) e versão do pacote raiz `0.6.0` |
| `CHANGELOG.md` | +1/−0 | linha em `[Unreleased]` › `### Added` descrevendo a feature (`v0.6.0`) |
| `src/lib/timeline-milestones.ts` | +269/−0 | **novo** construtor puro (`collectExplicitLinkedTextSlugs`, `buildMilestoneFromExplicit`, `buildMilestoneFromTexto`, `buildTimelineMilestones` — API da spec §3.1) |
| `src/lib/catalog.ts` | +20/−0 | espelho client-safe de `formatAuthorsList` (sem zod), paridade travada por `catalog-parity.test.ts` |
| `src/pages/linha-do-tempo/index.astro` | +9/−91 | mapeamento inline extraído para o módulo; passa `{ timeline, textos, nodes }` a `buildTimelineMilestones` |
| `src/content/textos/pt-br/a-guerra-civil-na-franca.mdx` | +5/−0 | piloto D1: `destacar_na_timeline: true` + `timeline_meta` (3 campos) |
| `src/content/textos/pt-br/manifesto-do-partido-comunista.mdx` | +1/−0 | piloto D1: só `destacar_na_timeline: true` (deduplicado por `1848-manifesto-comunista.json:14`) |
| `tests/unit/timeline-milestones.test.ts` | +710/−0 | **novo**: mapeamento R5, R2, R3/B3, B4/R10, B9/B10/B16, R6, R7, R10, extração legada do explícito |
| `tests/unit/content-schemas.test.ts` | +248/−0 | R1, B1, B5–B7, tipos inválidos, `timelineMetaSchema` estrito, R11 (strip de `copyrightReviewed*`) |
| `tests/unit/content-repository-integrity.test.ts` | +78/−0 | R8 com o piloto: piloto gravado, grafo = soma das 5 collections, 12+1 marcos, dedupe |
| `tests/unit/catalog-parity.test.ts` | +21/−0 | paridade `formatAuthorsList` 0–4 autores (inclui espaço nas pontas) |
| `tests/e2e/timeline.spec.ts` | +103/−2 | contador 13/8/5; derivado selecionável (clique/hash/CTA/`timeline_meta`); dedupe; par dialético 1871; deep-links (derivado e deduplicado→padrão); mobile 375; axe 3 temas |

Fora do diff (intocados): `src/lib/content-store.ts` (R13), `src/lib/content-graph.ts` (R4/R8/`resolveNodeHref`), `src/content/timeline/**` (nenhum `.json` novo/alterado), `src/components/**`, `src/styles/**`, `src/content.config.ts`, `.github/**`, `docs/**`.

### Checks determinísticos

**Executor:** revisor, em **worktree isolado** (`…/kanban/workspaces/t_0fbde6be/site`, `git worktree add --detach … ca00b226`), sem tocar no checkout compartilhado. Local: **Node `v26.14.0`**, **npm `11.6.2`** (dentro de `engines: ^24.11.0 || ^26.0.0`); CI: **Node `v26.15.0`**, **npm `11.21.3`** (`.node-version` resolvido como 26). `npm ci` com `NODE_AUTH_TOKEN` do GitHub Packages (token do `gh` do PO, escopo `read:packages`).

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Instalação | `npm ci` · npm 11.6.2 | `exit 0` · **506 pacotes** instalados (513 auditados) | `ca00b22` |
| Lint | `npm run lint` (`eslint .`) · ESLint 10.16.0 + eslint-plugin-astro 3.2.3 + jsx-a11y-x | `exit 0` · **0 erros / 0 warnings** | `ca00b22` |
| Check | `npm run check` (`astro check`) · Astro 7.4.14 + TypeScript 6.0.3 | `exit 0` · **181 arquivos · 0 erros · 0 warnings · 0 hints** | `ca00b22` |
| Testes | `npm test` (`vitest run`) · vitest 5.1.2 | `exit 0` · **44 files passed (44) · 327 passed (327)** — antes do build (sem `dist/`) são `325 passed · 2 skipped` (`pagefind-filters.test.ts` usa `describe.skipIf(!hasBuild)`); rodado depois do build no mesmo worktree: **327/327** | `ca00b22` |
| Build | `npm run build` (`astro build && pagefind --site dist && prune-pagefind-ui`) · Astro 7.4.14, Pagefind 1.6.0 | `exit 0` · **51 páginas** · Pagefind 32 páginas / 2352 palavras / 6 filtros · 6/6 bundles de UI podados (381.8 KB) | `ca00b22` |
| A11y/E2E | `npm run test:e2e` (`playwright test`) · Playwright 1.65.2 + @axe-core/playwright 4.14.1 | `exit 0` · **131 passed (37.6 s)** | `ca00b22` |
| Audit | `npm audit --audit-level=high` · npm 11.6.2 | `exit 0` · 0 high/critical; **7 moderate** pré-existentes (`astro`, `@astrojs/mdx`, `svgo`, `css-what`, `css-select`, `postcss-selector-parser`, `@tailwindcss/typography`) — **idênticos na base** (7 moderate), 0 novos | `ca00b22` |
| Audit signatures | `npm audit signatures` · npm 11.6.2 | `exit 0` · **510 assinaturas verificadas · 222 attestations** | `ca00b22` |
| Guard zod único | `npm ls zod --json` (mesma lógica do job `quality`) | `exit 0` · 1 versão: **`4.6.7`** | `ca00b22` |
| Guard pin (local) | `GITHUB_REPOSITORY=estudemarxismo/site SHARED_PIN_GUARD_TOKEN=… node scripts/check-shared-pin.mjs` | `exit 1` · drift **site `1.5.0` × cms `1.4.0`** (idêntico ao CI; esperado até `cms#175`) | `ca00b22` |
| Gitleaks (revisor) | `gitleaks detect --source . --config .gitleaks.toml --redact --log-opts=5d095f8..ca00b22` · gitleaks 8.30.1 | `exit 0` · 2 commits · ~62.39 KB · `no leaks found`; árvore (`--no-git`): `no leaks found` (9.09 MB) | `ca00b22` |
| RED (revisor) | base `5d095f8` + os 4 arquivos de teste unitário do head (`npx vitest run …`) | `exit 1` · **4 files failed · 24 failed · 16 passed (40)** — arquivos novos falham por import inexistente (`timeline-milestones`), schema falha por campo desconhecido/`timelineMetaSchema` ausente, `formatAuthorsList` ausente | `5d095f8` |
| Mutações (revisor) | 10 mutações aplicadas em worktree descartável (`timeline-milestones.ts` ×9, `catalog.ts` ×1): dedupe off, idioma off, status off, CTA href, fallback `highlightConcept`, sem sort, `endYear`, isotype fallback, `publicationPlace`, `formatAuthorsList` | **10/10 vermelhas** (`exit 1`; 1–3 testes falham por mutação) | `ca00b22` |
| Dist base × head | builds de `5d095f8` e `ca00b22` no mesmo ambiente + sha256 por arquivo | **200 arquivos · 194 idênticos** após normalizar timestamp do rodapé e `uid` aleatório do `<astro-island>`; **`_astro/*` 63/63 sha256 idênticos**; diferem só `linha-do-tempo/index.html` e o índice Pagefind dessa página | `5d095f8` × `ca00b22` |

**CI do PR (head `ca00b22`; 21/12/2026 05:56–06:04 UTC; `run_attempt` 2)**

| Workflow · job | Resultado | Evidência |
| :--- | :--- | :--- |
| `Security` run `50738997705` | **success** | **Gitleaks** 8.30.1 (job `156569610631`): **PASS** · 2 commits, ~62 389 bytes, `no leaks found`. **Semgrep** 1.190.0 (job `156569611062`): **PASS** · baseline `5d095f8`, 8 targets, 217 regras executadas (1145 carregadas), **0 findings (0 ERROR)**. **Trivy** 0.77.0 (job `156569610974`): **PASS** · `fs --scanners vuln,secret,misconfig --severity CRITICAL,HIGH --exit-code 1` → relatório JSON com 1 target `lang-pkgs` (`package-lock.json`, tipo npm): **0 vulns / 0 secrets / 0 misconfig**; SBOM CycloneDX com **360 componentes**; guard fail-closed (`targets ≥ 1 ∧ components ≥ 1`) OK |
| `CI` run `50738997712` · `Escopo do gate` (job `156571376751`) | success | `full=true content_only=false` — "PR com código — suíte integral" |
| `CI` · `Qualidade & Segurança` (job `156571377861`) | **FAILURE** | `node scripts/check-shared-pin.mjs` → `exit 1`: `estudemarxismo/site: 1.5.0` × `estudemarxismo/cms: 1.4.0`. Passos seguintes **não executados** por fail-fast (zod único, `npm audit`, `npm audit signatures`, `lint`, `astro check`, unit) — cobertos no ambiente do revisor (tabela acima). Ver condição (a) do GATE 2 |
| `CI` · `E2E & A11y (shard 1/2)` (job `156571449012`) | success | **66 passed** (1.1 m) |
| `CI` · `E2E & A11y (shard 2/2)` (job `156571426219`) | success | **65 passed** (1.3 m) — total **131** |
| `CI` · `Lighthouse CI (mobile)` (job `156571375045` attempt 2 · `156569690402` attempt 1) | **FAILURE** | 4 URLs × 3 amostras; só `/analises/` falha: `largest-contentful-paint` esperado `<= 4500`, obtido **`4505.303`** (`4505.3875, 4505.303, 4506.5651`); attempt 1: **`4505.503`** (`4508.3813, 4505.5029, 4506.0416`). Demais 3 URLs (`/`, `/estudo/o-capital-a-mercadoria/`, `/glossario/`) passam. Ver M1 e §"Regressão zero" |
| `CI` · `Content-only` / `Smoke pós-merge` | skipped | não se aplicam (PR de código; `main` não é o alvo) |
| `Preview` run `50738997672` · `Build & Upload preview version` (job `156569610646`) | success | preview do Worker (`wrangler versions upload`) publicado; comentário com URL no PR |

### Regressão zero e "extração sem mudança de saída"

- **Extração sem mudança de saída**: `buildMilestoneFromExplicit` (novo `src/lib/timeline-milestones.ts:112-170`) reproduz o mapeamento inline que vivia em `index.astro` — mesma cadeia de fallback do CTA (`texto → análise → trilha → conceito → null`), mesmo `subtitle`, mesmo `highlightConcept` (com o `?? cat.title` inalcançável preservado, spec §9 P5) e mesmo isotype. Coberto por teste de igualdade estrutural do objeto (`tests/unit/timeline-milestones.test.ts:587-688`) e pelos fallbacks (`:645-687`).
- **Build base × head** (`5d095f8` em worktree próprio com `npm ci` + `npm run build`; head no worktree do revisor): 200 arquivos no `dist`. Normalizando apenas o **timestamp do rodapé** (`build …Z`) e o **`uid` aleatório do `<astro-island>`** (gerados a cada build em qualquer branch, inclusive na `main`), **194/200 arquivos são idênticos**; os 6 diferentes são `linha-do-tempo/index.html` e o índice Pagefind dessa página (4 arquivos renomeados por hash de conteúdo + `pagefind-entry.json`). **`_astro/` 63/63 com sha256 idêntico** ⇒ **zero byte de JS/CSS novo no cliente**. `/analises/index.html` e todas as demais páginas são idênticas em conteúdo (só variam `uid`/timestamp).
- **Payload da página**: `dist/linha-do-tempo/index.html` 179 467 → 186 601 chars (**+7 134 B brutos**), **gzip 26 781 → 27 522 B (+741 B)** — o objeto do marco aparece no HTML 4× (props da ilha, card desktop, item mobile, `<noscript>`). Spec §3.2 estimava "≈1–2 KB antes do gzip" para o objeto; o delta observado é compatível com a renderização repetida e sem custo de runtime (0 JS novo).
- **Warnings de build**: idênticos base × head — 1 `[WARN] [content] Entry glossario → classico was not found.` (em `/estudo/texto-classsico-1/`) + 1 warning do otimizador de CSS, ambos pré-existentes; **nenhum warning novo**.
- **`<noscript>` (B13)**: no HTML do head, `Índice completo de marcos (13)` e o item do derivado presente (`src/pages/linha-do-tempo/index.astro:70-90`).

### Piloto D1, a11y/UX e contratos de exibição

- **D1 nos 2 MDX** (conferido em `src/content/textos/pt-br/`): `a-guerra-civil-na-franca.mdx` — `destacar_na_timeline: true` + `timeline_meta: { titulo_curto: 'A Guerra Civil na França' (24 chars), local_publicacao: 'Londres, jun. 1871', conceito_destaque: 'Estado Operário & Democracia Direta' (35 chars) }` (dentro do guia editorial §4.5: ≤28 e ≤40); `manifesto-do-partido-comunista.mdx` — só `destacar_na_timeline: true`. Nenhuma outra frontmatter alterada; `revisao_direitos_autorais: true` preservado nos dois.
- **Dedupe (R3/B3)**: `manifesto-do-partido-comunista` ∈ `relacionados` de `1848-manifesto-comunista.json:14` (e de outros 5 JSONs) ⇒ `explicitLinkedTextSlugs` contém o id; o derivado não é emitido. HTML do head: **0** ocorrências de `data-milestone-slug="manifesto-do-partido-comunista"` / `data-mobile-milestone=…`; **13** `data-milestone-slug` (12 explícitos + `a-guerra-civil-na-franca`); **13** `data-mobile-milestone`.
- **Contador (R12)**: HTML renderiza `13 marcos · 8 teóricos · 5 históricos` (12 explícitos = 7 teóricos + 5 históricos; +1 derivado `teorico`). `resolveInitialMilestoneSlug` intacto (default `1867-o-capital-livro-1`; E2E prova `#manifesto-do-partido-comunista` caindo no padrão — U1 aceita no GATE 1).
- **UX (D2 · sem selo · sem string nova)**: nenhum componente, token ou string nova para o leitor — `src/components/**` e `src/styles/**` fora do diff; o derivado usa o card, a lista mobile, o painel "Síntese Visual" e o Explorador ISOTYPE existentes (`data-track="teorico"`, `data-synced` para o par dialético). CTA `Ler obra completa` + `ArrowRight` decorativa (já existente). O único literal novo no código é `'Ler obra completa'` dentro do construtor (mesmo label já usado pelo explícito em `index.astro`).
- **A11y**: `tests/e2e/timeline.spec.ts:258-271` roda axe-core nos 3 temas (`papel`/`dark`/`sepia`) **com o derivado no DOM** (assert `[data-milestone-slug="a-guerra-civil-na-franca"]` 1×) → 0 violações críticas/sérias; mobile 375 px sem overflow com o derivado expandido (`:135-184`); o derivado é mais um `button[aria-pressed]` na ordem natural do DOM (sem `tabindex`/atalho novo).

### Conferência item a item

| Item | Exigência | Verificação do revisor | Evidência (`path:linha`) | Situação |
| :--- | :--- | :--- | :--- | :--- |
| §2.1 entrada | `textoSchema` 1.5.0 com `destacar_na_timeline` (default `false`) e `timeline_meta` opcional | Pin `1.5.0` exato em `package.json:26` + lock; `npm ci` resolveu `@estudemarxismo/shared@1.5.0` com `timelineMetaSchema` no `dist`; R1/R11/B5–B7 verdes | `package.json:26`, `tests/unit/content-schemas.test.ts:241-460` | OK |
| §2.1 / R9 / B5 / B6 | `timeline_meta` estrito (5 campos), exige a flag; `href`/`slug`/`ano`/`categoria`/`relacionados`/`trilha_temporal`/`titulo_corto` rejeitados | Testes negativos no consumidor (B5 flag `false`/ausente com issue em `timeline_meta`; B6 7 chaves com `unrecognized_keys`; tipos não booleanos/objeto) + produto já aprovado na rodada 1 | `tests/unit/content-schemas.test.ts:276-346` | OK |
| §2.1 / B7 | `explorador_isotype` reusa `timelineIsotypeSchema` (workday `horas_necessarias < total_horas`) | B7: workday 8/8 falha em `timeline_meta.explorador_isotype.horas_necessarias`; variante desconhecida; sequence 2/5 etapas; polarity válido aceito | `tests/unit/content-schemas.test.ts:348-447` | OK |
| R1 | Texto sem os campos novos continua válido (`false` / `undefined`) | R1 + B1 no `site` (flag preservada com 1.5.0); `npm test` verde com os 11 MDX atuais | `tests/unit/content-schemas.test.ts:242-256` | OK |
| R2 / R13 / B2 / B8 | Derivado só se `flag true ∧ status publicado ∧ idioma pt-br ∧ não deduplicado`; `content-store` intocado | `buildTimelineMilestones` aplica o filtro (`timeline-milestones.ts:258-266`); testes cobrem `rascunho`, `arquivado`, `excluido`, `idioma es/en`, flag `false`/ausente e caso-controle; `content-store.ts` fora do diff | `src/lib/timeline-milestones.ts:258-266`, `src/lib/content-store.ts:39-41`, `tests/unit/timeline-milestones.test.ts:327-357` | OK |
| R3 / B3 | Dedupe: união de `relacionados` dos explícitos publicados; explícito vence | `collectExplicitLinkedTextSlugs` (`:85-95`); testes de dedupe e de "flag do deduplicado não suprime outro derivado"; acervo real: `manifesto` deduplicado, `a-guerra` emitido; E2E/DOM 0 cards do deduplicado | `src/lib/timeline-milestones.ts:85-95, 254-266`, `tests/unit/timeline-milestones.test.ts:359-417`, `tests/unit/content-repository-integrity.test.ts:188-215`, `tests/e2e/timeline.spec.ts:201-205` | OK |
| R4 | `slug` = `id` do texto; `year` = `ano`; `endYear` = `undefined`; `track` fixo `'teorico'` | Código (`:196, 208-210, 216`) + testes (incl. mutação "endYear=ano" vermelha); slug nunca vem de `timeline_meta` | `src/lib/timeline-milestones.ts:196-216`, `tests/unit/timeline-milestones.test.ts:132-163` | OK |
| R5 | Mapeamento `timeline_meta` → campo do texto → default (tabela §3.1) | Todos os elos cobertos: `shortTitle` (3 níveis), `subtitle` (`formatAuthorsList(autores)` × `autor`), `summary`, `category*`/`token`, `publicationPlace` (meta × `String(ano)`), `highlightConcept` (meta × conceitos unidos × `cat.title` — B9), `impact` (meta × `cat.description`), `concepts`, `relatedWorks`, `relatedTimelineSlugs`, `primaryCta`, `isotype`; mutações R5 vermelhas | `src/lib/timeline-milestones.ts:205-233`, `tests/unit/timeline-milestones.test.ts:170-290` | OK |
| R6 | `primaryCta` = `{ label: 'Ler obra completa', href: resolveNodeHref('texto', slug) }`, nunca do frontmatter | Código `:229`; teste com e sem relacionados (não troca por "Ler guia relacionado" mesmo com análise relacionada); E2E `href="/estudo/a-guerra-civil-na-franca/"`; mutação CTA vermelha | `src/lib/timeline-milestones.ts:229`, `src/lib/content-graph.ts:105-118`, `tests/unit/timeline-milestones.test.ts:292-325`, `tests/e2e/timeline.spec.ts:216-218` | OK |
| R7 | `isotype` = `timeline_meta.explorador_isotype ?? buildFallbackIsotype("{ano} · {shortTitle}", 'teorico', cat.title)` (template literal) | Código `:230-232`; testes: custom, fallback com `meta.titulo_curto`, fallback com `titulo_curto` do texto, fallback com título completo; mutação vermelha | `src/lib/timeline-milestones.ts:230-232`, `tests/unit/timeline-milestones.test.ts:151-154, 209-238` | OK |
| R8 / B15 | Derivado não vira nó/aresta; `graph.nodes.length` = soma das 5 collections; sem `duplicateSlugs` | `content-store.ts` e `content-graph.ts` intocados; teste de integridade com o acervo real: `duplicateSlugs=[]`, `brokenReferences=[]`, `nodes = textos+analises+glossario+trilhas+timeline`, slug do derivado só como `texto:<slug>`, sem `timeline:a-guerra-civil-na-franca` | `tests/unit/content-repository-integrity.test.ts:141-186`, `src/lib/content-store.ts:59-67` | OK |
| R10 / B4 | `sortMilestonesChronologically([...explícitos, ...derivados])`; par dialético sincroniza; sem dedupe por ano | Teste de ordenação modo-6 e insensível à ordem de entrada; `findSynchronizedMilestoneSlugs` bidirecional 1871; E2E par dialético 1871 com `data-synced="true"` nos dois cards; mutação "sem sort" vermelha | `src/lib/timeline-milestones.ts:268`, `tests/unit/timeline-milestones.test.ts:419-461, 508-585`, `tests/e2e/timeline.spec.ts:220-231` | OK |
| R11 | Raiz do `textoSchema` continua strip | Teste R11: `copyrightReviewed*` + chave desconhecida não sobrevivem ao parse; flag/meta preservados | `tests/unit/content-schemas.test.ts:449-460` | OK |
| R12 / B11 | Total = explícitos publicados + derivados elegíveis; `resolveInitialMilestoneSlug` mantém preferência por `1867-o-capital-livro-1` | Acervo real: 12 + 1 = 13 (7+5 explícitos + 1 teórico); HTML contador `13 marcos · 8 teóricos · 5 históricos`; E2E deep-link `#a-guerra-civil-na-franca` e `#manifesto-do-partido-comunista`→padrão | `tests/unit/content-repository-integrity.test.ts:188-215`, `tests/e2e/timeline.spec.ts:128-132, 234-256` | OK |
| B9 / B10 / B16 | Conceitos/relacionados vazios; `autores[]` × `autor`; `relacionados` com slug de timeline | Testes B9 (`highlightConcept = cat.title`, `concepts=[]`), B10 (`Ana e Bruno`/`Ana, Bruno e Carla`), B16 (`relatedTimelineSlugs` × `relatedWorks` sem `timeline`); paridade `formatAuthorsList` 0–4 autores (inclui trim) | `tests/unit/timeline-milestones.test.ts:240-257, 463-506`, `tests/unit/catalog-parity.test.ts:43-61` | OK |
| B12 | Placeholder com flag vira marco (regra editorial) | `texto-classsico-1.mdx` sem a flag; nenhum marco extra (13, não 14); sem trava de código (conforme spec) | `src/content/textos/pt-br/texto-classsico-1.mdx`, contagem no HTML | OK |
| B13 | `<noscript>` inclui o derivado | HTML do head: `Índice completo de marcos (13)` + item do derivado (`index.astro:70-90` usa `milestones`); **sem assert automatizado** → achado S1 (`t_9d67eabc`) | `src/pages/linha-do-tempo/index.astro:70-90`, `dist/linha-do-tempo/index.html` | OK (observação S1) |
| B14 | 3 temas, 320/375 px, reflow; axe 0 violações críticas/sérias; sem componente novo | E2E axe nos 3 temas com o derivado no DOM; mobile 375 sem overflow (com o derivado expandido); `src/components/**` intocado | `tests/e2e/timeline.spec.ts:135-184, 258-271` | OK |
| §8 critérios de aceite (`site`) | Schema, construtor (a–f), integridade do grafo, E2E, a11y, performance, gate de qualidade | Todos cobertos: 44 arquivos / **327 testes passed** (base: 43 / 267), E2E 131; lint/check/build verdes; Lighthouse sem regressão na página (ver M1) | tabelas acima | OK |
| UX §2/§4 (D2) | Sem selo; nenhuma string/componente/token novo; CTA `Ler obra completa` + `ArrowRight` decorativa | Conferido no HTML/componentes: card/lista/painel reutilizados, `ArrowRight` decorativa, nenhum selo, nenhum `data-*` novo | `src/components/**` fora do diff; `dist/linha-do-tempo/index.html` | OK |
| CHANGELOG + bump minor + pin | Entrada em `[Unreleased]` › `Added`; `version` 0.5.1→0.6.0 (minor, feat); pin `1.5.0` exato; convenção do repo (como `123ce48`, v0.5.1) | `CHANGELOG.md:34`, `package.json:3,26`, `package-lock.json`; commits `67c0f90` (feat) + `ca00b22` (chore(release): 0.6.0) | `CHANGELOG.md:34`, `package.json:3,26` | OK |
| Escopo / higiene git | Só 13 arquivos da feature; sem segredo; Conventional Commits pt-BR referenciando `#28`; sem `--no-verify`/force | `git diff --stat`, `gitleaks` (range + árvore) 0 leaks, `git show` dos 2 commits; nenhum arquivo deletado | `git show --stat 67c0f90 ca00b22` | OK |

### Achados da rodada 2

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| M1 | `[MÉDIO]` | `lighthouserc.json:42-51` · `.github/workflows/ci.yml:345-372` (fora do diff) | O check **obrigatório** `Lighthouse CI (mobile)` reprova por margem em `/analises/`: LCP `4505.303` ms (attempt 2) e `4505.503` ms (attempt 1) contra limite `<= 4500` ms; página e assets **idênticos aos da base** (194/200 arquivos de `dist` idênticos; `_astro` 63/63 sha256 iguais). Não é regressão do PR; é baseline da página ~0,1–0,2 % acima do limite nos runners do GitHub — bloqueia merge de PRs não relacionados | jobs `156571375045` (attempt 2) / `156569690402` (attempt 1); §"Regressão zero"; card `t_cbc0162c` |
| S1 | `[SUGESTÃO]` | `tests/e2e/timeline.spec.ts` (sem assert do `<noscript>`) · spec §4 B13 | O índice `<noscript>` (13 marcos, derivado incluído) não é pinado por teste. O revisor conferiu no `dist` do head (`Índice completo de marcos (13)` + item do derivado), mas uma refatoração que voltasse a fonte do índice a `timeline` regrediria B13 em silêncio | `src/pages/linha-do-tempo/index.astro:70-90`; `dist/linha-do-tempo/index.html`; card `t_9d67eabc` |

**Zero `[BLOQUEANTE]`. Zero `[ALTO]`.** Nenhum segredo em claro (gitleaks 0 no range e na árvore; diff sem token/chave). Os dois achados são de instrumentação/infra (M1) e de cobertura de teste de caso de borda (S1); nenhum afeta o comportamento entregue.

### Fechados

Nenhum item — rodada 2 sem achado `[BLOQUEANTE]`/`[ALTO]`, portanto não há fix a mapear (`fechados: []`).

| Achado | Commit | Teste |
| :--- | :--- | :--- |
| — | — | — |

### Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| M1 | `[MÉDIO]` | Lighthouse CI: `/analises/` LCP ~4505 ms vs limite 4500 ms — check obrigatório reprova PR não relacionado; reavaliar margem/baseline ou medição (`lighthouserc.json`) com os números observados | `t_cbc0162c` | @infra |
| S1 | `[SUGESTÃO]` | E2E: pinar o índice `<noscript>` da Linha do Tempo (13 marcos, derivado incluído) — spec B13 | `t_9d67eabc` | @dev |

### O que a rodada 2 reconferiu do produtor

- **Release publicado:** tag anotada `v1.5.0` em `estudemarxismo/schemas` → objeto de tag `3f608b17…` → commit `22d4d4c1c73fd57bbd23b635a5507f7ebf2cc559` ("chore(release): @estudemarxismo/shared 1.5.0 …"), cujo pai é a `main` atual `54e54b31…`. Entre o head aprovado na rodada 1 (`e80cc13`) e o commit de release, `src/content-schemas.ts` difere em **1 linha** de tipagem introduzida pelo commit de lint do repo (`data: parsed.data as Record<string, unknown>` → `data: parsed.data`) — sem mudança de contrato.
- **Pacote instalado:** `npm ci` no head resolveu `@estudemarxismo/shared@1.5.0` (integridade no lock), `dist/content-schemas.js` exporta `timelineMetaSchema`; `npm audit signatures` 510 assinaturas verificadas.
- **Pendências registradas na rodada 1:** `t_251a139e` (M1 Trivy/SBOM no `schemas`), `t_373433af` (S1 lint no `schemas`), `t_e1435086` (S2 teste flag-only no `schemas` — concluído em seguida, `schemas#13`). Nenhuma bloqueia este consumidor.

### Como reproduzir

```bash
cd <repo site>
git worktree add --detach <ws>/site ca00b22626cbb9bbf28a2c82c83a017c1c053e1757e1dc8de6285da138adc92e
cd <ws>/site
export NODE_AUTH_TOKEN=$(gh auth token)   # read:packages (GitHub Packages)
npm ci && npm run lint && npm run check && npm test && npm run build && npm run test:e2e
npm audit --audit-level=high && npm audit signatures
GITHUB_REPOSITORY=estudemarxismo/site SHARED_PIN_GUARD_TOKEN=$(gh auth token) node scripts/check-shared-pin.mjs  # exit 1 até cms#175
gitleaks detect --source . --config .gitleaks.toml --redact --log-opts=5d095f8881552ade74438e503594b6c6f2713c1b9f12ec75c8e1dd61935ffd34..ca00b22626cbb9bbf28a2c82c83a017c1c053e1757e1dc8de6285da138adc92e
gh pr checks 87 --repo estudemarxismo/site
# dist base × head
git -C <repo site> worktree add --detach <ws>/base 5d095f8881552ade74438e503594b6c6f2713c1b9f12ec75c8e1dd61935ffd34
cd <ws>/base && npm ci && npm run build
# normalizar `uid="…"` do <astro-island> e o timestamp do rodapé e comparar sha256 dos 200 arquivos
# RED: base + testes unitários do head
cp <ws>/site/tests/unit/{timeline-milestones,content-schemas,content-repository-integrity,catalog-parity}.test.ts <ws>/base/tests/unit/
cd <ws>/base && npx vitest run tests/unit/timeline-milestones.test.ts tests/unit/content-schemas.test.ts tests/unit/content-repository-integrity.test.ts tests/unit/catalog-parity.test.ts  # 4 files failed, 24 failed / 16 passed
```

### Próximos passos (fora deste parecer)

- **GATE 2 do PR `estudemarxismo/site#87`:** merge **squash** só com autorização do PO, depois de (1) merge de `estudemarxismo/cms#175` e re-run do CI **neste mesmo head** com `Qualidade & Segurança` verde; (2) `Lighthouse CI (mobile)` verde no re-run (ou resolução de `t_cbc0162c`). Este parecer cobre o range `5d095f88..ca00b226` — commit novo de código invalida o veredito e pede nova rodada.
- **`@documentador` (antes do GATE 2):** sincronizar docs afetadas — o frontmatter de `docs/specs/destacar-na-timeline.md` ainda registra `contrato: 1.4.0` (campo do `@arq`; após o bump o contrato consumido é `1.5.0` — decisão de atualizar fica com `@arq`/PO), e conferir `README`/`CHANGELOG` (a linha em `[Unreleased]` já está no PR; a seção `[0.6.0]` é fechada no processo de release).
- **Pendências abertas:** `t_cbc0162c` (M1, @infra), `t_9d67eabc` (S1, @dev). Nenhuma bloqueia o merge além dos checks de CI.

## Rodada 1 — produtor (`estudemarxismo/schemas`, PR #10) — `APROVADO`

> Conteúdo original da rodada 1, mantido integralmente abaixo (títulos rebaixados um nível). Range da rodada 1: `3c477c6183c20d64f87c0ca8a5c7b404aadc98aa..e80cc13bb2f710f5080b03f007f30e1cfa282a81` — veredito `APROVADO` (0 bloqueante, 0 alto, 1 médio, 2 sugestão). O frontmatter no topo deste arquivo é da rodada 2.

### Review @sec — contrato `@estudemarxismo/shared` 1.5.0 (produtor) — `destacar-na-timeline`

- **Card:** `t_85d0f598` — `[sec][site] Review do contrato shared 1.5.0 (produtor) — destacar-na-timeline (site#28)`
- **Repositório revisado:** `estudemarxismo/schemas` — PR `#10` (`main` ← `feat/issue-28-destacar-na-timeline`), head `e80cc13bb2f710f5080b03f007f30e1cfa282a81`
- **Spec:** `docs/specs/destacar-na-timeline.md` (`estudemarxismo/site`, `origin/main` `e4cef21`) — §2.1, §3.1 R9/R11, §4 B5–B7, §5 STRIDE, §8
- **Range congelado:** base `git merge-base origin/main feat/issue-28-destacar-na-timeline` = `3c477c6183c20d64f87c0ca8a5c7b404aadc98aa` .. head `e80cc13bb2f710f5080b03f007f30e1cfa282a81` (1 commit, 3 arquivos)
- **Revisor:** @sec · **Rodada:** 1 · **Data:** 21/12/2026
- **verdict: APROVADO** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 1 `[MÉDIO]`, 2 `[SUGESTÃO]` (todos com card na §Pendências)

> **Escopo deste parecer.** Review do **produtor** do contrato (repo `estudemarxismo/schemas`). A mudança é contrato de dados, não UI — sem `docs/ux`. O review do **consumidor** (`site`: pin `1.5.0`, agregador `src/lib/timeline-milestones.ts`, dedupe, E2E) é card/review próprio; aqui só se audita o contrato que será publicado. O head do PR foi reconferido antes do veredito: `e80cc13bb2f710f5080b03f007f30e1cfa282a81`, `state: OPEN`, `mergeable: MERGEABLE`, `mergeStateStatus: CLEAN`, CI 5/5 verde nesse SHA.

### Escopo do diff (1 commit, 3 arquivos)

| Arquivo | Δ | O que muda |
| :--- | :--- | :--- |
| `src/content-schemas.ts` | +124 / −75 | bloco ISOTYPE movido para antes de `textoSchema`; `refineIsotypeWorkday` extraído; `timelineMetaSchema` + `TimelineMeta` novos; `textoSchema` ganha `destacar_na_timeline` (default `false`) e `timeline_meta` (opcional) com `superRefine` encadeado ao `refineProvenance` |
| `tests/content-schemas.test.ts` | +297 / −0 | 12 casos novos (52 → 64), bloco `describe('destacar-na-timeline — contrato 1.5.0 ...')` em `:395` |
| `CHANGELOG.md` | +18 / −0 | seção `[Unreleased]` › `### Adicionado` |

Fora do diff: `package.json` (sem bump de `version`), `package-lock.json`, `RELEASES.md`, `docs/typedoc-baseline.txt`, `tests/golden-payloads.test.ts` (diff de 0 linhas), `.github/**`.

### Checks determinísticos

Execução do revisor em **worktree isolado** (`…/t_85d0f598/repo-schemas`, detached em `e80cc13`, `git worktree add --detach`), sem tocar no checkout compartilhado. Local: **Node `v26.14.0`**, **npm `11.6.2`** (dentro do `engines: ^24.11.0 || ^26.0.0`); CI: **Node `v24.24.0`**, **npm `11.21.3`** (`ci.yml`, `node-version: 24`). `npm ci` sem `NODE_AUTH_TOKEN` (o repo não depende de pacotes `@estudemarxismo` em `devDependencies`/`dependencies`).

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Instalação | `npm ci` · npm 11.6.2 (local) / 11.21.3 (CI) | `exit 0` · 70 pacotes | `e80cc13` |
| Typecheck | `npm run typecheck` (`tsc -p tsconfig.json --noEmit`) · TypeScript 5.9.3 | `exit 0` | `e80cc13` |
| Testes | `npm test` (`vitest run`) · vitest 4.1.12 | `exit 0` · **4 files / 64 tests passed** (52 baseline + 12 novos) | `e80cc13` |
| Build | `npm run build` (`tsc -p tsconfig.json`) · TypeScript 5.9.3 | `exit 0` | `e80cc13` |
| Tarball | `npm pack --dry-run` · npm 11.6.2 | `exit 0` · **24 arquivos** (20 `dist/` + `package.json` + `README.md` + `CHANGELOG.md` + `LICENSE`), 38,6 kB | `e80cc13` |
| Autodoc (build) | `npm run docs:build` · TypeDoc 0.28.20 | `exit 0` · `Found 0 errors and 2 warnings` (os 2 do baseline) | `e80cc13` |
| Autodoc (gate) | `npm run docs:check` · `scripts/check-typedoc-baseline.mjs` | `exit 0` · `2 no baseline, 2 no código` | `e80cc13` |
| Audit | `npm audit --audit-level=high` · npm 11.6.2 | `exit 0` (CI verde) · 0 high/critical; **2 moderate** pré-existentes (`minimatch` 7.0.0–11.0.7 via `typedoc@0.28.20`) — ver I1 | `e80cc13` |
| Lint | — | `N/A — não instrumentado (card t_373433af)` — o repo `schemas` não tem script `lint` (S1) | `e80cc13` |
| CI `verify` | job 156507452900 · run 50719258186 | `success` · Node 24.24.0, npm 11.21.3, 4 files / 64 tests | `e80cc13` |
| CI `docs` | job 156507453179 · run 50719258186 | `success` · `Found 0 errors and 2 warnings`, `Autodoc sem warning novo (2 no baseline, 2 no código)` | `e80cc13` |
| Semgrep | CI job 156507452908 · semgrep **1.190.0** · `p/default` + `p/secrets` + `p/owasp-top-ten` + `p/typescript`, incremental `--baseline-commit 3c477c6` | **PASS** · 2 targets (`CHANGELOG.md`, `src/content-schemas.ts`), 214 regras, **0 findings (0 ERROR)** | `e80cc13` |
| Trivy | CI job 156507453174 · trivy **0.77.0** · `fs --scanners vuln,secret,misconfig --severity CRITICAL,HIGH --exit-code 1` | **PASS** · 0 vulns / 0 secrets / 0 misconfig — **porém 0 pacotes analisados e SBOM com `components: []`** (devDependencies suprimidas) ⇒ achado **M1** | `e80cc13` |
| Gitleaks (CI) | CI job 156507453181 · gitleaks **8.30.1** · `detect --log-opts=base..head --redact` | **PASS** · 0 leaks (1 commit, ~15,75 KB) | `e80cc13` |
| Gitleaks (revisor) | `gitleaks detect --source . --config .gitleaks.toml --log-opts=3c477c6..e80cc13 --redact` · 8.30.1 | `exit 0` · `no leaks found` (1 commit, 15,75 KB); árvore do head (`--no-git`): `no leaks found` (2,17 MB) | `e80cc13` |
| RED (revisor) | `git archive 3c477c6` + `npx vitest run` (base) e base + `tests/content-schemas.test.ts` do head | base: **4 files / 52 tests passed**; base com os testes do head: **12 failed / 20 passed (32)** — os 12 novos falham sem o código | `3c477c6` |
| Probe independente | `node probe-timeline_meta.mjs` (Node 26.14.0) sobre `dist/content-schemas.js` do head | 15 cenários (P1–P15), todos conforme a spec — tabela abaixo | `e80cc13` |

#### Probe independente (dist compilado do head, não os testes do autor)

| Cenário | Entrada | Resultado observado |
| :--- | :--- | :--- |
| P1 caminho principal | `textoSchema` com `destacar_na_timeline: true`, **sem** `timeline_meta` | `success: true`, flag `true`, `timeline_meta` ausente |
| P2 payload legado | `textoSchema` sem os campos novos | `success: true`, `destacar_na_timeline: false`, `timeline_meta: undefined`, sem a chave no objeto |
| P3a/P3b/P3c meta sem flag | `timeline_meta: { titulo_curto: 'Marco' }` com flag ausente / `false` / meta `{}` + flag `false` | `success: false`, `code: custom`, `path: timeline_meta`, `timeline_meta exige destacar_na_timeline: true` |
| P4 strict (direto) | `timelineMetaSchema` + `href`, `slug`, `titulo_corto`, `ano`, `categoria_principal`, `relacionados`, `trilha_temporal` | todos `success: false`, `unrecognized_keys` nomeando a chave |
| P5 strict (no `textoSchema`) | `destacar_na_timeline: true` + `timeline_meta: { href: … }` | `success: false`, `unrecognized_keys`, `path: timeline_meta` |
| P6 workday inválido no nested | `timeline_meta.explorador_isotype` workday com 12 h de 12 | `success: false`, `path: timeline_meta.explorador_isotype.horas_necessarias`, `horas_necessarias deve ser menor que total_horas…` |
| P7 workday defaults | workday sem `total_horas`/`horas_necessarias` | `success: true`, `total_horas: 12`, `horas_necessarias: 6` |
| P8 raiz strip | `copyrightReviewedBy/ByName/At` + `campo_desconhecido_futuro` | `success: true`, nenhum dos 4 no parse, `timeline_meta` ausente |
| P9 flag não-booleana | `'sim'`, `1`, `null`, `'true'` | `success: false`, `invalid_type`, `path: destacar_na_timeline` |
| P10 meta não-objeto | `'texto'`, `['lista']`, `null`, `3` | `success: false`, `invalid_type`, `path: timeline_meta` |
| P11 `timelineSchema` (regressão) | workday 12 h de 12 | `success: false`, `path: explorador_isotype.horas_necessarias` (mesmo path/mensagem de antes); 7 h de 8: `success: true` |
| P12 `SITE_CONTENT_SCHEMAS` | `Object.keys` | 5 chaves (`textos, analises, glossario, trilhas, timeline`); `SITE_CONTENT_FORMAT` inalterado |
| P13 `validateSiteContentPayload` | `textos` com meta e flag `false` | `success: false`, `fieldErrors.timeline_meta = ['timeline_meta exige destacar_na_timeline: true']` |
| P14 shape/estrito | `Object.keys(timelineMetaSchema.shape)` + chave `foo` | 5 chaves; `foo` rejeitada (`.strict()` efetivo no Zod 4.6.7) |
| P15 poluição de protótipo | `JSON.parse('{"titulo_curto":"Marco","__proto__":{"polluted":"yes"}}')` | `success: false`, `unrecognized_keys: "__proto__"`; `({}).polluted` `undefined` |

O probe é um `.mjs` descartável fora do repo (`…/kanban/workspaces/t_85d0f598/probe-timeline_meta.mjs`); não foi commitado em nenhum dos repos.

### Rodadas

#### Rodada 1 — 2026-12-21 — `APROVADO` (lente: artifact + execução própria)

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| M1 | `[MÉDIO]` | `.github/workflows/security.yml:181-187` (job `trivy-fs`, fora do diff — veio do PR #7) | O `trivy fs` não passa `--include-dev-deps`; o `schemas` só tem `devDependencies`, então o Trivy suprime tudo e termina **verde sem analisar nenhum pacote**; o SBOM sai vazio. O gate Trivy deste repo é vacuamente verde | Log do run 50719258117: `Suppressing dependencies for development and testing. To display them, try the '--include-dev-deps' flag.` + `Number of language-specific files num=1`. Artefatos do run: `trivy-fs-report.json` sem `Results`; `sbom.cdx.json` com `"components": []`. Mitigação existente: `npm audit --audit-level=high` + `npm audit signatures` no job `verify` (`.github/workflows/ci.yml:32-35`), verde em 0 high/critical |
| S1 | `[SUGESTÃO]` | `package.json:32-40` | O repo `schemas` não tem script `lint`; o check `lint` do template de review fica `N/A — não instrumentado` para todo PR do produtor | `package.json` lista `build`, `typecheck`, `test`, `prepublishOnly`, `docs:build`, `docs:check`, `docs:baseline`; `.github/workflows/ci.yml` (job `verify`) roda audit, typecheck, test, build — sem lint |
| S2 | `[SUGESTÃO]` | `tests/content-schemas.test.ts:457-469` | Nenhum caso afirma o **caminho principal**: `destacar_na_timeline: true` **sem** `timeline_meta`. Todos os casos com `true` trazem `timeline_meta` (válido ou inválido) | `grep "destacar_na_timeline: true"` em `tests/content-schemas.test.ts` → linhas 460, 577, 607, 666, todas dentro de payload com `timeline_meta`. O comportamento correto hoje está provado pelo probe P1 (`success: true`). Uma regressão no `superRefine` que exigisse `timeline_meta` com a flag `true` passaria pela suíte do `schemas` |

**Zero `[BLOQUEANTE]`. Zero `[ALTO]`.** Os três achados são de instrumentação/cobertura do repo produtor (M1) e de teste (S1, S2); nenhum deles afeta o contrato entregue nem o consumidor que vai pinar `1.5.0`, e M1/S1 são pré-existentes ao diff.

**Observações informativas (não são achados):**

- **I1** — `npm audit` no head: 2 moderate pré-existentes (`minimatch` 7.0.0–11.0.7 via `typedoc@0.28.20`; GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4), 0 high/critical; `package.json` e `package-lock.json` não mudam no range. Anotado no card `t_251a139e` (M1) para o `@infra` decidir entre documentar ou atualizar o `typedoc`.
- **I2** — O Semgrep incremental varreu 2 arquivos (`CHANGELOG.md`, `src/content-schemas.ts`): o único arquivo de produção alterado está coberto; `tests/` não entra nos targets. Não é lacuna do diff.
- **I3** — `timelineMetaSchema` é um `ZodObject` com check (`superRefine`) no Zod 4.6.7: `.shape` continua acessível e é o que o teste em `:446` usa. Fora de `parse`/`safeParse`, `.shape` não é contrato documentado do pacote — se um major do Zod mudar isso, o teste avisa.

### Fechados

Nenhum item — rodada 1 sem achado `[BLOQUEANTE]`/`[ALTO]`, portanto não há fix a mapear (`fechados: []`).

| Achado | Commit | Teste |
| :--- | :--- | :--- |
| — | — | — |

### Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| M1 | `[MÉDIO]` | Trivy fs do `schemas` analisa 0 pacotes (devDependencies suprimidas) e SBOM `components: []`; avaliar `--include-dev-deps` (ou documentar a decisão no workflow/AGENTS) e os 2 moderate de `minimatch` via `typedoc` | `t_251a139e` | @infra |
| S1 | `[SUGESTÃO]` | `schemas` sem script `lint` (eslint) — check `lint: N/A` em todo review do produtor | `t_373433af` | @infra |
| S2 | `[SUGESTÃO]` | Cobrir com teste o caminho principal `destacar_na_timeline: true` sem `timeline_meta` em `tests/content-schemas.test.ts` | `t_e1435086` | @dev |

### Conferência item a item contra a spec

| Item da spec | Exigência | Verificação do revisor | Evidência | Situação |
| :--- | :--- | :--- | :--- | :--- |
| §2.1 contrato proposto | `timelineMetaSchema` com 5 campos opcionais + `.strict()` | Bloco literal em `src/content-schemas.ts:343-352`; probe P4/P5 (7 chaves proibidas + typo) e P14 (shape 5 chaves, `foo` rejeitada); teste `:446-455` | `src/content-schemas.ts:343-352`, `tests/content-schemas.test.ts:446` | OK |
| §2.1 / R9 | `timeline_meta` preenchido com `destacar_na_timeline !== true` ⇒ issue em `path: ['timeline_meta']` com a mensagem exata, encadeado ao `refineProvenance` | `superRefine` em `:386-394` chama `refineProvenance(data, ctx)` e adiciona o issue; probe P3a/P3b/P3c (ausente, `false`, meta `{}`); P13 `fieldErrors.timeline_meta`; teste `:555-567` prova as duas issues coexistem | `src/content-schemas.ts:386-394`, `tests/content-schemas.test.ts:524-567` | OK |
| §2.1 / B5 | Flag ausente ou `false` com `timeline_meta` ⇒ build falha | Probes P3a/P3b/P3c; testes `:524-553`; `validateSiteContentPayload` devolve `fieldErrors.timeline_meta` | idem | OK |
| §2.1 / B6 / R9 | Chave desconhecida em `timeline_meta` (inclui `href`, `slug`, `titulo_corto`, `ano`, `categoria_principal`, `relacionados`, `trilha_temporal`) ⇒ erro, não descarte | Probes P4/P5/P15; testes `:569-601`; allowlist não declara nenhum campo de vínculo/identidade | `src/content-schemas.ts:343-352`, `tests/content-schemas.test.ts:569-601` | OK |
| §2.1 / B7 | `explorador_isotype` reusa `timelineIsotypeSchema` e o refinamento `horas_necessarias < total_horas` no nested | `timelineMetaSchema.superRefine(refineIsotypeWorkday)` em `:352`; `refineIsotypeWorkday` em `:312-328` (path `explorador_isotype.horas_necessarias`, mesma mensagem do `timelineSchema`); probe P6 (path completo com prefixo `timeline_meta`), P7 (defaults 12/6), P11 (regressão do `timelineSchema`); testes `:603-653` | `src/content-schemas.ts:304-328, 352, 534-537` | OK |
| §2.1 / R11 | Raiz do `textoSchema` continua NÃO-estrita (strip) — `copyrightReviewed*` descartados | `.strict()` só em `timelineMetaSchema:351`; `textoSchema` em `:357-395` sem `strict`/`strictObject`; probe P8 (campos de auditoria + campo desconhecido futuro fora do parse); teste `:676-690` | `src/content-schemas.ts:351, 357-395`, `tests/content-schemas.test.ts:676` | OK |
| §2.1 ordem de declaração | Mover bloco ISOTYPE (ou `textoSchema`) sem mudar export/assinatura | Diff: `:248-310` (antes depois de `analiseSchema`) movido para antes de `textoSchema:357`; `timelineIsotypeSchema`, `TimelineIsotypeConfig`, `IsotypeIconKind` mantêm nome, tipo e ordem de export; `timelineSchema:515-537` troca o bloco inline por `refineIsotypeWorkday(data, ctx)` com path/mensagem idênticos (probe P11) | `git diff 3c477c6..e80cc13 -- src/content-schemas.ts` | OK |
| §2.1 aditivo puro | Nenhum campo existente muda de tipo/obrigatoriedade/default; `SITE_CONTENT_SCHEMAS`/`SITE_CONTENT_FORMAT` com as 5 chaves | Diff de `textoSchema`: só +2 campos com jsdoc e o `superRefine` encadeado; P12: 5 chaves e format inalterado; P2: payload legado válido com `false`/ausente; golden payloads com diff de 0 linhas e 6 testes verdes | `src/content-schemas.ts:381-384, 541-553`, `tests/golden-payloads.test.ts` | OK |
| §8 critérios de aceite (parte `schemas`) | Aceita sem os campos novos; aceita `true` + `timeline_meta` válido; rejeita meta sem flag, chave desconhecida, flag não booleana, `explorador_isotype` workday inválido; `SITE_CONTENT_SCHEMAS` 5 chaves; golden payloads verdes | Todos cobertos pela suíte nova (`:433-690`) e reproduzidos pelo probe (P1–P15); RED provado: base com os testes do head = 12 failed / 20 passed | `tests/content-schemas.test.ts:395-690` | OK |
| Task / AGENTS.md §4–§5.4 | `CHANGELOG.md` em `[Unreleased]` › `### Adicionado`; sem bump de `version`, sem `RELEASES.md`, sem tag/release neste PR | Diff `CHANGELOG.md:14-31`; `git show e80cc13:package.json` → `"version": "1.4.0"`; `git diff 3c477c6 e80cc13 -- RELEASES.md` → 0 linhas; `git ls-remote --tags origin` só até `v1.4.0`; texto do CHANGELOG confere com o comportamento provado (5 campos, `.strict()`, path do refino, raiz strip, 5 chaves) | `CHANGELOG.md:14-31` | OK |
| Autodoc / docs consumíveis | Export novo com TSDoc e `@example` fiel | `timelineMetaSchema` tem docblock com allowlist e `@example` (`:329-342`); `TimelineMeta` documentado (`:354`); `docs:build` gera `docs/api/variables/timelineMetaSchema.html` e `docs/api/types/TimelineMeta.html`; `docs:check` sem warning novo (2/2 baseline) | `src/content-schemas.ts:329-355`, `docs/typedoc-baseline.txt` | OK |
| Escopo | Só `src/content-schemas.ts`, `tests/content-schemas.test.ts`, `CHANGELOG.md` | `git show --stat e80cc13` = 3 arquivos; nenhum workflow, dependência, lockfile ou `docs/api` versionado | `git show --stat e80cc13` | OK |

### LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Sem tratamento novo: o contrato só adiciona metadados editoriais **públicos** ao schema Zod de um texto do portal (título curto, local de publicação, conceito de destaque, impacto, diagrama). Nenhuma coleta de dado de leitor, cookie, analytics, `localStorage` ou chamada de rede — o schema é avaliado em build/teste |
| 2 | Minimização | `OK` (reforçada) | Allowlist estrita de 5 campos (`.strict()`): só o necessário para o marco da Linha do Tempo; `href`, `slug`, `ano`, `categoria_principal`, `relacionados`, `trilha_temporal` são **rejeitados** (probe P4/P5), não descartados em silêncio |
| 3 | PII em logs/URLs/analytics | `OK` | Nenhum log, URL ou telemetria nova no diff. `timeline_meta` não aceita campo de auditoria/PII; a raiz do `textoSchema` segue *strip* (probe P8), então `copyrightReviewedBy/ByName/At` continuam descartados no parse — o contrato não expõe nem retém esses campos |
| 4 | Dado de menor (*best interest*) | `N/A` | `N/A — sem coleta de dado de menor no portal`; o contrato não tem campo de autor, leitor ou idade — só texto editorial revisado |
| 5 | Retenção e descarte | `N/A` | Nenhum dado novo persistido: o schema roda em build/teste e não grava estado; o conteúdo vive versionado em git como qualquer MDX do portal |
| 6 | Direitos do titular | `N/A` | Nenhum titular novo (não há pessoa identificada nos campos); o conteúdo é obra editorial pública |
| 7 | Fixtures e ambientes não-produção | `OK` | Os 12 testes novos e o probe usam dados sintéticos (`https://exemplo.test`, `'Revisor de Teste'`, títulos genéricos); nenhum nome, e-mail, documento ou token real. Diff sem PII; Gitleaks 0 leaks no range e na árvore do head |

### STRIDE

`risco_provisorio: alto` (spec §5, `contrato_cross_repo: true`) ⇒ STRIDE completo. Superfície deste range: contrato Zod novo consumido pelo `site` (e indiretamente pelo `cms` via `SITE_CONTENT_SCHEMAS`/`validateSiteContentPayload`). Nada autenticado, financeiro ou persistente do leitor.

| Categoria | Ameaça | Mitigação verificada | Evidência (`path:linha`) / teste | Situação |
| :--- | :--- | :--- | :--- | :--- |
| **S** — Falsificação (Spoofing) | Um PR de conteúdo ou payload de publish marca `destacar_na_timeline: true` em texto indevido para promovê-lo a "Marco Teórico" sem curadoria | O contrato **não confere autoridade**: valida forma, não autoria. Quem pode marcar continua sendo o PR revisado do repo ou o publish autenticado do CMS (fora deste diff); o marco derivado não cria identidade nem rota própria no contrato. O encadeamento com `refineProvenance` preserva as regras de proveniência do texto | `src/content-schemas.ts:386-394`; probe P3a/P3b/P3c; teste `:555-567` | OK (controle de conteúdo é do `site`/CMS; ver §Próximos passos) |
| **T** — Adulteração (Tampering) | Frontmatter tenta contrabandear `href`/`slug`/categoria/relacionados/HTML para dentro do marco | Allowlist **estrita** de 5 campos; chave desconhecida é `unrecognized_keys` (inclui `href`, `slug`, `titulo_corto`, `ano`, `categoria_principal`, `relacionados`, `trilha_temporal` e `__proto__`); `timeline_meta` não declara nenhum campo de vínculo/identidade; strings são texto puro (sem `href`/`url` no contrato) | `src/content-schemas.ts:343-352`; probes P4/P5/P15; testes `:569-601` | OK |
| **R** — Repúdio (Repudiation) | Não se sabe quem tornou um texto marco, ou se foi automático | O contrato é puro e determinístico: sem estado, sem I/O, sem efeito colateral — o parse é função do payload. A autoria fica no histórico git do frontmatter (PR/commit), não num arquivo paralelo | `src/content-schemas.ts:312-395` (nenhum I/O); probe roda só sobre o `dist/` | OK |
| **I** — Vazamento de dados (Information disclosure) | Campos de auditoria/PII (`copyrightReviewed*`) ou chaves não declaradas acabarem aceitos pelo schema e publicados | Raiz do `textoSchema` continua *strip* (não-estrita): `copyrightReviewedBy/ByName/At` e qualquer campo desconhecido saem do parse (probe P8, teste `:676-690`). `timeline_meta` é allowlist de campos públicos por desenho e rejeita o resto em vez de descartar | `src/content-schemas.ts:351, 357-395`; probe P8; teste `:676` | OK |
| **D** — Negação de serviço (Denial of service) | `timeline_meta` gigante, `etapas` enormes ou muitos textos destacados inflarem o parse/build | Estrutura fechada (5 campos) com bounds numéricos (`total_horas` 4–16, `horas_necessarias` 1–15, `quantidade` 1–8, `etapas` 3–4, `min(2)` nas strings); sem I/O, sem recursão, custo O(1) por texto. Residual: strings sem `max` — decisão herdada do schema (`titulo`/`resumo` também não têm), mitigada pela revisão editorial do PR de conteúdo | `src/content-schemas.ts:248-352`; probe P7; teste `:631-653` | OK |
| **E** — Elevação de privilégio (Elevation of privilege) | Frontmatter tenta forjar identidade/rota/categoria, criar nó no grafo, ou o contrato novo quebra o publish do CMS | Nenhum campo de identidade/rota no contrato; nenhum export removido; a raiz **não** vira strict (preserva o descarte de auditoria de que o publish do CMS depende); `SITE_CONTENT_SCHEMAS`/`SITE_CONTENT_FORMAT` mantêm 5 chaves; a única regra global nova é a rejeição de `timeline_meta` sem flag | `src/content-schemas.ts:381-394, 541-553`; probe P12; teste `:433-445` | OK |

**Riscos residuais (não bloqueiam o produtor):** (1) `destacar_na_timeline`/`timeline_meta` só passam a valer no consumidor com o pin `1.5.0` — antes disso o campo é descartado em silêncio (spec §4 B1), o que obriga a ordem de release descrita abaixo; (2) `timeline_meta` não aceita `href`/`slug` por desenho, então não há como sobrescrever link pelo frontmatter — se o `site` precisar de vínculo novo, será contrato novo; (3) a cobertura de dependências do repo `schemas` pelo Trivy é zero até o card `t_251a139e` (M1).

### Como reproduzir

```bash
# worktree isolado no head do PR (não toca checkout compartilhado)
git -C <repo schemas> worktree add --detach <ws>/repo-schemas e80cc13bb2f710f5080b03f007f30e1cfa282a81
cd <ws>/repo-schemas
npm ci && npm run typecheck && npm test && npm run build && npm pack --dry-run
npm run docs:build && npm run docs:check
gitleaks detect --source . --config .gitleaks.toml \
  --log-opts=3c477c6183c20d64f87c0ca8a5c7b404aadc98aa..e80cc13bb2f710f5080b03f007f30e1cfa282a81 --redact
gh pr checks 10 --repo estudemarxismo/schemas        # 5 checks no head e80cc13
gh run download 50719258117 --repo estudemarxismo/schemas   # gitleaks, semgrep, trivy
# RED: base sem o código + testes do head
git archive 3c477c6183c20d64f87c0ca8a5c7b404aadc98aa | tar -x -C <ws>/base-schemas
# junction node_modules -> <ws>/repo-schemas/node_modules; copiar tests/content-schemas.test.ts do head
cd <ws>/base-schemas && npx vitest run tests/content-schemas.test.ts   # 12 failed / 20 passed
```

### Próximos passos (fora deste parecer)

- **GATE 2 do PR estudemarxismo/schemas#10:** merge **squash** só com autorização do PO; este parecer cobre o range `3c477c6..e80cc13` — commit novo de código invalida o veredito e pede nova rodada.
- **Release (aprovação própria do PO, AGENTS.md §3/§5.3):** tag anotada `v1.5.0` no SHA aprovado da `main` → `release.yml` → GitHub Packages; `@documentador` fecha a seção `[1.5.0]` do `CHANGELOG.md`, bumpa `version` e adiciona a linha no `RELEASES.md`.
- **Consumidores, nesta ordem:** bump do pin no `cms` (`apps/api` + `apps/web`) → PR `feat/issue-28` no `site` (pin `1.5.0` + `src/lib/timeline-milestones.ts` + dedupe + testes + 2 MDX de piloto). `scripts/check-shared-pin.mjs` compara os pins das duas `main`: `site` antes de `cms` deixa o CI vermelho.
- **Pendências abertas:** `t_251a139e` (M1, @infra), `t_373433af` (S1, @infra), `t_e1435086` (S2, @dev). Nenhuma delas bloqueia o merge do contrato.
