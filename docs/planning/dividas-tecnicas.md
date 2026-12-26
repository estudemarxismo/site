# Dívidas técnicas — `estudemarxismo/site`

Registro das **dívidas técnicas (DT)** do portal: decisões de adiar ou condicionar trabalho que **não** justificam bloquear a entrega que as originou, mas que precisam de dono, critério de pronto e gatilho objetivo de pagamento. É o espelho, em documentação viva, dos cards do Kanban dos agentes (`t_XXXXXXXX`) — cada DT **existe apenas com um card** (regra do GATE 2: `[MÉDIO]`/`[SUGESTÃO]` só viram pendência com id de card).

> Convenção (regra do PO, 22/12/2026 — "Dívida técnica registrada"): `DT-NNN` é imutável; nunca renumere. Campos: `ID`, **módulo**, **status** (`aberta` | `em_pagamento` | `quitada`), **justificativa/risco** e **gatilho objetivo de pagamento** — mais `origem`, `dono` e `card`. Uma DT paga fica na tabela com `status` `quitada` e a referência do que a pagou.

**Módulo (decisão para este repo):** `estudemarxismo/site` é módulo único — não há workspaces nem pacotes internos —, então a coluna `Módulo` vale `site` em todas as linhas e não se abrem sub-módulos (`docs`, `ci`). O campo existe para filtrar DT quando o registro for agregado com os irmãos `cms` e `schemas`.

