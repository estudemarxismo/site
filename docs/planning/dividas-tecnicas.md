# Dívidas técnicas — `estudemarxismo/site`

Registro das **dívidas técnicas (DT)** do portal: decisões de adiar ou condicionar trabalho que **não** justificam bloquear a entrega que as originou, mas que precisam de dono e critério de pronto. É o espelho, em documentação viva, dos cards do Kanban dos agentes (`t_XXXXXXXX`) — cada DT **existe apenas com um card** (regra do GATE 2: `[MÉDIO]`/`[SUGESTÃO]` só viram pendência com id de card).

> Convenção: `DT-NNN` é imutável; nunca renumere. Uma DT resolvida fica na tabela com o estado `Resolvida` e o commit que a fechou.

| ID | Origem | Título | Dono | Estado | Card |
| :--- | :--- | :--- | :--- | :--- | :--- |
| DT-001 | parecer `pipeline-conteudo` (A6) | Limpar o passivo do markdownlint e instrumentar o gate no `ci.yml`/husky | `@infra` | Aberta | `t_beb0b5bf` |
| DT-002 | parecer `pipeline-conteudo` (A7) | Citação a `verify-spec-evidence.mjs` (script inexistente) na spec §8 | `@arq` | Resolvida (spec corrigida neste PR) | — |

## DT-001 — Passivo do markdownlint + instrumentação do gate

O portal passou a ter **política** de lint de Markdown (`.markdownlint-cli2.jsonc`, espelho do `cms`, + script `npm run lint:md`), por causa do achado **A6** do parecer `pipeline-conteudo`. O **gate** (rodar `npm run lint:md` no `ci.yml` e no `.husky/pre-commit`) foi adiado porque o acervo de docs tem passivo pré-existente sob essa política: **296 issues em 19 arquivos** (o `--fix` resolve todas menos 7× `MD040`). Um gate bloqueante nasceria vermelho e travaria qualquer PR de código.

- **Critério de pronto:** `npm run lint:md` com **0 issues** na árvore inteira **e** passo `npm run lint:md` no job `quality` do `.github/workflows/ci.yml` + no `.husky/pre-commit`; PR de código com parecer `@sec`.
- **Ordem:** limpar o passivo (PR docs-only, GATE 2 reduzido) **antes** de instrumentar o gate (PR de código).
- **Risco de escopo:** `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` é referência histórica; o `--fix` mexe em ~100 linhas dele — confirmar com o Maestro/PO antes de reformatar um histórico (ou excluí-lo via `ignores`).

## DT-002 — `verify-spec-evidence.mjs` inexistente (resolvida)

A spec `pipeline-conteudo` §8 citava um verificador `verify-spec-evidence.mjs` (0 problemas) nas docs tocadas. O script **não existe** neste repositório nem em `estudemarxismo/cms` (`git ls-files | grep verify-spec` = vazio), então não havia o que portar. **Resolvida** pela correção da própria spec §8 (citação removida) neste PR; não restou pendência de execução, só a nota de rastreabilidade.

## Referências

- Parecer da feature: [`docs/reviews/pipeline-conteudo-review.md`](../reviews/pipeline-conteudo-review.md) (achados A6/A7).
- Política espelhada: `estudemarxismo-cms/.markdownlint-cli2.jsonc`; job de lint de Markdown em `estudemarxismo-cms/.github/workflows/ci.yml`.
