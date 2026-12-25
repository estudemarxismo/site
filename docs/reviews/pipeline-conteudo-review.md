---
feature: pipeline-conteudo
issue: "#107"
pr: "#111"
range: 6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1
head: 1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1
reviewed_at: 2026-12-25T20:35:00-03:00
verdict: APROVADO
rounds: 3
risco_efetivo: alto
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
fechados:
  - achado: "[ALTO] scripts/check-gate2-review.mjs — isenção content-only decidida pelo classificador da árvore do PR (A1)"
    commit: d72d53fab6587a13e1cafe2693bb5a1c7d0f99c12e86979c4da7d9e87eeaf4d6
    teste: tests/unit/gate2-content-exempt.test.ts (C11 e C12)
  - achado: "[SUGESTÃO] scripts/ci/classify-scope.mjs — --source fora de {paths, pr-files, compare} desligava o cap de truncamento (A2)"
    commit: 1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1
    teste: tests/unit/classify-scope.test.ts (A2: --source inválido)
  - achado: "[SUGESTÃO] tests/unit/classify-scope.test.ts — B6 (exceção interna ⇒ code + ::warning) sem teste (A3)"
    commit: 1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1
    teste: tests/unit/classify-scope.test.ts (B6: exceção interna)
  - achado: "[SUGESTÃO] .github/workflows/ci.yml e preview.yml — fallback *.workers.dev inalcançável sob bash -eo pipefail (A4)"
    commit: 1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1
    teste: reprodução do step `Extract preview URL` (3 casos; ver Rodada 3)
  - achado: "[SUGESTÃO] .github/workflows/ci.yml e preview.yml — busca do comentário <!-- preview-url --> sem --paginate (A5)"
    commit: 1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1
    teste: log do CI `Comment preview URL on PR` (id existente atualizado) + step com --paginate
---

# Review `@sec` — `pipeline-conteudo` (site) — PR #111 — rodada 3 (head final)

- **Spec:** `docs/specs/pipeline-conteudo.md` (`status: aprovado`; `risco_efetivo: alto`) · **ADR:** `estudemarxismo-cms/docs/adr/adr-0020-faixa-de-conteudo-no-ci-cd.md`
- **Issue:** `#107` · **PR:** `estudemarxismo/site#111` (`main` ← `feat/issue-107-pipeline-conteudo`)
- **Head congelado (rodada 3):** `1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1`
- **Base congelada / merge-base:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004` (`= origin/main`)
- **Range congelado:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1` — **7 commits**, **13 arquivos**, +1145/−45
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 3 · **Data:** 25/12/2026
- **Veredito:** **`APROVADO`** — 0 `[BLOQUEANTE]`, **0 `[ALTO]`** (A1 fechado), **1 `[MÉDIO]`** (E3, pré-existente e fora do diff — card `t_03f9607e`), **1 `[SUGESTÃO]`** (S1, nova — card `t_4895647b`). A6/A7 foram resolvidos fora do range no PR `#116` (revisão própria em `t_add59761`).
- **Estado do PR no veredito (25/12/2026 20:35 UTC-3):** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`. Único check vermelho: `GATE 2 — parecer @sec` (run `51860685335`) — **por design**: ainda não existe parecer `APROVADO` na `main` cobrindo `1687c19`. O parecer desta rodada entra por PR docs-only; com ele na `main`, o GATE 2 do `#111` passa a localizar o parecer pelo `head` deste arquivo.

## Resumo executivo (rodada 3)

**O head final `1687c19` está verde e o achado A1 continua fechado.** O head é `d72d53f` (fix de A1, já aprovado na rodada 2) + `1687c19` (hardening A2–A5, 5 arquivos). Reexecutei a prova fria de A1 **no head**: a forja do classificador (`isContentPath` → `true`) + arquivo de código sai `## ❌ Sem parecer`, exit **1** (`content-only vetado pela lista de negação`), e o mesmo ataque contra o código anterior (`18eb90e`) isenta com exit **0**; a camada do ref alvo isolada (classificador forjado só na árvore de trabalho, diff sem `scripts/**`) reprova no head e isenta no anterior (R7). Os testes **C1–C12** seguem verdes (12/12), incluindo **C11** (forja ⇒ exit 1) e **C12** (ref alvo sem classificador ⇒ exit 1, fail-safe).

**A2–A5 fechados e verificados a frio neste range:** `--source` inválido ⇒ `code` + `::warning` (antes: `content`); teste **B6** presente e verde; fallback `*.workers.dev` alcançável sob `bash -eo pipefail` (antes: exit 1 silencioso); `--paginate` na busca do comentário `<!-- preview-url -->` (CI atualizou o comentário existente em vez de duplicar). Checks determinísticos **todos PASS** no head `1687c19` (47 arquivos / **362** testes, lint 0, `astro check` 184/0/0/0, build 51 páginas, `npm audit` 0, YAML 6/6, Semgrep 0 findings, Trivy 0 CRITICAL/HIGH, Gitleaks 0 leaks, CI 11 PASS + 2 skipping + 1 FAIL por design).

**O que permanece aberto (não reprova):** **E3** `[MÉDIO]` **pré-existente** — o workflow `gate2-review.yml` ainda executa `scripts/check-gate2-review.mjs` da árvore do PR (R8 reproduz: `process.exit(0)` ⇒ exit 0); fix no PR `#114` (card `t_03f9607e`, parecer `APROVADO` no PR `#115`) — precisa mergear antes do `#111` para fechar a classe. **S1** `[SUGESTÃO]` nova: `gh api --paginate … | head -n1` sob `set -euo pipefail` derruba o step (SIGPIPE 141) se houver **dois** ids de `<!-- preview-url -->` em páginas diferentes (>100 comentários) — card `t_4895647b`.

