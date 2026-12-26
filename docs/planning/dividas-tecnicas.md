# Dívidas técnicas — `estudemarxismo/site`

Registro das **dívidas técnicas (DT)** do portal: decisões de adiar ou condicionar trabalho que **não** justificam bloquear a entrega que as originou, mas que precisam de dono e critério de pronto. É o espelho, em documentação viva, dos cards do Kanban dos agentes (`t_XXXXXXXX`) — cada DT **existe apenas com um card** (regra do GATE 2: `[MÉDIO]`/`[SUGESTÃO]` só viram pendência com id de card).

> Convenção: `DT-NNN` é imutável; nunca renumere. Uma DT resolvida fica na tabela com o estado `Resolvida` e o commit que a fechou.

| ID | Origem | Título | Dono | Estado | Card |
| :--- | :--- | :--- | :--- | :--- | :--- |
| DT-001 | parecer `pipeline-conteudo` (A6) | Limpar o passivo do markdownlint e instrumentar o gate no `ci.yml`/husky | `@infra` | Resolvida (PRs #119 + #143) | `t_beb0b5bf` |
| DT-002 | parecer `pipeline-conteudo` (A7) | Citação a `verify-spec-evidence.mjs` (script inexistente) na spec §8 | `@arq` | Resolvida (spec corrigida neste PR) | — |

## DT-001 — Passivo do markdownlint + instrumentação do gate (resolvida)

O portal passou a ter **política** de lint de Markdown (`.markdownlint-cli2.jsonc`, espelho do `cms`, + script `npm run lint:md`), por causa do achado **A6** do parecer `pipeline-conteudo`. O **gate** (rodar `npm run lint:md` no `ci.yml` e no `.husky/pre-commit`) foi adiado porque o acervo de docs tinha passivo pré-existente sob essa política: **296 issues em 19 arquivos**. Um gate bloqueante nasceria vermelho e travaria qualquer PR de código.

**Resolvida** em duas etapas, na ordem prevista:

- **Passivo — PR docs-only [#119](https://github.com/estudemarxismo/site/pull/119):** normalização mecânica (`npx -y markdownlint-cli2@0.24.2 --fix`) de `docs/**` e `CHANGELOG.md` — linhas em branco ao redor de headings/listas/fences, URLs nuas envolvidas em `<...>`, fences com linguagem. Sem reflow de prosa (`MD013` off).
- **Gate — PR de código [#143](https://github.com/estudemarxismo/site/pull/143) (squash `fdbd00a`):** consolida num único PR a política `.markdownlint-cli2.jsonc`, os scripts `npm run lint:md` e `npm run lint:md:file` (guard `scripts/lint-md-file.mjs`), o passo `npm run lint:md` no job `quality` do `.github/workflows/ci.yml` e na cadeia do `.husky/pre-commit`; `README.md` (fence `text`) corrigido no mesmo PR.
- **Escopo histórico:** `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` é referência histórica e entra em `ignores` do `.markdownlint-cli2.jsonc` — não reformatamos histórico sem confirmação do PO. Reformatar depois é remover a linha do `ignores` e rodar `--fix`.
- **Critério de pronto atingido:** `npm run lint:md` com **0 issues** na árvore inteira **e** passo `npm run lint:md` no job `quality` do `ci.yml` + no `.husky/pre-commit`.
- **Escopo ao lintar arquivos (S1 — parecer `markdownlint-site-review.md`, card `t_068f0dd6`):** os argumentos posicionais do markdownlint-cli2 **somam-se** ao `globs` `["**/*.md"]`, então `npm run lint:md -- <arquivo>` **não** restringe o escopo — roda a árvore inteira (mede o passivo, não "as docs tocadas"). Para lintar **só as docs tocadas** existe o script `npm run lint:md:file -- <arquivos>`, que injeta `--no-globs` (ex.: `npm run lint:md:file -- docs/specs/foo.md docs/bar.md`). Reforçado no comentário do `.markdownlint-cli2.jsonc` e no critério da spec §8.
- **Pin do CLI (S4 — mesmo card):** decisão de **manter `npx -y markdownlint-cli2@0.24.2`** por paridade com `estudemarxismo/cms` (mesmo script `lint:md`, sem `devDependency`). A versão **exata** elimina drift de patch/minor; o `lint:md` roda no job `quality` (após `npm ci`, com cache do npm) e no husky (com `node_modules` presente). **Risco residual aceito:** o `npx -y` resolve/baixa do registry a cada chamada, sem a integridade de lockfile de uma `devDependency` — mitigado pela versão exata (imutável no npm) e pelo cache. **Gatilho de revisão:** se o `cms` migrar o markdownlint-cli2 para `devDependency` exata + `npx --no-install`/`npm exec`, espelhar aqui (paridade acima de escolha local).
- **Cobertura em PR content-only (S8 — parecer `markdownlint-site-review.md` rodada 2, card `t_27f2d33e`):** o gate `lint:md` vive só no job `quality` (`if: needs.scope.outputs.full == 'true'`), então **PR content-only não roda markdownlint** — e o commit do CMS é via API (sem husky). O glob `**/*.md` incluía os **~30 `.md` de `src/content/glossario/pt-br/`** (classificados `content` pelo `classify-scope.mjs`), criando duas armadilhas: (a) o `quality` de um PR de **código** lintava conteúdo que o CMS altera fora do CI, então um verbete com problema de lint passaria no PR content-only e **quebraria o próximo PR de código**; (b) o gate pareceria cobrir conteúdo que nunca é lintado em content-only. **Decisão (opção 2):** `src/content/**` entra em `ignores` do `.markdownlint-cli2.jsonc` — **conteúdo editorial do CMS fica FORA da política de Markdown**, coerente com a faixa content-only (spec §2.4/§3.3: conteúdo é validado por Astro Check + build, não por lint) e com o design (glossário é conteúdo do CMS). **Não** se alterou o classificador nem o `if:` do `quality` (faixa content-only intacta). **Gatilho de revisão:** primeiro incidente de `.md` de conteúdo com problema de lint que o build não pegue.

## DT-002 — `verify-spec-evidence.mjs` inexistente (resolvida)

A spec `pipeline-conteudo` §8 citava um verificador `verify-spec-evidence.mjs` (0 problemas) nas docs tocadas. O script **não existe** neste repositório nem em `estudemarxismo/cms` (`git ls-files | grep verify-spec` = vazio), então não havia o que portar. **Resolvida** pela correção da própria spec §8 (citação removida) neste PR; não restou pendência de execução, só a nota de rastreabilidade.

## Referências

- Parecer da feature: [`docs/reviews/pipeline-conteudo-review.md`](../reviews/pipeline-conteudo-review.md) (achados A6/A7).
- Parecer do markdownlint no `site`: `docs/reviews/markdownlint-site-review.md` (achados S1/S4 — escopo de arquivo e pin do CLI; S8 — cobertura em PR content-only).
- Política espelhada: `estudemarxismo-cms/.markdownlint-cli2.jsonc`; job de lint de Markdown em `estudemarxismo-cms/.github/workflows/ci.yml`.
