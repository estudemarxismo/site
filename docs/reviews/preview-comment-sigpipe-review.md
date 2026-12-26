---
feature: preview-comment-sigpipe
issue: "#107"
pr: "#129"
range: d7a5ea923e99bddae2e1cb763356f8e39ada6b846381e0f8c08df937e44a2bad..e073c11b6ae00516a4ea461b0e66d9f15d82b05e0a118027a8bf9c22e312dd0f
head: e073c11b6ae00516a4ea461b0e66d9f15d82b05e0a118027a8bf9c22e312dd0f
reviewed_at: 2026-12-25T22:32:00-03:00
verdict: APROVADO
rounds: 1
risco_efetivo: baixo
findings:
  bloqueante: 0
  alto: 0
  medio: 0
  sugestao: 2
checks:
  tests: PASS
  lint: PASS
  semgrep: PASS
  trivy: PASS
  gitleaks: PASS
fechados:
  - achado: "S1 [SUGESTÃO] (parecer pipeline-conteudo, rodada 3) — gh api --paginate ... | head -n1 sob set -euo pipefail (SIGPIPE/141 com 2 ids em páginas diferentes)"
    commit: e073c11b6ae00516a4ea461b0e66d9f15d82b05e0a118027a8bf9c22e312dd0f
    teste: "tests/unit/pipeline-conteudo.test.ts:80-92 (invariante); RED na base d7a5ea9 (1 failed/9 passed) x GREEN no head (10/10); probe do step real extraído do YAML: forma antiga exit 141, nova exit 0 (id=111)"
---

# Review `@sec` — `preview-comment-sigpipe` (site) — PR #129