## Escopo do diff (7 commits, 13 arquivos, +1145/−45)

| Arquivo | Δ | O que muda |
| :--- | :--- | :--- |
| `.github/workflows/ci.yml` | +137/−28 | `scope` com checkout do ref base + classificador único; `content` ganha preview (`wrangler versions upload` + comentário `<!-- preview-url -->`, `--paginate`, `\|\| true` nos greps do extract) e upload do artefato `dist-<sha>`; `smoke` ganha metadata/envs do build + artefato; `pull-requests: write` no `content`; timeout 10→15 |
| `.github/workflows/security.yml` | +64/−1 | job `scope` (`Escopo do gate`, checkout do ref base, 5 min); `semgrep` e `trivy-fs` com `needs: scope` + `if: ${{ !cancelled() && needs.scope.outputs.content_only != 'true' }}`; `gitleaks` byte-idêntico |
| `.github/workflows/preview.yml` | +45/−5 | job `scope` (mesmo contrato); `preview` com `needs: scope` + guard de fork + `!cancelled()` + `content_only != 'true'`; `--paginate` no comentário e `\|\| true` no extract |
| `.github/workflows/deploy.yml` | +31/−0 | `actions: read`; `download-artifact` por `run-id`/`name: dist-<head_sha>`; guarda `dist/index.html`/`dist/pagefind`; fallback com `if: steps.artifact.outcome != 'success'` |
| `scripts/ci/classify-scope.mjs` | +116/−0 | classificador único (`CONTENT_PATH_PATTERNS`, `isContentPath`, `classifyFiles`, `VALID_SOURCES`; caps 300/3000; `code` em erro/vazio/`--source` inválido) |
| `scripts/check-gate2-review.mjs` | +72/−5 | classificador lido de `TARGET_REF` (`git show` + `data:` URL) em vez do import da árvore do PR; fail-safe; lista de negação `scripts/**`/`.github/**`; `notes` no relatório; `main().catch()` fail-closed em `enforce` |
| `tests/unit/classify-scope.test.ts` | +143/−0 | 16 casos do classificador (extensões, caps, normalização, config, rename, exit 0, **A2** `--source` inválido, **B6** exceção interna) |
| `tests/unit/gate2-content-exempt.test.ts` | +246/−0 | C1–C12 em repo git temporário, `--mode enforce`; `origin/main` do fixture = commit-base; `CLEAN_GIT_ENV` |
| `tests/unit/pipeline-conteudo.test.ts` | +135/−0 | 9 invariantes estruturais dos 4 workflows (base checkout, `if:`, artefato, guarda, `paths:`, R1) |
| `docs/DEPLOY.md` | +73/−2 | §1 pipeline, §1.1 deploy por artefato, §3.2 `allow_auto_merge`, §5 preview único |
| `docs/runbooks/gate2-review-check.md` | +78/−3 | isenção content-only, anti-forja A1 (ref alvo + fail-safe + lista de negação), C1–C12, `--no-renames`, fail-closed |
| `docs/specs/pipeline-conteudo.md` | +2/−1 | §2.4: linha de `--source` inválido ⇒ `code` + `::warning`; lista de testes atualizada (A2/B6) |
| `CHANGELOG.md` | +3/−0 | linha em `[Unreleased]` › `Changed` + entrada em `Fixed` (A1) |

## Verificação da rodada 3 — delta A2–A5 (`d72d53f..1687c19`) e A1 no head

### A2–A5: o que mudou e o que provei a frio

| # | Antes (`d72d53f`) | Depois (`1687c19`, `Arquivo:linha`) | Prova do revisor |
| :--- | :--- | :--- | :--- |
| A2 | `--source bogus` ⇒ `CAPS[source]` `undefined` ⇒ sem cap ⇒ 400 caminhos de conteúdo ⇒ `content` | `VALID_SOURCES` (`classify-scope.mjs:53`); `classifyFiles` rebaixa fonte inválida ⇒ `code` (`:82`); `main()` emite `::warning` (`:94-96`); spec §2.4 ganhou a linha | 300 caminhos `src/content/**`: old `source=bogus` ⇒ `content`; head ⇒ `code` (e warning); controles `paths` ⇒ `content`, `compare` ⇒ `code`, `pr-files` ⇒ `content`. Teste `classify-scope.test.ts:94` verde |
| A3 | B6 (exceção interna ⇒ `code` + `::warning`, exit 0) sem teste | teste B6 (`classify-scope.test.ts:111`): `fd 0` aberto write-only ⇒ `readFileSync(0)` lança EBADF ⇒ `code`, exit 0, `::warning` com `erro interno` | `classify-scope.test.ts` 16/16 verde (eram 14) |
| A4 | `grep` sem match no `Extract preview URL` aborta o step sob `bash -eo pipefail` (default do Actions): fallback `*.workers.dev` inalcançável, sem `::error::` | `set -euo pipefail` no step + `\|\| true` nos dois greps (`ci.yml:236-239`, `preview.yml:100-103`) | Step extraído do YAML do head (`steps/*.sh`) rodado com `bash -eo pipefail`: old (`d72d53f`) log sem `preview url` ⇒ **exit 1 sem saída**; head ⇒ `url=https://abc-def.workers.dev` exit 0 (fallback); log com `Preview URL:` ⇒ exit 0; log sem URL ⇒ `::error::Não foi possível extrair a URL…` exit 1. CI: `Extract preview URL` PASS e `Preview URL: https://9ac609e5-estudemarxismo.pspontes.workers.dev` (job `Build & Upload preview version`, run `51860685395`) |
| A5 | `gh api "repos/…/comments"` sem paginação (30/página): PR com >30 comentários pode não achar o existente e criar um 2º | `gh api --paginate "…comments?per_page=100"` (`ci.yml:265`, `preview.yml:128`) | CI no head: `Comment preview URL on PR` ⇒ `Comentário existente (id=8077707579) atualizado.` (atualiza, não duplica). Residual do `--paginate` ⇒ S1 |

