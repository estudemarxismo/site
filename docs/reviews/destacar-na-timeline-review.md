---
feature: destacar-na-timeline
issue: "#28"
range: 3c477c6183c20d64f87c0ca8a5c7b404aadc98aa..e80cc13bb2f710f5080b03f007f30e1cfa282a81
reviewed_at: 2026-12-21T00:18:00-03:00
verdict: APROVADO
rounds: 1
findings:
  bloqueante: 0
  alto: 0
  medio: 1
  sugestao: 2
checks:
  tests: PASS
  lint: N/A
  semgrep: PASS
  trivy: PASS
  gitleaks: PASS
fechados: []
---

# Review @sec — contrato `@estudemarxismo/shared` 1.5.0 (produtor) — `destacar-na-timeline`

- **Card:** `t_85d0f598` — `[sec][site] Review do contrato shared 1.5.0 (produtor) — destacar-na-timeline (site#28)`
- **Repositório revisado:** `estudemarxismo/schemas` — PR `#10` (`main` ← `feat/issue-28-destacar-na-timeline`), head `e80cc13bb2f710f5080b03f007f30e1cfa282a81`
- **Spec:** `docs/specs/destacar-na-timeline.md` (`estudemarxismo/site`, `origin/main` `e4cef21`) — §2.1, §3.1 R9/R11, §4 B5–B7, §5 STRIDE, §8
- **Range congelado:** base `git merge-base origin/main feat/issue-28-destacar-na-timeline` = `3c477c6183c20d64f87c0ca8a5c7b404aadc98aa` .. head `e80cc13bb2f710f5080b03f007f30e1cfa282a81` (1 commit, 3 arquivos)
- **Revisor:** @sec · **Rodada:** 1 · **Data:** 21/12/2026
- **verdict: APROVADO** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 1 `[MÉDIO]`, 2 `[SUGESTÃO]` (todos com card na §Pendências)

> **Escopo deste parecer.** Review do **produtor** do contrato (repo `estudemarxismo/schemas`). A mudança é contrato de dados, não UI — sem `docs/ux`. O review do **consumidor** (`site`: pin `1.5.0`, agregador `src/lib/timeline-milestones.ts`, dedupe, E2E) é card/review próprio; aqui só se audita o contrato que será publicado. O head do PR foi reconferido antes do veredito: `e80cc13bb2f710f5080b03f007f30e1cfa282a81`, `state: OPEN`, `mergeable: MERGEABLE`, `mergeStateStatus: CLEAN`, CI 5/5 verde nesse SHA.

## Escopo do diff (1 commit, 3 arquivos)

| Arquivo | Δ | O que muda |
| :--- | :--- | :--- |
| `src/content-schemas.ts` | +124 / −75 | bloco ISOTYPE movido para antes de `textoSchema`; `refineIsotypeWorkday` extraído; `timelineMetaSchema` + `TimelineMeta` novos; `textoSchema` ganha `destacar_na_timeline` (default `false`) e `timeline_meta` (opcional) com `superRefine` encadeado ao `refineProvenance` |
| `tests/content-schemas.test.ts` | +297 / −0 | 12 casos novos (52 → 64), bloco `describe('destacar-na-timeline — contrato 1.5.0 ...')` em `:395` |
| `CHANGELOG.md` | +18 / −0 | seção `[Unreleased]` › `### Adicionado` |

Fora do diff: `package.json` (sem bump de `version`), `package-lock.json`, `RELEASES.md`, `docs/typedoc-baseline.txt`, `tests/golden-payloads.test.ts` (diff de 0 linhas), `.github/**`.

## Checks determinísticos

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

### Probe independente (dist compilado do head, não os testes do autor)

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

## Rodadas

### Rodada 1 — 2026-12-21 — `APROVADO` (lente: artifact + execução própria)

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

## Fechados

Nenhum item — rodada 1 sem achado `[BLOQUEANTE]`/`[ALTO]`, portanto não há fix a mapear (`fechados: []`).