- **Card:** `t_d6dfbf8d` (parecer) · **Card de implementação:** `t_4895647b` · **Issue:** `#107` · **PR:** `estudemarxismo/site#129` (`main` ← `ci/preview-comment-sigpipe-t_4895647b`)
- **Achado de origem:** S1 `[SUGESTÃO]` da rodada 3 do parecer `pipeline-conteudo` (`docs/reviews/pipeline-conteudo-review.md`, PR #111, head `1687c19`).
- **Head congelado:** `e073c11b6ae00516a4ea461b0e66d9f15d82b05e0a118027a8bf9c22e312dd0f` — `fix(ci): preview comment lookup sem | head -n1 (SIGPIPE/141 sob pipefail)` (1 commit, autor Pedro Pontes, 25/12/2026 21:25 -03).
- **Base do PR / merge-base:** `d7a5ea923e99bddae2e1cb763356f8e39ada6b846381e0f8c08df937e44a2bad` (`baseRefOid`; `origin/main` no veredito = `d7a5ea9`).
- **Range congelado:** `d7a5ea923e99bddae2e1cb763356f8e39ada6b846381e0f8c08df937e44a2bad..e073c11b6ae00516a4ea461b0e66d9f15d82b05e0a118027a8bf9c22e312dd0f` — **1 commit**, **3 arquivos**, **+24/−2**.
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 1 · **Data:** 25/12/2026 (UTC-3)
- **Veredito:** **`APROVADO`** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 0 `[MÉDIO]`, **2 `[SUGESTÃO]`** (S1 CHANGELOG, S2 evidência do PR/handoff; cards `t_ee97411c` e `t_c57dac8a`). O S1 do parecer `pipeline-conteudo` está **fechado** (commit `e073c11`, invariante + probe).
- **Estado do PR no veredito (25/12/2026 22:32 UTC-3):** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`; `headRefOid=e073c11` (inalterado desde o handoff). `gh pr checks 129`: **14 checks — 11 pass · 2 skipping** (`Content-only (Astro check + build + preview)`, `Smoke pós-merge (dedup squash)`) · **1 FAIL** (`GATE 2 — parecer @sec`, run `51870748452`, job `160367118309`: `❌ Sem parecer APROVADO cobrindo este head` + `content-only vetado pela lista de negação (.github/workflows/ci.yml, .github/workflows/preview.yml)` — **por design**: é este parecer que o fecha depois de entrar na `main`).

## Resumo executivo

O PR tira o `| head -n1` a jusante do `gh api --paginate` na busca do comentário `<!-- preview-url -->`, em dois pontos que compartilham o mesmo bloco de shell: `.github/workflows/ci.yml` (job `content`, linhas 268-269) e `.github/workflows/preview.yml` (job `preview`, linhas 131-132). No lugar de um pipe para `head`, captura **todos** os ids em `comment_ids` e extrai o primeiro em bash puro (`comment_id="${comment_ids%%$'\n'*}"`), sem deixar nenhum processo a jusante fechar o stdout do `gh`.

**Mecanismo confirmado por reprodução própria, no step REAL extraído do YAML dos dois workflows** (não só numa linha sintética): forma antiga (`| head -n1`) ⇒ **exit 141** com 2 ids em 2 "páginas" simuladas; forma nova ⇒ **exit 0** e `PATCH` no 1º id (`111`); 1 id ⇒ `PATCH 999`; vazio ⇒ cria comentário; **`gh` falhando após emitir 1 id ⇒ exit 1 sem efeito nenhum** (não cria comentário duplicado — a falha propaga via `set -e`, que é a vantagem sobre `|| true`). Com o `gh` REAL (2.108.0) num endpoint público de 4 páginas: forma nova ⇒ exit 0 com o 1º id global correto; forma antiga ⇒ falha (`write /dev/stdout: O pipe está sendo fechado`, exit 1 no host; SIGPIPE/141 no runner Linux, como o stub demonstra).

**Racional do autor conferido na fonte:** `gh api --paginate` + `--jq` aplica o filtro **por página** e concatena a saída (`--jq '.[] | .id'` → 7 linhas em 4 páginas; `--jq 'first(.[] | .id)'` → **4 linhas, uma por página** — confirma que `first(...)` sozinho não resolve); `--slurp` com `--jq` responde `the --slurp option is not supported with --jq or --template` (exit 1). As três alternativas descartadas no PR estão corretas.

**Invariante novo** em `tests/unit/pipeline-conteudo.test.ts:80-92`: **RED** na base `d7a5ea9` com o teste do head (`1 failed | 9 passed` — só o teste novo falha) → **GREEN** no head (10/10). A suíte inteira no head: **47 arquivos · 363 passed + 2 skipped (365)**; lint 0; `astro check` 184/0/0/0; Semgrep 0 findings; Trivy 0 CRITICAL/HIGH (1 target `package-lock.json`); Gitleaks 1 commit / 0 leaks. O CI do PR executou o step novo **ao vivo** no job `preview` do `preview.yml` (run `51870748385`, job `160367180103`): `Novo comentário de preview criado.` (comentário `8080129472`).

**Por que `APROVADO`:** o diff faz exatamente o que o card pede (2 workflows + invariante), elimina a classe do SIGPIPE sem mascarar falha real do `gh`, não muda permissão, segredo, contrato nem runtime, e todos os checks determinísticos estão verdes no head. As 2 `[SUGESTÃO]` (CHANGELOG ausente; contagem "365 passed" + Accuracy Score) não têm impacto de segurança nem de comportamento e vão para card.

## Escopo do diff (1 commit, 3 arquivos, +24/−2)

| Arquivo | Δ | O que muda |
| :--- | :--- | :--- |
| `.github/workflows/ci.yml` | +5/−1 | job `content`, step `Comment preview URL on PR`: `comment_ids="$(gh api --paginate …)"` + `comment_id="${comment_ids%%$'\n'*}"` no lugar de `comment_id="$(gh api --paginate … \| head -n1)"`; 3 linhas de comentário explicando o porquê |
| `.github/workflows/preview.yml` | +5/−1 | job `preview`, mesmo step, mesma troca (bloco idêntico ao do `ci.yml`) |
| `tests/unit/pipeline-conteudo.test.ts` | +14 | novo invariante `preview comment lookup` (SIGPIPE/141 sob pipefail) — S1 (`:80-92`), para `ci.yml content` e `preview.yml preview` |

**Escopo cirúrgico:** 3 arquivos = os 3 do pedido (`t_4895647b`); nenhum arquivo fora do card; nada removido além da linha antiga nos dois workflows; nenhuma dependência, permissão, secret ou doc tocados. `git diff --name-status d7a5ea9...e073c11` = `M` nos 3.

## Contrato × card `t_4895647b`

| Critério do card | O que o head entrega | Verificado |
| :--- | :--- | :--- |
| `comment_id="$(… \|\| true)"` (ou equivalente) em `ci.yml` e `preview.yml` | equivalente **melhor**: captura sem pipe + `%%$'\n'*` (`ci.yml:268-269`, `preview.yml:131-132`); falha do `gh` propaga | probe dos 2 steps reais (abaixo) |
| teste/invariante ajustado se aplicável | invariante novo em `tests/unit/pipeline-conteudo.test.ts:80-92` | RED na base × GREEN no head |
| parecer `@sec` do PR | este documento (PR docs-only) | — |

## Prova de mecanismo — step REAL extraído do YAML

Método: `extract.mjs` faz `git show <sha>:.github/workflows/<wf>` nos dois commits, `yaml.parse`, acha o step `Comment preview URL on PR` e grava o `run:` literal em `out/old-*.sh` (base `d7a5ea9`) e `out/new-*.sh` (head `e073c11`). `run-probe.sh` roda cada arquivo com `bash 5.3.15` (Git-Bash do host), `set -euo pipefail` do próprio step, e um stub de `gh` no `PATH` (cenário por `PROBE_CASE`; efeito registrado em log: `PATCH` ou `CREATE`).

| Forma | Cenário (stub `gh`) | Exit | Efeito observado |
| :--- | :--- | :--- | :--- |
| antiga (`\| head -n1`, `d7a5ea9`) | 2 ids em 2 páginas (id 1, delay 50 ms, id 2) | **141** (SIGPIPE) | nenhum — step morre antes do `PATCH` |
| nova (`e073c11`) | 2 ids em 2 páginas | **0** | `PATCH` (id `111` = 1º id) |
| nova | 1 id (`999`) | 0 | `PATCH` (id `999`) |
| nova | vazio | 0 | `CREATE` (novo comentário) |
| nova | `gh` emite `111` e sai 1 | **1** | nenhum — falha propaga; **não** cria duplicado |
| antiga | 1 id / vazio | 0 | `PATCH` `999` / `CREATE` |
| antiga | `gh` emite `111` e sai 1 | 1 | nenhum |

Os 8 cenários deram **resultado idêntico** nos dois workflows (`preview.yml` job `preview` e `ci.yml` job `content`). Scripts e saídas: `C:/Users/pspon/AppData/Local/hermes/kanban/workspaces/t_d6dfbf8d/probe/` (`extract.mjs`, `bin/gh`, `run-probe.sh`, `out/`).

### `gh` real (2.108.0) — contrato de `--paginate` + `--jq` e forma antiga × nova

Endpoint público de leitura (`repos/facebook/react/issues/1/comments?per_page=2` → 4 páginas, 7 ids):

| Verificação | Comando | Saída (exit) |
| :--- | :--- | :--- |
| ids por página | `gh api --paginate … --jq '.[] \| .id'` | 7 linhas (exit 0) |
| `first(...)` sozinho | `gh api --paginate … --jq 'first(.[] \| .id)'` | **4 linhas** (1 por página — não é o 1º global) |
| forma nova | captura + `${ids%%$'\n'*}` | exit 0 · linhas=7 · primeiro=`18857724` |
| forma antiga | `… \| head -n1` sob `set -euo pipefail` | `write /dev/stdout: O pipe está sendo fechado.` · **exit 1** no host (SIGPIPE/141 no runner Linux) |
| `--slurp` + `--jq` | `gh api --paginate --slurp … --jq '.[0] \| length'` | `the --slurp option is not supported with --jq or --template` · exit 1 |

## Invariante — RED → GREEN

| Execução | Árvore | Resultado |
| :--- | :--- | :--- |
| Head (GREEN) | `e073c11`: `./node_modules/.bin/vitest run tests/unit/pipeline-conteudo.test.ts` | exit 0 · **10 passed** (9 + o invariante S1) |
| Base (RED) | `d7a5ea9` + **só** o `tests/unit/pipeline-conteudo.test.ts` do head (`wt-base`) | exit 1 · **1 failed / 9 passed** — a falha é só no teste novo (`expect(block).toContain('comment_ids="$(gh api --paginate')`) |
| Suíte inteira | `VITEST_MAX_WORKERS=4 npm test` no head | exit 0 · 47 arquivos · **363 passed + 2 skipped (365)** |

## Checks determinísticos (head `e073c11`)

Ambiente do revisor: host Windows 11, Git-Bash, Node `v26.15.1`, npm `11.6.2`; worktree congelado `t_d6dfbf8d/wt-head` em `e073c11` (árvore limpa; `node_modules` por junction de um worktree com o **mesmo** `package-lock.json` — o diff não toca `package.json`/lock).

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Testes | `VITEST_MAX_WORKERS=4 npm test` · vitest 5.1.2 | exit 0 · **47 arquivos · 363 passed + 2 skipped (365)** | `e073c11` |
| Teste novo | `./node_modules/.bin/vitest run tests/unit/pipeline-conteudo.test.ts` · 5.1.2 | exit 0 · **1 arquivo / 10 testes** | `e073c11` |
| RED do invariante | head test file sobre os workflows da base · 5.1.2 | exit 1 · **1 failed / 9 passed** | `d7a5ea9` |
| Lint | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros / 0 warnings** | `e073c11` |
| Check | `npm run check` · astro 7.4.14 + @astrojs/check 0.9.12 | exit 0 · **184 arquivos: 0 erros / 0 warnings / 0 hints** | `e073c11` |
| YAML | `yaml.parse` (yaml 2.9.1) nos 2 workflows | exit 0 · `ci.yml` **6 jobs** (scope, content, quality, e2e, lighthouse, smoke) · `preview.yml` **2 jobs** (scope, preview) | `e073c11` |
| Audit | `npm audit --audit-level=high` | exit 0 · **0 vulnerabilidades** | `e073c11` |
| Semgrep | `semgrep scan --json --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit d7a5ea9 .` · 1.190.0 | exit 0 · **2 arquivos (os 2 workflows) · 0 findings**; 2 `PartialParsing` **pré-existentes** (`ci.yml:418`, `${{ matrix.shard }}` — era `:414` antes do +4 de offset) | `e073c11` |
| Trivy | `trivy fs --scanners vuln,secret,misconfig --severity CRITICAL,HIGH --exit-code 1 --format json .` · 0.77.0 | exit 0 · **1 target** (`package-lock.json`, lang-pkgs npm) · **0 vulns / 0 secrets / 0 misconfig** | `e073c11` |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=d7a5ea9..e073c11` · 8.30.1 | exit 0 · **1 commit · ~1,63 KB · no leaks found** | `e073c11` |
| CI (`gh pr checks 129` no head) | `gh pr checks 129` | 14 checks: **11 pass · 2 skipping** · **1 FAIL** (`GATE 2 — parecer @sec`, run `51870748452` — esperado, sem parecer ainda) | `e073c11` |
| Step ao vivo (CI) | `gh run view 51870748385 --job 160367180103 --log` · `Comment preview URL on PR` | exit 0 · `Novo comentário de preview criado.` (comentário `8080129472`; **não** exercitou o caminho `PATCH` — coberto pelo probe) | `e073c11` |
| A11y/E2E · Lighthouse | CI `E2E & A11y (shard 1/2)` e `(2/2)` · `Lighthouse CI (mobile)` | PASS (diff não toca UI) | `e073c11` |

## Rodadas

### Rodada 1 — 2026-12-25 — `APROVADO`

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência | Card |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S1 | `[SUGESTÃO]` | `CHANGELOG.md` (ausente do diff) | PR `fix(ci)` sem linha em `[Unreleased]`: `CONTRIBUTING.md:55` exige ("Todo Pull Request de `feat` ou `fix` deve adicionar a sua linha…") e o DoD (`AGENTS.md` §8) inclui a entrada; PRs irmãos de fix (#124, #125) trouxeram `CHANGELOG.md` | `git diff --name-only d7a5ea9...e073c11` = 3 arquivos, nenhum `CHANGELOG.md`; `CONTRIBUTING.md:55` | `t_ee97411c` (`@documentador`) |
| S2 | `[SUGESTÃO]` | PR #129 (corpo › `Checks locais`) · handoff `t_4895647b` | Contagem imprecisa ("47 arquivos / **365 passed**") — real: **363 passed + 2 skipped (365)** (os 2 skipped são `describe.skipIf(!hasBuild)` de `pagefind-filters.test.ts` sem `dist/`); e **Accuracy Score 0–100 ausente** no corpo do PR e no handoff (regra do PO 22/12/2026; reincidência da classe S2/S9 do parecer `markdownlint-site`, cards `t_8a08040f` e `t_0617e5b9`) | `VITEST_MAX_WORKERS=4 npm test` no head → `Tests 363 passed \| 2 skipped (365)`; `gh pr view 129 --json body` sem "accuracy" | `t_c57dac8a` (`@infra`) |

**Nenhum achado `[BLOQUEANTE]`, `[ALTO]` ou `[MÉDIO]`.** O que foi fechado neste range: **S1 `[SUGESTÃO]`** do parecer `pipeline-conteudo` (rodada 3) — ver §Fechados.

## Fechados

| Achado | Commit | Teste |
| :--- | :--- | :--- |
| S1 `[SUGESTÃO]` do parecer `pipeline-conteudo` (rodada 3) — `gh api --paginate … \| head -n1` sob `set -euo pipefail` derrubava o step com SIGPIPE/141 quando 2 ids de `<!-- preview-url -->` estavam em páginas diferentes | `e073c11b6ae00516a4ea461b0e66d9f15d82b05e0a118027a8bf9c22e312dd0f` | `tests/unit/pipeline-conteudo.test.ts:80-92` (RED na base: 1 failed/9 passed; GREEN no head: 10/10) + probe dos 2 steps reais (`run-probe.sh`: antiga exit 141, nova exit 0) + `gh` real em 4 páginas |

O parecer `pipeline-conteudo-review.md` (head `1687c19`) fica como registro histórico da rodada 3; o S1 consta lá como pendência com o card `t_4895647b`, ora concluído por este PR.

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| S1 | `[SUGESTÃO]` | `CHANGELOG.md` sem entrada em `[Unreleased]` para o `fix(ci)` do lookup do comentário de preview | `t_ee97411c` | `@documentador` |
| S2 | `[SUGESTÃO]` | Evidência do PR/handoff: "365 passed" (real 363 passed + 2 skipped) e Accuracy Score 0–100 ausente | `t_c57dac8a` | `@infra` |

Obs.: o registro `DT-nn` em `docs/planning/dividas-tecnicas.md` não é possível na `main` deste range — o arquivo vive nos PRs `#128`/`#130` (ainda abertos); registrar as duas `DT` quando o arquivo entrar na `main`.

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Sem tratamento novo de dado pessoal: o diff é CI (2 steps de workflow + 1 teste). |
| 2 | Minimização | `N/A` | Nenhum dado novo coletado ou armazenado. |
| 3 | PII em logs/URLs/analytics | `OK` | O diff não adiciona log, URL ou beacon; o step segue imprimindo só o id numérico do comentário (`id=${comment_id}`) e a URL pública de preview; `comment_ids` é variável local do step e não é ecoada; `GH_TOKEN` continua restrito ao `env:` do step; nenhum token em log; portal segue sem cookie/analytics de terceiros (inalterado). |
| 4 | Dado de menor | `N/A` | `sem coleta de dado de menor no portal` — inalterado. |
| 5 | Retenção e descarte | `N/A` | Nenhum armazenamento novo (nenhum artefato, cache ou banco tocado). |
| 6 | Direitos do titular | `N/A` | Nenhum dado pessoal novo; direitos inalterados. |
| 7 | Fixtures e ambientes não-produção | `OK` | Prova do revisor com stub `gh` local e endpoint público somente-leitura (`facebook/react#1/comments` — ids públicos, nenhum dado de titular do portal); worktrees descartáveis em scratch; nenhum dado real neste doc. |

## STRIDE

`N/A — risco baixo`: superfície de 2 steps bash de CI + 1 teste; nenhuma permissão, segredo, contrato, runtime ou dado tocado. Resumo das seis categorias: **S** — o id vem da API autenticada do GitHub (`--jq … .id`, inteiro), não de texto livre; **T** — nenhum input novo processado (o `--paginate` já existia); **R** — o log do step continua registrando `id=…`/criação; **I** — nenhum log novo de dado sensível (ver LGPD #3); **D** — a captura em variável é local e trivial (o custo do `--paginate` é o mesmo de antes); **E** — `permissions` (`pull-requests: write`, `contents: read`, `packages: read`) e `GH_TOKEN` inalterados. O gate de risco alto é do parecer `pipeline-conteudo` (`risco_efetivo: alto`), não deste fix.

## Observações (não-achados)

- **Invariante é estrutural (texto do YAML)**, como o resto de `pipeline-conteudo.test.ts`. A asserção negativa casa o literal `| head -n1)"`; variantes como `head -n 1` ou `head -1` escapariam. Continua válido para o revert mais provável (a linha original) e a prova comportamental ficou no probe do step real, fora da suíte.
- **Semântica preservada:** "1º id em ordem da API" = comentário mais antigo com o marcador; se houver 2 comentários de preview (duplicata pré-existente), o mais antigo é atualizado — mesmo comportamento do `| head -n1` anterior.
- **O job `content` (`ci.yml`) ficou `skipping` no CI deste PR** (PR de código, não content-only); o step novo rodou ao vivo no job `preview` do `preview.yml` (run `51870748385`) e os dois blocos estão cobertos pelo invariante + probe dos dois steps extraídos.
- **Outros `| head -n1` do repo:** só em `grep`/`printf` com `|| true` (`Extract preview URL`, A4) ou num step sem `set -e` (`ci.yml:112`, `scope` sob `set -uo pipefail`); nenhum é a classe do S1 (o `gh api … | head` era o único).
- **Ruído de host:** `npm test` emite avisos de CRLF (`core.autocrlf=true`) e `fatal: path 'docs/release-paths.txt' does not exist in 'origin/main'` de fixtures temporárias dos testes — pré-existente do Windows, não do diff (suíte verde).

## Referências

- Parecer de origem: `docs/reviews/pipeline-conteudo-review.md` (rodada 3, S1) · spec `docs/specs/pipeline-conteudo.md` §3.5 (comentário de preview único) · `docs/DEPLOY.md` §5
- PR `estudemarxismo/site#129` (head `e073c11b6ae00516a4ea461b0e66d9f15d82b05e0a118027a8bf9c22e312dd0f`; base `d7a5ea923e99bddae2e1cb763356f8e39ada6b846381e0f8c08df937e44a2bad`) · Issue `estudemarxismo/site#107`
- Cards: `t_4895647b` (implementação) · `t_d6dfbf8d` (este parecer) · `t_ee97411c` (S1) · `t_c57dac8a` (S2)
- `scripts/check-gate2-review.mjs` · ruleset `protege-main` (`id 30040966`, 8 contextos obrigatórios, inclui `GATE 2 — parecer @sec`)
- Após o merge deste PR docs-only na `main`, **re-disparar o GATE 2 do `#129`** (editar/reabrir o PR ou re-run do job `160367118309`, run `51870748452`): o workflow só roda em eventos de PR, não em push na base.