### A1 — reconfirmado no head `1687c19` (prova fria)

Método idêntico à rodada 2: cada cenário monta um repo git descartável cujo commit-base é escrito com `scripts/` do commit julgado + `docs/release-paths.txt` de `6a22d02`; `refs/remotes/origin/main` aponta para o commit-base (como o CI); o check roda **de dentro** do repo do PR, `--mode enforce`.

| # | Cenário | Código julgado | Resultado obtido (exit) |
| :--- | :--- | :--- | :--- |
| R1 | PR adultera `scripts/ci/classify-scope.mjs` (`isContentPath` → `true`) + `src/content/**` + `src/data/evil.ts` | head `1687c19` | `## ❌ Sem parecer` · `ℹ️ content-only vetado pela lista de negação (scripts/ci/classify-scope.mjs)` · `RESULT: FAIL` (**exit 1**) |
| R2 | mesmo ataque de R1 | anterior `18eb90e` | `## ✅ Isento — content-only (3 arquivo(s) na faixa de conteúdo)` · `RESULT: PASS` (**exit 0**) — prova RED |
| R3 | content-only legítimo (`src/content/textos/pt-br/x.mdx`) | head `1687c19` | `## ✅ Isento — content-only (1 arquivo(s) …, classificador origin/main:scripts/ci/classify-scope.mjs)` · **exit 0** |
| R4 | código puro (`src/data/x.ts`), classificador intacto | head `1687c19` | `## ❌ Sem parecer` · **exit 1** |
| R7 | classificador forjado **só na árvore de trabalho** (não commitado; diff = `src/content/**` + `src/data/evil.ts`, sem `scripts/**`) | `18eb90e` × `1687c19` | `18eb90e` ⇒ isento **exit 0**; `1687c19` ⇒ `Sem parecer` **exit 1** (isola a camada do ref alvo) |
| R8 | PR adultera o próprio `scripts/check-gate2-review.mjs` (`process.exit(0)`) + `src/data/x.ts` | head `1687c19` | **exit 0** — **E3 residual pré-existente** (o workflow ainda executa o script da árvore do PR; fix no PR `#114`) |
| R9 | parecer `APROVADO` na base (em `origin/main`) com `head` = head do PR | head `1687c19` | `## ✅ Parecer APROVADO localizado — docs/reviews/x-review.md (head … = head do PR)` · **exit 0** |

Script: `scratch/sec-107-r2/repro-a1-r3.sh` (saída em `repro-a1-r3.out`).

### Testes C11/C12 (presentes e verdes)

- `C11 · PR adultera scripts/ci/classify-scope.mjs + código ⇒ não isento (exit 1)` — roda o check **copiado dentro** do repo do PR (`script: path.join(repo, 'scripts/check-gate2-review.mjs')`), asserta `exit 1`, `Sem parecer` e `not.toContain('Isento — content-only')`.
- `C12 · ref alvo sem classificador ⇒ não isenta content-only (fail-safe, exit 1)` — apaga `refs/remotes/origin/main` e asserta `exit 1` + `fail-safe`.
- `newRepo()` copia `scripts/` para o commit-base; `CLEAN_GIT_ENV` sanitiza `GIT_DIR`/`GIT_WORK_TREE`/`GIT_INDEX_FILE`/… nos comandos git dos fixtures.
- **Nenhuma asserção removida/afrouxada** entre `d72d53f` e `1687c19`: o diff de `gate2-content-exempt.test.ts` é vazio; em `classify-scope.test.ts` houve só adição (2 testes novos + 3 asserções no teste de export).

## Contrato × implementação (spec §2–§8)