| Achado | Commit | Teste |
| :--- | :--- | :--- |
| — | — | — |

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| M1 | `[MÉDIO]` | Trivy fs do `schemas` analisa 0 pacotes (devDependencies suprimidas) e SBOM `components: []`; avaliar `--include-dev-deps` (ou documentar a decisão no workflow/AGENTS) e os 2 moderate de `minimatch` via `typedoc` | `t_251a139e` | @infra |
| S1 | `[SUGESTÃO]` | `schemas` sem script `lint` (eslint) — check `lint: N/A` em todo review do produtor | `t_373433af` | @infra |
| S2 | `[SUGESTÃO]` | Cobrir com teste o caminho principal `destacar_na_timeline: true` sem `timeline_meta` em `tests/content-schemas.test.ts` | `t_e1435086` | @dev |

## Conferência item a item contra a spec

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

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Sem tratamento novo: o contrato só adiciona metadados editoriais **públicos** ao schema Zod de um texto do portal (título curto, local de publicação, conceito de destaque, impacto, diagrama). Nenhuma coleta de dado de leitor, cookie, analytics, `localStorage` ou chamada de rede — o schema é avaliado em build/teste |
| 2 | Minimização | `OK` (reforçada) | Allowlist estrita de 5 campos (`.strict()`): só o necessário para o marco da Linha do Tempo; `href`, `slug`, `ano`, `categoria_principal`, `relacionados`, `trilha_temporal` são **rejeitados** (probe P4/P5), não descartados em silêncio |
| 3 | PII em logs/URLs/analytics | `OK` | Nenhum log, URL ou telemetria nova no diff. `timeline_meta` não aceita campo de auditoria/PII; a raiz do `textoSchema` segue *strip* (probe P8), então `copyrightReviewedBy/ByName/At` continuam descartados no parse — o contrato não expõe nem retém esses campos |
| 4 | Dado de menor (*best interest*) | `N/A` | `N/A — sem coleta de dado de menor no portal`; o contrato não tem campo de autor, leitor ou idade — só texto editorial revisado |
| 5 | Retenção e descarte | `N/A` | Nenhum dado novo persistido: o schema roda em build/teste e não grava estado; o conteúdo vive versionado em git como qualquer MDX do portal |
| 6 | Direitos do titular | `N/A` | Nenhum titular novo (não há pessoa identificada nos campos); o conteúdo é obra editorial pública |
| 7 | Fixtures e ambientes não-produção | `OK` | Os 12 testes novos e o probe usam dados sintéticos (`https://exemplo.test`, `'Revisor de Teste'`, títulos genéricos); nenhum nome, e-mail, documento ou token real. Diff sem PII; Gitleaks 0 leaks no range e na árvore do head |

## STRIDE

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

## Como reproduzir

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

## Próximos passos (fora deste parecer)

- **GATE 2 do PR estudemarxismo/schemas#10:** merge **squash** só com autorização do PO; este parecer cobre o range `3c477c6..e80cc13` — commit novo de código invalida o veredito e pede nova rodada.
- **Release (aprovação própria do PO, AGENTS.md §3/§5.3):** tag anotada `v1.5.0` no SHA aprovado da `main` → `release.yml` → GitHub Packages; `@documentador` fecha a seção `[1.5.0]` do `CHANGELOG.md`, bumpa `version` e adiciona a linha no `RELEASES.md`.
- **Consumidores, nesta ordem:** bump do pin no `cms` (`apps/api` + `apps/web`) → PR `feat/issue-28` no `site` (pin `1.5.0` + `src/lib/timeline-milestones.ts` + dedupe + testes + 2 MDX de piloto). `scripts/check-shared-pin.mjs` compara os pins das duas `main`: `site` antes de `cms` deixa o CI vermelho.
- **Pendências abertas:** `t_251a139e` (M1, @infra), `t_373433af` (S1, @infra), `t_e1435086` (S2, @dev). Nenhuma delas bloqueia o merge do contrato.
