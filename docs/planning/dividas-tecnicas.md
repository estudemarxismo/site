# Dívidas técnicas — `estudemarxismo/site`

Registro das **dívidas técnicas (DT)** do portal: decisões de adiar ou condicionar trabalho que **não** justificam bloquear a entrega que as originou, mas que precisam de dono e critério de pronto. É o espelho, em documentação viva, dos cards do Kanban dos agentes (`t_XXXXXXXX`) — cada DT **existe apenas com um card** (regra do GATE 2: `[MÉDIO]`/`[SUGESTÃO]` só viram pendência com id de card).

> Convenção: `DT-NNN` é imutável; nunca renumere. Uma DT resolvida fica na tabela com o estado `Resolvida` e o commit que a fechou.

| ID | Origem | Título | Dono | Estado | Card |
| :--- | :--- | :--- | :--- | :--- | :--- |
| DT-001 | parecer `pipeline-conteudo` (A6) | Limpar o passivo do markdownlint e instrumentar o gate no `ci.yml`/husky | `@infra` | Resolvida (PRs #119 + #120) | `t_beb0b5bf` |
| DT-002 | parecer `pipeline-conteudo` (A7) | Citação a `verify-spec-evidence.mjs` (script inexistente) na spec §8 | `@arq` | Resolvida (spec corrigida neste PR) | — |

## DT-001 — Passivo do markdownlint + instrumentação do gate (resolvida)

O portal passou a ter **política** de lint de Markdown (`.markdownlint-cli2.jsonc`, espelho do `cms`, + script `npm run lint:md`), por causa do achado **A6** do parecer `pipeline-conteudo`. O **gate** (rodar `npm run lint:md` no `ci.yml` e no `.husky/pre-commit`) foi adiado porque o acervo de docs tinha passivo pré-existente sob essa política: **296 issues em 19 arquivos**. Um gate bloqueante nasceria vermelho e travaria qualquer PR de código.

**Resolvida** em duas etapas, na ordem prevista:

- **Passivo — PR docs-only [#119](https://github.com/estudemarxismo/site/pull/119):** normalização mecânica (`npx -y markdownlint-cli2@0.24.2 --fix`) de `docs/**` e `CHANGELOG.md` — linhas em branco ao redor de headings/listas/fences, URLs nuas envolvidas em `<...>`, fences com linguagem. Sem reflow de prosa (`MD013` off).
- **Gate — PR de código [#120](https://github.com/estudemarxismo/site/pull/120):** passo `npm run lint:md` no job `quality` do `.github/workflows/ci.yml` e na cadeia do `.husky/pre-commit`; `README.md` (fence `text`) corrigido no mesmo PR.
- **Escopo histórico:** `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` é referência histórica e entra em `ignores` do `.markdownlint-cli2.jsonc` — não reformatamos histórico sem confirmação do PO. Reformatar depois é remover a linha do `ignores` e rodar `--fix`.
- **Critério de pronto atingido:** `npm run lint:md` com **0 issues** na árvore inteira **e** passo `npm run lint:md` no job `quality` do `ci.yml` + no `.husky/pre-commit`.

## DT-002 — `verify-spec-evidence.mjs` inexistente (resolvida)

A spec `pipeline-conteudo` §8 citava um verificador `verify-spec-evidence.mjs` (0 problemas) nas docs tocadas. O script **não existe** neste repositório nem em `estudemarxismo/cms` (`git ls-files | grep verify-spec` = vazio), então não havia o que portar. **Resolvida** pela correção da própria spec §8 (citação removida) neste PR; não restou pendência de execução, só a nota de rastreabilidade.

## Referências

- Parecer da feature: [`docs/reviews/pipeline-conteudo-review.md`](../reviews/pipeline-conteudo-review.md) (achados A6/A7).
- Política espelhada: `estudemarxismo-cms/.markdownlint-cli2.jsonc`; job de lint de Markdown em `estudemarxismo-cms/.github/workflows/ci.yml`.