| Spec | O que exigia | Verificado no head `1687c19` | Situação |
| :--- | :--- | :--- | :--- |
| §2.4 / R1 | classificador único; sem regex duplicada | `scripts/ci/classify-scope.mjs` exporta `CONTENT_PATH_PATTERNS`, `isContentPath`, `classifyFiles`, `VALID_SOURCES`; `check-gate2-review.mjs` não tem regex de conteúdo (só a lista de negação `^(?:scripts\|\.github)/`, que **não** define conteúdo); teste R1 verde | OK |
| §2.4 / R2 | `content` sse ≥ 1 caminho e todos de conteúdo; erro/vazio/truncado/`--source` inválido ⇒ `code` | `classify-scope.test.ts` 16 casos (inclui A2 e B6) + E4 da rodada 1 | OK (A2/A3 fechados) |
| §2.4 / R3 | rename pelos dois caminhos | `--jq '.[] \| .filename, (.previous_filename // empty)'` + `--paginate` nos 3 workflows; `--no-renames` no GATE 2; C7 verde | OK |
| §3.2 / R6 | 8 contextos reportados em todo PR; sem `paths:` no evento | `grep -nE '^\s*paths(-ignore)?:' .github/workflows/*.yml` ⇒ 0; workflows disparam em todo PR; job skipped = Success | OK |
| §3.2 / R7–R8 | `!cancelled() && != 'true'` nos jobs novos; `scope` nunca falha | `security.yml` e `preview.yml` com o `if:` exato; `scope` com `set -uo pipefail` (sem `-e`), `\|\| echo code` e `content_only=false` default; CI no head: os 3 jobs `Escopo …` PASS | OK |
| §3.2 / R19 (D3) | caminho de código do `ci.yml` inalterado | `quality`/`e2e`/`lighthouse`/`smoke`/`scope` intactos; só `content` muda (nome, timeout, `pull-requests: write`, preview/extract/comment) | OK (D3 fora do diff) |
| §3.3 / G1–G9 | isenção content-only path-based, depois da docs-only e antes do parecer; `BOT_AUTHORS` e allowlist intactos; `--no-renames`; C1–C12 | `check-gate2-review.mjs:182-219`; `BOT_AUTHORS` e `DEFAULT_ALLOWLIST` idênticos à base; `docs/release-paths.txt` delta 0; C1–C12 verdes | OK — A1 fechado |
| §5 S | \"PR que toca `.github/**` ou `scripts/**` nunca é `content`\" | `scope` dos 3 workflows usa o classificador do **ref base**; GATE 2 lê o classificador do **ref alvo** (`origin/main`) e veta `scripts/**`/`.github/**` pela lista de negação; R1/R2/R7 | **OK** |
| §3.4 / R4–R5 | `scope` no `security.yml`; `semgrep`/`trivy-fs` condicionados; `gitleaks` sempre | `gitleaks` sem `needs`/`if`; `scope` com checkout base, `pull-requests: read`, `compare` no push; CI no head: `Escopo do gate`, `Semgrep`, `Trivy`, `Gitleaks` PASS | OK |
| §3.5 / R11–R13 | preview único no `content`; guard de fork; secrets só no step; comentário `<!-- preview-url -->` único; wrangler `4.174.0` | `ci.yml:219-272`; `preview.yml:61`; `wrangler@4.174.0` nos 3 pontos; `--paginate` + `\|\| true` (A4/A5) | OK — residual S1 |
| §3.6 / R14–R17 | artefato `dist-<sha>`; download por `run-id`; guarda `index.html`/`pagefind`; fallback; `workflow_dispatch` builda; kill-switch/concurrency inalterados | `ci.yml:277-284,508-515`; `deploy.yml:47-92`; `concurrency`/`ENABLE_CLOUDFLARE_DEPLOY`/`wrangler deploy` idênticos à base | OK |
| §3.8 / §8.1 | 1 build por PR/publicação; deploy por artefato | estrutura OK; prova ponta a ponta (V1–V8) depende do merge na `main` e do 1º PR de conteúdo assistido | a validar pós-merge |
| §8 | testes, lint, check, build, C1–C12, invariantes, regressão de código | checks abaixo; CI do head exercitou a suíte integral (47 arquivos / 362 testes) | OK |

## Checks determinísticos (rodada 3 — head `1687c19`)

Ambiente do revisor: host Windows 11, Git-Bash, `node v26.15.1`, `npm 11.6.2`; worktree `t_4b757fa1/repo2` congelado em `1687c19` (árvore limpa; `node_modules` instalado para o mesmo `package.json`/lock — sem mudança de dependências no range).

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Testes | `VITEST_MAX_WORKERS=4 npm test` · vitest 5.1.2 | exit 0 · **47 arquivos / 362 passed / 2 skipped** | `1687c19` |
| Testes novos | `./node_modules/.bin/vitest run tests/unit/classify-scope.test.ts tests/unit/gate2-content-exempt.test.ts tests/unit/pipeline-conteudo.test.ts` · 5.1.2 | exit 0 · **3 arquivos / 37 testes** (16 + 12 + 9) | `1687c19` |
| Testes anti-forja | `./node_modules/.bin/vitest run tests/unit/gate2-content-exempt.test.ts` · 5.1.2 | exit 0 · **1 arquivo / 12 testes** (C1–C12; C11 e C12 verdes) | `1687c19` |
| Lint | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros / 0 warnings** | `1687c19` |
| Check | `npm run check` · astro 7.4.14 + @astrojs/check 0.9.12 | exit 0 · **184 arquivos: 0 erros / 0 warnings / 0 hints** | `1687c19` |
| Build | `npm run build` · astro 7.4.14 + pagefind 1.6.0 | exit 0 · **51 páginas** (`dist/*.html`); pagefind indexa 32 | `1687c19` |
| `npm audit` | `npm audit --audit-level=high` | exit 0 · **0 vulnerabilidades** | `1687c19` |
| YAML | parse dos 6 workflows (`yaml` do repo) | exit 0 · **6/6 OK** | `1687c19` |
| Semgrep | `semgrep scan --json --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit 6a22d02 .` · 1.190.0 | exit 0 · **10 arquivos rastreados · 0 findings** (1145 regras carregadas); 2 `PartialParsing` pré-existentes (`ci.yml:414`, `$\{\{ matrix.shard \}\}`) | `1687c19` |
| Trivy | `trivy fs --scanners vuln,secret,misconfig --severity CRITICAL,HIGH --exit-code 1 --format json .` · 0.77.0 (DB v2, `UpdatedAt 2026-12-25 19:14:42Z`) | exit 0 · **1 target** (`package-lock.json`, lang-pkgs npm) · **0 vulns / 0 secrets / 0 misconfig** | `1687c19` |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=6a22d02..1687c19` · 8.30.1 | exit 0 · **7 commits (~62,81 KB) · no leaks found** (sem merges no range) | `1687c19` |
| A11y/E2E | CI `E2E & A11y (shard 1/2)` e `(shard 2/2)` (run `51860685353`) | PASS · diff não toca UI | `1687c19` |
| Lighthouse | CI `Lighthouse CI (mobile)` (run `51860685353`) | PASS | `1687c19` |
| CI (`gh pr checks 111` no head) | `gh pr checks 111 --json name,state,bucket` | 14 checks: **11 pass**, 2 skipping (`content`, `smoke`), **1 FAIL** (`GATE 2 — parecer @sec`, run `51860685335` — esperado: `Sem parecer` + `content-only vetado pela lista de negação (.github/workflows/ci.yml, .github/workflows/deploy.yml, .github/workflows/preview.yml…)` + `RESULT: FAIL (exit 1)`; `headSha=1687c19`) | `1687c19` |
| Markdownlint | `npx -y markdownlint-cli2@0.24.2 --config <política do site>` neste doc | exit 0 · **0 issues** (política `.markdownlint-cli2.jsonc` do PR `#116`, ainda não na `main`; ver A6) | `docs-only` |
| `verify-spec-evidence.mjs` | — | **N/A** — o script citado na spec §8/§8.2 **não existe** neste repo (`git ls-files \| grep verify-spec` = vazio); citação removida no PR `#116` (A7) | — |