| ID | Módulo | Status | Origem | Título | Dono | Card | Gatilho objetivo de pagamento |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| DT-001 | `site` | `quitada` | parecer `pipeline-conteudo` (A6) | Limpar o passivo do markdownlint e instrumentar o gate no `ci.yml`/husky | `@infra` | `t_beb0b5bf` | Disparado em duas etapas, na ordem: (1) **passivo** — `npm run lint:md` acusando passivo sob a política (296 issues em 19 arquivos) → PR docs-only de limpeza ([#119](https://github.com/estudemarxismo/site/pull/119)); (2) **gate** — passivo zerado (`npm run lint:md` = 0 issues) → passo no job `quality` do `ci.yml` + `.husky/pre-commit` ([#128](https://github.com/estudemarxismo/site/pull/128)) |
| DT-002 | `site` | `quitada` | parecer `pipeline-conteudo` (A7) | Citação a `verify-spec-evidence.mjs` (script inexistente) na spec §8 | `@arq` | — | Sem condição futura: pago junto com a correção da spec §8, no PR de origem ([#116](https://github.com/estudemarxismo/site/pull/116), consolidado no [#128](https://github.com/estudemarxismo/site/pull/128)) — citação removida |

## DT-001 — Passivo do markdownlint + instrumentação do gate (`quitada`)

**Módulo:** `site` · **Status:** `quitada` (PRs #119 + #128) · **Dono:** `@infra` · **Card:** `t_beb0b5bf` · **Origem:** parecer `pipeline-conteudo` (A6)

**Justificativa / risco.** O portal passou a ter **política** de lint de Markdown (`.markdownlint-cli2.jsonc`, espelho do `cms`, + script `npm run lint:md`), por causa do achado **A6** do parecer `pipeline-conteudo`. O **gate** (rodar `npm run lint:md` no `ci.yml` e no `.husky/pre-commit`) foi adiado porque o acervo de docs tinha passivo pré-existente sob essa política: **296 issues em 19 arquivos**. Um gate bloqueante nasceria vermelho e travaria qualquer PR de código.

**Gatilho objetivo de pagamento** (dois, na ordem; ambos disparados):

1. **Passivo:** `npm run lint:md` acusando passivo sob a política (296 issues em 19 arquivos) → abrir o PR docs-only de limpeza.
2. **Gate:** passivo zerado na árvore inteira (`npm run lint:md` = 0 issues) → instrumentar o passo `npm run lint:md` no job `quality` do `ci.yml` + no `.husky/pre-commit`.

**Pagamento — 2 PRs, na ordem prevista:**

- **Passivo — PR docs-only [#119](https://github.com/estudemarxismo/site/pull/119):** normalização mecânica (`npx -y markdownlint-cli2@0.24.2 --fix`) de `docs/**` e `CHANGELOG.md` — linhas em branco ao redor de headings/listas/fences, URLs nuas envolvidas em `<...>`, fences com linguagem. Sem reflow de prosa (`MD013` off).
- **Resíduo do `--fix` (composição real):** o `--fix` fechou **289 das 296** e deixou **7 issues em 5 arquivos** — **5× `MD040`** (`docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md:87,193,338`, `docs/UX-RESEARCH-REPORT.md:115`, `README.md:83`), **1× `MD036`** (`CHANGELOG.md:10`) e **1× `MD056`** (`docs/RECONSTRUCAO.md:65:129`). Os 4 fora do relatório histórico foram corrigidos à mão: no #119, `UX-RESEARCH-REPORT` (fence `text`), `CHANGELOG` (negrito → heading) e `RECONSTRUCAO` (escape de `||` na tabela); no #128, `README` (fence `text`). As 3 ocorrências de `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` saíram do escopo pelo `ignores` (referência histórica).
- **Gate — PR de código [#128](https://github.com/estudemarxismo/site/pull/128):** passo `npm run lint:md` no job `quality` do `.github/workflows/ci.yml` e na cadeia do `.husky/pre-commit`; `README.md` (fence `text`) corrigido no mesmo PR.
- **Consolidação ([#116](https://github.com/estudemarxismo/site/pull/116) + [#120](https://github.com/estudemarxismo/site/pull/120) → [#128](https://github.com/estudemarxismo/site/pull/128)):** os dois PRs originais — política + script no #116, gate + `README` no #120 — ficaram `DIRTY` pelo conflito de linhas do `CHANGELOG.md` (`[Unreleased]`) e são **superseded** pelo #128, que reaplica a união num único commit (corpo do #128: "Supersede #116 e #120"). É o #128 que resolve a DT na `main`.
- **Escopo histórico:** `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` é referência histórica e entra em `ignores` do `.markdownlint-cli2.jsonc` — não reformatamos histórico sem confirmação do PO. Reformatar depois é remover a linha do `ignores` e rodar `--fix`.
- **Critério de pronto atingido:** `npm run lint:md` com **0 issues** na árvore inteira **e** passo `npm run lint:md` no job `quality` do `ci.yml` + no `.husky/pre-commit`.
- **Escopo ao lintar arquivos (S1 — parecer `markdownlint-site-review.md`, card `t_068f0dd6`):** os argumentos posicionais do markdownlint-cli2 **somam-se** ao `globs` `["**/*.md"]`, então `npm run lint:md -- <arquivo>` **não** restringe o escopo — roda a árvore inteira (mede o passivo, não "as docs tocadas"). Para lintar **só as docs tocadas** existe o script `npm run lint:md:file -- <arquivos>`, que injeta `--no-globs` (ex.: `npm run lint:md:file -- docs/specs/foo.md docs/bar.md`). Reforçado no comentário do `.markdownlint-cli2.jsonc` e no critério da spec §8.
- **Pin do CLI (S4 — mesmo card):** decisão de **manter `npx -y markdownlint-cli2@0.24.2`** por paridade com `estudemarxismo/cms` (mesmo script `lint:md`, sem `devDependency`). A versão **exata** elimina drift de patch/minor; o `lint:md` roda no job `quality` (após `npm ci`, com cache do npm) e no husky (com `node_modules` presente). **Risco residual aceito:** o `npx -y` resolve/baixa do registry a cada chamada, sem a integridade de lockfile de uma `devDependency` — mitigado pela versão exata (imutável no npm) e pelo cache. **Gatilho de revisão:** se o `cms` migrar o markdownlint-cli2 para `devDependency` exata + `npx --no-install`/`npm exec`, espelhar aqui (paridade acima de escolha local).

## DT-002 — `verify-spec-evidence.mjs` inexistente (`quitada`)

**Módulo:** `site` · **Status:** `quitada` · **Dono:** `@arq` · **Card:** — · **Origem:** parecer `pipeline-conteudo` (A7)

**Justificativa / risco.** A spec `pipeline-conteudo` §8 citava um verificador `verify-spec-evidence.mjs` (0 problemas) nas docs tocadas. O script **não existe** neste repositório nem em `estudemarxismo/cms` (`git ls-files` filtrado por `verify-spec` = vazio), então não havia o que portar; a citação morta induzia a um critério que não se reproduz.

**Gatilho objetivo de pagamento.** Sem condição futura: o achado **A7** foi pago junto com a correção da própria spec §8, no PR de origem ([#116](https://github.com/estudemarxismo/site/pull/116), consolidado no [#128](https://github.com/estudemarxismo/site/pull/128)) — citação removida; não restou pendência de execução, só a nota de rastreabilidade.

## Referências

- Parecer da feature: [`docs/reviews/pipeline-conteudo-review.md`](../reviews/pipeline-conteudo-review.md) (achados A6/A7).
- Parecer do markdownlint no `site`: `docs/reviews/markdownlint-site-review.md` (achados S1/S4 — escopo de arquivo e pin do CLI).
- Política espelhada: `estudemarxismo-cms/.markdownlint-cli2.jsonc`; job de lint de Markdown em `estudemarxismo-cms/.github/workflows/ci.yml`.
