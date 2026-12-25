---
feature: pipeline-conteudo
issue: "#107"
pr: "#111"
range: 6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..d72d53fab6587a13e1cafe2693bb5a1c7d0f99c12e86979c4da7d9e87eeaf4d6
head: d72d53fab6587a13e1cafe2693bb5a1c7d0f99c12e86979c4da7d9e87eeaf4d6
reviewed_at: 2026-12-25T20:10:00-03:00
verdict: APROVADO
rounds: 2
risco_efetivo: alto
findings:
  bloqueante: 0
  alto: 0
  medio: 1
  sugestao: 6
checks:
  tests: PASS
  lint: PASS
  semgrep: PASS
  trivy: PASS
  gitleaks: PASS
fechados:
  - achado: "[ALTO] scripts/check-gate2-review.mjs — isenção content-only decidida pelo classificador da árvore do PR (A1)"
    commit: d72d53fab6587a13e1cafe2693bb5a1c7d0f99c12e86979c4da7d9e87eeaf4d6
    teste: tests/unit/gate2-content-exempt.test.ts (C11 e C12)
---

# Review `@sec` — `pipeline-conteudo` (site) — PR #111 — rodada 2

- **Spec:** `docs/specs/pipeline-conteudo.md` (`status: aprovado`; `risco_efetivo: alto`) · **ADR:** `estudemarxismo-cms/docs/adr/adr-0020-faixa-de-conteudo-no-ci-cd.md`
- **Issue:** `#107` · **PR:** `estudemarxismo/site#111` (`main` ← `feat/issue-107-pipeline-conteudo`)
- **Head congelado (rodada 2):** `d72d53fab6587a13e1cafe2693bb5a1c7d0f99c12e86979c4da7d9e87eeaf4d6`
- **Base congelada / merge-base:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004` (`= origin/main`)
- **Range congelado:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..d72d53fab6587a13e1cafe2693bb5a1c7d0f99c12e86979c4da7d9e87eeaf4d6` — **6 commits**, **12 arquivos**, +1079/−41
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 2 · **Data:** 25/12/2026
- **Veredito:** **`APROVADO`** — 0 `[BLOQUEANTE]`, **0 `[ALTO]`** (A1 **fechado**), **1 `[MÉDIO]`** (E3, pré-existente e fora do diff — card `t_03f9607e`), **6 `[SUGESTÃO]`** (A2–A7, todos com card).
- **Estado do PR no veredito (25/12/2026 20:10 UTC-3):** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`. **O head do PR já não é o head congelado:** às 19:55 o card `t_4b757fa1` (A2–A5, `done`) empurrou `1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1` em fast-forward sobre `d72d53f` (5 arquivos: `ci.yml`, `preview.yml`, `classify-scope.mjs`, `classify-scope.test.ts`, `docs/specs/pipeline-conteudo.md`). Este parecer cobre **somente** `6a22d02..d72d53f`; `1687c19` **não** foi revisado nesta rodada — o drift `d72d53f..1687c19` toca código, então o GATE 2 do PR #111 no head `1687c19` **não** casa este parecer. A rodada que cobre o head final é o card `t_fd6b7623`.

## Resumo executivo (rodada 2)

**A1 está corrigido e foi verificado a frio.** O commit `d72d53f` ("`fix(ci): GATE 2 lê o classificador do ref alvo (anti-forja A1)`") removeu o
`import { isContentPath } from './ci/classify-scope.mjs'` — que lia o classificador da **árvore do PR** — e passou a carregar
`TARGET_REF:scripts/ci/classify-scope.mjs` via `git show origin/main:…` + `import('data:text/javascript;base64,…')`, com **fail-safe** (sem
classificador no ref alvo, sem export `isContentPath` ou import falho ⇒ **não isenta**) e **lista de negação** `scripts/**`/`.github/**` como
defesa em profundidade. Reproduzi o ataque de A1 contra o código **anterior** (`18eb90e`: `## ✅ Isento — content-only`, exit **0**) e contra o
**head** (`d72d53f`: `## ❌ Sem parecer`, exit **1**), e isolei a camada do ref alvo (R7): com o classificador forjado só na árvore de trabalho
(o diff não toca `scripts/**`, então a lista de negação não age), o código anterior isenta e o head **não**. Os testes **C11** e **C12** entraram
sem remover nem afrouxar nenhuma das 20 asserções dos C1–C10 (+6 asserções novas). Checks determinísticos **todos PASS** no `d72d53f` (47 arquivos /
360 testes, lint 0, `astro check` 184/0/0/0, build 51 páginas, audit 0, YAML 6/6, Semgrep 0 findings, Trivy 0 CRITICAL/HIGH, Gitleaks 0 leaks,
CI 11 PASS + 2 skipping + 1 FAIL por design). `BOT_AUTHORS`, `docs/release-paths.txt` e a ordem das isenções **não** mudaram.

**O que resta aberto (não reprova a rodada):** **E3** `[MÉDIO]` **pré-existente** — o workflow ainda executa `scripts/check-gate2-review.mjs`
da árvore do PR (o commit `d72d53f` não toca `.github/workflows/gate2-review.yml`) — card `t_03f9607e`, fix em andamento no PR `#114`; e as
6 sugestões A2–A7 (cards `t_4b757fa1`, já corrigidas em `1687c19` **fora do range**, e `t_cb8dbf30`).

## Escopo do diff (6 commits, 12 arquivos, +1079/−41)

| Arquivo | Δ | O que muda |
| :--- | :--- | :--- |
| `.github/workflows/ci.yml` | +136/−28 | `scope` com checkout do ref base + classificador único; `content` ganha preview (`wrangler versions upload` + comentário `<!-- preview-url -->`) e upload do artefato `dist-<sha>`; `smoke` ganha metadata/envs do build + artefato; `pull-requests: write` no `content`; timeout 10→15 |
| `.github/workflows/security.yml` | +64/−1 | job `scope` (`Escopo (content-only?)`, checkout do ref base, 5 min); `semgrep` e `trivy-fs` com `needs: scope` + `if: ${{ !cancelled() && needs.scope.outputs.content_only != 'true' }}`; `gitleaks` byte-idêntico |
| `.github/workflows/preview.yml` | +41/−2 | job `scope` (mesmo contrato); `preview` com `needs: scope` + guard de fork + `!cancelled()` + `content_only != 'true'`; resto idêntico |
| `.github/workflows/deploy.yml` | +31/−0 | `actions: read`; `download-artifact` por `run-id`/`name: dist-<head_sha>`; guarda `dist/index.html`/`dist/pagefind`; fallback com `if: steps.artifact.outcome != 'success'` |
| `scripts/ci/classify-scope.mjs` | +100 | classificador único (`CONTENT_PATH_PATTERNS`, `isContentPath`, `classifyFiles`; caps 300/3000; `code` em erro/vazio) |
| `scripts/check-gate2-review.mjs` | +72/−5 | classificador lido de `TARGET_REF` (`git show` + `data:` URL) em vez do import da árvore do PR; fail-safe; lista de negação `scripts/**`/`.github/**`; `notes` no relatório; `main().catch()` fail-closed em `enforce` |
| `tests/unit/classify-scope.test.ts` | +100 | 14 casos do classificador (extensões, caps, normalização, config, rename, exit 0) |
| `tests/unit/gate2-content-exempt.test.ts` | +246 | C1–C12 em repo git temporário, `--mode enforce`; `origin/main` do fixture = commit-base; `CLEAN_GIT_ENV` |
| `tests/unit/pipeline-conteudo.test.ts` | +135 | 9 invariantes estruturais dos 4 workflows (base checkout, `if:`, artefato, guarda, `paths:`, R1) |
| `docs/DEPLOY.md` | +73/−2 | §1 pipeline, §1.1 deploy por artefato, §3.2 `allow_auto_merge`, §5 preview único |
| `docs/runbooks/gate2-review-check.md` | +78/−3 | isenção content-only, anti-forja A1 (ref alvo + fail-safe + lista de negação), C1–C12, `--no-renames`, fail-closed |
| `CHANGELOG.md` | +3/−0 | linha em `[Unreleased]` › `Changed` + entrada em `Fixed` (A1/rodada 2) |

## Verificação do A1 (rodada 2) — o que foi provado a frio

### As três camadas do fix, no head `d72d53f`

| Camada | Código (`Arquivo:linha`) | Comportamento verificado |
| :--- | :--- | :--- |
| 1 — classificador do **ref alvo** | `scripts/check-gate2-review.mjs:65`, `:112-124` (`loadTargetClassifier`) | `git show origin/main:scripts/ci/classify-scope.mjs` → `data:text/javascript;base64,…` → `import()` → `isContentPath` do **ref alvo**, nunca da árvore do PR |
| 2 — **fail-safe** | `scripts/check-gate2-review.mjs:210-217` | arquivo ausente no ref alvo, sem export `isContentPath`, ou import falho ⇒ `fn: null` ⇒ a isenção content-only **não** é concedida (nota `fail-safe, parecer exigido`) |
| 3 — **defesa em profundidade** | `scripts/check-gate2-review.mjs:69`, `:126`, `:205-209` | caminho do diff em `scripts/**` ou `.github/**` **veta** a isenção (`content-only vetado pela lista de negação (...)`) antes de qualquer import |
| — fallback de exceção | `scripts/check-gate2-review.mjs:302-308` | `main().catch()`: `enforce` ⇒ exit 1; `report` ⇒ exit 0 (contrato do modo, documentado em comentário) |

### Reproduções executadas pelo revisor (head `d72d53f`, node v26.15.1)

Scripts em `scratch/sec-107-r2/` (fora do repo); cada caso monta um repo git descartável, faz commits reais e aponta
`refs/remotes/origin/main` para o commit-base (como o CI).

| # | Cenário | Código julgado | Resultado obtido |
| :--- | :--- | :--- | :--- |
| R1 | PR forja `scripts/ci/classify-scope.mjs` (`isContentPath` → `true`) + `src/content/**` + `src/data/evil.ts` | head `d72d53f` | `## ❌ Sem parecer` · `ℹ️ content-only vetado pela lista de negação (scripts/ci/classify-scope.mjs)` · `RESULT: FAIL (exit 1)` |
| R2 | **mesmo ataque** de R1 | anterior `18eb90e` | `## ✅ Isento — content-only (3 arquivo(s) na faixa de conteúdo)` · `RESULT: PASS (exit 0)` — **prova RED** |
| R3 | content-only legítimo (`src/content/textos/pt-br/x.mdx`) | head `d72d53f` | `## ✅ Isento — content-only (1 arquivo(s) na faixa de conteúdo, classificador origin/main:scripts/ci/classify-scope.mjs)` · `RESULT: PASS (exit 0)` |
| R4 | código puro (`src/data/x.ts`), classificador intacto | head `d72d53f` | `## ❌ Sem parecer` · `RESULT: FAIL (exit 1)` |
| R5 | ref alvo **sem** o classificador (`origin/main` sem `scripts/ci/*`) + content-only | head `d72d53f` | `## ❌ Sem parecer` · `ℹ️ isenção content-only indisponível: arquivo ausente em origin/main (origin/main:scripts/ci/classify-scope.mjs) — fail-safe, parecer exigido` · exit 1 |
| R6 | `--classifier scripts/ci/classify-forged.mjs` (existe só na árvore do PR, não em `origin/main`) | head `d72d53f` | `## ❌ Sem parecer` · exit 1 (o caminho cai na lista de negação `scripts/**`; e mesmo sem ela o `git show` no ref alvo falharia ⇒ fail-safe) |
| R7 | **isola a camada 1:** classificador forjado **só na árvore de trabalho** (não commitado; diff = `src/content/**` + `src/data/evil.ts`, sem `scripts/**`) | `18eb90e` × `d72d53f` | `18eb90e`: `## ✅ Isento — content-only (2 arquivo(s))` · exit **0**; `d72d53f`: `## ❌ Sem parecer` · exit **1** |

R7 é o discriminante entre as duas camadas: sem nenhum caminho negado no diff, só a leitura do ref alvo reprova o classificador forjado.

### A1 — reprodução passo a passo (rodada 2)

Ambiente: host do revisor, `git` + `node v26.15.1`, repo `estudemarxismo-site` no head `d72d53f`.

1. Monta um repo descartável com `scripts/check-gate2-review.mjs`, `scripts/ci/classify-scope.mjs` (do commit julgado) e
   `docs/release-paths.txt` (de `6a22d02`); `git init -b main`; commit `base`; `git update-ref refs/remotes/origin/main <base>`.
2. **Forja o PR:** insere `return true;` no início de `isContentPath` em `scripts/ci/classify-scope.mjs`; adiciona
   `src/content/textos/pt-br/x.mdx` e `src/data/evil.ts`; commit `head`.
3. **Roda o check como o CI roda** (script copiado dentro do repo do PR, `--mode enforce`):

   ```text
   node scripts/check-gate2-review.mjs --repo estudemarxismo/site --pr 107 \
     --base <base> --head <head> --author opedropontes --mode enforce
   ```

   - head `d72d53f`: `## ❌ Sem parecer APROVADO cobrindo este head` + `ℹ️ content-only vetado pela lista de negação (scripts/ci/classify-scope.mjs)` + `RESULT: FAIL (exit 1)`.
   - cabeça `18eb90e` (rodada 1): `## ✅ Isento — content-only (3 arquivo(s) na faixa de conteúdo)` + `RESULT: PASS (exit 0)`.
4. **R7 (camada do ref alvo, sem lista de negação):** mesmo diff (sem `scripts/**`), classificador forjado **não commitado** na
   árvore de trabalho ⇒ `18eb90e` isenta (exit 0); `d72d53f` reprova (exit 1).
5. **Controlo positivo:** content-only legítimo continua isento no head, com o classificador de `origin/main` no relatório (R3).

**Por que A1 fecha:** as duas rotas do ataque original (adulterar o classificador — bloqueada nas três camadas; e confiar no
classificador da árvore — eliminada na camada 1) estão provadas contra o código anterior e o novo. O que **não** é fechado por
este commit é a execução do **próprio** `scripts/check-gate2-review.mjs` da árvore do PR (E3, pré-existente) — ver Pendências.

### Testes C11/C12 e regressão dos C1–C10

- `newRepo()` passou a copiar `scripts/` para o commit-base e os fixtures apontam `refs/remotes/origin/main` para ele — o
  classificador do fixture é o "confiável" da base, como no CI.
- C11 roda o check **copiado dentro** do repo do PR (`--script <repo>/scripts/check-gate2-review.mjs`), como o CI (merge ref).
- C12 apaga `refs/remotes/origin/main` e exige exit 1 com `fail-safe`.
- **Nenhuma asserção removida ou afrouxada:** as 20 asserções `expect(` dos C1–C10 são idênticas às de `18eb90e` (diff filtra só
  linhas +: 6 asserções novas — 3 em C11, 3 em C12).
- `CLEAN_GIT_ENV` remove `GIT_DIR`/`GIT_WORK_TREE`/`GIT_INDEX_FILE`/`GIT_COMMON_DIR`/`GIT_PREFIX`/`GIT_OBJECT_DIRECTORY`/
  `GIT_ALTERNATE_OBJECT_DIRECTORIES` dos comandos git dos fixtures. **Prova:** rodei a suíte num worktree descartável com
  `GIT_DIR`/`GIT_INDEX_FILE`/`GIT_WORK_TREE` exportados ⇒ 12/12 verdes e `HEAD`/`git status` inalterados (a corrupção de
  index/branch relatada no handoff não se repete).

## Contrato × implementação (spec §2–§8)

| Spec | O que exigia | Verificado no head | Situação |
| :--- | :--- | :--- | :--- |
| §2.4 / R1 | classificador único; sem regex duplicada | `scripts/ci/classify-scope.mjs` exporta `CONTENT_PATH_PATTERNS`, `isContentPath`, `classifyFiles`; `check-gate2-review.mjs` não tem regex de conteúdo (só a lista de negação `^(?:scripts\|\.github)/`, que **não** define conteúdo); teste R1 verde | OK |
| §2.4 / R2 | `content` sse ≥ 1 caminho e todos de conteúdo; erro/vazio/truncado ⇒ `code` | E4 (rodada 1) + `classify-scope.test.ts` 14 casos ⇒ 3 arquivos / 35 testes (classify + gate2 + pipeline) verdes no head | OK |
| §2.4 / R3 | rename pelos dois caminhos | `--jq '.[] \| .filename, (.previous_filename // empty)'` nos 3 workflows; `--no-renames` no GATE 2; C7 verde | OK |
| §3.2 / R6 | 8 contextos reportados em todo PR; sem `paths:` no evento | `grep -nE '^\s*paths(-ignore)?:' .github/workflows/*.yml` ⇒ 0; workflows disparam em todo PR; job skipped = Success | OK |
| §3.2 / R7–R8 | `!cancelled() && != 'true'` nos jobs novos; `scope` nunca falha | `security.yml` e `preview.yml` com o `if:` exato; `scope` com `set -uo pipefail` (sem `-e`), `\|\| echo code` e `content_only=false` de default; CI no head: os jobs `Escopo (content-only?)` PASS | OK |
| §3.2 / R19 (D3) | caminho de código do `ci.yml` inalterado | diff de `6a22d02..d72d53f` mantém `quality`/`e2e`/`lighthouse`/`smoke`/`scope` intactos; só `content` muda (nome, timeout, `pull-requests: write`) | OK (D3 fora do diff) |
| §3.3 / G1–G9 | isenção content-only path-based, depois da docs-only e antes do parecer; `BOT_AUTHORS` e allowlist intactos; `--no-renames`; C1–C12 | `check-gate2-review.mjs:182-219`; `BOT_AUTHORS`/`DEFAULT_ALLOWLIST` e `docs/release-paths.txt` **idênticos** à base; C1–C12 verdes | OK — A1 corrigido |
| §5 S | mitigação obrigatória: "PR que toca `.github/**` ou `scripts/**` nunca é `content`" | `scope` dos 3 workflows usa o classificador do **ref base** ✅; GATE 2 agora lê o classificador do **ref alvo** (`origin/main`) ✅ e ainda veta `scripts/**`/`.github/**` por lista de negação ✅ | **OK (era A1)** |
| §3.4 / R4–R5 | `scope` no `security.yml`; `semgrep`/`trivy-fs` condicionados; `gitleaks` sempre | `gitleaks` sem `needs`/`if`; `scope` com checkout base, `pull-requests: read`, `compare` no push; CI no head: `Gitleaks` PASS, `Semgrep` PASS, `Trivy` PASS | OK |
| §3.5 / R11–R13 | preview único no `content`; guard de fork; secrets só no step; comentário `<!-- preview-url -->` único; wrangler `4.174.0` | `ci.yml:219-271`; `preview.yml:61`; `wrangler@4.174.0` nos 3 pontos | OK — ressalvas A4/A5 (corrigidas fora do range em `1687c19`) |
| §3.6 / R14–R17 | artefato `dist-<sha>`; download por `run-id`; guarda `index.html`/`pagefind`; fallback; `workflow_dispatch` builda; kill-switch/concurrency inalterados | `ci.yml:276-283,507-514`; `deploy.yml:47-92`; `concurrency`/`ENABLE_CLOUDFLARE_DEPLOY`/`wrangler deploy` idênticos à base | OK |
| §3.8 / §8.1 | 1 build por PR/publicação; deploy por artefato | estrutura OK; prova ponta a ponta (V1–V8) depende do merge na `main` e do 1º PR de conteúdo assistido | a validar pós-merge |
| §8 | testes, lint, check, build, C1–C12, invariantes, regressão de código | §Checks abaixo; PR #111 (código) rodou a suíte integral no CI do head | OK |

## Checks determinísticos (rodada 2 — head `d72d53f`)

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Testes | `VITEST_MAX_WORKERS=4 npm test` · vitest 5.1.2 | exit 0 · **47 arquivos / 360 passed / 2 skipped** | `d72d53f` |
| Testes novos | `./node_modules/.bin/vitest run tests/unit/classify-scope.test.ts tests/unit/gate2-content-exempt.test.ts tests/unit/pipeline-conteudo.test.ts` · 5.1.2 | exit 0 · **3 arquivos / 35 testes** (14 + 12 + 9) | `d72d53f` |
| Testes anti-forja | `./node_modules/.bin/vitest run tests/unit/gate2-content-exempt.test.ts` · 5.1.2 | exit 0 · **1 arquivo / 12 testes** (C1–C12) | `d72d53f` |
| Lint | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros / 0 warnings** | `d72d53f` |
| Check | `npm run check` · astro 7.4.14 + @astrojs/check 0.9.12 | exit 0 · **184 arquivos: 0 erros / 0 warnings / 0 hints** | `d72d53f` |
| Build | `npm run build` · astro 7.4.14 + pagefind 1.6.0 | exit 0 · **51 páginas** (`dist/*.html`); pagefind indexa 32 | `d72d53f` |
| `npm audit` | `npm audit --audit-level=high` | exit 0 · **0 vulnerabilidades** | `d72d53f` |
| YAML | parse dos 6 workflows (`yaml` do repo) | exit 0 · **6/6 OK** | `d72d53f` |
| Semgrep | `semgrep scan --json --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit 6a22d02 .` · 1.190.0 | exit 0 · **242 regras em 9 arquivos · 0 findings** (0 ERROR); 2 `PartialParsing` pré-existentes (`ci.yml:413`, `${{ matrix.shard }}`) | `d72d53f` |
| Trivy | `trivy fs --scanners vuln,secret,misconfig --severity CRITICAL,HIGH --exit-code 1 head-clean` · 0.77.0 (binário Windows, zip sha256 `a9edb7f1…` = release checksums) | exit 0 · **1 target** (`package-lock.json`, lang-pkgs npm) · **0 vulns / 0 secrets / 0 misconfig** | `d72d53f` |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=6a22d02..d72d53f` · 8.30.1 | exit 0 · **6 commits (~58,10 KB) · no leaks found** | `d72d53f` |
| A11y/E2E | CI `E2E & A11y (shard 1/2)` e `(shard 2/2)` (run `51859712673`) | PASS · diff não toca UI | `d72d53f` |
| Lighthouse | CI `Lighthouse CI (mobile)` (run `51859712673`) | PASS | `d72d53f` |
| CI (`gh pr checks 111` no head) | todos os checks do head | 14 checks: **11 PASS**, 2 skipping (`content`, `smoke`), **1 FAIL** (`GATE 2 — parecer @sec` — esperado: `Sem parecer` + `content-only vetado pela lista de negação (.github/workflows/ci.yml…)` + `RESULT: FAIL (exit 1)`; run `51859712598`, `headSha=d72d53f`) | `d72d53f` |
| Markdownlint | `npx -y markdownlint-cli2@0.24.2 --config <política do cms>` nos 2 docs tocados | **base 41 = head 41** issues (todas pré-existentes no `CHANGELOG.md`, regra a regra idênticas); `docs/runbooks/gate2-review-check.md` **0 issues** | `d72d53f` |
| `verify-spec-evidence.mjs` | — | **N/A** — o script citado na spec §8/§8.2 **não existe** neste repo (`git ls-files \| grep verify-spec` = vazio) | `d72d53f` |

## Rodadas

### Rodada 1 — 2026-12-25 — `REPROVADO` · 0 `[BLOQUEANTE]` · 1 `[ALTO]` · 0 `[MÉDIO]` · 6 `[SUGESTÃO]` (histórico)

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| A1 | `[ALTO]` | `scripts/check-gate2-review.mjs:37`, `:170` · `.github/workflows/gate2-review.yml:47-53` | **GATE 2 decide a isenção content-only pelo classificador da árvore do PR.** O workflow faz checkout do *merge ref* e roda `node scripts/check-gate2-review.mjs`; o script importava `isContentPath` de `./ci/classify-scope.mjs` — o do PR. PR que torne `isContentPath` sempre `true` + qualquer arquivo de código fica `content-only` e o check obrigatório `GATE 2 — parecer @sec` fica verde sem parecer. Contraria a mitigação obrigatória da spec §5 S ("PR que toca `.github/**` ou `scripts/**` nunca é `content`") | E1 (forja) × E2 (controle) × E3 (base) em `18eb90e`: forja ⇒ `Isento — content-only`, exit 0 |
| A2 | `[SUGESTÃO]` | `scripts/ci/classify-scope.mjs:73-81` | `--source` desconhecido desliga o cap de truncamento (`CAPS[source]` = `undefined`). Nenhum chamador passa valor inválido hoje | E4: 300 caminhos com `--source compare` ⇒ `code`; com `--source bogus` ⇒ `content` |
| A3 | `[SUGESTÃO]` | `tests/unit/classify-scope.test.ts:86-88` | B6 (exceção interna ⇒ `code` + `::warning`, exit 0) sem teste automatizado (spec §8 cita B6) | `node scripts/ci/classify-scope.mjs --source paths 0<&-` ⇒ `code`, exit 0 |
| A4 | `[SUGESTÃO]` | `.github/workflows/ci.yml:236-244` (copiado de `preview.yml:100-108`) | Fallback `*.workers.dev` do "Extract preview URL" inalcançável sob o shell default do Actions (`bash -eo pipefail`): 1º `grep` sem match sai 1 sem a mensagem `::error::` | `bash -eo pipefail ./extract_step.sh` sem "preview url" ⇒ exit 1 sem saída |
| A5 | `[SUGESTÃO]` | `.github/workflows/ci.yml:264` (idem `preview.yml:127`) | Busca do comentário `<!-- preview-url -->` sem `--paginate` (30 por página): PR com > 30 comentários pode criar 2º comentário de preview (quebra "um comentário por PR", spec §3.5) | `gh api` sem `--paginate`; padrão idêntico no `preview.yml` |
| A6 | `[SUGESTÃO]` | repo `site` (sem `.markdownlint-cli2.jsonc`; spec §8 "Lint") | Critério "markdownlint 0 issues" não reproduzível no repo (sem config/gate): regras default dão 364 erros na base | Medição base × head (rodada 1) |
| A7 | `[SUGESTÃO]` | `docs/specs/pipeline-conteudo.md` §8 e §8.2 | `verify-spec-evidence.mjs` citado como gate de lint das docs **não existe** neste repo ⇒ critério não instrumentado (N/A) | `git ls-files \| grep -i verify-spec` = vazio |

### Rodada 1 — head `18eb90e` — checks determinísticos (histórico)

| Check | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- |
| Testes | exit 0 · 47 arquivos / 360 passed / 2 skipped | `18eb90e` |
| Testes novos | exit 0 · 3 arquivos / 33 testes (14 + 10 + 9) | `18eb90e` |
| Lint · Check · Build | exit 0 · 0 erros · 184/0/0/0 · 51 páginas | `18eb90e` |
| Semgrep | exit 0 · 242 regras / 9 arquivos · 0 findings | `18eb90e` |
| Trivy | exit 0 · 1 target (lang-pkgs npm) · 0 CRITICAL/HIGH | `18eb90e` |
| Gitleaks | exit 0 · 5 commits · no leaks found | `18eb90e` |
| CI | 11 PASS + 2 skipping + 1 FAIL por design (`GATE 2 — parecer @sec`) | `18eb90e` |

### Rodada 2 — 2026-12-25 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 1 `[MÉDIO]` · 6 `[SUGESTÃO]`

| # | Severidade | Local (`Arquivo:linha`) | Antes (`18eb90e`) | Depois (`d72d53f`) |
| :--- | :--- | :--- | :--- | :--- |
| A1 | `[ALTO]` | `scripts/check-gate2-review.mjs:112-124`, `:205-217` | `import { isContentPath } from './ci/classify-scope.mjs'` (árvore do PR); forja ⇒ `Isento`, exit 0 (R2) | classificador de `origin/main` via `git show` + `data:` URL; fail-safe; lista de negação `scripts/**`/`.github/**`; forja ⇒ `Sem parecer`, exit 1 (R1, R7). **Fechado** |
| A2 | `[SUGESTÃO]` | `scripts/ci/classify-scope.mjs` | aberto | corrigido em `1687c19` (fora do range; `t_4b757fa1` `done`) |
| A3 | `[SUGESTÃO]` | `tests/unit/classify-scope.test.ts` | aberto | corrigido em `1687c19` (fora do range; `t_4b757fa1` `done`) |
| A4 | `[SUGESTÃO]` | `.github/workflows/ci.yml`, `preview.yml` | aberto | corrigido em `1687c19` (fora do range; `t_4b757fa1` `done`) |
| A5 | `[SUGESTÃO]` | `.github/workflows/ci.yml`, `preview.yml` | aberto | corrigido em `1687c19` (fora do range; `t_4b757fa1` `done`) |
| A6 | `[SUGESTÃO]` | repo `site` (markdownlint) | aberto | aberto — `t_cb8dbf30` (em andamento) |
| A7 | `[SUGESTÃO]` | `docs/specs/pipeline-conteudo.md` §8/§8.2 | aberto | aberto — `t_cb8dbf30` (em andamento) |
| E3 | `[MÉDIO]` (pré-existente, fora do diff) | `.github/workflows/gate2-review.yml`, `scripts/check-gate2-review.mjs` | `gate2-review.yml` executa o check da árvore do PR (tamper do próprio gate ⇒ `process.exit(0)`) | **inalterado** no `d72d53f` (o commit não toca o workflow); fix em andamento no PR `#114` (`t_03f9607e`) |

## Fechados

| Achado | Commit | Teste |
| :--- | :--- | :--- |
| A1 `[ALTO]` — isenção content-only decidida pelo classificador da árvore do PR | `d72d53fab6587a13e1cafe2693bb5a1c7d0f99c12e86979c4da7d9e87eeaf4d6` | `tests/unit/gate2-content-exempt.test.ts` — C11 (forja ⇒ exit 1) e C12 (ref alvo sem classificador ⇒ exit 1); reprodução R1/R2/R7 do revisor |

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| E3 | `[MÉDIO]` (pré-existente, fora do diff) | `gate2-review.yml` executa `scripts/check-gate2-review.mjs` da árvore do PR (tamper do gate) | `t_03f9607e` (fix no PR `#114`) | `@infra` |
| A2–A5 | `[SUGESTÃO]` | `--source` inválido; B6 sem teste; fallback sob `-e`; `--paginate` no comentário | `t_4b757fa1` (`done`; corrigido em `1687c19`, fora deste range) | `@infra` |
| A6 | `[SUGESTÃO]` | markdownlint não instrumentado no repo `site` | `t_cb8dbf30` | `@infra` |
| A7 | `[SUGESTÃO]` | `verify-spec-evidence.mjs` citado na spec não existe no repo | `t_cb8dbf30` | `@infra` |
| — | processo (head móvel) | Head atual do PR `#111` = `1687c19` (A2–A5, `t_4b757fa1`), **não coberto** por este parecer (drift `d72d53f..1687c19` toca código) | `t_fd6b7623` | `@sec` |

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Sem tratamento novo de dado pessoal: o diff é CI/CD (workflows, classificador, GATE 2, docs). |
| 2 | Minimização | `N/A` | Nenhum dado novo coletado; o artefato de build carrega só o `dist/` do site. |
| 3 | PII em logs/URLs/analytics | `OK` | O diff não adiciona log nem URL com dado pessoal: `::notice::` só imprime `content_only`; o comentário de preview só leva a URL do preview; `gitleaks --redact` preservado; `PUBLIC_CF_WEB_ANALYTICS_TOKEN` já existia (`vars`, beacon público do site). O novo relatório do GATE 2 imprime o caminho do classificador do ref alvo e caminhos do diff — nenhum dado pessoal. |
| 4 | Dado de menor | `N/A` | `sem coleta de dado de menor no portal` — inalterado. |
| 5 | Retenção e descarte | `OK` | Artefato `dist-<sha>` com `retention-days: 7` (`ci.yml:282,513`); nenhum novo armazenamento de dado. |
| 6 | Direitos do titular | `N/A` | Nenhum dado pessoal novo; direitos inalterados. |
| 7 | Fixtures e ambientes não-produção | `OK` | Fixtures de teste em TLD reservado (`t@t.test`, `tests/unit/gate2-content-exempt.test.ts`) e diretórios temporários (`mkdtempSync`); nenhum dado real. |

## STRIDE

`risco_efetivo: alto` (spec `risco_provisorio: alto`; triagem `auth: true`, `contrato_cross_repo: true`).

| Categoria | Ameaça | Mitigação verificada | Evidência (`path:line`) / teste | Situação |
| :--- | :--- | :--- | :--- | :--- |
| **S** — Falsificação (Spoofing) | PR forja `content-only` adulterando o classificador ou o workflow (o workflow de `pull_request` roda do *merge ref*; script local lido da árvore do PR) | `scope` do `ci.yml`/`security.yml`/`preview.yml`: checkout do **ref base** + classificador da `main` + lista de caminhos pela API; **GATE 2**: classificador lido do **ref alvo** (`git show` + `data:` URL), fail-safe e lista de negação `scripts/**`/`.github/**` | `ci.yml:69-73`, `security.yml:68-72`, `preview.yml:32-36`; `scripts/check-gate2-review.mjs:65,112-124,205-217`; testes C11/C12; reproduções R1/R2/R5/R7 | **OK** (A1 fechado; residual E3 pré-existente) |
| **T** — Adulteração (Tampering) | MDX do PR de conteúdo injeta HTML cru/`<script>`/`import`/expressão executada no build | A isenção é só de **parecer**: `astro check` + build + Zod seguem como gate; allowlist de extensão (`.html`/`.svg` ⇒ `code`; `content.config.ts` ⇒ `code`); CSP inalterada. Residual R3/D2 (guard de build) documentado e aceito no GATE 1 (card próprio) | `classify-scope.mjs:48-51`; C6/C9; spec §5-T e §5.1 R3; D2 fora do diff | OK — residual D2 |
| **R** — Repúdio (Repudiation) | auto-merge apaga o ato humano do merge | O auto-merge vive no `estudemarxismo/cms` (card separado `t_e25fe05b`); este PR não cria merge automático no `site` e mantém PR/commit atribuídos; o GATE 2 registra motivo/allowlist no step summary | spec §5-R; `check-gate2-review.mjs:259-300`; `docs/DEPLOY.md` §3.2 | N/A no diff (cms) |
| **I** — Vazamento de dados (Information disclosure) | job `content` passa a segurar `CLOUDFLARE_API_TOKEN` + `pull-requests: write` enquanto builda conteúdo do PR | `CLOUDFLARE_*` só no `env` do step de upload (`ci.yml:225-227`); guard de fork nos 3 steps de preview; `persist-credentials: false` no `scope`; exposição pré-existente em `preview.yml`; nenhum log/token novo | `ci.yml:219-271`; `preview.yml:88-92`; `security.yml:58-60` | OK — fronteira pré-existente |
| **D** — Negação de serviço (Denial of service) | PR de conteúdo patológico (centenas de arquivos, expressão custosa) trava fila/build; doS no classificador | Cap 300 (`compare`) / 3000 (`pr-files`) no classificador; `timeout-minutes` 15 (`content`) e 5 (`scope`); `concurrency` com `cancel-in-progress`; classificador é filtro puro (~1 s, sem rede); o `loadTargetClassifier` faz 1 `git show` + 1 import (ms) | `classify-scope.mjs:45,74`; `classify-scope.test.ts:74-80`; `ci.yml:10-12,57,171`; `security.yml:41-43`; `preview.yml:13-15` | OK |
| **E** — Elevação de privilégio (Elevation of privilege) | isenção/auto-merge passa a mesclar sozinho caminho que antes exigia parecer | Isenção **path-based** e estreita (allowlist de extensão + all-or-nothing); `BOT_AUTHORS` e `docs/release-paths.txt` idênticos à base; `estudemarxismo-cms[bot]` **não** é isento por autor; ruleset exige os 8 contextos; auto-merge só no `cms`, fora deste repo | `check-gate2-review.mjs:72-73,182-219`; `release-paths.txt` (delta 0); ruleset `30040966`; C1–C12 | OK |

## Não verificado neste range (V1–V8 da spec §8.1)

- **V1–V5, V7, V8** (1º PR de conteúdo assistido, deploy por artefato na `main`, fallback/guarda,
  rollback, kill-switch): exigem o merge na `main` e execução real dos workflows; a estrutura está
  travada pelos 9 invariantes de `tests/unit/pipeline-conteudo.test.ts` e o PR #111 (código) exercitou
  o caminho de código (suíte integral + `preview.yml`) no CI. Validar pós-merge no 1º PR de conteúdo.
- **V6** (auto-merge): card separado no `cms` (`t_e25fe05b`); `allow_auto_merge=false` hoje (lido via
  API em 25/12/2026) — pré-requisito de implantação (`@infra`/Maestro), fora deste diff.
- **`1687c19` (A2–A5)** — fora do range congelado; a verificação é do card `t_fd6b7623`.

## Observações (não-achados)

- **C11 é interrompido pela lista de negação antes de consultar o classificador do ref alvo** (o diff do
  fixture inclui `scripts/ci/classify-scope.mjs`). A asserção é sobre o resultado (exit 1 / `Sem parecer`),
  que vale de qualquer forma; a camada do ref alvo foi isolada por R7 (classificador forjado só na árvore
  de trabalho, sem caminho negado no diff). Não é defeito — é limite da cobertura do teste.
- `--classifier`/`GATE2_CLASSIFIER_PATH` (flag de depuração; o CI não define) não está documentado no
  runbook nem no cabeçalho de uso. Sem impacto no gate; nit de documentação.
- `main().catch()` muda o exit de `report` de 1 (exceção não tratada) para 0 — o contrato do modo é "nunca
  falha o job"; `enforce` continua fail-closed (exit 1). Documentado em comentário (`:302-308`).

## Referências

- Spec `docs/specs/pipeline-conteudo.md` · ADR `estudemarxismo-cms/docs/adr/adr-0020-faixa-de-conteudo-no-ci-cd.md`
- `docs/runbooks/gate2-review-check.md` · `docs/DEPLOY.md` · `docs/reviews/README.md` · `docs/reviews/TEMPLATE.md`
- PR `estudemarxismo/site#111` (head congelado `d72d53f`; head vivo no veredito `1687c19`) · Issue `estudemarxismo/site#107`
- PR `estudemarxismo/site#112` (este parecer, roda em cima da rodada 1) · PR `estudemarxismo/site#114` (fix do E3)
- Ruleset `protege-main` (`id 30040966`): 8 contextos obrigatórios, `required_approving_review_count: 0`, `require_extra_approval_for_unattributed_changes: true`
