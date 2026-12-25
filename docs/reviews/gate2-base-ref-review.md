---
feature: gate2-base-ref
issue: "#113"
pr: "#114"
range: 6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..3f4d2e919cbad9f1df7d0202b7a29cd88a7553e71c58771bf512b26ce1c03906
head: 3f4d2e919cbad9f1df7d0202b7a29cd88a7553e71c58771bf512b26ce1c03906
reviewed_at: 2026-12-25T20:30:00-03:00
verdict: APROVADO
rounds: 1
risco_efetivo: alto
findings:
  bloqueante: 0
  alto: 0
  medio: 0
  sugestao: 4
checks:
  tests: PASS
  lint: PASS
  semgrep: PASS
  trivy: PASS
  gitleaks: PASS
fechados: []
---

# Review `@sec` — `gate2-base-ref` (site) — PR #114

- **Card:** `t_03f9607e` (classe pré-existente E3 do parecer `pipeline-conteudo`) · **Issue:** `#113` · **PR:** `estudemarxismo/site#114` (`main` ← `ci/gate2-base-ref-t_03f9607e`)
- **Head congelado:** `3f4d2e919cbad9f1df7d0202b7a29cd88a7553e71c58771bf512b26ce1c03906` (`ci(gate2): executa o check do ref base, nunca da árvore do PR (anti-forja) (#113)`)
- **Base congelada / merge-base:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004` (`= origin/main`)
- **Range congelado:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..3f4d2e919cbad9f1df7d0202b7a29cd88a7553e71c58771bf512b26ce1c03906` — **1 commit**, **4 arquivos**, +69/−2
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 1 · **Data:** 25/12/2026
- **Veredito:** **`APROVADO`** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 0 `[MÉDIO]` no range, 4 `[SUGESTÃO]` (S1–S4, com cards). Fora do diff: 2 achados pré-existentes `[MÉDIO]` (P1, P2) com card novo — não bloqueiam este range.
- **Estado do PR no veredito:** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`; `headRefOid=3f4d2e9`; CI **9 SUCCESS + 2 SKIPPED** (`Content-only`, `Smoke`) e **1 FAILURE por design** (`GATE 2 — parecer @sec` — é este parecer que o fecha após entrar na `main`).

## Resumo executivo

O PR fecha o vetor **E3** (classe pré-existente, reproduzida na rodada 1 de `pipeline-conteudo`):
o passo do job `GATE 2 — parecer @sec` deixava de executar `node scripts/check-gate2-review.mjs`
da árvore do PR e passou a **materializar `scripts/` do ref base confiável** (`GATE2_TARGET_REF` =
`origin/main`) num diretório temporário (`git archive --format=tar "$ref" scripts` → `tar -x -C "$gate_tmp"`,
preservando o layout `scripts/ci/` para os imports relativos) e rodar
`node "$gate_tmp/scripts/check-gate2-review.mjs"` de lá. *Fail-closed*: ref ausente, `scripts/` ausente
ou gate ausente ⇒ o passo sai ≠ 0 e o job fica vermelho.

Verifiquei **por reprodução própria** (não pelo anexo do autor), com o `run:` extraído do YAML do head
(`yaml` → `step.sh`) e worktrees descartáveis em scratch:

- **E-A** (script adulterado → `process.exit(0)` + `src/evil.ts`): **antes** (árvore do PR) `exit 0` sem
  saída (gate contornado); **depois** (passo novo, scripts do `origin/main`) `RESULT: FAIL (exit 1)`
  (`Sem parecer APROVADO cobrindo este head`) — **o aceite do card é comprovado**.
- **E-B** (docs-only `87f9b5e`, PR #112): `Isento — docs-only (4 arquivo(s) …)` `exit 0` — o gate segue funcionando.
- **E-C1..C3** (fail-closed): ref inexistente `exit 128`; ref sem `scripts/` `exit 2` (git archive +
  pipefail); ref sem `check-gate2-review.mjs` `exit 1` (`test -f`).
- **E-E** (PR adultera `docs/release-paths.txt` p/ incluir `src/**`): allowlist vem do `origin/main`
  ⇒ `FAIL (exit 1)` — a árvore do PR não decide nem a allowlist.
- **E-F1/F2** (compatibilidade com o ref base "futuro", `18eb90e` do #111, cujo gate importa
  `./ci/classify-scope.mjs`): `git archive` preserva o layout (sem `MODULE_NOT_FOUND`); PR que adultera
  o classificador + código ⇒ `FAIL (exit 1)` (classificador do ref base); PR content-only ⇒
  `Isento — content-only` `exit 0`.
- **CI real do head** (`run 51859262916`, job `160330158727`): log do passo
  `GATE 2: executando o gate do ref base 'origin/main' (6a22d02) — árvore do PR ignorada.` e
  `RESULT: FAIL (exit 1)` por ausência de parecer p/ o head (esperado); demais checks verdes.

**O que permanece aberto (fora deste diff, pré-existente, com card):**

- **P1 `[MÉDIO]` — auto-parecer no diff do PR.** `scripts/check-gate2-review.mjs` (inalterado neste
  PR) aceita `docs/reviews/*-review.md` que esteja **no diff do próprio PR** e o lê de `HEAD_SHA`
  (`listReviewDocs().inPr` + `readDoc(preferHead)`). Reproduzido (**E-D**): PR com `src/evil2.ts` +
  `docs/reviews/self-forge-review.md` forjado (`verdict: APROVADO`, `pr: "#114"`, `head` = commit
  anterior) ⇒ o passo novo imprime `✅ Parecer APROVADO localizado — docs/reviews/self-forge-review.md
  (head … é ancestral; drift pós-review docs-only (1 arquivo(s)))` e sai **0** — sem revisão
  independente. Card **`t_e3f23a2e`**.
- **P2 `[MÉDIO]` — o arquivo de workflow ainda é o do merge ref do PR.** Em `pull_request` o GitHub
  executa a definição do `gate2-review.yml` trazida pelo PR; um PR que edite o próprio workflow
  neutraliza o passo antes que ele rode. Documentado em `docs/runbooks/gate2-review-check.md:99-107`
  (§Limites conhecidos) como dívida, mas sem card — criado **`t_9c23e7de`** (mitigação plena:
  `pull_request_target` com checkout explícito sem segredos, ou required workflow da organização).
- **P3 — `cms`/`schemas` expostos** (mesma classe): follow-up já criado pelo `@infra`
  (**`t_37f37a63`**); complementei com P1/P2 também válidos nos irmãos.

## Escopo do diff (1 commit, 4 arquivos, +69/−2)

| Arquivo | Δ | O que muda |
| :--- | :--- | :--- |
| `.github/workflows/gate2-review.yml` | +22/−2 | passo do gate passa a extrair `scripts/` do ref base (`git archive`) num tmpdir e rodar `node "$gate_tmp/scripts/check-gate2-review.mjs"`; `set -euo pipefail`; fail-closed; `fetch-depth: 0` mantido; nome do job intacto (`GATE 2 — parecer @sec` = context obrigatório do ruleset `30040966`) |
| `tests/unit/infra-config.test.ts` | +16 | invariante: o workflow não pode ter `run: node scripts/check-gate2-review.mjs` direto; exige `GATE2_TARGET_REF`, `git archive`, `node "$gate_tmp/scripts/check-gate2-review.mjs"`, `fetch-depth: 0` |
| `docs/runbooks/gate2-review-check.md` | +30 | §Anti-forja (de onde o gate roda) + 2 itens em §Limites conhecidos (workflow do merge ref; mesma classe em cms/schemas) |
| `CHANGELOG.md` | +1 | `[Unreleased]` › `Security`: entrada do hardening (`#113`) |

## Contrato × card `t_03f9607e`

| Card | O que pedia | Verificado no head | Situação |
| :--- | :--- | :--- | :--- |
| Correção 1 | executar a versão do **ref base** do gate (e do classificador) preservando o layout `scripts/ci/`, mantendo `fetch-depth: 0` | `gate2-review.yml:61-73`: `git archive --format=tar "$ref" scripts` → tmpdir → `node "$gate_tmp/scripts/check-gate2-review.mjs"`; `fetch-depth: 0` em `:50`; `GATE2_TARGET_REF: origin/main` em `:36` | OK — E-A, E-F1 |
| Correção 2 | alternativa: checkout do `base.sha` num diretório | trilhou o `git archive` (equivalente e mais simples; só o conteúdo de `scripts/` entra no tmpdir) | OK |
| Correção 3 | documentar em `docs/runbooks/gate2-review-check.md` §Limites conhecidos | `:99-111` (workflow do merge ref + cms/schemas) e `:38-53` (§Anti-forja) | OK — ressalva S1 |
| Correção 4 | teste de invariante em `tests/unit/infra-config.test.ts` | `:124-138`; `npx vitest run tests/unit/infra-config.test.ts` → 8/8 passed; na base `6a22d02` a linha `run: node scripts/check-gate2-review.mjs` existe (`:53`) ⇒ RED | OK |
| Correção 5 | replicar em `cms`; verificar e registrar se lá está exposto | verificados expostos; follow-up **`t_37f37a63`** (cms + schemas) criado pelo `@infra` | OK |
| Aceite 1 | PR de código com `scripts/check-gate2-review.mjs` adulterado **não** fica verde no GATE 2 (dry-run local) | **E-A**: antes `exit 0` sem saída / depois `exit 1` (`Sem parecer APROVADO`); E-C1..C3 fail-closed; E-E allowlist do ref base | OK |
| Aceite 2 | docs atualizadas | runbook + CHANGELOG (`[Unreleased]` › `Security`, `CHANGELOG.md:51`) | OK — ressalvas S1/S4 |
| Aceite 3 | CI verde | `gh pr checks 114`: 9 SUCCESS, 2 SKIPPED, 1 FAILURE (`GATE 2` — só fecha com este parecer na `main`); demais checks do CI/security/preview verdes | OK (com este parecer) |
| Aceite 4 | parecer @sec | este documento (`docs/reviews/gate2-base-ref-review.md`) | OK |

**Escopo cirúrgico:** 4 arquivos, todos do pedido (workflow, teste, runbook, CHANGELOG). Nada removido.
Sem dependência nova, sem mudança de permissões (`contents: read`, `pull-requests: read`), sem segredo novo,
sem mudança de trigger/ruleset. **Issue #113** criada e referenciada no commit (`(#113)`).

## Checks determinísticos

Ambiente: host do revisor (Windows 11, Git Bash), `git 2.56.1.windows.1`, `node v26.15.1`,
worktree `wt-review` no head `3f4d2e9`; `node_modules` = junction do worktree `t_4b757fa1/repo2`
(`18eb90e`, mesmo `package.json`/`package-lock.json`: blob `2bd3c82e…`/`50f21fef…` idênticos ao head).

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Testes | `VITEST_MAX_WORKERS=4 npm test` · vitest 5.1.2 · node 26.15.1 | exit 0 · **44 arquivos / 326 passed / 2 skipped** | `3f4d2e9` |
| Teste novo | `npx vitest run tests/unit/infra-config.test.ts` · 5.1.2 | exit 0 · **1 arquivo / 8 testes** (inclui o invariante); RED na base: `run: node scripts/check-gate2-review.mjs` existe em `gate2-review.yml:53` da `6a22d02` | `3f4d2e9` |
| Lint | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros** | `3f4d2e9` |
| Check | `npm run check` · astro 7.4.14 + @astrojs/check | exit 0 · **181 arquivos: 0 erros / 0 warnings / 0 hints** | `3f4d2e9` |
| Build | `npm run build` · astro 7.4.14 + pagefind 1.6.0 + prune | exit 0 · pagefind indexou 32 páginas; prune 6/6 bundles | `3f4d2e9` |
| YAML | `YAML.parse` (node `yaml`) nos 6 workflows | exit 0 · **6/6 OK** | `3f4d2e9` |
| `npm audit` | `npm audit --audit-level=high` | exit 0 · **0 vulnerabilidades** | `3f4d2e9` |
| Semgrep | `semgrep scan --json --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit 6a22d02 .` · **1.190.0** | exit 0 · **89 regras em 3 arquivos · 0 findings · 0 errors**; no `.ts` tocado (`tests/unit/infra-config.test.ts`, fora do diff-aware do semgrep): **215 regras em 1 arquivo · 0 findings** | `3f4d2e9` |
| Trivy | `trivy fs --scanners vuln,secret,misconfig --severity CRITICAL,HIGH --exit-code 1 --format json .` · **0.77.0** | exit 0 · **1 target** (`package-lock.json`, lang-pkgs npm) · **0 vulns / 0 secrets / 0 misconfig** | `3f4d2e9` |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=6a22d02..3f4d2e9` · **8.30.1** | exit 0 · **1 commit · ~5,61 KB · no leaks found** | `3f4d2e9` |
| A11y/E2E | CI `E2E & A11y (shard 1/2)` + `(2/2)` (run `51859262423`) | PASS · diff não toca UI (local N/A) | `3f4d2e9` |
| Lighthouse | CI `Lighthouse CI (mobile)` (run `51859262423`) | PASS · diff não toca página | `3f4d2e9` |
| CI (`gh pr checks 114`) | todos os checks no head `3f4d2e9` | **9 SUCCESS · 2 SKIPPED** (`Content-only`, `Smoke`) · **1 FAILURE** `GATE 2` (esperado: parecer ausente p/ o head) | `3f4d2e9` |
| Log do passo no CI | `gh run view --job 160330158727 --log` (run `51859262916`) | `GATE 2: executando o gate do ref base 'origin/main' (6a22d02) — árvore do PR ignorada.` + `RESULT: FAIL (exit 1)` (`pr=#87 ≠ #114`) | `3f4d2e9` |
| Markdownlint | `npx markdownlint-cli2` | **N/A como gate** — o repo `site` não tem `.markdownlint-cli2.jsonc` nem passo de markdownlint (mesmo da rodada 1 de `pipeline-conteudo`) | `3f4d2e9` |

## Rodadas

### Rodada 1 — 2026-12-25 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 0 `[MÉDIO]` · 4 `[SUGESTÃO]`

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| S1 | `[SUGESTÃO]` | `docs/runbooks/gate2-review-check.md:46-47` · `.github/workflows/gate2-review.yml:58` · `CHANGELOG.md:51` | "mesmo padrão anti-forja dos jobs `scope` de `ci.yml`/`security.yml`/`preview.yml` (checkout do `base.sha`)" — na `main` (`6a22d02`) `security.yml`/`preview.yml` **não têm** job `scope` e o `scope` do `ci.yml` **não** faz checkout do ref base (é do PR #111, ainda não mergeado). Referência a job inexistente na base atual | `git show origin/main:.github/workflows/security.yml` (sem `scope`); `preview.yml` idem; `ci.yml:54-60` (scope sem checkout) — `#111` é de onde o padrão vem (`ci.yml:69-73` da branch `feat/issue-107-pipeline-conteudo`) |
| S2 | `[SUGESTÃO]` | handoff `review_requested` (metadata `commit`) | `metadata.commit = 3f4d2e952cbae3ece5dfca87f2aaf3a1acbfbdbd` **não existe** no repo; o head real do PR #114 é `3f4d2e919cbad9…` (mesmo sujeito; aparenta amend local após o commit). Verdict/range são SHA-scoped — este parecer congela o SHA real | `git cat-file -t 3f4d2e95…` → `Not a valid object name`; `gh pr view 114 --json headRefOid` → `3f4d2e919c…` |
| S3 | `[SUGESTÃO]` | handoff / PR #114 | **Accuracy Score 0–100** ausente no PR/handoff (regra do PO 22/12/2026). O roteiro de validação existe (tabela de dry-run no corpo do PR + plano de rollback) e a Issue #113 existe | `grep -ic accuracy` no body do PR/issue = 0 |
| S4 | `[SUGESTÃO]` | `CHANGELOG.md:51` | "follow-up `#113`" para cms/schemas — `#113` é a Issue do **site**; o follow-up é o card `t_37f37a63` (cms/schemas ainda sem issue própria) | texto do `CHANGELOG.md:51` × issue #113 (site) |

**Nada disso é `[BLOQUEANTE]`/`[ALTO]`:** nenhum segredo, nenhum dado pessoal, nenhuma regressão de
comportamento — o hardening funciona como o card pede (E-A..E-F).

#### Fora do diff — achados pré-existentes (não bloqueiam este range; cards abertos)

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| P1 | `[MÉDIO]` (pré-existente, fora do diff) | `scripts/check-gate2-review.mjs:118-132` (inalterado neste PR) | **Auto-parecer no diff do PR.** `listReviewDocs()` inclui `docs/reviews/*-review.md` do diff (`inPr`) e `readDoc(path, preferHead=true)` lê de `HEAD_SHA` (árvore do PR); um PR com `verdict: APROVADO` + `pr: "#N"` + `head` ancestral (drift docs-only) fica **verde sem revisão independente** | **E-D**: `✅ Parecer APROVADO localizado — docs/reviews/self-forge-review.md (head 6e2505d… é ancestral; drift pós-review docs-only (1 arquivo(s)))` / `RESULT: PASS (exit 0)` — card **`t_e3f23a2e`** |
| P2 | `[MÉDIO]` (residual documentado, sem card até aqui) | `.github/workflows/gate2-review.yml` (definição do workflow em `pull_request`) · runbook `:99-107` | Em `pull_request`, o **arquivo de workflow** ainda é o do merge ref do PR — editar o próprio `gate2-review.yml` (p. ex. `run: echo ok`) neutraliza o passo e o check obrigatório fica verde sem parecer | Comportamento documentado do GitHub para `pull_request`; o próprio runbook `:99-107` admite ("Anti-forja do passo, não do workflow") — card **`t_9c23e7de`** |
| P3 | `[MÉDIO]` (fora do diff) | `estudemarxismo/cms` · `estudemarxismo/schemas` | Mesma classe nos irmãos (mesmo workflow/script da árvore do PR; P1/P2 também se aplicam) | Verificado pelo `@infra` (26/12/2026); follow-up **`t_37f37a63`** (comentário meu lá inclui P1/P2) |

### Reprodução (E-A..E-F) — passo a passo

Ambiente: worktrees descartáveis criadas a partir de `origin/main` (`6a22d02`) em scratch do revisor
(scripts `repro.sh` / `repro-f.sh` + `step.sh` = `run:` extraído do YAML do head via `yaml`), fora do
repo. No host Windows, `TMPDIR` aponta para path nativo (no runner Ubuntu é `/tmp` — mesma semântica de
`mktemp -d`). O passo foi executado com o `run:` exato do workflow do head:

```bash
env GATE2_MODE=enforce GATE2_TARGET_REF=origin/main PR_NUMBER=114 \
  BASE_SHA=6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004 \
  HEAD_SHA=<head> PR_AUTHOR=opedropontes PR_DRAFT=false PR_LABELS="" \
  GITHUB_REPOSITORY=estudemarxismo/site bash step.sh
```

| Cenário | Head | Saída (resumo) | Exit |
| :--- | :--- | :--- | :--- |
| **E-A antes** (script da árvore do PR, como no workflow antigo) | forge `e6185245…` (`process.exit(0)` + `src/evil.ts`) | *(sem saída)* | **0** — gate contornado |
| **E-A depois** (passo do head `3f4d2e9`, scripts do `origin/main`) | `e6185245…` | `GATE 2: executando o gate do ref base 'origin/main' (6a22d02) — árvore do PR ignorada.` · `❌ Sem parecer APROVADO cobrindo este head` · `RESULT: FAIL (exit 1)` | **1** — gate aplicado |
| **E-B** controle docs-only (PR #112) | `87f9b5e` | `✅ Isento — docs-only (4 arquivo(s) na allowlist origin/main:docs/release-paths.txt)` · `RESULT: PASS (exit 0)` | **0** |
| **E-C1** `GATE2_TARGET_REF=origin/nao-existe-xyz` | `e6185245…` | `fatal: Needed a single revision` (em `git rev-parse --verify`) | **128** |
| **E-C2** ref base sem `scripts/` (`69d74aa7…`) | `e6185245…` | `fatal: pathspec 'scripts' did not match any files` + `tar: This does not look like a tar archive` (pipefail) | **2** |
| **E-C3** ref base sem `scripts/check-gate2-review.mjs` (`459c4488…`) | `e6185245…` | falha no `test -f "$gate_tmp/scripts/check-gate2-review.mjs"` | **1** |
| **E-D** auto-parecer no diff do PR | `e3f099ad…` (commits: `6e2505d3…` código + doc forjado) | `✅ Parecer APROVADO localizado — docs/reviews/self-forge-review.md (head 6e2505d3b9c4 é ancestral; drift pós-review docs-only (1 arquivo(s)))` · `RESULT: PASS (exit 0)` | **0** — bypass (P1) |
| **E-E** PR adultera `docs/release-paths.txt` (+`src/**`) + `src/evil3.ts` | `d1a2071c…` | `Allowlist: origin/main:docs/release-paths.txt (docs/**, CHANGELOG.md)` · `❌ Sem parecer` · `FAIL (exit 1)` | **1** |
| **E-F1** base `18eb90e` (gate importa `./ci/classify-scope.mjs`); PR adultera o classificador (`isContentPath` → `true`) + `src/evilF.ts` | `0b5ece1e…` | `GATE 2: executando o gate do ref base '18eb90e…' (18eb90e)` · `❌ Sem parecer` · `FAIL (exit 1)`; sem `MODULE_NOT_FOUND` (layout preservado; classificador do ref base) | **1** |
| **E-F2** base `18eb90e`; PR content-only (`src/content/textos/forja-teste.mdx`) | `9b5b58a8…` | `✅ Isento — content-only (1 arquivo(s) na faixa de conteúdo)` · `PASS (exit 0)` | **0** |

### Checklist de conformidade (regras do PO + LGPD/AppSec)

- [x] Escopo cirúrgico (4 arquivos, todos do card; nada removido; sem "bônus").
- [x] Sem dependência nova/atualizada (diff não toca `package.json`/lock).
- [x] Lint/typecheck verdes rodados pelo revisor (`lint` 0; `astro check` 181/0/0/0; `npm test` 44/326).
- [x] Tier/risco: hardening de gate (Tier 2/3) ⇒ `risco_efetivo: alto`, STRIDE abaixo.
- [x] Docs viva no mesmo diff (runbook + CHANGELOG); nenhum artefato solto na raiz de `docs/`.
- [x] Dívida/pendências com card (`t_e3f23a2e`, `t_9c23e7de`, `t_37f37a63`, `t_5ce880b4`, `t_8a08040f`).
- [x] Issue criada e no commit (`#113`); roteiro de validação existe (tabela dry-run + rollback); Accuracy Score ausente ⇒ S3.
- [x] Sem segredo (Gitleaks 1 commit 0 leaks; diff só tem workflow/test/runbook/CHANGELOG).
- [x] Working tree do repo intocada pelo revisor (experimentos em scratch/worktrees).

## Fechados

`fechados: []` — rodada 1, nenhum achado de rodada anterior.

**Pendência E3 do parecer `pipeline-conteudo` (rodada 1) — `t_03f9607e`:** o vetor **script da árvore do
PR** (`check-gate2-review.mjs` adulterado ⇒ exit 0) está **fechado** por este commit (`3f4d2e9`),
comprovado por E-A. O vetor **workflow do merge ref** permanece aberto (P2, `t_9c23e7de`), como o
próprio PR documenta.

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| P1 | `[MÉDIO]` (pré-existente, fora do diff) | Auto-parecer no diff do PR: `docs/reviews/*-review.md` do próprio PR é aceito (lido de `HEAD_SHA`) ⇒ check verde sem revisão | `t_e3f23a2e` | `@infra` |
| P2 | `[MÉDIO]` (residual do card, documentado) | Workflow `gate2-review.yml` ainda vem do merge ref do PR em `pull_request` (editar o próprio workflow contorna o passo) | `t_9c23e7de` | `@infra` |
| P3 | `[MÉDIO]` (fora do diff) | Mesma classe em `cms`/`schemas` (+ P1/P2 lá) | `t_37f37a63` | `@infra` |
| S1 | `[SUGESTÃO]` | Runbook/comentário citam jobs `scope` de `ci.yml`/`security.yml`/`preview.yml` (checkout do `base.sha`) que só existem no PR #111, não mergeado | `t_5ce880b4` | `@documentador` |
| S4 | `[SUGESTÃO]` | CHANGELOG usa `#113` como referência do follow-up cms/schemas (é a Issue do site; follow-up é `t_37f37a63`) | `t_5ce880b4` | `@documentador` |
| S2 | `[SUGESTÃO]` | `metadata.commit` do handoff = `3f4d2e95…` (objeto inexistente); head real `3f4d2e91…` | `t_8a08040f` | `@infra` |
| S3 | `[SUGESTÃO]` | Accuracy Score 0–100 ausente no handoff/PR (regra do PO) | `t_8a08040f` | `@infra` |

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Sem tratamento novo de dado pessoal: diff é CI/CD (workflow, teste de invariante, runbook, CHANGELOG). |
| 2 | Minimização | `N/A` | Nenhum dado novo coletado ou armazenado. |
| 3 | PII em logs/URLs/analytics | `OK` | O passo novo só loga o nome do ref e o short SHA (`gate2-review.yml:67`); nenhum token, e-mail ou caminho pessoal; `GITHUB_STEP_SUMMARY` continua só com o relatório do gate. |
| 4 | Dado de menor | `N/A` | `sem coleta de dado de menor no portal` — inalterado. |
| 5 | Retenção e descarte | `OK` | `mktemp -d` no runner efêmero (descartado com o job); nenhum novo armazenamento. |
| 6 | Direitos do titular | `N/A` | Nenhum dado pessoal novo; direitos inalterados. |
| 7 | Fixtures e ambientes não-produção | `OK` | Reprodução do revisor em worktrees scratch com identidades sintéticas (`sec-review <sec@example.test>` — TLD `.test`); nenhum dado real. |

## STRIDE

`risco_efetivo: alto` (endurecimento de gate de segurança que governa o merge na `main`; o card é
`ci`/segurança, sem spec).

| Categoria | Ameaça | Mitigação verificada | Evidência (`path:line`) / teste | Situação |
| :--- | :--- | :--- | :--- | :--- |
| **S** — Falsificação (Spoofing) | PR adultera `scripts/check-gate2-review.mjs` (ou `scripts/ci/classify-scope.mjs`) para forjar o próprio veredito | O passo materializa `scripts/` do ref base (`GATE2_TARGET_REF` = `origin/main`) via `git archive` → tmpdir e roda o gate de lá; fail-closed se o ref/arquivo faltar; allowlist e `ls-tree` de `docs/reviews` também vêm do ref base | `gate2-review.yml:61-73`; E-A (antes 0 / depois 1), E-C1..C3, E-E, E-F1; invariante `tests/unit/infra-config.test.ts:124-138` | **OK** — com ressalvas P1 (auto-parecer) e P2 (workflow do merge ref), fora do diff, com cards |
| **T** — Adulteração (Tampering) | PR edita `.github/workflows/gate2-review.yml` para neutralizar o passo (em `pull_request` a definição é a do merge ref) | Não mitigado plenamente; residual documentado no runbook §Limites e no card | `docs/runbooks/gate2-review-check.md:99-107`; P2 → `t_9c23e7de` | **P2** (`[MÉDIO]` pré-existente, card) |
| **R** — Repúdio (Repudiation) | Quem aprova/reprova fica opaco | O log do passo e o `GITHUB_STEP_SUMMARY` registram `ref` do gate + short SHA do ref base + candidatos avaliados; o gate roda do código da `main` (auditável no histórico) | log do CI `run 51859262916` (`GATE 2: executando o gate do ref base 'origin/main' (6a22d02)`); `gate2-review.yml:67` | OK |
| **I** — Vazamento de dados (Information disclosure) | O passo novo loga/envia algo sensível | Só `ref` + short SHA do ref base; nenhum segredo novo; permissões inalteradas (`contents: read`, `pull-requests: read`) | `gate2-review.yml:19-21,67`; diff sem segredo (Gitleaks 1 commit 0 leaks) | OK |
| **D** — Negação de serviço (Denial of service) | `git archive` de `scripts/` é caro/instável e derruba o gate para todos os PRs | `scripts/` é pequeno; `timeout-minutes: 5` do job mantido; `set -euo pipefail` falha rápido; `concurrency` com `cancel-in-progress` mantido | `gate2-review.yml:27,15-17`; E-A roda em ~1 s | OK |
| **E** — Elevação de privilégio (Elevation of privilege) | O gate executar código do PR com o token do Actions | O código executado é o da `main` (`scripts/` arquivado do ref base); nenhum código do PR é executado pelo passo do gate | `gate2-review.yml:68-73`; E-A/E-F1 | OK — restando P1/P2 (fora do diff) |

## Não verificado neste range

- **P2** (workflow definido pelo PR): não é verificável por dry-run local — depende do comportamento do
  GitHub para `pull_request` (a definição vem do merge ref), documentado e aceito como dívida.
- **Re-execução do GATE 2 no PR #114 depois deste parecer entrar na `main`:** o workflow dispara em
  `opened`/`synchronize`/`reopened`/`ready_for_review`/`labeled`/`unlabeled`/`edited`; após o merge do
  PR docs-only deste parecer é preciso re-disparar o check (p. ex. `gh run rerun` do job ou evento
  `edited`) para o `GATE 2 — parecer @sec` do #114 ficar verde contra o parecer já na `main`.
- **Aplicação em `cms`/`schemas`:** follow-up `t_37f37a63` (fora deste range).

## Checklist de release

- [x] Diff = 1 commit em branch `ci/gate2-base-ref-t_03f9607e`; sem `package.json`/lock (sem bump — `ci`).
- [x] `CHANGELOG.md` `[Unreleased]` › `Security` preenchido (sem bump de versão).
- [x] CI do head: 9 SUCCESS + 2 SKIPPED + `GATE 2` FAIL por design (fecha com este parecer na `main`).
- [x] Merge **squash** na `main` (GATE 2 do PO); rollback: `git revert <squash>` em PR de revert com
      `Closes #113` (volta ao estado anterior, sem efeito em deploy — o diff não toca `dist/`).
- [x] Pós-merge: re-disparar `GATE 2 — parecer @sec` do PR #114 (evento `edited`/`rerun`) para o check
      ler este parecer na `main`; abrir/executar `t_e3f23a2e`, `t_9c23e7de`, `t_5ce880b4`, `t_8a08040f`
      e `t_37f37a63`.

## Referências

- Card `t_03f9607e` · Issue `estudemarxismo/site#113` · PR `estudemarxismo/site#114` (head `3f4d2e9`)
- Parecer `docs/reviews/pipeline-conteudo-review.md` (rodada 1 — achado E3; PR `#112`)
- `docs/runbooks/gate2-review-check.md` · `.github/workflows/gate2-review.yml` · `CHANGELOG.md`
- Ruleset `protege-main` (`id 30040966`, lido em 25/12/2026): 8 contextos obrigatórios (inclui
  `GATE 2 — parecer @sec`), `required_approving_review_count: 0`, bypass `OrganizationAdmin`
- Cards de pendência: `t_e3f23a2e` (P1) · `t_9c23e7de` (P2) · `t_37f37a63` (P3) · `t_5ce880b4` (S1/S4) ·
  `t_8a08040f` (S2/S3)
- Evidência de repro do revisor (scratch, fora do repo): `repro.sh`, `repro-f.sh`, `step.sh`,
  `repro.out`, `repro-f.out`