## Rodadas

### Rodada 1 — 2026-12-25 — `REPROVADO` · 0 `[BLOQUEANTE]` · 1 `[ALTO]` · 0 `[MÉDIO]` · 6 `[SUGESTÃO]` (histórico)

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| A1 | `[ALTO]` | `scripts/check-gate2-review.mjs:37`, `:170` · `.github/workflows/gate2-review.yml:47-53` | **GATE 2 decide a isenção content-only pelo classificador da árvore do PR.** O workflow faz checkout do *merge ref* e roda `node scripts/check-gate2-review.mjs`; o script importava `isContentPath` de `./ci/classify-scope.mjs` — o do PR. PR que torne `isContentPath` sempre `true` + qualquer arquivo de código fica `content-only` e o check obrigatório `GATE 2 — parecer @sec` fica verde sem parecer. Contraria a mitigação obrigatória da spec §5 S | E1 (forja) × E2 (controle) × E3 (base) em `18eb90e`: forja ⇒ `Isento — content-only`, exit 0 |
| A2 | `[SUGESTÃO]` | `scripts/ci/classify-scope.mjs:73-81` | `--source` desconhecido desligava o cap de truncamento (`CAPS[source]` = `undefined`) | E4: 300 caminhos com `--source compare` ⇒ `code`; com `--source bogus` ⇒ `content` |
| A3 | `[SUGESTÃO]` | `tests/unit/classify-scope.test.ts:86-88` | B6 (exceção interna ⇒ `code` + `::warning`, exit 0) sem teste automatizado (spec §8 cita B6) | `node scripts/ci/classify-scope.mjs --source paths 0<&-` ⇒ `code`, exit 0 |
| A4 | `[SUGESTÃO]` | `.github/workflows/ci.yml:236-244` (copiado de `preview.yml:100-108`) | Fallback `*.workers.dev` do \"Extract preview URL\" inalcançável sob o shell default do Actions (`bash -eo pipefail`) | `bash -eo pipefail ./extract_step.sh` sem \"preview url\" ⇒ exit 1 sem saída |
| A5 | `[SUGESTÃO]` | `.github/workflows/ci.yml:264` (idem `preview.yml:127`) | Busca do comentário `<!-- preview-url -->` sem `--paginate` (30 por página) | `gh api` sem `--paginate`; padrão idêntico no `preview.yml` |
| A6 | `[SUGESTÃO]` | repo `site` (sem `.markdownlint-cli2.jsonc`; spec §8 \"Lint\") | Critério \"markdownlint 0 issues\" não reproduzível no repo (sem config/gate) | Medição base × head (rodada 1) |
| A7 | `[SUGESTÃO]` | `docs/specs/pipeline-conteudo.md` §8 e §8.2 | `verify-spec-evidence.mjs` citado como gate de lint das docs **não existe** neste repo | `git ls-files \| grep -i verify-spec` = vazio |

#### Rodada 1 — head `18eb90e` — checks determinísticos (histórico)

| Check | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- |
| Testes | exit 0 · 47 arquivos / 360 passed / 2 skipped | `18eb90e` |
| Testes novos | exit 0 · 3 arquivos / 33 testes (14 + 10 + 9) | `18eb90e` |
| Lint · Check · Build | exit 0 · 0 erros · 184/0/0/0 · 51 páginas | `18eb90e` |
| Semgrep | exit 0 · 242 regras / 9 arquivos · 0 findings | `18eb90e` |
| Trivy | exit 0 · 1 target (lang-pkgs npm) · 0 CRITICAL/HIGH | `18eb90e` |
| Gitleaks | exit 0 · 5 commits · no leaks found | `18eb90e` |
| CI | 11 PASS + 2 skipping + 1 FAIL por design (`GATE 2 — parecer @sec`) | `18eb90e` |

### Rodada 2 — 2026-12-25 — `APROVADO` no head `d72d53f` (histórico; parecer `53d5b98` no PR `#112`, superseded por esta rodada)

| # | Severidade | Local (`Arquivo:linha`) | Antes (`18eb90e`) | Depois (`d72d53f`) |
| :--- | :--- | :--- | :--- | :--- |
| A1 | `[ALTO]` | `scripts/check-gate2-review.mjs:112-124`, `:205-217` | `import { isContentPath } from './ci/classify-scope.mjs'` (árvore do PR); forja ⇒ `Isento`, exit 0 | classificador de `origin/main` via `git show` + `data:` URL; fail-safe; lista de negação `scripts/**`/`.github/**`; forja ⇒ `Sem parecer`, exit 1. **Fechado** |
| A2–A5 | `[SUGESTÃO]` | ver Rodada 3 | abertos | corrigidos em `1687c19` (fora do range da rodada 2; fechados na rodada 3) |
| A6–A7 | `[SUGESTÃO]` | repo `site` / spec §8 | abertos | resolvidos no PR `#116` (`t_cb8dbf30`; revisão própria `t_add59761`) |
| E3 | `[MÉDIO]` (pré-existente, fora do diff) | `.github/workflows/gate2-review.yml`, `scripts/check-gate2-review.mjs` | `gate2-review.yml` executa o check da árvore do PR (tamper do próprio gate ⇒ `process.exit(0)`) | inalterado no `d72d53f`; fix no PR `#114` (`t_03f9607e`, parecer `APROVADO` em `#115`) |

- Rodada 2 congelou `6a22d02..d72d53f` (6 commits, 12 arquivos, +1079/−41) e foi publicada em `docs/reviews/pipeline-conteudo-review.md` no PR docs-only `#112` (commit `53d5b98`, `CLEAN`, 10 PASS / 2 skipping). O PR `#112` foi **fechado como superseded** pela rodada 3 (o head do `#111` avançou para `1687c19` em 19:55, durante aquela revisão — drift toca código, então o parecer de `d72d53f` não cobria o head).
- Checks da rodada 2 no `d72d53f` (reproduzidos do parecer `53d5b98`): 47 arquivos / 360 testes (35 novos), lint 0, `astro check` 184/0/0/0, build 51 páginas, audit 0, YAML 6/6, Semgrep 0, Trivy 0, Gitleaks 6 commits / 0 leaks, CI 11 PASS + 2 skipping + 1 FAIL por design.

### Rodada 3 — 2026-12-25 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 1 `[MÉDIO]` · 1 `[SUGESTÃO]`

| # | Severidade | Local (`Arquivo:linha`) | Antes | Depois (head `1687c19`) |
| :--- | :--- | :--- | :--- | :--- |
| A1 | `[ALTO]` | `scripts/check-gate2-review.mjs:112-124`, `:205-217` | forja isentava em `18eb90e` (exit 0) | **Fechado** — reconfirmado no head: R1/R7 ⇒ exit 1; R2 (código anterior) ⇒ exit 0; C11/C12 verdes |
| A2 | `[SUGESTÃO]` | `scripts/ci/classify-scope.mjs:53,82,94-96` | `--source bogus` ⇒ `content` | `code` + `::warning`; teste A2 verde; spec §2.4 atualizada. **Fechado** |
| A3 | `[SUGESTÃO]` | `tests/unit/classify-scope.test.ts:111` | B6 sem teste | teste B6 verde (16 testes no arquivo). **Fechado** |
| A4 | `[SUGESTÃO]` | `.github/workflows/ci.yml:236-239`, `preview.yml:100-103` | fallback inalcançável (exit 1 sem mensagem) | `\|\| true` + `set -euo pipefail`; 3 casos verdes; CI `Extract preview URL` PASS. **Fechado** |
| A5 | `[SUGESTÃO]` | `.github/workflows/ci.yml:265`, `preview.yml:128` | sem `--paginate` | `--paginate`; CI atualizou comentário existente. **Fechado** (residual S1) |
| A6 | `[SUGESTÃO]` | repo `site` (markdownlint) | sem política/config no repo | resolvido **fora do range** no PR `#116` (`t_cb8dbf30`, `.markdownlint-cli2.jsonc` + `npm run lint:md`); passivo do gate em `DT-001` / `t_beb0b5bf`; parecer próprio `t_add59761` |
| A7 | `[SUGESTÃO]` | `docs/specs/pipeline-conteudo.md` §8/§8.2 | citação a script inexistente | resolvido **fora do range** no PR `#116` (`DT-002`, citação removida) |
| E3 | `[MÉDIO]` (pré-existente, fora do diff) | `.github/workflows/gate2-review.yml`, `scripts/check-gate2-review.mjs` | gate executa o script da árvore do PR | **inalterado** em `1687c19` (R8: `process.exit(0)` ⇒ exit 0); fix no PR `#114` (`t_03f9607e`, parecer `APROVADO` em `#115`) — mergear antes do `#111` |
| S1 | `[SUGESTÃO]` (nova) | `.github/workflows/ci.yml:265`, `preview.yml:128` | — | `gh api --paginate … \| head -n1` sob `set -euo pipefail`: com 2 ids de `<!-- preview-url -->` em páginas diferentes (>100 comentários), o 2º write dá SIGPIPE (exit 141) e derruba o step. Mecanismo provado (`pipefail_probe.sh`); pré-condição estreita. Card `t_4895647b` |

## Fechados

| Achado | Commit | Teste |
| :--- | :--- | :--- |
| A1 `[ALTO]` — isenção content-only decidida pelo classificador da árvore do PR | `d72d53fab6587a13e1cafe2693bb5a1c7d0f99c12e86979c4da7d9e87eeaf4d6` | `tests/unit/gate2-content-exempt.test.ts` — C11 (forja ⇒ exit 1) e C12 (ref alvo sem classificador ⇒ exit 1); R1/R2/R7 |
| A2 `[SUGESTÃO]` — `--source` inválido desligava o cap de truncamento | `1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1` | `tests/unit/classify-scope.test.ts` — `A2: --source inválido ⇒ code + ::warning`; repro old × head |
| A3 `[SUGESTÃO]` — B6 sem teste | `1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1` | `tests/unit/classify-scope.test.ts` — `B6: exceção interna (stdin ilegível) ⇒ code, exit 0 e ::warning` |
| A4 `[SUGESTÃO]` — fallback `*.workers.dev` inalcançável sob `-e` | `1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1` | 3 casos do step `Extract preview URL` (`steps/*.sh`) com `bash -eo pipefail`; CI `Extract preview URL` PASS |
| A5 `[SUGESTÃO]` — busca do comentário sem `--paginate` | `1687c1917a8fd4eafcf3622a25908622891c79022403d0ff27f27f2ced74cdc1` | log do CI `Comment preview URL on PR`: `Comentário existente (id=8077707579) atualizado.` |

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| E3 | `[MÉDIO]` (pré-existente, fora do diff) | `gate2-review.yml` executa `scripts/check-gate2-review.mjs` da árvore do PR (tamper do gate) | `t_03f9607e` (fix no PR `#114`; parecer `APROVADO` no PR `#115`) | `@infra` |
| S1 | `[SUGESTÃO]` | `gh api --paginate … \| head -n1` sob `set -euo pipefail` (SIGPIPE 141 com id duplicado em página >1) | `t_4895647b` | `@infra` |
| A6 | `[SUGESTÃO]` (resolvido fora do range) | política de markdownlint no site + `npm run lint:md` (PR `#116`); passivo do gate (296 issues) e instrumentação no `ci.yml`/husky | `t_add59761` (parecer do `#116`) · `t_beb0b5bf` (DT-001) | `@infra` |
| A7 | `[SUGESTÃO]` (resolvido fora do range) | citação a `verify-spec-evidence.mjs` removida da spec §8 (PR `#116`; DT-002 Resolvida) | `t_add59761` (parecer do `#116`) | `@infra` |

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Sem tratamento novo de dado pessoal: o diff é CI/CD (workflows, classificador, GATE 2, docs). |
| 2 | Minimização | `N/A` | Nenhum dado novo coletado; o artefato de build carrega só o `dist/` do site. |
| 3 | PII em logs/URLs/analytics | `OK` | O diff não adiciona log nem URL com dado pessoal: `::notice::` só imprime `content_only`; `::warning::` de A2 imprime o valor do `--source` (constante do workflow, nunca dado de pessoa); o comentário de preview só leva a URL do preview; `gitleaks --redact` preservado; `PUBLIC_CF_WEB_ANALYTICS_TOKEN` já existia (`vars`, beacon público). O relatório do GATE 2 imprime caminho do classificador do ref alvo e caminhos do diff — nenhum dado pessoal. |
| 4 | Dado de menor | `N/A` | `sem coleta de dado de menor no portal` — inalterado. |
| 5 | Retenção e descarte | `OK` | Artefato `dist-<sha>` com `retention-days: 7` (`ci.yml:283,514`); nenhum novo armazenamento de dado. |
| 6 | Direitos do titular | `N/A` | Nenhum dado pessoal novo; direitos inalterados. |
| 7 | Fixtures e ambientes não-produção | `OK` | Fixtures em TLD reservado (`t@t.test`) e diretórios temporários (`mkdtempSync`); nenhum dado real. |

## STRIDE

`risco_efetivo: alto` (spec `risco_provisorio: alto`; triagem `auth: true`, `contrato_cross_repo: true`).

| Categoria | Ameaça | Mitigação verificada | Evidência (`path:line`) / teste | Situação |
| :--- | :--- | :--- | :--- | :--- |
| **S** — Falsificação (Spoofing) | PR forja `content-only` adulterando o classificador, o classificador de truncamento ou o próprio script do gate | `scope` dos 3 workflows: checkout do **ref base** + classificador da `main` + `--source` validado (inválido ⇒ `code`); GATE 2: classificador do **ref alvo** + fail-safe + lista de negação `scripts/**`/`.github/**` | `ci.yml:69-73`, `security.yml:77-78`, `preview.yml:35-36`; `classify-scope.mjs:82`; `check-gate2-review.mjs:112-124,205-217`; C11/C12; R1/R2/R4/R7 | **OK** (A1 fechado; residual E3 pré-existente, fix no `#114`) |
| **T** — Adulteração (Tampering) | MDX do PR de conteúdo injeta HTML cru/`<script>`/`import`/expressão executada no build; `--source` inválido esconde truncamento | Isenção é só de **parecer**: `astro check` + build + Zod seguem como gate; allowlist de extensão (`.html`/`.svg` ⇒ `code`; `content.config.ts` ⇒ `code`); CSP inalterada; `--source` fora do conjunto ⇒ `code` (fail-safe) | `classify-scope.mjs:56-59,82`; C6/C9/A2; spec §5-T; D2 fora do diff | OK — residual D2 |
| **R** — Repúdio (Repudiation) | auto-merge apaga o ato humano do merge | O auto-merge vive no `estudemarxismo/cms` (card separado `t_e25fe05b`); este PR não cria merge automático no `site` e mantém PR/commit atribuídos; o GATE 2 registra motivo/allowlist no step summary | spec §5-R; `check-gate2-review.mjs:259-300`; `docs/DEPLOY.md` §3.2 | N/A no diff (cms) |
| **I** — Vazamento de dados (Information disclosure) | job `content` segura `CLOUDFLARE_API_TOKEN` + `pull-requests: write` enquanto builda conteúdo do PR | `CLOUDFLARE_*` só no `env` do step de upload (`ci.yml:225-227`); guard de fork nos 3 steps de preview; `persist-credentials: false` no `scope`; `--paginate` só lê comentários do próprio repo; nenhum token em log | `ci.yml:219-272`; `preview.yml:88-92`; `security.yml:77-78` | OK — fronteira pré-existente |
| **D** — Negação de serviço (Denial of service) | PR de conteúdo patológico (centenas de arquivos, expressão custosa) trava fila/build; `--paginate` pagina comentários; `head -n1` + pipefail derruba o step com duplicata (S1) | Cap 300 (`compare`) / 3000 (`pr-files`) no classificador; `timeout-minutes` 15 (`content`) e 5 (`scope`); `concurrency` com `cancel-in-progress`; classificador é filtro puro (~1 s, sem rede); `--paginate` só afeta PRs com >100 comentários; residual S1 = step vermelho, sem efeito de segurança | `classify-scope.mjs:48,82`; `classify-scope.test.ts:76-82`; `ci.yml:10-12,57,171`; `security.yml:48-50`; `preview.yml:13-15` | OK — residual S1 (`t_4895647b`) |
| **E** — Elevação de privilégio (Elevation of privilege) | isenção/auto-merge passa a mesclar sozinho caminho que antes exigia parecer | Isenção **path-based** e estreita (allowlist de extensão + all-or-nothing); `BOT_AUTHORS` e `docs/release-paths.txt` idênticos à base; `estudemarxismo-cms[bot]` **não** é isento por autor; não há regex de conteúdo no check (só a lista de negação); auto-merge só no `cms`, fora deste repo | `check-gate2-review.mjs:69,72-73,182-219`; `release-paths.txt` (delta 0); ruleset `30040966`; C1–C12 | OK |

## Não verificado neste range (V1–V8 da spec §8.1)

- **V1–V5, V7, V8** (1º PR de conteúdo assistido, deploy por artefato na `main`, fallback/guarda,
  rollback, kill-switch): exigem o merge na `main` e execução real dos workflows; a estrutura está
  travada pelos 9 invariantes de `tests/unit/pipeline-conteudo.test.ts` e o PR `#111` (código) exercitou
  o caminho de código (suíte integral + `preview.yml` no CI do head). Validar pós-merge no 1º PR de conteúdo.
- **V6** (auto-merge): card separado no `cms` (`t_e25fe05b`); `allow_auto_merge=false` hoje (lido via
  API em 25/12/2026) — pré-requisito de implantação (`@infra`/Maestro), fora deste diff.
- `1687c19` (A2–A5) deixou de ser \"fora do range\": verificado nesta rodada; `d72d53f` (A1) reconfirmado por R1/R2/R7.

## Observações (não-achados)

- **C11 é interrompido pela lista de negação antes de consultar o classificador do ref alvo** (o diff do
  fixture inclui `scripts/ci/classify-scope.mjs`). A asserção é sobre o resultado (exit 1 / `Sem parecer`),
  que vale de qualquer forma; a camada do ref alvo foi isolada por R7 no head `1687c19` (classificador
  forjado só na árvore de trabalho, sem caminho negado no diff). Não é defeito — é limite da cobertura do teste.
- `--classifier`/`GATE2_CLASSIFIER_PATH` (flag de depuração; o CI não define) não está documentado no
  runbook nem no cabeçalho de uso. Sem impacto no gate; nit de documentação.
- `main().catch()` muda o exit de `report` de 1 (exceção não tratada) para 0 — o contrato do modo é \"nunca
  falha o job\"; `enforce` continua fail-closed (exit 1). Documentado em comentário (`:302-308`).
- O job `content` (`Content-only (Astro check + build + preview)`) foi **skipped** no CI do `#111`
  (PR de código): os passos de preview/extract/comment foram exercitados no job `preview` do `preview.yml`
  (run `51860685395`), não no `content`. O invariante estrutural dos dois blocos é comum (`pipeline-conteudo.test.ts`).

## Referências

- Spec `docs/specs/pipeline-conteudo.md` · ADR `estudemarxismo-cms/docs/adr/adr-0020-faixa-de-conteudo-no-ci-cd.md`
- `docs/runbooks/gate2-review-check.md` · `docs/DEPLOY.md` · `docs/reviews/README.md` · `docs/reviews/TEMPLATE.md`
- PR `estudemarxismo/site#111` (head congelado `1687c19`; base `6a22d02`) · Issue `estudemarxismo/site#107`
- PR `estudemarxismo/site#112` (rodada 2 em `d72d53f`, commit `53d5b98` — **fechado como superseded** por esta rodada)
- PR `estudemarxismo/site#114` (fix do E3) · parecer no PR `#115` · PR `estudemarxismo/site#116` (A6/A7 — `markdownlint` no site; parecer próprio `t_add59761`)
- Ruleset `protege-main` (`id 30040966`): 8 contextos obrigatórios, `required_approving_review_count: 0`, `require_extra_approval_for_unattributed_changes: true`
